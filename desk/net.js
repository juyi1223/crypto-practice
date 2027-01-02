// 所有联网的地方：公开行情、钱包余额、币安只读记录。没有下单、转账的代码
const Net = (() => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), err = (code, more) => Object.assign(new Error(code), { code, ...more });
  async function ask(url, o = {}, ms = 15000, kind = 'json') {
    const ac = new AbortController(), T = setTimeout(() => ac.abort(), ms);
    try { const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', ...o, signal: ac.signal }); if (!r.ok) throw err('http', { s: r.status }); return await r[kind](); } catch (e) { throw e.code ? e : err('offline'); } finally { clearTimeout(T); }
  }
  async function again(f, n = 3) { for (let i = 0; ; i++) try { return await f(); } catch (e) { if (i >= n - 1) throw e; await wait(400 * (i + 1)); } }
  async function pool(list, n, f) { const out = []; let i = 0; await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (i < list.length) { const k = i++; out[k] = await f(list[k], k); } })); return out; }

  // ---- 比特币日线 ---- 返回 {K: {日期: [最低, 收盘]}, src}
  async function unzip(buf) {
    const v = new DataView(buf), b = new Uint8Array(buf); let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw err('zip');
    const c = v.getUint32(e + 16, true), size = v.getUint32(c + 20, true), at = v.getUint32(c + 42, true), from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true);
    return new Response(new Blob([b.slice(from, from + size)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  }
  const S3 = 'https://s3-ap-northeast-1.amazonaws.com/data.binance.vision/data/spot/', day = Core.iso;
  const file = async path => Object.fromEntries((await unzip(await ask(S3 + path, {}, 15000, 'arrayBuffer'))).trim().split('\n').map(l => l.split(',')).filter(r => /^\d/.test(r[0])).map(r => [day(+r[0].slice(0, 13)), [+r[3], +r[4]]]));
  const EXTRA = [
    ['OKX', 'https://www.okx.com/api/v5/market/history-candles?instId=BTC-USDT&bar=1Dutc&limit=10', j => j.data.map(r => [day(+r[0]), [+r[3], +r[4]]])],
    ['Coinbase', 'https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=86400', j => j.map(r => [day(r[0] * 1000), [+r[1], +r[4]]])],
    ['Kraken', 'https://api.kraken.com/0/public/OHLC?pair=XBTUSDT&interval=1440', j => Object.values(j.result).filter(Array.isArray)[0].map(r => [day(r[0] * 1000), [+r[3], +r[4]]])]];
  async function btc(first, last, hint = {}) {
    let K = {}, src = '币安'; const now = Date.now();
    for (const h of ['https://data-api.binance.vision', 'https://api.binance.com']) try { for (const k of await ask(h + '/api/v3/klines?symbol=BTCUSDT&interval=1d&limit=1000', {}, 9000)) if (k[6] < now) K[day(k[0])] = [+k[3], +k[4]]; if (K[last]) break; } catch { }
    const lack = () => { const o = []; for (let d = first; d <= last; d = Core.plus(d, 1)) if (!K[d]) o.push(d); return o; };
    if (lack().length > 1) {  // 币安官方存档：整月的一个文件，当月的一天一个
      const months = [...new Set(lack().map(d => d.slice(0, 7)))].filter(m => m < last.slice(0, 7));
      await pool(months, 4, async m => { try { K = { ...await again(() => file(`monthly/klines/BTCUSDT/1d/BTCUSDT-1d-${m}.zip`), 2), ...K }; } catch { } });
    }
    await pool(lack(), 8, async d => { try { K = { ...await file(`daily/klines/BTCUSDT/1d/BTCUSDT-1d-${d}.zip`), ...K }; } catch { } });
    if (!K[last]) for (const [name, url, f] of EXTRA) try { const v = Object.fromEntries(f(await ask(url, {}, 8000)))[last]; if (v) { K[last] = v; src = name; break; } } catch { }
    if (!K[last] && hint[last]) { K[last] = [hint[last].v, hint[last].v]; src = hint[last].by; }
    const no = lack(); if (no.length) throw err('btc', { days: no }); return { K, src };
  }

  // ---- 钱包 Alpha 列表里的币 ----
  const W = 'https://web3.binance.com/bapi/defi/v1/public/', body = j => { if (j.code !== '000000') throw err('busy'); return j.data; };
  const list = () => again(async () => body(await ask(W + 'wallet-direct/buw/wallet/cex/alpha/all/token/list', {}, 30000)));
  async function candles(x, n = 30) {
    // 有的币没有 USDT 的行情，只有 USDC 的，这时币安回答 -1000 或 -1121
    const now = Date.now(); for (const q of ['USDT', 'USDC']) { const r = await again(async () => { const j = await ask(`${W}alpha-trade/klines?symbol=${x.alphaId}${q}&interval=1d&limit=${n}`, {}, 12000); return /^-(1000|1121)$/.test(j.code) ? [] : body(j); }, 4); if (r && r.length) return r.filter(k => +k[6] < now).map(k => [+k[0], +k[1], +k[2], +k[3], +k[4], +k[7]]); }
    return [];
  }

  // ---- 钱包余额 ---- 地址是公开的，只能看
  const RPC = { 56: ['https://bsc-dataseed.bnbchain.org', 'https://bsc-rpc.publicnode.com', 'https://bsc.drpc.org'], 1: ['https://ethereum-rpc.publicnode.com', 'https://eth.drpc.org'], 8453: ['https://mainnet.base.org', 'https://base-rpc.publicnode.com'], CT_501: ['https://solana-rpc.publicnode.com', 'https://api.mainnet-beta.solana.com'] };
  const rpc = async (url, method, params) => { const j = await ask(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }, 9000); if (j.error || j.result === undefined) throw err('rpc'); return j.result; };
  const isEvm = a => /^0x[0-9a-fA-F]{40}$/.test(a || ''), isSol = a => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a || '');
  const auto = chain => !!RPC[chain], canRead = (chain, w) => String(chain) === 'CT_501' ? isSol(w.sol) : !!RPC[chain] && isEvm(w.wallet);
  const units = (hex, dec) => { const s = BigInt(hex || '0x0').toString().padStart(dec + 1, '0'); return +(s.slice(0, -dec || undefined) + (dec ? '.' + s.slice(-dec) : '')); };
  async function balance(chain, token, w, dec) {
    if (!canRead(chain, w)) throw err('nowallet');
    for (const u of RPC[chain]) try {
      if (String(chain) === 'CT_501') { const r = await rpc(u, 'getTokenAccountsByOwner', [w.sol, { mint: token }, { encoding: 'jsonParsed' }]); return r.value.reduce((s, a) => s + (+a.account.data.parsed.info.tokenAmount.uiAmountString || 0), 0); }
      const hex = await rpc(u, 'eth_call', [{ to: token, data: '0x70a08231' + w.wallet.slice(2).toLowerCase().padStart(64, '0') }, 'latest']);
      if (!/^0x[0-9a-f]+$/i.test(hex)) throw err('rpc'); if (dec == null) dec = parseInt(await rpc(u, 'eth_call', [{ to: token, data: '0x313ce567' }, 'latest']), 16); return units(hex, dec);
    } catch { }
    throw err('rpc');
  }

  // ---- 币安只读记录 ---- 网页不能直接用带钥匙的普通接口，所以走币安官方的 WebSocket 接口。只有下面四个“看”的方法
  const LOOK = ['time', 'account.status', 'myTrades', 'openOrders.status'];
  async function sign(params, secret) {
    const t = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join('&'), k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  function line(url) {
    let ws, n = 0; const back = new Map(), fail = e => { for (const [, r] of back) r.no(e); back.clear(); };
    const open = new Promise((ok, no) => { try { ws = new WebSocket(url); } catch { return no(err('offline')); } const T = setTimeout(() => { no(err('offline')); ws.close(); }, 12000); ws.onopen = () => { clearTimeout(T); ok(); }; ws.onerror = () => { clearTimeout(T); no(err('offline')); fail(err('offline')); }; ws.onclose = () => fail(err('offline')); ws.onmessage = e => { let j; try { j = JSON.parse(e.data); } catch { return; } const r = back.get(j.id); if (!r) return; back.delete(j.id); j.status === 200 ? r.ok(j.result) : r.no(err('binance', { s: j.status, n: j.error && j.error.code, m: j.error && j.error.msg })); }; });
    open.catch(() => { });
    return { close: () => ws && ws.close(), call: async (method, params) => { if (!LOOK.includes(method)) throw err('notallowed'); await open; const id = 'd' + ++n; return new Promise((ok, no) => { back.set(id, { ok, no }); setTimeout(() => { if (back.delete(id)) no(err('offline')); }, 12000); ws.send(JSON.stringify(params ? { id, method, params } : { id, method })); }); } };
  }
  async function binance(cred, url = 'wss://ws-api.binance.com/ws-api/v3') {
    const L = line(url); try {
      const off = (await L.call('time')).serverTime - Date.now(), go = async (m, p = {}) => { const q = { ...p, apiKey: cred.k, timestamp: Math.round(Date.now() + off), recvWindow: 10000 }; return L.call(m, { ...q, signature: await sign(q, cred.s) }); };
      const acc = await go('account.status', { omitZeroBalances: true }), open = await go('openOrders.status', { symbol: 'BTCUSDT' }), deals = await go('myTrades', { symbol: 'BTCUSDT', limit: 1000 });
      const byOrder = new Map(); for (const t of deals) { const o = byOrder.get(t.orderId) || { id: 'bn-' + t.orderId, at: new Date(t.time).toISOString(), side: t.isBuyer ? '买' : '卖', qty: 0, usdt: 0 }; o.qty += +t.qty - (t.isBuyer && t.commissionAsset === 'BTC' ? +t.commission : 0); o.usdt += +t.quoteQty - (!t.isBuyer && t.commissionAsset === 'USDT' ? +t.commission : 0); byOrder.set(t.orderId, o); }
      return { at: Date.now(), coins: acc.balances.map(b => [b.asset, +b.free + +b.locked]).filter(b => b[1] > 0), orders: open.filter(o => o.side === 'BUY').map(o => ({ p: +o.price, qty: +o.origQty - +o.executedQty })), deals: [...byOrder.values()] };
    } finally { L.close(); }
  }
  return { ask, pool, btc, list, candles, balance, auto, canRead, isEvm, isSol, sign, binance, unzip };
})();
if (typeof module !== 'undefined') module.exports = Net;
