"""选币工作台的选币程序。选币、看盘只读公开行情，不用登录，也不下单。

Grok Bot 每次只运行这一条：每天早上 9:05 一次，主人点“开工”的时候一次。
    python3 desk.py go repo=主人/记录本 bell=门铃的号码
它自己读记录本、选币、存进去、叫 Claude 来评估，最后印一句给主人的话。钥匙从环境变量 DESK_KEY 拿，只开得了记录本。
它还在后台留一个小程序，每 5 秒看一眼主人有没有点开工，不用再叫 Grok Bot，也就不花额度。

没有钥匙的时候用老办法，读写记录本靠 Grok Bot 自己的连接器：
    python3 desk.py [手上的币的合约地址 …] [pot=小头现在的总额] [wallet=钱包地址]     每天的名单
    python3 desk.py watch [和上面一样的参数] on=开工的时间 [bell=门铃的号码]           假装现在就收盘，照一样的规则看一次

连小钱包（币安官方的 Agentic Wallet）。这一版只登录、看设置、问价，没有买卖，也没有转账：
    python3 desk.py wallet repo=主人/记录本 [code=主人发来的 6 位码]

核对用：at=2026-12-31 只算到这天收盘；from=2026-01-01 列出这天以后大头的买卖日；btc=价格 手动补昨天的收盘价
"""
import base64, concurrent.futures as cf, contextlib, datetime as dt, hashlib, io, json, os, pathlib, platform, random, re, shutil, subprocess, sys, time, urllib.error as ue, urllib.request as ur, uuid, zipfile

SITE = 'https://juyi1223.github.io/crypto-practice/desk/'
WEB3 = 'https://web3.binance.com/bapi/defi/'
RULES = {'v': '7', 'from': '2026-12-31',
         'big': {'ma': 100, 'band': .02, 'peak': 124659, 'lows': [.4, .35, .3, .25, .2], 'lowsFrom': '2027-01-02'},
         'small': {'switch': 50, 'high': 20, 'low': 5, 'volume': 1e5, 'share': .1, 'max': 5, 'double': 2, 'stop': .5},
         'skip': ['USDC', 'USD1', 'U', 'USDF', 'XUSD', 'USDE', 'FRXUSD']}
DAY = dt.timedelta(1)
D = dt.date.fromisoformat
CHAIN = {'56': 'BSC', '1': 'Ethereum', '8453': 'Base', 'CT_501': 'Solana', 'CT_784': 'Sui', '42161': 'Arbitrum', '146': 'Sonic', 'CT_195': 'TRON', '4663': 'Robinhood', '59144': 'Linea'}
# 安全报告里的条目。RISK 是“风险”，有一条就不买；CAUTION 只是“提醒”。“Token Risk Warning” 每个币都有，不算
SAY = {'Tax Modifiable': '开发者能随时加税', 'Mintable Detected': '能增发', 'Contract Upgradeable': '合约能改', 'On-Chain Token Trading May Be Paused': '能暂停交易',
       'Low token liquidity': '池子小', 'Blacklist Restrictions Found': '能拉黑地址', 'Anti-Whale Mechanism Found': '限制单笔数量', 'Token Manual Unlock Detected': '有手动解锁',
       'Bridge Irregularities Detected': '跨链桥有异常', 'Honeypot Risk Detected': '可能卖不掉', 'Sale Restriction Found': '限制卖出', 'Whitelist Restrictions Found': '有白名单'}


class Stop(Exception):
    """没算出来：说明原因，不猜数字。"""


def raw(url, body=None, head=None, wait=15):
    h = {'User-Agent': 'Mozilla/5.0', 'Accept-Encoding': 'identity', **(head or {})}
    return ur.urlopen(ur.Request(url, data=body, headers=h), timeout=wait).read()


def get(url, body=None, head=None, tries=4):
    for k in range(tries):
        try:
            return json.loads(raw(url, body, head))
        except Exception as e:
            err = e
            time.sleep(.4 * (k + 1))
    raise Stop(f'读不到 {url.split("?")[0]}（{err}）')


def rules():
    try:
        r = json.loads(raw(SITE + 'rules.json', wait=8))
        return r if all(k in r for k in RULES) else RULES
    except Exception:
        return RULES


# ---- 比特币收盘价 ----
def btc(first, last, live=False):
    """{日期: (最低, 收盘)}，只要已经收盘的。先用币安接口，不行就用币安官方存档，再不行用别的交易所补最近两天。
    live：连今天还没收盘的也要，“收盘”就是现在的价格。"""
    now, K, src = int(time.time() * 1000), {}, '币安'
    day = lambda ms: dt.datetime.fromtimestamp(ms / 1000, dt.timezone.utc).date()
    for h in ('https://data-api.binance.vision', 'https://api.binance.com'):
        try:
            K = {day(k[0]): (float(k[3]), float(k[4])) for k in json.loads(raw(h + '/api/v3/klines?symbol=BTCUSDT&interval=1d&limit=1000')) if live or k[6] < now}
            break
        except Exception:
            pass
    need = [first + i * DAY for i in range((last - first).days + 1)]

    def file(d):
        for _ in range(3):
            try:
                z = zipfile.ZipFile(io.BytesIO(raw(f'https://s3-ap-northeast-1.amazonaws.com/data.binance.vision/data/spot/daily/klines/BTCUSDT/1d/BTCUSDT-1d-{d}.zip')))
                r = z.read(z.namelist()[0]).decode().strip().split('\n')[-1].split(',')
                return d, (float(r[3]), float(r[4]))
            except Exception:
                time.sleep(.3)
        return d, None
    miss = [d for d in need if d not in K and d < day(now)]
    if miss:
        with cf.ThreadPoolExecutor(24) as ex:
            K.update({d: v for d, v in ex.map(file, miss) if v})
    late = need[-2:] if live else [last]
    if any(d not in K for d in late):
        for name, url, f in (
                ('OKX', f'https://www.okx.com/api/v5/market/{"" if live else "history-"}candles?instId=BTC-USDT&bar=1Dutc&limit=5', lambda j: {day(int(r[0])): (float(r[3]), float(r[4])) for r in j['data']}),
                ('Kraken', 'https://api.kraken.com/0/public/OHLC?pair=XBTUSDT&interval=1440', lambda j: {day(r[0] * 1000): (float(r[3]), float(r[4])) for v in j['result'].values() if isinstance(v, list) for r in v}),
                ('Coinbase', 'https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=86400', lambda j: {day(r[0] * 1000): (float(r[1]), float(r[4])) for r in j})):
            try:
                v = f(json.loads(raw(url)))
                if all(d in K or d in v for d in late):
                    K, src = {**{d: v[d] for d in late if d in v}, **K}, name
                    break
            except Exception:
                pass
    if live and last not in K:  # 都连不上，就用币安钱包里比特币（BSC 上的 BTCB）现在的价格，差不到千分之一
        try:
            v = float(get(WEB3 + 'v4/public/wallet-direct/buw/wallet/market/token/dynamic/info/ai?chainId=56&contractAddress=0x7130d2a12b9bcbfae4f2634d864a1ee1ce3ead9c', tries=2)['data']['price'])
            K[last], src = (v, v), '币安钱包'
        except (Stop, KeyError, TypeError, ValueError):
            pass
    return K, src


