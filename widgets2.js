// 第 3 到 5 阶段的动手小工具
{
const btn1 = (t, a = '') => `<div class="row2" style="grid-template-columns:1fr"><button ${a}>${t}</button></div>`;
const wide = el => el.clientWidth - 32;
const dk = (y, m, d) => Eng.ix(y, m, d) + 23; // 某一天走完时的序号
Object.assign(W, {
  trend(el, done) {
    const Q = [[dk(2022, 5, 12), 1, '高点一次比一次低，反弹都没能超过前一个高点。'], [dk(2021, 9, 3), 0, '低点一次比一次高，每次回落都有人接着买。'], [dk(2022, 10, 28), 2, '一直在大约 18,200 到 21,000 之间来回，没有走出去。']], A = ['上涨', '下跌', '横盘'];
    let i = 0, ok = 0, a = null;
    const paint = () => {
      const [t, r, why] = Q[i];
      el.innerHTML = `<p class="mut" style="margin-bottom:8px">${i + 1} / 3，比特币日线，45 天</p>${kline(Eng.candles('BTC', t, 24, 45), { c: 'BTC', w: wide(el), h: 210 }).svg}${a == null ? `<div class="row2" style="grid-template-columns:repeat(3,1fr)">${A.map((x, k) => `<button data-v="${k}">${x}</button>`).join('')}</div>` : `<p style="margin-top:12px"><b>${a === r ? '对了，' : '不对，这是'}${A[r]}。</b>${why}</p>${i < 2 ? btn1('下一段', 'data-n') : ''}`}`;
      if (a != null && i === 2) done(`3 段里判断对 ${ok} 段。看图时先问自己：高点和低点，是在抬高还是在降低？`);
    };
    el.onclick = e => { const d = e.target.dataset; if (d.v != null && a == null) { a = +d.v; ok += a === Q[i][1]; paint(); } else if ('n' in d) { i++; a = null; paint(); } };
    paint();
  },
  level(el, done) {
    const cs = Eng.candles('BTC', dk(2021, 7, 26), 24, 66); let p = null;
    const paint = m => {
      const K = kline(cs, { c: 'BTC', w: wide(el), h: 250, noLast: 1, lines: p ? [{ p, label: '你点的位置' }] : [] });
      el.innerHTML = `<div style="cursor:pointer">${K.svg}</div><p style="margin-top:8px;min-height:3.2em">${m}</p>`;
      el.firstChild.onclick = e => {
        const y = e.clientY - el.firstChild.getBoundingClientRect().top, y0 = K.y(30000), k = (K.y(40000) - y0) / 10000; p = 30000 + (y - y0) / k; p = Math.max(27000, Math.min(45000, p));
        const ok = p > 28800 && p < 31900;
        paint(ok ? `对，就在 30,000 到 31,500 这一片。你点的是 ${n0(p)}。` : p >= 31900 ? `你点的是 ${n0(p)}。价格还多次跌到它下面，再往下找找。` : `你点的是 ${n0(p)}。价格几乎没到过这么低，往上一点。`);
        if (ok) done('价格两个月里好几次跌到 30,000 附近又弹起来。中间有一次短暂跌破，所以止损要留一点空间。');
      };
    };
    paint('点一下你认为的支撑高度。');
  },
  ma(el, done) {
    const cs0 = Eng.candles('BTC', dk(2021, 12, 31), 24, 180), v = cs0.map(x => x.c), cs = cs0.slice(-110);
    el.innerHTML = '<div></div><p class="cen" style="margin-top:8px">均线天数：<b></b></p><input type="range" min="2" max="60" value="5" aria-label="均线天数"><p class="cen mut sm"></p>';
    const [g, , r, m] = el.children, f = () => { const n = +r.value; g.innerHTML = kline(cs, { c: 'BTC', w: wide(el), h: 220, noLast: 1, ma: [{ v: Eng.sma(v, n).slice(-110), col: 'var(--l2)' }] }).svg; el.querySelector('b').textContent = n; m.textContent = n < 12 ? '紧贴着价格，锯齿还很多' : n < 35 ? '平滑一些，方向更清楚' : '很平稳，但价格转头很久以后它才转头'; if (n >= 40) done('天数越多，线越平稳，也越迟钝。没有“最好”的天数，只有适不适合你的做法。'); };
    r.oninput = f; f();
  },
  rsi(el, done) {
    const all = Eng.candles('ETH', dk(2022, 12, 31), 24, 460), v = all.map(x => x.c), k = Eng.rsi(v), S = []; let n = 0;
    for (let i = 95; i < v.length - 10; i++) if (k[i] < 30 && k[i - 1] >= 30) S.push([all[i].e, v[i + 10] / v[i] - 1]);
    const paint = () => {
      el.innerHTML = `<div class="qrow mut"><span>RSI 跌破 30 的日子</span><span>10 天后</span></div>${S.map(([t, r], i) => `<div class="qrow"><span>${day(t).slice(5)}</span><span>${i < n ? `<b class="${ud(r)}">${pc(r, 1)}</b>` : '？'}</span></div>`).join('')}${n < S.length ? btn1(n ? '再看下一次' : '看第一次的结果') : ''}`;
      const b = el.querySelector('button'); if (b) b.onclick = () => { n++; paint(); };
      if (n === S.length) { const up = S.filter(x => x[1] > 0).length, w = Math.min(...S.map(x => x[1])); done(`${S.length} 次里涨了 ${up} 次，跌了 ${S.length - up} 次。最惨一次又跌了 ${pc(-w, 0).slice(1)}。没有止损的话，一次就能吃掉前面好几次的利润。`); }
    };
    paint();
  },
  test(el, done) {
    const o = { c: 'BTC', sig: 'ma', stop: '0.05', tp: '0' }, G = [['c', '币', { BTC: 'BTC', ETH: 'ETH', SOL: 'SOL' }], ['sig', '什么时候买', { ma: '均线金叉', rsi: 'RSI 低于 30', high: '20 天新高' }], ['stop', '止损', { 0.05: '5%', 0.1: '10%' }], ['tp', '止盈', { 0: '不设', 2: '2 倍止损', 3: '3 倍止损' }]], seen = new Set();
    const paint = () => {
      seen.add(JSON.stringify(o)); const w = (wide(el) - 12) / 2;
      const Y = [[2021, Eng.ix(2021, 2, 1), dk(2021, 12, 31)], [2022, Eng.ix(2022, 1, 1), dk(2022, 12, 31)]].map(([y, a, b]) => [y, Eng.backtest(o.c, a, b, { sig: o.sig, stop: +o.stop, tp: +o.tp, risk: 0.01 })]);
      el.innerHTML = G.map(([k, n, m]) => `<p class="mut sm" style="margin-top:8px">${n}</p><div class="seg" style="margin:4px 0 0">${Object.entries(m).map(([v, t]) => `<button data-k="${k}" data-v="${v}" class="${o[k] === v ? 'on' : ''}">${t}</button>`).join('')}</div>`).join('')
        + `<div class="two">${Y.map(([y, r]) => `<div><b>${y} 年</b><svg viewBox="0 0 ${w} 60" aria-hidden="true"><path d="${path(r.eq, w, 60)}" fill="none" stroke="var(--l2)" stroke-width="2"/></svg><p>规则 <b class="${ud(r.ret)}">${pc(r.ret, 1)}</b><br>买了不动 <b class="${ud(r.hold)}">${pc(r.hold, 0)}</b><br>${r.n ? `${r.n} 笔，赚 ${r.win} 笔` : '一次都没触发'}<br>最大回撤 ${(r.dd * 100).toFixed(1)}%</p></div>`).join('')}</div><p class="mut sm">已试 ${Math.min(3, seen.size)} / 3 种</p>`;
      if (seen.size >= 3) done('同一套规则，换一年、换一个币，结果就很不一样。而且这里每种只有十来笔，说明不了太多，要结合更多数据看。');
    };
    el.onclick = e => { const d = e.target.dataset; if (d.k) { o[d.k] = d.v; paint(); el.querySelector(`[data-k="${d.k}"][data-v="${d.v}"]`)?.focus({ preventScroll: true }); } };
    paint();
  },
  size(el, done) {
    el.innerHTML = '<p class="cen mut">最多亏 100，也就是 1%</p><div class="big"></div><p class="cen">该买的金额</p><p style="margin-top:12px">止损在买入价下方：<b></b></p><input type="range" min="1" max="20" step="0.5" value="12" aria-label="止损距离">';
    const r = el.querySelector('input'), f = () => { const a = 100 / (r.value / 100); el.querySelector('.big').textContent = n0(a) + ' USDT'; el.querySelector('b').textContent = r.value + '%'; if (Math.abs(a - 2000) < 1) done('100 ÷ 5% = 2,000。买 2,000，跌 5% 正好亏 100。'); };
    r.oninput = f; f();
  },
  ev(el, done) {
    let seed = 7, moved = 0;
    el.innerHTML = '<div></div><p class="cen" style="margin:6px 0 10px"></p><p>胜率：<b id="wa"></b></p><input type="range" id="ra" min="20" max="80" step="5" value="50" aria-label="胜率"><p>对了赚的，是错了亏的几倍：<b id="wb"></b></p><input type="range" id="rb" min="0.5" max="4" step="0.5" value="1" aria-label="盈亏比">' + btn1('换一批运气');
    const [g, m] = el.children, a = el.querySelector('#ra'), b = el.querySelector('#rb');
    const f = () => {
      const p = a.value / 100, k = +b.value, w = wide(el), h = 150, R = []; let x = seed;
      const rnd = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
      for (let i = 0; i < 5; i++) { let s = 0; const l = [0]; for (let j = 0; j < 100; j++) { s += rnd() < p ? k : -1; l.push(s); } R.push(l); }
      const hi = Math.max(5, ...R.flat()), lo = Math.min(-5, ...R.flat()), Y = v => 8 + (hi - v) / (hi - lo) * (h - 16), e = p * k - (1 - p);
      g.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="五次模拟的累计输赢"><line x1="0" x2="${w}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--mut)" stroke-dasharray="4 4"/>${R.map(l => `<polyline points="${l.map((v, i) => `${(i / 100 * w).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--l1)" stroke-width="2" opacity=".75"/>`).join('')}<text x="${w - 2}" y="${Math.min(h - 3, Y(0) + 15)}" font-size="12" text-anchor="end" style="fill:var(--ink);paint-order:stroke;stroke:var(--card);stroke-width:4px">不赚不亏</text></svg>`;
      el.querySelector('#wa').textContent = a.value + '%'; el.querySelector('#wb').textContent = k + ' 倍';
      m.innerHTML = `平均每笔 <b class="${ud(e)}">${sg(e)} 份</b>，5 次里有 ${R.filter(l => l[100] > 0).length} 次最后赚钱`;
      if (moved && p <= 0.45 && e > 0) done('错的比对的多，长期还是赚。但看那几条线：同一套规则，运气也能让结果差很多。');
    };
    a.oninput = b.oninput = () => { moved = 1; f(); }; el.querySelector('button').onclick = () => { seed = seed * 31 % 99991 + 1; f(); }; f();
  },
  streak(el, done) {
    el.innerHTML = '<div class="big"></div><p class="cen">10,000 连亏 10 次以后</p><p class="cen mut" id="b"></p><p style="margin-top:12px">每笔亏总资金的：<b></b></p><input type="range" min="1" max="30" value="1" aria-label="每笔亏损比例">';
    const r = el.querySelector('input'), f = () => { const x = r.value / 100, l = (1 - x) ** 10; el.querySelector('.big').textContent = n0(10000 * l); el.querySelector('b').textContent = r.value + '%'; el.querySelector('#b').textContent = `要涨 ${n0((1 / l - 1) * 100)}% 才能回本`; if (x >= 0.2) done('每笔亏 1%，连亏十次还剩九成。每笔亏 20%，只剩一成，要涨八倍多才能回来。'); };
    r.oninput = f; f();
  },
  emo(el, done) {
    seq(el, [
      ['狗狗币一小时涨了 20%，你没有计划，但怕赶不上，马上买了。', 1, '这是怕错过。没有计划的买入，连错了该在哪里走都不知道。'],
      ['价格跌到你昨天写好的止损价，系统卖掉了，你有点难受，但没有再买回来。', 0, '难受很正常，你还是按计划做了，这就是纪律。'],
      ['亏了 200，你把下一笔加到平时的三倍，想一次赢回来。', 1, '这是报复性交易，常常越亏越多。'],
      ['价格快到止损了，你把止损往下挪了 5%，“再给它一点机会”。', 1, '挪止损等于没有止损。'],
      ['今天没有符合你规则的机会，你一笔都没做。', 0, '不做也是一种决定。专业的人大部分时间都在等。'],
    ], '按计划', '是情绪', 1, done, '情绪一定会有，规则是用来在有情绪的时候保护你的。');
  },
  lev(el, done) {
    const a = Eng.ix(2021, 5, 18) - 1, e = Eng.price('BTC', a), v = [e], lo = [e]; for (let i = 1; i <= 48; i++) { v.push(Eng.price('BTC', a + i)); lo.push(Eng.D.BTC.L[a + i]); }
    let L = 0;
    const paint = () => {
      const w = wide(el), h = 190, liq = L > 1 ? e * (1 - 1 / L + 0.005) : 0, dead = L > 1 ? lo.findIndex(x => x <= liq) : -1, hi = Math.max(...v) * 1.01, mn = Math.min(...lo) * 0.98, X = i => i / 48 * (w - 8) + 4, Y = p => 8 + (hi - p) / (hi - mn) * (h - 30), end = dead > 0 ? dead : 48, r = L * (v[48] / e - 1);
      el.innerHTML = `<div class="seg">${[1, 5, 10, 20, 50].map(x => `<button data-l="${x}" class="${x === L ? 'on' : ''}">${x === 1 ? '不借' : x + ' 倍'}</button>`).join('')}</div><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="height:${h}px" role="img" aria-label="比特币 48 小时价格">${L ? `<polyline points="${lo.slice(0, end + 1).map((p, i) => `${X(i)},${Y(i === end && dead > 0 ? liq : v[i])}`).join(' ')}" fill="none" stroke="var(--l1)" stroke-width="2.5"/>` : ''}${liq > mn ? `<line x1="0" x2="${w}" y1="${Y(liq)}" y2="${Y(liq)}" stroke="var(--down)" stroke-width="2" stroke-dasharray="6 4"/><text x="4" y="${Y(liq) + (Y(liq) > h - 40 ? -6 : 16)}" font-size="13" style="fill:var(--ink)">爆仓价 ${n0(liq)}</text>` : ''}${dead > 0 ? `<circle cx="${X(dead)}" cy="${Y(liq)}" r="7" fill="var(--down)"/>` : ''}<text x="4" y="${h - 4}" font-size="12">5月18日 0 点</text><text x="${w - 4}" y="${h - 4}" font-size="12" text-anchor="end">48 小时后</text></svg><p class="cen" style="min-height:3.2em;margin-top:8px">${!L ? '选一个倍数开始' : dead > 0 ? `第 <b>${dead}</b> 小时爆仓。1,000 几乎<b class="down">全部亏光</b>` : `48 小时后，1,000 变成 <b class="${ud(r)}">${n0(1000 * (1 + r))}</b>。难受，但还在场上`}</p>`;
      if (L >= 10) done(`${L} 倍只撑了 ${dead} 小时。同一段行情，不借钱的人还有机会等下去，爆仓的人已经出局了。`);
    };
    el.onclick = ev => { if (ev.target.dataset.l) { L = +ev.target.dataset.l; paint(); } };
    paint();
  },
  fund(el, done) {
    el.innerHTML = '<div class="big"></div><p class="cen">拿 30 天要付的资金费</p><p class="cen mut" id="b"></p><p style="margin-top:12px">杠杆：<b></b></p><input type="range" min="1" max="50" value="3" aria-label="杠杆倍数">';
    const r = el.querySelector('input'), f = () => { const L = +r.value, x = 1000 * L * 0.0001 * 90; el.querySelector('.big').textContent = n0(x) + ' USDT'; el.querySelector('b').textContent = L + ' 倍'; el.querySelector('#b').textContent = `等于本金的 ${(x / 10).toFixed(0)}%`; if (L === 20) done('价格一点没动，一个月就付掉本金的 18%。行情很热时费率还会高好几倍。'); };
    r.oninput = f; f();
  },
  cap(el, done) {
    seq(el, [
      ['<small>甲币</small>单价 0.00001 美元，流通 500 万亿个<br><small style="margin-top:8px">乙币</small>单价 300 美元，流通 1,000 万个', 0, '甲：50 亿美元。乙：30 亿美元。单价低三千万倍，反而更大。'],
      ['<small>甲币</small>单价 2 美元，流通 5,000 万个<br><small style="margin-top:8px">乙币</small>单价 0.8 美元，流通 2 亿个', 1, '甲：1 亿美元。乙：1.6 亿美元。'],
      ['<small>甲币</small>单价 5 美元，流通 1 亿个，还有 9 亿个没解锁<br><small style="margin-top:8px">乙币</small>单价 6 美元，流通 1 亿个，已全部解锁', 1, '现在看，甲 5 亿，乙 6 亿。甲还有九倍的币等着放出来，压力大得多。'],
    ], '甲更大', '乙更大', 1, done, '“便宜”的感觉来自单价，真实大小要看市值。');
  },
  flags(el, done) {
    seq(el, [
      ['前 10 个地址拿着 78% 的币。', 1, '他们随便谁一卖，价格就会塌。'],
      ['代码公开，做过两次独立审计，报告里列出了已修复的问题。', 0, '不能保证安全，但说明做事比较认真。'],
      ['“我们有 200 万社区成员”，点进去发现每条消息都是机器人在发。', 1, '假热闹。人数可以花钱买。'],
      ['官网写着“每天固定返 1%，邀请朋友再加 5%”。', 1, '用后来的人的钱付给前面的人，这是庞氏骗局的典型样子。'],
      ['团队成员用真名，能查到以前做过的项目。', 0, '出了问题找得到人，是加分项，但仍然要看其他几点。'],
      ['流动性没有锁定，项目方随时可以把资金池里的钱取走。', 1, '他们一取走，你的币就卖不掉了，这叫“卷款跑路”。'],
    ], '还算正常', '危险信号', 1, done, '');
  },
  send(el, done) {
    const S = [
      ['你的钱包写着：收款币种 USDT，网络 <b>TRC20（波场）</b>。平台提现页让你选网络：', [['ERC20（以太坊）', 0, '网络不一样，转过去钱包里看不到，可能找不回来。'], ['TRC20（波场）', 1, '两边一致。'], ['BEP20（币安智能链）', 0, '也是另一条网络，不能混用。']]],
      ['钱包地址是<br><b class="ad">TDemo7xK2m9Qw4sLp8Vn3Rt6Yb5Hc1Zf8s</b><br>粘贴以后，哪一个是对的？', [['TDemo7xK2m9Qw4sLp8Vn3Rt6Yb5Hc1Zf8s', 1, '头、中、尾都一样。'], ['TDemo7xR5w3Jk8uEa1Xc6Mz9Pd4Gv2Zf8s', 0, '开头和结尾一样，中间不同。这正是骗子做的“长得像”的地址。'], ['TDemo7xK2m9Qw4sLp8Vn3Rt6Yb5Hc1Zf3s', 0, '倒数第二个字不一样。差一个字也到不了你手里。']]],
      ['要转 500 USDT，网络费每次 1 USDT。', [['直接转 500', 0, '如果前面哪一步错了，500 全没了。'], ['先转 10，到账后再转剩下的', 1, '多花 1 USDT，买一份安心。']]],
    ];
    let i = 0, m = '';
    const paint = () => {
      const end = i >= S.length;
      el.innerHTML = end ? '<div class="big">到账了</div><p class="cen">钱包先收到 10，确认无误，再收到剩下的 489</p><p class="cen mut">一共花了 2 USDT 网络费</p>' : `<p class="mut" style="margin-bottom:8px">第 ${i + 1} / 3 步</p><p>${S[i][0]}</p><div class="opts" style="margin-top:12px">${S[i][1].map((o, k) => `<button data-o="${k}" class="ad">${o[0]}</button>`).join('')}</div><p style="margin-top:12px;min-height:3.2em">${m}</p>`;
      if (end) done('网络、地址、小额测试。三步都做对，转账就很安全。少一步，都可能追不回来。');
    };
    el.onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; const o = S[i][1][+b.dataset.o]; m = `<b>${o[1] ? '对了。' : '不行。'}</b>${o[2]}`; if (o[1]) i++; paint(); };
    paint();
  },
  cycle(el, done) {
    const Q = [['BTC', '比特币', '69,000', '15,476', 78, 1], ['ETH', '以太坊', '4,868', '881.6', 82, 1], ['SOL', 'Solana', '259.9', '8.0', 97, 2], ['DOGE', '狗狗币', '0.740', '0.049', 93, 2]], G = ['五成左右', '八成左右', '九成以上']; let i = 0, a = null; const res = [];
    const paint = () => {
      const q = Q[i];
      el.innerHTML = `${res.map(([n, d]) => `<div class="qrow" style="grid-template-columns:4.5em 1fr"><span>${n}</span><span style="display:flex;align-items:center;gap:8px"><i style="height:12px;border-radius:4px;background:var(--down);width:${d * 0.75}%"></i>−${d}%</span></div>`).join('')}${a == null ? `<p style="margin-top:10px"><b>${q[1]}</b> 最高 ${q[2]} 美元。后来最多跌了多少？</p><div class="row2" style="grid-template-columns:repeat(3,1fr)">${G.map((g, k) => `<button data-v="${k}">${g}</button>`).join('')}</div>` : `<p style="margin-top:10px">${a === q[5] ? '猜对了。' : '没猜对。'}${q[1]}最低到过 ${q[3]}，跌了 <b class="down">${q[4]}%</b>。在最高点买 1,000，最惨时只剩 ${n0(1000 - q[4] * 10)}。</p>${i < 3 ? btn1('下一个', 'data-n') : ''}`}`;
      if (a != null && i === 3) done('越小的币，跌得越狠。这还是活下来的币，更多的小币已经归零了。');
    };
    el.onclick = e => { const d = e.target.dataset; if (d.v != null && a == null) { a = +d.v; res.push([Q[i][0], Q[i][4]]); paint(); } else if ('n' in d) { i++; a = null; paint(); } };
    paint();
  },
  yields(el, done) {
    seq(el, [
      ['质押以太坊，年化约 3%，奖励是网络新产出的币和用户付的网络费。', 0, '来源说得清楚。风险是币价会跌，取出也可能要排队。'],
      ['存 USDT 每天返 0.8%，说是“量化机器人套利”，不能看交易记录。', 1, '一年下来接近 300%，又不让查。典型的资金盘。'],
      ['借贷平台存稳定币，年化 5%，由借款人付利息，借款人要押上更多的币。', 0, '说得通，但不是零风险：平台可能被攻击，稳定币也可能脱钩。'],
      ['领空投要先连接钱包，再签名“授权全部资产”。', 1, '授权以后，对方可以把你钱包里的币转走。空投是免费送币，不需要这种授权。'],
    ], '说得通', '不能信', 1, done, '说得通不等于安全，只是值得继续研究。');
  },
});
}
