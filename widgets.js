// 图表、插图和课程里的动手小工具。每个小工具是 (容器, 完成(说明文字)) => 渲染自己
const n0 = x => Math.round(x).toLocaleString('en-US');
const n2 = x => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const sg = (x, f = n2) => (x > 0 ? '+' : x < 0 ? '−' : '') + f(Math.abs(x));
const pc = (x, d = 2) => sg(x * 100, v => v.toFixed(d)) + '%';
const ud = x => x > 0 ? 'up' : x < 0 ? 'down' : '';
const day = t => { const d = Eng.time(t); return `${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月${d.getUTCDate()}日`; };
const dayHour = t => { const d = Eng.time(t); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')} ${String(d.getUTCHours()).padStart(2, '0')}:00`; };
const ticks = (lo, hi, n) => { const raw = (hi - lo) / n, m = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 5, 10].find(k => k * m >= raw) * m, out = []; for (let v = Math.ceil(lo / s) * s; v <= hi; v += s) out.push(v); return out; };

// K 线图。o: {c 币, w, h, sel, lines:[{p,label,cls}], marks:[{t,side}], ma:[{v,col}], local 用本地时间, axis:false}
function kline(cs, o) {
  const { w, h } = o, ax = o.axis === false ? 0 : 58, vh = o.vol ? h * 0.16 : 0, top = 10, bot = o.axis === false ? 6 : 20, H = h - vh - bot - top, W = w - ax;
  let hi = Math.max(...cs.map(c => c.h)), lo = Math.min(...cs.map(c => c.l)); if (o.fit) for (const m of o.ma || []) for (const v of m.v) if (v != null) { hi = Math.max(hi, v); lo = Math.min(lo, v); }
  const span = hi - lo || hi * 0.01, near = (o.lines || []).filter(l => l.p < hi + span * 0.6 && l.p > lo - span * 0.6);
  for (const l of near) { hi = Math.max(hi, l.p); lo = Math.min(lo, l.p); }
  const pad = (hi - lo) * 0.06; hi += pad; lo = Math.max(0, lo - pad);
  const y = p => top + (hi - p) / (hi - lo) * H, bw = W / cs.length, x = i => (i + 0.5) * bw, b = Math.max(1.5, Math.min(14, bw - 2));
  let s = '';
  const last = cs[cs.length - 1], taken = [];
  if (ax) {
    if (!o.noLast) taken.push(y(last.c));
    for (const l of near) taken.push(y(l.p));
    for (const v of ticks(lo, hi, 4)) { s += `<line x1="0" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/>`; if (taken.every(t => Math.abs(t - y(v)) > 15)) s += `<text x="${W + 6}" y="${y(v) + 4}" font-size="12">${Eng.fmtA(o.c, v)}</text>`; }
    const k = Math.max(1, Math.ceil(cs.length / Math.max(2, Math.floor(W / 95))));
    for (let i = Math.floor(k / 2); i < cs.length; i += k) { const d = new Date(cs[i].ms), X = Math.min(Math.max(x(i), 20), W - 20); s += `<text x="${X}" y="${h - 4}" font-size="12" text-anchor="middle">${cs[cs.length - 1].me - cs[0].ms < 72 * 36e5 ? (o.local ? d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0') : d.getUTCHours() + ' 点') : o.local ? `${d.getMonth() + 1}/${d.getDate()}` : `${d.getUTCMonth() + 1}/${d.getUTCDate()}`}</text>`; }
  }
  const mv = Math.max(...cs.map(c => c.v), 0.01);
  cs.forEach((c, i) => {
    const col = c.c >= c.o ? 'var(--up)' : 'var(--down)', t = Math.min(y(c.o), y(c.c)), bh = Math.max(1.5, Math.abs(y(c.o) - y(c.c)));
    s += `<line x1="${x(i)}" x2="${x(i)}" y1="${y(c.h)}" y2="${y(c.l)}" stroke="${col}" stroke-width="1.5"/><rect x="${x(i) - b / 2}" y="${t}" width="${b}" height="${bh}" rx="${b > 5 ? 1 : 0}" fill="${col}"/>`;
    if (vh) { const q = c.v / mv * (vh - 6); s += `<rect x="${x(i) - b / 2}" y="${h - bot - q}" width="${b}" height="${q}" fill="${col}" opacity=".4"/>`; }
  });
  for (const m of o.ma || []) { let on = 0, q = ''; m.v.forEach((v, i) => { if (v == null || v > hi || v < lo) { on = 0; return; } q += `${on ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`; on = 1; }); s += `<path d="${q}" fill="none" stroke="${m.col}" stroke-width="2" stroke-linejoin="round"/>`; }
  for (const m of o.marks || []) {
    const i = cs.findIndex(c => o.local ? m.t >= c.ms && m.t < c.me : m.t >= c.s && m.t <= c.e); if (i < 0) continue;
    const buy = m.side === 'buy', Y = buy ? Math.min(h - bot - 14, y(cs[i].l) + 14) : Math.max(12, y(cs[i].h) - 12);
    s += `<circle cx="${x(i)}" cy="${Y}" r="9" fill="var(--ink)"/><text x="${x(i)}" y="${Y + 4}" font-size="11" text-anchor="middle" style="fill:var(--bg)">${buy ? '买' : '卖'}</text>`;
  }
  if (ax) {
    let used = [];
    const tag = (p, label, bg, fg, dash) => {
      let Y = y(p); s += `<line x1="0" x2="${W}" y1="${Y}" y2="${Y}" stroke="${bg}" stroke-width="1.5" stroke-dasharray="${dash}"/>`;
      for (let g = 0; g < 8 && used.some(u => Math.abs(u - Y) < 17); g++) Y += 17;
      if (Y > h - bot - 4) Y = Math.min(...used, h - bot) - 17;
      used.push(Y);
      s += `<rect x="${W + 1}" y="${Y - 9}" width="${ax - 1}" height="18" rx="4" fill="${bg}"/><text x="${W + ax / 2}" y="${Y + 4.5}" font-size="11.5" text-anchor="middle" style="fill:${fg}">${Eng.fmtA(o.c, p)}</text>`;
      if (label) s += `<text x="4" y="${y(p) - 5}" font-size="12" style="fill:var(--ink);paint-order:stroke;stroke:var(--bg);stroke-width:4px">${label}</text>`;
    };
    if (!o.noLast) tag(last.c, '', 'var(--ink)', 'var(--bg)', '2 3');
    for (const l of near) tag(l.p, l.label, 'var(--ring)', '#2a0f00', '6 4');
  }
  if (o.sel != null && cs[o.sel]) s += `<line x1="${x(o.sel)}" x2="${x(o.sel)}" y1="0" y2="${h - bot}" stroke="var(--ink)" stroke-width="1" stroke-dasharray="3 3"/>`;
  return { svg: `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="价格图">${s}</svg>`, idx: px => Math.max(0, Math.min(cs.length - 1, Math.floor(px / bw))), x, y };
}
const path = (v, w, h, p = 4) => { const hi = Math.max(...v), lo = Math.min(...v), r = hi - lo || 1; return v.map((c, i) => `${i ? 'L' : 'M'}${(i / (v.length - 1) * (w - 2 * p) + p).toFixed(1)} ${(p + (hi - c) / r * (h - 2 * p)).toFixed(1)}`).join(''); };
const spark = v => `<svg viewBox="0 0 84 34" aria-hidden="true"><path d="${path(v, 84, 34, 3)}" fill="none" stroke="var(--${v[v.length - 1] >= v[0] ? 'up' : 'down'})" stroke-width="2" stroke-linejoin="round"/></svg>`;

