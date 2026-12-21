// Faro: el service worker solo recibe avisos. No guarda la app en caché,
// así el celular siempre carga la versión nueva.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  const body = d.body || "Che, ¿cómo venís?";
  const url = new URL(d.url || "./?m=" + encodeURIComponent(body) + "#aviso", self.registration.scope).href;
  // Se guarda el último aviso: si abrís Faro al rato (tocando el aviso o desde el ícono), te muestra la pregunta.
  const guardar = caches.open("faro-aviso")
    .then(c => c.put("ultimo", new Response(JSON.stringify({ url, t: Date.now() }))))
    .catch(() => {});
  e.waitUntil(Promise.all([guardar, self.registration.showNotification(d.title || "Faro", {
    body,
    icon: "icon-192.png",
    badge: "icon-192.png",
    data: { url }
  })]));
});

// Al tocar un aviso: si Faro ya estaba abierta de fondo, el iPhone solo la trae al frente.
// Por eso se deja el aviso «pendiente» (la página lo lee al volver) y además se le avisa por mensaje.
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./#aviso", self.registration.scope).href;
  e.waitUntil((async () => {
    try {
      const cache = await caches.open("faro-aviso");
      await cache.put("pendiente", new Response(JSON.stringify({ url, t: Date.now() })));
    } catch (err) {}
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      try { c.postMessage({ tipo: "aviso", url }); } catch (err) {}
      if ("focus" in c) { try { return await c.focus(); } catch (err) {} }
    }
    return self.clients.openWindow(url);
  })());
});
