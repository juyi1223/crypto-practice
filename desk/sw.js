// 没网也能打开页面。行情、记录和钥匙都不存在这里
const V = '64dd01c492', FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-180.png', 'desk.css?v=64dd01c492', 'core.js?v=64dd01c492', 'net.js?v=64dd01c492', 'book.js?v=64dd01c492', 'app.js?v=64dd01c492', 'set.js?v=64dd01c492'], C = 'crypto-desk-' + V;
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('crypto-desk-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
const page = async q => { const c = await caches.open(C); try { const r = await Promise.race([fetch(q, { cache: 'no-cache' }), new Promise((_, n) => setTimeout(() => n(new Error('slow')), 4000))]); if (r.ok) return r; throw new Error('bad'); } catch { return await c.match('./') || fetch(q); } };
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  e.respondWith(q.mode === 'navigate' ? page(q) : caches.open(C).then(c => c.match(q)).then(h => h || fetch(q)));
});
