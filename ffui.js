// “快进时间”的界面：选多久、看着行情走、最后给小结
const FFUI = a => {
  const S = a.S, $ = a.$, sheet = a.sheet; let on = false, U = 24, busy = 0;
  const dur = h => h < 24 ? `${h} 小时` : `${Math.floor(h / 24)} 天${h % 24 ? ` ${h % 24} 小时` : ''}`, md = t => { const d = new Date(t); return `${d.getMonth() + 1}月${d.getDate()}日 ${a.p2(d.getHours())}:${a.p2(d.getMinutes())}`; };
  const btn = () => `<button class="ffb" data-ff>${a.ic('ff')}快进</button>`, txt = () => `模拟时间 <b>${md(Eng.now())}</b>，已快进 ${dur(Tm.off / Tm.H)}`, strip = () => Tm.off ? `<button class="tmb" data-ff><span id="tmt">${txt()}</span></button>` : '';
  setInterval(() => { const e = $('#tmt'); if (e && !document.hidden) e.innerHTML = txt(); }, 15e3);
  const hours = () => { const v = a.num($('#ff-n', sheet)?.value || ''); return v > 0 ? Math.round(v * U) : 0; };
  // 没有止损的仓位，快进前提醒一下
  function bare() {
    const A = S().live, F = S().fu, f = Object.keys(F.pos).filter(c => !(F.pos[c].sl > 0)).map(c => `${c} 合约`), s = Object.keys(A.hold).filter(c => A.hold[c].q * (Eng.Q[c]?.last || 0) > 5 && !A.orders.some(o => o.c === c && o.side === 'sell' && (o.sp > 0 || o.type === 'trail')));
    return [...f, ...s];
  }
  function upd() {
    const h = hours(), m = $('#ff-m', sheet), b = $('[data-ffgo]', sheet), t = $('#ff-to', sheet), bad = !h ? '最少 1 小时。' : h > Tm.MAXH ? `一次最多 ${Tm.MAXH / 24} 天。` : '';
    sheet.querySelectorAll('[data-ffh]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.ffh === h)); t.innerHTML = bad ? '' : `走 ${dur(h)}，到 <b>${md(Eng.now() + h * Tm.H)}</b>`; m.textContent = bad; b.disabled = !!bad;
  }
  function open() {
    if (on) return; if (S().g) return a.toast('先做完这一课，或者退出，再快进。'); if (Pay.openOrd(S().w)) return a.toast('先把没做完的 C2C 订单处理完，再快进。');
    const h = S().tm.last || 24, z = bare(); U = h % 168 === 0 ? 168 : h % 24 === 0 ? 24 : 1;
    a.openSheet(`<h2>快进时间</h2>${Tm.off ? `<p class="mut sm">${txt()}</p>` : ''}<div class="ffc">${[[1, '1 小时'], [4, '4 小时'], [24, '1 天'], [72, '3 天'], [168, '1 周'], [720, '30 天']].map(([k, n]) => `<button data-ffh="${k}">${n}</button>`).join('')}</div>
    <label class="lab2" for="ff-n">自己定</label><div class="ffi"><input id="ff-n" inputmode="decimal" autocomplete="off" value="${h / U}"><select id="ff-u" aria-label="单位">${[[1, '小时'], [24, '天'], [168, '周']].map(([k, n]) => `<option value="${k}" ${k === U ? 'selected' : ''}>${n}</option>`).join('')}</select></div><p class="sm" id="ff-to" style="min-height:24px"></p>
    <label class="chk s"><input type="checkbox" id="ff-st" ${S().tm.st ? 'checked' : ''}>有挂单成交就先停下</label>${z.length ? `<p class="note"><b>${z.join('、')}还没有止损。</b>快进时价格照样会大涨大跌，合约也照样会强平。</p>` : ''}
    <p class="mut sm">这里的行情是模拟的，涨跌节奏取自 2023 到 2026 年的真实历史，不代表真实的未来。</p><p class="sm down" id="ff-m" role="alert"></p><button class="btn" data-ffgo>开始快进</button>${Tm.off ? '<button class="btn ghost" data-ffback>回到今天</button>' : ''}`);
    $('#ff-n', sheet).oninput = upd; $('#ff-u', sheet).onchange = e => { U = +e.target.value; upd(); }; $('#ff-st', sheet).onchange = e => { S().tm.st = e.target.checked ? 1 : 0; }; upd();
  }
  const eq = () => Eng.equity(S().live) + Fut.equity(S().fu), NM = { limit: '限价单', stop: '条件单', stopl: '条件限价单', trail: '跟踪委托', oco: '止盈止损', tp: '止盈', sl: '止损', market: '市价', liq: '强平' };
  const evS = f => { const how = f.side === 'sell' && f.type === 'stop' ? (f.pnl < 0 ? '止损' : '止盈止损') : NM[f.type] || '挂单'; return { t: f.t, n: `${f.side === 'buy' ? '买入' : '卖出'} ${f.c}`, s: `现货，${how}成交`, p: Eng.fmtP(f.c, f.p), g: f.side === 'sell' ? f.pnl : null }; };
  const evF = f => f.k === 'fail' ? { t: f.t, n: `${f.c} 合约委托没有成交`, s: '保证金不够，自动撤销', p: '', g: null } : { t: f.t, n: `${f.k === 'open' || f.k === 'add' ? '开' : '平'}${(f.k === 'open' || f.k === 'add' ? f.side : f.ps || -f.side) > 0 ? '多' : '空'} ${f.c}`, s: `合约，${f.k === 'liq' ? '被强平' : (NM[f.how] || '委托') + '成交'}`, p: Eng.fmtP(f.c + '.P', f.p), g: f.k === 'open' || f.k === 'add' ? null : f.pnl };
  const line = e => `<div class="it"><b>${e.n}</b><b class="e ${e.g == null ? '' : ud(e.g)}">${e.g == null ? '' : sg(e.g)}</b><span class="mut sm">${a.ltime(e.t)}<br>${e.s}${e.p ? `，价格 ${e.p}` : ''}</span><span></span></div>`;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function run(h) {
    if (on || busy) return; busy = 1; const go = $('[data-ffgo]', sheet), say = m => { busy = 0; a.busy(false); if (go?.isConnected) { go.disabled = false; go.textContent = '开始快进'; $('#ff-m', sheet).textContent = m; } else if (m) a.toast(m); };
    if (go) { go.disabled = true; go.textContent = '正在准备行情…'; }
    for (let i = 0; i < 80 && (a.beating() || a.busy()); i++) await wait(100); if (a.busy()) return say('还有一笔单子在处理，等一下再试。'); a.busy(true);
    const s = S(), A = s.live, F = s.fu, c = a.coin(), tf = h <= 3 ? 5 : h <= 16 ? 15 : h <= 96 ? 60 : h <= 600 ? 240 : 1440; let R;
    const used = () => [...new Set([...A.orders.map(o => o.c), ...Object.keys(F.pos).map(x => x + '.P'), ...F.orders.map(o => o.c + '.P')])];
    try { await Live.init(); await Live.tickers(); if (used().some(x => !Eng.Q[x]?.last) || !Eng.Q[c]?.last) throw Object.assign(new Error('x'), { code: 'bad_data' }); await Live.candles(c, tf); if (S() !== s) return say('进度刚从另一台设备更新，再点一次。'); const f0 = Eng.tick(A), g0 = Fut.tick(F); f0.forEach(a.noteFill); g0.forEach(a.noteF); a.stamp(1); R = await Tm.begin(h); }
    catch (e) { return say(e?.message === 'ff' || !e?.code ? '历史行情没有读到，检查一下网络再试。' : a.errT(e)); }
    on = true; busy = 0; sheet.close(); const t0 = Eng.now(), e0 = eq(), q0 = Eng.Q[c].last, D = document.createElement('dialog'), nm = c.endsWith('.P') ? `${c.slice(0, -2)}USDT 永续` : `${c}/USDT`, ev = []; let hi = q0, lo = q0, stop = false, fast = false, fund = 0;
    D.id = 'ffd'; D.innerHTML = `<p class="mut sm" id="fd-l">正在快进</p><p class="big" id="fd-t"></p><div class="ffp"><span>${nm}</span><b id="fd-p"></b><b id="fd-c"></b></div><div id="fd-k"></div><div class="prog"><i id="fd-b" style="width:0"></i></div><div class="kv2"><span>总资产</span><b id="fd-e"></b></div><p class="sm" id="fd-v">挂单、止损和强平照常触发。</p><div class="two"><button class="btn ghost" data-s>停在这里</button><button class="btn" data-n>直接看结果</button></div>`;
    document.body.append(D); D.showModal(); D.addEventListener('cancel', e => { e.preventDefault(); stop = true; }); D.onclick = e => { if (e.target.closest('[data-s]')) stop = true; else if (e.target.closest('[data-n]')) fast = true; };
    const paint = () => {
      const q = Eng.Q[c].last, g = q / q0 - 1, e = eq(), w = $('#fd-k', D).clientWidth; $('#fd-t', D).textContent = md(Eng.now()); $('#fd-p', D).textContent = Eng.fmtP(c, q); const z = $('#fd-c', D); z.textContent = pc(g); z.className = ud(g);
      $('#fd-e', D).innerHTML = `${a.U2(e)} USDT <span class="${ud(e - e0)}">${sg(e - e0)}</span>`; const cs = Live.shown(c, tf); if (cs?.length > 1 && w) $('#fd-k', D).innerHTML = kline(cs.slice(-60), { c, w, h: 210, vol: 1, local: 1, lines: [], marks: [] }).svg;
    };
    // 走一个小时：先更新价格，再按这个小时的最高最低价检查挂单、仓位和资金费
    const every = Math.max(1, Math.ceil(h / 240));
    const one = () => {
      const b = R.step([...used(), c]), sb = {}, pb = {}; for (const k in b) if (k.endsWith('.P')) { if (F.pos[k.slice(0, -2)] || F.orders.some(o => o.c === k.slice(0, -2))) pb[k.slice(0, -2)] = [b[k]]; } else sb[k] = [b[k]];
      hi = Math.max(hi, b[c].h); lo = Math.min(lo, b[c].l); const fs = Eng.catchUp(A, sb), ff = Fut.catchUp(F, pb), me = b[c].me; A.at = me; F.at = me;
      for (const f of fs) { a.noteFill(f); ev.push(evS(f)); } for (const f of ff) { a.noteF(f); if (f.k === 'fund') fund += f.pnl; else ev.push(evF(f)); } const n = fs.length + ff.filter(f => f.k !== 'fund').length;
      if (n || R.i % every === 0) a.stamp(n); if (n) a.save(); if (n) { const e = ev[ev.length - 1]; $('#fd-v', D).innerHTML = `<b>${md(e.t)} ${e.n}</b>，${e.s}${e.g == null ? '' : ` <b class="${ud(e.g)}">${sg(e.g)}</b>`}`; if (s.tm.st) stop = true; }
    };
    const total = Math.min(13e3, 1800 + 260 * Math.sqrt(h) * (h < 24 ? 1.4 : 1.6)), b0 = performance.now(); paint(); let bad = false;
    try {
      while (R.i < h && !stop && S() === s) {
        const f = fast ? h : Math.min(h, (performance.now() - b0) / total * h), n = Math.floor(f); let k = 0; while (R.i < n && !stop && k++ < 200) one();
        if (!fast && !stop && h <= 48 && R.i < h && f > R.i) R.peek((f - R.i) * 60); paint(); $('#fd-b', D).style.width = `${(R.i / h * 100).toFixed(1)}%`; await wait(fast ? 0 : 60);
      }
    } catch (e) { bad = true; console.error(e); }
    const n = R.i; R.end(); s.tm.last = h; on = false; a.busy(false); D.close(); D.remove(); if (S() !== s) { a.toast('进度刚从另一台设备更新，这次快进没有算。'); return a.render(); }
    a.stamp(1); a.note('skip', { h: n, want: h, eq0: +e0.toFixed(2), eq: +eq().toFixed(2), n: ev.length, off: Tm.off / Tm.H }); a.save(); a.render(); a.beat(true); if (!n) return a.toast(bad ? '快进出错了，时间没有动。' : '没有快进，时间没有动。');
    const q1 = Eng.Q[c].last, e1 = eq(), g = q1 / q0 - 1;
    a.openSheet(`<h2>过去了 ${dur(n)}</h2><p class="mut sm">${a.ltime(t0)} 到 ${a.ltime(t0 + n * Tm.H)}${n < h ? `，还剩 ${dur(h - n)}没走` : ''}</p>${a.kvs([[`${nm} 现在`, `${Eng.fmtP(c, q1)} <span class="${ud(g)}">${pc(g)}</span>`], ['这段时间最高', Eng.fmtP(c, hi)], ['这段时间最低', Eng.fmtP(c, lo)], ['总资产', `${a.U2(e1)} USDT <span class="${ud(e1 - e0)}">${sg(e1 - e0)}</span>`], ...(Math.abs(fund) > 0.004 ? [['资金费', sg(fund)]] : [])])}
    <h3 class="ffh">发生了什么</h3>${ev.slice(-10).reverse().map(line).join('') || '<p class="mut sm">没有挂单成交，也没有仓位被平掉。</p>'}${ev.length > 10 ? `<p class="mut sm">只列出最近 10 条，一共 ${ev.length} 条，其余在历史成交里。</p>` : ''}
    <button class="btn" data-close>继续</button>${n < h ? `<button class="btn ghost" data-ffrest="${h - n}">走完剩下的 ${dur(h - n)}</button>` : '<button class="btn ghost" data-ff>再快进一次</button>'}`);
  }
  const PR_HOT = () => a.hot();
  // 回到真实时间：手里不能有币、仓位和挂单，不然价格会突然变
  function back(ok) {
    const s = S(), A = s.live, F = s.fu, h = Object.keys(A.hold).filter(c => A.hold[c].q * (Eng.Q[c]?.last || 0) > 1), w = [h.length && `卖掉 ${h.join('、')}`, Object.keys(F.pos).length && '平掉合约仓位', A.orders.length + F.orders.length && '撤掉挂单'].filter(Boolean);
    if (w.length) return a.openSheet(`<h2>先清空手里的仓位</h2><p>回到今天，价格也会变回今天的价格。先${w.join('，')}，再回来点一次。</p><button class="btn" data-close>知道了</button>`);
    if (!ok) return a.openSheet(`<h2>回到今天</h2><p>时间和价格都变回今天。从明天起会换一段新的行情，刚才看到的涨跌不会照样再来。钱、交易记录和毕业进度都保留。</p><button class="btn" data-ffback="1">回到今天</button><button class="btn ghost" data-close>先不回</button>`);
    a.stamp(1); const off = Tm.off, last = s.tm.last; for (const c in A.hold) A.cash += A.hold[c].q * (Eng.Q[c]?.last || 0); A.hold = {}; s.all.forEach(e => { e[0] -= off; }); s.tm = Tm.fresh(s.tm); s.tm.last = last; Tm.use(s.tm); A.at = F.at = Date.now(); for (const c in Eng.Q) delete Eng.Q[c]; a.note('skipback', { off: off / Tm.H }); a.save(); sheet.close(); a.render(); a.beat(true); a.toast('回到今天了。');
  }
  function click(d) {
    if ('ff' in d) open(); else if (d.ffh) { const h = +d.ffh; U = h % 168 === 0 ? 168 : h % 24 === 0 ? 24 : 1; $('#ff-u', sheet).value = U; $('#ff-n', sheet).value = h / U; upd(); } else if ('ffgo' in d) { const h = hours(); if (h >= 1 && h <= Tm.MAXH) run(h); } else if (d.ffrest) { sheet.close(); run(+d.ffrest); } else if ('ffback' in d) back(d.ffback); else return false; return true;
  }
  return { btn, strip, click, dur, get on() { return on; }, ctx: () => Tm.off ? `学生用过“快进”，模拟时间比真实时间快 ${dur(Tm.off / Tm.H)}。` : '' };
};
