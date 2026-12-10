// Намоз вақтлари — эслатма сервери (Cloudflare Worker)
// Ҳар дақиқада ишлайди: кимнинг намоз вақти (ёки «15 дақиқа қолди» вақти) келган бўлса,
// ўша телефонга уведомление юборади. Илова ёпиқ бўлса ҳам келади.
//
// Созламалар wrangler.jsonc'да: ҳар дақиқалик соат ва маълумот омбори (Durable Object).
// Cloudflare'да GitHub'дан ўзи олиб ўрнатади.
import { DurableObject } from "cloudflare:workers";
import LINKS from "./assetlinks.json";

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
function b64d(str) { str = str.replace(/-/g, "+").replace(/_/g, "/"); while (str.length % 4) str += "="; const b = atob(str), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
function cat(...a) { const n = a.reduce((x, y) => x + y.length, 0), o = new Uint8Array(n); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; }
async function hkdf(salt, ikm, info, len) { const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]); return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8)); }
// RFC 8291: push хабарини шифрлаш (aes128gcm) — iPhone учун хабар ичи бўш бўлмаслиги керак
export async function encryptPush(keys, text) {
  const uaPub = b64d(keys.p256dh), auth = b64d(keys.auth);
  const as = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", as.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, as.privateKey, 256));
  const ikm = await hkdf(auth, ecdh, cat(enc.encode("WebPush: info\0"), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(enc.encode(text), new Uint8Array([2]))));
  const head = new Uint8Array(21); head.set(salt, 0); new DataView(head.buffer).setUint32(16, 4096); head[20] = 65;
  return cat(head, asPub, ct);
}
async function sendPush(v, s, cache, ttl, payload) {
  const h = { Authorization: await vapidHeader(v, s.endpoint, cache), TTL: String(ttl), Urgency: "high" };
  let body = null;
  if (s.keys) { body = await encryptPush(s.keys, JSON.stringify(payload || { v: 1 })); h["Content-Encoding"] = "aes128gcm"; h["Content-Type"] = "application/octet-stream"; }
  else h["Content-Length"] = "0";
  const r = await fetch(s.endpoint, { method: "POST", headers: h, body });
  s.last = { ts: Date.now(), st: r.status };
  return r;
}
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
  return { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth }, city, offs: offs.length ? offs : [0], juma: b.juma === true, nag: b.nag === true, ev: b.ev !== false, lang: ["cyr", "lat", "ru"].includes(b.lang) ? b.lang : "cyr", at: Date.now() };
}

// «Ўқимагунча қўймайди»: намоз ойнаси ичида ҳар 15 дақиқада, вақт тугашига 20 дақиқа қолганда — агар белгиланмаган бўлса
export function nagDue(tt, nowMin, done) {
  const W = { fajr: [tt.fajr, tt.sun], dhuhr: [tt.dhuhr, tt.asr], asr: [tt.asr, tt.magh], magh: [tt.magh, tt.isha], isha: [tt.isha, Math.min(tt.isha + 150, 1439)] };
  for (const k of PRAYERS) {
    const [s, e] = W[k];
    if (nowMin <= s || nowMin >= e || (done && done.includes(k))) continue;
    const el = nowMin - s;
    if ((el >= 15 && el % 15 === 0 && nowMin <= e - 10) || nowMin === e - 20) return k;
  }
  return null;
}
function tkDate(t) { return t.getUTCFullYear() + "-" + String(t.getUTCMonth() + 1).padStart(2, "0") + "-" + String(t.getUTCDate()).padStart(2, "0"); }

// ---------- Масжидлар ва жамоат вақтлари ----------
const JKEYS = ["fajr", "dhuhr", "asr", "magh", "isha", "juma"];
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
function km(a, b, c, d) { const R = Math.PI / 180, x = Math.sin((c - a) * R / 2) ** 2 + Math.cos(a * R) * Math.cos(c * R) * Math.sin((d - b) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); }
function okLL(la, lo) { return typeof la === "number" && typeof lo === "number" && la > 36 && la < 46.5 && lo > 55 && lo < 74; }
function cleanName(n) { return typeof n === "string" ? n.replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, 60) : ""; }
// Масжид номида ҳавола, телефон рақам, реклама бўлмасин
function badName(n) { return /https?:|www\.|t\.me|@|\.(com|uz|ru|org|net)\b/i.test(n) || /\d{5,}/.test(n.replace(/[\s-]/g, "")); }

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