// 插图，统一 360×170，画在水色底上
const PIC = (() => {
  const S = (b, l) => `<svg class="pic" viewBox="0 0 360 170" role="img" aria-label="${l}">${b}</svg>`;
  const I = 'var(--ink)', B = 'var(--bg)', O = 'var(--ring)', P = 'var(--pool)';
  const T = (x, y, t, z = 15, a = 'middle', f = I) => `<text x="${x}" y="${y}" font-size="${z}" text-anchor="${a}" style="fill:${f}">${t}</text>`;
  const L = (x, y, X, Y, c = I, w = 3, d = '') => `<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${d}"/>`;
  const R = (x, y, w, h, f, r = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const man = (x, y, f = I) => C(x, y, 9, f) + `<path d="M${x - 14} ${y + 34}v-8a14 14 0 0128 0v8z" fill="${f}"/>`;
  const coin = (x, y, r, t, f = O) => C(x, y, r, f) + C(x, y, r - 5, 'none') + T(x, y + 5, t, r > 24 ? 15 : 12, 'middle', '#2a0f00');
  const K = (x, o, h, l, c) => { const u = c <= o, f = `var(--${u ? 'up' : 'down'})`; return L(x, h, x, l, f) + R(x - 13, Math.min(o, c), 26, Math.abs(o - c), f, 3); };
  const wave = pts => `<polyline points="${pts}" fill="none" stroke="${I}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`;
  const f = {
    apple: () => [0, 1, 2].map(i => man(50 + i * 36, 78)).join('') + [0, 1].map(i => man(276 + i * 36, 78)).join('') + `<path d="M180 62c-10-9-30-5-30 17 0 21 17 36 30 29 13 7 30-8 30-29 0-22-20-26-30-17z" fill="${O}"/>` + L(180, 62, 186, 46) + T(180, 142, '5 块', 22) + T(86, 142, '想买') + T(294, 142, '想卖'),
    gain: () => R(60, 75, 60, 65, P) + T(90, 160, '买入') + T(90, 66, '100', 17) + R(200, 62, 60, 78, P) + R(200, 45, 60, 17, O) + T(230, 160, '卖出') + T(230, 36, '120', 17) + T(296, 60, '赚 20', 18) + L(125, 75, 195, 75, I, 2, '4 5'),
    three: () => [['存银行', '60,86 85,85 110,84 135,83', 0], ['投资', '0 0', 1], ['赌博', '0 0', 2]].map(([n], i) => { const x = 25 + i * 112; const p = ['0,60 22,58 44,56 66,54 88,52', '0,62 18,40 36,58 54,30 70,46 88,24', '0,30 14,12 28,56 44,26 60,82 88,94'][i].split(' ').map(q => { const [a, b] = q.split(','); return `${+a + x},${+b + 22}`; }).join(' '); return R(x - 8, 20, 104, 108, B, 10) + wave(p) + T(x + 44, 152, n, 16); }).join(''),
    ledger: () => [[60, 40], [180, 28], [300, 40], [100, 112], [260, 112]].map(([x, y], i, a) => a.slice(i + 1).map(([X, Y]) => L(x, y + 12, X, Y + 12, P, 1.5)).join('')).join('') + [[60, 40], [180, 28], [300, 40], [100, 112], [260, 112]].map(([x, y]) => R(x - 24, y - 10, 48, 42, B, 6) + L(x - 14, y + 1, x + 14, y + 1, I, 2.5) + L(x - 14, y + 11, x + 14, y + 11, I, 2.5) + L(x - 14, y + 21, x + 4, y + 21, I, 2.5)).join(''),
    coins: () => coin(62, 78, 38, 'BTC') + coin(150, 84, 32, 'ETH') + coin(228, 88, 28, 'USDT', B).replace('#2a0f00', I) + [[284, 100], [308, 82], [330, 104], [300, 116], [322, 124]].map(([x, y]) => C(x, y, 9, P)).join('') + T(62, 146, '最大') + T(150, 146, '第二') + T(228, 146, '约 1 美元') + T(308, 154, '小币'),
    exchange: () => man(52, 66) + man(308, 66) + R(118, 34, 124, 88, B, 12) + T(180, 66, '交易所', 20) + T(180, 98, '配对 · 保管', 14) + L(82, 72, 112, 72, O, 4) + L(248, 90, 278, 90, O, 4) + T(52, 134, '想买的人') + T(308, 134, '想卖的人'),
    hook: () => `<path d="M190 0v78a26 26 0 11-52 0" fill="none" stroke="${I}" stroke-width="5" stroke-linecap="round"/><path d="M138 78l-9 13M138 78l11 11" stroke="${I}" stroke-width="5" stroke-linecap="round"/>` + coin(164, 104, 22, '100%') + T(250, 96, '“稳赚不亏”', 18) + `<path d="M26 128c18-24 48-24 66 0-18 24-48 24-66 0zM92 128l18-13v26z" fill="${P}"/>` + C(42, 124, 3, B),
    locks: () => ['密码', '两步验证', '助记词'].map((t, i) => { const x = 65 + i * 115; return `<path d="M${x - 18} 72v-16a18 18 0 0136 0v16" fill="none" stroke="${I}" stroke-width="7"/>` + R(x - 30, 70, 60, 50, O, 10) + C(x, 92, 6, '#2a0f00') + L(x, 94, x, 106, '#2a0f00', 4) + T(x, 146, t, 16); }).join(''),
    line: () => L(40, 18, 40, 134) + L(40, 134, 336, 134) + wave('46,104 80,84 108,98 146,54 184,76 222,38 258,58 300,30') + T(188, 158, '时间') + T(20, 72, '价', 15) + T(20, 92, '格', 15),
    candle: () => K(110, 114, 28, 140, 58) + T(150, 33, '最高', 14, 'start') + L(114, 28, 146, 28, I, 1.5) + T(150, 63, '结束价', 14, 'start') + L(126, 58, 146, 58, I, 1.5) + T(150, 119, '开始价', 14, 'start') + L(126, 114, 146, 114, I, 1.5) + T(150, 145, '最低', 14, 'start') + L(114, 140, 146, 140, I, 1.5) + T(66, 92, '涨', 18) + K(270, 58, 34, 134, 110) + T(314, 92, '跌', 18),
    book: () => [[48, 60, 'down', '101.3'], [70, 92, 'down', '101.2'], [36, 40, 'down', '101.1']].map(([w, , k, p], i) => R(200 - w * 2 + 90, 16 + i * 20, w * 2, 16, `var(--${k})`, 3) + T(60, 29 + i * 20, '卖 ' + p, 14)).join('') + T(60, 94, '现价 101.0', 16) + [[60, '100.9'], [44, '100.8'], [80, '100.7']].map(([w, p], i) => R(290 - w * 2, 106 + i * 20, w * 2, 16, 'var(--up)', 3) + T(60, 119 + i * 20, '买 ' + p, 14)).join(''),
    limit: () => wave('24,50 60,62 96,46 134,78 170,70 206,112') + L(24, 112, 336, 112, O, 3, '7 6') + C(206, 112, 9, O) + T(280, 102, '你定的价', 16) + T(226, 138, '到了才成交', 16) + T(60, 34, '现在的价', 14),
    stop: () => wave('24,40 62,56 98,44 136,80 160,104') + `<polyline points="160,104 196,124 232,132 268,150 330,158" fill="none" stroke="var(--mut)" stroke-width="3" stroke-dasharray="3 7" stroke-linecap="round"/>` + L(24, 104, 336, 104, O, 3, '7 6') + C(160, 104, 9, O) + T(262, 94, '止损：在这里卖掉', 16) + T(250, 60, '后面的下跌', 14) + T(250, 78, '和你无关了', 14),
    oco: () => L(24, 32, 336, 32, 'var(--up)', 3, '7 6') + L(24, 130, 336, 130, 'var(--down)', 3, '7 6') + wave('24,88 58,72 92,98 128,64 164,82 200,46 224,32') + C(224, 32, 9, 'var(--up)') + T(300, 24, '止盈', 16) + T(300, 150, '止损', 16) + T(62, 116, '买入', 14),
    trend: () => [['上涨', '0,86 20,58 32,70 54,38 66,52 92,18'], ['下跌', '0,18 22,50 34,36 56,68 68,54 92,88'], ['横盘', '0,40 16,66 32,38 48,68 64,38 80,66 92,46']].map(([n, p], i) => { const x = 24 + i * 112; return R(x - 8, 18, 108, 112, B, 10) + wave(p.split(' ').map(q => { const [a, b] = q.split(','); return `${+a + x},${+b + 20}`; }).join(' ')) + T(x + 46, 154, n, 16); }).join(''),
    level: () => L(20, 34, 340, 34, 'var(--down)', 3, '7 6') + L(20, 128, 340, 128, 'var(--up)', 3, '7 6') + wave('24,84 58,124 96,40 136,122 176,38 216,124 254,70 286,42 316,76') + T(332, 24, '压力', 16, 'end') + T(332, 150, '支撑', 16, 'end'),
    plan: () => R(86, 14, 188, 144, B, 12) + ['什么情况买', '错了在哪卖', '对了在哪卖', '这次投多少'].map((t, i) => C(112, 38 + i * 32, 9, O) + T(134, 44 + i * 32, t, 17, 'start')).join(''),
    one: () => Array.from({ length: 100 }, (_, i) => R(34 + (i % 20) * 9.5, 40 + (i / 20 | 0) * 18, 7, 14, i ? P : O, 2)).join('') + T(290, 72, '总资金 100 份', 14) + T(290, 98, '一笔最多亏 1 份', 14) + T(128, 154, '亏一次，还剩 99 份', 16),
    lever: () => L(60, 126, 300, 66, I, 6) + `<path d="M180 98l-22 40h44z" fill="${I}"/>` + C(74, 104, 17, O) + T(74, 109, '你的', 12, 'middle', '#2a0f00') + C(286, 38, 30, P) + T(286, 43, '借来的', 14, 'middle', B) + T(74, 156, '1,000', 15) + T(286, 100, '9,000', 15),
    cycle: () => wave('16,120 50,112 84,96 116,58 142,24 166,46 190,88 220,118 252,126 284,116 316,96 344,60') + T(92, 40, '牛市', 18) + T(238, 78, '熊市', 18) + T(142, 154, '大家最兴奋', 14) + L(142, 32, 142, 138, I, 1.5, '3 5') + T(262, 154, '没人想谈币', 14) + L(252, 132, 252, 138, I, 1.5),
  };
  return (k, l) => f[k] ? S(f[k](), l) : '';
})();

const W = {
  market(el, done) {
    let b = 10, s = 10;
    const paint = () => {
      const p = 5 * Math.pow(b / s, 0.75);
      el.innerHTML = `<div class="big">${p.toFixed(1)} 块</div><p class="cen mut">一个苹果的价格</p>
      <svg viewBox="0 0 320 54" aria-hidden="true">${Array.from({ length: 20 }, (_, i) => `<circle cx="${8 + (i % 10) * 14}" cy="${16 + (i / 10 | 0) * 20}" r="5.5" fill="${i < b ? 'var(--ring)' : 'var(--line)'}"/>`).join('')}${Array.from({ length: 20 }, (_, i) => `<circle cx="${186 + (i % 10) * 14}" cy="${16 + (i / 10 | 0) * 20}" r="5.5" fill="${i < s ? 'var(--pool)' : 'var(--line)'}"/>`).join('')}</svg>
      ${[['b', '想买的人', b], ['s', '想卖的人', s]].map(([k, n, v]) => `<div class="stepr"><span>${n}</span><div><button data-k="${k}" data-d="-1" aria-label="减少${n}">−</button><output>${v}</output><button data-k="${k}" data-d="1" aria-label="增加${n}">+</button></div></div>`).join('')}`;
      if (p > 8) done('涨上去了。东西没变，只是抢着买的人变多，或愿意卖的人变少。');
    };
    el.onclick = e => { const k = e.target.dataset.k; if (!k) return; const d = +e.target.dataset.d; if (k === 'b') b = Math.max(1, Math.min(20, b + d)); else s = Math.max(1, Math.min(20, s + d)); paint(); el.querySelector(`[data-k=${k}][data-d="${d}"]`).focus({ preventScroll: true }); };
    paint();
  },
  pnl(el, done) {
    el.innerHTML = `<div class="big" id="w1"></div><p class="cen" id="w2"></p><input type="range" id="wr" min="-60" max="60" step="5" value="10" aria-label="卖出时的涨跌百分比">`;
    const r = el.querySelector('#wr'), f = () => { const v = +r.value, g = v * 10; el.querySelector('#w1').textContent = n0(1000 + g) + ' 块'; const t = el.querySelector('#w2'); t.textContent = `${v > 0 ? '涨' : v < 0 ? '跌' : '不变 '}${Math.abs(v)}%，${g > 0 ? '赚' : g < 0 ? '亏' : '不赚不亏 '}${n0(Math.abs(g))} 块`; t.className = 'cen ' + ud(v); if (v === -20) done('对了。1,000 块跌 20%，就是亏 200 块。'); };
    r.oninput = f; f();
  },
  recover(el, done) {
    el.innerHTML = `<p class="cen">亏掉 <b id="w0"></b></p><input type="range" id="wr" min="5" max="80" step="5" value="10" aria-label="亏损百分比"><svg viewBox="0 0 320 92"><text x="0" y="16" font-size="14">亏了</text><rect id="a" y="24" height="14" rx="4" fill="var(--down)"/><text x="0" y="58" font-size="14">回本要涨</text><rect id="b" y="66" height="14" rx="4" fill="var(--up)"/></svg><div class="big" id="w1"></div><p class="cen mut">才能回到原来的钱</p>`;
    const r = el.querySelector('#wr'); let moved = 0;
    const f = () => { const v = r.value / 100, u = v / (1 - v); el.querySelector('#w0').textContent = r.value + '%'; el.querySelector('#w1').textContent = '涨 ' + Math.round(u * 100) + '%'; el.querySelector('#a').setAttribute('width', v / 4 * 320); el.querySelector('#b').setAttribute('width', Math.min(320, u / 4 * 320)); if (+r.value >= 50) done('亏一半要翻倍才回本，亏 80% 要涨 400%。先保住本金，才有下一次机会。'); else if (!moved++) return; };
    r.oninput = f; f();
  },
  money(el, done) {
    const Q = [['下个月的房租', 0, '亏了就没地方住，绝对不行。'], ['存了很久、短期用不到的闲钱里的一小部分', 1, '可以。就算全亏，生活也不受影响。'], ['信用卡套出来的钱', 0, '亏了还要还债和利息。'], ['家人看病的钱', 0, '随时可能要用，一分都不能动。'], ['每月零花钱省下来的 200 块', 1, '可以。金额小，亏光也能承受。']];
    seq(el, Q, '不能冒险', '可以冒险', 1, done, '判断标准只有一个：亏光了，日子照样过。');
  },
  ledger(el, done) {
    let bad = -1;
    const paint = m => { el.innerHTML = `<div class="pcs">${[1, 2, 3, 4, 5].map((x, i) => `<div class="${i === bad ? 'odd' : ''}">电脑 ${x}<br><b>${i === bad ? '9,999' : '100'}</b></div>`).join('')}</div><p style="margin:14px 0 0">${m}</p>${bad < 0 ? '<div class="row2" style="grid-template-columns:1fr"><button>把电脑 3 上的余额改成 9,999</button></div>' : ''}`; const b = el.querySelector('button'); if (b) b.onclick = () => { bad = 2; paint('其他 4 台都写着 100，只有这一台不一样。大家一核对，就不承认你改过的账。'); done('想造假，得同时控制全世界大部分记账的电脑，代价极高。'); }; };
    paint('每台电脑都记着：你有 100。');
  },
  scam(el, done) {
    const Q = [
      ['<small>陌生网友，聊了两周</small>我叔叔在交易所上班，有内部消息。你跟着我买，上个月我赚了 40%。', 1, '先培养感情，再带你投钱，这叫杀猪盘。'],
      ['<small>自己打开官方应用看到的通知</small>系统将于周三 2:00 到 4:00 维护，期间暂停提现。', 0, '正常通知。没有让你点链接、转钱或提供密码。'],
      ['<small>短信</small>【交易所】您的账户异常登录，2 小时内点击 bnnance-safe.com 验证，否则冻结。', 1, '网址是仿冒的，还用“2 小时”催你。自己打开官方应用看就行。'],
      ['<small>名人头像的直播间</small>限时回馈！转 0.1 个比特币到这个地址，马上返还 0.2 个。', 1, '转出去就没了。没有人会送你双倍。'],
      ['<small>朋友当面跟你说</small>我买币亏了不少，你要是想试，先拿小钱，别听群里喊单。', 0, '没有保证赚钱，也没让你转账，是善意提醒。'],
      ['<small>加密群管理员私聊你</small>我帮你远程处理提现问题，把 12 个单词发我核对一下。', 1, '那 12 个单词就是助记词，给了等于把币全送人。'],
    ];
    seq(el, Q, '没问题', '是骗局', 1, done, '');
  },
  lowest(el, done) {
    const v = []; for (let k = 90; k < 300; k++) v.push(Eng.price('BTC', k * 24 - 1));
    const lo = v.indexOf(Math.min(...v)); let hit = -1;
    const paint = m => {
      const w = el.clientWidth - 32, h = 210, hi = Math.max(...v), mn = v[lo], X = i => i / (v.length - 1) * (w - 12) + 6, Y = p => 14 + (hi - p) / (hi - mn) * (h - 50);
      el.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="height:${h}px;cursor:pointer" role="img" aria-label="比特币 2021 年 4 月到 10 月的价格线"><polyline points="${v.map((p, i) => `${X(i).toFixed(1)},${Y(p).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--pool)" stroke-width="2.5"/>${hit >= 0 ? `<circle cx="${X(hit)}" cy="${Y(v[hit])}" r="7" fill="var(--ring)"/><text x="${Math.min(w - 60, Math.max(60, X(hit)))}" y="${hit === lo ? Y(v[hit]) + 24 : Math.max(14, Y(v[hit]) - 14)}" font-size="14" text-anchor="middle" style="fill:var(--ink)">${n0(v[hit])}</text>` : ''}<text x="6" y="${h - 4}" font-size="13">2021 年 4 月</text><text x="${w - 6}" y="${h - 4}" font-size="13" text-anchor="end">10 月</text></svg><p style="margin-top:8px">${m}</p>`;
      el.querySelector('svg').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); let i = Math.max(0, Math.min(v.length - 1, Math.round((e.clientX - r.left - 6) / (w - 12) * (v.length - 1)))); const ok = Math.abs(i - lo) <= 9; if (ok) i = lo; hit = i; paint(ok ? '就是这里，大约 29,790 美元。' : `这里是 ${n0(v[i])}，还有更低的地方。`); if (ok) done('当时没有人知道这是最低点，只有事后看图才明显。'); };
    };
    paint('点一下图上最低的位置。');
  },
  range(el, done) {
    const t = 12839, R = { a: ['最近 1 天', 1, 24], b: ['最近 3 个月', 24, 90] }, seen = new Set(); let k = 'a';
    const paint = () => {
      const [n, s, c] = R[k], cs = Eng.candles('BTC', t, s, c), ch = cs[cs.length - 1].c / cs[0].o - 1; seen.add(k);
      el.innerHTML = `<div class="seg">${Object.entries(R).map(([x, r]) => `<button data-r="${x}" class="${x === k ? 'on' : ''}">${r[0]}</button>`).join('')}</div>${kline(cs, { c: 'BTC', w: el.clientWidth - 32, h: 210 }).svg}<p class="cen" style="margin-top:8px">${n}：<b class="${ud(ch)}">${pc(ch, 0)}</b></p>`;
      el.querySelector('.seg').onclick = e => { if (e.target.dataset.r) { k = e.target.dataset.r; paint(); } };
      if (seen.size === 2) done('只看一天，像是大涨。拉长到三个月，这只是大跌途中的一次反弹。');
    };
    paint();
  },
  candle(el, done) {
    el.innerHTML = `<svg viewBox="0 0 320 200" id="cv"></svg><p class="cen" id="ct"></p><input type="range" id="wr" min="80" max="120" value="112" aria-label="结束价">`;
    const r = el.querySelector('#wr');
    const f = () => { const c = +r.value, hi = Math.max(c, 100) + 6, lo = Math.min(c, 100) - 5, y = p => 100 - (p - 100) * 3.2, u = c >= 100, col = `var(--${u ? 'up' : 'down'})`, lab = (p, t, x) => `<text x="${x}" y="${y(p) + 5}" font-size="14" text-anchor="${x < 160 ? 'end' : 'start'}" style="fill:var(--ink)">${t} ${p}</text>`;
      el.querySelector('#cv').innerHTML = `<line x1="160" x2="160" y1="${y(hi)}" y2="${y(lo)}" stroke="${col}" stroke-width="4"/><rect x="138" y="${Math.min(y(c), y(100))}" width="44" height="${Math.max(3, Math.abs(y(c) - y(100)))}" rx="3" fill="${col}"/>${lab(100, '开始', 122)}${lab(c, '结束', 198)}${Math.abs(c - 100) > 0 ? lab(hi, '最高', 122) + lab(lo, '最低', 122) : ''}`;
      const t = el.querySelector('#ct'); t.innerHTML = c === 100 ? '开始和结束一样，没涨没跌' : `从 100 到 ${c}，<b class="${ud(c - 100)}">${u ? '涨' : '跌'}了 ${Math.abs(c - 100)}</b>`; if (c < 100) done('结束价比开始价低，就是下跌的 K 线，颜色也变了。'); };
    r.oninput = f; f();
  },
  wick(el, done) {
    const cs = [[100, 128, 96, 125], [100, 104, 74, 98], [100, 130, 92, 95], [122, 125, 80, 84]], why = ['这根从头涨到尾，几乎收在最高处。', '这根是跌下去又被拉回来，方向相反。', '对。上面那条很长的细线，就是冲高后留下的痕迹，叫上影线。', '这根几乎从头跌到尾，没有冲高。'];
    el.innerHTML = `<div class="wicks">${cs.map(([o, h, l, c], i) => { const y = p => 8 + (132 - p) * 2.1, col = `var(--${c >= o ? 'up' : 'down'})`; return `<button data-i="${i}" aria-label="第 ${i + 1} 根"><svg viewBox="0 0 70 136"><line x1="35" x2="35" y1="${y(h)}" y2="${y(l)}" stroke="${col}" stroke-width="3"/><rect x="22" y="${Math.min(y(o), y(c))}" width="26" height="${Math.abs(y(o) - y(c))}" rx="2" fill="${col}"/></svg></button>`; }).join('')}</div><p id="wt" style="margin-top:12px;min-height:3.2em"></p>`;
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; b.className = i === 2 ? 'good' : 'bad'; el.querySelector('#wt').textContent = why[i]; if (i === 2) done('它说明：有人在高处大量卖出，把价格压了回来。'); };
  },
  guess(el, done) {
    let n = 0, ok = 0, cur, ans = null;
    const next = () => { const c = Object.keys(Eng.COINS)[Math.random() * 4 | 0], k = 60 + (Math.random() * 660 | 0); cur = { c, t: k * 24 - 1 }; ans = null; paint(); };
    const paint = () => {
      const shown = ans == null ? cur.t : cur.t + 24, cs = Eng.candles(cur.c, shown, 24, ans == null ? 40 : 41), r = Eng.price(cur.c, cur.t + 24) / Eng.price(cur.c, cur.t) - 1, end = n >= 10;
      el.innerHTML = `<p class="cen">第 ${Math.min(10, n + (ans == null ? 1 : 0))} / 10 题，猜对 <b>${ok}</b></p>${kline(cs, { c: cur.c, w: el.clientWidth - 32, h: 200 }).svg}${ans == null ? '<div class="row2"><button data-g="1">下一天涨</button><button data-g="0">下一天跌</button></div>' : `<p class="cen" style="margin:10px 0 0;min-height:48px">${ans ? '猜对了' : '猜错了'}。这是 ${day(cur.t)} 的 ${Eng.COINS[cur.c].n}，第二天 <b class="${ud(r)}">${pc(r, 1)}</b></p>${end ? '' : '<div class="row2" style="grid-template-columns:1fr"><button data-n>下一题</button></div>'}`}`;
      if (end) done(`你猜对了 ${ok} 次。抛硬币平均是 5 次${ok >= 8 ? '，你这次运气很好，再来 10 次多半会掉下来。' : ok <= 2 ? '，你这次手气差了点，多猜几轮会回到 5 次附近。' : '，大多数人都在 5 次上下。'}`);
    };
    el.onclick = e => { const d = e.target.dataset; if (d.g != null && ans == null) { const up = Eng.price(cur.c, cur.t + 24) >= Eng.price(cur.c, cur.t); ans = (d.g === '1') === up; ok += ans; n++; paint(); } else if ('n' in d) next(); };
    next();
  },
  book(el, done) {
    const A = [[1.00, 800], [1.01, 1200], [1.03, 2500], [1.06, 4000], [1.10, 6000], [1.18, 9000]]; let amt = 500; const seen = new Set([500]);
    const paint = () => {
      let left = amt, q = 0; const eat = A.map(([p, u]) => { const x = Math.min(left, u); left -= x; q += x / p; return x; });
      const avg = amt / q;
      el.innerHTML = `<div class="seg">${[500, 3000, 20000].map(a => `<button data-a="${a}" class="${a === amt ? 'on' : ''}">${n0(a)}</button>`).join('')}</div><div class="qrow mut"><span>卖价</span><span>这一排值多少 USDT</span></div>${A.map(([p, u], i) => `<div class="qrow ${eat[i] ? 'eat' : ''}"><span>${p.toFixed(2)}</span><span>${eat[i] ? n0(eat[i]) + ' / ' : ''}${n0(u)}</span></div>`).join('')}<div class="big" style="margin-top:14px">${avg.toFixed(3)}</div><p class="cen">实际买到的平均价，比最低卖价贵 <b>${((avg - 1) * 100).toFixed(1)}%</b></p>`;
      el.querySelector('.seg').onclick = e => { if (e.target.dataset.a) { amt = +e.target.dataset.a; seen.add(amt); paint(); } };
      if (seen.size === 3) done('钱越多，要吃掉的排数越多，平均价就越高。这就是滑点。');
    };
    paint();
  },
  fee(el, done) {
    el.innerHTML = `<div class="big" id="w1"></div><p class="cen" id="w2"></p><p style="margin-top:14px">每次买卖金额：<b id="wa"></b></p><input type="range" id="ra" min="100" max="5000" step="100" value="1000" aria-label="每次金额"><p>每天来回几次（一买一卖算一次）：<b id="wn"></b></p><input type="range" id="rn" min="0" max="20" value="1" aria-label="每天来回次数">`;
    const a = el.querySelector('#ra'), n = el.querySelector('#rn'), f = () => { const m = a.value * n.value * 0.002 * 30; el.querySelector('#wa').textContent = n0(+a.value) + ' USDT'; el.querySelector('#wn').textContent = n.value; el.querySelector('#w1').textContent = n0(m) + ' USDT'; el.querySelector('#w2').innerHTML = `一个月的手续费，相当于每次金额的 <b>${n0(m / a.value * 100)}%</b>`; if (+n.value >= 5) done('涨跌还没开始算，手续费已经先拿走了一大块。'); };
    a.oninput = n.oninput = f; f();
  },
};
// 一条一条判断的题：[内容, 答案 0/1, 解释]
function seq(el, Q, a, b, _, done, end) {
  let i = 0, ok = 0, ans = null;
  const paint = () => {
    const q = Q[i];
    el.innerHTML = `<p class="mut" style="margin-bottom:8px">${i + 1} / ${Q.length}</p><div class="msg">${q[0]}</div>${ans == null ? `<div class="row2"><button data-v="0">${a}</button><button data-v="1">${b}</button></div>` : `<p style="margin-top:12px"><b>${ans === q[1] ? '判断对了。' : '这次判断错了。'}</b>${q[2]}</p>${i < Q.length - 1 ? '<div class="row2" style="grid-template-columns:1fr"><button data-n>下一条</button></div>' : ''}`}`;
    if (ans != null && i === Q.length - 1) done(`${Q.length} 条里判断对 ${ok} 条。${end || (ok === Q.length ? '眼力不错。' : '没关系，在这里看错，比花真钱看错好。')}`);
  };
  el.onclick = e => { const d = e.target.dataset; if (d.v != null && ans == null) { ans = +d.v; ok += ans === Q[i][1]; paint(); } else if ('n' in d) { i++; ans = null; paint(); } };
  paint();
}