def mean(K, d, n):
    return sum(K[d - i * DAY][1] for i in range(n)) / n


def need(K, last, R):
    """下一次收盘要高过多少，小头的开关才开。收盘价自己也算进均线，拆开以后正好等于前 49 天的平均。"""
    return mean(K, last, R['small']['switch'] - 1)


def big(K, R, first, last):
    """大头的状态：从 first 起一天天走，高过均线一段就买，低过一段就卖。"""
    b, on, ev, d = R['big'], False, [], first
    while d <= last:
        c, a = K[d][1], mean(K, d, b['ma'])
        if not on and c > a * (1 + b['band']):
            on = True
            ev.append((d + DAY, '买', c))
        elif on and c < a * (1 - b['band']):
            on = False
            ev.append((d + DAY, '卖', c))
        d += DAY
    c, a = K[last][1], mean(K, last, b['ma'])
    new = bool(ev) and ev[-1][0] == last + DAY
    sold = next((e for e in reversed(ev) if e[1] == '卖'), None)
    peak = max([b['peak']] + [v[1] for k, v in K.items() if k <= last])
    since = max(first, D(b['lowsFrom']), *([sold[0]] if sold else []))
    lowest = min([K[k][0] for k in K if since <= k <= last] + [c])
    lows = [] if on else [(peak * x, lowest <= peak * x) for x in b['lows'] if not sold or peak * x < sold[2]]
    return {'on': on, 'events': ev, 'act': ev[-1][1] if new else '不动', 'close': c, 'ma': a, 'buy': a * (1 + b['band']), 'sell': a * (1 - b['band']), 'lows': lows}


# ---- 钱包里的币 ----
def coins(R, held=()):
    held = {h.lower() for h in held}
    mine = lambda x: x['contractAddress'].lower() in held or x['symbol'].lower() in held
    L = [x for x in get(WEB3 + 'v1/public/wallet-direct/buw/wallet/cex/alpha/all/token/list')['data']
         if not x.get('stockState') and not x.get('rwaInfo') and x['symbol'] not in R['skip']]
    # 每个能买卖的币都看一遍。列表里的 24 小时成交额和日线的对不上，拿它先筛会漏币
    return L, [x for x in L if mine(x) or not x.get('offline') and not x.get('fullyDelisted')], mine


READ = {}


def candles(x, n=30, live=False):
    """[开盘时间, 开, 高, 低, 收, 成交额]，只要已经收盘的。live：连今天还没收盘的也要。一分钟内读过的不再读。"""
    now, had = int(time.time() * 1000), READ.get((x['alphaId'], n))
    if not had or now - had[0] > 6e4:
        had = READ[x['alphaId'], n] = now, bars(x, n)
    return [[int(k[0]), *map(float, k[1:5]), float(k[7])] for k in had[1] if live or int(k[6]) < now]


def bars(x, n):
    for q in ('USDT', 'USDC'):
        for i in range(5):
            j = get(WEB3 + f'v1/public/alpha-trade/klines?symbol={x["alphaId"]}{q}&interval=1d&limit={n}')
            if str(j.get('code')) in ('000000', '-1000', '-1121'):  # 后两个是说没有这种行情，换 USDC 再问
                break
            time.sleep(.5 * (i + 1))
        else:
            raise Stop('币安行情太忙，过几分钟再跑一次')
        if j.get('data'):
            return j['data']
    return []


def picks(x, k, R):
    """一个币今天该不该买：收盘高过前 20 天的最高价，当天成交够大。"""
    s = R['small']
    if len(k) < s['high'] + 1 or x.get('offline'):
        return None
    z, hi = k[-1], max(r[2] for r in k[-s['high'] - 1:-1])
    return (hi, min(r[3] for r in k[-s['low'] - 1:-1])) if z[4] > hi and z[5] >= s['volume'] else None


def audit(x):
    """币安的安全报告：(等级, 买卖税里大的那个, 风险条目, 提醒条目)。读不到时等级写“没查到”。"""
    body = json.dumps({'binanceChainId': str(x['chainId']), 'contractAddress': x['contractAddress'], 'requestId': str(uuid.uuid4())}).encode()
    try:
        d = get(WEB3 + 'v1/public/wallet-direct/security/token/audit', body, {'Content-Type': 'application/json'}, 3).get('data') or {}
    except Stop:
        d = {}
    if not d.get('hasResult'):
        return '没查到', '', [], []
    e, hit = d.get('extraInfo') or {}, [(i['riskType'], i['title']) for g in d.get('riskItems') or [] for i in g['details'] if i['isHit'] and i['title'] != 'Token Risk Warning']
    tax = max([float(e[k]) for k in ('buyTax', 'sellTax') if e.get(k) not in (None, '')] or [0])
    return d.get('riskLevelEnum') or '', f'{tax:g}', [SAY.get(t, t) for k, t in hit if k == 'RISK'], [SAY.get(t, t) for k, t in hit if k != 'RISK']


