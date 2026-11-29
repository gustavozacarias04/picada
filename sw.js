// Service worker: guarda a app para abrir sem rede; os dados vêm sempre da rede primeiro
// (a última previsão fica também no localStorage da app).
const CACHE = 'pesca-v5';
const SHELL = [
  './', 'css/style.css', 'manifest.webmanifest', 'icons/icon.svg',
  'js/app.js', 'js/astro.js', 'js/config.js', 'js/data.js', 'js/score.js',
  'js/sources.js', 'js/consensus.js', 'js/model.js', 'js/spots.js', 'js/home.js', 'js/rules.js', 'js/species.js',
  'js/ui/icons.js', 'js/ui/charts.js', 'js/ui/format.js',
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
  // rede primeiro, cache como recurso (assim as atualizações aparecem logo).
  // "no-cache" = pergunta sempre ao servidor se mudou (ETag); evita ficar com JS antigo.
  // (um pedido de navegação não aceita opções extra, por isso vai tal como está)
  const req = e.request.mode === 'navigate' ? e.request : new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' });
  e.respondWith(
    fetch(req).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })),
  );
});
