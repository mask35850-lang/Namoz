// Намоз вақтлари — эслатма сервери (Cloudflare Worker)
// Ҳар дақиқада ишлайди: кимнинг намоз вақти (ёки «15 дақиқа қолди» вақти) келган бўлса,
// ўша телефонга уведомление юборади. Илова ёпиқ бўлса ҳам келади.
//
// Созламалар wrangler.jsonc'да: ҳар дақиқалик соат ва маълумот омбори (Durable Object).
// Cloudflare'да GitHub'дан ўзи олиб ўрнатади.
import { DurableObject } from "cloudflare:workers";

const TZ = 5; // Ўзбекистон, UTC+5
const OFFS = [0, 10, 15, 20, 30];
const PRAYERS = ["fajr", "dhuhr", "asr", "magh", "isha"];
const MAX_SUBS = 5000;
const SUBJECT = "https://mask35850-lang.github.io/Namoz/";

// Иловадаги рўйхат билан бир хил тартибда бўлиши шарт
const CITIES = [
  [41.30, 69.24], [40.38, 71.04], [39.67, 66.97], [39.78, 64.42], [40.90, 72.28], [41.00, 71.64],
  [40.37, 71.79], [40.46, 71.72], [40.14, 67.88], [40.52, 68.78], [40.12, 65.37], [38.85, 65.77],
  [37.29, 67.30], [41.54, 60.64], [41.54, 60.39], [42.48, 59.62],
];

// ---------- Намоз вақтлари ҳисоби (иловадаги билан бир хил) ----------
const D = Math.PI / 180;
const P = { fajr: 15.5, isha: 15.5, sunAng: 0.5, maghAng: 1.0, off: { fajr: -0.5, sun: -2.5, dhuhr: -0.5, asr: -0.5, magh: 2.5, isha: -0.5 } };
function julian(y, m, d) { if (m <= 2) { y--; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
function sunPos(jd) {
  const d = jd - 2451545.0, g = (357.529 + 0.98560028 * d) % 360, q = (280.459 + 0.98564736 * d) % 360,
    L = (q + 1.915 * Math.sin(g * D) + 0.020 * Math.sin(2 * g * D)) % 360, e = 23.439 - 0.00000036 * d;
  let RA = Math.atan2(Math.cos(e * D) * Math.sin(L * D), Math.cos(L * D)) / D / 15; RA = ((RA % 24) + 24) % 24;
  return { decl: Math.asin(Math.sin(e * D) * Math.sin(L * D)) / D, eqt: q / 15 - RA };
}
export function calc(y, m, d, lat, lng) {
  const jd = julian(y, m, d) - lng / 360;
  const fix = h => ((h % 24) + 24) % 24;
  const mid = t => fix(12 - sunPos(jd + t).eqt);
  const sat = (ang, t, dir) => {
    const dc = sunPos(jd + t).decl;
    const x = (-Math.sin(ang * D) - Math.sin(dc * D) * Math.sin(lat * D)) / (Math.cos(dc * D) * Math.cos(lat * D));
    const v = Math.acos(Math.max(-1, Math.min(1, x))) / D / 15; return mid(t) + (dir < 0 ? -v : v);
  };
  const asr = (f, t) => { const dc = sunPos(jd + t).decl; return sat(-Math.atan(1 / (f + Math.tan(Math.abs(lat - dc) * D))) / D, t, 1); };
  const r = { fajr: sat(P.fajr, 5 / 24, -1), sun: sat(P.sunAng, 6 / 24, -1), dhuhr: mid(12 / 24), asr: asr(2, 13 / 24), magh: sat(P.maghAng, 18 / 24, 1), isha: sat(P.isha, 18 / 24, 1) };
  const adj = TZ - lng / 15, out = {};
  for (const k in r) out[k] = Math.ceil((r[k] + adj) * 60 + P.off[k] - 1e-9);
  return out;
}

// ---------- Ёрдамчилар ----------
const enc = new TextEncoder();
function b64u(buf) { let s = ""; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json", ...CORS } });

// VAPID калитлари биринчи ишга тушганда ўзи яратилади ва KV'да сақланади
async function vapid(env) {
  let v = await env.SUBS.get("vapid", "json");
  if (!v) {
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    v = { priv: await crypto.subtle.exportKey("jwk", kp.privateKey), pub: b64u(await crypto.subtle.exportKey("raw", kp.publicKey)) };
    await env.SUBS.put("vapid", JSON.stringify(v));
  }
  return v;
}
async function vapidHeader(v, endpoint, cache) {
  const aud = new URL(endpoint).origin;
  if (cache[aud]) return cache[aud];
  const key = await crypto.subtle.importKey("jwk", v.priv, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const head = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SUBJECT })));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(head + "." + body));
  return (cache[aud] = `vapid t=${head}.${body}.${b64u(sig)}, k=${v.pub}`);
}
async function loadSubs(env) { return (await env.SUBS.get("subs", "json")) || {}; }