// ---------- Муборак кунлар эслатмаси (кечқурун 20:00 да) ----------
let HF = null; try { HF = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" }); } catch (e) { HF = null; }
export function hijriW(y, m, d) {
  const dt = new Date(Date.UTC(y, m - 1, d, 12));
  if (HF) { try { const p = {}; HF.formatToParts(dt).forEach(x => { p[x.type] = x.value; }); const r = { d: +p.day, m: +p.month, y: +p.year }; if (r.m >= 1 && r.m <= 12 && r.d >= 1) return r; } catch (e) {} }
  // захира: жадвалли ҳижрий тақвим (±1 кун)
  const jd = Math.floor(dt / 86400000) + 2440588, l0 = jd - 1948440 + 10632, n = Math.floor((l0 - 1) / 10631), l1 = l0 - 10631 * n + 354;
  const j = Math.floor((10985 - l1) / 5316) * Math.floor(50 * l1 / 17719) + Math.floor(l1 / 5670) * Math.floor(43 * l1 / 15238);
  const l2 = l1 - Math.floor((30 - j) / 15) * Math.floor(17719 * j / 50) - Math.floor(j / 16) * Math.floor(15238 * j / 43) + 29;
  const mm = Math.floor(24 * l2 / 709); return { d: l2 - Math.floor(709 * mm / 24), m: mm, y: 30 * n + j - 30 };
}
const EVS = [[1, 1, 0, "ny"], [1, 10, 0, "ashura"], [3, 12, 0, "mavlid"], [7, 27, 1, "meroj"], [8, 15, 1, "baroat"], [9, 1, 0, "ramstart"], [9, 27, 1, "qadr"], [10, 1, 0, "fitr"], [12, 9, 0, "arafa"], [12, 10, 0, "adha"]];
const EVT = {
  cyr: { ny: "Ҳижрий янги йил", ashura: "Ашуро куни", mavlid: "Мавлид", meroj: "Меърож кечаси", baroat: "Бароат кечаси", ramstart: "Рамазон ойи бошланиши", qadr: "Қадр кечаси", fitr: "Рамазон ҳайити", arafa: "Арафа куни", adha: "Қурбон ҳайити",
    day: "Эртага — {e}.", night: "Бугун кечаси — {e}. Ибодат ва дуо билан ўтказинг.",
    tip: { ashura: " Ашуро куни рўза тутиш савоблидир.", arafa: " Арафа куни рўза тутиш савоблидир.", ramstart: " Рамазон муборак! Аниқ санани Ўзбекистон мусулмонлари идораси эълон қилади.", fitr: " Фитр садақасини ҳайит намозидан олдин беринг.", adha: " Ҳайит намози эрталаб масжидда." } },
  lat: { ny: "Hijriy yangi yil", ashura: "Ashuro kuni", mavlid: "Mavlid", meroj: "Me’roj kechasi", baroat: "Baroat kechasi", ramstart: "Ramazon oyi boshlanishi", qadr: "Qadr kechasi", fitr: "Ramazon hayiti", arafa: "Arafa kuni", adha: "Qurbon hayiti",
    day: "Ertaga — {e}.", night: "Bugun kechasi — {e}. Ibodat va duo bilan o‘tkazing.",
    tip: { ashura: " Ashuro kuni ro‘za tutish savoblidir.", arafa: " Arafa kuni ro‘za tutish savoblidir.", ramstart: " Ramazon muborak! Aniq sanani O‘zbekiston musulmonlari idorasi e’lon qiladi.", fitr: " Fitr sadaqasini hayit namozidan oldin bering.", adha: " Hayit namozi ertalab masjidda." } },
  ru: { ny: "Новый год по хиджре", ashura: "День Ашура", mavlid: "Мавлид", meroj: "Ночь Мирадж", baroat: "Ночь Бараат", ramstart: "Начало Рамадана", qadr: "Ночь Предопределения", fitr: "Ураза-байрам", arafa: "День Арафа", adha: "Курбан-байрам",
    day: "Завтра — {e}.", night: "Сегодня ночью — {e}. Проведите её в поклонении и дуа.",
    tip: { ashura: " Пост в день Ашура — достойное дело.", arafa: " Пост в день Арафа — достойное дело.", ramstart: " Благословенного Рамадана! Точную дату объявляет Управление мусульман Узбекистана.", fitr: " Выплатите закят аль-фитр до праздничного намаза.", adha: " Праздничный намаз — утром в мечети." } } };
// Шу куни (Тошкент вақти) кечқурун айтиладиган хабар: эртанги кун ёки бугун кечаси
export function eventNote(y, m, d, lang) {
  const t = new Date(Date.UTC(y, m - 1, d + 1)), h = hijriW(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  const e = EVS.find(x => x[0] === h.m && x[1] === h.d); if (!e) return null;
  const L = EVT[lang] || EVT.cyr, nm = L[e[3]];
  return { title: nm, body: (e[2] ? L.night : L.day).replace("{e}", nm) + (L.tip[e[3]] || ""), tag: "namoz-ev-" + e[3] };
}

// ---------- Ҳар дақиқалик текширув ----------
export async function runMinute(env, nowMs = Date.now()) {
  const subs = await loadSubs(env);
  const list = Object.values(subs);
  if (!list.length) return { sent: 0 };
  const t = new Date(nowMs + TZ * 3600000);
  const nowMin = t.getUTCHours() * 60 + t.getUTCMinutes();
  const times = {}, evMsg = {};
  if (nowMin === 1200) for (const lg of ["cyr", "lat", "ru"]) evMsg[lg] = eventNote(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), lg);
  const due = list.filter(s => {
    if (nowMin === 1200 && s.ev !== false && s.keys && evMsg[s.lang || "cyr"]) { s._pl = evMsg[s.lang || "cyr"]; return true; }
    const tt = times[s.city] || (times[s.city] = calc(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), CITIES[s.city][0], CITIES[s.city][1]));
    if (s.juma && t.getUTCDay() === 5 && nowMin === 600) return true; // жума куни 10:00
    if (PRAYERS.some(k => s.offs.some(o => tt[k] - o === nowMin))) return true;
    if (s.nag) { const d = s.done && s.done.d === tkDate(t) ? s.done.l : []; if (nagDue(tt, nowMin, d)) return true; }
    return false;
  });
  if (!due.length) return { sent: 0 };
  const v = await vapid(env), cache = {}, errs = [];
  let changed = false, sent = 0;
  // Бепул режимда бир марта ишлашда 50 тагача сўров мумкин
  await Promise.all(due.slice(0, 45).map(async s => {
    try {
      const pl = s._pl; delete s._pl;
      const r = await sendPush(v, s, cache, 1200, pl); changed = true;
      if (r.status === 404 || r.status === 410) { delete subs[s.endpoint]; changed = true; errs.push(r.status + " (o'chirildi)"); } else if (r.ok) sent++; else errs.push(r.status + " " + (await r.text()).slice(0, 120));
    } catch (e) { errs.push("xato " + (e && e.message)); }
  }));
  if (changed) await env.SUBS.put("subs", JSON.stringify(subs));
  await env.SUBS.put("diag", JSON.stringify({ ts: nowMs, due: due.length, sent, errs: errs.slice(0, 5) }));
  return { sent, due: due.length };
}

