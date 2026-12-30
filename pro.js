// 行情列表、图表指标、盈亏日历、毕业进度。计算用 engine.js 和 fut.js
const PRO = a => {
  const { $, view, sheet, openSheet, ltime, whyT, p2 } = a, S = () => a.S();

  /* ---- 行情列表 ---- */
  const HOT = ['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'ADA', 'LTC', 'LINK', 'SUI', 'AVAX', 'PEPE', 'BCH'];
  const M = { z: 'spot', q: '' }, vol = v => v >= 1e8 ? (v / 1e8).toFixed(2) + ' 亿' : v >= 1e4 ? n0(v / 1e4) + ' 万' : n0(v), isP = c => c.endsWith('.P'), bare = c => c.replace('.P', '');
  const cny = x => { const y = x * Pay.MID; return y >= 100 ? n0(y) : y >= 0.001 ? y.toPrecision(4) : y.toFixed(9).replace(/0+$/, ''); };
  const row = c => { const q = Eng.Q[c], b = bare(c); return `<button class="cr" data-c="${c}"><span class="nm"><span class="dot">${b.slice(0, 5)}</span><span><b>${b}</b><small>${isP(c) ? 'USDT 永续' : '/USDT'}</small><em>${Eng.COINS[c].n}${q.vol ? '，' + vol(q.vol) : ''}</em></span></span><span class="p">${Eng.fmtP(c, q.last)}<small>¥${cny(q.last)}</small></span><span class="pill ${ud(q.chg)}">${pc(q.chg)}</span></button>`; };
  function rows(sort, max) {
    const z = max ? 'spot' : M.z, all = z === 'fav' ? S().fav : z === 'fut' ? Eng.PC.map(c => c + '.P') : Eng.SC, s = max ? '' : M.q.trim().toUpperCase();
    if (z === 'fav' && !all.length) return `<p class="mut" style="padding:18px 0 10px">还没有自选。选几个常看的，以后一打开就能看到。</p><div class="favs">${['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'BTC.P'].map(c => `<button data-favp="${c}" aria-pressed="true"><b>${bare(c)}</b><small>${isP(c) ? '永续合约' : Eng.COINS[c].n}</small></button>`).join('')}</div><button class="btn" data-favadd style="width:100%;margin-top:14px">加到自选</button>`;
    if (!all.some(c => Eng.Q[c]?.last)) return a.waitL();
    let l = all.filter(c => Eng.Q[c]?.last && (!s || (bare(c) + Eng.COINS[c].n).toUpperCase().includes(s))); const Q = Eng.Q, by = { up: (x, y) => Q[y].chg - Q[x].chg, dn: (x, y) => Q[x].chg - Q[y].chg, vol: (x, y) => (Q[y].vol || 0) - (Q[x].vol || 0), hot: z === 'fav' ? null : (x, y) => { const i = HOT.indexOf(bare(x)), j = HOT.indexOf(bare(y)); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || (Q[y].vol || 0) - (Q[x].vol || 0); } }[sort];
    if (by) l = [...l].sort(by); if (max) l = l.slice(0, max);
    return l.length ? `<div class="ch"><span>名称 / 24h 成交额</span><span>最新价</span><span>24h 涨跌</span></div>${l.map(row).join('')}` : '<p class="emp">没有找到。换个名字试试，比如 BTC、狗狗币。</p>';
  }
  function market(tabs) {
    view.innerHTML = `<div class="wrap"><header class="htop"><div class="srch in">${a.ic('search')}<input id="mq" type="search" autocomplete="off" placeholder="搜索币种" aria-label="搜索币种" value="${a.esc(M.q)}"></div><span class="sim">模拟</span></header><div class="lt">${[['fav', '自选'], ['spot', '现货'], ['fut', '合约']].map(([k, n]) => `<button data-mz="${k}" class="${k === M.z ? 'on' : ''}">${n}</button>`).join('')}</div>${tabs}<div id="rows">${a.rows()}</div><p class="fine" id="mt">${a.stampT()}点一个币，看它的 K 线。</p></div>`;
    $('#mq').oninput = e => { M.q = e.target.value; if (M.q && M.z === 'fav') { M.z = 'spot'; view.querySelectorAll('[data-mz]').forEach(x => x.classList.toggle('on', x.dataset.mz === 'spot')); } $('#rows').innerHTML = a.rows(); };
  }

  /* ---- 副图：MACD、KDJ、RSI ---- */
  function sub(kind, all, n, w, i) {
    const W = w - 58, bw = W / n, H = 78, X = j => ((j + 0.5) * bw).toFixed(1), cut = v => v.slice(-n), v = all.map(x => x.c); let L, lo, hi, bars = '', gl = [], txt;
    const f = x => x == null ? '不够长' : kind === 'macd' ? (+x.toPrecision(3)).toString() : x.toFixed(1), key = (c, t) => `<span class="lg"><i style="background:${c}"></i>${t}</span>`, C = ['var(--l1)', 'var(--l2)', 'var(--l3)'];
    if (kind === 'macd') { const m = Eng.macd(v), b = cut(m.bar); L = [cut(m.dif), cut(m.dea)]; const mx = Math.max(1e-12, ...[...L.flat(), ...b].map(x => Math.abs(x || 0))); lo = -mx; hi = mx; gl = [0]; bars = 1; txt = `MACD(12,26,9) ${key(C[0], `DIF ${f(L[0][i])}`)}${key(C[1], `DEA ${f(L[1][i])}`)}柱 ${f(b[i])}`; const Y = z => 5 + (hi - z) / (hi - lo) * (H - 10); bars = b.map((z, j) => z == null ? '' : `<rect x="${(+X(j) - Math.max(1, bw * 0.3)).toFixed(1)}" width="${Math.max(2, bw * 0.6).toFixed(1)}" y="${Math.min(Y(z), Y(0)).toFixed(1)}" height="${Math.max(1, Math.abs(Y(z) - Y(0))).toFixed(1)}" fill="var(--${z >= 0 ? 'up' : 'down'})" opacity=".55"/>`).join(''); }
    else if (kind === 'kdj') { const m = Eng.kdj(all); L = [cut(m.k), cut(m.d), cut(m.j)]; lo = -10; hi = 110; gl = [20, 80]; txt = `KDJ(9,3,3) ${['K', 'D', 'J'].map((z, j) => key(C[j], `${z} ${f(L[j][i])}`)).join('')}`; }
    else { const r = cut(Eng.rsi(v)); L = [r]; lo = 0; hi = 100; gl = [30, 70]; txt = `RSI(14) ${key(C[0], f(r[i]))}${r[i] > 70 ? '，偏热' : r[i] < 30 ? '，偏冷' : ''}`; }
    const Y = z => 5 + (hi - z) / (hi - lo) * (H - 10), ln = (a0, c) => { let q = '', on = 0; a0.forEach((z, j) => { if (z == null) { on = 0; return; } q += `${on ? 'L' : 'M'}${X(j)} ${Y(z).toFixed(1)}`; on = 1; }); return `<path d="${q}" fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>`; };
    return `<p class="read" style="min-height:0;margin-top:6px">${txt}</p><svg width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" role="img" aria-label="${kind.toUpperCase()} 图" style="display:block">${gl.map(z => `<line x1="0" x2="${W}" y1="${Y(z)}" y2="${Y(z)}" stroke="var(--line)" stroke-dasharray="4 4"/><text x="${W + 6}" y="${Y(z) + 4}" font-size="12">${z}</text>`).join('')}${bars}${L.map((z, j) => ln(z, C[j])).join('')}</svg>`;
  }

  /* ---- 每天的盈亏 ---- */
  const dk = (t = Eng.now()) => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
  const pnl = () => { const s = S(); return Eng.equity(s.live) - s.live.net + Fut.equity(s.fu) - s.fu.net; }, known = () => Object.keys(S().live.hold).every(c => Eng.Q[c]?.last) && Object.keys(S().fu.pos).every(Fut.hasQ);
  // 每次刷新后记一下。没打开页面的那几天，盈亏算到下一次打开的那天
  function stamp(force) {
    const s = S(); if (!known()) return; const k = dk(), v = pnl(), d = s.day;
    if (!d) s.day = { k, o: dk(s.live.t0) === k ? 0 : v, l: v }; else if (d.k !== k) { s.cal[d.k] = Math.round(((s.cal[d.k] || 0) + d.l - d.o) * 100) / 100; const ks = Object.keys(s.cal).sort(); while (ks.length > 400) delete s.cal[ks.shift()]; s.day = { k, o: d.l, l: v }; } else d.l = v;
    const e = [Eng.now(), Math.round((Eng.equity(s.live) + Fut.equity(s.fu)) * 100) / 100, Eng.Q.BTC?.last || 0, Math.round((s.live.net + s.fu.net) * 1e6) / 1e6], l = s.all[s.all.length - 1];
    if ((e[1] || s.all.length) && (force || !l || e[0] - l[0] > 36e5 || Math.abs(e[3] - l[3]) > 0.005)) { s.all.push(e); if (s.all.length > 760) s.all = s.all.filter((x, i, y) => i % 2 || i > 400 || !i || y[i - 1][3] !== x[3] || y[i + 1][3] !== x[3]); while (s.all.length > 760) s.all.shift(); }
  }
  const today = () => { const s = S(), d = s.day; return d && d.k === dk() ? (s.cal[d.k] || 0) + d.l - d.o : 0; };
  let cm = 0;
  function cal() {
    const s = S(), now = new Date(Eng.now()), f = new Date(now.getFullYear(), now.getMonth() + cm, 1), y = f.getFullYear(), m = f.getMonth(), n = new Date(y, m + 1, 0).getDate(), pad = (f.getDay() + 6) % 7, get = k => s.day?.k === k ? (s.cal[k] || 0) + s.day.l - s.day.o : s.cal[k]; let sum = 0, h = '';
    for (let i = 1; i <= n; i++) { const k = `${y}-${p2(m + 1)}-${p2(i)}`, v = get(k); if (v != null) sum += v; h += `<span class="${v == null || Math.abs(v) < 0.005 ? '' : ud(v)}${k === dk() ? ' td' : ''}"><b>${i}</b><small>${v == null ? '' : Math.abs(v) < 0.005 ? '0' : sg(v, x => x >= 1000 ? n0(x) : x.toFixed(x >= 100 ? 0 : x >= 10 ? 1 : 2))}</small></span>`; }
    return `<div class="calh"><button data-cm="-1" aria-label="上个月">${a.ic('back')}</button><b>${y} 年 ${m + 1} 月</b><button data-cm="1" aria-label="下个月" ${cm >= 0 ? 'disabled' : ''} class="fl">${a.ic('back')}</button><span class="mut sm" style="margin-inline-start:auto">合计 <b class="${ud(sum)}">${sg(sum)}</b></span></div><div class="cal">${['一', '二', '三', '四', '五', '六', '日'].map(x => `<em>${x}</em>`).join('')}${'<i></i>'.repeat(pad)}${h}</div><p class="fine" style="margin-top:8px">现货加合约，单位 USDT，充值和转出不算。没打开这个页面的日子，盈亏会算到下一次打开的那天。</p>`;
  }

  /* ---- 毕业进度 ---- */
  function grade(k, r) { const s = S(), ok = r.why?.length && (r.psl > 0 || r.psp > 0) && r.risk > 0 && r.risk <= 0.0105 ? 1 : 0; s.gr.unshift({ t: r.t, k, c: r.c, sd: r.side === 'sell' || r.side < 0 ? -1 : 1, r: r.risk || 0, ok, why: r.why }); if (s.gr.length > 300) s.gr.length = 300; }
  function prog() {
    const s = S(), n = s.gr.length, last = s.gr.slice(0, 100), ok = last.filter(x => x.ok).length, ix = Eng.index({ live: 1, eq: s.all }, known() ? [Eng.now(), Eng.equity(s.live) + Fut.equity(s.fu), Eng.Q.BTC?.last || 0, s.live.net + s.fu.net] : null); let pk = 0, dd = 0; for (const p of ix) { pk = Math.max(pk, p[1]); dd = Math.max(dd, 1 - p[1] / pk); }
    const me = ix.length > 1 ? ix[ix.length - 1][1] / ix[0][1] - 1 : 0, f = ix.find(p => p[2] > 0), l = ix[ix.length - 1], btc = f && l?.[2] > 0 ? l[2] / f[2] - 1 : 0, g = pnl();
    return { n, ok, dd, me, btc, g, tests: [n >= 100, n >= 100 && ok >= 95, last.length > 0 && last.every(x => x.r > 0 && x.r <= 0.0105), n > 0 && dd <= 0.1, n > 0 && g >= 0] };
  }
  const LV = [[0, '起步'], [10, '熟悉流程'], [30, '看得出习惯'], [60, '开始稳定'], [100, '可以毕业考核']];
  function grad() {
    const s = S(), g = prog(), next = LV.find(x => x[0] > g.n) || LV[4], bar = (v, m) => `<div class="prog" style="margin:6px 0 0"><i style="width:${Math.min(100, v / m * 100)}%"></i></div>`, it = (ok, t, v, x = '') => `<li class="${ok ? 'ok' : ''}"><i></i><div><b>${t}</b><small>${v}</small>${x}</div></li>`;
    view.innerHTML = `<div class="wrap sub">${a.subTop('毕业进度', a.askB)}<p class="mut sm" style="margin-top:12px">写了计划的交易</p><p class="tot">${g.n} <small style="font-size:16px">/ 100 笔</small></p>${bar(g.n, 100)}<p class="mut sm" style="margin-top:6px">${g.n >= 100 ? '笔数够了。' : `再做 ${next[0] - g.n} 笔，到“${next[1]}”。`}现货和合约都算，历史练习不算。</p>
    <ol class="gt">${it(g.tests[0], '做满 100 笔有计划的交易', `现在 ${g.n} 笔`)}${it(g.tests[1], '最近 100 笔里，至少 95 笔守规则', `现在 ${g.ok} 笔。守规则：写了理由，设了止损，最多亏 1%`)}${it(g.tests[2], '每一笔最多亏 1%', g.n ? `${s.gr.slice(0, 100).filter(x => x.r > 0.0105).length} 笔超过，${s.gr.slice(0, 100).filter(x => !(x.r > 0)).length} 笔没有止损` : '还没有记录')}${it(g.tests[3], '从最高点最多跌 10%', `现在最多跌过 ${(g.dd * 100).toFixed(1)}%`)}${it(g.tests[4], '扣掉手续费以后不亏', `现在 ${sg(g.g)} USDT。同一段时间你 ${pc(g.me)}，买了 BTC 不动 ${pc(g.btc)}`)}</ol>
    ${g.tests.every(Boolean) ? '<p class="note"><b>五条都达到了。</b>回到和 Claude 的讨论串说一句“我要毕业考核”。</p>' : ''}<div class="set two0"><a class="btn" href="#trade">去现货做一笔</a><a class="btn ghost" href="#fut">去合约做一笔</a></div>
    <h2 style="font-size:18px;margin:26px 0 4px">有计划的交易</h2>${s.gr.slice(0, 50).map((x, i) => `<div class="it"><b>第 ${g.n - i} 笔，${x.k === 'f' ? (x.sd > 0 ? '做多' : '做空') : '买入'} ${x.c}</b><b class="e ${x.ok ? 'up' : 'down'}">${x.ok ? '守规则' : '没守规则'}</b><span class="mut sm">${ltime(x.t)}，${x.k === 'f' ? '合约' : '现货'}<br>${x.r > 0 ? `最多亏 ${(x.r * 100).toFixed(1)}%` : '没有止损'}，理由：${whyT(x)}</span><span></span></div>`).join('') || '<p class="emp">还没有。每次开仓前写好理由和止损，就会记到这里。</p>'}
    <p class="fine">在“设置”里选“直接下单”时，那些交易不算进来，因为没有计划可以评价。</p></div>`;
  }
  function click(d, b) {
    if (d.mz) { M.z = d.mz; a.render(); } else if (d.favp) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); else if ('favadd' in d) { S().fav = [...view.querySelectorAll('[data-favp][aria-pressed=true]')].map(x => x.dataset.favp); a.save(); a.render(); }
    else if (d.star) { const f = S().fav, i = f.indexOf(d.star); i < 0 ? f.push(d.star) : f.splice(i, 1); b.classList.toggle('on', i < 0); b.setAttribute('aria-pressed', i < 0); a.save(); a.toast(i < 0 ? '加到自选了。' : '从自选里去掉了。'); }
    else if (d.cm) { cm = Math.min(0, cm + +d.cm); const e = $('#cal'); if (e) e.innerHTML = cal(); } else return false; return true;
  }
  return { M, HOT, rows, market, sub, stamp, today, pnl, known, cal, grade, prog, grad, click, vol, dk };
};
