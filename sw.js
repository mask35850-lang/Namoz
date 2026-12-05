// Намоз вақтлари — service worker: офлайн ишлаш ва билдиришномалар
const CACHE = "namoz-v12";
const SHELL = ["./", "index.html", "core.js", "content.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/badge.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Аввал интернетдан (янгиланиш келсин), бўлмаса кэшдан
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // Шрифтлар: аввал кэшдан (тез очилсин), орқада янгиланади
  if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com" || u.hostname === "api.alquran.cloud") {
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
importScripts("core.js");
async function settings() {
  try { const r = await caches.match("/__namoz_settings"); return r ? await r.json() : null; } catch (e) { return null; }
}
async function buildNote() {
  const s = await settings();
  return self.NamozCore.makeNote(s, Date.now(), 6) || { title: (s && s.title) || "Намоз вақтлари", body: (s && s.fallBody) || "Намоз вақти яқинлашди", tag: "namoz" };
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
