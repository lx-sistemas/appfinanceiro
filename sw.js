// Service Worker leve para habilitar instalação PWA (sem travar atualizações nem API Supabase)
const CACHE_NAME = 'manutencao-cilex-v12';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icone.png',
  './LOGO.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Nunca intercepta chamadas do Supabase ou origens externas
  if (url.origin !== self.location.origin) return;

  // Estratégia Network-First: sempre busca a versão mais nova online; usa cache só se estiver offline
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
