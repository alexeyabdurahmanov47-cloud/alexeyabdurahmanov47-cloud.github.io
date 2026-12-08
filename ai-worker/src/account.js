// CashLab · аккаунты и подписка.
// Вход по ссылке на email, оплата через ЮKassa, автопродление раз в месяц.
//
// Хранилище: Cloudflare KV (привязка DB).
//   u:<email>          профиль: срок подписки, сохранённая карта, автопродление
//   login:<sha256>     одноразовая ссылка для входа, живёт 15 минут
//   done:<paymentId>   платёж уже учтён (защита от повторного зачисления)
//   renew:<email>:<до> попытки автосписания за этот период
//   q:<ip>:<дата>      бесплатные запросы к AI за день
//
// Секреты (wrangler secret put …): YK_SHOP_ID, YK_SECRET_KEY, SESSION_SECRET, RESEND_API_KEY.
// Обычные настройки — в wrangler.toml, раздел [vars].

const YK = "https://api.yookassa.ru/v3";
const DAY = 86_400_000;
const SESSION_DAYS = 30;
const LOGIN_TTL = 900; // секунд
const RENEW_ATTEMPTS = 3;

const enc = new TextEncoder();

// ---------- мелочи ----------
const b64u = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const randomToken = (n = 32) => b64u(crypto.getRandomValues(new Uint8Array(n)));
const sha256 = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

export const normEmail = (v) => {
  if (typeof v !== "string") return null;
  const e = v.trim().toLowerCase();
  return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) ? e : null;
};

const price = (env) => (Number(env.PRICE_RUB) || 990).toFixed(2);
const recurringOn = (env) => env.YK_RECURRING === "1";

// Через месяц от даты t, с поправкой на короткие месяцы (31 янв → 28/29 фев).
export function addMonth(t) {
  const d = new Date(t);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + 1);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.getTime();
}

// ---------- сессия: подписанный токен «email + срок» ----------
async function hmacKey(env) {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) throw new Error("SESSION_SECRET is missing or shorter than 32 chars");
  return crypto.subtle.importKey("raw", enc.encode(env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function makeSession(env, email) {
  const body = b64u(enc.encode(JSON.stringify({ e: email, x: Date.now() + SESSION_DAYS * DAY })));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(env), enc.encode(body)));
  return `${body}.${b64u(sig)}`;
}

export async function sessionEmail(env, request) {
  const m = (request.headers.get("Authorization") || "").match(/^Bearer ([\w-]+)\.([\w-]+)$/);
  if (!m) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(env), fromB64u(m[2]), enc.encode(m[1]));
    if (!ok) return null;
    const { e, x } = JSON.parse(new TextDecoder().decode(fromB64u(m[1])));
    return x > Date.now() ? normEmail(e) : null;
  } catch {
    return null;
  }
}

// ---------- профиль ----------
const getUser = async (env, email) => (await env.DB.get(`u:${email}`, "json")) || { email, paidUntil: 0, pm: null, card: null, auto: false, created: Date.now() };
const putUser = (env, u) => env.DB.put(`u:${u.email}`, JSON.stringify(u));

export const isActive = (u) => !!u && u.paidUntil > Date.now();
export const publicAccount = (u, env) => ({
  email: u.email,
  price: Number(price(env)),
  recurring: recurringOn(env),
  active: isActive(u),
  paidUntil: u.paidUntil || null,
  autoRenew: !!(u.auto && u.pm),
  card: u.auto && u.pm ? u.card : null,
  pending: !!u.pending,
});

export async function activeSubscriber(env, request) {
  const email = await sessionEmail(env, request);
  if (!email) return null;
  const u = await env.DB.get(`u:${email}`, "json");
  return isActive(u) ? u : null;
}

// ---------- ЮKassa ----------
async function yk(env, method, path, body, idemKey) {
  const headers = { Authorization: "Basic " + btoa(`${env.YK_SHOP_ID}:${env.YK_SECRET_KEY}`) };
  if (body) {
    headers["Content-Type"] = "application/json";
    headers["Idempotence-Key"] = idemKey || crypto.randomUUID();
  }
  const r = await fetch(YK + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(`YooKassa ${r.status}: ${data.code || ""} ${data.description || ""}`.trim());
    err.status = r.status;
    throw err;
  }
  return data;
}

const cardTitle = (pm) => (pm?.card?.last4 ? `${pm.card.card_type || "Карта"} •• ${pm.card.last4}` : pm?.title || null);