// ---------- OpenStreetMap'дан масжидлар (Overpass) ----------
const OVP = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
export function parseOsm(j) {
  const seen = {}, out = [];
  for (const e of (j.elements || [])) {
    const t = e.tags || {}, p = e.center || e;
    if (typeof p.lat !== "number") continue;
    const id = e.type.charAt(0) + e.id; if (seen[id]) continue; seen[id] = 1;
    out.push({ id, n: t["name:uz"] || t.name || t["name:ru"] || "", nr: t["name:ru"] || t.name || "", la: Math.round(p.lat * 1e6) / 1e6, lo: Math.round(p.lon * 1e6) / 1e6 });
  }
  return out;
}
async function overpass(la, lo, log = []) {
  const r = 'around:13000,' + la + ',' + lo;
  const q = '[out:json][timeout:25];(nwr["amenity"="place_of_worship"]["religion"="muslim"](' + r + ');nwr["building"="mosque"](' + r + '););out center 400;';
  for (const u of OVP) {
    try {
      const res = await fetch(u, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "namoz-vaqtlari/1.0 (mask35850-lang.github.io/Namoz)" }, body: "data=" + encodeURIComponent(q), signal: AbortSignal.timeout(20000) });
      if (!res.ok) { log.push(u.split("/")[2] + ":" + res.status); continue; }
      return parseOsm(await res.json());
    } catch (e) { log.push(u.split("/")[2] + ":" + (e && e.name)); }
  }
  return null;
}

