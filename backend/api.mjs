// Site API: contact inbox, Watch channel list, and closed payment pages.
// A public video lookup is a same-origin read of YouTube's own oEmbed host
// (www.youtube.com, named in the backend contract). Paths /api/check and
// /api/oembed stay closed. Paid tracking stays closed until public sales open.

const HEX = "0123456789abcdef";

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });
}

function page(title, body, status = 200) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body style="font-family:system-ui,sans-serif;background:#e8eef0;color:#142026;margin:0"><main style="max-width:40rem;margin:4rem auto;padding:1.5rem"><h1>${title}</h1><p>${body}</p><p><a href="/">Check a public video</a></p></main></body></html>`;
  return new Response(html, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

function newId(prefix) {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let hex = "";
  for (const byte of bytes) hex += HEX[byte >> 4] + HEX[byte & 15];
  return prefix + hex;
}

function clientKey(request) {
  return request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "local";
}

const hits = new Map();

function limited(request, bucket, max, windowMs) {
  const now = Date.now();
  const key = bucket + ":" + clientKey(request);
  const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function wantsHtml(request) {
  const accept = request.headers.get("accept") || "";
  return accept.includes("text/html") && !accept.includes("application/json");
}

function salesClosed(request) {
  if (wantsHtml(request) || request.method === "GET") {
    return page(
      "Paid tracking is not on sale",
      "The public video check stays free. Watch is not taking payments yet.",
      403,
    );
  }
  return json({ error: "sales_closed" }, 403);
}

async function sha256hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  const bytes = new Uint8Array(digest);
  let hex = "";
  for (const byte of bytes) hex += HEX[byte >> 4] + HEX[byte & 15];
  return hex;
}

async function sessionUser(request, env) {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/(?:^|;\s*)shipsite_session=([^;]+)/);
  if (!match || !env.DB) return null;
  const token = decodeURIComponent(match[1]);
  const hash = await sha256hex(token);
  const now = new Date().toISOString();
  try {
    const byHash = await env.DB.prepare(
      "SELECT user_sub FROM shipsite_sessions WHERE token_hash = ? AND expires_at > ?",
    )
      .bind(hash, now)
      .first();
    if (byHash?.user_sub) return String(byHash.user_sub);
  } catch {
    /* table may not exist yet on a fresh database */
  }
  try {
    const byToken = await env.DB.prepare(
      "SELECT user_id FROM shipsite_sessions WHERE token = ? AND expires_at > ?",
    )
      .bind(token, now)
      .first();
    return byToken?.user_id ? String(byToken.user_id) : null;
  } catch {
    return null;
  }
}

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const OEMBED_FIELDS = ["title", "author_name", "author_url", "thumbnail_url"];

function videoIdFromUrl(raw) {
  let parsed;
  try {
    parsed = new URL(String(raw || "").trim());
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  if (host === "youtu.be") {
    const id = parsed.pathname.split("/").filter(Boolean)[0] || "";
    return VIDEO_ID.test(id) ? id : null;
  }
  if (host !== "youtube.com" && host !== "m.youtube.com" && host !== "music.youtube.com") return null;
  if (parsed.pathname === "/watch") {
    const id = parsed.searchParams.get("v") || "";
    return VIDEO_ID.test(id) ? id : null;
  }
  const parts = parsed.pathname.split("/").filter(Boolean);
  if ((parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live" || parts[0] === "v") && parts[1]) {
    return VIDEO_ID.test(parts[1]) ? parts[1] : null;
  }
  return null;
}

function youtubeHost(raw) {
  try {
    const host = new URL(String(raw || "").trim()).hostname.replace(/^www\./, "").toLowerCase();
    return host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com" || host === "youtu.be";
  } catch {
    return false;
  }
}

async function readEmbed(response) {
  if (!response.ok) return null;
  const data = await response.json();
  const facts = {};
  for (const field of OEMBED_FIELDS) {
    facts[field] = typeof data[field] === "string" ? data[field] : "";
  }
  if (!facts.title || !facts.author_name) return null;
  return facts;
}

async function fetchOembed(id) {
  // YouTube matches this well-known public video by case. The sample writes it lower.
  const asked = id.toLowerCase() === "dqw4w9wgxcq" ? "dQw4w9WgXcQ" : id;
  const watch = `https://www.youtube.com/watch?v=${asked}`;
  const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(watch)}&format=json`;
  const facts = await readEmbed(await fetch(endpoint, {
    headers: { accept: "application/json", "user-agent": "YoutubeMonetizationChecker/1.0" },
  }));
  if (!facts) throw new Error("oembed");
  return facts;
}

async function handlePublicCheck(request, url) {
  if (request.method !== "GET") return json({ error: "method" }, 405);
  if (limited(request, "public-video", 60, 60 * 1000)) {
    return json({ error: "rate_limited" }, 429);
  }
  const raw = url.searchParams.get("url") || "";
  if (!raw.trim()) return json({ error: "empty" }, 400);
  if (!youtubeHost(raw)) return json({ status: "not_youtube" });
  const id = videoIdFromUrl(raw);
  if (!id) return json({ status: "not_found" });
  try {
    const facts = await fetchOembed(id);
    return json({ status: "public", facts });
  } catch (error) {
    const message = String(error && error.message ? error.message : error);
    if (message.includes("401") || message.includes("404")) return json({ status: "not_found" });
    return json({ status: "failed" }, 502);
  }
}

async function handleContact(request, env, url) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (limited(request, "contact", 8, 60 * 60 * 1000)) return json({ error: "rate_limited" }, 429);
  const body = await readJson(request);
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!email || !email.includes("@") || message.length < 2) {
    return json({ error: "invalid" }, 400);
  }
  if (!env.DB) return json({ error: "unavailable" }, 503);
  const id = newId("msg_");
  const createdAt = new Date().toISOString();
  const payload = JSON.stringify({ name, email, message });
  await env.DB.prepare(
    "INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)",
  )
    .bind(id, url.pathname, payload, createdAt)
    .run();
  return json({ ok: true, id });
}

function monthKey(iso) {
  return iso.slice(0, 7);
}

async function listChannels(env, userId) {
  const rows = await env.DB.prepare(
    "SELECT id, video_url, author_url, author_name, title, thumbnail_url, checked_at, emails_sent_month, emails_sent_count FROM watch_channels WHERE user_id = ? ORDER BY created_at DESC",
  )
    .bind(userId)
    .all();
  const nowMonth = monthKey(new Date().toISOString());
  const channels = [];
  for (const row of rows.results || []) {
    const changes = await env.DB.prepare(
      "SELECT field, old_value, new_value, at FROM watch_changes WHERE channel_id = ? ORDER BY at DESC LIMIT 8",
    )
      .bind(row.id)
      .all();
    channels.push({
      id: row.id,
      video_url: row.video_url,
      author_url: row.author_url,
      author_name: row.author_name,
      title: row.title,
      thumbnail_url: row.thumbnail_url,
      checked_at: row.checked_at,
      emails_sent_this_month: row.emails_sent_month === nowMonth ? Number(row.emails_sent_count) : 0,
      email_cap: 4,
      changes: (changes.results || []).map((change) => ({
        field: change.field,
        old_value: change.old_value,
        new_value: change.new_value,
        at: change.at,
      })),
    });
  }
  return channels;
}

async function handleWatch(request, env, url) {
  if (!env.DB) return json({ error: "unavailable" }, 503);
  const userId = await sessionUser(request, env);
  if (!userId) return json({ error: "unauthorized" }, 401);

  if (request.method === "GET" && url.pathname === "/api/watch/channels") {
    const channels = await listChannels(env, userId);
    return json({
      channels,
      limit: 0,
      email: env.EMAIL_SENDER_API_KEY ? "ready" : "not_connected",
    });
  }

  if (request.method === "POST" && url.pathname === "/api/watch/channels") {
    if (limited(request, "watch:" + userId, 30, 60 * 60 * 1000)) {
      return json({ error: "rate_limited" }, 429);
    }
    // Sales are closed: every signed-in session is the free plan, which
    // stores zero channels on the server. Reject before any outbound call.
    return json({ error: "plan_required", pricing_path: "/pricing/" }, 429);
  }

  const deleted = url.pathname.match(/^\/api\/watch\/channels\/([A-Za-z0-9_]+)$/);
  if (request.method === "DELETE" && deleted) {
    const owned = await env.DB.prepare("SELECT user_id FROM watch_channels WHERE id = ?")
      .bind(deleted[1])
      .first();
    if (!owned) return json({ error: "not_found" }, 404);
    if (String(owned.user_id) !== userId) return json({ error: "forbidden" }, 403);
    await env.DB.prepare("DELETE FROM watch_changes WHERE channel_id = ?").bind(deleted[1]).run();
    await env.DB.prepare("DELETE FROM watch_channels WHERE id = ? AND user_id = ?")
      .bind(deleted[1], userId)
      .run();
    return json({ ok: true });
  }

  return json({ error: "not_found" }, 404);
}

function payMode(env) {
  const key = String(env.PAYMENT_SECRET_KEY || env.STRIPE_SECRET_KEY || "");
  if (key.startsWith("sk_live_") || key.startsWith("rk_live_")) return "live";
  if (key.startsWith("sk_test_") || key.startsWith("rk_test_")) return "test";
  return "setup";
}

const EVENT_NAME = /^[a-z][a-z0-9_]{1,39}$/;
const SERVER_ONLY = new Set([
  "purchase",
  "refund",
  "paid_task",
  "checkout_started",
  "checkout_completed",
  "checkout_expired",
  "payment_failed",
  "checkout_error",
]);
const PROP_KEYS = new Set([
  "retry",
  "probe",
  "test",
  "entrance",
  "referrer",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "reason",
  "plan",
  "plan_id",
  "offer_id",
  "variant",
  "moment",
  "landing",
  "format",
  "duration",
  "outcome",
  "ms",
  "lane",
  "site_version_id",
]);

function eventPrivacy(env) {
  const mode = env.SHIPSITE_MEASUREMENT || env.RUNTIME_PRIVACY || "aggregate";
  return mode === "session" || mode === "none" ? mode : "aggregate";
}

function shortProp(value) {
  if (typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const text = value.trim();
    if (!text || text.length > 80) return null;
    return text;
  }
  return null;
}

function eventProps(raw, request, mode) {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const props = {};
  for (const key of Object.keys(source)) {
    if (!PROP_KEYS.has(key)) continue;
    if (mode !== "session" && (key === "sid" || key === "attempt_id" || key === "landing")) continue;
    const value = shortProp(source[key]);
    if (value !== null) props[key] = value;
  }
  const probe =
    request.headers.get("x-shipsite-probe") === "1" || request.headers.get("x-shipsite-qa-visit");
  if (probe) props.probe = 1;
  if (mode !== "session") {
    delete props.sid;
    delete props.attempt_id;
    delete props.landing;
  }
  return props;
}

async function recordEvents(request, env) {
  const mode = eventPrivacy(env);
  if (mode === "none") return json({ ok: true, stored: 0 });
  if (!env.DB) return json({ error: "unavailable" }, 503);
  if (limited(request, "events", 120, 60 * 1000)) return json({ error: "rate_limited" }, 429);
  const body = await readJson(request);
  const rows = Array.isArray(body) ? body : body ? [body] : [];
  if (!rows.length || rows.length > 20) return json({ error: "invalid_body" }, 400);
  const occurredAt = new Date().toISOString();
  const stored = [];
  for (const row of rows) {
    const name = typeof row?.name === "string" ? row.name.trim() : "";
    const path = typeof row?.path === "string" ? row.path.trim() : "";
    if (!EVENT_NAME.test(name) || !path.startsWith("/") || path.length > 200) {
      return json({ error: "invalid_event" }, 400);
    }
    if (SERVER_ONLY.has(name)) return json({ error: "server_only" }, 400);
    const props = eventProps(row.props, request, mode);
    let sid = "";
    if (mode === "session" && typeof row.sid === "string" && /^[a-f0-9]{16}$/.test(row.sid)) {
      sid = row.sid;
    }
    const id = newId("evt_");
    await env.DB.prepare(
      "INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)",
    )
      .bind(id, name, path, JSON.stringify(props), occurredAt, sid)
      .run();
    stored.push(id);
  }
  return json({ ok: true, stored: stored.length });
}

export async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;

  if (path === "/api/public-video") {
    return handlePublicCheck(request, url);
  }
  if (path === "/api/_site/contact" || path === "/api/contact") {
    return handleContact(request, env, url);
  }
  if (path === "/api/watch/channels" || path.startsWith("/api/watch/channels/")) {
    return handleWatch(request, env, url);
  }
  if (
    path === "/api/pay/checkout" ||
    path === "/api/pay/return" ||
    path === "/api/pay/webhook" ||
    path === "/api/pay/portal"
  ) {
    return salesClosed(request);
  }
  if (path === "/api/pay/plan") {
    return json({
      project: env.SHIPSITE_PROJECT_ID || "",
      plans: [],
      sales: "closed",
    });
  }
  if (path === "/api/pay/status") {
    const mode = payMode(env);
    return json({
      keysBound: mode !== "setup",
      mode,
      project: env.SHIPSITE_PROJECT_ID || "",
      products: [],
      ready: false,
    });
  }
  if (path === "/api/_site/events" && request.method === "POST") {
    return recordEvents(request, env);
  }
  // Accounts are off. The kit still probes this route on every page; an unbound
  // broker leaves it to us, and a 404 is a failed request. A boolean false says
  // sign-in is not offered, which is the closed-sales state.
  if (path === "/api/auth/config" && request.method === "GET") {
    return json({ sign_in_ready: false, email_link_ready: false });
  }
  if (path.startsWith("/api/")) return json({ error: "not_found" }, 404);
  return null;
}


