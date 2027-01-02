// 规则和算账。只有计算，不碰网络和界面，网页和测试共用。规则和 desk.py 一样，改一处要改两处
const Core = (() => {
  const MS = 864e5, iso = t => new Date(t).toISOString().slice(0, 10), plus = (d, n) => iso(Date.parse(d + 'T00:00:00Z') + n * MS);
  // 日线在世界时 0 点（东京早上 9 点）收盘。today 是“今天该照哪份名单做事”的日期，close 是它依据的那根日线
  const clock = (now = Date.now()) => ({ day: iso(now), close: iso(now - MS) });
  const mean = (K, d, n) => { let s = 0; for (let i = 0; i < n; i++) { const v = K[plus(d, -i)]; if (!v) return NaN; s += v[1]; } return s / n; };
  const gaps = (K, last, n) => { const o = []; for (let i = 0; i < n; i++) { const d = plus(last, -i); if (!K[d]) o.push(d); } return o; };

  // 大头：从 first 起一天天走，收盘高过均线一段就买，低过一段就卖。K = {日期: [最低, 收盘]}
  function big(K, R, last) {
    const b = R.big, ev = []; let on = false, first = R.from < last ? R.from : last;
    for (let d = first; d <= last; d = plus(d, 1)) {
      const c = K[d][1], a = mean(K, d, b.ma);
      if (!on && c > a * (1 + b.band)) { on = true; ev.push([plus(d, 1), '买', c]); } else if (on && c < a * (1 - b.band)) { on = false; ev.push([plus(d, 1), '卖', c]); }
    }
    const c = K[last][1], a = mean(K, last, b.ma), sold = ev.filter(e => e[1] === '卖').pop(), fresh = ev.length && ev[ev.length - 1][0] === plus(last, 1), days = Object.keys(K).filter(d => d <= last);
    const peak = Math.max(b.peak, ...days.map(d => K[d][1])), since = [first, b.lowsFrom, sold ? sold[0] : ''].sort().pop(), lowest = Math.min(c, ...days.filter(d => d >= since).map(d => K[d][0]));
    return { on, events: ev, act: fresh ? ev[ev.length - 1][1] : '不动', close: c, ma: a, buy: a * (1 + b.band), sell: a * (1 - b.band), lows: on ? [] : b.lows.map(x => peak * x).filter(p => !sold || p < sold[2]).map(p => ({ p, hit: lowest <= p })) };
  }
  // need：下一次收盘要高过多少才算开。收盘价自己也算进均线，拆开以后正好等于前 49 天的平均
  const sw = (K, R, last) => { const ma = mean(K, last, R.small.switch), c = K[last][1]; return { on: c > ma, close: c, ma, need: mean(K, last, R.small.switch - 1) }; };

  // 一个币的日线 k = [[时间, 开, 高, 低, 收, 成交额], …]，最后一根是刚收盘的
  const lowLine = (k, R) => Math.min(...k.slice(-R.small.low - 1, -1).map(r => r[3])), nextLow = (k, R) => Math.min(...k.slice(-R.small.low).map(r => r[3]));
  function pick(k, R) {
    const s = R.small; if (k.length < s.high + 1) return null; const z = k[k.length - 1], hi = Math.max(...k.slice(-s.high - 1, -1).map(r => r[2]));
    return z[4] > hi && z[5] >= s.volume ? { p: z[4], hi, low: lowLine(k, R), vol: z[5] } : null;
  }
  const mustSell = (k, R, on) => k.length > R.small.low && (!on || k[k.length - 1][4] < lowLine(k, R));
  // 从买的那天起一天天看，第一次该卖是哪天动手。漏看几天也不会忘
  const dueDay = (k, R, K, from) => { for (let i = 0; i < k.length; i++) { const d = iso(k[i][0]); if (d >= from && mustSell(k.slice(0, i + 1), R, sw(K, R, d).on)) return plus(d, 1); } return ''; };
  const usable = (L, R) => L.filter(x => !x.stockState && !x.rwaInfo && !R.skip.includes(x.symbol));
  // 每个能买卖的币都看一遍。列表里的 24 小时成交额和日线的对不上，拿它先筛会漏币
  const wanted = (L, R) => usable(L, R).filter(x => !x.offline && !x.fullyDelisted);

  // Grok Bot 交来的名单：每一行都是文字，校验码对不上就是抄错了
  const LIST = [['day', 'close', 'btc', 'ma50', 'ma100', 'switch', 'big', 'seen', 'rules', 'read'], ['buy', 'hold', 'wallet']], LIVE = [['at', 'on', 'day', 'btc', 'line', 'switch', 'big', 'seen', 'rules'], ['rows', 'note']];
  async function stamp(o, [head, lists] = LIST) {
    const t = [...head.map(k => String(o[k] ?? '')), ...lists.flatMap(k => (o[k] || []).map(r => r.join(',')))].join('|');
    return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 8);
  }
  const fits = (o, [, lists]) => o.v === 1 && /^\d{4}-\d\d-\d\d$/.test(o.day) && lists.every(k => Array.isArray(o[k]) && o[k].every(r => Array.isArray(r) && r.every(x => typeof x === 'string')));
  // 从一整段消息里找出名单。返回 {list} 或 {err}
  async function readList(text) {
    const t = String(text || '').replace(/[\u201c\u201d\uff02]/g, '"').replace(/\u00a0/g, ' '); let o = null;
    for (let i = t.indexOf('{'); i >= 0 && !o; i = t.indexOf('{', i + 1)) {
      let n = 0, q = false; for (let j = i; j < t.length; j++) { const c = t[j]; if (q) { if (c === '\\') j++; else if (c === '"') q = false; continue; } if (c === '"') q = true; else if (c === '{') n++; else if (c === '}' && !--n) { try { const x = JSON.parse(t.slice(i, j + 1)); if (x && x.day && x.buy) o = x; } catch { } break; } }
    }
    if (!o) return { err: 'none' };
    if (!fits(o, LIST)) return { err: 'shape' }; return await stamp(o) === o.sum ? { list: o } : { err: 'sum', list: o };
  }
  // 开工以后照现在的价看的结果，只留最新的一份。抄错了就当没看到，等下一次
  async function readLive(text) { let o; try { o = JSON.parse(text); } catch { return null; } return o && fits(o, LIVE) && await stamp(o, LIVE) === o.sum ? o : null; }
  const key = (chain, a) => chain + ':' + (String(chain).startsWith('CT_') ? a : a.toLowerCase());
  const coin = r => ({ s: r[0], c: r[1], a: r[2], k: key(r[1], r[2]), p: +r[3], hi: +r[4], low: +r[5], vol: +r[6], level: r[7], tax: r[8], risk: r[9] ? r[9].split('、') : [], warn: r[10] ? r[10].split('、') : [] });

  // 两份名单合在一起，一个币一行，标出哪里对不上
  function merge(grok, mine) {
    const M = new Map(), near = (a, b) => Math.abs(a / b - 1) < .002;
    for (const x of mine || []) M.set(x.k, { ...x, mine: true });
    for (const r of grok ? grok.buy : []) { const g = coin(r), m = M.get(g.k); M.set(g.k, m ? { ...g, ...m, level: g.level, tax: g.tax, risk: g.risk, warn: g.warn, grok: true, same: near(g.p, m.p) } : { ...g, grok: true, mine: false, same: false }); }
    return [...M.values()].sort((a, b) => b.vol - a.vol);
  }
  // 硬规则：有一条就不买。返回原因，没有就是空
  const stopBy = x => x.grok && x.mine === false ? '重算的名单里没有它' : x.grok && x.mine && !x.same ? '价格和重算的对不上' : +x.tax > 0 ? `买卖要扣 ${+(x.tax * 100).toFixed(1)}% 的税` : (x.risk || []).length ? x.risk.join('、') : '';

  // ---- 账本 ---- 一行一笔：{id, at, day, side: 买|卖|转, part: 小头|大头, s, c, a, qty, usdt, src}
  // 自动买卖的程序自己的账 auto-log.json，变成一样的几行。试买卖那次不算
  const bot = L => !L ? [] : [...(L.rows || []).filter(r => r.part === '小头'), ...(L.out ? [{ id: '抽回本金', at: L.out.day + 'T03:00:00.000Z', day: L.out.day, side: '转', part: '小头', s: 'USDT', c: '', a: '', qty: 0, usdt: L.out.usdt, src: '程序' }] : [])];
  function book(rows, price = {}, start = 0) {
    const H = new Map(), done = [], sort = [...rows].filter(r => !r.del).sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0); let cash = start, out = 0;
    for (const r of sort) {
      if (r.part !== '小头') continue; if (r.side === '转') { cash -= r.usdt; out += r.usdt; continue; }
      const k = key(r.c, r.a); let h = H.get(k);
      if (r.side === '买') { if (!h) H.set(k, h = { k, s: r.s, c: r.c, a: r.a, qty: 0, cost: 0, day: r.day, rows: [] }); h.qty += r.qty; h.cost += r.usdt; h.rows.push(r); cash -= r.usdt; }
      else if (h) {
        const part = r.src === '程序' && !r.some ? 1 : Math.min(1, r.qty / h.qty), cost = h.cost * part; cash += r.usdt; h.got = (h.got || 0) + r.usdt; h.gone = (h.gone || 0) + cost; h.qty -= r.qty; h.cost -= cost; h.rows.push(r);
        if (h.qty <= 1e-9 || part > .995) { done.push({ k, s: h.s, c: h.c, a: h.a, from: h.day, to: r.day, cost: h.gone, got: h.got, rows: h.rows }); H.delete(k); }
      }
    }
    const hold = [...H.values()].map(h => ({ ...h, now: price[h.k] ? h.qty * price[h.k] : null })), worth = hold.reduce((s, h) => s + (h.now ?? h.cost), 0);
    return { hold, done, cash, out, pot: cash + worth, worth };
  }
  // 钱包里真实的买卖，一行是 [符号, 链, 合约, 现在多少, 买几次, 买到多少, 花了多少, 卖几次, 卖掉多少, 收到多少, 第一次买, 最后一次买卖]
  const purse = r => ({ s: r[0], c: r[1], a: r[2], k: key(r[1], r[2]), qty: +r[3], nb: +r[4], bq: +r[5], bu: +r[6], ns: +r[7], sq: +r[8], su: +r[9], from: r[10] || r[11] || '' });
  // 拿钱包和账本对一遍。t 是看钱包的时间，那以后记的先不管；read 是真正读到了的链，别的链没看到不等于没有
  // fix：能直接改成真实数字的；gone：钱包里没有的，sure 是以前在钱包里看到过；more：钱包里有、还没记的
  function settle(rows, W, t, skip = [], read = '') {
    const on = String(read).split(','), fix = [], gone = [], more = [], M = new Map(W.map(purse).map(w => [w.k, w])), hold = book(rows).hold, fresh = k => rows.some(r => !r.del && r.c && key(r.c, r.a) === k && Date.parse(r.at) > t - 3e5), off = (a, b, n) => Math.abs(a / b - 1) > n;
    for (const h of hold) {
      if (fresh(h.k) || !on.includes(String(h.c)) || h.rows.some(r => r.ex)) continue; const w = M.get(h.k), r = h.rows[0];
      if (!w || w.qty < h.qty * .02) gone.push({ ...h, sure: !!w || h.rows.some(r => r.src === '钱包'), su: w && h.rows.length === 1 && w.ns ? w.su : 0 });
      else if (h.rows.length === 1 && !w.ns && w.bu > 0 && !off(w.qty, w.bq, .02) && (!w.from || Math.abs(Date.parse(w.from.slice(0, 10)) - Date.parse(h.day)) <= MS) && ['估的', '手填'].includes(r.src) && (off(r.qty, w.bq, .001) || off(r.usdt, w.bu, .001))) fix.push({ ...r, qty: w.bq, usdt: +w.bu.toFixed(4), src: '钱包' });
    }
    for (const w of M.values()) if (!hold.some(h => h.k === w.k) && !skip.includes(w.k) && !fresh(w.k) && w.bu > 0 && w.qty > w.bq * .02) more.push({ ...w, usdt: +(w.bu * Math.min(1, w.qty / w.bq)).toFixed(4) });
    return { fix, gone, more };
  }
  const bigBook = rows => { let qty = 0, cost = 0; for (const r of rows) if (r.part === '大头' && !r.del) { if (r.side === '买') { qty += r.qty; cost += r.usdt; } else if (r.side === '卖') { cost *= Math.max(0, 1 - r.qty / (qty || 1)); qty = Math.max(0, qty - r.qty); } } return { qty, cost }; };
  // 两台设备都写过时合在一起：同一笔取后改的那份
  const join = (a, b) => { const M = new Map(); for (const r of [...a, ...b]) { const o = M.get(r.id); if (!o || (r.u || 0) >= (o.u || 0)) M.set(r.id, r); } return [...M.values()].sort((x, y) => x.at < y.at ? -1 : x.at > y.at ? 1 : x.id < y.id ? -1 : 1); };

  // ---- 写数字 ----
  const num = (x, n = 0) => Number(x).toLocaleString('en-US', { minimumFractionDigits: n, maximumFractionDigits: n });
  const price = x => !isFinite(x) ? '—' : x >= 1000 ? num(x) : x >= 1 ? String(+x.toPrecision(5)) : x >= 1e-4 ? String(+x.toPrecision(4)) : x > 0 ? x.toFixed(Math.min(18, 3 - Math.floor(Math.log10(x)))).replace(/0+$/, '') : '0';
  const money = v => v >= 1e8 ? num(v / 1e8, 1) + ' 亿美元' : v >= 1e4 ? num(v / 1e4) + ' 万美元' : num(v) + ' 美元';
  const u = x => num(x, Math.abs(x) < 1000 && Math.abs(x - Math.round(x)) > .004 ? 2 : 0);
  const qty = x => x >= 1000 ? num(x) : x >= 1 ? String(+x.toFixed(2)) : String(+Number(x).toPrecision(3));
  const date = d => { const [y, m, n] = d.split('-').map(Number); return { y, m, n, md: `${m} 月 ${n} 日`, full: `${y} 年 ${m} 月 ${n} 日` }; };
  const pct = (x, n = 0) => (x > 0 ? '+' : x < 0 ? '−' : '') + num(Math.abs(x) * 100, n) + '%';
  return { iso, plus, clock, mean, gaps, big, sw, pick, lowLine, nextLow, mustSell, dueDay, usable, wanted, LIVE, stamp, readList, readLive, key, coin, merge, stopBy, bot, book, settle, bigBook, join, num, price, money, u, qty, date, pct };
})();
if (typeof module !== 'undefined') module.exports = Core;
