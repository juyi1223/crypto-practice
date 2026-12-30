// 模拟行情。涨跌节奏取自 2023-01 到 2026-12 的真实历史（币安公开的小时线），2026-12-30 以前就是真实走势，
// 以后把历史里的几周随机接在一起。同一时刻算出来的价格永远一样，所以手机和电脑看到同一个市场，没网也能算。
(root => {
  const E = root.Eng, H = 36e5, D = 864e5, S0 = Date.UTC(2023, 0, 1), AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', IX = {}; for (let i = 0; i < 64; i++) IX[AB.charCodeAt(i)] = i;
  const SEED = 20261351, BAD = [[547, 572], [609, 621]]; // 这些天有币在换代码，停牌
  let M = null, ND = 0, CD = 60, going = null; const files = {}, data = {}, CI = {}; E.SC.forEach((c, i) => { CI[c] = i + 1; });
  const err = m => Object.assign(new Error(m), { code: 'nofile' }), json = f => fetch(f).then(r => { if (!r.ok) throw err(f); return r.json(); }, () => { throw err(f); });
  // 均匀随机数和正态随机数，只由参数决定
  const mix = (a, b, c = 0) => { let x = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul(c + 0x165667b1, 0x27d4eb2f); x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; x = Math.imul(x, 0x297a2d39); return (x ^ x >>> 15) >>> 0; };
  const rnd = (a, b, c) => mix(a, b, c) / 4294967296, gen = s => { let x = s >>> 0; return () => { x = x + 0x6d2b79f5 >>> 0; let t = Math.imul(x ^ x >>> 15, 1 | x); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const nor = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185307 * r());
  class Lru extends Map { constructor(n) { super(); this.n = n; } put(k, v) { if (this.size >= this.n) { let i = this.n >> 2; for (const q of this.keys()) { this.delete(q); if (!--i) break; } } this.set(k, v); return v; } }

  function init() {
    if (M) return Promise.resolve();
    return going ||= json('data/day.json').then(m => {
      ND = m.n; CD = m.cd;
      for (const c in m.c) { const x = m.c[c], b = atob(x.c), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); x.c = new Float32Array(u.buffer); }
      m.c.CRO = { f: 1e9, m: 40000, p: 0.03085 }; M = m.c; B.push({ d: 0, w: 0, n: ND });
    }).finally(() => { going = null; });
  }
  /* ---------- 哪一天用历史里的哪一天 ---------- */
  const B = []; let FK = [];
  // 用户快进看过未来、又回到今天的话，从第二天起换一段新的行情，免得提前知道涨跌。FK 是换过的日子
  function fork(a) { if (String(a) === String(FK)) return false; FK = [...a].sort((x, y) => x - y); for (const x of [HB, MP, MV, SP, MB]) x.clear(); for (const c in lvs) delete lvs[c]; if (M) { B.length = 0; B.push({ d: 0, w: 0, n: ND }); } return true; }
  function blk(d) {
    let l = B[B.length - 1];
    while (l.d + l.n <= d) {
      const k = B.length, day = l.d + l.n, fk = FK.filter(f => f <= day).length, sd = fk ? mix(SEED, fk, day) : SEED, nx = FK.find(f => f > day); let w, n, i = 0;
      do { n = 7 * (1 + Math.floor(rnd(sd, k, 91 + i) * 3)); w = Math.floor(rnd(sd, k, 7 + i) * (ND - n - 8)); w += ((day - w) % 7 + 7) % 7; i++; } while (BAD.some(([a, b]) => w <= b && w + n > a) || Math.abs(w - l.w) < 28 && k > 1);
      if (nx && nx < day + n) n = nx - day; B.push(l = { d: day, w, n });
    }
    if (d >= l.d) return B.length - 1; let a = 0, z = B.length - 1; while (a < z) { const m = a + z + 1 >> 1; if (B[m].d <= d) a = m; else z = m - 1; } return a;
  }
  const raw = (c, i) => i > 0 ? M[c].c[i - 1] : M[c].o || M[c].c[0]; // 历史第 i 天的开盘价
  const src = (c, b) => M[c].f <= b.w ? c : 'ETH', lvs = {};
  // 第 k 段开头这个币多少钱
  function lv(c, k) { const a = lvs[c] ||= [M[c].p || raw(c, M[c].f)]; if (!k) return a[0]; if (a.length < 2) a.push(M[c].p || raw(c, ND)); while (a.length <= k) { const b = B[a.length - 1], s = src(c, b); a.push(a[a.length - 1] * raw(s, b.w + b.n) / raw(s, b.w)); } return a[k]; }
  function dayOpen(c, d, k = blk(d)) {
    const b = B[k]; if (k) { const s = src(c, b); return lv(c, k) * raw(s, b.w + d - b.d) / raw(s, b.w); }
    const f = Math.min(M[c].f, ND); return d >= f ? raw(c, d) : lv(c, 0) * raw('ETH', d) / raw('ETH', f);
  }
  const srcDay = (c, d, k = blk(d)) => { const b = B[k], s = k ? src(c, b) : d >= M[c].f ? c : 'ETH'; return [s, b.w + d - b.d]; };
  /* ---------- 小时线 ---------- */
  const dIx = t => Math.floor((t - S0) / D), need = (a, b) => { const o = new Set(); for (let d = dIx(a); d <= dIx(b); d++) o.add(Math.floor(srcDay('BTC', Math.max(0, d))[1] / CD)); return [...o]; };
  const pull = j => files[j] ||= json(`data/h${j}.json`).then(x => { data[j] = x; }).catch(e => { delete files[j]; throw e; });
  const load = async (a, b) => { await init(); await Promise.all(need(a, b).map(pull)); }, has = (a, b) => !!M && need(a, b).every(j => data[j]);
  const sq = z => z * z * 0.7, HB = new Lru(2600);
  function hours(c, d) {
    const key = CI[c] * 1e5 + d, y = HB.get(key); if (y) return y; const [s, w] = srcDay(c, d), f = data[Math.floor(w / CD)]; if (!f) throw err('h');
    const z = f[s], p = w % CD * 168, o = dayOpen(c, d), cl = dayOpen(c, d + 1), q = [], g = i => IX[z.charCodeAt(i)] * 64 + IX[z.charCodeAt(i + 1)]; let sum = 0;
    for (let i = 0; i < 24; i++) { const a = g(p + i * 7) - 2048, r = Math.sign(a) * sq(a / 2047); sum += r; q.push(r); } const tilt = (Math.log(cl / o) - sum) / 24, out = []; let x = o;
    for (let i = 0; i < 24; i++) { const e = i === 23 ? cl : x * Math.exp(q[i] + tilt), j = p + i * 7, v = IX[z.charCodeAt(j + 6)]; out.push({ o: x, h: Math.max(x, e) * Math.exp(sq(g(j + 2) / 4095)), l: Math.min(x, e) * Math.exp(-sq(g(j + 4) / 4095)), c: e, v: v ? M[c].m * 2 ** ((v - 32) / 8) : 0 }); x = e; }
    return HB.put(key, out);
  }
  const hbar = (c, h) => hours(c, Math.floor(h / 24))[h % 24]; // h 是从 S0 起的第几个小时
  /* ---------- 一小时里的每一分钟：有快有慢，刚好碰到这个小时的最高和最低 ---------- */
  const MP = new Lru(4000), MV = new Lru(1500), SP = new Lru(6000), MB = new Lru(30000);
  function mpath(c, h) {
    const key = CI[c] * 1e6 + h, y = MP.get(key); if (y) return y; const b = hbar(c, h), r = gen(mix(SEED, CI[c], h)), o = Math.log(b.o), e = Math.log(b.c), hi = Math.log(b.h), lo = Math.log(b.l), x = new Float64Array(61); let v = nor(r) * 0.5, s = 0;
    for (let i = 1; i <= 60; i++) { v = v * 0.93 + nor(r) * 0.28; s += Math.exp(v) * nor(r) * (r() < 0.02 ? 3 : 1); x[i] = s; }
    let a = Infinity, z = Infinity; for (let i = 1; i < 60; i++) { const l = o + (e - o) * i / 60, d = x[i] -= s * i / 60; if (d > 1e-9) a = Math.min(a, (hi - l) / d); else if (d < -1e-9) z = Math.min(z, (lo - l) / d); }
    if (!Number.isFinite(a)) a = 0; if (!Number.isFinite(z)) z = 0; x[0] = b.o; x[60] = b.c; for (let i = 1; i < 60; i++) x[i] = Math.exp(o + (e - o) * i / 60 + x[i] * (x[i] > 0 ? a : z)); return MP.put(key, x);
  }
  // 每分钟分到这个小时成交额的多少：动得越大，成交越多
  function mvol(c, h) { const key = CI[c] * 1e6 + h, y = MV.get(key); if (y) return y; const p = mpath(c, h), r = gen(mix(SEED + 5, CI[c], h)), w = new Float64Array(60); let av = 0, s = 0; for (let i = 0; i < 60; i++) av += Math.abs(p[i + 1] / p[i] - 1); av = av / 60 || 1; for (let i = 0; i < 60; i++) s += w[i] = Math.exp(nor(r) * 0.6) * (0.35 + Math.abs(p[i + 1] / p[i] - 1) / av); for (let i = 0; i < 60; i++) w[i] /= s; return MV.put(key, w); }
  /* ---------- 每一秒。小币种成交少，有时好几秒不动 ---------- */
  function spath(c, m) {
    const key = CI[c] * 1e8 + m, y = SP.get(key); if (y) return y; const h = Math.floor(m / 60), i = m % 60, p = mpath(c, h), b = hbar(c, h), a = Math.log(p[i]), z = Math.log(p[i + 1]), r = gen(mix(SEED + 9, CI[c], m)), x = new Float64Array(61), mv = b.v * mvol(c, h)[i], act = Math.min(0.96, 0.12 + Math.log10(1 + mv / 60) * 0.19);
    let s = 0; for (let j = 1; j <= 60; j++) { s += nor(r); x[j] = s; } const g = Math.max(Math.abs(z - a) * 0.6, Math.log(b.h / b.l) * 0.16) / 7.75; let last = p[i]; x[0] = p[i];
    for (let j = 1; j < 60; j++) { const q = Math.exp(a + (z - a) * j / 60 + (x[j] - s * j / 60) * g); if (r() < act) last = Math.max(b.l, Math.min(b.h, q)); x[j] = last; } x[60] = p[i + 1]; return SP.put(key, x);
  }
  function mbar(c, m) { const key = CI[c] * 1e8 + m, y = MB.get(key); if (y) return y; const x = spath(c, m); let h = x[0], l = x[0]; for (let i = 1; i <= 60; i++) { if (x[i] > h) h = x[i]; if (x[i] < l) l = x[i]; } const H0 = Math.floor(m / 60); return MB.put(key, { o: x[0], h, l, c: x[60], v: hbar(c, H0).v * mvol(c, H0)[m % 60] }); }
  /* ---------- 合约和现货的价差：平时很小，大涨大跌时拉开 ---------- */
  const bs = c => c.endsWith('.P') ? c.slice(0, -2) : c, knot = (c, k) => rnd(SEED + 3, CI[c], k) * 2 - 1, ease = x => x * x * (3 - 2 * x);
  function basis(c, t) { const u = (t - S0) / 12e5, k = Math.floor(u), f = ease(u - k), d = (t - S0) / D, i = Math.floor(d); let mom = 0; if (i > 0) { const a = dayOpen(c, i - 1), b = dayOpen(c, i), e = dayOpen(c, i + 1); mom = Math.max(-0.0022, Math.min(0.0022, ((b / a - 1) * (1 - d + i) + (e / b - 1) * (d - i)) * 0.012)); } return (knot(c, k) * (1 - f) + knot(c, k + 1) * f) * 0.00028 + mom - 0.00005; }
  // 资金费率：看过去 8 小时合约比现货贵多少，和多数交易所的算法一样，贵得不多时就是 0.01%
  function rate(c, t) { let p = 0; for (let i = 0; i < 16; i++) p += basis(c, t - (i + 0.5) * 18e5) / 16; return Math.round((p + Math.max(-0.0005, Math.min(0.0005, 0.0001 - p))) * 1e6) / 1e6; }
  /* ---------- 对外 ---------- */
  const fx = (c, p) => +p.toFixed(E.DL[c]), adj = (c, t) => c.endsWith('.P') ? 1 + basis(bs(c), t) : 1;
  const price = (c, t) => { const s = Math.floor((t - S0) / 1e3); return fx(c, spath(bs(c), Math.floor(s / 60))[s % 60] * adj(c, t)); };
  // 从 a 到 b（毫秒，整分钟以内的零头用秒算）这一段的开高低收
  function range(c, a, b) {
    const k = bs(c), sa = Math.floor((a - S0) / 1e3), sb = Math.max(sa, Math.floor((b - S0) / 1e3)); let o = null, h = 0, l = Infinity, cl = 0, v = 0, s = sa;
    const eat = (x, y, u, e, w) => { if (o == null) o = x; if (y > h) h = y; if (u < l) l = u; cl = e; v += w; };
    while (s < sb) {
      if (s % 3600 === 0 && sb - s >= 3600) { const z = hbar(k, s / 3600); eat(z.o, z.h, z.l, z.c, z.v); s += 3600; }
      else if (s % 60 === 0 && sb - s >= 60) { const z = mbar(k, s / 60); eat(z.o, z.h, z.l, z.c, z.v); s += 60; }
      else { const m = Math.floor(s / 60), x = spath(k, m), e = Math.min(sb, m * 60 + 60); let y = 0, u = Infinity; for (let i = s % 60; i <= e - m * 60; i++) { y = Math.max(y, x[i]); u = Math.min(u, x[i]); } const z = mbar(k, m); eat(x[s % 60], y, u, x[e - m * 60], z.v * (e - s) / 60); s = e; }
    }
    if (o == null) { o = h = l = cl = spath(k, Math.floor(sa / 60))[sa % 60]; } if (c === k) return { o: fx(c, o), h: fx(c, h), l: fx(c, l), c: fx(c, cl), v };
    const p = 1 + basis(k, a), q = 1 + basis(k, b); return { o: fx(c, o * p), h: fx(c, h * Math.max(p, q)), l: fx(c, l * Math.min(p, q)), c: fx(c, cl * q), v: v * 2.6 };
  }
  // n 根 K 线，最后一根走到 now
  function bars(c, tf, now, n = 160) {
    const len = tf * 6e4, out = []; let t = Math.floor(now / len) * len - (n - 1) * len; t = Math.max(t, S0 + D);
    for (; t <= now; t += len) {
      const e = Math.min(t + len, now), k = bs(c); let z;
      if (tf === 1440 && e === t + len && !has(t, e - 1)) { const d = dIx(t), [s, w] = srcDay(k, d), x = M[s].x, g = i => IX[x.charCodeAt(w * 5 + i)] * 64 + IX[x.charCodeAt(w * 5 + i + 1)], o = dayOpen(k, d), cl = dayOpen(k, d + 1), v = IX[x.charCodeAt(w * 5 + 4)]; z = { o: fx(c, o), h: fx(c, Math.max(o, cl) * Math.exp(sq(g(0) / 4095))), l: fx(c, Math.min(o, cl) * Math.exp(-sq(g(2) / 4095))), c: fx(c, cl), v: v ? M[k].m * 24 * 2 ** ((v - 32) / 8) : 0 }; }
      else z = range(c, t, e); const p = out[out.length - 1]; if (p) { z.o = p.c; z.h = Math.max(z.h, z.o); z.l = Math.min(z.l, z.o); } out.push({ ms: t, me: t + len, ...z });
    }
    return out;
  }
  // 24 小时的最高、最低、成交额和涨跌
  function day(c, now) { const a = now - D, z = range(c, a, now), p = price(c, now); return { hi: Math.max(z.h, p), lo: Math.min(z.l, p), chg: p / z.o - 1, vol: z.v }; }
  // 买卖盘：每一档挂在固定的价位上，挂单量过一阵才变，价格走过去就吃掉
  function book(c, now, n = 50) {
    const k = bs(c), p = price(c, now), tick = 10 ** -E.DL[c], s = Math.floor((now - S0) / 1e3), h = Math.floor(s / 3600), hv = hbar(k, h).v || M[k].m, per = Math.max(30, Math.sqrt(hv * M[k].m) / (k === 'BTC' || k === 'ETH' ? 3200 : 1700)) * (c === k ? 1 : 1.8);
    const gap = Math.max(tick, p * Math.min(0.0006, 0.000012 * Math.sqrt(5e7 / Math.max(1e5, M[k].m)))), up = s > 0 && price(c, now) >= price(c, now - 1e3), half = Math.max(tick, p * Math.min(0.0004, 0.000002 * Math.sqrt(5e7 / Math.max(1e5, M[k].m)))), id = CI[k] + (c === k ? 0 : 200);
    const side = sg => { let last = sg > 0 ? (up ? p : p + half) : (up ? p - half : p); last = Math.round(last / tick); const out = []; let j = Math.floor(last * tick / gap); const add = (q, r) => { out.push({ p: +(q * tick).toFixed(E.DL[c]), q: r }); };
      const size = (x, y) => { const e = Math.floor((s + x % 37) / (6 + x % 29)), r = rnd(id + y, x, e), z = rnd(id + y + 3, x, e); return per * (0.12 + Math.exp((r + z - 1) * 2.4) * 0.8) / (last * tick); };
      add(last, size(last & 0xffff, 11)); for (let i = 1; out.length < n && i < n * 4; i++) { const x = j + sg * i, q = Math.round((x + rnd(id, x, 17) * 0.8) * gap / tick); if (sg > 0 ? q > out[out.length - 1].p / tick + 0.5 : q < out[out.length - 1].p / tick - 0.5) if (rnd(id, x, Math.floor(s / 20) + 31) > 0.12 || gap <= tick * 1.01) add(q, size(x, sg > 0 ? 51 : 71) * (1 + i * 0.03)); } return out; };
    return { asks: side(1), bids: side(-1) };
  }
  // 最近的成交
  function trades(c, now, n = 20) {
    const k = bs(c), s = Math.floor((now - S0) / 1e3), id = CI[k] + (c === k ? 0 : 200), out = [];
    for (let i = 0; i < 240 && out.length < n; i++) { const t = s - i, m = Math.floor(t / 60), v = mbar(k, m).v, ms = S0 + t * 1e3, p = price(c, ms), o = price(c, ms - 1e3), ex = v / 60, cnt = Math.min(4, Math.floor(Math.log10(1 + ex / 40) * 1.5 + rnd(id, t, 1) * 1.6)); if (!cnt && p === o) continue; for (let j = 0; j < Math.max(1, cnt) && out.length < n; j++) { const sg = p > o ? 1 : p < o ? -1 : rnd(id, t, 40 + j) < 0.5 ? 1 : -1; out.push({ t: ms, p, sg, q: Math.max(4, ex / Math.max(1, cnt)) * Math.exp((rnd(id, t, 60 + j) - 0.6) * 3.2) / p }); } }
    return out;
  }
  root.Mkt = { S0, get T0() { return S0 + ND * D; }, init, load, has, price, range, bars, day, book, trades, rate, basis, need, pull, fork, dayOf: t => dIx(t), files: () => 25, _: { B, blk, mpath, spath, mbar, hbar, dayOpen, lv, srcDay, get M() { return M; } } };
})(globalThis);