// Зачисляет успешный платёж (повторный вызов с тем же платежом ничего не меняет).
async function applyPayment(env, p) {
  if (p.status !== "succeeded" || !p.paid) return false;
  const email = normEmail(p.metadata?.email);
  if (!email) return false;
  if (await env.DB.get(`done:${p.id}`)) return false;
  await env.DB.put(`done:${p.id}`, "1", { expirationTtl: 400 * 86400 });
  const u = await getUser(env, email);
  u.paidUntil = addMonth(Math.max(Date.now(), u.paidUntil || 0));
  if (p.payment_method?.saved) {
    u.pm = p.payment_method.id;
    u.card = cardTitle(p.payment_method);
    if (p.metadata?.kind === "first") u.auto = true;
  }
  if (u.pending === p.id) delete u.pending;
  u.lastPayment = { id: p.id, at: Date.now(), amount: p.amount?.value };
  await putUser(env, u);
  return true;
}

// ---------- письмо со ссылкой для входа ----------
async function sendLoginMail(env, email, link, lang) {
  const en = lang === "en";
  const subject = en ? "Your CashLab sign-in link" : "Вход в CashLab";
  const lines = en
    ? ["Click the link to sign in to CashLab. It works for 15 minutes and only once.", "If you didn't request it, just ignore this email."]
    : ["Нажмите на ссылку, чтобы войти в CashLab. Она действует 15 минут и только один раз.", "Если вы не запрашивали вход, просто проигнорируйте письмо."];
  const btn = en ? "Sign in" : "Войти";
  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#0b0a10;max-width:480px">
<p><b>CashLab</b></p><p>${lines[0]}</p>
<p><a href="${link}" style="display:inline-block;background:#ff5b2e;color:#0b0a10;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600">${btn}</a></p>
<p style="color:#6b6780;font-size:14px">${lines[1]}</p></div>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.MAIL_FROM, to: [email], subject, html, text: `${lines[0]}\n\n${link}\n\n${lines[1]}` }),
  });
  if (!r.ok) throw new Error(`mail ${r.status}: ${await r.text()}`);
}

// Ограничение частоты через KV (минимальный срок жизни ключа в KV — 60 с).
async function overLimit(env, key, max, ttl) {
  const n = Number(await env.DB.get(key)) || 0;
  if (n >= max) return true;
  await env.DB.put(key, String(n + 1), { expirationTtl: Math.max(60, ttl) });
  return false;
}

