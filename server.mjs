// CashLab · сайт и сервер AI-помощника для Render (или любого хостинга с Node.js).
// Запуск: node server.mjs. Ключ — в переменной окружения GEMINI_API_KEY (бесплатно, aistudio.google.com)
// или ANTHROPIC_API_KEY (Claude API).
// Использует ту же логику, что и функция Netlify (netlify/functions/chat.mjs).
import http from "node:http";
import fs from "node:fs";
import nodePath from "node:path";
import { fileURLToPath } from "node:url";
import { handler, askGemini } from "./netlify/functions/chat.mjs";

let lastDiag = 0;

// Раздаём сам сайт: только эти файлы и папки, остальное (код сервера, настройки) не отдаётся.
const ROOT = nodePath.dirname(fileURLToPath(import.meta.url));
const PUBLIC_FILES = new Set(["index.html", "learn.html", "offer.html", "favicon.svg"]);
const PUBLIC_DIRS = ["img/", "vendor/", "brand/", "tokens/"];
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".ico": "image/x-icon" };

function serveStatic(req, res, path) {
  let rel;
  try { rel = decodeURIComponent(path).replace(/^\/+/, "") || "index.html"; } catch { return false; }
  if (rel.includes("..") || rel.includes("\0")) return false;
  if (!PUBLIC_FILES.has(rel) && !PUBLIC_DIRS.some((d) => rel.startsWith(d))) return false;
  const file = nodePath.join(ROOT, rel);
  let st;
  try { st = fs.statSync(file); } catch { return false; }
  if (!st.isFile()) return false;
  const headers = {
    "Content-Type": TYPES[nodePath.extname(file).toLowerCase()] || "application/octet-stream",
    "Cache-Control": rel.endsWith(".html") ? "no-cache" : "public, max-age=86400",
    "Accept-Ranges": "bytes",
  };
  // Видео браузеры грузят частями (Range).
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
  if (m && (m[1] || m[2])) {
    let start = m[1] ? Number(m[1]) : st.size - Number(m[2]);
    let end = m[1] && m[2] ? Number(m[2]) : st.size - 1;
    if (start < 0) start = 0;
    if (start >= st.size || end < start) { res.writeHead(416, { "Content-Range": `bytes */${st.size}` }); res.end(); return true; }
    end = Math.min(end, st.size - 1);
    res.writeHead(206, { ...headers, "Content-Range": `bytes ${start}-${end}/${st.size}`, "Content-Length": end - start + 1 });
    if (req.method === "HEAD") { res.end(); return true; }
    fs.createReadStream(file, { start, end }).pipe(res);
    return true;
  }
  res.writeHead(200, { ...headers, "Content-Length": st.size });
  if (req.method === "HEAD") { res.end(); return true; }
  fs.createReadStream(file).pipe(res);
  return true;
}

const PORT = Number(process.env.PORT) || 10000;

http.createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  if (req.method === "GET" && path === "/health") {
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
  if ((req.method === "GET" || req.method === "HEAD") && serveStatic(req, res, path)) return;
  if (path !== "/chat") { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("Not found"); }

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
