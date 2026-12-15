/* Painel Loca Fácil — service worker do app instalado.
   Só guarda a "casca" do painel (HTML, CSS, JS, ícones) para abrir mesmo sem internet.
   Sempre tenta a rede primeiro: com internet, o painel é sempre a versão mais nova.
   Nunca guarda o serviço do painel (Cloudflare) nem o GitHub: login e dados vão sempre à rede. */
const CACHE = 'painel-v1';
const CASCA = ['./', 'index.html', 'painel.css', 'painel.js', 'config.js', 'manifest.webmanifest', 'icones/icone-192.png', 'icones/icone-512.png'];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(CASCA)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith('painel-') && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  const url = new URL(req.url);
  const escopo = new URL(self.registration.scope);
  // Só arquivos do próprio painel; todo o resto (API, fotos do site, fontes) segue direto para a rede.
  if (req.method !== 'GET' || url.origin !== escopo.origin || !url.pathname.startsWith(escopo.pathname)) return;
  ev.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp.ok) { const copia = resp.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
        return resp;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