def wallet(address, chains, own):
    """钱包地址是公开的，用它只能看，不能动钱。每个币一行：符号、链、合约、现在多少个、
    买过几次、买到多少个、花了多少、卖过几次、卖掉多少个、收到多少、第一次买、最后一次买卖。"""
    n = lambda v: g(float(v or 0))
    at = lambda ms: f'{dt.datetime.fromtimestamp(int(ms) / 1000, dt.timezone.utc):%Y-%m-%dT%H:%M}' if ms else ''
    out = []
    for c in chains:
        r = get(WEB3 + f'v3/public/wallet-direct/buw/wallet/address/pnl/active-position-list/ai?address={address}&chainId={c}&offset=0', None, {'clienttype': 'web', 'clientversion': '1.2.0'})
        if str(r.get('code')) != '000000':
            raise Stop('读不到钱包')
        for x in (r.get('data') or {}).get('list') or []:
            if (c, x['contractAddress'].lower()) in own and (x.get('buyCnt') or float(x.get('remainQty') or 0) * float(x.get('price') or 0) > 1):
                out.append([x['symbol'], c, x['contractAddress'], n(x.get('remainQty')), str(x.get('buyCnt') or 0), n(x.get('buyQty')), n(x.get('buyAmtUsd')),
                            str(x.get('sellCnt') or 0), n(x.get('sellQty')), n(x.get('sellAmtUsd')), at(x.get('openTime')), at(x.get('lastTxTime'))])
    return out


def purse(A, L):
    """按填了的地址去读：返回 (每个币一行, 真正读到了哪几条链, 有没有读不到的)。别的链不在里面，没看到不等于没有。"""
    own, rows, read = {(str(x['chainId']), x['contractAddress'].lower()) for x in L}, [], []
    try:
        for k, chains in (('wallet', ('56', '1', '8453')), ('sol', ('CT_501',))):
            if A.get(k):
                rows += wallet(A[k], chains, own)
                read += chains
    except Stop:
        return rows, ','.join(read), True
    return rows, ','.join(read), False


def g(x):
    """价格写成普通小数，不写成 1.2e-06，网页和程序才对得上。"""
    return f'{x:.15f}'.rstrip('0').rstrip('.') if abs(x) < 1e-4 else f'{x:.6g}' if x < 1e5 else f'{x:.0f}'


LIST = ('day', 'close', 'btc', 'ma50', 'ma100', 'switch', 'big', 'seen', 'rules', 'read'), ('buy', 'hold', 'wallet')  # 名单里的数字，和一行行的币
LIVE = ('at', 'on', 'day', 'btc', 'line', 'switch', 'big', 'seen', 'rules'), ('rows', 'note')


def stamp(o, kind=LIST):
    """校验码：抄错一个数字，网页就看得出来。"""
    rows = [','.join(r) for k in kind[1] for r in o[k]]
    return hashlib.sha256('|'.join([o[k] for k in kind[0]] + rows).encode()).hexdigest()[:8]


def write(o, kind=LIST):
    """写成要存的文字：一个币一行，好读也好核对。"""
    o['sum'] = stamp(o, kind)
    rows = lambda k: '[' + ','.join('\n  ' + json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in o[k]) + (']' if not o[k] else '\n ]')
    return '{\n ' + ',\n '.join(f'"{k}":' + (rows(k) if k in kind[1] else json.dumps(v, ensure_ascii=False)) for k, v in o.items()) + '\n}\n'


def usd(v):
    return f'{v / 1e4:,.0f} 万美元' if v >= 1e4 else f'{v:,.0f} 美元'


def words(argv):
    return dict(x.split('=', 1) for x in argv if '=' in x), [x for x in argv if '=' not in x]


def main(argv):
    """算今天的名单，印出来。"""
    r = daily(*words(argv))
    if r:
        o, text, T = r
        print('\n==== 发给主人的话（原样发，不要改）====\n' + '\n'.join(T))
        print(f'\n==== 存进记录本：desk/list/{o["day"]}.json（原样存，一个字都不要改）====\n{text}')
        return o


