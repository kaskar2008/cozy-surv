// Service worker: игра открывается и без сети. В dist/sw.js сборка дописывает сверху VERSION и FILES (см. vite.config.js).
const SHELL = 'cozy-shell-' + VERSION;
const SDK_CACHE = 'cozy-sdk';                                   // Firebase SDK с CDN (кладёт js/game/cloud.js)
const SDK = 'https://www.gstatic.com/firebasejs/';
const PAGE = new URL('index.html', self.registration.scope).href;
const ROOT = new URL(self.registration.scope).pathname;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  // index.html — мимо HTTP-кеша; у остальных файлов хеш в имени, их можно брать откуда угодно
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES.map((f) => new Request(f, f === 'index.html' ? { cache: 'reload' } : {})))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('cozy-shell-') && k !== SHELL).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const cached = (req, name) => caches.open(name).then((c) => c.match(req, { ignoreVary: true }));

// Страница — сначала из сети (свежий деплой виден сразу); нет сети или она еле живая — из кеша
async function page(req) {
  const net = fetch(req);
  try {
    const res = await Promise.race([net, new Promise((_, rej) => setTimeout(rej, 3000))]);
    if (res.ok) return res;
  } catch (e) { }
  return (await cached(PAGE, SHELL)) || net;
}

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.origin !== location.origin) {
    if (req.url.startsWith(SDK)) e.respondWith(cached(req, SDK_CACHE).then((r) => r || fetch(req)));
    return;                                                     // облако (Auth, Firestore) не трогаем
  }
  if (req.mode === 'navigate') { if (url.pathname === ROOT || url.pathname === ROOT + 'index.html') e.respondWith(page(req)); return; }
  e.respondWith(cached(req, SHELL).then((r) => r || fetch(req)));
});
