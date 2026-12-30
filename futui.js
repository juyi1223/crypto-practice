// 合约页面：下单、仓位、委托、杠杆、止盈止损。计算都在 fut.js，这里只管显示和按钮
const FUTUI = a => {
  const { $, $$, view, sheet, num, kv, kvs, openSheet, toast, esc, ltime, WHYS, EXS, whyT, U2, p2 } = a, S = () => a.S(), A = () => S().fu, k = () => X.c + '.P', Q = () => Eng.Q[k()], fp = (c, x) => Eng.fmtP(c + '.P', x), fq = (c, q) => Eng.fmtQ(c + '.P', q), raw = (c, q) => fq(c, q).replace(/,/g, ''), nm = c => `${c}USDT`;
  const X = { c: 'BTC', type: 'market', unit: 'u', amt: '', p: '', sp: '', cb: '1', act: '', ro: 0, ts: 0, tp: '', sl: '', tab: 'pos' }, T = {}, on = k => T[k] = 1;
  const TN = { market: '市价单', limit: '限价单', stop: '市价止盈止损', stopl: '限价止盈止损', trail: '跟踪委托' };
  const TX = { limit: '自己定价格，排队等。成交时按挂单收 0.02% 手续费。', market: '不挑价格，马上成交。手续费 0.05%。', stop: '标记价格碰到触发价，就用市价成交。可以用来止损、止盈，也可以用来追突破。', stopl: '标记价格碰到触发价，才挂出你定的限价单。价格跑得太快时可能成交不了。', trail: '价格朝有利的方向走，触发价就跟着走；回头超过你定的比例就成交。' };
  const HOW = { market: '市价', limit: '限价', stop: '条件市价', stopl: '条件限价', trail: '跟踪委托', tp: '止盈', sl: '止损', liq: '强平' };
  const sideT = s => s > 0 ? '多' : '空', col = s => s > 0 ? 'up' : 'down', lk = r => `${r.iso ? '逐仓' : '全仓'} ${r.lev}x`, act = o => o.ro ? (o.side > 0 ? '买入平空' : '卖出平多') : (o.side > 0 ? '买入/做多' : '卖出/做空');
  const din = x => Eng.din(k(), x), pxOf = side => X.type === 'limit' || X.type === 'stopl' ? num(X.p) : X.type === 'stop' ? num(X.sp) : side > 0 ? Q().ask : Q().bid;
  const qty = side => { const v = num(X.amt), p = pxOf(side); return !(v > 0) || !(p > 0) ? 0 : X.unit === 'u' ? v / p : v; };
  const box = (id, f, n, v, ph = '0') => `<div class="bx w"><div><label for="${id}">${n}</label><input id="${id}" data-x="${f}" inputmode="decimal" autocomplete="off" placeholder="${ph}" value="${v}"></div></div>`;
  const step = (f, n) => `<div class="bx"><button data-xadj="${f}" data-m="0.999" aria-label="${n}降低一点">−</button><div><label for="x-${f}">${n} (USDT)</label><input id="x-${f}" data-x="${f}" inputmode="decimal" autocomplete="off" value="${X[f]}"></div><button data-xadj="${f}" data-m="1.001" aria-label="${n}提高一点">+</button></div>`;

  /* ---- 页面 ---- */
  function page() {
    const top = `<div class="lt"><button class="on">U 本位合约</button><button data-xcalc>计算器</button><button data-xrule>规则</button>${a.ffbtn()}</div>${a.ffstrip()}`, pair = `<div class="pair"><button data-xpairs>${nm(X.c)} <small>永续</small></button><span id="pchg" class="sm"></span><span class="g"></span><button class="ico" data-xchart aria-label="看 K 线图">${a.ic('bars')}</button>${a.askB}</div>`;
    if (!Q()?.book) { view.innerHTML = `<div class="wrap">${top}${pair}${a.waitL()}</div>`; return; }
    view.innerHTML = `<div class="wrap lv">${top}${pair}<div class="fset" id="fset"></div><div id="fno"></div>
    <div class="desk"><div id="xf"></div><div class="bk" id="bk"></div></div>
    <div class="tabs scr">${[['pos', '仓位'], ['ord', '当前委托'], ['oh', '历史委托'], ['hist', '历史仓位'], ['log', '成交和资金费']].map(([t, n]) => `<button data-xtab="${t}" class="${t === X.tab ? 'on' : ''}">${n}</button>`).join('')}</div><div id="xpn"></div>
    <p class="fine" id="tm"></p><p class="fine" style="margin-top:4px">行情是模拟的，不是此刻的真实价格。维持保证金率和标记价格是简化的，点上面的“规则”看怎么算。钱是虚拟的，这里的盈亏不代表真实交易会有同样结果。</p></div>`;
    form(); live();
  }
  function defaults() {
    const m = Fut.mark(A(), X.c), def = (f, v) => { if (T[f] && num(X[f]) > 0) return; X[f] = v.toFixed(din(v)); const i = $('#x-' + f); if (i && document.activeElement !== i) i.value = X[f]; };
    if (X.type === 'limit') def('p', Q().last); if (X.type === 'stop') def('sp', m * 1.01); if (X.type === 'stopl') { def('sp', m * 1.01); def('p', num(X.sp) * 1.0005); }
  }
  function head() {
    const s = Fut.setOf(A(), X.c), e = $('#fset'); if (!e) return; const left = Math.max(0, Fut.nextFund() - Eng.now()) / 1000, h = Math.floor(left / 3600), m = Math.floor(left / 60) % 60;
    e.innerHTML = `<button data-xiso>${s.iso ? '逐仓' : '全仓'}</button><button data-xlev>${s.lev}x</button><p><small>资金费率 / 倒计时</small>${(Fut.rate(X.c, Eng.now()) * 100).toFixed(4)}% / <span id="xcd">${p2(h)}:${p2(m)}:${p2(Math.floor(left % 60))}</span></p>`;
    const no = $('#fno'), f = A(); no.innerHTML = f.cash < 0.01 && !Object.keys(f.pos).length ? `<button class="flow" data-mv="${S().live.cash > 1 || S().w.fund <= 1 ? 'sf' : 'ff'}"><div><small>合约账户还没有钱</small><b>先划转一些 USDT 进来</b></div><i>去划转</i></button>` : '';
  }
  function form() {
    defaults(); const t = X.type;
    $('#xf').innerHTML = `<button class="selb" data-xtypes style="margin-top:0">${TN[t]}</button>
    ${t === 'stop' || t === 'stopl' ? step('sp', '触发价') : ''}${t === 'limit' ? step('p', '价格') : ''}${t === 'stopl' ? step('p', '触发后的委托价') : ''}${t === 'market' ? '<div class="bx no">按当前最优价成交</div>' : ''}${t === 'trail' ? box('x-cb', 'cb', '回调比例 (%)', X.cb) + box('x-act', 'act', '激活价，可不填', X.act, '马上开始跟踪') : ''}
    <div class="bx un"><div><label for="x-amt">${X.unit === 'u' ? '仓位价值' : '数量'}</label><input id="x-amt" data-x="amt" inputmode="decimal" autocomplete="off" placeholder="0" value="${X.amt}"></div><button data-xunit aria-label="切换单位">${X.unit === 'u' ? 'USDT' : X.c}</button></div>
    <div class="slw"><input type="range" id="x-pc" min="0" max="100" step="1" value="0" aria-label="用最大可开的百分之几"><p><span>0</span><span>25</span><span>50</span><span>75</span><span>100%</span></p></div>
    ${S().qk && !X.ro ? `<label class="chk s"><input type="checkbox" data-xts ${X.ts ? 'checked' : ''}>止盈/止损</label>${X.ts ? box('x-tp', 'tp', '止盈触发价', X.tp, '可不填') + box('x-sl', 'sl', '止损触发价', X.sl, '可不填') : ''}` : ''}
    <label class="chk s"><input type="checkbox" data-xro ${X.ro ? 'checked' : ''}>只减仓</label>
    <div class="pre" id="xpre"></div><button class="go buy" data-xgo="1">${X.ro ? '买入平空' : '买入/做多'}</button><div class="pre" id="xpl"></div><button class="go sell" data-xgo="-1">${X.ro ? '卖出平多' : '卖出/做空'}</button><div class="pre" id="xps"></div>`;
    pre(1);
  }
  function maxOf(side) { const F = A(), p = pxOf(side), P0 = F.pos[X.c]; return !(p > 0) ? 0 : X.ro ? (P0 && P0.side !== side ? P0.q : 0) : Math.min(Fut.maxQ(F, X.c, side, p), Fut.CAP / p); }
  function pre(sl) {
    if (!$('#xpre')) return; const F = A(), s = Fut.setOf(F, X.c); $('#xpre').innerHTML = kv('可用', `${U2(Fut.free(F))} USDT`);
    for (const d of [1, -1]) { const q = qty(d), p = pxOf(d), m = maxOf(d), u = X.unit === 'u'; $(d > 0 ? '#xpl' : '#xps').innerHTML = kv(X.ro ? '可平' : '可开', u ? `${n0(m * p || 0)} USDT` : `${fq(X.c, m)} ${X.c}`) + (X.ro ? '' : kv('保证金', `${n2(q * p / s.lev || 0)} USDT`)); }
    if (sl) { const m = Math.max(maxOf(1), maxOf(-1)), q = Math.max(qty(1), qty(-1)); $('#x-pc').value = m > 0 ? Math.min(100, q / m * 100) : 0; }
  }
  function book() {
    const c = k(), q = Q(), b = q.book, n = X.type === 'market' ? 8 : 9, all = [...b.asks.slice(0, n), ...b.bids.slice(0, n)], mx = Math.max(...all.map(x => x.q * x.p)), row = (x, z) => `<button data-xpx="${x.p}" style="--w:${(x.q * x.p / mx * 100).toFixed(0)}%;--k:var(--${z})"><span class="${z}">${Eng.fmtP(c, x.p)}</span><span>${a.bq(c, x.q)}</span></button>`, sum = z => z.slice(0, 20).reduce((s, x) => s + x.q * x.p, 0), z = sum(b.bids) / (sum(b.bids) + sum(b.asks)) * 100;
    $('#bk').innerHTML = `<p class="hd"><span>价格(USDT)</span><span>数量(${X.c})</span></p>${b.asks.slice(0, n).reverse().map(x => row(x, 'down')).join('')}<strong class="${ud(q.chg)}">${Eng.fmtP(c, q.last)}<small>标记价格 ${Eng.fmtP(c, Fut.mark(A(), X.c))}</small></strong>${b.bids.slice(0, n).map(x => row(x, 'up')).join('')}<div class="bsr" role="img" aria-label="前 20 档里，买单占 ${z.toFixed(0)}%"><span class="a" style="width:${Math.min(75, Math.max(25, z)).toFixed(0)}%">买 ${z.toFixed(0)}%</span><span class="b">${(100 - z).toFixed(0)}% 卖</span></div>`;
  }
  const card = c => {
    const F = A(), p = F.pos[c], ok = Fut.hasQ(c), u = Fut.upnl(F, c), im = p.iso ? p.m : p.q * p.ep / p.lev, lq = Fut.liq(F, c), r = Fut.ratio(F, c), base = p.q * p.ep / p.lev;
    return `<div class="ps"><div class="pt"><i class="tg ${col(p.side)}">${sideT(p.side)}</i><b>${nm(c)} 永续</b><i class="tg">${lk(p)}</i><button data-xto="${c}">看图</button></div>
    <div class="pu"><p>未实现盈亏 (USDT)<strong class="${ud(u)}">${ok ? sg(u) : '…'}</strong></p><p>回报率<strong class="${ud(u)}">${ok ? pc(u / base) : '…'}</strong></p></div>
    <dl><div><dt>数量 (${c})</dt><dd>${fq(c, p.q)}</dd></div><div><dt>保证金 (USDT)</dt><dd>${n2(im)}</dd></div><div><dt>保证金比率</dt><dd class="${r > 0.6 ? 'down' : ''}">${(r * 100).toFixed(2)}%</dd></div><div><dt>开仓价格</dt><dd>${fp(c, p.ep)}</dd></div><div><dt>标记价格</dt><dd>${ok ? fp(c, Fut.mark(F, c)) : '…'}</dd></div><div><dt>强平价格</dt><dd class="warn2">${lq ? fp(c, lq) : '不会强平'}</dd></div></dl>
    <p class="sm">${p.tp || p.sl ? `止盈 ${p.tp ? fp(c, p.tp) : '没设'}，止损 ${p.sl ? fp(c, p.sl) : '<b class="warn">没设</b>'}` : '<b class="warn">还没有止盈止损</b>'}</p>
    <div class="three"><button data-xadjp="${c}">调整保证金</button><button data-xtsp="${c}">止盈/止损</button><button data-xclose="${c}">平仓</button></div></div>`;
  };
  const ordRow = o => `<div class="it"><div><b class="${col(o.side)}">${act(o)}</b> <b>${nm(o.c)}</b><br><span class="mut sm">${TN[o.type]}，${ltime(o.t)}<br>${o.sp ? `触发价 ${fp(o.c, o.sp)}，` : ''}${o.p ? `价格 ${fp(o.c, o.p)}，` : ''}${o.type === 'trail' ? `回调 ${+(o.cb * 100).toFixed(2)}%${o.on ? '' : `，激活价 ${fp(o.c, o.act)}`}，` : ''}数量 ${fq(o.c, o.q)}${o.plan?.sl ? `<br>成交后止损 ${fp(o.c, o.plan.sl)}` : ''}</span></div><button data-xcancel="${o.id}">撤单</button></div>`;
  function panel() {
    const el = $('#xpn'); if (!el) return; const F = A(), cs = Object.keys(F.pos), tb = (t, n, c) => { $(`[data-xtab=${t}]`).textContent = c ? `${n}(${c})` : n; }; tb('pos', '仓位', cs.length); tb('ord', '当前委托', F.orders.length);
    const acct = `<div class="fac">${kv('保证金余额', `${n2(Fut.equity(F))} USDT`)}${kv('钱包余额', `${n2(F.cash)} USDT`)}${kv('未实现盈亏', `<span class="${ud(Fut.equity(F) - F.cash)}">${sg(Fut.equity(F) - F.cash)} USDT</span>`)}</div>`;
    el.innerHTML = {
      pos: () => cs.length ? (cs.length > 1 ? '<div class="allc"><button data-xall>全部市价平仓</button></div>' : '') + [...cs].sort((x, y) => (y === X.c) - (x === X.c)).map(card).join('') + acct : '<p class="emp">没有仓位。开仓以后，盈亏和强平价会显示在这里。</p>' + (F.cash > 0 ? acct : ''),
      ord: () => (F.orders.length > 1 ? '<div class="allc"><button data-xcall>全部撤单</button></div>' : '') + (F.orders.map(ordRow).join('') || '<p class="emp">没有等待成交的委托。</p>'),
      oh: () => F.oh.slice(0, 40).map(o => `<div class="it"><b><span class="${col(o.side)}">${act(o)}</span> ${nm(o.c)}</b><b class="e">${o.st === 'f' ? '已成交' : '已撤销'}</b><span class="mut sm">${TN[o.type]}，${ltime(o.et)}<br>${o.p ? `价格 ${fp(o.c, o.p)}，` : ''}数量 ${fq(o.c, o.q)}</span><span></span></div>`).join('') || '<p class="emp">还没有历史委托。</p>',
      hist: () => F.hist.slice(0, 40).map(h => `<div class="it"><b><i class="tg ${col(h.side)}">${sideT(h.side)}</i> ${nm(h.c)} <small class="mut">${lk(h)}</small></b><b class="e ${ud(h.pnl)}">${sg(h.pnl)}</b><span class="mut sm">开仓 ${fp(h.c, h.ep)}，平仓 ${fp(h.c, h.cp)}<br>最大数量 ${fq(h.c, h.q)}，手续费 ${n2(h.fee)}${Math.abs(h.fund) > 0.004 ? `，资金费 ${sg(h.fund)}` : ''}<br>${ltime(h.t0)} 到 ${ltime(h.t1)}</span><span class="e mut sm">${HOW[h.how]}</span></div>`).join('') || '<p class="emp">还没有平掉的仓位。</p>',
      log: () => F.log.slice(0, 50).map(r => r.k === 'fund' ? `<div class="it"><b>资金费 ${nm(r.c)}</b><b class="e ${ud(r.pnl)}">${sg(r.pnl, x => x < 0.01 ? x.toFixed(4) : n2(x))}</b><span class="mut sm">${ltime(r.t)}，持有${sideT(r.side)}仓</span><span></span></div>` : `<div class="it"><b>${{ open: '开', add: '加', close: '平', liq: '强平' }[r.k]}${sideT(r.k === 'open' || r.k === 'add' ? r.side : r.ps)} ${nm(r.c)}（${HOW[r.how]}）</b><b class="e ${ud(r.pnl)}">${r.pnl != null ? sg(r.pnl) : ''}</b><span class="mut sm">${ltime(r.t)}<br>价格 ${fp(r.c, r.p)}，数量 ${fq(r.c, r.q)}，手续费 ${n2(r.fee)}${r.why?.length && r.k !== 'close' ? `<br>理由：${whyT(r)}` : ''}</span><span></span></div>`).join('') || '<p class="emp">还没有成交记录。</p>',
    }[X.tab]();
  }
  function live() {
    if (!$('#xf')) return; const q = Q(), e = $('#pchg'); e.className = `sm ${ud(q.chg)}`; e.textContent = pc(q.chg); $('#tm').textContent = a.stampT(); head(); book(); panel(); defaults(); pre(document.activeElement?.id !== 'x-pc');
  }
  setInterval(() => { const e = $('#xcd'); if (!e || document.hidden) return; const l = Math.max(0, Fut.nextFund() - Eng.now()) / 1000; e.textContent = `${p2(Math.floor(l / 3600))}:${p2(Math.floor(l / 60) % 60)}:${p2(Math.floor(l % 60))}`; }, 1000);

  /* ---- 下单 ---- */
  let Y = null, E = null;
  function order(side) {
    const t = X.type, o = { c: X.c, side, type: t, q: qty(side) }; if (X.ro) o.ro = 1;
    if (t === 'limit' || t === 'stopl') o.p = num(X.p); if (t === 'stop' || t === 'stopl') o.sp = num(X.sp); if (t === 'trail') { o.cb = num(X.cb) / 100; if (num(X.act) > 0) o.act = num(X.act); }
    if (X.unit === 'u' && num(X.amt) > 0) { const m = maxOf(side), s = +$('#x-pc').value; if (s >= 100) o.q = m; } return o;
  }
  function submit(side) {
    const F = A(); if (!F.ok) return riskSheet(side); const o = order(side), P0 = F.pos[X.c], opp = P0 && P0.side !== side;
    if (F.cash < 0.01) { toast('合约账户里没有 USDT，先划转一些进来。'); return a.moveSheet(S().live.cash > 1 || S().w.fund <= 1 ? 'sf' : 'ff'); }
    if (o.ro || S().qk || (opp && o.q <= P0.q * 1.0001 && o.q > 0)) { if (S().qk && X.ts && !o.ro) o.plan = { sl: num(X.sl) || 0, tp: num(X.tp) || 0 }; return send(o); }
    planSheet(o);
  }
  const adj = (id, n, v) => `<div class="fld"><span>${n}</span><div><input id="${id}" inputmode="decimal" autocomplete="off" aria-label="${n}" value="${v}"><button data-yadj="${id}" data-m="0.995" aria-label="${n}降低">−</button><button data-yadj="${id}" data-m="1.005" aria-label="${n}提高">+</button></div></div>`;
  const refP = o => o.type === 'limit' || o.type === 'stopl' ? o.p : o.type === 'stop' ? o.sp : o.side > 0 ? Q().ask : Q().bid;
  function planSheet(o) {
    const p = refP(o), s = Fut.setOf(A(), o.c), d = din(p), gap = Math.min(0.02, 0.4 / s.lev); if (!(p > 0)) return toast('先填价格。'); Y = { o, why: new Set() };
    openSheet(`<h2>先写计划，再${o.side > 0 ? '做多' : '做空'} ${o.c}</h2><p class="mut sm">${lk(s)}，${o.type === 'market' ? '市价约' : '价格'} ${fp(o.c, p)}。${o.side > 0 ? '做多：涨了赚，跌了亏。' : '做空：跌了赚，涨了亏。'}</p>
    <p class="lab">为什么现在开？可以选几个</p><div class="tags">${Object.entries(WHYS).map(([z, n]) => `<button data-ywhy="${z}" aria-pressed="false">${n}</button>`).join('')}</div>
    <div class="fld"><div><input id="y-txt" maxlength="80" autocomplete="off" aria-label="补充说明" placeholder="补充一句（可不填）" style="font-weight:400"></div></div>
    <div class="g2">${adj('y-sl', `止损价，${o.side > 0 ? '跌' : '涨'}到就平`, (p * (1 - o.side * gap)).toFixed(d))}${adj('y-tp', '止盈价，可不填', (p * (1 + o.side * gap * 2)).toFixed(d))}</div>
    <div class="fld"><span>仓位价值，USDT（已经乘过杠杆）</span><div><input id="y-amt" inputmode="decimal" autocomplete="off" aria-label="仓位价值" value="${o.q > 0 ? (o.q * p).toFixed(2) : ''}" placeholder="0"><button data-yone style="width:auto;padding:0 12px">按 1% 算好</button></div></div>
    <div id="y-sum"></div><div class="pf"><p id="y-msg" class="sm"></p><div><button class="btn ghost" data-close>先不开</button><button class="btn ${o.side > 0 ? 'buy' : 'sell'}" data-ygo disabled>确认${o.side > 0 ? '做多' : '做空'}</button></div></div>`);
    sum();
  }
  function read() { const o = Y.o, p = refP(o), v = i => num($(i, sheet).value), u = v('#y-amt'), q = Math.floor(u / p * 10 ** Eng.COINS[o.c + '.P'].qd + 1e-6) / 10 ** Eng.COINS[o.c + '.P'].qd; return { o, p, u, q, sl: v('#y-sl'), tp: v('#y-tp'), s: Fut.setOf(A(), o.c), eq: Fut.equity(A()) }; }
  function sum(msg) {
    const { o, p, u, q, sl, tp, s, eq } = read(), F = A(), d = o.side, out = [], miss = []; let bad = ''; const m = u / s.lev, free = Fut.free(F), lq = Fut.liqOf(o.c, d, q || 1, p, s.iso ? (q || 1) * p / s.lev : Fut.crossW(F)), fee = q * p * Fut.TK * 2, loss = q * Math.abs(p - sl) + fee;
    if (!Y.why.size) miss.push('选一个理由'); if (!(u > 0)) miss.push('填仓位价值');
    if (sl > 0 && (p - sl) * d <= 0) bad = d > 0 ? '做多的止损价要比开仓价低。' : '做空的止损价要比开仓价高。'; else if (tp > 0 && (tp - p) * d <= 0) bad = d > 0 ? '做多的止盈价要比开仓价高。' : '做空的止盈价要比开仓价低。';
    else if (u > 0 && !(q > 0)) bad = `太少了，最少 ${10 ** -Eng.COINS[o.c + '.P'].qd} ${o.c}，约 ${n2(p * 10 ** -Eng.COINS[o.c + '.P'].qd)} USDT。`; else if (u > 0 && m > free * 1.001 + 0.01) bad = `保证金不够，可用只有 ${n2(free)} USDT。`; else if (sl > 0 && lq && (sl - lq) * d <= 0) bad = '止损价比强平价还远，没到止损就先被强平了。止损设近一点，或者降低杠杆。';
    if (q > 0) {
      out.push(['数量', `${fq(o.c, q)} ${o.c}`], ['占用保证金', `${n2(m)} USDT`], ['强平价，约', lq ? `${fp(o.c, lq)}（再${d > 0 ? '跌' : '涨'} ${(Math.abs(lq / p - 1) * 100).toFixed(1)}%）` : '不会强平'], ['开仓加平仓手续费，约', `${n2(fee)} USDT`]);
      if (sl > 0 && !bad) { const r = loss / eq; out.push(['到止损，约亏', `<span class="${r > 0.0105 ? 'down' : ''}">${n2(loss)}（合约账户的 ${(r * 100).toFixed(1)}%）</span>`]); if (tp > 0) out.push(['到止盈，约赚', `${n2(q * Math.abs(tp - p) - fee)}（亏损的 ${((q * Math.abs(tp - p) - fee) / loss).toFixed(1)} 倍）`]); } else if (!(sl > 0)) out.push(['没有止损', '<span class="down">可能亏掉全部保证金</span>']);
    }
    $('#y-sum', sheet).innerHTML = out.length ? `<table>${out.map(([x, y]) => `<tr><td>${x}</td><td>${y}</td></tr>`).join('')}</table>` : ''; const e = $('#y-msg', sheet), over = q > 0 && sl > 0 && loss / eq > 0.0105; e.className = `sm ${msg || bad ? 'down' : 'mut'}`; e.textContent = msg || bad || (miss.length ? `还差：${miss.join('、')}` : over ? '到止损会亏掉超过 1%。可以点“按 1% 算好”，也可以自己决定。' : '计划写好了。'); $('[data-ygo]', sheet).disabled = !!(bad || miss.length);
  }
  async function send(o, say = toast) {
    const F = A(); if (a.busy()) return false; a.busy(1); $$('[data-xgo]').forEach(b => { b.disabled = true; }); let err = ''; try { await Live.init(); await Live.book(o.c + '.P'); } catch (e) { err = a.errT(e); } a.busy(0); $$('[data-xgo]').forEach(b => { b.disabled = false; });
    if (F !== A()) return false; if (err) { say(`这一单没有下。${err}`); return false; }
    const r = Fut.place(F, o); if (r.err) { say(r.err); return false; }
    X.amt = ''; if (r.fills) { X.tab = 'pos'; r.fills.forEach(noteF); a.stamp(1); fillSheet(r.fills, r.instant); }
    else { X.tab = 'ord'; note('forder', r.order); for (const z in T) delete T[z]; if (sheet.open) sheet.close(); toast(`挂上了，在“当前委托”里能看到。${o.type === 'limit' ? '价格到了会自动成交。' : '碰到触发条件会自动成交。'}`); }
    a.save(); if (a.V() === 'fut') { $$('[data-xtab]').forEach(b => b.classList.toggle('on', b.dataset.xtab === X.tab)); form(); live(); } return true;
  }
  const note = (k0, r) => { const o = {}; for (const z of ['c', 'side', 'type', 'k', 'how', 'q', 'p', 'sp', 'cb', 'ro', 'fee', 'pnl', 'roe', 'lev', 'iso', 'size', 'risk', 'psl', 'ptp', 'R', 'why', 'txt']) if (r[z] != null) o[z === 'k' ? 'kk' : z] = typeof r[z] === 'number' ? +r[z].toPrecision(7) : r[z]; a.note(k0, o); };
  const noteF = r => { if (r.k === 'fail') return note('ffail', r); note(r.k === 'fund' ? 'fund' : 'ffill', r); if ((r.k === 'open' || r.k === 'add') && r.why) a.grade('f', r); };
  function review(r) {
    const o = [], e = (r.size || 0);
    if (r.k === 'open' || r.k === 'add') {
      if (r.risk > 0.0105) o.push(`到止损会亏掉合约账户的 ${(r.risk * 100).toFixed(1)}%，超过了 1%。同样的止损，仓位开到这次的 ${Math.floor(1 / r.risk)}% 才合适。`); else if (r.risk > 0) o.push(`到止损最多亏合约账户的 ${(r.risk * 100).toFixed(1)}%，控制得好。接下来按计划等。`);
      if (!r.psl) o.push('这个仓位没有止损。合约放大了亏损，现在就点“止盈/止损”设一个。');
      if (e > 3) o.push(`仓位是合约账户的 ${e.toFixed(1)} 倍。价格动 1%，账户就动 ${e.toFixed(1)}%。`); if (r.lev > 10) o.push(`${r.lev} 倍杠杆，反向走约 ${(100 / r.lev).toFixed(0)}% 就会强平，一天里很常见。`);
      if (r.why?.some(w => w === 'feel' || w === 'follow')) o.push('理由里有“凭感觉”或“跟着别人”。做完以后回头比一比，这类交易的成绩有没有差别。');
    } else if (r.k === 'liq') o.push('强平，就是保证金不够撑住亏损，系统强行平掉了仓位，还收了一笔清算费。这份保证金基本没了。', '下次先把止损设在强平价前面，再把杠杆降下来。止损是你自己决定亏多少，强平是别人替你决定。');
    else {
      o.push(r.how === 'sl' ? (r.pnl < 0 ? '止损按计划执行了，亏损被控制住。这是做对了，不是失败。' : '止损触发时还是赚的，等于把利润保住了。') : r.how === 'tp' ? '价格到了你的目标，自动平掉了。' : r.pnl > 0 ? '这笔赚了。先别急着加大，看多做几笔以后的总成绩。' : '小亏很正常，只要每次都亏得不多。');
      if (r.R != null) o.push(r.R >= 0 ? `你计划最多亏 1 份，这次赚了 ${r.R.toFixed(1)} 份。` : `你计划最多亏 1 份，这次亏了 ${(-r.R).toFixed(1)} 份。`);
    } return o.slice(0, 3).map(x => `<p>${x}</p>`).join('');
  }
  function fillSheet(rs, instant) {
    rs = rs.filter(r => r.k !== 'fund' && r.k !== 'fail'); if (!rs.length) return; const r = rs[rs.length - 1], F = A(), op = r.k === 'open' || r.k === 'add', P0 = F.pos[r.c], ps = op ? r.side : r.ps, lq = P0 && Fut.liq(F, r.c);
    const rows = op ? [['成交均价', fp(r.c, r.p)], ['数量', `${fq(r.c, r.q)} ${r.c}`], ['仓位价值', `${n2(r.q * r.p)} USDT`], ['占用保证金', `${n2(r.q * r.p / r.lev)} USDT`], ['手续费', `${n2(r.fee)} USDT`], ['强平价', lq ? fp(r.c, lq) : '不会强平'], ...(P0?.sl ? [['止损', fp(r.c, P0.sl)]] : []), ...(P0?.tp ? [['止盈', fp(r.c, P0.tp)]] : [])]
      : [['开仓均价', fp(r.c, r.ep)], [r.k === 'liq' ? '强平价' : '平仓价', fp(r.c, r.p)], ['数量', `${fq(r.c, r.q)} ${r.c}`], [r.k === 'liq' ? '手续费和清算费' : '手续费', `${n2(r.fee)} USDT`], ['这笔盈亏', `<span class="${ud(r.pnl)}">${sg(r.pnl)} USDT（${pc(r.roe)}）</span>`]];
    const ask = !op && ['market', 'limit'].includes(r.how); Y = null;
    openSheet(`<h2>${r.k === 'liq' ? `${r.c} 的${sideT(ps)}仓被强平了` : `${{ open: '开', add: '加', close: '平' }[r.k]}${sideT(ps)} ${r.c}，${{ tp: '止盈成交了', sl: '止损触发了' }[r.how] || '成交了'}`}</h2><p class="mut sm">${lk(r)}，${ltime(r.t)}</p>${instant ? '<p>你定的价格能马上成交，所以直接成交了，按吃单收手续费。</p>' : ''}<table>${rows.map(([x, y]) => `<tr><td>${x}</td><td>${y}</td></tr>`).join('')}</table>${review(r)}${rs.length > 1 ? `<p class="mut">同时还有 ${rs.length - 1} 笔成交，在“成交和资金费”里看。</p>` : ''}${ask ? `<p class="lab">为什么现在平？（记下来，方便以后复盘）</p><div class="tags">${Object.entries(EXS).map(([z, n]) => `<button data-yex="${z}" aria-pressed="false">${z === 'turn' ? '开仓理由没了' : n}</button>`).join('')}</div>` : ''}<button class="btn" data-close>继续</button>`); E = ask ? r : null;
  }

  /* ---- 弹窗 ---- */
  const typeSheet = () => openSheet(`<h2>订单类型</h2><div class="menu">${['limit', 'market', 'stopl', 'stop', 'trail'].map(z => `<button data-xty="${z}"><b>${TN[z]}</b><small>${TX[z]}</small></button>`).join('')}</div>`);
  function pairSheet(q = '') { openSheet(`<h2>选择合约</h2><div class="inp" style="margin-bottom:4px"><input id="xs" type="search" autocomplete="off" aria-label="搜索合约" placeholder="搜索，比如 ETH"></div><div class="menu" id="xsl"></div>`); const f = () => { const s = $('#xs', sheet).value.trim().toUpperCase(); $('#xsl', sheet).innerHTML = Fut.C.filter(c => (c + Eng.COINS[c].n).toUpperCase().includes(s)).map(c => { const z = Eng.Q[c + '.P']; return `<button data-xpr="${c}" class="sb"><span><b>${nm(c)}</b><small>${Eng.COINS[c].n}，永续</small></span>${z?.last ? `<span style="text-align:end">${fp(c, z.last)}<br><small class="${ud(z.chg)}">${pc(z.chg)}</small></span>` : ''}</button>`; }).join('') || '<p class="emp">没有这个合约。</p>'; }; $('#xs', sheet).oninput = f; f(); }
  function levSheet(c = X.c) {
    const s = Fut.setOf(A(), c); openSheet(`<h2>调整杠杆</h2><p class="mut sm">${nm(c)} 永续</p><p class="big" id="l-n"></p><input type="range" id="l-r" min="1" max="${Fut.MAXLEV}" step="1" value="${s.lev}" aria-label="杠杆倍数"><div id="l-t"></div><p class="note" id="l-w"></p><p class="sm down" id="l-m" role="alert"></p><button class="btn" data-llev="${c}">确认</button><p class="fine">真实平台对新账户也有上限，常见是开户前 30 天最多 20 倍，所以这里也设 20 倍。</p>`);
    const f = () => { const n = +$('#l-r', sheet).value, mv = (1 / n - Fut.mmr(c)) * 100; $('#l-n', sheet).textContent = n + 'x'; $('#l-t', sheet).innerHTML = kvs([['开 1,000 USDT 的仓位，要保证金', `${n2(1000 / n)} USDT`], ['逐仓反向走多少会强平', n === 1 ? '基本要跌到零（做多）' : `约 ${mv.toFixed(1)}%`], ['价格反向走 1%，亏掉保证金的', `${n}%`]]); $('#l-w', sheet).innerHTML = n > 10 ? '<b>很危险。</b>BTC 一天里上下走 3% 到 5% 很常见，这个倍数常常活不过一天。' : n > 5 ? '倍数偏高。一定要先设好止损。' : '杠杆只决定要押多少保证金。<b>每笔亏多少，是由仓位大小和止损决定的。</b>'; }; $('#l-r', sheet).oninput = f; f();
  }
  const isoSheet = () => { const s = Fut.setOf(A(), X.c); openSheet(`<h2>保证金模式</h2><p class="mut sm">${nm(X.c)} 永续</p><div class="netc"><button data-liso="1" class="${s.iso ? 'on' : ''}"><b>逐仓</b><small>每个仓位单独拨一份保证金。强平时，只亏这一份。新手用这个。</small></button><button data-liso="0" class="${s.iso ? '' : 'on'}"><b>全仓</b><small>合约账户里所有的钱一起撑着。不容易强平，但一强平，整个合约账户都可能亏光。</small></button></div><p class="sm down" id="l-m" role="alert"></p>`); };
  function tsSheet(c) {
    const F = A(), p = F.pos[c]; if (!p) return; const v = x => x ? x.toFixed(Eng.din(c + '.P', x)) : ''; openSheet(`<h2>止盈/止损</h2><p class="mut sm">${nm(c)}，${sideT(p.side)}仓，整个仓位</p>${kvs([['开仓价格', fp(c, p.ep)], ['标记价格', fp(c, Fut.mark(F, c))], ['强平价格', Fut.liq(F, c) ? fp(c, Fut.liq(F, c)) : '不会强平']])}<p class="lab2">止盈触发价，留空就是不设</p><div class="inp"><input id="t-tp" inputmode="decimal" autocomplete="off" aria-label="止盈触发价" value="${v(p.tp)}" placeholder="不设"></div><p class="mut sm" id="t-tpv"></p><p class="lab2">止损触发价，留空就是不设</p><div class="inp"><input id="t-sl" inputmode="decimal" autocomplete="off" aria-label="止损触发价" value="${v(p.sl)}" placeholder="不设"></div><p class="mut sm" id="t-slv"></p><p class="sm down" id="l-m" role="alert"></p><button class="btn" data-lts="${c}">确认</button>`);
    const f = () => { for (const z of ['tp', 'sl']) { const x = num($(`#t-${z}`, sheet).value), g = x > 0 ? p.side * p.q * (x - p.ep) - p.q * x * Fut.TK : 0; $(`#t-${z}v`, sheet).innerHTML = x > 0 ? `触发后约 <b class="${ud(g)}">${sg(g)} USDT</b>，按市价平仓` : ''; } }; $('#t-tp', sheet).oninput = $('#t-sl', sheet).oninput = f; f();
  }
  let Z = null;
  function closeSheet(c) {
    const p = A().pos[c]; if (!p) return; Z = { c, m: 1, pc: 100 }; openSheet(`<h2>平仓</h2><p class="mut sm">${nm(c)}，${sideT(p.side)}仓 ${fq(c, p.q)} ${c}</p><div class="seg" style="margin-top:10px"><button data-zm="1" class="on">市价</button><button data-zm="0">限价</button></div><div class="inp" id="z-pb" hidden><input id="z-p" inputmode="decimal" autocomplete="off" aria-label="平仓价格" value="${Fut.mark(A(), c).toFixed(Eng.din(c + '.P', p.ep))}"><b>USDT</b></div><p class="lab2">平掉多少</p><div class="pct">${[25, 50, 75, 100].map(x => `<button data-zpc="${x}" aria-pressed="${x === 100}">${x}%</button>`).join('')}</div><div id="z-s"></div><p class="sm down" id="l-m" role="alert"></p><button class="btn" data-zgo>确认平仓</button>`); zsum(); $('#z-p', sheet).oninput = zsum;
  }
  function zq() { const p = A().pos[Z.c], d = 10 ** Eng.COINS[Z.c + '.P'].qd; return Z.pc === 100 ? p.q : Math.floor(p.q * Z.pc / 100 * d + 1e-6) / d; }
  function zsum() { const p = A().pos[Z.c]; if (!p) return sheet.close(); const x = Z.m ? (p.side > 0 ? Eng.Q[Z.c + '.P'].bid : Eng.Q[Z.c + '.P'].ask) : num($('#z-p', sheet).value), q = zq(), fee = q * x * (Z.m ? Fut.TK : Fut.MK), g = p.side * q * (x - p.ep) - fee; $('#z-s', sheet).innerHTML = x > 0 ? kvs([['平仓数量', `${fq(Z.c, q)} ${Z.c}`], ['手续费，约', `${n2(fee)} USDT`], ['预计盈亏', `<b class="${ud(g)}">${sg(g)} USDT</b>`]]) : ''; }
  function mgSheet(c) {
    const F = A(), p = F.pos[c]; if (!p) return; if (!p.iso) return levSheet(c);
    openSheet(`<h2>调整保证金</h2><p class="mut sm">${nm(c)}，${sideT(p.side)}仓，${lk(p)}</p><div class="seg" style="margin-top:10px"><button data-gm="1" class="on">追加</button><button data-gm="-1">减少</button></div><div class="inp"><input id="g-v" inputmode="decimal" autocomplete="off" aria-label="金额" placeholder="0"><b>USDT</b></div><p class="mut sm">可用 ${n2(Fut.free(F))} USDT。现在的保证金 ${n2(p.m)}。</p><div id="g-s"></div><p class="note">追加保证金，强平价会离得更远。但如果是因为看错了才加，亏的也会更多。先问自己：止损还在不在？</p><p class="sm down" id="l-m" role="alert"></p><button class="btn" data-ggo="${c}">确认</button><button class="btn ghost" data-glev="${c}">改杠杆倍数</button>`); Z = { c, d: 1 };
    const f = () => { const u = (num($('#g-v', sheet).value) || 0) * Z.d, l0 = Fut.liq(F, c), l1 = Fut.liqOf(c, p.side, p.q, p.ep, p.m + u); $('#g-s', sheet).innerHTML = kvs([['强平价', `${l0 ? fp(c, l0) : '不会强平'}${u ? ` 变成 ${l1 ? fp(c, l1) : '不会强平'}` : ''}`]]); }; $('#g-v', sheet).oninput = Z.f = f; f();
  }
  function riskSheet(side) {
    openSheet(`<h2>开合约前，先看清三件事</h2><ul class="sum" style="margin:12px 0"><li><span><b>会放大亏损。</b>5 倍杠杆，价格反向走 1%，保证金就少 5%。</span></li><li><span><b>会强平。</b>碰到强平价，系统马上平掉仓位，这份保证金基本归零。后来价格涨回去也和你没关系。</span></li><li><span><b>拿着会付资金费。</b>每 8 小时结一次，按放大以后的仓位算。</span></li></ul><p>拖一拖，看看不同倍数能扛多少：</p><p class="big" id="k-n"></p><input type="range" id="k-r" min="2" max="20" value="5" aria-label="杠杆倍数"><p class="cen" id="k-t"></p><p class="fine">这里用的是虚拟的钱，可以放心试。真实平台上，新手的合约账户大多是这样亏光的。</p><label class="chk"><input type="checkbox" id="k-ok">我明白，合约可能亏掉全部保证金</label><button class="btn" data-kgo="${side}" disabled>开始用合约</button>`);
    const f = () => { const n = +$('#k-r', sheet).value; $('#k-n', sheet).textContent = n + 'x'; $('#k-t', sheet).textContent = `反向走约 ${((1 / n - Fut.mmr('BTC')) * 100).toFixed(1)}% 就强平`; }; $('#k-r', sheet).oninput = f; f(); $('#k-ok', sheet).onchange = e => { $('[data-kgo]', sheet).disabled = !e.target.checked; };
  }
  const ruleSheet = () => openSheet(`<h2>合约规则</h2>${kvs([['合约', `U 本位永续，${Fut.C.length} 个`], ['手续费', '挂单成交 0.02%，吃单 0.05%，按仓位价值'], ['最高杠杆', `${Fut.MAXLEV}x`], ['每个合约最多开', `${n0(Fut.CAP)} USDT`], ['资金费结算（你当地时间）', [0, 1, 2].map(i => { const t = new Date(Fut.nextFund() + i * 288e5); return `${p2(t.getHours())}:${p2(t.getMinutes())}`; }).sort().join('、')], [`${X.c} 维持保证金率`, `${(Fut.mmr(X.c) * 100).toFixed(1)}%`]])}<p style="margin-top:12px"><b>标记价格</b>用来算盈亏和强平，不容易被一笔乱价带偏。</p><p style="margin-top:8px"><b>强平价</b>是保证金加上没平仓的盈亏，刚好等于维持保证金时的价格。</p><p style="margin-top:8px"><b>单向持仓：</b>同一个合约只有一个方向。有多仓时点做空，会先平多。</p><p class="note">和真实平台不同的地方：资金费率固定按常见的 0.01% 算；标记价格取买一、卖一和最新价的中间值；维持保证金率只用最低一档；离开以后按 K 线补算，同一根里止盈止损都碰到时，按先止损算。</p><button class="btn" data-close>知道了</button>`);
  function calcSheet() {
    const p = Q()?.last || 100, s = Fut.setOf(A(), X.c), d = din(p); openSheet(`<h2>合约计算器</h2><p class="mut sm">${nm(X.c)} 永续</p><div class="seg" style="margin-top:10px"><button data-cd="1" class="on">做多</button><button data-cd="-1">做空</button></div><div class="calc"><label>开仓价<input id="q-e" inputmode="decimal" value="${p.toFixed(d)}"></label><label>平仓价<input id="q-x" inputmode="decimal" value="${(p * 1.02).toFixed(d)}"></label><label>杠杆<input id="q-l" inputmode="numeric" value="${s.lev}"></label><label>仓位价值 USDT<input id="q-u" inputmode="decimal" value="100"></label></div><div id="q-r"></div><button class="btn" data-close>关闭</button>`); Z = { d: 1 };
    const f = () => { const e = num($('#q-e', sheet).value), x = num($('#q-x', sheet).value), l = Math.max(1, Math.min(20, num($('#q-l', sheet).value) || 1)), u = num($('#q-u', sheet).value), q = u / e, fee = q * (e + x) * Fut.TK, g = Z.d * q * (x - e) - fee, lq = Fut.liqOf(X.c, Z.d, q, e, u / l); $('#q-r', sheet).innerHTML = e > 0 && x > 0 && u > 0 ? kvs([['保证金', `${n2(u / l)} USDT`], ['手续费（开加平，吃单）', `${n2(fee)} USDT`], ['盈亏，已扣手续费', `<b class="${ud(g)}">${sg(g)} USDT</b>`], ['回报率', `<b class="${ud(g)}">${pc(g / (u / l))}</b>`], ['强平价（逐仓）', lq ? fp(X.c, lq) : '不会强平']]) : ''; }; Z.f = f; sheet.querySelectorAll('.calc input').forEach(i => { i.oninput = f; }); f();
  }

  /* ---- 按钮。处理了就返回 true ---- */
  const say = r => { $('#l-m', sheet).textContent = r.err; }, redo = () => { a.save(); if (a.V() === 'fut') { form(); live(); } else a.render(); };
  function click(d, b) {
    const h = z => z in d, F = A();
    if (d.xgo) submit(+d.xgo); else if (h('xtypes')) typeSheet(); else if (d.xty) { X.type = d.xty; for (const z in T) delete T[z]; sheet.close(); form(); book(); }
    else if (h('xpairs')) pairSheet(); else if (d.xpr) { pick(d.xpr); sheet.close(); if (a.V() !== 'fut') a.go('fut'); else page(); a.beat(); } else if (h('xchart')) a.chart(X.c); else if (d.xto) { pick(d.xto); a.chart(d.xto); }
    else if (h('xunit')) { const p = Q().last, v = num(X.amt); if (v > 0) X.amt = X.unit === 'u' ? raw(X.c, v / p) : (v * p).toFixed(2); X.unit = X.unit === 'u' ? 'c' : 'u'; form(); }
    else if (d.xadj) { on(d.xadj); const x = Math.max(0, (num(X[d.xadj]) || Q().last) * d.m); X[d.xadj] = x.toFixed(din(x)); $('#x-' + d.xadj).value = X[d.xadj]; pre(1); }
    else if (d.xpx) { if (X.type === 'limit' || X.type === 'stopl') { on('p'); X.p = d.xpx; $('#x-p').value = d.xpx; pre(1); } else toast('选“限价单”后，点这里的价格可以直接填进去。'); }
    else if (d.xtab) { X.tab = d.xtab; $$('[data-xtab]').forEach(z => z.classList.toggle('on', z === b)); panel(); }
    else if (d.xcancel) { const o = Fut.cancel(F, +d.xcancel); if (o) { note('fcancel', o); redo(); toast('已撤单。'); } } else if (h('xcall')) { const n = F.orders.length; while (F.orders.length) note('fcancel', Fut.cancel(F, F.orders[0].id)); redo(); toast(`撤掉了 ${n} 张委托。`); }
    else if (h('xall')) openSheet(`<h2>全部市价平仓</h2><p>${Object.keys(F.pos).map(c => `${nm(c)} ${sideT(F.pos[c].side)}仓 ${sg(Fut.upnl(F, c))}`).join('；')}。确认后，按现在的市价全部平掉。</p><button class="btn" data-xallgo>全部平仓</button><button class="btn ghost" data-close>先不平</button>`);
    else if (h('xallgo')) (async () => { b.disabled = true; const all = []; try { await Live.init(); await Promise.all(Object.keys(F.pos).map(c => Live.book(c + '.P'))); } catch (e) { sheet.close(); return toast(`没有平。${a.errT(e)}`); } for (const c of Object.keys(F.pos)) { const p = F.pos[c], r = Fut.place(F, { c, side: -p.side, type: 'market', q: p.q, ro: 1 }); if (r.fills) all.push(...r.fills); } all.forEach(noteF); a.stamp(1); redo(); fillSheet(all); })();
    else if (h('xiso')) isoSheet(); else if (h('xlev')) levSheet(); else if (h('xcalc')) calcSheet(); else if (h('xrule')) ruleSheet(); else if (d.xadjp) mgSheet(d.xadjp); else if (d.xtsp) tsSheet(d.xtsp); else if (d.xclose) closeSheet(d.xclose);
    else if (d.liso) { const s = Fut.setOf(F, X.c); if (+d.liso === s.iso) return sheet.close(), true; const r = Fut.setIso(F, X.c, +d.liso); if (r.err) say(r); else { a.note('fset', { c: X.c, iso: +d.liso }); sheet.close(); redo(); } }
    else if (d.llev) { const r = Fut.setLev(F, d.llev, +$('#l-r', sheet).value); if (r.err) say(r); else { a.note('fset', { c: d.llev, lev: r.lev }); sheet.close(); redo(); toast(`${d.llev} 的杠杆改成 ${r.lev}x。`); } }
    else if (d.lts) { const c = d.lts, r = Fut.setTs(F, c, num($('#t-tp', sheet).value), num($('#t-sl', sheet).value)); if (r.err) say(r); else { a.note('fts', { c, tp: F.pos[c].tp || 0, sl: F.pos[c].sl || 0 }); sheet.close(); redo(); toast(F.pos[c].sl ? '止盈止损设好了。' : '存好了。注意：这个仓位没有止损。'); } }
    else if (d.zm) { Z.m = +d.zm; $$('[data-zm]', sheet).forEach(z => z.classList.toggle('on', z === b)); $('#z-pb', sheet).hidden = !!Z.m; zsum(); } else if (d.zpc) { Z.pc = +d.zpc; $$('[data-zpc]', sheet).forEach(z => z.setAttribute('aria-pressed', z === b)); zsum(); }
    else if (h('zgo')) { const p = F.pos[Z.c]; if (!p) return sheet.close(), true; const o = { c: Z.c, side: -p.side, type: Z.m ? 'market' : 'limit', q: zq(), ro: 1 }; if (!Z.m) o.p = num($('#z-p', sheet).value); b.disabled = true; b.textContent = '正在取最新报价…'; send(o, m => { b.disabled = false; b.textContent = '确认平仓'; say({ err: m }); }); }
    else if (d.gm) { Z.d = +d.gm; $$('[data-gm]', sheet).forEach(z => z.classList.toggle('on', z === b)); Z.f(); } else if (d.cd) { Z.d = +d.cd; $$('[data-cd]', sheet).forEach(z => z.classList.toggle('on', z === b)); Z.f(); }
    else if (d.ggo) { const u = (num($('#g-v', sheet).value) || 0) * Z.d, r = Fut.addM(F, d.ggo, u); if (r.err) say(r); else { a.note('fmargin', { c: d.ggo, u }); sheet.close(); redo(); toast('保证金调好了，强平价也变了。'); } } else if (d.glev) levSheet(d.glev);
    else if (d.kgo) { F.ok = 1; a.note('fok'); a.save(); submit(+d.kgo); if ($('[data-kgo]', sheet)) sheet.close(); }
    else if (d.yex) { if (E) { E.ex = d.yex; a.note('exit', { c: E.c, ex: d.yex, f: 1 }); a.save(); $$('[data-yex]', sheet).forEach(z => z.setAttribute('aria-pressed', z === b)); } }
    else if (!Y) return false;
    else if (d.ywhy) { Y.why.has(d.ywhy) ? Y.why.delete(d.ywhy) : Y.why.add(d.ywhy); b.setAttribute('aria-pressed', Y.why.has(d.ywhy)); sum(); }
    else if (d.yadj) { const i = $('#' + d.yadj, sheet), x = (num(i.value) || read().p) * d.m; i.value = x.toFixed(din(x)); sum(); }
    else if (h('yone')) { const { o, p, sl, eq } = read(); if (!(sl > 0) || (p - sl) * o.side <= 0) return sum('先填一个合理的止损价。'), true; const q = Math.min(eq * 0.01 / (Math.abs(p - sl) + 2 * p * Fut.TK), Fut.maxQ(F, o.c, o.side, p) * 0.995, Fut.CAP / p); $('#y-amt', sheet).value = (Math.floor(q * p * 100) / 100).toFixed(2); sum(); }
    else if (h('ygo')) { const { o, q, sl, tp } = read(), keep = Y; b.disabled = true; b.textContent = '正在取最新报价…'; const w = $('#y-txt', sheet).value.trim().slice(0, 80); send({ ...o, q, plan: { why: [...Y.why], txt: w, sl: sl > 0 ? sl : 0, tp: tp > 0 ? tp : 0 } }, m => { Y = keep; b.textContent = `确认${o.side > 0 ? '做多' : '做空'}`; sum(m); }); }
    else return false; return true;
  }
  sheet.addEventListener('input', e => { if (Y && e.target.id?.startsWith('y-')) sum(); }); sheet.addEventListener('close', () => { if (Y) a.note('fskip', { c: Y.o.c, side: Y.o.side, why: [...Y.why] }); Y = null; E = null; });
  view.addEventListener('input', e => { const t = e.target, f = t.dataset.x; if (t.id === 'x-pc') { const m = Math.max(maxOf(1), maxOf(-1)), v = +t.value, p = Math.max(pxOf(1), pxOf(-1)) || Q().last; X.amt = !v || !m ? '' : X.unit === 'u' ? (Math.floor(m * p * v) / 100).toFixed(2) : raw(X.c, m * v / 100); $('#x-amt').value = X.amt; return pre(); } if (!f) return; X[f] = t.value; on(f); pre(1); });
  view.addEventListener('change', e => { const t = e.target; if ('xts' in t.dataset) { X.ts = t.checked ? 1 : 0; form(); } else if ('xro' in t.dataset) { X.ro = t.checked ? 1 : 0; form(); } });
  view.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.x) e.target.blur(); });
  function pick(c) { if (X.c !== c) { X.c = c; X.amt = X.p = X.sp = X.tp = X.sl = X.act = ''; for (const z in T) delete T[z]; } }
  // 给图表：开仓价、强平价、止盈止损、挂单
  function lines(c) { const F = A(), p = F.pos[c], o = []; if (p) { o.push({ p: p.ep, label: `${sideT(p.side)}仓开仓价` }); if (p.sl) o.push({ p: p.sl, label: '止损' }); if (p.tp) o.push({ p: p.tp, label: '止盈' }); const l = Fut.liq(F, c); if (l) o.push({ p: l, label: '强平价' }); } for (const x of F.orders) if (x.c === c && (x.p || x.sp)) o.push({ p: x.sp || x.p, label: x.side > 0 ? '挂单买' : '挂单卖' }); return o; }
  const marks = c => A().log.filter(r => r.c === c && r.k !== 'fund').map(r => ({ t: r.t, side: r.side > 0 ? 'buy' : 'sell' }));
  // 给老师看的文字
  function ctx() { const F = A(); if (!F.net && !F.log.length) return '合约账户：还没用过。'; return `合约账户：保证金余额 ${n2(Fut.equity(F))}，可用 ${n2(Fut.free(F))}。仓位：${Object.keys(F.pos).map(c => { const p = F.pos[c]; return `${c} ${sideT(p.side)} ${lk(p)} 数量 ${fq(c, p.q)} 开仓 ${fp(c, p.ep)} 标记 ${fp(c, Fut.mark(F, c))} 盈亏 ${sg(Fut.upnl(F, c))} 强平 ${Fut.liq(F, c) ? fp(c, Fut.liq(F, c)) : '无'} 止损 ${p.sl ? fp(c, p.sl) : '没设'}`; }).join('；') || '无'}。最近平掉：${F.hist.slice(0, 8).map(h => `${h.c} ${sideT(h.side)} ${h.lev}x ${sg(h.pnl)}（${HOW[h.how]}）`).join('；') || '无'}。`; }
  return { X, page, live, form, click, pick, lines, marks, fillSheet, noteF, ctx, card, nm, HOW, sideT, lk };
};
