// CashLab · сервер AI-помощника для Render (или любого хостинга с Node.js).
// Запуск: node server.mjs. Ключ — в переменной окружения GEMINI_API_KEY (бесплатно, aistudio.google.com)
// или ANTHROPIC_API_KEY (Claude API).
// Использует ту же логику, что и функция Netlify (netlify/functions/chat.mjs).
import http from "node:http";
import { handler, askGemini } from "./netlify/functions/chat.mjs";

let lastDiag = 0;

const PORT = Number(process.env.PORT) || 10000;

http.createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  if (req.method === "GET" && (path === "/" || path === "/health")) {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("CashLab AI server: ok");
  }
  // Диагностика: какая модель Gemini отвечает (ключ не показывается). Не чаще раза в минуту.
  if (req.method === "GET" && path === "/diag") {
    const now = Date.now();
    if (now - lastDiag < 60_000) { res.writeHead(429); return res.end("wait a minute"); }
    lastDiag = now;
    const log = [];
    const provider = process.env.GEMINI_API_KEY ? "gemini" : process.env.ANTHROPIC_API_KEY ? "claude" : "none";
    const answer = provider === "gemini" ? await askGemini([{ role: "user", content: "Ответь одним словом: ок" }], log) : null;
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    return res.end(JSON.stringify({ provider, answer, log }, null, 1));
  }
  if (path !== "/chat") { res.writeHead(404); return res.end("Not found"); }

  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 200_000) { res.writeHead(413); return res.end("too_large"); }
  }
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown").split(",")[0].trim();
  try {
    const r = await handler({ httpMethod: req.method, headers: { ...req.headers, "x-nf-client-connection-ip": ip }, body, isBase64Encoded: false });
    res.writeHead(r.statusCode, r.headers);
    res.end(r.body);
  } catch (e) {
    console.error(e);
    res.writeHead(500); res.end("error");
  }
}).listen(PORT, () => console.log(`CashLab AI server on port ${PORT}`));