const json = (data, status, headers) => new Response(JSON.stringify(data), { status, headers: { ...headers, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

// ---------- маршруты для сайта (с CORS) ----------
export async function handleAccount(request, env, path, cors, ip) {
  const body = request.method === "POST" ? await request.json().catch(() => ({})) : {};
  const out = (data, status = 200) => json(data, status, cors);

  if (path === "/auth/request" && request.method === "POST") {
    const email = normEmail(body.email);
    if (!email) return out({ error: "bad_email" }, 400);
    if (await overLimit(env, `rl:ip:${ip}`, 10, 3600)) return out({ error: "rate_limited" }, 429);
    if (await overLimit(env, `rl:mail:${email}`, 1, 60)) return out({ error: "wait" }, 429);
    const token = randomToken();
    await env.DB.put(`login:${await sha256(token)}`, email, { expirationTtl: LOGIN_TTL });
    const link = `${env.SITE_URL}#login=${token}`;
    if (env.RESEND_API_KEY) await sendLoginMail(env, email, link, body.lang);
    else if (env.DEV_ECHO_LINK === "1") return out({ ok: true, devLink: link }); // только для локальной проверки
    else throw new Error("RESEND_API_KEY is not set");
    return out({ ok: true });
  }

  if (path === "/auth/verify" && request.method === "POST") {
    if (typeof body.token !== "string" || !/^[\w-]{20,100}$/.test(body.token)) return out({ error: "bad_token" }, 400);
    const key = `login:${await sha256(body.token)}`;
    const email = await env.DB.get(key);
    if (!email) return out({ error: "expired" }, 401);
    await env.DB.delete(key);
    const u = await getUser(env, email);
    if (!(await env.DB.get(`u:${email}`))) await putUser(env, u);
    return out({ session: await makeSession(env, email), account: publicAccount(u, env) });
  }

  const email = await sessionEmail(env, request);
  if (!email) return out({ error: "unauthorized" }, 401);
  const u = await getUser(env, email);

  if (path === "/me" && request.method === "GET") {
    // Если уведомление от ЮKassa задержалось, проверяем последний платёж сами.
    if (u.pending) {
      try {
        const p = await yk(env, "GET", `/payments/${u.pending}`);
        if (p.status === "succeeded") await applyPayment(env, p);
        else if (p.status === "canceled") { delete u.pending; await putUser(env, u); }
      } catch (e) { console.error("check pending:", e.message); }
      return out(publicAccount(await getUser(env, email), env));
    }
    return out(publicAccount(u, env));
  }

  if (path === "/pay/create" && request.method === "POST") {
    if (body.agree !== true) return out({ error: "agree_required" }, 400);
    if (await overLimit(env, `rl:pay:${email}`, 5, 3600)) return out({ error: "rate_limited" }, 429);
    const p = await yk(env, "POST", "/payments", {
      amount: { value: price(env), currency: "RUB" },
      capture: true,
      confirmation: { type: "redirect", return_url: `${env.SITE_URL}#paid`, locale: body.lang === "en" ? "en_US" : "ru_RU" },
      save_payment_method: recurringOn(env),
      description: `CashLab, тариф «Основатель» на 1 месяц (${email})`.slice(0, 128),
      metadata: { email, kind: "first" },
    });
    u.pending = p.id;
    await putUser(env, u);
    return out({ url: p.confirmation?.confirmation_url });
  }

  if (path === "/pay/cancel" && request.method === "POST") {
    u.auto = false;
    u.pm = null;
    u.card = null;
    await putUser(env, u);
    return out(publicAccount(u, env));
  }

  return out({ error: "not_found" }, 404);
}

// ---------- уведомления от ЮKassa ----------
// Телу уведомления не доверяем: берём из него только id и перепроверяем платёж через API.
export async function handleWebhook(request, env) {
  const body = await request.json().catch(() => null);
  const id = body?.object?.id;
  if (typeof id !== "string" || !/^[\w-]{10,64}$/.test(id) || !String(body.event || "").startsWith("payment.")) return new Response("ignored", { status: 200 });
  const p = await yk(env, "GET", `/payments/${id}`); // ошибка → 500, ЮKassa повторит уведомление
  if (p.status === "succeeded") await applyPayment(env, p);
  else if (p.status === "canceled") {
    const email = normEmail(p.metadata?.email);
    if (email) {
      const u = await getUser(env, email);
      if (u.pending === p.id) { delete u.pending; await putUser(env, u); }
      // Карта больше не принимает автосписания — выключаем автопродление.
      if (p.metadata?.kind === "renew" && p.cancellation_details?.reason === "permission_revoked") {
        u.auto = false; u.pm = null; u.card = null; await putUser(env, u);
      }
    }
  }
  return new Response("ok", { status: 200 });
}

// ---------- автопродление: раз в день по расписанию ----------
export async function renewDue(env) {
  if (!recurringOn(env)) return { checked: 0, charged: 0 };
  const now = Date.now();
  let cursor, checked = 0, charged = 0;
  do {
    const page = await env.DB.list({ prefix: "u:", cursor });
    cursor = page.list_complete ? undefined : page.cursor;
    for (const k of page.keys) {
      const u = await env.DB.get(k.name, "json");
      if (!u?.auto || !u.pm) continue;
      // Списываем за сутки до конца периода; если не вышло — ещё пару дней после.
      if (u.paidUntil - now > DAY || now - u.paidUntil > 3 * DAY) continue;
      checked++;
      const tryKey = `renew:${u.email}:${u.paidUntil}`;
      const tries = Number(await env.DB.get(tryKey)) || 0;
      if (tries >= RENEW_ATTEMPTS) continue;
      await env.DB.put(tryKey, String(tries + 1), { expirationTtl: 10 * 86400 });
      try {
        // Ключ идемпотентности привязан к периоду и попытке: повторный запуск не спишет дважды.
        const idem = (await sha256(`${u.email}|${u.paidUntil}|${tries}`)).slice(0, 48);
        const p = await yk(env, "POST", "/payments", {
          amount: { value: price(env), currency: "RUB" },
          capture: true,
          payment_method_id: u.pm,
          description: `CashLab, продление тарифа «Основатель» (${u.email})`.slice(0, 128),
          metadata: { email: u.email, kind: "renew" },
        }, idem);
        if (await applyPayment(env, p)) charged++;
      } catch (e) {
        console.error("renew", u.email, e.message);
      }
    }
  } while (cursor);
  return { checked, charged };
}

// ---------- бесплатный лимит запросов к AI ----------
export async function freeQuotaExceeded(env, ip) {
  const max = Number(env.FREE_PER_DAY) || 10;
  const day = new Date().toISOString().slice(0, 10);
  return overLimit(env, `q:${ip}:${day}`, max, 2 * 86400);
}