def daily(A, held):
    """今天的名单：(要存的, 写成文字, 发给主人的话)。只核对以前的日子时没有名单。"""
    R, yday = rules(), dt.datetime.now(dt.timezone.utc).date() - DAY
    last, first, pot = D(A['at']) if 'at' in A else yday, D(A.get('from', R['from'])), float(A.get('pot', 100))
    b, s = R['big'], R['small']
    start = min(first, last) - (b['ma'] - 1) * DAY
    K, src = btc(start, last)
    if 'btc' in A and last not in K:
        K[last], src = (float(A['btc']),) * 2, '手填'
    miss = [str(start + i * DAY) for i in range((last - start).days + 1) if start + i * DAY not in K]
    if miss:
        raise Stop(f'缺比特币收盘价 {"、".join(miss[:5])}。只缺昨天的话，查到价格后加 btc=价格 重跑')
    B = big(K, R, first, last)
    c, m50 = B['close'], mean(K, last, s['switch'])
    sw = c > m50
    print(f'比特币 {last} 收盘 {c:,.0f}（{src}）；{s["switch"]} 日均线 {m50:,.0f}；{b["ma"]} 日均线 {B["ma"]:,.0f}，买入线 {B["buy"]:,.0f}，卖出线 {B["sell"]:,.0f}')
    if 'from' in A:
        print('大头的买卖日：', '，'.join(f'{d} {x}' for d, x, _ in B['events']) or '没有')
    if B['lows']:
        print('大头的低买价位：', '，'.join(f'{p:,.0f}' + ('（已碰到）' if hit else '') for p, hit in B['lows']))
    if last != yday:
        return None
    L, want, mine = coins(R, held)
    with cf.ThreadPoolExecutor(32) as ex:
        seen = list(zip(want, ex.map(candles, want)))
    buy, hold, found, old = [], [], set(), []
    shut = int(dt.datetime(last.year, last.month, last.day, tzinfo=dt.timezone.utc).timestamp() * 1000)  # 最后一根日线该是这一天
    for x, k in seen:
        fresh = bool(k) and k[-1][0] == shut
        if mine(x):
            low = min([r[3] for r in k[-s['low'] - 1:-1]] or [0])
            found |= {x['symbol'].lower(), x['contractAddress'].lower()}
            hold.append([x['symbol'], str(x['chainId']), x['contractAddress'], g(k[-1][4] if k else 0), g(low), '拿着' if fresh and sw and k[-1][4] >= low else '卖'])
            old += [] if fresh else [x['symbol']]
        elif fresh:
            p = picks(x, k, R)
            if p:
                buy.append((k[-1][5], x, k[-1][4], *p))
    buy.sort(key=lambda r: -r[0])
    with cf.ThreadPoolExecutor(8) as ex:
        safe = list(ex.map(lambda r: audit(r[1]), buy))
    W, read, blind = purse(A, L)
    now = dt.datetime.now(dt.timezone(dt.timedelta(hours=9)))
    o = {'v': 1, 'by': 'Grok Bot', 'at': f'{now:%Y-%m-%d %H:%M}', 'day': str(last + DAY), 'close': str(last), 'btc': f'{c:.2f}', 'ma50': f'{m50:.2f}', 'ma100': f'{B["ma"]:.2f}',
         'switch': '开' if sw else '关', 'big': B['act'], 'seen': str(len(seen)), 'rules': R['v'], 'read': read,
         'buy': [[x['symbol'], str(x['chainId']), x['contractAddress'], g(p), g(hi), g(low), f'{v:.0f}', a[0], a[1], '、'.join(a[2]), '、'.join(a[3])] for (v, x, p, hi, low), a in zip(buy, safe)],
         'hold': hold, 'wallet': W}
    text = write(o)
    # ---- 发给主人的话 ----
    T, sell = [], [r[0] for r in hold if r[5] == '卖']
    T.append({'买': '大头今天要买：撤掉没成交的低买单，把大头剩下的钱全部买成比特币，中午前做完。', '卖': '大头今天要卖：大头的比特币全部卖成 USDT，中午前做完。'}.get(B['act']) or
             (f'大头不动，拿着比特币。' if B['on'] else f'大头不动，比特币收盘 {c:,.0f}，再涨 {B["buy"] / c - 1:.0%} 才到买入线 {B["buy"]:,.0f}。'))
    if sell:
        T.append(f'小头今天要卖：{"、".join(sell)}，中午前全部卖成 USDT。')
    names = '、'.join(r[1]['symbol'] for r in buy[:8]) + (f' 等 {len(buy)} 个' if len(buy) > 8 else '')
    if sw:
        room = s['max'] - len(hold) + len(sell)
        T.append((f'小头开关开着，今天挑出 {len(buy)} 个：{names}。手上还能放 {room} 个，每个 {pot * s["share"]:.3g} USDT。先别买，到工作台审完再买。' if room > 0 else
                  f'小头开关开着，今天挑出 {len(buy)} 个，不过手上已经有 {len(hold)} 个，满了，今天不买。') if buy else '小头开关开着，今天没有挑到币。')
    else:
        T.append(f'小头开关关着（比特币要收在 {need(K, last, R):,.0f} 以上），今天不买。')
    if old:
        T.append(f'{"、".join(old)} 被币安下架，没有新价格了，所以也要卖。')
    lost = [h for h in held if h.lower() not in found]
    if lost:
        T.append(f'手上的 {"、".join(lost)} 在币安名单里没找到，请主人核对。')
    if blind:
        T.append('钱包这次没读到，不影响名单。')
    return o, text, T


# ---- 看盘 ---- 主人点了“开工”，就照现在的价看一次
def look(A, held, R, now):
    """假装现在就收盘，照一样的规则算一遍。返回 (要存的, 现在的情况 [(记号, 一句话)], 照现在的价会上明天名单的币)。"""
    s, day, first = R['small'], now.date(), D(R['from'])
    yday, start = day - DAY, min(first, day - DAY) - (R['big']['ma'] - 1) * DAY
    K, _ = btc(start, day, True)
    if any(start + i * DAY not in K for i in range((day - start).days + 1)):
        raise Stop('缺比特币的价格')
    B, old = big(K, R, min(first, yday), day), big(K, R, min(first, yday), yday)
    c, line, opened = B['close'], need(K, yday, R), int(dt.datetime(day.year, day.month, day.day, tzinfo=dt.timezone.utc).timestamp() * 1000)
    sw, was = c > line, old['close'] > mean(K, yday, s['switch'])
    L, want, mine = coins(R, held)
    with cf.ThreadPoolExecutor(32) as ex:
        seen = [(x, k) for x, k in zip(want, ex.map(lambda x: candles(x, live=True), want)) if k]
    have, hot, T, wait = [], [], [], '早上 9 点收盘还在'
    if sw != was:
        T.append(('开关开' if sw else '开关关', f'比特币到 {c:,.0f} 了，站上了小头的开关线 {line:,.0f}。{wait}上面，小头才能买。' if sw else f'比特币到 {c:,.0f} 了，掉到小头的开关线 {line:,.0f} 下面。{wait}下面，小头就不能买' + ('，手上的也要全卖。' if held else '。')))
    if B['act'] != '不动':
        T.append((f'大头{B["act"]}', f'比特币到 {c:,.0f} 了，高过大头的买入线 {B["buy"]:,.0f}。{wait}上面，大头就要买。' if B['act'] == '买' else f'比特币到 {c:,.0f} 了，低过大头的卖出线 {B["sell"]:,.0f}。{wait}下面，大头就要卖。'))
    T += [(f'低买{p:.0f}', f'比特币今天碰到低买价 {p:,.0f}。去币安看看，那张买单成交没有。') for p, hit in B['lows'] if hit and (p, True) not in old['lows']]
    for x, k in seen:
        z, row = k[-1], [x['symbol'], str(x['chainId']), x['contractAddress'], g(k[-1][4])]
        if mine(x):
            low = min([r[3] for r in k[-s['low'] - 1:-1]] or [0])
            sell = z[0] == opened and z[4] < low
            have.append(['卖' if sell else '拿着', *row, g(low), f'{z[5]:.0f}'])
            T += [(f'卖{row[2]}', f'{row[0]} 现在 {row[3]}，跌破卖出线 {g(low)} 了。{wait}下面，就要卖。')] if sell else []
        elif z[0] == opened:
            p = picks(x, k, R)
            hot += [['买', *row, g(p[0]), f'{z[5]:.0f}']] if p else []
    hot.sort(key=lambda r: -float(r[6]))
    try:
        hours = (now - when(A['on'])).total_seconds() / 3600
    except (ValueError, TypeError):
        hours = 0
    if hours >= 12:
        T.append((f'久{hours // 12:.0f}', f'已经开工 {hours // 12 * 12:.0f} 个小时了。不用看了，就到工作台点“停下”。'))
    return {'v': 1, 'by': A.get('by', 'Grok Bot'), 'at': f'{now + dt.timedelta(hours=9):%Y-%m-%d %H:%M}', 'on': A['on'], 'day': str(day), 'btc': f'{c:.2f}', 'line': f'{line:.2f}', 'switch': '开' if sw else '关',
            'big': B['act'], 'seen': str(len(seen)), 'rules': R['v'], 'rows': have + hot, 'note': [[t, k] for k, t in T]}, T, hot


