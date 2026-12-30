// 交易引擎：四种下单方式，两种行情来源。不碰页面，只改传进来的账户 S。
// 历史练习：S.t 是小时序号，价格来自 data/*.csv。当前行情：S.live 为真，时间是毫秒，价格来自 Q（live.js 填进来）。
(function (root) {
  const T0 = Date.UTC(2021, 0, 1), ix = (y, m, d) => (Date.UTC(y, m - 1, d) - T0) / 36e5;
  // 历史数据分段：[起, 止) 小时序号
  const clk = { off: 0 }, now = () => Date.now() + clk.off; // 快进以后，账户里的时间比真实时间快 off 毫秒
  const SEG = [{ id: 'old', s: 0, e: 730 * 24, f: '' }, { id: 'now', s: ix(2026, 6, 1), e: ix(2026, 12, 30), f: '-now' }];
  const HOURS = SEG[1].e, seg = t => SEG.find(g => t >= g.s && t < g.e) || SEG[0];
  const FEE = 0.001, START_CASH = 10000, min = S => S.live ? 5 : 10; // 每笔最少多少 USDT
  // d 价格小数位，qd 数量小数位，sp 半个买卖价差，liq 买卖盘每一档大约多少 USDT
  const COINS = {
    BTC: { n: '比特币', d: 0, qd: 5, sp: 0.0001, liq: 60000 },
    ETH: { n: '以太坊', d: 1, qd: 4, sp: 0.0001, liq: 35000 },
    SOL: { n: '索拉纳', d: 2, qd: 3, sp: 0.0003, liq: 7000 },
    DOGE: { n: '狗狗币', d: 5, qd: 0, sp: 0.0005, liq: 3500 },
    // 下面几种只有当前行情，没有历史练习
    XRP: { n: '瑞波币', d: 4, qd: 1, x: 1 }, ADA: { n: '艾达币', d: 5, qd: 1, x: 1 }, LINK: { n: 'Chainlink', d: 3, qd: 2, x: 1 }, LTC: { n: '莱特币', d: 3, qd: 3, x: 1 },
  };
  // 其余只有当前行情的币：名字|价格小数位|数量小数位
  const MORE = { AVAX: '雪崩|3|2', DOT: '波卡|4|2', SUI: 'Sui|5|1', NEAR: 'NEAR|4|2', UNI: 'Uniswap|4|2', AAVE: 'Aave|3|3', BCH: '比特币现金|2|3', ONDO: 'Ondo|5|1', ARB: 'Arbitrum|6|1', PEPE: '佩佩蛙|9|0', SHIB: '柴犬币|9|0', BONK: 'Bonk|9|0', WIF: 'dogwifhat|4|1', PENGU: '胖企鹅|6|0', PUMP: 'Pump.fun|7|0', TRUMP: '特朗普币|3|2', XLM: '恒星币|5|1', HBAR: 'Hedera|6|0', ALGO: 'Algorand|5|1', ATOM: 'Cosmos|3|2', INJ: 'Injective|3|2', APT: 'Aptos|4|1', TIA: 'Celestia|5|1', OP: 'Optimism|6|1', POL: 'Polygon|6|1', STX: 'Stacks|4|1', FIL: '文件币|4|1', ETC: '以太坊经典|3|2', RENDER: 'Render|4|2', FET: 'Fetch.ai|4|1', WLD: '世界币|4|1', ENA: 'Ethena|5|1', QNT: 'Quant|3|3', CRO: 'Cronos|5|0', PAXG: '黄金代币|2|4' };
  const DL = { BTC: 2, ETH: 2, SOL: 2, DOGE: 6, XRP: 4, ADA: 5, LINK: 3, LTC: 3 }; // 当前行情的价格小数位
  for (const [c, v] of Object.entries(MORE)) { const [n, d, qd] = v.split('|'); COINS[c] = { n, d: +d, qd: +qd, x: 1 }; DL[c] = +d; }
  const SC = Object.keys(COINS); // 现货
  // 永续合约，用“BTC.P”这样的名字和现货分开。mm 是维持保证金率
  const PERP = { BTC: [1, 4, 0.004], ETH: [2, 3, 0.005], SOL: [2, 2, 0.01], XRP: [4, 1, 0.01], DOGE: [6, 0, 0.01], ADA: [5, 0, 0.01], SUI: [5, 1, 0.01], LINK: [3, 2, 0.01], AVAX: [3, 2, 0.01], LTC: [3, 2, 0.01], DOT: [4, 1, 0.01], NEAR: [4, 1, 0.01], UNI: [4, 1, 0.01], AAVE: [3, 2, 0.01], BCH: [2, 3, 0.01], ARB: [6, 0, 0.015], ONDO: [5, 0, 0.015], PEPE: [9, 0, 0.015] }, PC = Object.keys(PERP);
  for (const c of PC) { const [d, qd, mm] = PERP[c]; COINS[c + '.P'] = { n: COINS[c].n, d, qd, mm, x: 1, f: 1 }; DL[c + '.P'] = d; }
  const SP = c => COINS[c].sp || 0.0004; // 没写价差的币按这个算滑点
  const HC = Object.keys(COINS).filter(c => !COINS[c].x);
  const Q = {}; // 当前行情：{BTC:{last,bid,ask,hi,lo,chg,at,book}}
  const STARTS = [
    { id: 'n', t: ix(2026, 9, 1) - 1, n: '2026 年 9 月' },
    { id: 'c', t: (Date.UTC(2022, 2, 15) - T0) / 36e5 - 1, n: '2022 年 3 月' },
    { id: 'a', t: (Date.UTC(2021, 7, 1) - T0) / 36e5 - 1, n: '2021 年 8 月' },
    { id: 'b', t: (Date.UTC(2021, 3, 1) - T0) / 36e5 - 1, n: '2021 年 4 月' },
  ];
  const D = {};

  const got = { old: new Set(), now: new Set() };
  function load(c, csv, g = SEG[0]) {
    const k = 10 ** COINS[c].d, A = () => new Float64Array(HOURS), d = D[c] || (D[c] = { H: A(), L: A(), C: A(), V: A() });
    const rows = csv.trim().split('\n');
    for (let i = g.s; i < g.e; i++) {
      const r = rows[i - g.s + 1].split(',');
      d.H[i] = r[0] / k; d.L[i] = r[1] / k; d.C[i] = r[2] / k; d.V[i] = +r[3];
    }
    got[g.id].add(c);
  }
  const ready = (id = 'old') => got[id].size === HC.length;
  const price = (c, t) => D[c].C[t];
  const open = (c, i) => i > seg(i).s ? D[c].C[i - 1] : D[c].C[i];
  const chg = (c, t, h = 24) => { const p = D[c].C[Math.max(seg(t).s, t - h)]; return D[c].C[t] / p - 1; };
  const time = t => new Date(T0 + (t + 1) * 36e5);

  // 把小时线合成 n 小时一根，最后一根可能还没走完
  function candles(c, t, n, count) {
    const d = D[c], out = [], last = Math.floor(t / n), s0 = Math.floor(seg(t).s / n);
    for (let b = Math.max(s0, last - count + 1); b <= last; b++) {
      const s = b * n, e = Math.min(t, s + n - 1);
      let h = -1, l = Infinity, v = 0;
      const o = open(c, s);
      for (let i = s; i <= e; i++) { if (d.H[i] > h) h = d.H[i]; if (d.L[i] < l) l = d.L[i]; v += d.V[i]; }
      out.push({ s, e, ms: T0 + s * 36e5, me: T0 + (s + n) * 36e5, o, h: Math.max(h, o), l: Math.min(l, o), c: d.C[e], v });
    }
    return out;
  }

  function rnd(seed) { let x = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; }
  // 买卖盘是按当前价格模拟的（历史数据里没有买卖盘）
  function book(c, t, n = 12) {
    const m = COINS[c], p = price(c, t), tick = 10 ** -m.d, step = Math.max(tick, p * 0.00012), ci = HC.indexOf(c);
    const f = x => +x.toFixed(m.d), asks = [], bids = [];
    let a = Math.max(p * (1 + m.sp), p + tick / 2), b = Math.min(p * (1 - m.sp), p - tick / 2);
    a = Math.ceil(a / tick - 1e-6) * tick; b = Math.floor(b / tick + 1e-6) * tick;
    for (let i = 0; i < n; i++) {
      const ra = rnd(t * 97 + i * 13 + ci * 7919), rb = rnd(t * 89 + i * 17 + ci * 6991 + 5);
      asks.push({ p: f(a), q: m.liq * (0.15 + ra * 1.5) / a });
      bids.push({ p: f(b), q: m.liq * (0.15 + rb * 1.5) / b });
      a += Math.max(tick, Math.round(step * (0.6 + ra) / tick) * tick);
      b -= Math.max(tick, Math.round(step * (0.6 + rb) / tick) * tick);
    }
    return { asks, bids };
  }
  const px = (S, c) => S.live ? Q[c]?.last ?? NaN : price(c, S.t);
  const bookOf = (S, c) => S.live ? Q[c]?.book || { asks: [{ p: Q[c].ask, q: Infinity }], bids: [{ p: Q[c].bid, q: Infinity }] } : book(c, S.t);
  const clock = S => S.live ? now() : S.t;
  // 市价单从最好的价格开始一档一档吃
  function walkBuy(S, c, amt) {
    let left = amt, q = 0, i = 0; const a = bookOf(S, c).asks;
    for (; i < a.length && left > 1e-9; i++) { const can = i === a.length - 1 ? left : Math.min(left, a[i].p * a[i].q); q += can / a[i].p; left -= can; }
    return { q, avg: amt / q, levels: i };
  }
  function walkSell(S, c, q) {
    let left = q, usd = 0, i = 0; const b = bookOf(S, c).bids;
    for (; i < b.length && left > 1e-12; i++) { const can = i === b.length - 1 ? left : Math.min(left, b[i].q); usd += can * b[i].p; left -= can; }
    return { usd, avg: usd / q, levels: i };
  }

  // 当前行情账户从 0 开始，钱要自己买 USDT 再划转进来。net 是一共净转入多少
  const freshLive = () => ({ live: 1, v: 2, at: now(), t0: now(), cash: 0, net: 0, hold: {}, orders: [], log: [], eq: [], oh: [], oid: 1 });
  const mark = S => { S.eq.push([now(), Math.round(equity(S) * 100) / 100, Q.BTC?.last || 0, S.net]); if (S.eq.length > 760) S.eq.shift(); };
  function flow(S, u) { mark(S); S.cash = Math.max(0, S.cash + u); S.net = Math.round((S.net + u) * 1e6) / 1e6; mark(S); } // 转入或转出
  // 去掉转入转出的影响，只看交易做得好不好：起点算 1
  function index(S, now) {
    if (!S.live) return [...S.eq, now].map(p => [p[0], p[1] / START_CASH, p[2]]);
    let i = 1, last = null; const out = [];
    for (const p of now ? [...S.eq, now] : S.eq) { const b = last && last[1] > 0.5; if (b) i *= Math.max(0, (p[1] - (p[3] - last[3])) / last[1]); if (p[1] > 0.5 || b && last[1] + p[3] - last[3] > 0.5) out.push([p[0], i, p[2]]); last = p; }
    return out;
  }
  const fresh = (start = STARTS[0].t) => ({ t: start, t0: start, cash: START_CASH, hold: {}, orders: [], log: [], eq: [[start, START_CASH]], oid: 1 });
  const lockedCash = S => S.orders.reduce((s, o) => s + (o.side === 'buy' ? o.amt : 0), 0);
  const lockedCoin = (S, c) => S.orders.reduce((s, o) => s + (o.side === 'sell' && o.c === c ? o.q : 0), 0);
  const freeCash = S => Math.max(0, S.cash - lockedCash(S));
  const freeCoin = (S, c) => { const f = (S.hold[c]?.q || 0) - lockedCoin(S, c); return f > 1e-10 ? f : 0; };
  const equity = S => S.cash + Object.entries(S.hold).reduce((s, [c, h]) => s + h.q * (px(S, c) || h.cost / h.q), 0);

  function pushLog(S, r) { S.log.unshift(r); if (S.log.length > 200) S.log.length = 200; }
  function doBuy(S, c, amt, q, type, plan) {
    const eq = equity(S), fee = q * FEE, got = q - fee, h = S.hold[c] || (S.hold[c] = { q: 0, cost: 0 }), p = amt / q;
    S.cash -= amt; if (S.cash < 1e-7) S.cash = 0;
    h.q += got; h.cost += amt;
    const r = { t: clock(S), c, side: 'buy', type, p, q: got, usd: amt, fee: fee * p, size: amt / eq };
    if (plan) {
      if (plan.why) r.why = plan.why; if (plan.txt) r.txt = plan.txt;
      if (plan.sp > 0 && plan.sp < p) { r.psp = plan.sp; r.risk = amt * (1 - plan.sp / p) / eq; h.risk = (h.risk || 0) + amt * (1 - plan.sp / p); }
      if (plan.tp > p) r.ptp = plan.tp;
      if (plan.auto && (r.psp || r.ptp)) exits(S, c, got, plan, p);
    }
    if (r.why) h.why = r.why; h.size = Math.max(h.size || 0, r.size);
    pushLog(S, r); return r;
  }
  // 买入成交后，按计划自动挂上止损和止盈
  function exits(S, c, q, plan, now) {
    const sp = plan.sp > 0 && plan.sp < now ? plan.sp : 0, tp = plan.tp > now ? plan.tp : 0;
    if (!sp && !tp) return null;
    const o = { id: S.oid++, c, side: 'sell', type: sp && tp ? 'oco' : sp ? 'stop' : 'limit', q, t: clock(S), auto: 1 };
    if (tp) o.p = tp; if (sp) o.sp = sp;
    S.orders.unshift(o); return o;
  }
  function doSell(S, c, q, usd, type) {
    const h = S.hold[c], part = Math.min(1, q / h.q), fee = usd * FEE, net = usd - fee, cost = h.cost * part, avg = h.cost / h.q;
    const r = { t: clock(S), c, side: 'sell', type, p: usd / q, q, usd, fee, pnl: net - cost, cost, avg };
    if (h.why) r.why = h.why; if (h.size) r.size = h.size;
    if (h.risk > 0) { r.R = r.pnl / (h.risk * part); h.risk *= 1 - part; }
    S.cash += net; h.q -= q; h.cost -= cost;
    if (h.q <= 1e-10) delete S.hold[c];
    pushLog(S, r); return r;
  }

  // 带触发条件的单子（当前行情）：stop 市价止盈止损，stopl 限价止盈止损，trail 跟踪委托。up 表示涨到才触发
  function trig(S, o, now, bad) {
    if (o.type === 'trail') {
      if (!(o.cb >= 0.001 && o.cb <= 0.2)) return bad('回调比例要在 0.1% 到 20% 之间。');
      const r = { cb: o.cb, ext: now, on: 1 }; if (o.act > 0 && (o.side === 'sell' ? o.act > now : o.act < now)) { r.act = o.act; r.on = 0; } return r;
    }
    if (o.type !== 'stop' && o.type !== 'stopl') return null;
    if (!(o.sp > 0)) return bad('先填触发价。'); if (Math.abs(o.sp / now - 1) < 1e-6) return bad('触发价和现在的价格一样，会马上触发。改一下，或者直接用市价单。');
    const r = { sp: o.sp, up: o.sp > now ? 1 : 0 };
    if (o.type === 'stopl') { if (!(o.p > 0)) return bad('先填触发以后的委托价。'); r.p = o.p; } return r;
  }
  // o: {c, side, type:'market'|'limit'|'stop'|'stopl'|'trail'|'oco', amt(买，USDT), q(卖，币), p 限价/止盈价, sp 止损触发价}
  function place(S, o) {
    const m = COINS[o.c], now = px(S, o.c), bk = bookOf(S, o.c), bad = err => ({ err });
    if (o.side === 'buy') {
      if (!(o.amt > 0)) return bad('先填要花多少 USDT。');
      if (o.amt > freeCash(S) + 0.005) return bad(`可用的钱不够，你现在能用 ${freeCash(S).toFixed(2)} USDT。`);
      if (o.amt < min(S)) return bad(`每笔最少 ${min(S)} USDT。`);
      const amt = Math.min(o.amt, freeCash(S));
      if (o.type === 'market') { past(S, { ...o, amt, t: clock(S) }, 'f', clock(S)); return { fill: doBuy(S, o.c, amt, walkBuy(S, o.c, amt).q, 'market', o.plan) }; }
      const cond = S.live && trig(S, o, now, bad); if (cond) { if (cond.err) return cond; const r = { id: S.oid++, c: o.c, side: 'buy', type: o.type, amt, t: clock(S), ...cond }; if (o.plan) r.plan = o.plan; S.orders.unshift(r); return { order: r }; }
      if (o.type !== 'limit') return bad('这种下单方式只用来卖出。');
      if (!(o.p > 0)) return bad('先填你愿意买的价格。');
      if (o.p >= bk.asks[0].p) return { fill: doBuy(S, o.c, amt, walkBuy(S, o.c, amt).q, 'market', o.plan), instant: true };
      const r = { id: S.oid++, c: o.c, side: 'buy', type: 'limit', p: o.p, amt, t: clock(S) };
      if (o.plan) r.plan = o.plan;
      S.orders.unshift(r); return { order: r };
    }
    const free = freeCoin(S, o.c);
    if (!(free > 0)) return bad(S.hold[o.c] ? `你的 ${o.c} 都在挂单里，先撤掉挂单才能再卖。` : `你还没有 ${o.c}，要先买入才能卖出。`);
    if (!(o.q > 0)) return bad(`先填要卖多少 ${o.c}。`);
    if (o.q > free * 1.0001) return bad(`不够卖，你现在能卖 ${fmtQ(o.c, free)} ${o.c}。`);
    const k = 10 ** m.qd, q = o.q >= Math.floor(free * k + 1e-6) / k ? free : o.q; // 填到能显示的最大数量，就当作全部卖出
    if (q * now < min(S) && q < free) return bad(`每笔最少 ${min(S)} USDT。`);
    if (o.type === 'market') { past(S, { ...o, q, t: clock(S) }, 'f', clock(S)); return { fill: doSell(S, o.c, q, walkSell(S, o.c, q).usd, 'market') }; }
    const cond = S.live && trig(S, o, now, bad); if (cond) { if (cond.err) return cond; const r = { id: S.oid++, c: o.c, side: 'sell', type: o.type, q, t: clock(S), ...cond }; S.orders.unshift(r); return { order: r }; }
    if (o.type !== 'stop') {
      if (!(o.p > 0)) return bad(o.type === 'oco' ? '先填止盈价。' : '先填你愿意卖的价格。');
      if (o.type === 'limit' && o.p <= bk.bids[0].p) return { fill: doSell(S, o.c, q, walkSell(S, o.c, q).usd, 'market'), instant: true };
      if (o.type === 'oco' && o.p <= now) return bad('止盈价要比现在的价格高。');
    }
    if (o.type !== 'limit') {
      if (!(o.sp > 0)) return bad('先填止损价。');
      if (o.sp >= now) return bad('止损价要比现在的价格低。');
    }
    const r = { id: S.oid++, c: o.c, side: 'sell', type: o.type, q, t: clock(S) };
    if (o.type !== 'stop') r.p = o.p;
    if (o.type !== 'limit') r.sp = o.sp;
    S.orders.unshift(r); return { order: r };
  }
  function cancel(S, id) { const i = S.orders.findIndex(o => o.id === id); return i < 0 ? null : S.orders.splice(i, 1)[0]; }
  // 历史委托：st 是 f 成交、x 撤单。只记当前行情账户
  function past(S, o, st, et) { if (!S.live) return; const r = { st, et }; for (const k of ['c', 'side', 'type', 'q', 'amt', 'p', 'sp', 'cb', 't']) if (o[k] != null) r[k] = o[k]; S.oh.unshift(r); if (S.oh.length > 120) S.oh.length = 120; }

  // 用一段时间的开、高、低去撮合挂单；止损和止盈都碰到时，按先止损算（保守）
  function match(S, bar) {
    const fills = [];
    for (const o of [...S.orders].reverse()) {
      const id0 = S.oid;
      const x = bar(o.c, o); if (!x) continue;
      const { o: op, h, l } = x; let f = null;
      const drop = () => { cancel(S, o.id); past(S, o, 'f', x.t || clock(S)); }, buy = o.side === 'buy', slip = SP(o.c) * 3, now1 = h === l;
      const take = (p, type) => { drop(); f = buy ? doBuy(S, o.c, o.amt, o.amt / (p * (1 + slip)), type, o.plan) : doSell(S, o.c, o.q, o.q * p * (1 - slip), type); };
      if (o.type === 'trail') {
        if (!o.on) { if (buy ? l <= o.act : h >= o.act) { o.on = 1; o.ext = o.act; } else continue; }
        const T = () => buy ? o.ext * (1 + o.cb) : o.ext * (1 - o.cb), z = T(), cl = x.c ?? op;
        if (buy ? h >= z : l <= z) take(buy ? Math.max(z, op) : Math.min(z, op), 'trail');
        else { o.ext = buy ? Math.min(o.ext, l) : Math.max(o.ext, h); if (buy ? cl >= T() : cl <= T()) take(T(), 'trail'); }
      } else if (o.up != null) {
        if (!(o.up ? h >= o.sp : l <= o.sp)) continue;
        if (o.type === 'stop') { take(o.up ? Math.max(o.sp, op) : Math.min(o.sp, op), 'stop'); f.sp = o.sp; }
        else { o.type = 'limit'; delete o.up; delete o.sp; if (now1 && (buy ? op <= o.p : op >= o.p)) { drop(); f = buy ? doBuy(S, o.c, o.amt, o.amt / op, 'limit', o.plan) : doSell(S, o.c, o.q, o.q * op, 'limit'); } }
      } else
      if (o.side === 'buy') { if (l <= o.p) { drop(); const p = Math.min(o.p, op); f = doBuy(S, o.c, o.amt, o.amt / p, 'limit', o.plan); } }
      else if (o.sp && l <= o.sp) { drop(); const p = Math.min(o.sp, op) * (1 - slip); f = doSell(S, o.c, o.q, o.q * p, 'stop'); f.sp = o.sp; }
      else if (o.p && h >= o.p) { drop(); const p = Math.max(o.p, op); f = doSell(S, o.c, o.q, o.q * p, o.type === 'limit' && !o.auto ? 'limit' : 'tp'); }
      if (f) { f.oid = o.id; if (x.t) { f.t = x.t; for (const n of S.orders) if (n.id >= id0) n.t = x.t; } fills.push(f); }
    }
    return fills;
  }
  // 历史练习：往前走一小时
  function step(S) {
    if (S.t >= seg(S.t).e - 1) return { end: true, fills: [] };
    S.t++;
    const fills = match(S, c => ({ o: open(c, S.t), h: D[c].H[S.t], l: D[c].L[S.t] }));
    if ((S.t + 1) % 24 === 0) { S.eq.push([S.t, Math.round(equity(S) * 100) / 100]); if (S.eq.length > 760) S.eq.shift(); }
    return { fills };
  }
  // 当前行情：收到一次新价格。买单看卖一价，卖单看买一价
  function tick(S) {
    const fills = match(S, (c, o) => { const q = Q[c]; if (!q) return null; const p = o.side === 'buy' ? q.ask : q.bid; return { o: p, h: p, l: p }; });
    S.at = now();
    const last = S.eq[S.eq.length - 1];
    if (Object.keys(S.hold).every(c => Q[c]) && (S.net || S.eq.length) && (!last || S.at - last[0] > 36e5 || fills.length)) mark(S);
    return fills;
  }
  // 当前行情：补上离开期间的 K 线。bars: {BTC:[{ms,me,o,h,l,c}]} 从旧到新
  function catchUp(S, bars) {
    const fills = [], times = [...new Set(Object.values(bars).flat().map(b => b.ms))].sort((a, b) => a - b);
    for (const ms of times) {
      if (ms < S.at) continue;
      fills.push(...match(S, (c, o) => { const b = bars[c]?.find(x => x.ms === ms); return b && ms >= o.t ? { o: b.o, h: b.h, l: b.l, c: b.c, t: Math.min(b.me, now()) } : null; }));
    }
    return fills;
  }

  const sma = (v, n) => { let s = 0; return v.map((x, i) => { s += x; if (i >= n) s -= v[i - n]; return i >= n - 1 ? s / n : null; }); };
  function rsi(v, n = 14) {
    let g = 0, l = 0; const out = [null];
    for (let i = 1; i < v.length; i++) {
      const d = v[i] - v[i - 1], u = Math.max(0, d), w = Math.max(0, -d);
      if (i <= n) { g += u / n; l += w / n; out.push(i === n ? 100 - 100 / (1 + g / (l || 1e-9)) : null); }
      else { g = (g * (n - 1) + u) / n; l = (l * (n - 1) + w) / n; out.push(100 - 100 / (1 + g / (l || 1e-9))); }
    }
    return out;
  }
  const ema = (v, n) => { let e = v[0]; const k = 2 / (n + 1); return v.map((x, i) => { e = i ? x * k + e * (1 - k) : x; return i >= Math.min(n - 1, v.length - 2) ? e : null; }); };
  const boll = (v, n = 20, m = 2) => { const mid = sma(v, n), sd = v.map((_, i) => i < n - 1 ? null : Math.sqrt(v.slice(i - n + 1, i + 1).reduce((s, x) => s + (x - mid[i]) ** 2, 0) / n)); return { mid, up: mid.map((x, i) => x == null ? null : x + m * sd[i]), dn: mid.map((x, i) => x == null ? null : x - m * sd[i]) }; };
  // 快线 DIF、慢线 DEA、柱子 MACD。前面不够长的不画
  function macd(v, a = 12, b = 26, c = 9) { const E0 = n => { let e = v[0]; const k = 2 / (n + 1); return v.map((x, i) => e = i ? x * k + e * (1 - k) : x); }, x = E0(a), y = E0(b), dif = x.map((z, i) => z - y[i]); let d = 0; const k = 2 / (c + 1), dea = dif.map((z, i) => d = i ? z * k + d * (1 - k) : z), s = Math.min(b - 1, Math.max(0, v.length - 24)); return { dif: dif.map((z, i) => i < s ? null : z), dea: dea.map((z, i) => i < s ? null : z), bar: dif.map((z, i) => i < s ? null : z - dea[i]) }; }
  function kdj(b, n = 9) { let K = 50, D1 = 50; const o = { k: [], d: [], j: [] }; b.forEach((x, i) => { if (i < n - 1) { o.k.push(null); o.d.push(null); o.j.push(null); return; } const w = b.slice(i - n + 1, i + 1), h = Math.max(...w.map(z => z.h)), l = Math.min(...w.map(z => z.l)), r = h > l ? (x.c - l) / (h - l) * 100 : 50; K = K * 2 / 3 + r / 3; D1 = D1 * 2 / 3 + K / 3; o.k.push(K); o.d.push(D1); o.j.push(3 * K - 2 * D1); }); return o; }
  // 用一段历史检验一套规则。r: {sig:'ma'|'rsi'|'high', stop, tp(几倍止损，0 为不设), risk}
  function backtest(c, from, to, r) {
    const all = candles(c, to, 24, 900), v = all.map(x => x.c), a = sma(v, 7), b = sma(v, 25), k = rsi(v);
    let cash = START_CASH, pos = null, peak = cash, dd = 0; const tr = [], eq = [];
    for (let i = 26; i < all.length; i++) {
      const x = all[i]; if (x.s < from) continue;
      if (pos) {
        let out = 0;
        if (x.l <= pos.sp) out = Math.min(pos.sp, x.o); else if (pos.tp && x.h >= pos.tp) out = Math.max(pos.tp, x.o);
        else if (r.sig === 'ma' ? a[i] < b[i] : r.sig === 'rsi' ? k[i] > 60 : x.c < Math.min(...v.slice(i - 10, i))) out = x.c;
        if (out) { const net = pos.q * out * (1 - FEE); cash += net; tr.push(net - pos.usd); pos = null; }
      } else {
        const go = r.sig === 'ma' ? a[i] > b[i] && a[i - 1] <= b[i - 1] : r.sig === 'rsi' ? k[i] < 30 : x.c > Math.max(...v.slice(i - 20, i));
        if (go) { const usd = Math.min(cash, cash * r.risk / r.stop); pos = { q: usd * (1 - FEE) / x.c, usd, sp: x.c * (1 - r.stop), tp: r.tp ? x.c * (1 + r.stop * r.tp) : 0 }; cash -= usd; }
      }
      const e = cash + (pos ? pos.q * x.c : 0); peak = Math.max(peak, e); dd = Math.max(dd, 1 - e / peak); eq.push(e);
    }
    const f = all.find(x => x.s >= from), win = tr.filter(x => x > 0);
    return { n: tr.length, win: win.length, ret: eq[eq.length - 1] / START_CASH - 1, dd, hold: v[v.length - 1] / f.o - 1, eq };
  }

  const mode = { live: false }, dec = c => mode.live ? DL[c] : COINS[c].d;
  // 位数少一点的写法：图上的刻度和输入框用，太长会放不下
  const din = (c, p) => Math.min(dec(c), p >= 1e4 ? 0 : p >= 1e3 ? 1 : 9), sub0 = p => { const z = Math.floor(-Math.log10(p) - 1e-9), s = Math.round(p * 10 ** (z + 4)); return `0.0${[...String(z)].map(x => '₀₁₂₃₄₅₆₇₈₉'[x]).join('')}${s}`; }, fmtA = (c, p) => { if (p > 0 && p < 1e-3 && dec(c) >= 8) return sub0(p); const d = din(c, p); return p.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); };
  function fmtP(c, p) { return p.toLocaleString('en-US', { minimumFractionDigits: dec(c), maximumFractionDigits: dec(c) }); }
  function fmtQ(c, q) { const k = 10 ** COINS[c].qd; return (Math.floor(q * k + 1e-6) / k).toLocaleString('en-US', { maximumFractionDigits: COINS[c].qd }); }

  // 存档可能来自旧版本或被改坏，逐项转成数字
  const EX = ['plan', 'turn', 'fear', 'greed', 'cash'];
  const WHY = ['trend', 'dip', 'break', 'news', 'feel', 'follow', 'test'];
  function clean(o, live) {
    const n = (x, d = 0) => Number.isFinite(+x) ? +x : d, S = live ? freshLive() : fresh();
    if (!o || typeof o !== 'object') return S;
    if (live && +o.v !== 2) return S;
    if (live) { S.at = n(o.at, S.at); S.t0 = n(o.t0, S.t0); S.net = n(o.net); }
    else { const t = Math.round(n(o.t, S.t)); if (SEG.some(g => t >= g.s && t < g.e)) { S.t = Math.max(1, t); S.t0 = Math.min(S.t, Math.max(1, Math.round(n(o.t0, S.t)))); if (seg(S.t0) !== seg(S.t)) S.t0 = S.t; } }
    S.cash = Math.max(0, n(o.cash, live ? 0 : START_CASH)); S.oid = n(o.oid, 1);
    const why = x => Array.isArray(x) ? x.filter(w => WHY.includes(w)) : [], txt = x => String(x ?? '').slice(0, 120);
    for (const c of live ? SC : HC) if (o.hold?.[c]) { const h = o.hold[c], q = n(h.q); if (q > 0) { S.hold[c] = { q, cost: n(h.cost) }; if (n(h.risk) > 0) S.hold[c].risk = n(h.risk); if (n(h.size) > 0) S.hold[c].size = n(h.size); if (why(h.why).length) S.hold[c].why = why(h.why); } }
    const T = ['market', 'limit', 'stop', 'oco', 'tp', ...(live ? ['stopl', 'trail'] : [])], side = x => x === 'sell' ? 'sell' : 'buy', arr = x => Array.isArray(x) ? x : [];
    S.orders = arr(o.orders).filter(x => x && COINS[x.c] && !COINS[x.c].f && T.includes(x.type) && (x.type !== 'trail' || (n(x.cb) > 0 && n(x.ext) > 0))).map(x => { const r = { id: n(x.id), c: x.c, side: side(x.side), type: x.type, t: n(x.t) }; for (const k of ['p', 'sp', 'q', 'amt', 'auto', 'up', 'cb', 'act', 'on', 'ext']) if (x[k] != null) r[k] = n(x[k]); if (x.plan && typeof x.plan === 'object') r.plan = { why: why(x.plan.why), txt: txt(x.plan.txt), sp: n(x.plan.sp), tp: n(x.plan.tp), auto: n(x.plan.auto) }; return r; });
    S.log = arr(o.log).filter(x => x && COINS[x.c] && !COINS[x.c].f && T.includes(x.type)).slice(0, 200).map(x => { const r = { c: x.c, side: side(x.side), type: x.type }; for (const k of ['t', 'p', 'q', 'usd', 'fee', 'pnl', 'cost', 'avg', 'sp', 'oid', 'size', 'risk', 'psp', 'ptp', 'R']) if (x[k] != null) r[k] = n(x[k]); if (EX.includes(x.ex)) r.ex = x.ex; if (why(x.why).length) r.why = why(x.why); if (x.txt) r.txt = txt(x.txt); return r; });
    if (live) S.oh = arr(o.oh).filter(x => x && COINS[x.c] && T.includes(x.type)).slice(0, 120).map(x => { const r = { c: x.c, side: side(x.side), type: x.type, st: x.st === 'x' ? 'x' : 'f' }; for (const k of ['q', 'amt', 'p', 'sp', 'cb', 't', 'et']) if (x[k] != null) r[k] = n(x[k]); return r; });
    S.eq = arr(o.eq).filter(Array.isArray).slice(-760).map(x => live ? [n(x[0]), n(x[1]), n(x[2]), n(x[3])] : [n(x[0]), n(x[1])]);
    if (!S.eq.length && !live) S.eq = [[S.t0, START_CASH]];
    return S;
  }

  root.Eng = { clk, now, DL, T0, HOURS, SEG, seg, ix, FEE, START_CASH, min, COINS, HC, flow, index, STARTS, D, Q, WHY, EX, mode, dec, din, fmtA, clock, load, ready, price, px, open, chg, time, candles, book, bookOf, walkBuy, walkSell, fresh, freshLive, freeCash, freeCoin, lockedCash, equity, place, cancel, step, tick, catchUp, sma, ema, boll, macd, kdj, rsi, backtest, fmtP, fmtQ, clean, SC, PC, SP, past };
})(typeof self !== 'undefined' ? self : globalThis);
