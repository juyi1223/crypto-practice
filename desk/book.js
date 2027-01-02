// 记录本：你自己私有仓库里的 desk 文件夹。先记在本机，再存上去；两台设备都改过时合在一起，不会互相盖掉
const Book = (() => {
  const host = location.hostname.split('.'), owner = host.slice(-2).join('.') === 'github.io' ? host[0] : 'local', base = host.slice(-2).join('.') === 'github.io' ? location.pathname.split('/')[1] : 'crypto-practice', repo = `${owner}/${base}-records`, DIR = 'desk/', BR = 'main';
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const KEY = 'desk-key', OLD = base + '-key', DATA = 'desk-data', fit = x => x && typeof x.t === 'string' && x.r === repo ? x : null;
  let c = fit(read(KEY)) || fit(read(OLD)), shared = !fit(read(KEY)) && !!c, D = { trades: [], decide: {}, money: {}, lists: {}, dirty: {}, ...(read(DATA) || {}) };
  const err = (code, s) => Object.assign(new Error(code), { code, s });
  async function api(path, o = {}, t = c && c.t) {
    if (!t) throw err('nokey'); let r; const ac = new AbortController(), T = setTimeout(() => ac.abort(), 20000);
    try { r = await fetch('https://api.github.com/' + path, { ...o, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ac.signal, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${t}`, ...(o.body ? { 'Content-Type': 'application/json' } : {}) } }); } catch { throw err('offline'); } finally { clearTimeout(T); }
    if (r.ok) return r.status === 204 ? null : r.json(); let m = ''; try { m = (await r.json()).message || ''; } catch { }
    throw err(r.status === 401 ? 'key' : r.status === 409 || r.status === 422 && /sha/i.test(m) ? 'conflict' : r.status === 404 ? 'missing' : r.status === 429 || r.status === 403 && /rate limit/i.test(m) ? 'busy' : r.status === 403 ? 'readonly' : 'server', r.status);
  }
  const enc = s => { const b = new TextEncoder().encode(s); let x = ''; for (let i = 0; i < b.length; i += 8192) x += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(x); }, dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), z => z.charCodeAt(0)));
  async function get(p) { try { const f = await api(`repos/${repo}/contents/${DIR}${p}?ref=${BR}`); let b = f.content; if (!b && f.size) b = (await api(`repos/${repo}/git/blobs/${f.sha}`)).content; return { text: dec(b || ''), sha: f.sha }; } catch (e) { if (e.code === 'missing') return null; throw e; } }
  const json = async p => { const f = await get(p); if (!f) return null; try { return JSON.parse(f.text); } catch { return { broken: true }; } };
  const names = async dir => { try { return (await api(`repos/${repo}/contents/${DIR}${dir}?ref=${BR}`)).filter(f => f.type === 'file').map(f => f.name); } catch (e) { if (e.code === 'missing') return []; throw e; } };
  const put = async (p, text, sha, message) => { try { await api(`repos/${repo}/contents/${DIR}${p}`, { method: 'PUT', body: JSON.stringify({ message, content: enc(text), branch: BR, ...(sha ? { sha } : {}) }) }); } catch (e) { throw e.code === 'missing' ? err('readonly', 404) : e; } };

  // 开工还是停下，写在 hold.txt 那一行的最后：on=开始的时间，或者 off=停下的时间。两台设备都点过，听后点的
  const workOf = t => { const m = /(?:^|\s)(on|off)=(\S+)/.exec(t || ''); return m ? { on: m[1] === 'on', at: m[2] } : null; }, later = (a, b) => !a || b && b.at > a.at ? b : a;
  // 门铃：记录本里一直开着两张合并请求。把它的分支删掉，请求自己就关了，订阅它的几秒钟就醒。“开工”那张 Grok Bot 和 Claude 都听，“叫 Claude”那张只有 Claude 听。分支叫什么，写在 account.json 的 bell 和 ask 里
  const door = () => D.bell && D.bell.want !== '开工' && D.ask || D.door || '', real = () => /^claude\/[\w.-]+$/.test(door());
  async function ring() {
    let ok = false; if (real() && Date.now() - D.bell.u < 36e5) try { await api(`repos/${repo}/git/refs/heads/${door()}`, { method: 'DELETE' }); ok = true; } catch (e) { if (e.code === 'offline' || e.code === 'busy') throw e; }
    const last = Math.max(D.rang || 0, D.other || 0); D.rang = ok ? Date.now() : Date.now() - last < 6e5 ? last : 0;  // 门铃不在，可是十分钟内有哪台设备按过：Claude 正在过来
  }
  // 门铃又挂上了，就是 Claude 来了
  const hung = async () => { if (!real() || !D.rang) return false; try { await api(`repos/${repo}/git/ref/heads/${door()}`); return true; } catch { return false; } };
  // 只问一句记录本有没有新东西，不把文件都读一遍
  let tip = ''; const head = async () => (await api(`repos/${repo}/git/ref/heads/${BR}`)).object.sha, moved = async () => await head() !== tip;

  // 每一样东西存在哪个文件、怎么合、怎么写成文字。done：存好以后再做什么
  const out = o => JSON.stringify(o, null, 1) + '\n', newer = (a, b) => (b && (b.u || 0) >= (a && a.u || 0) ? b : a) || {};
  const DOC = {
    trades: { file: () => 'trades.json', parse: t => JSON.parse(t).rows || [], join: (a, b) => Core.join(a, b), text: v => '{"v":1,"rows":[' + v.map(r => '\n' + JSON.stringify(r)).join(',') + '\n]}\n', mine: () => D.trades, keep: v => { D.trades = v; }, say: '买卖记录' },
    money: { file: () => 'money.json', parse: t => JSON.parse(t), join: (a, b) => (b.u || 0) >= (a.u || 0) ? { ...a, ...b } : { ...b, ...a }, text: out, mine: () => D.money, keep: v => { D.money = v; }, say: '金额和钱包地址' },
    decide: { file: d => `decide/${d}.json`, parse: t => JSON.parse(t).coins || {}, join: (a, b) => { const o = { ...a }; for (const k in b) o[k] = newer(a[k], b[k]); return o; }, text: (v, d) => out({ v: 1, day: d, by: '主人在网页上点的', coins: v }), mine: d => D.decide[d] || {}, keep: (v, d) => { D.decide[d] = v; }, say: '买不买' },
    list: { file: d => `list/${d}.json`, parse: t => t, join: (a, b) => b || a, text: v => v, mine: d => D.lists[d] || '', keep: (v, d) => { D.lists[d] = v; }, say: '贴进来的名单' },
    hold: { file: () => 'hold.txt', parse: t => t, join: a => { D.work = later(workOf(a), D.work); return holdLine(); }, text: v => v, mine: () => holdLine(), keep: v => { if (v && typeof v === 'object') D.work = v; }, say: '给 Grok Bot 的参数' },
    // 自动买卖的开关。网页只能停下、重新打开，别的都照原来的
    auto: { file: () => 'auto.json', parse: t => JSON.parse(t), join: (a, b) => (b.u || 0) >= (a.u || 0) ? { ...a, on: b.on, u: b.u } : a, text: out, mine: () => D.auto || {}, keep: v => { D.auto = v; }, say: '自动买卖' },
    bell: { file: () => 'bell.json', parse: t => JSON.parse(t), join: (a, b) => { if (a.u !== b.u) D.other = a.u; return newer(a, b); }, text: out, mine: () => D.bell || {}, keep: v => { D.bell = v; }, done: ring, say: '叫 Claude' } };
  let holdLine = () => '\n'; const wire = f => { holdLine = f; };
  const keep = () => write(DATA, D), id = (n, d) => d ? n + ' ' + d : n;
  function mark(n, v, d) { DOC[n].keep(v, d); delete D.dirty[id(n, d)]; D.dirty[id(n, d)] = Date.now(); if (n === 'trades' || n === 'money') D.dirty.hold = Date.now(); keep(); return push(); }
  async function one(key) {
    const [n, d] = key.split(' '), o = DOC[n], f = o.file(d);
    for (let i = 0; i < 5; i++) {
      const at = D.dirty[key], r = await get(f); let old = null; if (r) try { old = o.parse(r.text); } catch { }
      const v = old === null ? o.mine(d) : o.join(old, o.mine(d)), t = o.text(v, d);
      try { if (!r || r.text !== t) await put(f, t, r && r.sha, `工作台：${o.say}${d ? ' ' + d : ''}`); } catch (e) { if (e.code === 'conflict') { await new Promise(x => setTimeout(x, 300 + Math.random() * 700)); continue; } throw e; }
      if (o.done) await o.done(); if (D.dirty[key] === at) { o.keep(v, d); delete D.dirty[key]; } keep(); return;
    }
    throw err('conflict');
  }
  let chain = Promise.resolve(), last = null; const left = () => Object.keys(D.dirty).length;
  function push() { if (!c) return Promise.resolve(false); return chain = chain.then(async () => { last = null; for (const k of Object.keys(D.dirty)) try { await one(k); } catch (e) { last = e.code; break; } return !left(); }); }
  // 从记录本读，和本机的合在一起
  async function pull(day) {
    const R = {}; try { tip = await head(); } catch (e) { if (e.code !== 'missing') throw e; } await Promise.all([['trades'], ['money'], ['decide', day]].map(async ([n, d]) => { const r = await get(DOC[n].file(d)); if (r) try { DOC[n].keep(DOC[n].join(DOC[n].parse(r.text), DOC[n].mine(d)), d); } catch { R.broken = DOC[n].file(d); } }));
    const [list, review, account, recaps, hold, live, bell, bot, auto, ran] = await Promise.all([get(`list/${day}.json`), json(`review/${day}.json`), json('account.json'), names('recap'), get('hold.txt'), get('live.json'), json('bell.json'), json('grok.json'), json('auto.json'), json('auto-log.json')]);
    D.work = later(workOf(hold && hold.text), D.work) || null; if (bell && bell.u > (D.bell ? D.bell.u : 0)) { D.bell = bell; D.rang = bell.u; }  // 别的设备叫的，这里也看得到走到哪一步
    D.auto = auto && !auto.broken ? 'auto' in D.dirty ? DOC.auto.join(auto, D.auto) : auto : null; if (!ran || !ran.broken) D.ran = ran;  // 程序自己的账只读不写
    if (account) { D.door = account.bell || ''; D.ask = account.ask || ''; } const here = await hung(); keep();
    const newest = recaps.filter(f => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort().pop(); return { ...R, list: list ? list.text : D.lists[day] || null, review, account, bot, live: live && live.text, here, recap: newest ? await json('recap/' + newest) : null };
  }
  // 以前的日子点过什么。过完的一天读一次就不会再变，记在 D.past 里
  async function history() { if (!c) return; const P = D.past = D.past || {}, miss = (await names('decide')).map(f => f.slice(0, -5)).filter(d => /^\d{4}-\d\d-\d\d$/.test(d) && d < Core.clock().day && !P[d]).sort().slice(-60); await Net.pool(miss, 6, async d => { const r = await get(`decide/${d}.json`); if (r) try { D.decide[d] = DOC.decide.join(DOC.decide.parse(r.text), D.decide[d] || {}); P[d] = 1; } catch { } }); keep(); return miss.length; }
  async function open(t) {
    t = t.trim(); if (!/^github_pat_\w{20,}$/.test(t)) throw err('shape'); const r = await api(`repos/${repo}`, {}, t); if (!r.private) throw err('public'); const old = c; c = { t, r: repo };
    try { const f = await get('hold.txt'); await put('hold.txt', f && f.text || '\n', f && f.sha, '工作台：接上一台设备'); } catch (e) { c = old; throw e; }
    shared = false; if (!write(KEY, c)) { c = old; throw err('store'); } D.dirty = { ...D.dirty, ...(D.trades.length ? { trades: 1 } : {}), ...(D.money.u ? { money: 1 } : {}) }; for (const d in D.decide) D.dirty['decide ' + d] = 1; keep();
  }
  const close = () => { write(KEY, null); c = null; shared = false; };
  const newKey = (name, say) => `https://github.com/settings/personal-access-tokens/new?name=${name}&description=${encodeURIComponent(say)}&expires_in=366&contents=write`, keyUrl = newKey('crypto-desk', '选币工作台用，只能读写记录本'), botKeyUrl = newKey('grok-bot-desk', '给 Grok Bot 用，只能读写记录本');
  return { get on() { return !!c; }, get shared() { return shared; }, get data() { return D; }, get left() { return left(); }, get last() { return last; }, owner, base, repo, keyUrl, botKeyUrl, mark, push, pull, moved, history, open, close, wire, get, json, put, read, write };
})();
