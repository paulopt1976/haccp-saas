// Service worker do HACCP: guarda as páginas abertas para poderem ser usadas sem rede.
// Os registos feitos sem rede são guardados pela própria página (localStorage) e enviados depois.
const CACHE = "haccp-v1";
const NAO_GUARDAR = /\/(login|exportar|relatorio-pdf|sincronizar)(\/|$)/;
const OFFLINE = `<!doctype html><html lang="pt-PT"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sem ligação</title><body style="font-family:system-ui;padding:32px;max-width:520px;margin:auto">
<h1>Sem ligação à internet</h1><p>Esta página ainda não foi aberta neste dispositivo, por isso não está disponível sem rede.</p>
<p>As páginas de registo (temperaturas, receção, limpezas, não conformidades) ficam disponíveis depois de entrar uma vez com rede.</p>
<p><a href="javascript:history.back()">Voltar</a></p></body></html>`;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function guardar(req, res) {
  if (!res.ok || res.redirected || res.type !== "basic") return;
  const cache = await caches.open(CACHE);
  if (req.mode === "navigate" || (res.headers.get("content-type") || "").includes("text/html")) {
    // Guarda também o JS/CSS de que a página precisa, para funcionar sem rede.
    const html = await res.clone().text();
    const estaticos = [...new Set(html.match(/\/_next\/static\/[^"'\\\s)]+/g) || [])];
    await Promise.all(estaticos.map(async (u) => {
      if (await cache.match(u)) return;
      const r = await fetch(u).catch(() => null);
      if (r && r.ok) await cache.put(u, r);
    }));
  }
  await cache.put(req, res);
}

self.addEventListener("message", (e) => {
  if (e.data === "limpar") { e.waitUntil(caches.delete(CACHE)); return; }
  const urls = e.data && e.data.guardar;
  if (Array.isArray(urls)) {
    e.waitUntil(Promise.all(urls.map(async (u) => {
      const req = new Request(u, { credentials: "same-origin" });
      const res = await fetch(req).catch(() => null);
      if (res) await guardar(req, res);
    })));
  }
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Ficheiros estáticos do Next têm nome com hash: primeiro a cache.
  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(caches.match(req).then((c) => c || fetch(req).then((res) => { guardar(req, res.clone()); return res; })));
    return;
  }
  // Páginas: primeiro a rede; sem rede, a última versão guardada.
  if (req.mode === "navigate" && !NAO_GUARDAR.test(url.pathname)) {
    e.respondWith(fetch(req)
      .then((res) => { guardar(req, res.clone()); return res; })
      .catch(async () => (await caches.match(req)) || (await caches.match(req, { ignoreSearch: true }))
        || new Response(OFFLINE, { headers: { "content-type": "text/html; charset=utf-8" } })));
  }
});
