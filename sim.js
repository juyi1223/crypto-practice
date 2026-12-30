// 把模拟行情接到软件里：Tm 管时间和快进，Live 管报价、买卖盘和 K 线
(root => {
  const E = root.Eng, M = root.Mkt, H = 36e5, MAXH = 2160, fresh = p => ({ off: 0, fk: p?.off > 0 ? [...p.fk, M.dayOf(Date.now()) + 1].slice(-300) : p?.fk || [] }); let s = fresh();
  const use = x => { s = x; E.clk.off = s.off; if (M.fork(s.fk)) { for (const k in memo) delete memo[k]; for (const c in E.Q) delete E.Q[c]; } };
  const put = (c, t) => { const q = E.Q[c] ||= {}, p = M.price(c, t); q.last = p; q.at = Date.now(); return q; };
  const quote = (c, t, b = M.book(c, t)) => { const q = put(c, t); q.book = b; q.ask = b.asks[0].p; q.bid = b.bids[0].p; if (!(q.dt > t - 2e4 && q.dt <= t)) { Object.assign(q, M.day(c, t)); q.dt = t; } q.hi = Math.max(q.hi, q.last); q.lo = Math.min(q.lo, q.last); return q; };
  // 准备快进 h 小时。用 step 走一个小时
  async function begin(h) {
    h = Math.max(1, Math.min(MAXH, Math.round(h))); const now = E.now(); try { await M.load(now, now + (h + 2) * H); } catch { throw new Error('ff'); } let i = 0;
    const all = t => { for (const c in E.COINS) { const q = put(c, t), d = 10 ** -E.DL[c]; q.bid = +(q.last - d / 2).toFixed(E.DL[c]); q.ask = Math.max(q.bid, q.last); } };
    return {
      h, get i() { return i; }, now0: now,
      step(list) { const a = now + i * H, out = {}; s.off += H; E.clk.off = s.off; i++; all(a + H); for (const c of list) out[c] = { ms: a, me: a + H, ...M.range(c, a, a + H) }; return out; },
      peek(m) { if (i < h) all(now + i * H + Math.max(1, Math.min(59, Math.floor(m))) * 6e4); },
      end() { const t = E.now(); for (const c in E.COINS) quote(c, t); },
    };
  }
  function clean(o) { const n = x => Number.isFinite(+x) ? +x : 0; return { off: Math.max(0, Math.round(n(o?.off) / H) * H), fk: (Array.isArray(o?.fk) ? o.fk : []).map(Number).filter(x => x > 1000 && x < 1e5).slice(-300), st: o?.st ? 1 : 0, last: Math.max(0, Math.min(MAXH, Math.round(n(o?.last)))) }; }
  root.Tm = { H, MAXH, fresh, clean, use, begin, ready: () => M.load(E.now() - 864e5, E.now()), k: () => 1, get off() { return s.off; } };

  const st = { all: 0 }, memo = {}, TF = { 1: '1m', 5: '5m', 15: '15m', 60: '1h', 240: '4h', 1440: '1D' };
  const init = async () => { const t = E.now(); await M.init(); if (!M.has(t - 864e5, t + H)) await M.load(t - 864e5, t + H); };
  const ticker = async c => { quote(c, E.now()); }, tickers = async () => { const t = E.now(); for (const c in E.COINS) quote(c, t); st.all = Date.now(); };
  const span = tf => tf === 1440 ? 864e5 : tf * 6e4 * 161, can = tf => { const t = E.now(); return M.has(t - span(tf), t); };
  async function candles(c, tf) { const t = E.now(); await M.load(t - span(tf), t); return M.bars(c, tf, t); }
  // 走完的 K 线不会变，记下来，每秒只重算最后一根
  function shown(c, tf) {
    if (!can(tf)) return null; const t = E.now(), len = tf * 6e4, n = Math.floor(t / len), k = c + tf; let m = memo[k];
    if (!m || m.n !== n) m = memo[k] = { n, a: M.bars(c, tf, t).slice(0, -1) }; const p = m.a[m.a.length - 1], z = M.range(c, n * len, t); z.o = p.c; z.h = Math.max(z.h, z.o); z.l = Math.min(z.l, z.o);
    return [...m.a, { ms: n * len, me: (n + 1) * len, ...z }];
  }
  // 离开的这段时间，从 a 到 b，一段一段给出来：近的按分钟，久的按小时
  async function since(c, a, b) {
    await M.load(a, b); const g = b - a, len = (g < 108e5 ? 1 : g < 1728e5 ? 10 : g < 1728e6 ? 60 : 240) * 6e4, out = []; let t = a;
    while (t < b) { const e = Math.min(b, (Math.floor(t / len) + 1) * len); out.push({ ms: t, me: e, ...M.range(c, t, e) }); t = e; } return out;
  }
  root.Live = { init, st, TF, ticker, tickers, candles, shown, since, book: ticker, stale: (c, tf) => !can(tf), trades: (c, n) => M.trades(c, E.now(), n) };
  E.rate = (c, t) => M.rate(c, t);
})(globalThis);
