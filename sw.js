const CACHE = 'nd-v31';
const FILES = ['./', './index.html', './manifest.json', './zxing.js', './zxing_reader.wasm', './icon-180.png?v=3', './icon-192.png?v=3', './icon-512.png?v=3', './icon-maskable.png?v=3'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('nd-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Seite immer am HTTP-Cache vorbei laden (GitHub Pages: 10 min), sonst kommen Updates verspätet an. Nach 4 s ohne Antwort Fassung aus dem Cache.
self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET') return;
  const page = q.mode === 'navigate';
  const net = (page ? fetch(q.url, { cache: 'no-cache' }) : fetch(q)).then(async r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(q, copy)).catch(() => {}); }
    return r;
  });
  const old = () => caches.match(q).then(r => r || (page ? caches.match('./index.html') : undefined));
  if (page) e.waitUntil(net.catch(() => {}));
  e.respondWith(page
    ? Promise.race([net, new Promise(f => setTimeout(f, 4000))]).catch(() => {}).then(async r => r || await old() || net)
    : net.catch(async err => { const r = await old(); if (r) return r; throw err; }));
});
