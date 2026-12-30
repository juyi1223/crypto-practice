// 合约引擎（U 本位永续，单向持仓）。不碰页面，只改传进来的账户 F。价格来自 Eng.Q['BTC.P']。
// 简化：维持保证金率只用第一档；资金费率跟着合约和现货的价差走，平时是 0.01%；标记价格取买一、卖一、最新价的中间值。
(function (root) {
  const E = root.Eng, MK = 0.0002, TK = 0.0005, FR = 0.0001, H8 = 288e5, LIQ = 0.015, MAXLEV = 20, CAP = 50000, MIN = 5;
  const k = c => c + '.P', C = E.PC, r6 = x => Math.round(x * 1e6) / 1e6;
  const fresh = () => ({ v: 1, at: E.now(), t0: E.now(), cash: 0, net: 0, pos: {}, orders: [], set: {}, log: [], hist: [], oh: [], eq: [], mk: {}, oid: 1, ok: 0 });
  const mid = (a, b, c) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));
  function mark(F, c) { const q = E.Q[k(c)]; if (q?.last > 0) F.mk[c] = mid(q.bid, q.ask, q.last); return F.mk[c] ?? F.pos[c]?.ep ?? NaN; }
  const M = (F, c, at) => at?.[c] ?? mark(F, c);
  const setOf = (F, c) => F.set[c] || { lev: 5, iso: 1 };
  const upnl = (F, c, at) => { const p = F.pos[c]; return p ? p.side * p.q * (M(F, c, at) - p.ep) : 0; };
  const mmr = c => E.COINS[k(c)].mm;
  const mm = (F, c, at) => { const p = F.pos[c]; return p ? p.q * M(F, c, at) * mmr(c) : 0; };
  const cs = F => Object.keys(F.pos);
  const equity = (F, at) => F.cash + cs(F).reduce((s, c) => s + upnl(F, c, at), 0);
  // 占用的保证金：逐仓是单独拨出来的那份，全仓按标记价格 ÷ 杠杆
  const im = (F, c, at) => { const p = F.pos[c]; return !p ? 0 : p.iso ? p.m : p.q * M(F, c, at) / p.lev; };
  const orderIm = F => F.orders.reduce((s, o) => s + (o.ro || closes(F, o) ? 0 : o.q * (o.p || o.sp || o.ext) / setOf(F, o.c).lev), 0);
  const closes = (F, o) => { const p = F.pos[o.c]; return p && p.side !== o.side && o.q <= p.q * 1.0001; };
  const crossW = F => F.cash - cs(F).reduce((s, c) => s + (F.pos[c].iso ? F.pos[c].m : 0), 0);
  const crossU = (F, at) => cs(F).reduce((s, c) => s + (F.pos[c].iso ? 0 : upnl(F, c, at)), 0);
  const free = F => Math.max(0, crossW(F) + crossU(F) - cs(F).reduce((s, c) => s + (F.pos[c].iso ? 0 : im(F, c)), 0) - orderIm(F));
  const movable = F => Math.max(0, Math.min(free(F), crossW(F))); // 能划回现货的：没平仓的盈利不能转走
  // 强平价：保证金 + 没平仓的盈亏 = 维持保证金 时的标记价格。0 表示不会被强平
  function liqOf(c, side, q, ep, wb) { const m = mmr(c), x = side > 0 ? (q * ep - wb) / (q * (1 - m)) : (q * ep + wb) / (q * (1 + m)); return x > 0 ? x : 0; }
  function liq(F, c, at) {
    const p = F.pos[c]; if (!p) return 0; if (p.iso) return liqOf(c, p.side, p.q, p.ep, p.m);
    let wb = crossW(F); for (const x of cs(F)) if (x !== c && !F.pos[x].iso) wb += upnl(F, x, at) - mm(F, x, at);
    return liqOf(c, p.side, p.q, p.ep, wb);
  }
  // 保证金比率：到 100% 就强平
  const ratio = (F, c) => { const p = F.pos[c]; if (!p) return 0; if (p.iso) { const e = p.m + upnl(F, c); return e > 0 ? mm(F, c) / e : 1; } const e = crossW(F) + crossU(F), t = cs(F).reduce((s, x) => s + (F.pos[x].iso ? 0 : mm(F, x)), 0); return e > 0 ? t / e : 1; };
  const stamp = F => { F.eq.push([E.now(), Math.round(equity(F) * 100) / 100, E.Q.BTC?.last || 0, F.net]); if (F.eq.length > 760) F.eq.shift(); };
  function flow(F, u) { stamp(F); F.cash = Math.max(0, F.cash + u); if (F.cash < 1e-7) F.cash = 0; F.net = r6(F.net + u); stamp(F); }
  const push = (a, x, n) => { a.unshift(x); if (a.length > n) a.length = n; };
  function past(F, o, st, et) { const r = { st, et }; for (const x of ['c', 'side', 'type', 'q', 'p', 'sp', 'cb', 'ro', 't']) if (o[x] != null) r[x] = o[x]; push(F.oh, r, 120); }

  // 把一笔成交记进仓位。同方向是加仓，反方向先平掉，多出来的部分反手
  function apply(F, c, side, q, p, rate, x) {
    const out = [], t = x.t || E.now(), at = { ...(x.at || {}), [c]: p }; let left = q, P = F.pos[c];
    if (P && P.side !== side) {
      const n = Math.min(left, P.q), part = n / P.q, pnl = P.side * n * (p - P.ep), fee = n * p * rate, base = (P.iso ? P.m : P.q * P.ep / P.lev) * part;
      F.cash += pnl - fee; P.pn += pnl; P.fee += fee; if (P.iso) P.m -= P.m * part;
      const r = { t, c, k: 'close', how: x.how || 'market', side, ps: P.side, q: n, p, ep: P.ep, fee, pnl: pnl - fee, roe: base ? (pnl - fee) / base : 0, lev: P.lev, iso: P.iso };
      if (P.risk > 0) { r.R = r.pnl / (P.risk * part); P.risk *= 1 - part; } if (P.why) r.why = P.why;
      P.q -= n; left -= n; P.cq = (P.cq || 0) + n; P.cv = (P.cv || 0) + n * p; push(F.log, r, 200); out.push(r);
      if (P.q <= 10 ** -E.COINS[k(c)].qd / 2) close(F, c, t, x.how || 'market');
      if (F.cash < 1e-9) F.cash = 0;
    }
    if (left > 10 ** -E.COINS[k(c)].qd / 2 && !x.ro) {
      const s = setOf(F, c), eq = equity(F, at), fee = left * p * rate; P = F.pos[c]; const add = !!P;
      if (!P) P = F.pos[c] = { side, q: 0, ep: 0, lev: s.lev, iso: s.iso, m: 0, t, fee: 0, pn: 0, fund: 0 };
      P.ep = (P.ep * P.q + p * left) / (P.q + left); P.q += left; if (P.iso) P.m += left * p / P.lev; F.cash -= fee; P.fee += fee; P.mq = Math.max(P.mq || 0, P.q);
      const r = { t, c, k: add ? 'add' : 'open', how: x.how || 'market', side, q: left, p, fee, lev: P.lev, iso: P.iso, size: left * p / eq }, pl = x.plan;
      if (pl) {
        if (pl.why?.length) P.why = r.why = pl.why; if (pl.txt) r.txt = pl.txt;
        if (pl.sl > 0 && (p - pl.sl) * side > 0) { P.sl = pl.sl; r.psl = pl.sl; const u = left * Math.abs(p - pl.sl) + 2 * fee; r.risk = u / eq; P.risk = (P.risk || 0) + u; }
        if (pl.tp > 0 && (pl.tp - p) * side > 0) { P.tp = pl.tp; r.ptp = pl.tp; }
      }
      push(F.log, r, 200); out.push(r);
    }
    return out;
  }
  function close(F, c, t, how) {
    const P = F.pos[c]; delete F.pos[c];
    push(F.hist, { c, side: P.side, q: P.mq, ep: P.ep, cp: P.cv / P.cq, pnl: P.pn - P.fee + P.fund, fee: P.fee, fund: P.fund, lev: P.lev, iso: P.iso, t0: P.t, t1: t, how }, 120);
    for (const o of F.orders.filter(o => o.c === c && o.ro)) { F.orders.splice(F.orders.indexOf(o), 1); past(F, o, 'x', t); }
  }
  // 市价吃单的均价
  function vwap(c, side, q) {
    const b = E.bookOf({ live: 1 }, k(c)), a = side > 0 ? b.asks : b.bids; let left = q, u = 0;
    for (let i = 0; i < a.length && left > 1e-12; i++) { const n = i === a.length - 1 ? left : Math.min(left, a[i].q); u += n * a[i].p; left -= n; } return u / q;
  }
  const hasQ = c => E.Q[k(c)]?.last > 0;
  // 还能开多少（币）：可用 ÷（1÷杠杆 + 手续费）；反方向有仓位时加上能平掉的
  function maxQ(F, c, side, p) { const s = setOf(F, c), P = F.pos[c], a = free(F) / (p * (1 / s.lev + 2 * TK)); return P && P.side !== side ? P.q + Math.max(0, a + im(F, c) / (p * (1 / s.lev + 2 * TK))) * 0.999 : a; }
  // o: {c, side:1|-1, type:'market'|'limit'|'stop'|'stopl'|'trail', q, p, sp, cb, act, ro, plan:{why,txt,sl,tp}}
  function place(F, o) {
    const bad = err => ({ err }), { c, side, type } = o, m = E.COINS[k(c)], P = F.pos[c], opp = P && P.side !== side;
    if (!hasQ(c)) return bad('行情还没读到，等几秒再下单。');
    const q0 = E.Q[k(c)], now = side > 0 ? q0.ask : q0.bid, mp = mark(F, c); let q = Math.floor(o.q * 10 ** m.qd + 1e-6) / 10 ** m.qd;
    if (o.ro && opp && o.q >= P.q * 0.9999) q = P.q;
    if (!(q > 0)) return bad(`先填数量，最少 ${10 ** -m.qd} ${c}。`);
    if (o.ro && !opp) return bad(P ? '“只减仓”只能减少已有的仓位，方向要和仓位相反。' : `你现在没有 ${c} 的仓位，不能“只减仓”。`);
    if (o.ro) q = Math.min(q, P.q);
    if (type === 'limit' || type === 'stopl') if (!(o.p > 0)) return bad('先填委托价。');
    if (type === 'stop' || type === 'stopl') { if (!(o.sp > 0)) return bad('先填触发价。'); if (Math.abs(o.sp / mp - 1) < 1e-6) return bad('触发价和现在的价格一样，会马上触发。改一下，或者直接用市价单。'); }
    if (type === 'trail' && !(o.cb >= 0.001 && o.cb <= 0.1)) return bad('回调比例要在 0.1% 到 10% 之间。');
    const ref = o.p || o.sp || now, open = opp ? Math.max(0, q - P.q) : q;
    if (!o.ro && open > 0) {
      if (open * ref < MIN && !opp) return bad(`每笔最少 ${MIN} USDT（按仓位价值算）。`);
      if (open * ref + (P && !opp ? P.q * mp : 0) > CAP) return bad(`这里每个合约最多开 ${CAP.toLocaleString('en-US')} USDT 的仓位。`);
      const need = open * ref * (1 / setOf(F, c).lev + TK), have = free(F) + (opp ? im(F, c) : 0);
      if (need > have * 1.0005 + 0.005) return bad(`保证金不够。这一单要 ${need.toFixed(2)} USDT，你现在可用 ${have.toFixed(2)} USDT。`);
      const s = setOf(F, c), sl = o.plan?.sl; if (sl > 0) { if ((ref - sl) * side <= 0) return bad(side > 0 ? '做多的止损价要比开仓价低。' : '做空的止损价要比开仓价高。'); const lq = liqOf(c, side, open, ref, open * ref / s.lev); if (s.iso && lq && (sl - lq) * side <= 0) return bad(`止损价比强平价（约 ${E.fmtP(k(c), lq)}）还远，没到止损就先被强平了。止损设近一点，或者降低杠杆。`); }
      if (o.plan?.tp > 0 && (o.plan.tp - ref) * side <= 0) return bad(side > 0 ? '做多的止盈价要比开仓价高。' : '做空的止盈价要比开仓价低。');
    }
    const t = E.now(), done = (p, rate, how) => { const f = apply(F, c, side, q, p, rate, { ro: o.ro, plan: o.plan, how, t }); past(F, { ...o, q, t }, 'f', t); return { fills: f }; };
    if (type === 'market') return done(vwap(c, side, q), TK, 'market');
    if (type === 'limit' && (o.p - now) * side >= 0) return { ...done(side > 0 ? Math.min(o.p, vwap(c, side, q)) : Math.max(o.p, vwap(c, side, q)), TK, 'limit'), instant: 1 };
    const r = { id: F.oid++, c, side, type, q, t }; if (o.ro) r.ro = 1; if (o.plan) r.plan = o.plan;
    if (type === 'limit' || type === 'stopl') r.p = o.p;
    if (type === 'stop' || type === 'stopl') { r.sp = o.sp; r.up = o.sp > mp ? 1 : 0; }
    if (type === 'trail') { r.cb = o.cb; r.ext = mp; r.on = 1; if (o.act > 0 && (side < 0 ? o.act > mp : o.act < mp)) { r.act = o.act; r.on = 0; } }
    F.orders.unshift(r); return { order: r };
  }
  function cancel(F, id) { const i = F.orders.findIndex(o => o.id === id); if (i < 0) return null; const o = F.orders.splice(i, 1)[0]; past(F, o, 'x', E.now()); return o; }
  function setLev(F, c, lev) {
    lev = Math.max(1, Math.min(MAXLEV, Math.round(lev))); const P = F.pos[c], s = setOf(F, c), old = s.lev;
    if (P?.iso && lev < P.lev) return { err: '逐仓有仓位的时候只能调高杠杆，不能调低。想更安全，可以追加保证金。' };
    F.set[c] = { ...s, lev }; if (P) { const pl = P.lev; P.lev = lev; if (!P.iso && lev < pl && crossW(F) + crossU(F) < cs(F).reduce((x, y) => x + (F.pos[y].iso ? 0 : im(F, y)), 0) + orderIm(F)) { P.lev = pl; F.set[c] = { ...s, lev: old }; return { err: '调低以后保证金不够，先划转一些进来，或者先减仓。' }; } }
    return { lev };
  }
  function setIso(F, c, iso) { if (F.pos[c]) return { err: `${c} 还有仓位，平掉以后才能切换。` }; if (F.orders.some(o => o.c === c)) return { err: `${c} 还有挂单，撤掉以后才能切换。` }; F.set[c] = { ...setOf(F, c), iso: iso ? 1 : 0 }; return {}; }
  // 逐仓追加或减少保证金
  function addM(F, c, u) {
    const P = F.pos[c]; if (!P?.iso) return { err: '只有逐仓的仓位能单独调保证金。' }; if (!u) return { err: '先填金额。' };
    if (u > free(F) + 0.005) return { err: `可用只有 ${free(F).toFixed(2)} USDT。` };
    if (u < 0) { const can = Math.max(0, Math.min(P.m, P.m + upnl(F, c)) - P.q * mark(F, c) / P.lev); if (-u > can + 0.005) return { err: `最多能减少 ${can.toFixed(2)} USDT，再少就不够这个杠杆要的保证金了。` }; }
    P.m += Math.min(u, free(F)); return {};
  }
  function setTs(F, c, tp, sl) {
    const P = F.pos[c], m = mark(F, c); if (!P) return { err: '仓位已经不在了。' };
    if (tp > 0 && (tp - m) * P.side <= 0) return { err: P.side > 0 ? '做多的止盈价要比现在的价格高。' : '做空的止盈价要比现在的价格低。' };
    if (sl > 0 && (m - sl) * P.side <= 0) return { err: P.side > 0 ? '做多的止损价要比现在的价格低。' : '做空的止损价要比现在的价格高。' };
    const lq = liq(F, c); if (sl > 0 && lq && (sl - lq) * P.side <= 0) return { err: `止损价比强平价 ${E.fmtP(k(c), lq)} 还远，没到止损就先被强平了。` };
    if (tp > 0) P.tp = tp; else delete P.tp; if (sl > 0) { P.sl = sl; if (!P.risk && (P.ep - sl) * P.side > 0) P.late = 1; } else delete P.sl; return {};
  }

  // 用一段时间的开、高、低、收撮合。x: {c:{o,h,l,c}}，t 是这段结束的时间，at 是别的币的价格
  function match(F, x, t, live) {
    const out = [], at = live ? null : F.mk;
    const slip = c => E.SP(k(c)) * 3;
    for (const c of Object.keys(x)) {
      const b = x[c]; if (!live) F.mk[c] = b.o;
      // 仓位：先看不利的方向（止损、强平），再看止盈
      const guard = () => {
        const P = F.pos[c]; if (!P) return; const s = P.side, bad = s > 0 ? b.l : b.h, good = s > 0 ? b.h : b.l, lq = liq(F, c, at);
        const L = lq > 0 && (bad - lq) * s <= 0, SL = P.sl > 0 && (bad - P.sl) * s <= 0;
        const fillAt = p => (s > 0 ? Math.min(p, b.o) : Math.max(p, b.o)) * (1 - s * slip(c));
        if (SL && !(L && (lq - P.sl) * s > 0) && !(L && (b.o - lq) * s <= 0)) out.push(...apply(F, c, -s, P.q, fillAt(P.sl), TK, { ro: 1, how: 'sl', t, at }));
        else if (L) out.push(...wipe(F, c, lq, t, at));
        else if (P.tp > 0 && (good - P.tp) * s >= 0) out.push(...apply(F, c, -s, P.q, (s > 0 ? Math.max(P.tp, live ? b.o : P.tp) : Math.min(P.tp, live ? b.o : P.tp)) * (1 - s * slip(c)), TK, { ro: 1, how: 'tp', t, at }));
      };
      guard();
      for (const o of F.orders.filter(o => o.c === c).reverse()) {
        if (!F.orders.includes(o) || (!live && t <= o.t)) continue;
        const s = o.side; let p = 0, rate = TK, how = o.type;
        if (o.type === 'trail') {
          if (!o.on) { if (s < 0 ? b.h >= o.act : b.l <= o.act) { o.on = 1; o.ext = o.act; } else continue; }
          const T = () => o.ext * (1 + s * o.cb), z = T();
          if (s > 0 ? b.h >= z : b.l <= z) p = (s > 0 ? Math.max(z, b.o) : Math.min(z, b.o)); else { o.ext = s > 0 ? Math.min(o.ext, b.l) : Math.max(o.ext, b.h); if (s > 0 ? b.c >= T() : b.c <= T()) p = T(); }
          if (p) p *= 1 + s * slip(c);
        } else if (o.up != null) {
          if (!(o.up ? b.h >= o.sp : b.l <= o.sp)) continue;
          if (o.type === 'stop') p = (o.up ? Math.max(o.sp, b.o) : Math.min(o.sp, b.o)) * (1 + s * slip(c));
          else { o.type = 'limit'; delete o.up; if (live && (o.p - b.o) * s >= 0) p = b.o; }
        } else if (s > 0 ? b.l <= o.p : b.h >= o.p) { p = s > 0 ? Math.min(o.p, b.o) : Math.max(o.p, b.o); rate = MK; how = 'limit'; }
        if (!p) continue;
        F.orders.splice(F.orders.indexOf(o), 1); const P = F.pos[c], opp = P && P.side !== s;
        if (o.ro && !opp) { past(F, o, 'x', t); continue; }
        const open = opp ? Math.max(0, o.q - P.q) : o.q, need = open * p * (1 / setOf(F, c).lev + rate);
        if (!o.ro && need > (free(F) + (opp ? im(F, c, at) : 0)) * 1.01 + 0.01) { past(F, o, 'x', t); out.push({ t, c, k: 'fail', side: s, q: o.q, p }); continue; }
        past(F, o, 'f', t); const fs = apply(F, c, s, o.ro ? Math.min(o.q, P.q) : o.q, p, rate, { ro: o.ro, plan: o.plan, how, t, at }); for (const f of fs) f.oid = o.id; out.push(...fs);
      }
      if (!live) F.mk[c] = b.c;
    }
    return out;
  }
  // 强平：按强平价平掉，再收强平清算费。剩下的保证金基本归零
  function wipe(F, c, lq, t, at) {
    const P0 = F.pos[c], list = P0.iso ? [c] : cs(F).filter(x => !F.pos[x].iso), out = [];
    for (const x of list) {
      const P = F.pos[x], p = x === c ? lq : M(F, x, at), n = P.q * p, left = P.iso ? P.m + P.side * P.q * (p - P.ep) : 0;
      const w0 = F.cash, m0 = P.iso ? P.m : 0, f = apply(F, x, -P.side, P.q, p, 0, { ro: 1, how: 'liq', t, at })[0], cut = P.iso ? Math.max(0, Math.min(left, n * LIQ)) : Math.max(0, Math.min(crossW(F), n * LIQ));
      F.cash = Math.max(0, F.cash - cut); if (P.iso) F.cash = Math.max(F.cash, w0 - m0); f.fee += cut; f.pnl = F.cash - w0; f.k = 'liq'; const h = F.hist[0]; if (h) { h.fee += cut; h.pnl -= cut; } out.push(f);
    }
    return out;
  }
  // 资金费：UTC 0、8、16 点各结一次。费率为正时多头付给空头，为负时反过来
  const rate = (c, t) => E.rate ? E.rate(c, t) : FR;
  function fund(F, from, to, at) {
    const out = [];
    for (let t = Math.floor(from / H8) * H8 + H8; t <= to; t += H8) for (const c of cs(F)) { const P = F.pos[c]; if (P.t >= t) continue; const u = -P.side * P.q * M(F, c, at) * rate(c, t); F.cash = Math.max(0, F.cash + u); if (P.iso) P.m = Math.max(0, P.m + u); P.fund += u; const r = { t, c, k: 'fund', side: P.side, q: P.q, p: M(F, c, at), pnl: u }; push(F.log, r, 200); out.push(r); }
    return out;
  }
  const nextFund = () => Math.floor(E.now() / H8) * H8 + H8;
  // 收到新价格
  function tick(F) {
    const now = E.now(), x = {}, out = [];
    for (const c of new Set([...cs(F), ...F.orders.map(o => o.c)])) if (hasQ(c)) { const m = mark(F, c); x[c] = { o: m, h: m, l: m, c: m }; }
    out.push(...fund(F, F.at, now), ...match(F, x, now, true)); F.at = now;
    const l = F.eq[F.eq.length - 1]; if (cs(F).every(hasQ) && (F.net || F.eq.length) && (!l || now - l[0] > 36e5 || out.length)) stamp(F);
    return out;
  }
  // 补上离开期间：bars {BTC:[{ms,me,o,h,l,c}]}，从旧到新
  function catchUp(F, bars) {
    const out = [], now = E.now(), by = {}; let cur = F.at; for (const c in bars) for (const b of bars[c]) (by[b.ms] ||= {})[c] = b;
    for (const ms of Object.keys(by).map(Number).sort((a, b) => a - b)) {
      const x = by[ms], me = Math.min(now, Object.values(x)[0].me); if (ms < F.at) continue;
      out.push(...match(F, x, me, false), ...fund(F, cur, me, F.mk)); cur = me;
    }
    F.at = cur; return out;
  }

  function clean(o) {
    const F = fresh(), n = (x, d = 0) => Number.isFinite(+x) ? +x : d, A = x => Array.isArray(x) ? x.filter(y => y && typeof y === 'object') : [], sd = x => +x < 0 ? -1 : 1; if (!o || typeof o !== 'object' || +o.v !== 1) return F;
    const T = ['market', 'limit', 'stop', 'stopl', 'trail'], HOW = [...T, 'tp', 'sl', 'liq'], ok = x => C.includes(x.c), num = (x, ks, r) => { for (const z of ks) if (x[z] != null) r[z] = n(x[z]); return r; }, why = x => Array.isArray(x) ? x.filter(w => E.WHY.includes(w)) : [], txt = x => String(x ?? '').slice(0, 120);
    num(o, ['at', 't0', 'cash', 'net', 'oid', 'ok'], F); F.cash = Math.max(0, F.cash);
    const lev = x => Math.max(1, Math.min(MAXLEV, Math.round(n(x, 5)))), plan = p => p && typeof p === 'object' ? { why: why(p.why), txt: txt(p.txt), sl: n(p.sl), tp: n(p.tp) } : null;
    for (const c of C) { const s = o.set?.[c]; if (s) F.set[c] = { lev: lev(s.lev), iso: s.iso ? 1 : 0 }; if (n(o.mk?.[c]) > 0) F.mk[c] = n(o.mk[c]); const p = o.pos?.[c]; if (p && n(p.q) > 0 && n(p.ep) > 0) { const r = num(p, ['q', 'ep', 'm', 't', 'fee', 'pn', 'fund', 'mq', 'cq', 'cv', 'tp', 'sl', 'risk', 'late'], { side: sd(p.side), lev: lev(p.lev), iso: p.iso ? 1 : 0 }); for (const z of ['m', 'fee', 'pn', 'fund', 't']) r[z] ??= 0; if (why(p.why).length) r.why = why(p.why); F.pos[c] = r; } }
    F.orders = A(o.orders).filter(x => ok(x) && T.includes(x.type) && n(x.q) > 0).slice(0, 60).map(x => { const r = num(x, ['id', 'q', 'p', 'sp', 'up', 'cb', 'act', 'on', 'ext', 'ro', 't'], { c: x.c, side: sd(x.side), type: x.type }), p = plan(x.plan); if (p) r.plan = p; return r; });
    F.log = A(o.log).filter(ok).slice(0, 200).map(x => { const r = num(x, ['t', 'q', 'p', 'ep', 'fee', 'pnl', 'roe', 'lev', 'iso', 'R', 'risk', 'size', 'psl', 'ptp', 'oid', 'ps'], { c: x.c, side: sd(x.side), k: ['open', 'add', 'close', 'liq', 'fund'].includes(x.k) ? x.k : 'open' }); if (HOW.includes(x.how)) r.how = x.how; if (why(x.why).length) r.why = why(x.why); if (x.txt) r.txt = txt(x.txt); if (E.EX.includes(x.ex)) r.ex = x.ex; return r; });
    F.hist = A(o.hist).filter(ok).slice(0, 120).map(x => num(x, ['q', 'ep', 'cp', 'pnl', 'fee', 'fund', 'lev', 'iso', 't0', 't1'], { c: x.c, side: sd(x.side), how: HOW.includes(x.how) ? x.how : 'market' }));
    F.oh = A(o.oh).filter(x => ok(x) && T.includes(x.type)).slice(0, 120).map(x => num(x, ['q', 'p', 'sp', 'cb', 'ro', 't', 'et'], { c: x.c, side: sd(x.side), type: x.type, st: x.st === 'x' ? 'x' : 'f' }));
    F.eq = (Array.isArray(o.eq) ? o.eq : []).filter(Array.isArray).slice(-760).map(x => [0, 1, 2, 3].map(i => n(x[i]))); return F;
  }
  root.Fut = { C, k, MK, TK, FR, rate, LIQ, MAXLEV, CAP, fresh, clean, mark, setOf, upnl, mm, mmr, equity, im, orderIm, free, movable, crossW, liq, liqOf, ratio, flow, place, cancel, setLev, setIso, addM, setTs, maxQ, vwap, hasQ, tick, catchUp, fund, nextFund, match };
})(typeof self !== 'undefined' ? self : globalThis);
