// CashLab · AI-помощник на Netlify Functions.
// Сайт присылает историю чата, функция передаёт её в Claude API и возвращает ответ. Ключ API хранится только в настройках Netlify, на сайт не попадает.
import Anthropic from "@anthropic-ai/sdk";

// Сайты, которым разрешено обращаться к помощнику.
const ALLOWED_ORIGINS = [
  "https://cashlab-ai.netlify.app",
  "https://alexeyabdurahmanov47-cloud.github.io",
  // сайт на Render (тот же сервер)
  "https://start-up-upbq.onrender.com",
  // локальный просмотр в VS Code (Live Server)
  "http://127.0.0.1:5500",
  "http://localhost:5500",
];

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

const cors = (origin) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, authorization",
  "Access-Control-Max-Age": "86400",
  Vary: "Origin",
});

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

const reply = (statusCode, headers, body) => ({ statusCode, headers, body });

// Бесплатный вариант: Google Gemini. Включается, если задан GEMINI_API_KEY (ключ с aistudio.google.com).
// Сервер пробует модели по очереди: если одна перегружена (503) или недоступна, берёт следующую.
// Свою модель можно поставить первой переменной GEMINI_MODEL.
const GEMINI_MODELS = [...new Set([process.env.GEMINI_MODEL, "gemini-flash-latest", "gemini-flash-lite-latest", "gemini-3.5-flash-lite"].filter(Boolean))];

async function geminiOnce(model, messages) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
      generationConfig: { maxOutputTokens: 8192, temperature: 0.7 },
    }),
  });
  const data = await r.json().catch(() => ({}));
  return { status: r.status, ok: r.ok, data };
}

export async function askGemini(messages, log = []) {
  let last = 0;
  for (const model of GEMINI_MODELS) {
    let res;
    try { res = await geminiOnce(model, messages); }
    catch (err) { log.push({ model, error: "connection" }); console.error("Gemini connection error:", model, err.message); continue; }
    last = res.status;
    if (!res.ok) {
      const msg = res.data?.error?.message || "";
      log.push({ model, status: res.status, message: msg.slice(0, 200) });
      console.error("Gemini error:", model, res.status, msg.slice(0, 300));
      if (res.status === 400 && /api key/i.test(msg)) return "[[error:auth]]";
      if (res.status === 401 || res.status === 403) return "[[error:auth]]";
      continue; // 404, 429, 500, 503 — пробуем следующую модель
    }
    const c = res.data.candidates?.[0];
    let text = (c?.content?.parts || []).filter((p) => p.text && !p.thought).map((p) => p.text).join("");
    log.push({ model, status: 200 });
    if (!text) {
      if (res.data.promptFeedback?.blockReason || c?.finishReason === "SAFETY") return "К сожалению, на этот запрос я ответить не могу. Попробуйте сформулировать его иначе.";
      continue;
    }
    if (c.finishReason === "MAX_TOKENS") text += "\n\n_(ответ получился длинным и обрезан — напишите «продолжи»)_";
    return text;
  }
  return `[[error:${last === 429 ? "rate_limited" : last ? "api_" + last : "connection"}]]`;
}

export const handler = async (event, context) => {
  const origin = event.headers.origin || "";
  if (!ALLOWED_ORIGINS.includes(origin)) return reply(403, {}, "Forbidden");
  const h = cors(origin);
  if (event.httpMethod === "OPTIONS") return reply(204, h, "");
  if (event.httpMethod !== "POST") return reply(405, h, "Method not allowed");
  const ip = event.headers["x-nf-client-connection-ip"] || "unknown";
  if (tooManyRequests(ip)) return reply(429, h, "rate_limited");

  let body;
  try { body = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, "base64").toString() : event.body); }
  catch { return reply(400, h, "bad_request"); }
  const messages = cleanMessages(body && body.messages);
  if (!messages) return reply(400, h, "bad_request");

  const textHeaders = { ...h, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" };
  if (process.env.GEMINI_API_KEY) return reply(200, textHeaders, await askGemini(messages));
  const client = new Anthropic();
  try {
    // Потоковый запрос к API (так не упираемся в тайм-ауты), сайту отдаём готовый ответ целиком.
    const final = await client.beta.messages
      .stream({
        model: "claude-opus-5-5",
        max_tokens: 4000,
        // Для чата хватает низкого уровня: ответы быстрее и дешевле.
        output_config: { effort: "low" },
        // Если модель откажется отвечать, API сам повторит запрос на рекомендованной модели.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        messages,
      })
      .finalMessage();
    let text = final.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    if (final.stop_reason === "refusal") {
      text += "\n\nК сожалению, на этот запрос я ответить не могу. Попробуйте сформулировать его иначе.";
    } else if (final.stop_reason === "max_tokens") {
      text += "\n\n_(ответ получился длинным и обрезан — напишите «продолжи»)_";
    }
    return reply(200, textHeaders, text);
  } catch (err) {
    let code = "error";
    if (err instanceof Anthropic.RateLimitError) code = "rate_limited";
    else if (err instanceof Anthropic.AuthenticationError) code = "auth";
    else if (err instanceof Anthropic.APIConnectionError) code = "connection";
    else if (err instanceof Anthropic.APIError) code = "api_" + (err.status ?? "unknown");
    console.error("Claude API error:", err);
    return reply(200, textHeaders, `[[error:${code}]]`);
  }
};