function validSub(b) {
  const s = b && b.sub;
  if (!s || typeof s.endpoint !== "string" || s.endpoint.length > 1000 || !s.endpoint.startsWith("https://")) return null;
  if (!s.keys || typeof s.keys.p256dh !== "string" || typeof s.keys.auth !== "string" || s.keys.p256dh.length > 200 || s.keys.auth.length > 50) return null;
  const city = Number(b.city);
  if (!Number.isInteger(city) || city < 0 || city >= CITIES.length) return null;
  const offs = Array.isArray(b.offs) ? [...new Set(b.offs.map(Number).filter(o => OFFS.includes(o)))] : [0];
  return { endpoint: s.endpoint, city, offs: offs.length ? offs : [0], juma: b.juma === true, at: Date.now() };
}

// ---------- Маълумот омбори ----------
export class Store extends DurableObject {
  async getVal(k) { const v = await this.ctx.storage.get(k); return v === undefined ? null : v; }
  async setVal(k, v) { await this.ctx.storage.put(k, v); }
}
function withDb(env) {
  if (env.SUBS) return env; // эски усул (KV) ҳам ишлайверади
  const stub = env.STORE.get(env.STORE.idFromName("main"));
  return { SUBS: {
    async get(k, type) { const v = await stub.getVal(k); return v == null ? null : (type === "json" ? JSON.parse(v) : v); },
    async put(k, v) { await stub.setVal(k, v); },
  } };
}

// ---------- Ҳар дақиқалик текширув ----------
export async function runMinute(env, nowMs = Date.now()) {
  const subs = await loadSubs(env);
  const list = Object.values(subs);
  if (!list.length) return { sent: 0 };
  const t = new Date(nowMs + TZ * 3600000);
  const nowMin = t.getUTCHours() * 60 + t.getUTCMinutes();
  const times = {};
  const due = list.filter(s => {
    const tt = times[s.city] || (times[s.city] = calc(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), CITIES[s.city][0], CITIES[s.city][1]));
    if (s.juma && t.getUTCDay() === 5 && nowMin === 600) return true; // жума куни 10:00
    return PRAYERS.some(k => s.offs.some(o => tt[k] - o === nowMin));
  });
  if (!due.length) return { sent: 0 };
  const v = await vapid(env), cache = {};
  let changed = false, sent = 0;
  // Бепул режимда бир марта ишлашда 50 тагача сўров мумкин
  await Promise.all(due.slice(0, 45).map(async s => {
    try {
      const r = await fetch(s.endpoint, { method: "POST", headers: { Authorization: await vapidHeader(v, s.endpoint, cache), TTL: "300", Urgency: "high", "Content-Length": "0" } });
      if (r.status === 404 || r.status === 410) { delete subs[s.endpoint]; changed = true; } else if (r.ok) sent++;
    } catch (e) { /* кейинги дақиқада яна уриниб кўрилади */ }
  }));
  if (changed) await env.SUBS.put("subs", JSON.stringify(subs));
  return { sent, due: due.length };
}

export default {
  async fetch(req, rawEnv) {
    const env = withDb(rawEnv);
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    if (req.method === "GET" && url.pathname === "/vapid") return json({ key: (await vapid(env)).pub });
    if (req.method === "GET" && url.pathname === "/") return json({ ok: true, name: "namoz-push", subs: Object.keys(await loadSubs(env)).length });
    if (req.method === "POST" && (url.pathname === "/subscribe" || url.pathname === "/unsubscribe")) {
      let b; try { b = await req.json(); } catch (e) { return json({ error: "bad json" }, 400); }
      const subs = await loadSubs(env);
      if (url.pathname === "/unsubscribe") {
        const ep = b && b.endpoint;
        if (typeof ep === "string" && subs[ep]) { delete subs[ep]; await env.SUBS.put("subs", JSON.stringify(subs)); }
        return json({ ok: true });
      }
      const s = validSub(b);
      if (!s) return json({ error: "bad subscription" }, 400);
      if (!subs[s.endpoint] && Object.keys(subs).length >= MAX_SUBS) return json({ error: "full" }, 503);
      subs[s.endpoint] = s;
      await env.SUBS.put("subs", JSON.stringify(subs));
      return json({ ok: true });
    }
    return json({ error: "not found" }, 404);
  },
  async scheduled(event, rawEnv, ctx) {
    ctx.waitUntil(runMinute(withDb(rawEnv), event.scheduledTime || Date.now()));
  },
};