def when(t):
    return dt.datetime.fromisoformat(t.replace('Z', '+00:00'))


def tell(o, T, hot):
    """看完一次，给主人的一句话。"""
    n = '、'.join(r[1] for r in hot[:8]) + (f' 等 {len(hot)} 个' if len(hot) > 8 else '')
    return [f'开工了，看了 {o["seen"]} 个币。比特币现在 {float(o["btc"]):,.0f}，照这个价收盘，小头' +
            ('还不能买。' if o['switch'] != '开' else f'能买，会上明天名单的有 {len(hot)} 个：{n}。' if hot else '能买，不过没有币会上明天的名单。')] + [t for _, t in T] + ['已经交给 Claude 评估，结果会写在工作台上。']


def todo(*t):
    print('\n==== 接下来做，一条一条照做 ====\n' + '\n'.join(f'{i}. {x}' for i, x in enumerate(t, 1)) if len(t) > 1 else '\n==== 接下来做 ====\n' + t[0])


def watch(argv):
    """没有钥匙的时候看一次：印出要存的，和接下来要做的。"""
    A, held = words(argv)
    if 'on' not in A:
        return todo('主人没有在开工，到此为止。什么都不用存，一个字都不要发给主人。')
    try:
        o, T, hot = look(A, held, rules(), dt.datetime.now(dt.timezone.utc))
    except Stop as e:
        return todo(f'这次没读到行情（{e}）。什么都不用存，把这句话原样发给主人。')
    print('\n==== 发给主人的话（原样发，不要改）====\n' + '\n'.join(tell(o, T, hot)))
    print(f'\n==== 存进记录本：desk/live.json（原样存，一个字都不要改）====\n{write(o, LIVE)}')
    todo('把上面那段 JSON 原样存进记录本的 desk/live.json，盖掉旧的，分支是 main。', *([f'把 {A["bell"]} 号合并请求关掉，是关掉，不是合并。这是叫 Claude 来评估，它会自己再打开。'] if A.get('bell') else []), '把“发给主人的话”原样发给主人，别的不用说。')
    return o


# ---- 一条命令做完 ---- 用主人给的钥匙直接读写记录本，不用 Grok Bot 一个字一个字抄
API, GAP = 'https://api.github.com/', 600  # GAP：开工以后隔多少秒再看一次


class Shut(Stop):
    """钥匙打不开记录本。"""


def gh(path, method='GET', body=None, tag=''):
    """返回 (状态, 内容, 版本号)。带着上次的版本号去问，没变就回答 304。钥匙只从环境变量拿，不印出来，也不写进文件。"""
    h = {'Authorization': 'Bearer ' + os.environ.get('DESK_KEY', '').strip(), 'Accept': 'application/vnd.github+json', 'User-Agent': 'crypto-desk', **({'If-None-Match': tag} if tag else {})}
    for k in range(4):
        try:
            with ur.urlopen(ur.Request(API + path, data=json.dumps(body).encode() if body else None, headers=h, method=method), timeout=15) as r:
                t = r.read()
                return r.status, json.loads(t) if t else None, r.headers.get('ETag') or ''
        except ue.HTTPError as e:
            if e.code < 500 and e.code != 429:
                return e.code, None, tag
            err = e.code
        except (OSError, ValueError) as e:  # 只说是哪一类错，不印原文，免得把钥匙带出来
            err = type(e).__name__
        time.sleep(.5 * (k + 1))
    raise Stop(f'连不上 GitHub（{err}）')


def read(repo, name, tag=''):
    c, o, tag = gh(f'repos/{repo}/contents/desk/{name}?ref=main', tag=tag)
    return c, base64.b64decode(o['content']).decode() if c == 200 else '', tag


def good(t, kind):
    """是一份好的名单或者看盘结果就给出来，校验码不对就当没有。"""
    try:
        o = json.loads(t)
        return o if stamp(o, kind) == o['sum'] else None
    except (ValueError, KeyError, TypeError):
        return None


def save(repo, name, text, say):
    """别人刚好也在存的时候会撞上，重新读一下再存。"""
    for k in range(6):
        c, o, _ = gh(f'repos/{repo}/contents/desk/{name}?ref=main')
        if c in (200, 404):
            c = gh(f'repos/{repo}/contents/desk/{name}', 'PUT', {'message': say, 'content': base64.b64encode(text.encode()).decode(), 'branch': 'main', **({'sha': o['sha']} if o else {})})[0]
        if c in (200, 201):
            return
        if c not in (409, 422):
            break
        time.sleep(.3 * k + random.random() * .5)
    raise (Shut if c in (401, 403, 404) else Stop)(f'存不进记录本，GitHub 回答 {c}')


def ring(repo):
    """叫 Claude：删掉门铃的分支，那张合并请求就自己关了，Claude 几秒钟就醒，再把它挂回去。已经没有了，就是刚叫过。"""
    try:
        a = json.loads(read(repo, 'account.json')[1])
    except ValueError:
        return
    door = a.get('ask') or a.get('bell') or ''
    if re.fullmatch(r'claude/[\w.-]+', door):
        gh(f'repos/{repo}/git/refs/heads/{door}', 'DELETE')


