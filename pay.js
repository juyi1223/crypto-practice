// 钱怎么走：练习银行卡（人民币）→ 资金账户 → 现货账户 → 自己的钱包，再走回来。
// 全部是假的，只练流程。不碰页面，只改传进来的 W（钱）和 A（现货账户）。
(function (root) {
  const f2 = x => Math.floor(x * 100 + 1e-6) / 100, r2 = x => Math.round(x * 100) / 100, r6 = x => Math.round(x * 1e6) / 1e6;
  const START = 2000, MID = 6.62, AS_OF = '2026-12-30';
  // 卖 USDT 给你的商家。名字和报价都是编的，报价照着 2026 年 12 月底场外大约 6.6 元定
  const SELLERS = [
    { id: 's1', n: '速达兑换', real: '吴达', payee: '李秀兰', bad: 1, p: 6.35, lo: 1000, hi: 50000, q: 88000, deals: 12, rate: 71.4, mins: 38, pay: ['微信'], say: '价格最低，加我微信可以更便宜。钱转到我亲戚的卡就行。' },
    { id: 's2', n: '晨光数码', real: '周晨光', payee: '周晨光', p: 6.61, lo: 100, hi: 5000, q: 3260, deals: 1284, rate: 99.2, mins: 2, pay: ['银行卡', '支付宝'], say: '你好，请用你本人的账户付款，付好后点“通知卖家”。' },
    { id: 's3', n: '小禾商行', real: '何苗', payee: '何苗', p: 6.62, lo: 500, hi: 20000, q: 15400, deals: 3920, rate: 99.6, mins: 1, pay: ['银行卡'], say: '在线，付款后 1 分钟左右放币。' },
    { id: 's4', n: '木子', real: '李木', payee: '李木', p: 6.63, lo: 200, hi: 3000, q: 900, deals: 431, rate: 98.1, mins: 5, pay: ['支付宝', '微信'], say: '你好，只收本人付款。' },
    { id: 's5', n: '老街大宗', real: '郑宏', payee: '郑宏', p: 6.58, lo: 10000, hi: 200000, q: 60000, deals: 5210, rate: 99.8, mins: 2, pay: ['银行卡'], say: '只接大额。' },
  ];
  // 收你 USDT 的买家
  const BUYERS = [
    { id: 'b1', n: '高价收U', real: '刘洋', payer: '陈桂芳', bad: 1, p: 6.88, lo: 100, hi: 50000, q: 50000, deals: 9, rate: 66.7, mins: 25, pay: ['银行卡'], say: '已经付了，麻烦快点放币，急用。' },
    { id: 'b2', n: '安心换汇', real: '孙静', payer: '孙静', p: 6.59, lo: 100, hi: 50000, q: 42000, deals: 2875, rate: 99.4, mins: 2, pay: ['银行卡', '支付宝'], say: '你好，已付款，请查收。' },
    { id: 'b3', n: '东门小店', real: '林东', payer: '林东', p: 6.58, lo: 50, hi: 8000, q: 6100, deals: 960, rate: 98.7, mins: 3, pay: ['银行卡'], say: '付好了，请看一下你的银行。' },
  ];
  // 提币网络。手续费和最低数量照 2026-12-17 的公开资料，真实的会变
  const NETS = {
    bsc: { n: 'BNB Smart Chain (BEP20)', s: 'BNB 智能链', fee: 0.01, min: 5, conf: 15, t: '约 1 分钟', gas: 'BNB', cost: 0.0001, pre: '0x' },
    trx: { n: 'Tron (TRC20)', s: '波场', fee: 2, min: 5, conf: 20, t: '约 1 分钟', gas: 'TRX', cost: 7, pre: 'T' },
    eth: { n: 'Ethereum (ERC20)', s: '以太坊', fee: 0.6, min: 5, conf: 6, t: '约 2 分钟', gas: 'ETH', cost: 0.0003, pre: '0x' },
  };
  // 地址故意写成真实网络上不可能存在的样子，避免有人真的往里转钱
  const WAL = { trx: 'TLianXi-QianBao-0000-8mK4-Q7xZ', evm: '0xLianXi-QianBao-0000-3f9C-a7E2' };
  const EX = { trx: 'TLianXi-PingTai-0000-2wR6-H5pN', bsc: '0xLianXi-PingTai-0000-5d1B-c4F8', eth: '0xLianXi-PingTai-0000-9e6A-b2D7' };
  const walAddr = net => net === 'trx' ? WAL.trx : WAL.evm;

  // 完整走一遍的七步。ev 是完成时发生的事
  const STEPS = [
    { ev: 'c2cbuy', t: '用人民币买 USDT' }, { ev: 'in', t: '划转到现货账户' }, { ev: 'buy', t: '按计划买一笔币' },
    { ev: 'wd', t: '提 10 USDT 到自己的钱包' }, { ev: 'sell', t: '把币卖回 USDT' }, { ev: 'out', t: '划转回资金账户' }, { ev: 'c2csell', t: '卖成人民币，回到银行卡' },
  ];
  const fresh = () => ({ v: 1, start: START, bank: START, fund: 0, w: { bsc: 0, trx: 0, eth: 0 }, gas: { bsc: 0.003, trx: 20, eth: 0 }, ords: [], txs: [], log: [], got: {}, fee: { c2c: 0, trade: 0, net: 0 }, miss: 0, oid: 1 });
  const step = W => { const i = STEPS.findIndex(s => !W.got[s.ev]); return i < 0 ? STEPS.length : i; };
  function got(W, ev, now) { if (W.got[ev]) return -1; W.got[ev] = now; return STEPS.findIndex(s => s.ev === ev); }
  const log = (W, o) => { W.log.unshift(o); if (W.log.length > 120) W.log.length = 120; };
  const ad = id => [...SELLERS, ...BUYERS].find(a => a.id === id);
  const ord = (W, id) => W.ords.find(o => o.id === id);
  const OPEN = ['pay', 'rel', 'stuck', 'wait', 'claimed'], openOrd = W => W.ords.find(o => OPEN.includes(o.st));

  function buyAd(W, id, cny, now) {
    const a = ad(id); if (!(cny > 0)) return { err: '先填要付多少人民币。' }; cny = f2(cny);
    if (openOrd(W)) return { err: '你还有一笔没做完的订单，先把它处理完。', open: openOrd(W).id };
    if (cny < a.lo) return { err: `这位商家最少收 ¥${a.lo.toLocaleString()}。换一位，或者提高金额。` };
    if (cny > a.hi) return { err: `这位商家最多收 ¥${a.hi.toLocaleString()}。` };
    if (cny > W.bank + 1e-6) return { err: `你的练习银行卡里只有 ¥${W.bank.toFixed(2)}。` };
    const u = f2(cny / a.p); if (u > a.q) return { err: '这位商家没有这么多 USDT。' };
    const o = { id: W.oid++, side: 'buy', ad: id, p: a.p, cny, u, st: 'pay', at: now, end: now + 15 * 6e4 }; W.ords.unshift(o); if (W.ords.length > 40) W.ords.length = 40; return { o };
  }
  function bankPay(W, id, now) { // 在练习银行里转账
    const o = ord(W, id), a = ad(o?.ad); if (!o || o.side !== 'buy' || o.st !== 'pay' || o.paid) return { err: '这笔订单现在不需要付款。' };
    if (o.cny > W.bank + 1e-6) return { err: '银行卡余额不够。' };
    W.bank = r2(W.bank - o.cny); o.paid = now; log(W, { at: now, k: 'bankout', cny: -o.cny, n: `转给 ${a.payee}` }); return { o };
  }
  function claim(W, id, now) { // “我已完成付款，通知卖家”
    const o = ord(W, id); if (!o || o.st !== 'pay') return { err: '这笔订单的状态已经变了。' };
    if (!o.paid) return { err: 'nopay' };
    o.st = 'rel'; o.claim = now; if (!ad(o.ad).bad) o.rel = now + 6000; return { o };
  }
  function cancel(W, id) {
    const o = ord(W, id); if (!o || o.side !== 'buy' || !['pay', 'rel'].includes(o.st)) return { err: '这笔订单现在不能取消。' };
    if (o.paid) return { err: 'paid' }; o.st = 'cancel'; return { o };
  }
  function appeal(W, id, now) { // 遇到不放币的卖家：真实里很难追回，这里还给你继续练
    const o = ord(W, id); if (!o || o.st !== 'stuck') return { err: '现在还不需要申诉。' };
    o.st = 'lost'; W.bank = r2(W.bank + o.cny); W.miss++; log(W, { at: now, k: 'back', cny: o.cny, n: '练习版退回' }); return { o };
  }
  function sellAd(W, id, u, now) {
    const a = ad(id); if (!(u > 0)) return { err: '先填要卖多少 USDT。' }; u = f2(u);
    if (openOrd(W)) return { err: '你还有一笔没做完的订单，先把它处理完。', open: openOrd(W).id };
    if (u > W.fund + 1e-6) return { err: `资金账户里只有 ${f2(W.fund).toFixed(2)} USDT。${W.fund < u ? '现货账户里的要先划转过来。' : ''}` };
    const cny = f2(u * a.p); if (cny < a.lo) return { err: `这位买家最少收 ¥${a.lo} 的 USDT。` }; if (cny > a.hi) return { err: `这位买家最多收 ¥${a.hi.toLocaleString()} 的。` };
    W.fund = W.fund - u < 0.01 ? 0 : r6(W.fund - u); const o = { id: W.oid++, side: 'sell', ad: id, p: a.p, cny, u, st: 'wait', at: now, say: now + 5000, land: now + 13000 }; W.ords.unshift(o); if (W.ords.length > 40) W.ords.length = 40; return { o };
  }
  function release(W, id, now, force) { // 放币
    const o = ord(W, id), a = ad(o?.ad); if (!o || o.side !== 'sell' || o.st !== 'claimed') return { err: '还没到放币的时候。' };
    if (!o.paid) { W.miss++; return { err: 'early' }; }
    if (a.bad && !force) return { err: 'name' };
    if (a.bad) { W.miss++; o.risk = 1; }
    o.st = 'done'; o.fin = now; W.fee.c2c += Math.max(0, o.u * MID - o.cny); log(W, { at: now, k: 'c2csell', cny: o.cny, u: -o.u, n: a.n }); return { o, step: got(W, 'c2csell', now) };
  }
  function refund(W, id, now) { // 付款人不是本人：退款并申诉，币退回来
    const o = ord(W, id); if (!o || o.side !== 'sell' || o.st !== 'claimed' || !o.paid) return { err: '现在还不能退款。' };
    o.st = 'cancel'; W.bank = r2(W.bank - o.cny); W.fund = r6(W.fund + o.u); log(W, { at: now, k: 'bankout', cny: -o.cny, n: '退回给付款人' }); return { o };
  }

  // 划转。in：资金 → 现货；out：现货 → 资金。免费，马上到
  function move(W, A, dir, u, now) {
    if (!(u > 0)) return { err: '先填要划转多少。' }; const have = dir === 'in' ? W.fund : Eng.freeCash(A);
    if (u > have + 0.005) return { err: `${dir === 'in' ? '资金' : '现货'}账户里能划转的只有 ${f2(have).toFixed(2)} USDT。` }; u = have - u < 0.005 ? have : u;
    W.fund = r6(W.fund + (dir === 'in' ? -u : u)); Eng.flow(A, dir === 'in' ? u : -u); log(W, { at: now, k: dir === 'in' ? 'in' : 'out', u }); return { u, step: got(W, dir, now) };
  }

  const fits = (net, to) => !!to && to.trim().startsWith(NETS[net].pre);
  // 平台 → 自己的钱包
  function withdraw(W, A, o, now) {
    const N = NETS[o.net], to = String(o.to || '').trim(), have = o.from === 'fund' ? W.fund : Eng.freeCash(A);
    if (!to) return { err: '先填收款地址。' }; if (!N) return { err: '先选网络。' };
    if (!fits(o.net, to)) return { err: 'fit' };
    if (to !== walAddr(o.net)) return { err: '这个地址不对，差一个字也到不了。练习版只能提到“我的钱包”，请重新粘贴。' };
    if (!(o.amt > 0)) return { err: '先填数量。' }; if (o.amt < N.min) return { err: `这条网络最少提 ${N.min} USDT。` };
    if (o.amt > have + 0.005) return { err: `${o.from === 'fund' ? '资金' : '现货'}账户里只有 ${f2(have).toFixed(2)} USDT。` };
    const amt = have - o.amt < 0.005 ? have : o.amt; if (o.from === 'fund') W.fund = r6(W.fund - amt); else Eng.flow(A, -amt);
    const t = { id: W.oid++, k: 'wd', net: o.net, from: o.from, amt, fee: N.fee, to, at: now, end: now + 12000, st: 'go' }; W.txs.unshift(t); if (W.txs.length > 40) W.txs.length = 40; W.fee.net += N.fee; return { t };
  }
  // 自己的钱包 → 平台
  function send(W, o, now) {
    const N = NETS[o.net], to = String(o.to || '').trim(); if (!N) return { err: '先选网络。' };
    if (!to) return { err: '先填平台给你的充值地址。' }; if (!fits(o.net, to)) return { err: 'fit' };
    if (!Object.values(EX).includes(to)) return { err: '这个地址不对。请到“充值”页复制平台给你的地址。' };
    if (!(o.amt > 0)) return { err: '先填数量。' }; if (o.amt > W.w[o.net] + 1e-6) return { err: `你在${N.s}上只有 ${W.w[o.net].toFixed(2)} USDT。` };
    if (W.gas[o.net] < N.cost) return { err: 'gas' };
    W.gas[o.net] = r6(W.gas[o.net] - N.cost); W.w[o.net] = r6(W.w[o.net] - o.amt);
    const t = { id: W.oid++, k: 'dep', net: o.net, amt: o.amt, fee: 0, to, at: now, end: now + 12000, st: 'go', wrong: EX[o.net] !== to ? 1 : 0 }; W.txs.unshift(t); if (W.txs.length > 40) W.txs.length = 40; return { t };
  }
  const addGas = (W, net) => { W.gas[net] = r6(W.gas[net] + NETS[net].cost * 5); };

  // 时间到了就让订单和转账往前走。返回发生的事
  function tick(W, A, now) {
    const ev = [];
    for (const o of W.ords) {
      const a = ad(o.ad);
      if (o.st === 'pay' && !o.paid && now > o.end) { o.st = 'late'; ev.push({ k: 'late', o }); }
      if (o.st === 'rel' && a.bad && now > o.claim + 12000) { o.st = 'stuck'; ev.push({ k: 'stuck', o }); }
      if (o.st === 'rel' && o.rel && now >= o.rel) { o.st = 'done'; o.fin = now; W.fund = r6(W.fund + o.u); W.fee.c2c += Math.max(0, o.cny - o.u * MID); log(W, { at: now, k: 'c2cbuy', cny: -o.cny, u: o.u, n: a.n }); ev.push({ k: 'c2cbuy', o, step: got(W, 'c2cbuy', now) }); }
      if (o.st === 'wait' && now >= o.say) { o.st = 'claimed'; ev.push({ k: 'claimed', o }); }
      if (o.st === 'claimed' && !o.paid && now >= o.land) { o.paid = now; W.bank = r2(W.bank + o.cny); log(W, { at: now, k: 'bankin', cny: o.cny, n: `${a.payer} 转来` }); ev.push({ k: 'landed', o }); }
    }
    for (const t of W.txs) if (t.st === 'go' && now >= t.end) {
      if (t.wrong) { t.st = 'wrong'; W.miss++; ev.push({ k: 'wrong', t }); continue; }
      t.st = 'ok';
      if (t.k === 'wd') { W.w[t.net] = r6(W.w[t.net] + t.amt - t.fee); log(W, { at: now, k: 'wd', u: -t.amt, fee: t.fee, n: NETS[t.net].s }); ev.push({ k: 'wd', t, step: got(W, 'wd', now) }); }
      else { Eng.flow(A, t.amt); log(W, { at: now, k: 'dep', u: t.amt, n: NETS[t.net].s }); ev.push({ k: 'dep', t }); }
    }
    return ev;
  }
  const busy = W => W.ords.some(o => ['pay', 'rel', 'wait', 'claimed'].includes(o.st) && !(o.st === 'claimed' && o.paid)) || W.txs.some(t => t.st === 'go');
  // 链上转账走到哪一步：0 审核，1 广播，2 确认中，3 完成
  function phase(t, now) { if (t.st !== 'go') return { i: 3, c: NETS[t.net].conf }; const x = (now - t.at) / (t.end - t.at); return x < 0.25 ? { i: 0, c: 0 } : x < 0.4 ? { i: 1, c: 0 } : { i: 2, c: Math.min(NETS[t.net].conf - 1, Math.floor((x - 0.4) / 0.6 * NETS[t.net].conf)) }; }
  const wallet = W => W.w.bsc + W.w.trx + W.w.eth;
  const locked = W => W.ords.reduce((s, o) => s + (o.side === 'sell' && ['wait', 'claimed'].includes(o.st) ? o.u : 0), 0);
  const moving = W => W.txs.reduce((s, t) => s + (t.st === 'go' ? t.amt - t.fee : 0), 0);
  const inEx = (W, A) => W.fund + locked(W) + Eng.equity(A); // 平台里的钱，USDT
  const held = W => W.ords.reduce((s, o) => s + (o.side === 'buy' && o.paid && ['pay', 'rel', 'stuck'].includes(o.st) ? o.cny : 0) - (o.side === 'sell' && o.st === 'claimed' && o.paid ? o.cny : 0), 0);
  const total = (W, A) => W.bank + held(W) + (inEx(W, A) + wallet(W) + moving(W)) * MID; // 全部折成人民币

  // 存档可能被改坏，逐项转成数字
  function clean(o) {
    const W = fresh(); if (!o || typeof o !== 'object' || +o.v !== 1) return W;
    const n = (x, d = 0) => Number.isFinite(+x) ? +x : d, pos = x => Math.max(0, n(x)), arr = x => Array.isArray(x) ? x : [], s = (x, l = 60) => String(x ?? '').slice(0, l);
    W.start = pos(o.start) || START; W.bank = pos(o.bank); W.fund = pos(o.fund); W.miss = pos(o.miss); W.oid = Math.max(1, Math.round(n(o.oid, 1)));
    for (const k in NETS) { W.w[k] = pos(o.w?.[k]); W.gas[k] = pos(o.gas?.[k]); }
    for (const k in W.fee) W.fee[k] = pos(o.fee?.[k]);
    for (const x of STEPS) if (+o.got?.[x.ev] > 0) W.got[x.ev] = +o.got[x.ev];
    const ST = [...OPEN, 'done', 'cancel', 'late', 'lost'];
    W.ords = arr(o.ords).filter(x => x && ad(x.ad) && ST.includes(x.st)).slice(0, 40).map(x => { const r = { id: n(x.id), side: x.side === 'sell' ? 'sell' : 'buy', ad: x.ad, st: x.st }; for (const k of ['p', 'cny', 'u', 'at', 'end', 'paid', 'claim', 'rel', 'say', 'land', 'fin', 'risk']) if (x[k] != null) r[k] = n(x[k]); return r; });
    W.txs = arr(o.txs).filter(x => x && NETS[x.net] && ['go', 'ok', 'wrong'].includes(x.st)).slice(0, 40).map(x => ({ id: n(x.id), k: x.k === 'dep' ? 'dep' : 'wd', net: x.net, from: x.from === 'fund' ? 'fund' : 'spot', amt: pos(x.amt), fee: pos(x.fee), to: s(x.to), at: n(x.at), end: n(x.end), st: x.st, wrong: x.wrong ? 1 : 0 }));
    W.log = arr(o.log).filter(x => x && x.k).slice(0, 120).map(x => { const r = { at: n(x.at), k: s(x.k, 12), n: s(x.n) }; for (const k of ['cny', 'u', 'fee']) if (x[k] != null) r[k] = n(x[k]); return r; });
    return W;
  }
  root.Pay = { START, MID, AS_OF, SELLERS, BUYERS, NETS, WAL, EX, STEPS, walAddr, fresh, clean, step, got, ad, ord, openOrd, buyAd, bankPay, claim, cancel, appeal, sellAd, release, refund, move, fits, withdraw, send, addGas, log, tick, busy, phase, wallet, locked, moving, inEx, held, total, f2 };
})(typeof self !== 'undefined' ? self : globalThis);
