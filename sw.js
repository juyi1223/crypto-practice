// 没网也能打开：把软件和行情文件存在本机
const V = 'cd93b9bf37', FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-180.png', 'style.css?v=cd93b9bf37', 'engine.js?v=cd93b9bf37', 'mkt.js?v=cd93b9bf37', 'sim.js?v=cd93b9bf37', 'fut.js?v=cd93b9bf37', 'pay.js?v=cd93b9bf37', 'lessons.js?v=cd93b9bf37', 'lessons2.js?v=cd93b9bf37', 'widgets.js?v=cd93b9bf37', 'widgets2.js?v=cd93b9bf37', 'lessons3.js?v=cd93b9bf37', 'drills.js?v=cd93b9bf37', 'gh.js?v=cd93b9bf37', 'futui.js?v=cd93b9bf37', 'pro.js?v=cd93b9bf37', 'ffui.js?v=cd93b9bf37', 'app.js?v=cd93b9bf37'], C = 'crypto-practice-' + V, DC = 'crypto-practice-data-1', DATA = ['day.json', ...Array.from({ length: 25 }, (_, i) => `h${i}.json`), ...['btc', 'eth', 'sol', 'doge'].flatMap(c => [`${c}.csv`, `${c}-now.csv`])].map(f => 'data/' + f);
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
