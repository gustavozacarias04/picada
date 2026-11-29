// Service worker: guarda a app para abrir sem rede. Tudo vai à rede primeiro (as
// atualizações aparecem logo) e a cópia guardada só é usada quando não há ligação.
const CACHE = 'picada-v1';
const SHELL = [
  './', 'offline.html', 'css/style.css', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-maskable-192.png', 'icons/apple-touch-icon.png',
  'js/app.js', 'js/astro.js', 'js/config.js', 'js/data.js', 'js/score.js',
  'js/sources.js', 'js/consensus.js', 'js/model.js', 'js/spots.js', 'js/home.js', 'js/rules.js', 'js/species.js', 'js/catches.js',
  'js/ui/icons.js', 'js/ui/charts.js', 'js/ui/format.js', 'js/ui/picker.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return; // APIs: deixa passar
  // "no-cache" = pergunta sempre ao servidor se mudou (ETag); evita ficar com JS antigo.
  // (um pedido de navegação não aceita opções extra, por isso vai tal como está)
  const nav = e.request.mode === 'navigate';
  const req = nav ? e.request : new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' });
  e.respondWith(
    fetch(req).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return r;
    }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (nav ? caches.match('offline.html') : Response.error())),
  );
});