# ---- 小钱包 ---- 币安官方的 Agentic Wallet，用官方的命令行工具 baw。这一版只登录、看设置、看余额、问价：没有买卖，也没有转账
TOOL, FROZEN, NODE, KIT = '@binance/agentic-wallet@1.13.3', '2026-12-20', 'v22.24.0', {}
USDT = '0x55d398326f99059fF775485246999027B3197955'  # BSC 链上的 USDT
OUT = 'NOT_LOGGED_IN', 'SESSION_EXPIRED'
NO = {'NOT_LOGGED_IN': '没有登录', 'SESSION_EXPIRED': '登录过期了', 'PAIRING_LOCKED': '码错了 3 次，作废了', 'LOGIN_EXPIRED': '过了 5 分钟，作废了', 'NO_PENDING_LOGIN': '上一次的作废了', 'LOGIN_CANCELLED': '在 App 里点了取消',
      'LOGIN_REJECTED': '币安为了安全没让登录', 'CLI_VERSION_UNSUPPORTED': '官方工具太旧，要换新的', 'APP_VERSION_UNSUPPORTED': '币安 App 太旧，要先更新', 'PAIRING_NOT_AVAILABLE': '币安现在不让登录，过一会儿再试'}


class Refused(Stop):
    """官方工具说不行。name 是它给的原因，more 是它附带的东西。"""
    def __init__(self, e):
        super().__init__(NO.get(e.get('name')) or e.get('message') or '没说原因')
        self.name, self.more = e.get('name') or '', e.get('data') or {}


def den():
    """登录信息和官方工具都放在这里，只有这个账户打得开。"""
    d = home().resolve() / 'desk-wallet'
    d.mkdir(mode=0o700, exist_ok=True)
    return d


def kit():
    """官方工具在哪、用什么环境变量跑。版本写死，它用到的东西也只要 FROZEN 那天以前的。电脑更新会把装的东西清掉，没了就重新装。"""
    if KIT:
        return KIT['js'], KIT['env']
    d = den()
    js, who = d / 'node_modules/@binance/agentic-wallet/dist/index.js', d / 'who'  # who：登录信息用它加密，不写死的话，电脑换了网卡就打不开
    if not who.exists():
        who.write_text(uuid.uuid4().hex)
    env = {**{k: v for k, v in os.environ.items() if k != 'DESK_KEY'}, 'PATH': f'{d}/node/bin:' + os.environ.get('PATH', os.defpath), 'BINANCE_BAW_DIR': str(d), 'BINANCE_INSTANCE_ID': who.read_text(), 'NODE_USE_ENV_PROXY': '1', 'NO_COLOR': '1'}

    def run(*a):
        try:
            return subprocess.run(a, env=env, cwd=d, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=240)
        except (OSError, subprocess.TimeoutExpired) as e:
            return subprocess.CompletedProcess(a, 1, '', type(e).__name__)
    if not (re.match(r'(1[89]|[2-9]\d)\.', run('node', '-p', 'process.versions.node').stdout) and run('npm', '--version').returncode == 0):
        name = f'node-{NODE}-linux-{"arm64" if platform.machine() in ("aarch64", "arm64") else "x64"}'
        shutil.rmtree(d / 'node', ignore_errors=True)
        try:
            subprocess.run(['tar', 'xzf', '-'], cwd=d, input=raw(f'https://nodejs.org/dist/{NODE}/{name}.tar.gz', wait=120), check=True)
            (d / name).rename(d / 'node')
        except (OSError, subprocess.SubprocessError) as e:
            raise Stop(f'这台电脑没有 Node，也没装上（{type(e).__name__}）')
    try:
        had = json.loads((js.parent.parent / 'package.json').read_text())['version']
    except (OSError, ValueError, KeyError):
        had = ''
    if had != TOOL.rsplit('@', 1)[1] or not js.exists():
        r = run('npm', 'install', '--prefix', str(d), '--ignore-scripts', '--omit=optional', '--no-audit', '--no-fund', f'--before={FROZEN}', TOOL)
        if r.returncode or not js.exists():
            raise Stop('官方工具没装上：' + (r.stderr.strip().split('\n')[-1][:160] or f'npm 回答 {r.returncode}'))
    KIT.update(js=str(js), env=env)
    return KIT['js'], env


def baw(*a, wait=60):
    """跑一下官方工具，返回它给的东西。"""
    js, env = kit()
    try:
        p = subprocess.run(['node', js, *map(str, a), '--json'], env=env, cwd=env['BINANCE_BAW_DIR'], stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=wait)
        o = json.loads(p.stdout[p.stdout.index('{'):])
    except (OSError, ValueError, subprocess.TimeoutExpired) as e:
        raise Stop(f'小钱包的工具没有回答（{type(e).__name__}）')
    if not o.get('success'):
        raise Refused(o.get('error') or {})
    return o['data']


def price(c, a):
    """这个币现在的价。"""
    v = float((get(WEB3 + f'v4/public/wallet-direct/buw/wallet/market/token/dynamic/info/ai?chainId={c}&contractAddress={a}').get('data') or {}).get('price') or 0)
    if not v > 0:
        raise Stop('读不到现在的价')
    return v


def asked():
    """拿 10 USDT 问一次价，只问不买。挑成交最多的那个币，看官方工具给的价和市场差多少。"""
    x = max((x for x in coins(rules())[1] if str(x['chainId']) == '56'), key=lambda x: float(x.get('volume24h') or 0))
    q = baw('market-order', 'quote', '--binanceChainId', '56', '--fromTokenQty', '10', '--fromToken', USDT, '--toToken', x['contractAddress'])
    return 1 - float(q['toCoinAmount']) * price('56', x['contractAddress']) / 10


def facts(now):
    """小钱包现在的样子：地址、余额、主人在 App 里的设置、能登录到哪天。"""
    c, B = baw('wallet', 'settings'), baw('wallet', 'balance', '--binanceChainId', '56')
    has = lambda f: round(sum(float(x['balance']) for x in B if f(x)), 6)
    return {'at': f'{now + dt.timedelta(hours=9):%Y-%m-%d %H:%M}', 'usdt': has(lambda x: x['address'].lower() == USDT.lower()), 'bnb': has(lambda x: x['symbol'] == 'BNB'), 'limit': float(c.get('dailyLimit') or 0), 'all': bool(c.get('tradeAllTokens')),
            'dev': bool((c.get('devMode') or {}).get('enabled')), 'odd': c.get('abnormalTxnHandling'), 'until': c.get('signInMaxTime') or '', 'idle': c.get('inactiveSignOutTime') or ''}


