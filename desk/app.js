// 界面。文字都用 textContent 放进去，外面来的内容不会变成网页代码
const R0 = { v: '7', from: '2026-12-31', big: { ma: 100, band: .02, peak: 124659, lows: [.4, .35, .3, .25, .2], lowsFrom: '2027-01-02' }, small: { switch: 50, high: 20, low: 5, volume: 1e5, share: .1, max: 5, double: 2, stop: .5 }, skip: ['USDC', 'USD1', 'U', 'USDF', 'XUSD', 'USDE', 'FRXUSD'] };
const { price, money, u, qty: cnt, num, date, key } = Core, CH = { 56: 'BSC', 1: 'Ethereum', 8453: 'Base', CT_501: 'Solana', CT_784: 'Sui', 42161: 'Arbitrum', 146: 'Sonic', CT_195: 'TRON', 4663: 'Robinhood', 59144: 'Linea' };
const S = { tab: 'today', R: R0, calc: null, step: '', fail: null, got: {}, sync: Book.on ? 'wait' : 'off', demo: null, bn: null, chk: null, open: {} };

function h(tag, a, ...kids) {
  const [t, ...cls] = tag.split('.'), e = document.createElement(t || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const k in a || {}) { const v = a[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v); }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false && k !== '') e.append(k); return e;
}
// iPhone 上点按钮，输入框不会自己失去焦点，页面就不敢更新，所以先让它失去焦点，键盘也跟着收起来
const unfocus = e => { const a = document.activeElement; if (a && a !== e.currentTarget && /^(INPUT|TEXTAREA)$/.test(a.tagName)) a.blur(); };
const btn = (text, go, cls = '', a = {}) => h('button' + (cls ? '.' + cls.split(' ').join('.') : ''), { type: 'button', onclick: e => { unfocus(e); return go(e); }, ...a }, text), link = (text, href, cls = 'a') => h('a.' + cls, { href, target: '_blank', rel: 'noopener noreferrer' }, text);
const cut = a => a.length > 14 ? a.slice(0, 6) + '…' + a.slice(-4) : a, hm = at => /(\d\d?:\d\d)/.exec(at || '')?.[1] || '', nowIso = () => new Date().toISOString(), rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
let toastT; function toast(t) { const e = document.getElementById('toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 2800); }
async function copy(t, said) { try { await navigator.clipboard.writeText(t); toast(said); } catch { sheet('复制下面这段', [h('textarea', { readonly: true, rows: 8, value: t, onfocus: e => e.target.select() })]); } }

// ---- 现在用的这份数据：真的，或者演习 ----
const C = () => S.demo ? S.demo.calc : S.calc, day = () => S.demo ? S.demo.day : Core.clock().day, mine = () => S.demo ? S.demo.rows : Book.data.trades, start = () => S.demo ? 100 : +(Book.data.auto && Book.data.auto.usdt || Book.data.money.small || 100);
// 自动买卖：小头由 Grok Bot 电脑上的程序自己买卖。开关在 auto.json，它的账在 auto-log.json，网页只看，只能停下。mine 是你自己记的，own 是程序做的
const auto = () => { const a = S.demo ? null : Book.data.auto; return a && a.on && a.from <= day() ? a : null; }, own = () => S.demo ? [] : Core.bot(Book.data.ran), rows = () => [...mine(), ...own()], ours = () => new Set(Core.book(own()).hold.map(z => z.k));
const decided = () => S.demo ? S.demo.dec[day()] || {} : Book.data.decide[day()] || {}, grok = () => S.demo ? S.demo.list : S.got.list && S.got.list.day === day() ? S.got.list : null, review = () => S.demo ? S.demo.review : S.got.review && S.got.review.day === day() ? S.got.review : null;
const prices = () => { const o = {}, c = C(); if (c) for (const k in c.px) o[k] = c.px[k]; return o; }, book = () => Core.book(rows(), prices(), start());
const each = b => Math.round(Math.max(1, b.pot * S.R.small.share) * 10) / 10;
// 这个币最近一次点了什么。点过“不买”的，三十天里再上名单也不列出来，除非改了主意
const shunned = k => { if (S.demo) return ''; const L = Book.data.decide, d = Object.keys(L).filter(d => d < day() && d >= Core.plus(day(), -30) && L[d][k]).sort().pop(); return d && L[d][k].d === 'no' ? d : ''; };
function decide(x, d, why = '') { const v = { ...decided(), [x.k]: { s: x.s, d, why, u: Date.now() } }; if (S.demo) S.demo.dec[day()] = v; else Book.mark('decide', v, day()).then(synced); paint(); }
function addRow(r) { const v = { id: rid(), at: S.demo ? day() + 'T01:00:00.000Z' : nowIso(), day: day(), u: Date.now(), ...r }; if (S.demo) S.demo.rows = [...S.demo.rows, v]; else Book.mark('trades', Core.join(mine(), [v])).then(synced); }
// 钱包里真实的买卖：Grok Bot 每天读一次，Claude 评估时也读一次，用新的那份
const tokyo = t => Date.parse(String(t).replace(' ', 'T') + ':00+09:00');
function settled() { const x = (S.demo ? [] : [S.got.list, S.got.account]).filter(x => x && x.wallet && x.read && tokyo(x.at)).sort((a, b) => tokyo(b.at) - tokyo(a.at))[0]; return x ? Core.settle(mine(), x.wallet, tokyo(x.at), Book.data.money.skip || [], x.read) : { fix: [], gone: [], more: [] }; }
function takeWallet() { const f = settled().fix.map(r => ({ ...r, u: Date.now() })); if (f.length) { Book.mark('trades', Core.join(mine(), f)).then(synced); toast(`按钱包改好了 ${f.length} 笔的数字`); } }
const takeNew = w => { const d = w.from.slice(0, 10) || day(); addRow({ side: '买', part: '小头', s: w.s, c: w.c, a: w.a, qty: w.qty, usdt: w.usdt, src: '钱包', day: d, at: (w.from || d + 'T01:00') + ':00.000Z' }); paint(); toast(`${w.s} 记好了`); };
const atDesk = z => { Book.mark('trades', Core.join(mine(), z.rows.map(r => ({ ...r, ex: 1, u: Date.now() })))).then(synced); paint(); toast(`记住了，${z.s} 是在交易所买的`); };
const notMine = w => { Book.mark('money', { ...Book.data.money, skip: [...(Book.data.money.skip || []), w.k], u: Date.now() }).then(synced); paint(); };
const synced = () => { S.sync = !Book.on ? 'off' : Book.left ? 'left' : 'ok'; S.why = Book.last; paint(); };

// ---- 重算 ---- 一天算一次，结果留在本机。Claude 已经把全部的币重算过的话，这里只核对名单里的和手上的，两三秒就好；它没来，或者点了“重新算一遍”，才全部看一遍
// 算法改了就加一，设备上存着的旧结果不再用
const WAY = 3;
async function calc(force) {
  if (S.step) return; const { day: d, close } = Core.clock(), held = Core.book(rows()).hold, want = held.map(x => x.k), old = Book.read('desk-calc'), g = S.got.list, rv = S.got.review, some = !force && rv && rv.day === d && rv.line && new Set([...want, ...(g && g.day === d ? g.buy.map(r => key(r[1], r[2])) : []), ...Object.keys(rv.coins || {})]); S.fail = null;
  // 今天算过的先拿来用；过了一小时，在后台重新算一遍
  if (old && old.day === d && old.v === S.R.v && old.way === WAY && want.every(k => k in old.line)) { S.calc = old; paint(); if (!force && Date.now() - old.at < 36e5) return; }
  const say = t => { S.step = t; if (!S.calc) paint(); };
  try {
    say('正在读比特币的价格'); const first = Core.plus(S.R.from < close ? S.R.from : close, 1 - S.R.big.ma), hint = {}; if (S.got.review?.btc) hint[Core.plus(S.got.review.day, -1)] = { v: +S.got.review.btc, by: 'Claude' };
    const { K, src } = await Net.btc(first, close, hint); say('正在读钱包里的币'); const L = await Net.list(), by = new Map(Core.usable(L, S.R).map(x => [key(x.chainId, x.contractAddress), x])), list = Core.wanted(L, S.R).filter(x => !some || some.has(key(x.chainId, x.contractAddress))); for (const k of want) if (by.has(k) && !list.includes(by.get(k))) list.push(by.get(k));
    const ks = {}, lost = []; let n = 0; await Net.pool(list, 16, async x => { const k = key(x.chainId, x.contractAddress); try { ks[k] = await Net.candles(x); } catch { lost.push(x.symbol); } if (++n % 8 === 0) say(`正在一个个算，${n} / ${list.length}`); });
    if (!some && lost.length > list.length * .05) throw Object.assign(new Error(), { code: 'coins', n: lost.length }); S.calc = result({ d, close, K, src, list, ks, held, lost, seen: some ? +(g && g.day === d && g.seen || 0) : list.length }); Book.write('desk-calc', S.calc);
  } catch (e) { S.fail = e; } S.step = ''; paint();
}
// held：手上的币和买的日子
function result({ d, close, K, src, list, ks, held, lost = [], seen }) {
  const R = S.R, since = new Map(held.map(x => [x.k, x.day])), sw = Core.sw(K, R, close), B = Core.big(K, R, close), picks = [], line = {}, px = {}, info = {};
  for (const x of list) {
    const k = key(x.chainId, x.contractAddress), c = (ks[k] || []).filter(r => r[0] <= Date.parse(close + 'T00:00:00Z')); if (!c.length) continue; const z = c[c.length - 1], fresh = z[0] === Date.parse(close + 'T00:00:00Z'), mine = since.get(k), p = fresh && !(mine < d) && Core.pick(c, R), due = mine ? Core.dueDay(c, R, K, mine) : '';
    if (p) picks.push({ k, s: x.symbol, c: String(x.chainId), a: x.contractAddress, p: p.p, hi: p.hi, low: p.low, vol: p.vol });
    if (p || mine) { line[k] = { close: z[4], low: Core.lowLine(c, R), next: Core.nextLow(c, R), sell: !fresh || !!due, due, gone: !fresh }; px[k] = +x.price || z[4]; info[k] = { dec: x.decimals }; }
  }
  // 手上的币：币安不再更新价格，就当下架，要卖；只是这次没读到，就先不下结论
  for (const k of since.keys()) if (!(k in line)) { const x = list.find(y => key(y.chainId, y.contractAddress) === k); line[k] = x && lost.includes(x.symbol) ? { lost: true, sell: !sw.on } : { gone: true, sell: true }; }
  picks.sort((a, b) => b.vol - a.vol); return { v: R.v, way: WAY, at: Date.now(), day: d, close, src, seen, lost, sw, big: B, picks, line, px, info };
}

// ---- 同步 ----
// 别的设备上以前点过什么，一天读一次
async function older() { const d = Core.clock().day; if (S.old === d) return; S.old = d; try { await Book.history(); } catch { S.old = ''; } }
async function pull() { if (!Book.on) { S.sync = 'off'; return paint(); } const had = !!review(), was = called(); S.sync = 'wait'; paint(); try { const O = older(); S.got = { ...await Book.pull(Core.clock().day) }; await O; if (S.asked && !had && review() || COMING.includes(was) && called() === 'done') toast(`Claude ${Book.data.bell && Book.data.bell.want === '复盘' ? '复盘' : '评估'}完了`); S.got.live = S.got.live ? await Core.readLive(S.got.live) : null; const L = S.got.list && await Core.readList(S.got.list); S.got.listErr = L && L.err; S.got.list = L && L.list || null; takeWallet(); await Book.push(); S.sync = Book.left ? 'left' : 'ok'; S.why = Book.last; } catch (e) { S.sync = 'bad'; S.why = e.code; } paint(); }
const WHY = { offline: '没连上网，等一下会自动再试', key: '钥匙过期或者被作废了，去设置里换一把', readonly: '这把钥匙不能写记录本，去设置里换一把', missing: '找不到记录本，钥匙可能没选对仓库', busy: 'GitHub 说太频繁了，过一会儿再试', conflict: '两台设备同时在改，过一会儿再试', server: 'GitHub 出了点问题，过一会儿再试' };

// ---- 开工 ---- 三步，一步等一步：Grok Bot 挑，Claude 评估，给建议。怎么叫醒他们，见 book.js 的 ring
const at = t => new Date(t + 324e5).toISOString().slice(0, 16).replace('T', ' '), since = t => (at(t).slice(0, 10) === at(Date.now()).slice(0, 10) ? '' : date(at(t).slice(0, 10)).md + ' ') + at(t).slice(11), working = () => !S.demo && Book.data.work && Book.data.work.on ? Book.data.work : null, COMING = ['wait', 'here'];
// 这次开工走到哪了：wait 等 Grok Bot，here 等 Claude，done 有建议了，late 都没来。点完开工马上又停下的，半小时里也照样等结果
function flow() {
  const w = working(), b = S.demo ? null : Book.data.bell, on = w ? w.at : b && b.want === '开工' && b.on && Date.now() - b.u < 18e5 ? b.on : ''; if (!on) return null;
  const mine = x => x && x.on === on ? x : null, L = mine(S.got.live), rv = mine(S.got.review), wait = Math.max(0, Math.round((Date.now() - Date.parse(on)) / 1000)); if (S.flow !== on) { S.flow = on; S.sawLive = 0; } if (L && !S.sawLive) S.sawLive = Date.now();
  return { on, L, rv, wait, slow: wait > 150, state: rv ? 'done' : L ? Date.now() - S.sawLive > 3e5 ? 'late' : 'here' : wait > 420 ? 'late' : 'wait' };
}
const wrote = () => Book.data.bell && Book.data.bell.want === '复盘' ? S.got.recap : S.got.review;  // 叫 Claude 做的那件事，写在哪
// 单独叫 Claude 的时候走到哪一步：wait 在路上，here 来了，done 做完了，late 没听到。空的是没叫过
function called() {
  const b = Book.data.bell, ago = b && !S.demo ? Date.now() - b.u : 1 / 0, f = wrote(); if (!(ago < 216e5)) return ''; if (b.want === '开工') return flow()?.state || '';
  return f && tokyo(f.at) >= b.u - 6e4 ? 'done' : 'bell' in Book.data.dirty ? 'wait' : !Book.data.rang ? 'late' : S.got.here ? ago < 36e5 ? 'here' : 'late' : ago < 9e5 ? 'wait' : 'late';
}
function call(want, on) { if (S.demo) return toast('演习里 Claude 已经评估好了，点“看 Claude 的评估”'); if (!Book.on) return talk(want); S.got.here = false; Book.mark('bell', { v: 1, want, at: nowIso(), u: Date.now(), ...(on ? { on } : {}) }).then(synced); paint(); }
function turn(on) { const t = nowIso().slice(0, 19) + 'Z'; Book.mark('hold', { on, at: t }).then(synced); toast(on ? '开工了，正在叫 Grok Bot' : '停下了'); if (on) call('开工', t); else paint(); }
const lateLine = () => h('div', {}, 'Claude 没听到。', btn('复制一句话，去讨论串叫它', () => talk(Book.data.bell.want), 'link'));
function claudeLine() {
  const k = called(); if (!k || k === 'done' || Book.data.bell.want === '开工') return null; return k === 'late' ? lateLine() : h('div', {}, k === 'here' ? 'Claude 来了，正在看。' : '叫了 Claude，一般一分钟左右。');
}
const waited = f => `正在叫它，等了 ${f.wait} 秒，一般一分钟左右`;
function track(f) {
  const n = f.L ? 2 : 1, off = 'bell' in Book.data.dirty || 'hold' in Book.data.dirty, row = (i, name, text) => h('li' + (i < n ? '.done' : i === n ? '.now' : ''), {}, h('b', {}, name), h('span', { id: i === 1 && !f.L && !off && !f.slow && 'wait' }, text));
  return [h('ol.flow', {}, row(1, 'Grok Bot 挑币', f.L ? `${hm(f.L.at)} 看了 ${f.L.seen} 个币${f.L.by === 'Claude' ? '，它没来，是 Claude 替它看的' : ''}` : off ? '还没连上网，连上会自动再叫' : f.state === 'late' ? '没来' : f.slow ? '它没来，Claude 正在替它挑' : waited(f)), row(2, 'Claude 评估', f.L ? f.state === 'late' ? '没来' : '正在看，一般半分钟' : '等 Grok Bot 交了就开始'), row(3, '购买建议', '评估完就写在最上面')), f.state === 'late' && lateLine()];
}
function bench(f) {
  const w = working(), going = f && f.state !== 'done', L = w && f ? f.L : null, asleep = L && Date.now() - tokyo(L.at) > 24e5;
  return h('div.bench' + (w ? '' : '.off'), {}, h('div.between', {}, w ? h('b.lit', {}, `开工中，${since(Date.parse(w.at))} 开始`) : h('b', {}, 'Grok Bot 和 Claude 停着'), w ? btn('停下', () => turn(false), 'small') : btn('开工', () => turn(true), 'blue')),
    !w && !f && h('div.mute', {}, '每天早上 9 点多会自己做一遍。别的时间想一起看，点开工。'), going && track(f), claudeLine(), L && L.note.map(n => h('div.say', {}, n[0])),
    !going && f && h('div.mute', {}, `${f.L && f.L.by === 'Claude' ? 'Grok Bot 没来，Claude' : 'Grok Bot'} ${hm(f.L ? f.L.at : f.rv.at)} 看了 ${f.L ? f.L.seen : ''} 个币，Claude ${hm(f.rv.at)} 评估完。` + (!w ? '' : asleep ? `后来没再看，它的电脑多半睡着了。打开 Grok Bot，它就接着看。` : '还在看，有新情况会写在这里。')));
}

// ---- 今天 ---- 一句结论，加上要你动手的。不买的、不能买的、买好的币，都不再列出来
const morning = t => { const h = new Date(t + 324e5).getUTCHours(); return h >= 9 && h < 12; };  // 新的币只在东京早上 9 点到中午买
// 小头的开关：网页算好了用网页的，还没算好就先用 Claude 或者 Grok Bot 写的
const gate = (c, g, rv) => c ? c.sw : rv && rv.line ? { on: rv.switch === '开', close: +rv.btc, need: +rv.line } : g ? { on: g.switch === '开', close: +g.btc, need: 0 } : null;
const bar = (px, need, from) => h('div.gate', {}, h('div.bar', { 'aria-hidden': 'true' }, h('i'), h('i.on'), h('i.mark'), h('i.dot', { style: `left:${Math.max(4, Math.min(96, 62 + (px / need - 1) * 260))}%` })), h('div.between', {}, h('span', {}, `比特币${from} `, h('b', {}, num(px))), h('span.blue', {}, '要到 ', h('b', {}, num(need)))));
// 程序今天做了什么，[结论, 补充]。没有动过、也没有事，就是空的
function ran(rv) {
  const g = Book.data.ran || {}, T = (g.days || {})[day()] || {}, L = own().filter(r => r.day === day() && r.side !== '转'), by = s => L.filter(r => r.side === s), n = X => X.map(r => r.s).join('、'), buy = by('买'), sell = by('卖').filter(r => !r.lost), lost = L.filter(r => r.lost);
  return T.stuck ? [`${T.stuck.join('、')} 没卖掉`, '要你动手：打开币安 App 的 Agentic Wallet，自己把它卖成 USDT。'] : g.out && g.out.day === day() ? ['小头翻倍了', `打开币安 App 的 Agentic Wallet，把本金 ${u(g.out.usdt)} USDT 转回你的币安账户，只做这一次。`]
    : g.half === day() ? ['小头先停', '只剩一半了，照规则不再买新的。'] : L.length ? [[sell.length && `卖了 ${n(sell)}`, buy.length && `买了 ${n(buy)}`, lost.length && `${n(lost)} 记成卖掉了`].filter(Boolean).join('，'), (sell.length || buy.length ? '程序自己做好的。' : '') + lost.map(r => `${r.s} ${r.why}。`).join('') + (sell.length ? `卖掉的收回 ${u(sell.reduce((s, r) => s + r.usdt, 0))} USDT。` : '') + (buy.length ? `新买的每个花了 ${u(buy[0].usdt)} USDT。` : '')]
    : !T.buy && rv && (rv.knock || []).length > 3 ? ['程序还没动', '打开 Grok Bot，发一句“开工”，它就接着做。'] : null;
}
function today() {
  const A = auto(), did = A && ran(review()), bot = A ? ours() : new Set(), c = C(), b = book(), g = grok(), rv = review(), D = decided(), R = S.R, E = date(day()), sw = gate(c, g, rv), off = sw && !sw.on, late = !S.demo && !morning(Date.now()), f = flow(), has = k => b.hold.find(z => z.k === k), old = k => { const z = has(k); return z && z.day < day(); };
  const all = (c ? Core.merge(g, c.picks) : g ? Core.merge(g, null).map(x => ({ ...x, mine: null })) : []).filter(x => !old(x.k)), W = settled(), lost = W.gone, mark = k => c ? c.line[k] : rv && rv.hold && rv.hold[k], sells = b.hold.filter(z => !bot.has(z.k) && mark(z.k) && mark(z.k).sell && z.day < day()).map(z => lost.find(y => y.k === z.k) || z); W.gone = lost.filter(z => !sells.includes(z));
  const amt = Math.min(each(b), Math.floor(b.cash * 10) / 10), broke = !A && b.pot <= start() * R.small.stop, poor = amt < 1, room0 = R.small.max - b.hold.length + sells.length; let room = room0, rank = 0;
  for (const x of all) {
    if (c && x.mine === false && c.lost.includes(x.s)) x.mine = null; const q = rv && rv.coins && rv.coins[x.k], d = D[x.k]; x.q = q; x.no = d ? d.d === 'no' && day() : shunned(x.k); x.bad = Core.stopBy(x) || (q && q.verdict === 'no' ? q.short.replace(/^别买：/, '') : ''); x.own = has(x.k);
    const go = d && d.d === 'buy'; if (!x.own && !x.bad) x.next = ++rank > room0;
    x.st = A ? 'auto' : x.own ? 'own' : x.bad ? 'bad' : x.no ? 'no' : broke ? 'stop' : late && !go ? 'late' : poor ? 'poor' : room-- > 0 ? go ? 'buy' : 'ask' : 'full';
  }
  const is = s => all.filter(x => x.st === s), ask = is('ask').length, buy = is('buy').length, own = is('own'), bad = is('bad').length, twice = !A && !b.out && b.pot >= start() * R.small.double && !S.demo, act = c && c.big.act !== '不动' ? c.big.act : '';
  // 翻倍那天现钱不够，就从今天还没卖过的币里各卖一样多的比例。多卖 2% 抵掉手续费
  const left = b.hold.filter(z => z.now && !z.rows.some(r => r.side === '卖' && r.day === day())), part = twice && b.cash < start() ? Math.min(1, (start() - b.cash) * 1.02 / left.reduce((s, z) => s + z.now, 0)) : 0, cut1 = part ? left.map(z => ({ ...z, qty: +(z.qty * part).toPrecision(4) })) : [];
  // Claude 还没评估完，先不把币列出来
  const ago = x => Date.now() - tokyo(x.at), a = rv && rv.advice, run = f && COMING.includes(f.state) && (off || !rv || !(ask + buy)), wait = S.demo || off || !ask ? '' : rv ? a && a.do === '等' && ago(rv) < 9e5 ? a.say : '' : run ? '三步走完，建议就写在这里。' : COMING.includes(called()) || g && ago(g) < 6e5 ? `Claude 正在评估今天的 ${ask} 个币，一般一两分钟。` : Book.on && !g && Date.now() % 864e5 < 15e5 ? 'Grok Bot 还没交今天的名单，一般 9:05 来，接着 Claude 评估。' : ''; S.hold = !!wait;
  const live = !S.demo && S.got.live && S.got.live.day === day() ? S.got.live : null, px = live ? +live.btc : sw && sw.close, need = sw && sw.need || live && +live.line, more = need / px - 1, names = own.map(x => x.s).join('、'), then = a && a.do === '不买' && !morning(tokyo(a.at)) && !S.demo ? a : null;
  const [head, why] = !sw ? S.fail ? ['今天没算出来', lostWhy()] : ['正在看今天能不能买', S.step ? S.step + '，大约二十秒。' : '']
    : sells.length ? [`先卖 ${sells.length} 个`, ask + buy ? '卖好以后，再看新的。' : '']
    : act ? [`大头今天要${act}`, !off && ask + buy ? `小头还有 ${ask + buy} 个币，在下面。` : '']
    : did ? did
    : run ? ['正在看', '三步走完，建议就写在这里。']
    : off ? ['今天不买', !need ? '比特币收在开关线下面，小头不能买。' : live && live.switch === '开' ? `比特币 ${hm(live.at)} 站上开关线了。早上 9 点收盘还在上面，小头才能买。` : `比特币${more > .005 ? `要再涨 ${num(more * 100)}%` : '还差一点点'}，在早上 9 点收到 ${num(need)} 以上，小头才能买。`]
    : A ? a ? [a.title, a.say] : ['正在看今天能不能买', 'Claude 查完，程序自己买，不用你动手。']
    : wait ? ['先等一下', wait]
    : ask ? [`${ask} 个币等你决定`, (rv ? `Claude 查过了${bad ? `，拦下 ${bad} 个不能买的` : ''}。` : '') + `每个买 ${u(amt)} USDT，中午前买好。`]
    : buy ? [`去买 ${buy} 个`, '买好一个，就点一次“买好了，记下来”。']
    : own.length ? ['今天做完了', `买好了 ${names}，在“手上”能看到。${then ? then.say : ''}`]
    : broke ? ['小头先停', ''] : then ? [then.title, then.say] : is('late').length ? ['今天不再买了', '过了中午就不追了，明天早上 9 点以后再看。']
    : poor ? ['今天不买', '小头的现钱用完了，等卖掉一个再买。'] : is('full').length ? ['今天不买', `手上已经有 ${b.hold.length} 个，满了。`] : all.length ? ['今天不买', '挑出来的都不买，明天早上 9 点以后再看。']
    : ['今天不买', `${c && c.seen ? `看了 ${c.seen} 个币，` : ''}没有一个创 20 天新高。这很正常。`];
  const rest = sw && !off && !wait && !A ? all.filter(x => !['ask', 'buy', 'own'].includes(x.st)) : [], diff = g && c && !off && !A ? all.filter(x => x.grok && x.mine === false || !x.grok && x.mine && !x.own || x.grok && x.mine && !x.same).length : 0, chat = Book.data.money.claude;
  const small = [S.got.listErr === 'sum' && !S.demo && 'Grok Bot 的名单抄错了数字，这次没用它的。', diff && `Grok Bot 交的和网页重算的有 ${diff} 处不一样，照重算的来。`, c && !off && c.lost.length && `${c.lost.join('、')} 没读到，先不算。`, sw && !c && S.fail && '网页这次没连上行情，上面照 Claude 和 Grok Bot 写的。'].filter(Boolean);
  return [h('div.main', {},
    h('header', {}, h('div.mute', {}, S.demo || !rv || !sw ? `${E.full}，按早上 9 点的收盘算` : `${E.md}，Claude ${hm(rv.at)} 的建议`), h('h1', {}, head), why && h('div.why', {}, why), head === '今天不买' && off && need && bar(px, need, live ? ` ${hm(live.at)}` : '早上收在')),
    !S.demo && Book.on && bench(f),
    !S.demo && !Book.on && h('div.tip', {}, h('div', {}, '还没接上记录本，现在记的只留在这台设备上。'), btn('去接上', () => go('set'), 'small')),
    !S.demo && Book.on && ['bad', 'left'].includes(S.sync) && h('div.tip', {}, h('div', {}, WHY[S.why] || '还有记录没存上去，会自动再试。'), ['key', 'readonly', 'missing'].includes(S.why) ? btn('去设置', () => go('set'), 'small') : btn('再试一次', pull, 'small')),
    A && Book.data.ran && Book.data.ran.wallet && Book.data.ran.wallet.err && h('div.tip', {}, h('div', {}, '小钱包没连上，程序动不了。跟 Grok Bot 说“连小钱包”，重新连一次。')),
    W.more.length + W.gone.length > 0 && h('div.tip.list', {}, h('b', {}, W.more.length || W.gone.some(z => z.sure) ? '钱包里有买卖还没记' : '钱包和记录不一样'), W.more.map(w => h('div.line', {}, h('span', {}, `买了 ${w.s}，花了 ${u(w.usdt)} USDT，现在有 ${cnt(w.qty)} 个`), h('div.links', {}, btn('记下来', () => takeNew(w), 'small'), btn('不是小头买的', () => notMine(w), 'link')))), W.gone.map(z => h('div.line', {}, h('span', {}, z.sure ? `${z.s} 已经不在钱包里了` + (z.su ? `，卖了 ${u(z.su)} USDT` : '') : `钱包里没看到 ${z.s}`), h('div.links', {}, btn(z.sure ? '记下来' : '卖掉了，记下来', () => sellSheet(z, z.su), 'small'), !z.sure && btn('在交易所买的', () => atDesk(z), 'link'))))),
    act && h('div.box.' + (act === '买' ? 'blue' : 'red'), {}, h('b', {}, act === '买' ? '把大头剩下的钱全部买成比特币' : '把大头的比特币全部卖成 USDT'), h('div', {}, act === '买' ? '先撤掉没成交的低买单，中午前做完。' : '中午前做完。卖完的钱要是比之前最多的时候还多，多出来的拿走一半。')),
    sells.length > 0 && h('div.box.red', {}, h('b', {}, off ? '比特币收在开关线下面，小头手上的全部卖掉' : '到了要卖的时候，今天中午前卖掉'), sells.map(z => { const l = mark(z.k); return h('div.line', {}, h('span', {}, `${z.s}，${cnt(z.qty)} 个${lost.includes(z) ? '，钱包里好像已经没有了' : l.gone ? '，被币安下架了' : l.due && l.due < day() ? `，${date(l.due).md}就该卖了` : off ? '' : '，跌破卖出线'}`), btn('卖好了，记下来', () => sellSheet(z, z.su), 'white')); })),
    twice && h('div.box.blue', {}, h('b', {}, `小头到 ${u(b.pot)} 了，翻倍了`), h('div', {}, `今天把本金 ${u(start())} USDT 转去大头，只做这一次。` + (cut1.length ? `现钱只有 ${u(b.cash)}，先从每个币里卖掉一点凑够。` : '')), cut1.length ? cut1.map(z => h('div.line', {}, h('span', {}, `${z.s} 卖 ${cnt(z.qty)} 个`), btn('卖好了，记下来', () => sellSheet(z), 'white'))) : btn('转好了', () => { addRow({ side: '转', part: '小头', s: 'USDT', c: '', a: '', qty: 0, usdt: start(), src: '手填' }); paint(); }, 'white')),
    broke && sw && !off && h('div.box.red', {}, h('b', {}, `小头只剩 ${u(b.pot)}，先停`), h('div', {}, '照规则不再买新的，也不补钱。叫 Claude 复盘，再决定要不要继续。')),
    !S.demo && sw && !off && !rv && !wait && ask > 0 && h('div.tip', {}, h('div', {}, 'Claude 还没评估，先叫它看一遍再买。'), btn('请 Claude 评估', () => call('评估'), 'small')),
    sw && !off && ask + buy > 0 && h('div.slips', {}, all.filter(x => x.st === 'buy' || x.st === 'ask' && !wait).map(x => slip(x, amt))),
    rest.length > 0 && h('div.rest', {}, btn(S.open.rest ? '收起来' : `没列出来的 ${rest.length} 个，为什么`, () => { S.open.rest = !S.open.rest; paint(); }, 'link', { 'aria-expanded': String(!!S.open.rest) }), S.open.rest && rest.map(x => h('div.between.row', {}, h('span', {}, h('b', {}, x.s), `，${{ bad: x.bad, no: x.no === day() ? '你点了不买' : `${date(x.no || day()).md}你点过不买`, stop: '小头先停了', late: '过了中午，不追了', poor: '现钱不够了', full: `手上最多 ${R.small.max} 个，轮不到它` }[x.st]}`), x.st === 'no' ? btn('改主意', () => decide(x, ''), 'link') : x.st === 'late' && btn('买过了，记下来', () => buySheet(x, amt), 'link')))),
    small.length > 0 && h('div.mute', {}, small.join('')),
    !S.demo && h('div.links.end', {}, /^https:\/\/claude\.ai\//.test(chat || '') && link('去和 Claude 聊', chat, 'a.more'), !S.step && btn(c || sw ? '重新算一遍' : '再算一次', () => { pull(); calc(true); }, 'link')))];
}
const lostWhy = () => { const e = S.fail || {}; return e.code === 'btc' ? `缺比特币 ${e.days.slice(-2).map(d => date(d).md).join('、')}的收盘价。刚过 9 点时，存档可能还没更新，过一会儿再算。` : e.code === 'coins' ? `有 ${e.n} 个币没读到，不敢随便给结果。过一会儿再算。` : '没连上币安的公开行情。检查网络以后再算一次。'; };
// 一个等你决定的币，或者决定了要买的币。点“不买”就不再显示
function slip(x, amt) {
  const q = x.q, id = x.k, more = S.open[id], pts = q ? [...(q.what ? [['这是什么币', q.what]] : []), ...q.points, ...(q.news ? [['有没有坏消息', q.news]] : [])] : [], where = CH[x.c] || x.c;
  const say = q ? q.short + '。' : x.level ? x.level === '没查到' ? '程序没查到安全报告，先别买，叫 Claude 看看。' : `程序查过：没有税，没有风险${x.warn.length ? '。提醒：' + x.warn.join('、') : '，也没有提醒'}。` : '还没查安全。先叫 Claude 评估，再决定买不买。';
  return h('article.slip', { 'aria-label': x.s }, h('div.name', {}, h('h2', {}, x.s), h('span.mute', {}, where)),
    x.st === 'buy' ? [h('div', {}, +x.c === 56 || S.demo ? `打开币安钱包，粘贴合约地址搜它，用 ${u(amt)} USDT 买，中午前买好。` + (S.demo ? '' : '钱包里要留一点 BNB 付手续费。') : `它在 ${where} 链上。打开币安的“行情”，点 Alpha，找到 ${x.s}，核对合约地址，选“即时”，用 ${u(amt)} USDT 买，中午前买好。`),
      btn('复制合约地址 ' + cut(x.a), () => copy(x.a, `已复制 ${x.s} 的合约地址`), 'out'), h('div.two', {}, btn('买好了，记下来', () => buySheet(x, amt), 'blue'), btn('改主意', () => decide(x, ''), 'line'))]
    : [h('div', {}, `收盘 ${price(x.p)}，高过前 ${S.R.small.high} 天最高的 ${price(x.hi)}，成交 ${money(x.vol)}。`), h('div', {}, say), x.next && h('div.mute', {}, '前面空出一个名额，轮到它了。'), x.mine && !x.grok && grok() && h('div.mute', {}, 'Grok Bot 没挑它，是重算出来的。'),
      pts.length > 0 && btn(more ? '收起评估' : '看 Claude 的评估', () => { S.open[id] = !more; paint(); }, 'link', { 'aria-expanded': String(!!more) }), more && h('dl', {}, pts.map(p => [h('dt', {}, p[0]), h('dd', {}, p[1])])),
      h('div.two', {}, btn(`买 ${u(amt)} USDT`, () => decide(x, 'buy'), 'blue'), btn('不买', () => { decide(x, 'no'); toast(`不买 ${x.s}，不再显示了`); }, 'line'))]);
}
// 门铃没挂上的时候用的老办法：复制一句话，去讨论串发
function talk(want) {
  const c = C(), E = date(day()), names = (c ? c.picks : (grok() ? grok().buy : []).map(r => ({ s: r[0], a: r[2] }))).map(x => `${x.s}（${x.a}）`).join('，'), t = want !== '复盘' ? `评估今天的名单，${E.md}：${names || '今天没有挑到币'}。评估完写进记录本，再用大白话告诉我每个币能不能买。做法在记录本的 desk/README.md。` : '复盘：读记录本里的买卖记录，看看每一笔做得对不对、照规则会怎样，写进记录本，再用大白话讲给我听。做法在记录本的 desk/README.md。', url = Book.data.money.claude;
  S.asked = Date.now(); copy(t, '已复制，去 Claude 的对话里粘贴发送'); if (/^https:\/\/claude\.ai\//.test(url || '')) sheet('发给 Claude', [h('p', {}, '话已经复制好了。打开项目的对话，粘贴，发送。过几分钟回来，Claude 写好以后，这里会自己更新。'), h('div.quote', {}, t), h('div.two', {}, link('打开 Claude', url, 'btn.blue'), btn('关掉', shut, 'line'))]);
}

// ---- 弹出的小窗 ----
function sheet(title, kids) { const d = document.getElementById('sheet'); d.replaceChildren(h('div.sheet', {}, h('div.between', {}, h('h2', {}, title), btn('关闭', shut, 'link')), kids)); if (!d.open) d.showModal(); return d; } const shut = () => { const d = document.getElementById('sheet'); if (d.open) d.close(); };
const field = (label, a, more) => { const i = h('input', { inputmode: 'decimal', autocomplete: 'off', ...a }); return { el: h('label.field', {}, h('span', {}, label), h('div.in', {}, i, more)), get v() { return +String(i.value).replace(/[,，\s]/g, ''); }, set v(x) { i.value = x; }, i }; };
function buySheet(x, amt) {
  const p = x.p, w = Book.data.money, can = S.demo || Net.canRead(x.c, w), note = h('div.note', { role: 'status' }), cost = field('花了多少 USDT', { value: u(amt) }), qty = field('买到多少个，不填就先估一个', { placeholder: '大约 ' + num(amt / p * .99, amt / p < 100 ? 2 : 0) }, can && btn('从钱包读', read, 'small')); let sure = 0;
  async function read() { note.textContent = '正在看你的钱包…'; try { const q = S.demo ? +(cost.v / p * .99).toPrecision(7) : await Net.balance(x.c, x.a, w, C()?.info[x.k]?.dec); if (!q) { note.textContent = '钱包里还没看到它。刚买的话，等半分钟再点一次。'; return; } if (!qty.i.value.trim()) qty.v = q; note.textContent = `钱包里有 ${cnt(q)} 个。`; } catch { note.textContent = '这次没读到钱包。数量可以不填，先估一个。'; } }
  function save() {
    const est = !qty.i.value.trim(), q = est ? cost.v / p * .99 : qty.v; if (!(cost.v > 0) || !(q > 0)) { note.textContent = '先填花了多少 USDT。'; return; } const r = cost.v / q / p;
    if (!est && (r > 1.3 || r < .7) && !sure++) { note.textContent = `算下来一个 ${price(cost.v / q)}，和收盘价 ${price(p)} 差很多。数量对吗？对的话再点一次。`; return; }
    addRow({ side: '买', part: '小头', s: x.s, c: x.c, a: x.a, qty: +q.toPrecision(10), usdt: cost.v, src: est ? '估的' : '手填', p }); shut(); paint(); toast(`${x.s} 记好了`);
  }
  sheet(`${x.s} 买好了`, [cost.el, qty.el, note, h('div.two', {}, btn('记下来', save, 'blue'), btn('还没买', shut, 'line')), h('p.mute', {}, S.demo ? '演习：不用真的去买。点“从钱包读”，会按那天的价格填好。' : can ? '在钱包买的，明天早上 Grok Bot 读过钱包以后，会自动换成真实的数字。在交易所买的，照币安里写的填。' : Net.auto(x.c) ? `在设置里填一次${x.c === 'CT_501' ? ' Solana ' : '钱包'}地址，以后会自动换成真实的数字，不用你抄。` : `${CH[x.c] || x.c} 上的币，网页读不到你的钱包。两个数字都照币安里写的填，以后不会自动改。`)]); if (can && !S.demo) read();
}
function sellSheet(z, su) {
  const c = C(), p = c && c.line[z.k] && c.line[z.k].close || 0, got = field('收到多少 USDT', { value: su ? su.toFixed(2) : '', placeholder: p ? '大约 ' + u(z.qty * p * .99) : '' }, S.demo && btn('按那天的价填', () => { got.v = (z.qty * p * .99).toFixed(2); }, 'small')), qty = field('卖了多少个', { value: String(z.qty) }), note = h('div.note', { role: 'status' }); let sure = 0;
  sheet(`${z.s} 卖好了`, [got.el, qty.el, note, h('div.two', {}, btn('记下来', () => { if (!(got.v >= 0) || got.i.value.trim() === '' || !(qty.v > 0)) { note.textContent = '先填收到多少 USDT。'; return; } const r = p ? got.v / (qty.v * p) : 1; if ((r > 1.4 || r < .6) && !sure++) { note.textContent = '和昨天的收盘价差很多。数字对吗？对的话再点一次。'; return; } addRow({ side: '卖', part: '小头', s: z.s, c: z.c, a: z.a, qty: Math.min(qty.v, z.qty), usdt: got.v, src: su ? '钱包' : '手填', p }); shut(); paint(); toast(`${z.s} 记好了`); }, 'blue'), btn('还没卖', shut, 'line'))]);
}
function rowSheet(r) {
  const cost = field(r.side === '买' ? '花了多少 USDT' : '收到多少 USDT', { value: String(r.usdt) }), qty = field('多少个 ' + r.s, { value: String(+(+r.qty).toPrecision(10)) }), set = o => () => { const v = { ...r, ...(o || { usdt: cost.v, qty: qty.v, src: '改过' }), u: Date.now() }; if (!o && (!(v.usdt >= 0) || !(v.qty >= 0))) return; if (S.demo) S.demo.rows = Core.join(S.demo.rows, [v]); else Book.mark('trades', Core.join(mine(), [v])).then(synced); shut(); paint(); };
  sheet(`改这一笔：${date(r.day).md}${r.side} ${r.s}`, [cost.el, r.side !== '转' && qty.el, h('div.two', {}, btn('改好了', set(null), 'blue'), btn('删掉这一笔', set({ del: 1 }), 'line'))]);
}

// ---- 手上的币 ----
function hold() {
  const c = C(), b = book(), A = S.demo ? null : S.bn ? { btc: coinOf(S.bn.coins, 'BTC'), usdt: coinOf(S.bn.coins, 'USDT'), by: '币安，刚刚读的' } : S.got.account && S.got.account.seen ? { btc: +S.got.account.btc, usdt: +S.got.account.usdt, by: `Claude ${date(S.got.account.seen.slice(0, 10)).md}从币安读的` } : null, skip = Book.data.money.skip || [], B = c && c.big, sw = gate(c, grok(), review()), px = sw ? sw.close : 0, on = auto(), bot = on ? ours() : new Set(), sign = !S.demo && Book.data.auto && 'on' in Book.data.auto && Book.data.auto;
  return [h('div.main.wide', {}, h('header', {}, h('h1', {}, b.hold.length ? `小头手上有 ${b.hold.length} 个` : '小头手上没有币'), h('div.why', {}, b.hold.length || b.done.length ? `小头现在 ${u(b.pot)} USDT，开始时 ${u(start())}，最多同时放 ${S.R.small.max} 个。` + (b.out ? `已经把 ${u(b.out)} 转去大头。` : '') : on ? '程序买了以后，这里看得到。' : '买了以后在“今天”那页记下来，这里会每天看要不要卖。')),
    b.hold.length > 0 && h('div.list', {}, b.hold.map(z => { const l = c && c.line[z.k], r = z.now == null ? null : z.now / z.cost - 1; return h('div.item', {}, h('div', {}, h('b.big', {}, z.s), h('div.mute', {}, `${date(z.day).md}花 ${u(z.cost)} 买的，${cnt(z.qty)} 个`), l && !l.gone && h('div.mute', {}, l.lost ? '这次没读到价格，过一会儿再算一次' : l.sell ? bot.has(z.k) ? '今天要卖，程序自己卖' : '今天要卖' : `收盘跌破 ${price(l.next)} 就卖，这条线每天会变`), l && l.gone && h('div.red', {}, '被币安下架，没有新价格了，今天就卖' + (bot.has(z.k) ? '，程序自己卖' : ''))), h('div.right', {}, r != null && h('b.' + (r >= 0 ? 'blue' : 'red'), {}, `现在值 ${u(z.now)}`), l && l.sell && !bot.has(z.k) ? btn('卖好了，记下来', () => sellSheet(z), 'redb small') : S.chk && S.chk[z.k] ? h('small.mute', {}, S.chk[z.k]) : null)); }), !S.demo && b.hold.some(z => Net.canRead(z.c, Book.data.money)) && btn('和钱包对一下', checkWallet, 'link')),
    !S.demo && skip.length > 0 && h('div.between', {}, h('span.mute', {}, `钱包里有 ${skip.length} 个币，你说过不是小头买的`), btn('重新问我', () => { Book.mark('money', { ...Book.data.money, skip: [], u: Date.now() }).then(synced); go('today'); }, 'link')),
    sign && h('section', {}, h('h3', {}, `自动买卖：${sign.on ? '开着' : '停了'}`), h('div.mute', {}, sign.on ? '程序每天早上自己买卖小头，你不用动手。' : '程序不买也不卖。手上的币，要你自己在币安 App 的 Agentic Wallet 里卖。'), btn(sign.on ? '停下' : '重新打开', () => turnAuto(!sign.on), 'out')),
    sw && sw.need > 0 && h('section', {}, h('h3', {}, `小头的开关：${sw.on ? '开着，能买' : '关着，不能买'}`), bar(sw.close, sw.need, '早上收在')),
    h('section', {}, h('h3', {}, '大头：比特币'), A ? h('div', {}, `${+A.btc.toFixed(8)} 个，约 ${u(A.btc * px)} USDT`, h('span.mute', {}, `（${A.by}）`)) : h('div.mute', {}, S.demo ? '演习只练小头。' : '接上币安只读钥匙，这里会显示你有多少。'),
      B && h('div.mute', {}, B.on ? `收盘跌破 ${num(B.sell)} 全部卖掉。` : `收盘高过 ${num(B.buy)}，撤掉低买单，剩下的钱全部买进。`)),
    B && B.lows.length > 0 && h('section', {}, h('h3', {}, '比特币的低买价位'), h('div.mute', {}, '每一档用大头的五分之一，自己在币安现货挂限价买单。'), B.lows.map((l, i) => { const on = S.bn && S.bn.orders.some(o => Math.abs(o.p / l.p - 1) < .01); return h('div.between.row', {}, h('b', {}, num(l.p)), h('span.mute', {}, l.hit ? '已经到过这个价' : !S.bn ? '' : on ? '单子挂着' : '还没挂')); })))];
}
function turnAuto(on) {
  sheet(on ? '重新打开自动买卖？' : '停下自动买卖？', [h('p', {}, on ? '程序会接着照规则，用小钱包里的钱买卖，每天早上一次。' : '程序马上停手，不买也不卖。手上的币不会动，要卖得你自己去卖。'), h('div.two', {}, btn(on ? '打开' : '停下', () => { Book.mark('auto', { ...Book.data.auto, on, u: Date.now() }).then(synced); shut(); paint(); toast(on ? '打开了' : '停下了'); }, on ? 'blue' : 'redb'), btn('先不动', shut, 'line'))]);
}
const coinOf = (L, s) => (L.find(x => x[0] === s) || [0, 0])[1];
async function checkWallet() { S.chk = {}; toast('正在看你的钱包…'); const pouch = Book.data.ran && Book.data.ran.wallet, O = ours(); for (const z of book().hold) if (Net.canRead(z.c, O.has(z.k) ? { wallet: pouch.address } : Book.data.money)) try { const q = await Net.balance(z.c, z.a, O.has(z.k) ? { wallet: pouch.address } : Book.data.money, C()?.info[z.k]?.dec ?? null); S.chk[z.k] = Math.abs(q / z.qty - 1) < .02 ? '和钱包一样' : `钱包里是 ${cnt(q)} 个`; } catch { S.chk[z.k] = '没读到钱包'; } paint(); }

// ---- 记录和复盘 ----
function log() {
  const b = book(), rc = S.demo ? S.demo.recap() : S.got.recap, all = [...rows()].filter(r => !r.del).sort((x, y) => x.at < y.at ? 1 : -1), win = b.done.filter(d => d.got > d.cost).length, sum = b.done.reduce((s, d) => s + d.got - d.cost, 0), D = S.demo ? S.demo.dec : Book.data.decide, fate = rc && rc.skips || {}, skip = Object.keys(D).sort().reverse().flatMap(d => Object.keys(D[d]).filter(k => D[d][k].d === 'no' && fate[k + '|' + d]).map(k => ({ ...D[d][k], k, day: d })));
  return [h('div.main.wide', {}, h('header', {}, h('h1', {}, b.done.length ? sum >= 0 ? `卖掉 ${b.done.length} 个，赚了 ${u(sum)}` : `卖掉 ${b.done.length} 个，亏了 ${u(-sum)}` : '还没有卖掉的币'), h('div.why', {}, b.done.length ? `${win} 个赚，${b.done.length - win} 个亏。照规则做，多数会亏一点，靠少数大赚的补回来。` : '买和卖都记下来以后，这里会算每一笔，Claude 也会来复盘。')),
    rc && h('section', {}, h('h3', {}, 'Claude 的复盘' + (rc.day && !S.demo ? `，${date(rc.day).md}` : '')), rc.bars && h('div.bars', {}, rc.bars.map((x, i) => h('div', {}, h('div.between', {}, h('span', {}, x[0]), h('b', {}, `${u(x[1])} 变 ${u(x[2])}`)), h('div.track', {}, h('div' + (i ? '.mine' : ''), { style: `width:${Math.max(1, Math.min(100, x[2] / Math.max(...rc.bars.map(y => y[2]), 1) * 100))}%` }))))), (rc.say || []).map(t => h('p', {}, t))),
    b.done.length > 0 && h('section', {}, h('h3', {}, '每一笔的结果'), b.done.slice().reverse().map(d => h('div.item', {}, h('div', {}, h('b.big', {}, d.s), h('div.mute', {}, `${date(d.from).md}买，${date(d.to).md}卖`), rc && rc.notes && rc.notes[d.k + '|' + d.from] && h('div', {}, rc.notes[d.k + '|' + d.from])), h('b.' + (d.got >= d.cost ? 'blue' : 'red'), {}, `${u(d.cost)} 变 ${u(d.got)}`)))),
    skip.length > 0 && h('section', {}, h('h3', {}, '你没买的，后来怎样'), h('div.mute', {}, '拿过去 20 个月试算，凭感觉划掉一半的币，十次有九次比全买差。'), skip.map(v => h('div.between.row', {}, h('span', {}, `${v.s}，${date(v.day).md}`), h('span.mute', {}, fate[v.k + '|' + v.day])))),
    !S.demo && (Book.data.bell && Book.data.bell.want === '复盘' && COMING.includes(called()) ? claudeLine() : btn('请 Claude 复盘', () => call('复盘'), 'out')),
    all.length > 0 && h('section', {}, h('h3', {}, '流水'), all.map(r => h('div.between.row', {}, h('span', {}, `${date(r.day).md}${r.part === '大头' ? '大头' : ''}${r.side} ${r.s}`, h('small.mute', {}, `　${r.lost ? '照现价估的' : { 估的: '数量是估的', 币安: '从币安读的', 钱包: '从钱包读的', 程序: '程序自己做的' }[r.src] || ''}`)), h('span', {}, `${u(r.usdt)} USDT　`, r.src !== '程序' && btn('改', () => rowSheet(r), 'link')))))) ];
}
