// Намоз вақтлари — service worker: офлайн ишлаш ва билдиришномалар
const CACHE = "namoz-v36";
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
  const s = await settings(), C = self.NamozCore, now = Date.now();
  if (s && s.testAt && now - s.testAt < 180000) { s.testAt = 0; try { const c = await caches.open("namoz-settings"); await c.put("/__namoz_settings", new Response(JSON.stringify(s), { headers: { "Content-Type": "application/json" } })); } catch (x) {} return { title: s.title || "Намоз вақтлари", body: (s.testBody || "Эслатма ишлаяпти") + " ✓", tag: "namoz-test" }; }
  return C.makeNote(s, now, 6) || C.nagNote(s, now, false) || { title: (s && s.title) || "Намоз вақтлари", body: (s && s.fallBody) || "Намоз вақти яқинлашди", tag: "namoz" };
}
function showNote(d, s) {
  const opt = { body: d.body || "", tag: d.tag || "namoz", icon: "icons/icon-192.png", badge: "icons/badge.png", renotify: true, data: { k: d.k || null, d: d.d || null } };
  if (d.nag && s && s.doneBtn) opt.actions = [{ action: "done", title: s.doneBtn }];
  return self.registration.showNotification(d.title, opt);
}
self.addEventListener("push", e => {
  e.waitUntil((async () => {
    let d = null;
    try { d = e.data ? e.data.json() : null; } catch (x) { d = null; }
    const s = await settings();
    if (!d || !d.title) d = await buildNote();
    return showNote(d, s);
  })());
});
// «Ўқидим» тугмаси (Android): белгини сақлаймиз ва серверга юборамиз
async function markDone(k, d) {
  const c = await caches.open("namoz-settings");
  let m = {}; try { const r = await c.match("/__namoz_marks"); if (r) m = await r.json(); } catch (x) {}
  const l = m[d] || []; if (l.indexOf(k) < 0) l.push(k); m[d] = l;
  await c.put("/__namoz_marks", new Response(JSON.stringify(m), { headers: { "Content-Type": "application/json" } }));
  const s = await settings();
  if (s) { if (s.doneD === d) { s.doneL = Array.from(new Set((s.doneL || []).concat(l))); } else { s.doneD = d; s.doneL = l.slice(); }
    await c.put("/__namoz_settings", new Response(JSON.stringify(s), { headers: { "Content-Type": "application/json" } })); }
  try {
    const sub = await self.registration.pushManager.getSubscription();
    if (sub && s && s.push) await fetch(s.push + "/mark", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint, d, list: s.doneD === d ? s.doneL : l }) });
  } catch (x) {}
}
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const dt = e.notification.data || {};
  if (e.action === "done" && dt.k && dt.d) { e.waitUntil(markDone(dt.k, dt.d)); return; }
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow("./")));
});