def wrong(f, now):
    """主人在 App 里的设置哪里不对。"""
    short = f['until'] and when(f['until']) - now < dt.timedelta(7)
    return ([f'每天限额是 {f["limit"]:,.0f} 美元，改成 300'] if not 150 <= f['limit'] <= 1000 else []) + ([] if f['all'] else ['“可交易代币”还不是所有代币，改成所有代币']) + \
        ([f'“最大登录时长”太短，{f["until"][:10]} 就要重新连，改成最长的'] if short else []) + (['把开发者模式关掉'] if f['dev'] else [])


def log(repo, say, **more):
    """把小钱包的样子记进记录本，只改说到的那几样。"""
    try:
        o = json.loads(read(repo, 'auto-log.json')[1] or '{}')
    except ValueError:
        o = {}
    o['wallet'] = {**o.get('wallet', {}), **more}
    save(repo, 'auto-log.json', json.dumps({'v': 1, **o}, ensure_ascii=False, indent=1) + '\n', f'Grok Bot：{say}')


def link(argv):
    """连小钱包。没连就印一个网址给主人，主人发来 6 位码再跑一次，连上以后核对设置、问一次价。"""
    (A, _), now = words(argv), dt.datetime.now(dt.timezone.utc)
    repo, door, on = A.get('repo', ''), den() / 'qr', den() / 'linked'
    cmd, note = f'python3 desk.py wallet repo={repo}', ''

    def out(say, *do):
        print('\n==== 发给主人的话（原样发，不要改，别的不用说）====\n' + say)
        todo(*(do or ['到此为止，不要自己用这个钱包买卖或者转账。']))
    wait = f'主人发来 6 位码以后，马上运行 {cmd} code=那 6 位，再照它印的做。', f'主人说过期了，或者没打开，就重新运行 {cmd}。'
    try:
        with alone():
            if A.get('code'):
                try:
                    baw('auth', 'verify', '--qrCodeId', door.read_text() if door.exists() else '-', '--code', A['code'], wait=330)
                except Refused as e:
                    if e.name == 'PAIRING_CODE_INVALID':
                        return out(f'码不对，还能再试 {e.more.get("attemptsLeft", "几")} 次。看一眼币安 App，再发一次。', *wait)
                    if e.name == 'INVALID_PARAMS':
                        return out('码是 6 位字母或者数字，看一眼币安 App，再发一次。', *wait)
                    if e.name == 'LOGIN_WAITING_CONFIRM':
                        return out('先在币安 App 里点确认，它才会给你 6 位码，再把码发给我。', *wait)
                    note = f'刚才没连上，{e}。重新来一次。'
            try:
                state = baw('wallet', 'status')['status']
            except Refused as e:
                if e.name not in OUT:
                    raise
                state = 'UNCONNECTED'
            if state == 'CREATING':
                return out('币安还在建钱包。过一分钟，再跟我说一次“连小钱包”。')
            if state != 'CONNECTED':
                q = baw('auth', 'signin')
                if q.get('qrCodeId'):
                    door.write_text(q['qrCodeId'])
                    return out(f'{note}点这个网址，会打开币安 App：\n{q["urlForWeb"]}\n在 App 里点确认，它会给你 6 位码，把码发给我。要在 5 分钟内做完。', *wait)
            f = facts(now)
            f['address'] = next((x['address'] for x in baw('wallet', 'address')['addresses'] if x['binanceChainId'] == '56'), '')
            try:
                f['off'], tried = round(asked(), 4), ''
            except (Stop, KeyError, TypeError, ValueError) as e:
                f['off'], tried = None, f'{e}'
            on.write_text(f['at'])
    except Stop as e:
        with contextlib.suppress(Stop):
            log(repo, '小钱包没连上', err=f'{now:%m-%d %H:%M} {getattr(e, "name", "")} {e}')
            ring(repo)
        return out(f'小钱包没连上：{e}。已经告诉 Claude 了。')
    fix = wrong(f, now)
    with contextlib.suppress(Stop):
        log(repo, '小钱包连上了', err='', **f)
        ring(repo)
    out('小钱包连上了。' + (f'还要在币安 App 的 Agentic Wallet 里改：{"；".join(fix)}。' if fix else f'设置都对：一天最多动 {f["limit"]:,.0f} 美元，什么币都能买{"，登录到 " + f["until"][:10] if f["until"] else ""}。') +
        (f'问价也通了，和市场价差 {abs(f["off"]):.1%}。' if f['off'] is not None else f'问价没问成：{tried}。' if f['usdt'] >= 10 else '里面还没有钱，问不了价，以后再试。') + '先不用往里放钱。')


def mind(repo, now):
    """每天碰一下小钱包：两天没人用，币安会让它退出登录。退出了就告诉主人，只说一次。"""
    on = home() / 'desk-wallet' / 'linked'
    if not on.exists():
        return []
    try:
        log(repo, '小钱包还连着', err='', **facts(now))
    except Refused as e:
        if e.name in OUT:
            on.unlink()
            with contextlib.suppress(Stop):
                log(repo, '小钱包退出登录了', err=f'{now:%m-%d %H:%M} {e}')
            return ['小钱包退出登录了。跟我说“连小钱包”，重新连一次。']
    except (Stop, KeyError, TypeError, ValueError):
        pass
    return []