export default {
  async fetch(req, rawEnv) {
    const env = withDb(rawEnv);
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    if (url.pathname === "/.well-known/assetlinks.json") return new Response(JSON.stringify(LINKS), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    if (req.method === "GET" && url.pathname === "/vapid") return json({ key: (await vapid(env)).pub });
    if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/status")) { const sb = await loadSubs(env), dg = await env.SUBS.get("diag", "json");
      return json({ ok: true, name: "namoz-push", subs: Object.keys(sb).length, list: Object.values(sb).map(x => ({ host: x.endpoint.split("/")[2], city: x.city, offs: x.offs, nag: !!x.nag, keys: !!x.keys, at: x.at, last: x.last || null })), lastSend: dg }); }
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
    if (req.method === "POST" && url.pathname === "/test") {
      let b; try { b = await req.json(); } catch (e) { return json({ error: "bad json" }, 400); }
      const subs = await loadSubs(env), sub = b && subs[b.endpoint];
      if (!sub) return json({ ok: false, error: "no sub" });
      const v = await vapid(env);
      try {
        const r = await sendPush(v, sub, {}, 120);
        if (r.status === 404 || r.status === 410) delete subs[sub.endpoint];
        await env.SUBS.put("subs", JSON.stringify(subs));
        return json({ ok: r.ok, status: r.status });
      } catch (e) { return json({ ok: false, error: String(e && e.message) }); }
    }
    if (req.method === "POST" && url.pathname === "/mark") {
      let b; try { b = await req.json(); } catch (e) { return json({ error: "bad json" }, 400); }
      const subs = await loadSubs(env), s = b && subs[b.endpoint];
      if (!s) return json({ ok: false });
      const l = Array.isArray(b.list) ? b.list.filter(k => PRAYERS.includes(k)) : [];
      if (typeof b.d !== "string" || !/^\d{4}-\d\d-\d\d$/.test(b.d)) return json({ error: "bad date" }, 400);
      s.done = { d: b.d, l }; await env.SUBS.put("subs", JSON.stringify(subs));
      return json({ ok: true });
    }
    if (req.method === "GET" && url.pathname === "/osm") {
      const la = parseFloat(url.searchParams.get("lat")), lo = parseFloat(url.searchParams.get("lon"));
      if (!okLL(la, lo)) return json({ error: "bad coords" }, 400);
      const cla = Math.round(la * 10) / 10, clo = Math.round(lo * 10) / 10, key = "osm:" + cla + ":" + clo;
      let c = await env.SUBS.get(key, "json");
      if (!c || Date.now() - c.ts > 7 * 86400000) {
        const log = [], fresh = await overpass(cla, clo, log);
        if (fresh) { c = { ts: Date.now(), list: fresh }; await env.SUBS.put(key, JSON.stringify(c)); }
        else if (!c) return json({ error: "overpass", log });
      }
      return json({ list: c.list.filter(m => km(la, lo, m.la, m.lo) <= 10), ts: c.ts });
    }
    if (req.method === "GET" && url.pathname === "/mosques") {
      const la = parseFloat(url.searchParams.get("lat")), lo = parseFloat(url.searchParams.get("lon"));
      const mq = (await env.SUBS.get("mq", "json")) || {}, out = {};
      for (const id in mq) { const m = mq[id]; if (!okLL(la, lo) || km(la, lo, m.la, m.lo) <= 30) out[id] = m; }
      return json({ list: out });
    }
    if (req.method === "POST" && (url.pathname === "/mosque" || url.pathname === "/jamoat")) {
      let b; try { b = await req.json(); } catch (e) { return json({ error: "bad json" }, 400); }
      const mq = (await env.SUBS.get("mq", "json")) || {};
      const la = Number(b && b.lat), lo = Number(b && b.lon);
      if (!okLL(la, lo)) return json({ error: "bad location" }, 400);
      if (url.pathname === "/mosque") {
        const n = cleanName(b.name); if (n.length < 2 || badName(n)) return json({ error: "bad name" }, 400);
        if (Object.keys(mq).length >= 5000) return json({ error: "full" }, 503);
        for (const id in mq) if (mq[id].u && km(la, lo, mq[id].la, mq[id].lo) < 0.03) return json({ error: "exists", id }, 409);
        const id = "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        mq[id] = { n, la, lo, u: 1, t: {}, at: Date.now() };
        await env.SUBS.put("mq", JSON.stringify(mq)); return json({ ok: true, id, m: mq[id] });
      }
      const id = typeof b.id === "string" && /^[nwu][0-9a-z]{1,24}$/.test(b.id) ? b.id : null;
      if (!id) return json({ error: "bad id" }, 400);
      if (id[0] === "u" && !mq[id]) return json({ error: "not found" }, 404);
      const t = {}; for (const k of JKEYS) { const v = b.t && b.t[k]; if (typeof v === "string" && HHMM.test(v)) t[k] = v; }
      const m = mq[id] || { n: cleanName(b.name), la, lo, t: {} };
      m.t = t; m.at = Date.now(); if (!m.n) m.n = cleanName(b.name); mq[id] = m;
      await env.SUBS.put("mq", JSON.stringify(mq)); return json({ ok: true, m });
    }
    return json({ error: "not found" }, 404);
  },
  async scheduled(event, rawEnv, ctx) {
    ctx.waitUntil(runMinute(withDb(rawEnv), event.scheduledTime || Date.now()));
  },
};
