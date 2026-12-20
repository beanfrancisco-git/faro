// Faro: el service worker solo recibe avisos. No guarda nada en caché,
// así el celular siempre carga la versión nueva.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  const body = d.body || "Che, ¿cómo venís?";
  e.waitUntil(self.registration.showNotification(d.title || "Faro", {
    body,
    icon: "icon-192.png",
    badge: "icon-192.png",
    data: { url: d.url || "./?m=" + encodeURIComponent(body) + "#aviso" }
  }));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if ("navigate" in c) { try { await c.navigate(url); return c.focus(); } catch (err) {} }
    }
    return self.clients.openWindow(url);
  })());
});
