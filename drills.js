// 跟我做：每一课都是在真的页面上一步一步操作。el 是要点的地方，ok 满足就自动往下走
// in：这一步要在哪个弹窗里做，弹窗关了就退回到指定的步骤。info：只看，点“知道了”。diff：显示刚才哪些数字变了
const DRILLS = a => {
  const { Eng, Pay, $, num, n0, n2, yuan, U2, sheet, go, render, advance, plan } = a;
  const w = () => a.S().w, L = () => a.S().live, H = () => a.S().acct, G = () => a.S().g, b = () => G().b, F = () => a.F(), V = () => a.V();
  const q = s => sheet.open && $(s, sheet), val = s => num($(s)?.value), put = (s, v) => { const x = $(s); if (!x) return; x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); };
  const free = () => Eng.freeCash(L()), ord = side => w().ords.find(o => o.id >= b().oid && o.side === side), tx = () => w().txs.find(t => t.id >= b().oid), coin = () => Object.keys(L().hold)[0], mine = () => L().hold[b().c];
  const fine = o => o && !['cancel', 'late', 'lost'].includes(o.st), base = () => { b().oid = w().oid; b().log = L().log.length; };
  const home = { p: 'home' };
  // 当前行情的下单计划，几课共用
  const bought = () => L().log.length > b().log && L().log[0].side === 'buy';

  const d1 = { id: 'd1', t: '付款，用人民币买 USDT', s2: '找商家，用银行付钱，等他放币', goal: '用银行卡里的人民币买到 USDT', solo: 1,
    need: () => w().bank < 100 ? 'd4' : Pay.openOrd(w()) ? 'order' : '', set: base,
    end: ['你把人民币直接转给了卖家，平台没有碰这笔钱。', '平台只做一件事：先锁住卖家的 USDT，等他确认收到钱，再放给你。', '所以付款发生在银行里，不在平台里。'],
    s: [
      { ...home, el: '.map', info: 1, bt: '开始', h: '钱现在全在银行卡里', w: () => `银行卡 ${yuan(w().bank)}，平台里没有能用的 USDT。这一课，你来把人民币变成 USDT。` },
      { ...home, el: '.sc a[href="#c2c"]', h: '点“C2C 买币”', w: 'C2C 就是人和人直接买卖。你要找一个手里有 USDT 的人，付人民币给他。', ok: () => V() === 'c2c', set: () => { a.C().side = 'buy'; a.C().zone = 'pick'; } },
      { id: 'pick', p: 'c2c', el: '[data-ad=s2]', h: '选“晨光数码”，点“购买”', w: '看三样：1,284 单，完成率 99.2%，限额包含你的金额。最上面那家更便宜，但完成率只有 71.4%，先别碰。', ok: () => q('[data-ago=s2],[data-ago=s3],[data-ago=s4]'), bad: () => q('[data-ago]') && ['这一家先不选', '关掉，换成“晨光数码”。', '关掉', () => sheet.close()], set: () => { a.C().side = 'buy'; a.C().zone = 'pick'; return 1; } },
      { p: 'c2c', in: ['[data-ago]', 'pick'], el: '[data-aall]', h: '点“全部”', w: '把银行卡里的钱全部填进去。下面会显示能换到多少 USDT。', ok: () => val('#a-v') > 0 },
      { p: 'c2c', in: ['[data-ago]', 'pick'], el: '[data-ago]', h: '点“下单”', w: '还没有付钱。下单只是告诉平台：我要买，请先把他的 USDT 锁住。', ok: () => fine(ord('buy')) },
      { p: 'order', bk: [() => !fine(ord('buy')), 'pick'], el: '.steps li', info: 1, h: () => `平台锁住了卖家的 ${U2(ord('buy').u)} USDT`, w: '他拿不走，你也还没拿到。你的人民币一分没动。锁住以后，你才可以放心付钱。' },
      { id: 'pay', p: 'order', bk: [() => !fine(ord('buy')), 'pick'], el: '[data-pay]', h: '点“打开练习银行，去付款”', w: '平台里没有付款功能。真实里，你要退出平台，打开自己的银行 App 转账。', ok: () => q('[data-bank]') || ord('buy')?.paid },
      { p: 'order', in: ['[data-bank]', 'pay'], skip: () => ord('buy')?.paid, el: '.kvs', info: 1, h: '先对名字', w: () => `收款人是${Pay.ad(ord('buy').ad).payee}，订单上的卖家实名也是${Pay.ad(ord('buy').ad).real}。名字一样，才可以付。` },
      { p: 'order', in: ['[data-bank]', 'pay'], el: '[data-bank="1"]', h: '点“名字一样，确认转账”', w: '点下去，人民币就从你的银行卡到了卖家的银行卡。', ok: () => ord('buy')?.paid },
      { p: 'order', diff: 1, info: 1, h: '人民币付出去了', w: '钱已经在卖家的银行卡里。这时你两边都是空的，靠的就是平台那把锁。' },
      { p: 'order', el: '[data-claim]', h: '点“我已完成付款，通知卖家”', w: '平台看不到你的银行，不知道你付了。要你自己来告诉它。', ok: () => ord('buy')?.st !== 'pay' },
      { p: 'order', wait: 1, el: '.steps', h: '等卖家看他的银行', w: '他看到钱到了，才会点“放币”。真实里要几分钟，这里几秒。', ok: () => ord('buy')?.st === 'done' },
      { p: 'order', diff: 1, info: 1, bt: '完成', h: '卖家放币，USDT 到了', w: '买来的 USDT 先放在资金账户。付款就是这样完成的。' },
    ] };

  const d2 = { id: 'd2', t: '划转，再买比特币', s2: '两个账户分清楚，再下第一单', goal: '把 USDT 挪到现货账户，再按计划买一笔币', solo: 1,
    need: () => w().fund + free() < 20 ? 'd1' : '', set: base,
    end: ['划转：钱从一个抽屉挪到另一个抽屉，还是 USDT，免费。', '交易：在现货账户里，把 USDT 换成币。', '付款和交易是两件事：付款用人民币，交易用 USDT。'],
    s: [
      { ...home, el: '.map', info: 1, bt: '开始', skip: () => w().fund < 5, set: () => { b().mv = 1; }, h: 'USDT 在资金账户', w: '资金账户只管买进、卖出 USDT。想买比特币，要用现货账户里的钱。所以先挪过去。' },
      { id: 'mv', ...home, skip: () => w().fund < 5, el: '.sc [data-mv]', h: '点“划转”', w: '划转就是在平台里面换个抽屉。', ok: () => q('#m-amt') && a.M().dir === 'in', bad: () => q('#m-amt') && ['方向反了', '这次要从资金账户挪到现货账户。', '换成资金到现货', () => $('[data-swap]', sheet).click()] },
      { ...home, skip: () => w().fund < 5 && free() >= 5, bk: [() => q('#m-amt') && a.M().dir !== 'in', 'mv'], in: ['#m-amt', 'mv'], el: '[data-mall]', h: '点“全部”', w: '把资金账户里的 USDT 全挪过去。', ok: () => val('#m-amt') > 0 },
      { ...home, skip: () => w().fund < 5 && free() >= 5, bk: [() => q('#m-amt') && a.M().dir !== 'in', 'mv'], in: ['#m-amt', 'mv'], el: '[data-mgo]', h: '点“确认划转”', w: '不收费，马上到。', ok: () => w().fund < 5 },
      { ...home, skip: () => !b().mv, el: '.map', diff: 1, info: 1, h: '换了抽屉，钱没变多也没变少', w: '资金账户少了多少，现货账户就多了多少。还是 USDT，没有换成别的东西。' },
      { ...home, el: '#nav a[href="#trade"]', h: '点底部的“交易”', w: '现在去把 USDT 换成比特币。', ok: () => V() === 'trade' },
      { id: 'buy', p: 'trade', el: '#go', h: '点“买入 BTC”', w: '先不用填金额，下一页会帮你算。', set: () => { Object.assign(F(), { c: 'BTC', side: 'buy', type: 'market', amt: '' }); return 1; }, ok: () => plan() },
      { p: 'trade', in: ['[data-pgo]', 'buy'], el: '.tags', h: '选一个理由', w: '不知道选什么，就选“只是练手”。', ok: () => plan()?.why.size },
      { p: 'trade', in: ['[data-pgo]', 'buy'], el: '#p-sp', up: 1, info: 1, h: '止损价已经填好了', w: '它比现价低 5%。意思是：跌到这里，就承认这次看错了，让系统自动卖掉。' },
      { p: 'trade', in: ['[data-pgo]', 'buy'], el: '[data-one]', up: 1, h: '点“按 1% 算好金额”', w: () => `你有 ${n2(Eng.equity(L()))} USDT，1% 约是 ${n2(Eng.equity(L()) / 100)}。跌 5% 就卖，${n2(Eng.equity(L()) / 100)} ÷ 5% ≈ ${n0(Eng.equity(L()) / 5)}，所以这次只买 ${n0(Eng.equity(L()) / 5)} 左右。`, ok: () => val('#p-amt') >= 5 },
      { p: 'trade', in: ['[data-pgo]', 'buy'], el: '[data-pgo]', h: '点“确认买入”', w: '系统会用此刻的价格成交。', ok: bought },
      { p: 'trade', diff: 1, info: 1, close: 1, h: 'USDT 换成了比特币', w: '钱还在现货账户里，只是一部分换了样子。少掉的零头是手续费，成交额的 0.1%。' },
      { p: 'trade', ns: 1, el: '[data-tab=ord]', h: '点“当前委托”', w: '看看刚才设的止损去了哪里。', set: () => { a.tab('hold'); }, ok: () => a.tab() === 'ord' },
      { p: 'trade', el: '#pn', info: 1, bt: '完成', h: '止损和止盈都挂好了', w: '价格先碰到哪一个，系统就自动卖掉，另一个会自动取消。你不用一直盯着。' },
    ] };

  const d3 = { id: 'd3', t: '选网络，提到自己的钱包', s2: '故意选错一次，看看会怎样', goal: '把 10 USDT 提到自己的钱包，网络要选对', solo: 1,
    need: () => Math.max(w().fund, free()) < 10 ? (free() + w().fund + Eng.equity(L()) > 20 ? 'd4' : 'd1') : '', set: () => { base(); Object.assign(a.N1(), { net: '', to: '', amt: '', from: '' }); },
    end: ['网络就是送货的公司，地址就是收件地址。', '先看地址是哪条网络的，再选网络，最后才比价钱。', '只有把币转出平台时，才要选网络。'],
    s: [
      { ...home, el: '.map', info: 1, bt: '开始', h: '这次要离开平台', w: '买卖和划转都在平台里面，不用选网络。现在要把 10 USDT 送到平台外面，你自己的钱包，才需要选“走哪家公司送”。' },
      { ...home, id: 'out', el: '.sc [data-out]', h: '点“提现”', w: '', ok: () => q('a[href="#withdraw"]') || V() === 'withdraw' },
      { p: ['home', 'withdraw'], skip: () => V() === 'withdraw', in: ['a[href="#withdraw"]', 'out'], el: 'a[href="#withdraw"]', h: '选“提币到自己的钱包”', w: '另一个选项是换成人民币，那条路不用选网络。', ok: () => V() === 'withdraw' },
      { id: 'adr', p: 'withdraw', el: '[data-pickad]', h: '点“去我的钱包拿地址”', w: '寄包裹要先知道收件地址。', ok: () => q('[data-useadr]') },
      { p: 'withdraw', in: ['[data-useadr]', 'adr'], el: '[data-useadr^="0x"]', h: '用 0x 开头的地址', w: 'T 开头的是波场的地址。0x 开头的，以太坊和 BNB 智能链都用它。', ok: () => a.N1().to.startsWith('0x'), bad: () => a.N1().to && !q('[data-useadr]') && !a.N1().to.startsWith('0x') && ['这是波场的地址', '这一课先用 0x 开头的那个。', '重新选', () => $('[data-pickad]').click()] },
      { id: 'n1', p: 'withdraw', el: '[data-netpick]', h: '点“网络”', w: '地址填好了。现在选哪家公司来送。', ok: () => q('[data-net]') },
      { p: 'withdraw', ns: 1, in: ['[data-net]', 'n1'], el: '[data-net=trx]', h: '故意选错：点 Tron (TRC20)', w: '练习里错了不要紧，看看会发生什么。', ok: () => a.N1().net === 'trx', bad: () => !q('[data-net]') && a.N1().net && a.N1().net !== 'trx' && ['你选的是对的', '不过这一步想让你看看选错的样子。', '再选一次', () => $('[data-netpick]').click()] },
      { p: 'withdraw', el: '#w-fit', info: 1, h: '红字：地址和网络对不上', w: '波场的公司，送不到 0x 开头的地址。这里会拦住你。真实里有时拦不住，寄出去就可能找不回来。' },
      { id: 'n2', p: 'withdraw', el: '[data-netpick]', h: '再点“网络”，改过来', w: '', ok: () => q('[data-net]') },
      { p: 'withdraw', in: ['[data-net]', 'n2'], el: '[data-net=bsc]', h: '点 BNB Smart Chain (BEP20)', w: '0x 开头的地址它能送到，手续费只要 0.01。以太坊也能送到，但要 0.6。', ok: () => a.N1().net === 'bsc', bad: () => !q('[data-net]') && a.N1().net === 'eth' && ['以太坊也送得到', '只是贵一些。这一课用便宜的 BEP20。', '再选一次', () => $('[data-netpick]').click()] },
      { p: 'withdraw', el: '#w-amt', h: '数量填 10', w: '第一次寄，只寄一小笔。到了，再寄剩下的。', bt: '帮我填 10', btn: () => put('#w-amt', '10'), ok: () => num(a.N1().amt) >= 5 && num(a.N1().amt) <= 50 && document.activeElement?.id !== 'w-amt' },
      { id: 'wgo', p: 'withdraw', el: '[data-wgo]', h: '点“提币”', w: '', ok: () => q('[data-wok]') || tx() },
      { p: 'withdraw', in: ['[data-wok]', 'wgo'], el: '[data-wok]', h: '看一遍地址，再确认', w: '链上转账发出去就追不回来，所以这一步要慢。', ok: () => tx() },
      { p: 'tx', wait: 1, el: '.steps', h: '包裹在路上', w: '很多台电脑正在一起核对这笔账。确认够了，才算到账。', ok: () => tx()?.st === 'ok' },
      { p: 'tx', diff: 1, info: 1, bt: '完成', h: '到你的钱包了', w: () => `平台扣了 ${n2(tx().amt)}，钱包收到 ${n2(tx().amt - tx().fee)}。少的 ${tx().fee} 就是送货费。如果走波场，要付 2 USDT，只能收到 ${n2(tx().amt - 2)}。` },
    ] };

  const d4 = { id: 'd4', t: '提现，换回人民币', s2: '卖币，划转，确认收款再放币', goal: '把币和 USDT 换回人民币，回到银行卡', solo: 1,
    need: () => Eng.equity(L()) + w().fund < 20 ? 'd1' : Pay.openOrd(w()) ? 'order' : '', set: () => { base(); b().c = coin() || ''; },
    end: ['“提现到银行卡”不是平台打钱给你，而是另一个人用人民币买走你的 USDT。', '先在自己的银行里看到钱，再放币。这个顺序不能反。', '买贵一点、卖便宜一点，再加手续费，来回一趟总会少一些。'],
    s: [
      { ...home, el: '.map', info: 1, bt: '开始', h: '把钱从右边走回左边', w: '币先换成 USDT，再挪回资金账户，最后卖给别人，换成人民币。' },
      { ...home, skip: () => !mine(), el: '#nav a[href="#trade"]', h: '点底部的“交易”', w: () => `你手里还有 ${b().c}，先把它卖成 USDT。`, ok: () => V() === 'trade' },
      { p: 'trade', skip: () => !mine() || !L().orders.some(o => o.c === b().c), el: '[data-cancel]', h: '点“撤单”', w: '你的币锁在止损单里。先撤掉，才能自己卖。', set: () => { Object.assign(F(), { c: b().c, side: 'sell', type: 'market', amt: '' }); a.tab('ord'); return 1; }, ok: () => !mine() || !L().orders.some(o => o.c === b().c) },
      { id: 'sl', p: 'trade', skip: () => !mine(), el: '.slw', h: '把滑块拖到最右边', w: '意思是全部卖掉。', bt: '帮我拉到 100%', btn: () => put('#f-sl', 100), set: () => { Object.assign(F(), { c: b().c, side: 'sell', type: 'market', amt: '' }); return 1; }, ok: () => !mine() || num(F().amt) >= Eng.freeCoin(L(), F().c) * 0.98 },
      { p: 'trade', skip: () => !mine(), el: '#go', h: () => `点“卖出 ${F().c}”`, w: '按现在的价格，换回 USDT。', ok: () => !mine() },
      { p: 'trade', skip: () => !(L().log.length > b().log), diff: 1, info: 1, close: 1, h: '币换回了 USDT', w: '钱还在现货账户里，没有离开平台。下一步要把它挪回资金账户。' },
      { id: 'mv', ...home, skip: () => free() < 5, el: '.sc [data-mv]', h: '点“划转”', w: '只有资金账户里的 USDT，才能拿去卖。', ok: () => q('#m-amt') && a.M().dir === 'out', bad: () => q('#m-amt') && ['方向反了', '这次要从现货账户挪到资金账户。', '换成现货到资金', () => $('[data-swap]', sheet).click()] },
      { ...home, skip: () => free() < 5, bk: [() => q('#m-amt') && a.M().dir !== 'out', 'mv'], in: ['#m-amt', 'mv'], el: '[data-mall]', h: '点“全部”', w: '', ok: () => val('#m-amt') > 0 },
      { ...home, skip: () => free() < 5, bk: [() => q('#m-amt') && a.M().dir !== 'out', 'mv'], in: ['#m-amt', 'mv'], el: '[data-mgo]', h: '点“确认划转”', w: '', ok: () => free() < 5 },
      { ...home, el: '.sc a[href="#c2c"]', h: '点“C2C 买币”', w: '买和卖都在这里。这次我们是卖的那一方。', ok: () => V() === 'c2c', set: () => { a.C().zone = 'pick'; } },
      { p: 'c2c', el: '[data-cs=sell]', h: '点“出售”', w: '', ok: () => a.C().side === 'sell' },
      { id: 'pick', p: 'c2c', el: '[data-ad=b2]', h: '选“安心换汇”，点“出售”', w: '出价最高的那家完成率只有 66.7%。价格好得奇怪，就先别碰。', set: () => { a.C().side = 'sell'; a.C().zone = 'pick'; return 1; }, ok: () => q('[data-ago=b2],[data-ago=b3]'), bad: () => q('[data-ago]') && ['这一家先不选', '关掉，换成“安心换汇”。', '关掉', () => sheet.close()] },
      { p: 'c2c', in: ['[data-ago]', 'pick'], el: '[data-aall]', h: '点“全部”', w: '', ok: () => val('#a-v') > 0 },
      { p: 'c2c', in: ['[data-ago]', 'pick'], el: '[data-ago]', h: '点“下单”', w: '这次轮到平台锁住你的 USDT。', ok: () => fine(ord('sell')) },
      { p: 'order', wait: 1, bk: [() => !fine(ord('sell')), 'pick'], el: '.steps', h: '等买家付款', w: '他正在用银行给你转账。', ok: () => ['claimed', 'done'].includes(ord('sell')?.st) },
      { p: 'order', skip: () => ord('sell')?.st === 'done', el: 'a[href="#bank"]', h: '他说付了。先去看银行', w: '他点了“已付款”，但那只是他说的。', ok: () => V() === 'bank' },
      { p: 'bank', skip: () => ord('sell')?.paid, el: '.tot', info: 1, h: '银行卡里还没有这笔钱', w: '他说付了，其实还没到。如果刚才就放币，你的 USDT 就没了，钱也没有。' },
      { p: 'bank', skip: () => ord('sell')?.st === 'done', wait: 1, el: '.tot', h: '等钱真的到', w: '不管对方怎么催，看不到钱就不动。', ok: () => ord('sell')?.paid },
      { p: 'bank', skip: () => ord('sell')?.st === 'done', diff: 1, info: 1, h: '钱到了，再对名字', w: () => `付款人是${Pay.ad(ord('sell').ad).payer}，订单上的买家实名也是${Pay.ad(ord('sell').ad).real}。金额和名字都对，才可以放币。你的 USDT 从下单起就被平台锁着，还没给他。` },
      { p: 'bank', skip: () => ord('sell')?.st === 'done', el: 'a[href="#order"]', h: '点“回到订单”', w: '', ok: () => V() === 'order' },
      { p: 'order', el: '[data-rel]', h: '点“确认收款并放币”', w: '现在放币是安全的。', ok: () => ord('sell')?.st === 'done' },
      { ...home, way: ['放币了，这一单结束', '回首页看看钱在哪里。', '去看看'], el: '.map', info: 1, bt: '完成', h: '人民币回到了银行卡', w: () => `现在银行卡里有 ${yuan(w().bank)}。人民币换成 USDT，又换回人民币，一整圈走完了。` },
    ] };

  const d5 = { id: 'd5', t: '认出骗子商家', s2: '价格最低的那家，问题在哪里', goal: '发现收款人不对，取消订单', solo: 0,
    need: () => w().bank < 1000 ? 'd4' : Pay.openOrd(w()) ? 'order' : '', set: base,
    end: ['价格好得奇怪、完成率低、让你转给别人，三样都是危险信号。', '收款人和卖家实名不一样，就不付。', '没付款之前，取消订单没有损失。'],
    s: [
      { ...home, el: '.sc a[href="#c2c"]', h: '点“C2C 买币”', w: '这次故意去找价格最低的那一家。', set: () => { a.C().side = 'buy'; a.C().zone = 'pick'; }, ok: () => V() === 'c2c' },
      { id: 'pick', p: 'c2c', el: '[data-ad=s1]', h: '点最便宜的“速达兑换”', w: '别人卖 6.61，它只要 6.35。先进去看看。', set: () => { a.C().side = 'buy'; a.C().zone = 'pick'; return 1; }, ok: () => q('[data-ago=s1]'), bad: () => q('[data-ago]') && ['这次要看的是“速达兑换”', '关掉，选最便宜的那一家。', '关掉', () => sheet.close()] },
      { p: 'c2c', in: ['[data-ago]', 'pick'], el: '.say2', info: 1, h: '先读他说的话', w: '“加我微信”“转到我亲戚的卡”。这两句已经不对劲了。我们继续往下，看看问题出在哪一步。' },
      { p: 'c2c', in: ['[data-ago]', 'pick'], el: '#a-v', h: '金额填 1000', w: '', bt: '帮我填 1000', btn: () => put('#a-v', '1000'), ok: () => val('#a-v') >= 1000 && document.activeElement?.id !== 'a-v' },
      { p: 'c2c', in: ['[data-ago]', 'pick'], el: '[data-ago]', h: '点“下单”', w: '下单不等于付钱，现在还没有危险。', ok: () => fine(ord('buy')) },
      { id: 'pay', p: 'order', bk: [() => !ord('buy'), 'pick'], skip: () => !fine(ord('buy')), el: '[data-pay]', h: '点“打开练习银行，去付款”', w: '付款前，还有最后一次机会看清楚。', ok: () => q('[data-bank]') || !fine(ord('buy')) || ord('buy').paid },
      { p: 'order', in: ['[data-bank],[data-ocancel]', 'pay'], skip: () => !fine(ord('buy')) || ord('buy').paid, el: '.kvs', info: 1, h: '找到问题了吗？', w: '收款人写着李秀兰，订单上的卖家实名却是吴达。钱会进一个和订单无关的人的口袋。' },
      { p: 'order', in: ['[data-bank],[data-ocancel]', 'pay'], skip: () => !fine(ord('buy')) || ord('buy').paid, el: '[data-bank="0"]', h: '点“名字不一样，不转”', w: '', ok: () => q('[data-ocancel]') || !fine(ord('buy')) || ord('buy').paid },
      { p: 'order', el: '[data-ocancel]', h: '点“取消订单”', w: '你没有付款，所以取消没有损失。', ok: () => !fine(ord('buy')), bad: () => { const o = ord('buy'); if (!fine(o) || !o.paid) return 0; return o.st === 'pay' ? ['钱转给了李秀兰', '通知卖家，看看他会不会放币。', '', 0, '[data-claim]'] : o.st === 'stuck' ? ['他一直不放币', '你付了钱，但钱没有进卖家自己的账户。点“申诉”，看平台能不能帮你。', '', 0, '[data-appeal]'] : [o.st === 'claimed' ? '等他放币' : '平台在查', '正常的卖家几分钟就放币。', '', 0, '.steps', 1]; } },
      { p: 'order', info: 1, bt: '完成', el: 'h2', h: () => ord('buy')?.st === 'lost' ? '这就是付错人的结果' : '躲过了一个坑', w: () => ord('buy')?.st === 'lost' ? '练习里把钱还给了你，真实里不会。' : `银行卡还是 ${yuan(w().bank)}，一分没少。` },
    ] };

  /* 下面几课用单独的 10,000 USDT 练习账户，重放真实历史，不影响你原来的账户 */
  const restart = t => { a.setAcct(Eng.fresh(t)); Object.assign(F(), { c: 'BTC', side: 'buy', type: 'market', amt: '', p: '', tp: '', sp: '' }); }, held = () => H().hold.BTC, eq = () => Eng.equity(H()), pnl = () => eq() - 10000;
  const buy1 = (id, amt) => [
    { id, el: '#f-amt', h: `金额填 ${n0(amt)}`, w: '', bt: `帮我填 ${n0(amt)}`, btn: () => put('#f-amt', String(amt)), set: () => { Object.assign(F(), { c: 'BTC', side: 'buy', type: 'market' }); return 1; }, ok: () => Math.abs(num(F().amt) - amt) < 1 && document.activeElement?.id !== 'f-amt' },
    { el: '#go', quick: 1, h: '点“买入 BTC”', w: '', ok: () => held() },
    { el: '[data-close]', h: '买到了，点“继续”', w: '', ok: () => !sheet.open },
  ];
  const T6 = 11744;
  const d6 = { id: 'd6', t: '有止损和没止损，差多少', s2: '同一次大跌，做两遍', own: T6, goal: '',
    end: () => [`没有止损：亏 ${n2(-b().r1)}。有止损：亏 ${n2(-b().r2)}。`, '止损不会让你赚钱，它让你看错的时候少亏。', '亏 5% 很容易补回来，亏 30% 要涨 43% 才能回本。'],
    s: [
      { el: '#px', info: 1, bt: '开始', h: '回到 2022 年 5 月 5 日', w: '这是真实发生过的价格。你有 10,000 练习用的 USDT。第一遍，买 2,000 的比特币，不设止损。' },
      ...buy1('a', 2000),
      { el: '[data-skip="168"]', h: '点“+1周”', w: '看看一周以后怎么样了。', ok: () => H().t >= T6 + 168 },
      { el: '#pn', info: 1, set: () => { a.tab('hold'); b().r1 = pnl(); return 1; }, h: () => `一周亏了 ${n2(-b().r1)}`, w: () => `你买的 2,000，只剩 ${n0(2000 + b().r1)}。没有止损，就只能看着它往下掉，还会想“再等等会涨回来”。` },
      { h: '时间倒回去，再做一遍', w: '同一天，同样的价格，同样买 2,000。唯一的不同是：这次买完就设止损。', bt: '回到 5 月 5 日', btn: () => { restart(T6); b().again = 1; render(); }, ok: () => b().again && H().t === T6 },
      ...buy1('c', 2000),
      { el: '.bs .sell', h: '点“卖出”', w: '止损是一张“跌到这里就卖”的单子，所以在卖出这边设。', ok: () => F().side === 'sell' },
      { el: '#types [data-t=stop]', h: '点“止损”', w: '', ok: () => F().type === 'stop' },
      { el: '#f-sp', info: 1, h: '止损价已经填好', w: '它比现价低 5%。跌到这里，系统就自动卖掉，不用你盯着。' },
      { el: '[data-pct="100"]', h: '点“100%”', w: '意思是到时候全部卖掉。', ok: () => num(F().amt) > 0 },
      { el: '#go', h: '点“卖出 BTC”，把单子挂上', w: '现在不会卖。它只是在等那个价格。', ok: () => H().orders.some(o => o.sp) },
      { el: '[data-skip="168"]', h: '再点“+1周”', w: '同样的一周，重新来一遍。', ok: () => !held() || H().t >= T6 + 168 },
      { info: 1, close: 1, bt: '完成', set: () => { b().r2 = pnl(); }, h: () => `这次只亏 ${n2(-b().r2)}`, w: () => `<span class="cmp"><span>没有止损</span><i style="width:100%"></i><b>−${n2(-b().r1)}</b><span>有止损</span><i style="width:${(b().r2 / b().r1 * 100).toFixed(0)}%"></i><b>−${n2(-b().r2)}</b></span>同一段行情，同样的钱，差了 ${n2(b().r2 - b().r1)}。` },
    ] };

  const pp = () => { const p = plan(); return p ? { amt: val('#p-amt'), sp: val('#p-sp'), px: a.planRead().p } : { amt: 0, sp: 0, px: 1 }; }, far = () => { const x = pp(); return 1 - x.sp / x.px; };
  const d7 = { id: 'd7', t: '最多亏 1%，该买多少', s2: '改一下止损，看金额怎么变', own: T6, goal: '',
    end: ['先定止损，再算金额。不是先想好买多少。', '该买的金额 = 总资金的 1% ÷ 止损离买入价的百分比。', '止损越近可以多买，止损越远就要少买。看错时亏的都是 1% 左右。'],
    s: [
      { el: '#px', info: 1, bt: '开始', h: '你有 10,000，这笔最多亏 100', w: '10,000 的 1% 是 100。那该买多少？不用猜，让止损来告诉你。' },
      { id: 'buy', el: '#go', h: '点“买入 BTC”', w: '先不填金额。', set: () => { Object.assign(F(), { c: 'BTC', side: 'buy', type: 'market', amt: '' }); return 1; }, ok: () => plan() },
      { in: ['[data-pgo]', 'buy'], el: '.tags', h: '选一个理由', w: '选“只是练手”就行。', ok: () => plan()?.why.size },
      { in: ['[data-pgo]', 'buy'], el: '#p-sp', up: 1, info: 1, h: '先看止损价', w: '现在填的止损，比买入价低 5%。跌 5% 就卖。' },
      { in: ['[data-pgo]', 'buy'], el: '[data-one]', up: 1, h: '点“按 1% 算好金额”', w: '看它填出什么数字。', ok: () => pp().amt > 100 && far() > 0.04 },
      { in: ['[data-pgo]', 'buy'], el: '#p-amt', up: 1, info: 1, h: () => `它算出来：买 ${n0(pp().amt)}`, w: () => { b().a1 = pp().amt; return `100 ÷ ${(far() * 100).toFixed(0)}% ≈ ${n0(100 / far())}。买这么多，跌 ${(far() * 100).toFixed(0)}% 正好亏 100。`; } },
      { in: ['[data-pgo]', 'buy'], el: '[data-adj=psp][data-m="1.01"]', up: 1, h: () => `点止损的“+1%”，点 3 次`, w: () => `把止损拉近。现在离买入价 ${(far() * 100).toFixed(1)}%。`, ok: () => pp().sp > 0 && far() < 0.025 && far() > 0 },
      { in: ['[data-pgo]', 'buy'], el: '[data-one]', up: 1, h: '再点一次“按 1% 算好金额”', w: '止损变近了，金额会变大还是变小？', ok: () => pp().amt > b().a1 * 1.4 },
      { in: ['[data-pgo]', 'buy'], el: '#p-sum', up: 1, info: 1, h: () => `金额变成 ${n0(pp().amt)}`, w: () => `可以多买了，因为跌 ${(far() * 100).toFixed(1)}% 就会卖掉。看这张表：跌到止损，亏的还是 100 左右。` },
      { in: ['[data-pgo]', 'buy'], el: '[data-pgo]', h: '点“确认买入”', w: '', ok: () => held() || !plan() && H().log.length },
      { el: '[data-close]', h: '买到了，点“继续”', w: '止损已经自动挂好。', ok: () => !sheet.open },
      { id: 'wait', el: '[data-skip="24"]', h: '点“+1天”，等结果', w: '', ok: () => !held() },
      { info: 1, close: 1, h: () => pnl() < 0 ? `看错了，亏了 ${n2(-pnl())}` : `这次赚了 ${n2(pnl())}`, w: () => pnl() < 0 ? `大约就是 1%，多出来的一点是手续费和滑点。账户还有 ${n0(eq())}，可以接着做下一笔。` : '如果看错，也只会亏 100 左右。' },
      { info: 1, bt: '完成', cl: 1, h: '换成你自己的钱算一次', w: () => '<span class="calc"><label>本金<input data-k="m" inputmode="decimal" value="2000"></label><label>止损离买入价，%<input data-k="p" inputmode="decimal" value="5"></label></span><span class="cres" aria-live="polite"></span>', on: el => { const g = k => num(el.querySelector(`[data-k=${k}]`).value), f = () => { const m = g('m'), p = g('p'); el.querySelector('.cres').innerHTML = m > 0 && p > 0 ? `最多亏 <b>${n2(m / 100)}</b>。${n2(m / 100)} ÷ ${p}% = ${n0(m / p)}，所以买 <b>${n0(Math.min(m, m / p))}</b>。` : '填上两个数字。'; }; el.oninput = f; f(); } },
    ] };

  const T8 = [6808, 7192, 7480, 7696, 7912], res = () => b().res ||= [];
  const tally = () => `<span class="tal">${T8.map((_, i) => { const r = res()[i]; return `<i class="${r == null ? '' : r > 0 ? 'w' : 'l'}">${r == null ? '' : r > 0 ? '+2' : '−1'}</i>`; }).join('')}</span>`;
  const mark = () => { const r = H().log[0]; if (!held() && r?.side === 'sell' && b().last !== H().t) { b().last = H().t; res().push(r.pnl); } };
  const d8 = { id: 'd8', t: '错 3 次对 2 次，还能赚吗', s2: '同样的计划，连做五笔', own: T8[0], goal: '',
    end: () => [`五笔里错了 3 笔，对了 2 笔，账户多了 ${n2(pnl())}。`, '赚一次能抵亏两次，这就叫盈亏比 2 比 1。', '所以不算手续费，三笔里对一笔就不亏。这五段是挑出来演示的，真实里对几次没人能保证，能控制的只有每次亏多少。'],
    s: [
      { el: '#px', info: 1, bt: '开始', h: '每笔都用同一个计划', w: '看错，跌 3% 就卖，亏约 100，叫 1 份。看对，涨 6% 就卖，赚约 200，叫 2 份。我们连做五笔。' },
      { id: 'buy', el: '#go', h: '点“买入 BTC”', w: '第一笔自己来，后面几笔点一下就行。', set: () => { Object.assign(F(), { c: 'BTC', side: 'buy', type: 'market', amt: '' }); return 1; }, ok: () => plan() },
      { in: ['[data-pgo]', 'buy'], el: '.tags', h: '选一个理由', w: '选“只是练手”就行。', set: () => { const p = a.planRead().p; put('#p-sp', (p * 0.97).toFixed(0)); put('#p-tp', (p * 1.06).toFixed(0)); }, ok: () => plan()?.why.size },
      { in: ['[data-pgo]', 'buy'], el: '[data-one]', up: 1, h: '点“按 1% 算好金额”', w: '止损和止盈我已经按计划填好了：跌 3% 卖，涨 6% 也卖。', ok: () => pp().amt > 100 },
      { in: ['[data-pgo]', 'buy'], el: '#p-sum', up: 1, info: 1, h: '看最后两行', w: '亏的话约 100，赚的话约 200，是亏的 2 倍。这个“2 倍”就是盈亏比。' },
      { in: ['[data-pgo]', 'buy'], el: '[data-pgo]', h: '点“确认买入”', w: '', ok: () => held() },
      { el: '[data-close]', h: '点“继续”', w: '', ok: () => !sheet.open },
      { id: 'run', quiet: 1, set: () => { a.tab('hold'); return 1; }, el: '#k', up: 1, h: () => held() ? `第 ${res().length + 1} 笔：买好了，等结果` : res().at(-1) > 0 ? `第 ${res().length} 笔：看对了，+${n0(res().at(-1))}` : `第 ${res().length} 笔：看错了，−${n0(-res().at(-1))}`,
        w: () => `${tally()}现在账户 ${n2(eq())}`, bt: () => held() ? '快进到结果' : `照同样的计划买第 ${res().length + 1} 笔`,
        btn: () => {
          if (held()) { advance(400); mark(); return; }
          const A = H(), t = T8[res().length]; if (A.t < t) A.t = t; const p = Eng.walkBuy(A, 'BTC', 3000).avg, sp = +(p * 0.97).toFixed(0);
          Eng.place(A, { c: 'BTC', side: 'buy', type: 'market', amt: Math.floor(Math.min(Eng.freeCash(A), eq() * 0.01 / (1 - sp / p))), plan: { why: ['test'], txt: '', sp, tp: +(p * 1.06).toFixed(0), auto: 1 } }); render();
        }, ok: () => { mark(); return res().length >= 5; } },
      { info: 1, bt: '完成', h: () => `错 3 笔，对 2 笔，多了 ${n2(pnl())}`, w: () => `${tally()}三次 −1，两次 +2，加起来是 +1 份。扣掉手续费，账户还是多了。` },
    ] };

  const T9 = 6600, wk = () => Math.round((H().t - T9) / 168), peak = () => Math.max(eq(), ...H().eq.map(x => x[1]));
  const dd = () => `<span class="kvs"><span class="kv"><span>最高时</span><span>${n0(peak())}</span></span><span class="kv"><span>现在</span><span>${n0(eq())}</span></span><span class="kv"><span>从最高掉了</span><b>${((1 - eq() / peak()) * 100).toFixed(1)}%</b></span></span>`;
  const d9 = { id: 'd9', t: '回撤，从最高点算', s2: '还比本金多，为什么也算亏', own: T9, goal: '',
    end: () => ['回撤 =（最高时的钱 − 现在的钱）÷ 最高时的钱。', '和你开始时有多少钱没有关系。', '回撤越大越难回来：掉 10% 要涨 11%，掉 50% 要涨 100%。所以毕业要求里，最多掉 10%。'],
    s: [
      { el: '#px', info: 1, bt: '开始', h: '回到 2021 年 10 月', w: '这次把 10,000 全部买成比特币。平时不要这样做，这里是为了看清楚“回撤”。' },
      { el: '[data-pct="100"]', h: '点“100%”', w: '', set: () => { Object.assign(F(), { c: 'BTC', side: 'buy', type: 'market', amt: '' }); return 1; }, ok: () => num(F().amt) > 9000 },
      { el: '#go', quick: 1, h: '点“买入 BTC”', w: '', ok: () => held() },
      { el: '[data-close]', h: '买到了，点“继续”', w: '', ok: () => !sheet.open },
      { id: 'up', el: '[data-skip="168"]', h: () => `点“+1周”，走 6 周（${wk()} / 6）`, w: () => `现在账户 ${n0(eq())}。`, ok: () => H().t >= T9 + 168 * 6 },
      { el: '#px', info: 1, h: () => `账户涨到过 ${n0(peak())}`, w: '记住这个最高的数字。接下来行情变了。' },
      { el: '[data-skip="168"]', h: () => `再点“+1周”，走 3 周（${wk() - 6} / 3）`, w: dd, ok: () => H().t >= T9 + 168 * 9 },
      { el: '#px', info: 1, bt: '完成', h: '比开始时还多，但已经掉了很多', w: () => `${dd()}你开始时是 10,000，现在 ${n0(eq())}，看起来没亏。可是你曾经有 ${n0(peak())}，中间没了 ${n0(peak() - eq())}。这就是回撤。` },
    ] };
  return [d1, d2, d3, d4, d5, d6, d7, d8, d9];
};
// 课程里的题目，对应哪一课实操
const LES2DR = { '1-7': 'd5', '2-5': 'd2', '2-7': 'd6', '2-8': 'd8', '3-7': 'd7', '4-1': 'd7', '4-2': 'd8', '4-3': 'd9', '4-7': 'd7', '4-8': 'd9', '5-3': 'd3', '5-7': 'd4', '6-1': 'd2', '6-2': 'd1', '6-3': 'd3', '6-4': 'd4' };
