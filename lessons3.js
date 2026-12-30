// 第 6 阶段：钱怎么进、怎么出。放在毕业考核前面
{
const box = (x, t, s, hi) => `<g><rect x="${x}" y="34" width="72" height="70" rx="10" style="fill:var(--bg)${hi ? ';stroke:var(--ring);stroke-width:3' : ''}"/><text x="${x + 36}" y="64" text-anchor="middle" font-size="14" font-weight="700" style="fill:var(--ink)">${t}</text><text x="${x + 36}" y="86" text-anchor="middle" font-size="12.5" style="fill:var(--ink)">${s}</text></g>`;
const arr = x => `<path d="M${x} 69h12m-5-5l5 5-5 5" style="fill:none;stroke:var(--ink);stroke-width:2;stroke-linecap:round;stroke-linejoin:round"/>`;
const four = `<svg class="pic" viewBox="0 0 360 150" role="img" aria-label="银行卡，资金账户，现货账户，自己的钱包，从左到右">${box(4, '银行卡', '人民币')}${arr(79)}${box(96, '资金账户', 'USDT')}${arr(171)}${box(188, '现货账户', 'USDT 和币')}${arr(263)}${box(280, '钱包', 'USDT')}<path d="M96 116v8h164v-8" style="fill:none;stroke:var(--ink);stroke-width:1.5"/><text x="178" y="141" text-anchor="middle" font-size="13" style="fill:var(--ink)">这两个在平台里</text></svg>`;
const three = `<svg class="pic" viewBox="0 0 360 170" role="img" aria-label="平台和钱包之间有三条不相通的路，两边要走同一条"><g style="fill:none;stroke:var(--bg);stroke-width:20;stroke-linecap:round"><path d="M74 84C120 22 240 22 286 84"/><path d="M74 84C120 146 240 146 286 84"/></g><path d="M74 84H286" style="fill:none;stroke:var(--ring);stroke-width:20"/><g style="fill:var(--ink)"><rect x="14" y="56" width="66" height="56" rx="10"/><rect x="280" y="56" width="66" height="56" rx="10"/></g><g text-anchor="middle" font-size="15"><text x="47" y="89" style="fill:var(--bg)">平台</text><text x="313" y="89" style="fill:var(--bg)">钱包</text><text x="180" y="43" font-size="13" style="fill:var(--ink)">以太坊 ERC20</text><text x="180" y="89" font-size="13" style="fill:var(--on)">BNB 智能链 BEP20</text><text x="180" y="135" font-size="13" style="fill:var(--ink)">波场 TRC20</text></g></svg>`;

STAGES.splice(STAGES.length - 1, 0, { n: '钱怎么进、怎么出', depth: '3.8', note: '付款、划转、网络、提现', lessons: [
  { id: '6-1', t: '钱放在四个地方', c: [
    { k: 't', h: '同一笔钱，四个地方', svg: four, p: ['<b>银行卡</b>：人民币，在银行里。', '<b>[[资金账户]]</b>和<b>[[现货账户]]</b>：都在平台里，像同一个柜子的两个抽屉。', '<b>自己的[[钱包]]</b>：在平台外面，由你自己保管。', '觉得乱的时候，就问一句：我的钱现在在哪一格？'] },
    { k: 't', h: '挪一格，有一个名字', p: ['银行卡 到 资金账户：<b>[[C2C]] 买币</b>，也就是付款。', '资金账户 到 现货账户：<b>[[划转]]</b>，免费。', '现货账户里，USDT 换成比特币：<b>交易</b>。钱还在同一格，只是换了样子。', '平台 到 自己的钱包：<b>[[提币]]</b>，要选网络。'] },
    { k: 'w', w: 'where', h: '你想做的事，该点哪个', p: ['<b>目标：做完 5 件事。</b>'] },
    { k: 'g', g: 'd2', h: '在练习页面上走一次', p: ['划转一次，再买一笔比特币，看钱怎么从一格挪到另一格。'] },
  ], sum: ['银行卡、资金账户、现货账户、钱包，一共四格。', '付款是人民币换 USDT，交易是 USDT 换别的币。'] },

  { id: '6-2', t: '付款是怎么付的', c: [
    { k: 't', h: '你不是付给平台', p: ['C2C 就是人和人直接买卖。你把人民币<b>用银行转给卖家</b>，卖家把 USDT 给你。', '两个陌生人，谁先给谁都不放心。所以平台在中间做一件事：先把卖家的 USDT <b>锁起来</b>。'] },
    { k: 'w', w: 'escrow', h: '看钱和币在谁手里', p: ['一步一步点，注意中间那把锁。'] },
    { k: 't', h: '付款前看三样', p: ['一、<b>成交单数和完成率</b>。单数少、完成率低的不选，价格再好也不选。', '二、<b>限额</b>。你要付的金额，得在对方收的范围里。', '三、<b>收款人的名字</b>。必须和订单上的卖家实名一样。不一样就不付，取消订单。'] },
    { k: 'g', g: 'd1', h: '真的付一次款', p: ['用练习银行卡里的 2,000 元，找商家买 USDT。每一步都会指给你看。'] },
  ], sum: ['平台锁币，银行付钱，卖家放币。', '名字对不上，就不付。'] },

  { id: '6-3', t: '网络到底是什么', c: [
    { k: 't', h: '网络就是送货的公司', svg: three, p: ['把 USDT 想成包裹。以太坊、波场、BNB 智能链，是三家不同的送货公司。', '同一个包裹，三家都能送，<b>价钱和快慢不一样</b>。但三家的仓库互相不通。', '所以规则只有一条：<b>对方用哪家收，你就用哪家寄。</b>'] },
    { k: 't', h: '看地址，就能猜出是哪家', p: ['<b>T 开头</b>：波场，写作 TRC20。', '<b>0x 开头</b>：以太坊（ERC20）或 BNB 智能链（BEP20）。这两家的地址长得一样，要看清楚对方写的是哪一个。', '只有把币<b>转出平台</b>时才要选网络。在平台里买卖、划转，都不用管它。'] },
    { k: 'w', w: 'nets', h: '替包裹选公司', p: ['<b>目标：4 次都选对。</b>'] },
    { k: 'g', g: 'd3', h: '真的选一次网络', p: ['把 10 USDT 提到自己的钱包。先故意选错一次，看看会怎样。'] },
  ], sum: ['网络是送货的公司，地址是收件地址。', '对方收哪条，就选哪条，先寄一小笔。'] },

  { id: '6-4', t: '“提现”有两种', c: [
    { k: 't', h: '先问自己：我要拿到什么', p: ['<b>要人民币</b>：现货账户，划转到资金账户，再用 C2C 卖给别人。对方用银行转账付你钱。', '<b>要自己保管 USDT</b>：提币到自己的钱包。这时才需要选网络，付网络费。', '两种都叫“提现”，走的是完全不同的路。'] },
    { k: 't', h: '卖币时，顺序不能反', p: ['一、买家说“已付款”。', '二、<b>你打开自己的银行，看到钱真的到了</b>，付款人名字也对。', '三、这时才点“确认收款并放币”。', '截图可以造假，短信也可以造假。只相信自己银行里的余额。'] },
    { k: 'w', w: 'cost', h: '来回一趟，要花多少', p: ['从人民币出发，买币、卖币，再回到人民币。改变本金和网络，看看花掉的比例。', '<b>目标：让总花费低于 1%。</b>'] },
    { k: 'g', g: 'd4', h: '真的提现一次', p: ['把 USDT 换回人民币，回到练习银行卡。'] },
  ], sum: ['要人民币，走 C2C 卖出。要自己保管，走提币。', '先看到钱，再放币。', '接下来到“首页”，用 2,000 元把七步真的走一遍。'] },
] });

Object.assign(WORDS, {
  '资金账户': '平台里的一个抽屉，用来买进和卖出 USDT。C2C 买到的 USDT 先放在这里。',
  '现货账户': '平台里的另一个抽屉，用来买卖币。',
  '钱包': '自己保管币的地方，在平台外面。谁拿到助记词，谁就能拿走里面的币。',
  'C2C': '人和人直接买卖 USDT，平台在中间把币锁住做担保。也叫 P2P。',
  '划转': '把 USDT 从平台里的一个账户挪到另一个账户，免费，马上到。',
  '提币': '把币从平台转到外面的地址。走区块链，要选网络，要付网络费，发出去就追不回来。',
  '放币': 'C2C 里，卖家确认收到钱以后，让平台把锁住的 USDT 交给买家。',
  '网络': '转币时走的路，比如以太坊、波场、BNB 智能链。发出和收款必须选同一条。',
  '充值': '把自己钱包里的币转进平台。网络要和平台给的地址一致。',
});

Object.assign(W, {
  where(el, done) {
    const A = ['C2C 买', '划转', '交易', '提币', 'C2C 卖'], Q = [['把银行卡里的 2,000 元变成 USDT', 0, '人民币进来，靠 C2C。'], ['USDT 在资金账户，我想拿它去买比特币', 1, '买币用现货账户里的钱，所以先划转。'], ['把现货账户里的 USDT 换成比特币', 2, '这一步才叫交易。'], ['把 USDT 搬到自己的钱包里保管', 3, '离开平台，要走网络，这叫提币。'], ['把 USDT 换回人民币，回到银行卡', 4, '不是平台打钱给你，是别人买走你的 USDT。']];
    let i = 0, m = '';
    const paint = () => { const end = i >= Q.length; el.innerHTML = end ? '<div class="big">5 件都做对了</div><p class="cen mut" style="margin-top:8px">进来：C2C 买，划转，交易。出去：交易，划转，C2C 卖。</p>' : `<p class="mut" style="margin-bottom:8px">${i + 1} / 5</p><p style="font-size:18px">${Q[i][0]}</p><div class="row2" style="grid-template-columns:repeat(3,1fr)">${A.map((x, k) => `<button data-v="${k}">${x}</button>`).join('')}</div><p style="margin-top:12px;min-height:3.2em" aria-live="polite">${m}</p>`; if (end) done('每一件事只动一格。先想清楚钱在哪一格，要去哪一格，就知道点哪里。'); };
    el.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; if (+b.dataset.v === Q[i][1]) { m = `<b>对了。</b>${Q[i][2]}`; i++; } else m = `<b>不对。</b>想一想：现在钱在哪一格，要去哪一格？`; paint(); };
    paint();
  },
  escrow(el, done) {
    // 每一步：你、平台锁住、卖家 手里各有什么
    const T = [['开始', ['¥2,000', ''], '', ['', '302 USDT'], '你有人民币，卖家有 USDT。'], ['你下单', ['¥2,000', ''], '302 USDT', ['', ''], '平台立刻锁住卖家的 USDT。卖家拿不走，你也还没拿到。'], ['你用银行转账', ['', ''], '302 USDT', ['¥2,000', ''], '人民币直接到了卖家的银行卡，没有经过平台。这时你两手空空，靠的就是中间那把锁。'], ['卖家看到钱，放币', ['', '302 USDT'], '', ['¥2,000', ''], '锁打开，USDT 到了你的资金账户。买卖完成。']];
    let i = 0;
    const paint = () => { const t = T[i], c = (n, a, hi) => `<div style="padding:12px 6px;border-radius:10px;background:var(--bg);text-align:center;min-height:96px;${hi ? 'box-shadow:inset 0 0 0 2px var(--ring)' : ''}"><small class="mut">${n}</small>${a.filter(Boolean).map(x => `<b style="display:block">${x}</b>`).join('') || '<span class="mut" style="display:block">空</span>'}</div>`; el.innerHTML = `<p style="font-weight:600;margin-bottom:10px">第 ${i + 1} 步，共 4 步：${t[0]}</p><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${c('你', t[1])}${c('平台锁住', [t[2]], t[2])}${c('卖家', t[3])}</div><p style="margin-top:12px;min-height:4.8em" aria-live="polite">${t[4]}</p><div class="row2"><button data-b ${i ? '' : 'disabled'}>上一步</button><button data-n ${i < 3 ? '' : 'disabled'}>下一步</button></div>`; if (i === 3) done('如果卖家收了钱不放币，锁还在，你可以申诉。前提是：钱真的转给了卖家本人，并且你没有点取消。'); };
    el.onclick = e => { const d = e.target.dataset; if ('n' in d && i < 3) i++; else if ('b' in d && i) i--; else return; paint(); }; paint();
  },
  nets(el, done) {
    const N = ['以太坊 ERC20', 'BNB 智能链 BEP20', '波场 TRC20'], Q = [['另一家平台的充值页写着：<b>USDT，网络 TRC20</b>。', 2, '写着 TRC20，就选波场。'], ['朋友的地址是 <b>0xA1…9f</b>，他说“我用 <b>BEP20</b> 收”。', 1, '0x 开头有两种可能，听对方说的那一个。'], ['朋友只发来一个地址：<b>TX7…k2</b>。', 2, 'T 开头是波场。发之前最好再问一句。'], ['你的钱包里有 50 USDT，在<b>以太坊</b>上，但没有 ETH。想转出去，会怎样？', 3, '每条网络的路费，要用它自己的币付。以太坊收 ETH，波场收 TRX，BNB 智能链收 BNB。']];
    let i = 0, m = '';
    const paint = () => { const end = i >= Q.length, op = i === 3 ? ['从 USDT 里扣路费', '转不出去，要先有一点 ETH'] : N; el.innerHTML = end ? `<div class="big">全部选对</div><p class="cen" style="margin-top:8px">${m}</p>` : `<p class="mut" style="margin-bottom:8px">${i + 1} / 4</p><p>${Q[i][0]}</p><div class="opts" style="margin-top:12px">${op.map((x, k) => `<button data-v="${k}">${x}</button>`).join('')}</div><p style="margin-top:12px;min-height:3.2em" aria-live="polite">${m}</p>`; if (end) done('先看对方收哪条网络，再核对地址，最后寄一小笔。便宜不便宜，放在最后看。'); };
    el.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const ok = i === 3 ? +b.dataset.v === 1 : +b.dataset.v === Q[i][1]; if (ok) { m = `<b>对了。</b>${Q[i][2]}`; i++; } else m = i === 3 ? '<b>不对。</b>平台提币时可以从 USDT 里扣，自己的钱包不行。' : '<b>不行。</b>寄到对方不用的网络，包裹会丢在那里。再看一眼题目。'; paint(); };
    paint();
  },
  cost(el, done) {
    const P = [500, 2000, 10000, 50000], F = [['不提币', 0], ['BEP20', 0.01], ['ERC20', 0.6], ['TRC20', 2]]; let a = 1, f = 3;
    const paint = () => {
      const usd = P[a] / 6.62, sp = P[a] * (6.61 / 6.59 - 1), tr = P[a] * 0.002, nw = F[f][1] * 6.62, all = sp + tr + nw, r = all / P[a] * 100;
      el.innerHTML = `<p class="mut">本金</p><div class="seg" style="margin:6px 0 12px">${P.map((x, k) => `<button data-a="${k}" class="${k === a ? 'on' : ''}">${n0(x)}</button>`).join('')}</div><p class="mut">中间提一次币，走哪条网络</p><div class="seg" style="margin:6px 0 12px">${F.map((x, k) => `<button data-f="${k}" class="${k === f ? 'on' : ''}" style="font-size:14px">${x[0]}</button>`).join('')}</div>${[['买贵卖便宜的差价', sp], ['买、卖各一次的手续费', tr], ['网络费', nw]].map(([n, v]) => `<p class="kv" style="font-size:15px"><span>${n}</span><span>¥${n2(v)}</span></p>`).join('')}<div class="big" style="margin-top:8px">${r.toFixed(2)}%</div><p class="cen mut">一共花 ¥${n2(all)}</p>`;
      if (r < 1) done('网络费是固定的，本金越小，它占的比例越大。所以小本金不要频繁进出，提币也别选贵的网络。前提是对方支持。');
    };
    el.onclick = e => { const d = e.target.dataset; if (d.a) a = +d.a; else if (d.f) f = +d.f; else return; paint(); }; paint();
  },
});
}
