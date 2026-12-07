// CashLab · сервер-посредник между сайтом и Claude API.
// Сайт отправляет сюда историю чата, сервер передаёт её в Claude и
// по частям отдаёт ответ обратно. Ключ API хранится только здесь.
import Anthropic from "@anthropic-ai/sdk";

// Сайты, которым разрешено обращаться к помощнику.
const ALLOWED_ORIGINS = ["https://alexeyabdurahmanov47-cloud.github.io"];

const MAX_MESSAGES = 12;      // столько последних сообщений присылает сайт
const MAX_CHARS = 8000;       // предел длины одного сообщения
const PER_IP_PER_MINUTE = 6;  // простая защита от злоупотреблений

const hits = new Map();
function tooManyRequests(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > PER_IP_PER_MINUTE;
}

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

// Принимаем только корректную историю: роли чередуются, первая и последняя — user.
function cleanMessages(input) {
  if (!Array.isArray(input) || input.length === 0 || input.length > MAX_MESSAGES) return null;
  const out = [];
  for (const m of input) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") return null;
    const content = m.content.trim().slice(0, MAX_CHARS);
    if (!content) return null;
    if (out.length && out[out.length - 1].role === m.role) return null;
    out.push({ role: m.role, content });
  }
  if (out[0].role !== "user" || out[out.length - 1].role !== "user") return null;
  return out;
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin") || "";
    if (!ALLOWED_ORIGINS.includes(origin)) return new Response("Forbidden", { status: 403 });
    const cors = corsHeaders(origin);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });

    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (tooManyRequests(ip)) return new Response("rate_limited", { status: 429, headers: cors });

    let body;
    try { body = await request.json(); } catch { return new Response("bad_request", { status: 400, headers: cors }); }
    const messages = cleanMessages(body && body.messages);
    if (!messages) return new Response("bad_request", { status: 400, headers: cors });

    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    const enc = new TextEncoder();
    const { readable, writable } = new TransformStream();
    const writer = writable.getWriter();

    ctx.waitUntil((async () => {
      try {
        const stream = client.beta.messages.stream({
          model: "claude-opus-5-5",
          max_tokens: 8000,
          output_config: { effort: "medium" },
          // Если модель откажется отвечать, API сам повторит запрос на рекомендованной модели.
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          messages,
        });
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            await writer.write(enc.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") {
          await writer.write(enc.encode("\n\nК сожалению, на этот запрос я ответить не могу. Попробуйте сформулировать его иначе."));
        } else if (final.stop_reason === "max_tokens") {
          await writer.write(enc.encode("\n\n_(ответ получился длинным и обрезан — напишите «продолжи»)_"));
        }
      } catch (err) {
        let code = "error";
        if (err instanceof Anthropic.RateLimitError) code = "rate_limited";
        else if (err instanceof Anthropic.AuthenticationError) code = "auth";
        else if (err instanceof Anthropic.APIConnectionError) code = "connection";
        else if (err instanceof Anthropic.APIError) code = "api_" + (err.status ?? "unknown");
        console.error("Claude API error:", err);
        await writer.write(enc.encode(`\n[[error:${code}]]`));
      } finally {
        await writer.close();
      }
    })());

    return new Response(readable, {
      headers: { ...cors, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  },
};