def step(repo, S):
    """看一眼记录本，该做什么就做什么。S 记着上一次看到的，给 {} 就是从头看。返回给主人的话，没有事就是空的。"""
    now, say, call = dt.datetime.now(dt.timezone.utc), [], False
    c, t, tag = read(repo, 'hold.txt', S.get('tag', ''))
    if c == 200:
        S['hold'], S['tag'] = t, tag
    elif c != 304 and (c != 404 or gh(f'repos/{repo}')[0] != 200):
        raise Shut(f'GitHub 回答 {c}')
    (A, held), day = words(S.get('hold', '').split()), str(now.date())
    # 今天的名单还没交，就先交。9 点收盘以后等 3 分钟，价格才定得下来
    if S.get('day') != day and (now.hour, now.minute) >= (0, 3):
        if not good(read(repo, f'list/{day}.json')[1], LIST):
            with contextlib.redirect_stdout(io.StringIO()):
                _, text, say = daily(A, held)
            save(repo, f'list/{day}.json', text, f'Grok Bot：名单 {day}')
            call = True
        S['day'] = day
    on = A.get('on')
    if not on and c == 200:  # 点了开工，没等到结果又点了停下：也看一次，不让主人白点
        try:
            b = json.loads(read(repo, 'bell.json')[1])
            on = b['on'] if b['want'] == '开工' and 0 <= (now - when(b['at'])).total_seconds() < GAP else None
        except (ValueError, KeyError, TypeError):
            pass
    if on and S.get('on') != on:
        o = good(read(repo, 'live.json')[1], LIVE)
        S.update(on=on, told=set(), last=None, mine=False)
        if o and o['on'] == on:  # 已经看过了。是 Claude 替的，自己就再看一遍，只是不再报一次开工
            S.update(mine=o['by'] == 'Grok Bot', last=when(o['at'].replace(' ', 'T') + ':00+09:00'), told={n[1] for n in o['note'] if len(n) > 1} | {'买' + r[3] for r in o['rows'] if r[0] == '买' and o['switch'] == '开'}, date=o['day'])
    if on and (not S['mine'] or A.get('on') and (now - S['last']).total_seconds() >= GAP):
        o, T, hot = look({**A, 'on': on}, held, rules(), now)
        told = {k for k in S['told'] if S.get('date') == o['day'] or k[0] == '久'}
        keys = {k for k, _ in T} | ({'买' + r[3] for r in hot} if o['switch'] == '开' else set())
        save(repo, 'live.json', write(o, LIVE), f'Grok Bot：看盘 {o["at"]}')
        say, call = (say, call or bool(keys - told)) if S['last'] else (tell(o, T, hot), True)  # 第一次一定叫 Claude，以后有新情况才叫
        S.update(last=now, told=told | keys, date=o['day'], mine=True)
    if call:
        ring(repo)
    return say


def home():
    return next((p for p in (pathlib.Path('/workspace'), pathlib.Path.home()) if p.is_dir()), pathlib.Path('.'))


@contextlib.contextmanager
def alone():
    """一台电脑上一次只让一个在做，免得两边交一样的。等不到也照做，多交一次不要紧。"""
    try:
        import fcntl
        f = open(home() / 'desk.lock', 'w')
    except (ImportError, OSError):
        yield
        return
    with f:
        for _ in range(80):
            try:
                fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
                break
            except OSError:
                time.sleep(.5)
        yield


def go(argv):
    """Grok Bot 每次只运行这一条。"""
    A, _ = words(argv)
    repo = A.get('repo', '')
    if not re.fullmatch(r'[\w.-]+/[\w.-]+', repo):
        raise Stop('命令里少了 repo=主人/记录本')
    k = os.environ.get('DESK_KEY', '').strip()
    try:
        if not re.fullmatch(r'github_pat_\w{20,}', k):
            raise Shut('DESK_KEY 不像钥匙，要以 github_pat_ 开头' if k else '程序没有拿到 DESK_KEY')
        with alone():
            say, err = [], ''
            try:
                say = step(repo, {})
            except Shut:
                raise
            except Stop as e:
                err = str(e)
            here(repo, err)
            say = say + mind(repo, dt.datetime.now(dt.timezone.utc))
    except Shut as e:
        bell = f' bell={A["bell"]}' if A.get('bell') else ''
        return todo(f'钥匙没用上（{e}）。这次改用你的 GitHub 连接器，读仓库 {repo} 的 desk/hold.txt，里面只有一行，是运行程序要带的参数。',
                    f'这次是每天的任务，就运行 python3 desk.py，后面带上那一行，把印出来的 JSON 原样存进它写的文件名，分支是 main。这次是开工，就运行 python3 desk.py watch{bell}，后面带上那一行，照它印的做。',
                    f'把程序印的“发给主人的话”原样发给主人，最后加一句：钥匙没用上，{e}。')
    leave(repo)  # 这次没算出来，后台的那个过一会儿会再试
    if err:
        raise Stop(err)
    print('\n==== 发给主人的话（原样发，不要改，别的不用说）====\n' + '\n'.join(say) if say else '都做好了，没有新的事。到此为止，一个字都不要发给主人。')


def here(repo, err):
    """留个记号：Grok Bot 来过，钥匙能写。网页和 Claude 靠它知道接好了没有。"""
    try:
        save(repo, 'grok.json', json.dumps({'v': 1, 'at': f'{dt.datetime.now(dt.timezone(dt.timedelta(hours=9))):%Y-%m-%d %H:%M}', 'err': err}, ensure_ascii=False) + '\n', 'Grok Bot：来过')
    except Shut:
        raise
    except Stop:
        pass


def leave(repo):
    """在后台留一个小程序。上一次留的看到编号换了，自己就停。开不起来也不要紧，主人点开工时 Grok Bot 还会再来。"""
    me = uuid.uuid4().hex[:8]
    try:
        (home() / 'desk-stay.txt').write_text(me)
        with open(home() / 'desk-stay.log', 'w') as f:
            subprocess.Popen([sys.executable, str(pathlib.Path(__file__).resolve()), 'stay', f'repo={repo}', f'id={me}'], stdin=subprocess.DEVNULL, stdout=f, stderr=f, cwd=home(), start_new_session=True)
    except OSError:
        pass


def stay(argv):
    """后台的小程序：每 5 秒看一眼记录本。编号换了、钥匙不能用了，或者一天半没有人来换新的，就自己停。"""
    (A, _), S, bad, end = words(argv), {}, 0, time.time() + 36 * 3600
    while time.time() < end and (home() / 'desk-stay.txt').read_text() == A['id']:
        try:
            with alone():
                step(A['repo'], S)
            bad = 0
        except Shut as e:
            return print(f'停了：{e}', flush=True)
        except Exception as e:
            bad += 1
            print(f'{dt.datetime.now():%m-%d %H:%M:%S} {type(e).__name__} {e}', flush=True)
        time.sleep(min(300, 30 * bad) or 5)


if __name__ == '__main__':
    try:
        DO = {'go': go, 'stay': stay, 'watch': watch, 'wallet': link}
        DO[sys.argv[1]](sys.argv[2:]) if len(sys.argv) > 1 and sys.argv[1] in DO else main(sys.argv[1:])
    except Stop as e:
        sys.exit(f'今天没算出来：{e}')
