// 没网也能打开：把软件和行情文件存在本机
const V = '572337da87', FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-180.png', 'style.css?v=572337da87', 'engine.js?v=572337da87', 'mkt.js?v=572337da87', 'sim.js?v=572337da87', 'fut.js?v=572337da87', 'pay.js?v=572337da87', 'lessons.js?v=572337da87', 'lessons2.js?v=572337da87', 'widgets.js?v=572337da87', 'widgets2.js?v=572337da87', 'lessons3.js?v=572337da87', 'drills.js?v=572337da87', 'gh.js?v=572337da87', 'futui.js?v=572337da87', 'pro.js?v=572337da87', 'ffui.js?v=572337da87', 'app.js?v=572337da87'], C = 'crypto-practice-' + V, DC = 'crypto-practice-data-1', DATA = ['day.json', ...Array.from({ length: 25 }, (_, i) => `h${i}.json`), ...['btc', 'eth', 'sol', 'doge'].flatMap(c => [`${c}.csv`, `${c}-now.csv`])].map(f => 'data/' + f);
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('crypto-practice-') && x !== C && x !== DC).map(x => caches.delete(x)))).then(() => self.clients.claim())));
const data = async q => { const c = await caches.open(DC), h = await c.match(q); if (h) return h; const r = await fetch(q); if (r.ok) c.put(q, r.clone()); return r; };
const page = async q => { const c = await caches.open(C); try { const r = await Promise.race([fetch(q, { cache: 'no-cache' }), new Promise((_, n) => setTimeout(() => n(new Error('slow')), 4000))]); if (r.ok) return r; throw new Error('bad'); } catch { return await c.match('./') || fetch(q); } };
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin) return;
  if (q.mode === 'navigate') e.respondWith(page(q)); else if (u.pathname.includes('/data/')) e.respondWith(data(q)); else e.respondWith(caches.open(C).then(c => c.match(q)).then(h => h || fetch(q)));
});
// 页面空下来以后，把行情文件一个一个存好
let going = false; self.addEventListener('message', e => { if (e.data !== 'all' || going) return; going = true; e.waitUntil((async () => { for (const f of DATA) try { await data(new Request(f)); } catch { break; } going = false; })()); });
