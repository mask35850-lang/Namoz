// Намоз вақтлари — service worker: офлайн ишлаш ва билдиришномалар
const CACHE = "namoz-v7";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/badge.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Аввал интернетдан (янгиланиш келсин), бўлмаса кэшдан
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // Шрифтлар: аввал кэшдан (тез очилсин), орқада янгиланади
  if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(CACHE).then(c => c.match(e.request).then(hit => {
      const net = fetch(e.request).then(r => { if (r.ok || r.type === "opaque") c.put(e.request, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })));
    return;
  }
  if (u.origin !== location.origin) return;
  // GitHub 10 дақиқа сақлаб туради: ҳар сафар энг янгисини сўраймиз
  e.respondWith(fetch(u.href, { cache: "no-cache" }).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
});
// ---- Сервердан келадиган билдиришнома (илова ёпиқ бўлса ҳам) ----
const D = Math.PI / 180;
const P = { fajr: 15.5, isha: 15.5, sunAng: 0.5, maghAng: 1.0, off: { fajr: -0.5, sun: -2.5, dhuhr: -0.5, asr: -0.5, magh: 2.5, isha: -0.5 } };
function julian(y, m, d) { if (m <= 2) { y--; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
function sunPos(jd) {
  const d = jd - 2451545.0, g = (357.529 + 0.98560028 * d) % 360, q = (280.459 + 0.98564736 * d) % 360,
    L = (q + 1.915 * Math.sin(g * D) + 0.020 * Math.sin(2 * g * D)) % 360, e = 23.439 - 0.00000036 * d;
  let RA = Math.atan2(Math.cos(e * D) * Math.sin(L * D), Math.cos(L * D)) / D / 15; RA = ((RA % 24) + 24) % 24;
  return { decl: Math.asin(Math.sin(e * D) * Math.sin(L * D)) / D, eqt: q / 15 - RA };
}
function calc(y, m, d, lat, lng) {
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
  const adj = 5 - lng / 15, out = {};
  for (const k in r) out[k] = Math.ceil((r[k] + adj) * 60 + P.off[k] - 1e-9);
  return out;
}
async function settings() {
  try { const r = await caches.match("/__namoz_settings"); return r ? await r.json() : null; } catch (e) { return null; }
}
async function buildNote() {
  const s = await settings();
  const fall = { title: "Намоз вақтлари", body: "Намоз вақти яқинлашди", tag: "namoz" };
  if (!s) return fall;
  const t = new Date(Date.now() + 5 * 3600000), nowMin = t.getUTCHours() * 60 + t.getUTCMinutes();
  const tt = calc(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), s.lat, s.lng);
  const hm = m => String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  let best = null;
  for (const k of ["fajr", "dhuhr", "asr", "magh", "isha"]) for (const o of s.offs) {
    const late = nowMin - (tt[k] - o);           // хабар неча дақиқа кечикиб келди
    if (late >= -1 && late <= 6 && (!best || Math.abs(late) < Math.abs(best.late))) best = { k, o, late };
  }
  if (!best) return fall;
  const n = s.names[best.k], at = hm(tt[best.k]);
  return best.o === 0
    ? { title: n + s.entered, body: at + " · " + s.city, tag: "namoz-" + best.k }
    : { title: n + s.left1 + best.o + s.left2, body: n + " " + at + " · " + s.city, tag: "namoz-" + best.k + "-" + best.o };
}
self.addEventListener("push", e => {
  e.waitUntil((async () => {
    let d = null;
    try { d = e.data ? e.data.json() : null; } catch (x) { d = null; }
    if (!d || !d.title) d = await buildNote();
    return self.registration.showNotification(d.title, { body: d.body || "", tag: d.tag || "namoz", icon: "icons/icon-192.png", badge: "icons/badge.png" });
  })());
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow("./")));
});
