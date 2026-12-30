// 把存档和操作记录存到你自己的私有 GitHub 仓库。钥匙只留在这台设备上
const GH = (() => {
  const K = 'crypto-practice-key', host = location.hostname.split('.'), owner = host.slice(-2).join('.') === 'github.io' ? host[0] : 'local', name = location.pathname.split('/')[1] || 'crypto-practice', repo = `${owner}/${/\.html$/.test(name) ? 'crypto-practice' : name}-records`;
  let c = null; const sha = {}; try { const x = JSON.parse(localStorage.getItem(K)); if (x && typeof x.t === 'string' && x.r === repo) c = x; } catch { }
  const err = (code, s) => Object.assign(new Error(code), { code, s });
  async function api(path, o = {}, t = c?.t) {
    if (!t) throw err('nokey'); let r; const ac = new AbortController(), T = setTimeout(() => ac.abort(), 20000);
    try { r = await fetch('https://api.github.com/' + path, { ...o, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ac.signal, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${t}`, 'X-GitHub-Api-Version': '2022-11-28', ...(o.body ? { 'Content-Type': 'application/json' } : {}) } }); } catch { throw err('offline'); } finally { clearTimeout(T); }
    if (r.ok) return r.status === 204 ? null : r.json(); let m = ''; try { m = (await r.json()).message || ''; } catch { }
    throw err(r.status === 401 ? 'key' : r.status === 409 || r.status === 422 && /sha/i.test(m) ? 'conflict' : r.status === 404 ? 'missing' : r.status === 429 || r.status === 403 && /rate limit/i.test(m) ? 'busy' : r.status === 403 ? 'readonly' : 'server', r.status);
  }
  const enc = s => { const b = new TextEncoder().encode(s); let x = ''; for (let i = 0; i < b.length; i += 8192) x += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(x); }, dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), z => z.charCodeAt(0)));
  // 没有这个文件时返回 null
  async function get(p) { try { const f = await api(`repos/${repo}/contents/${p}`); sha[p] = f.sha; let b = f.content; if (!b && f.size) b = (await api(`repos/${repo}/git/blobs/${f.sha}`)).content; return dec(b || ''); } catch (e) { if (e.code === 'missing') { delete sha[p]; return null; } throw e; } }
  async function put(p, text, message) { const body = JSON.stringify({ message, content: enc(text), ...(sha[p] ? { sha: sha[p] } : {}) }); try { const r = await api(`repos/${repo}/contents/${p}`, { method: 'PUT', body, keepalive: body.length < 6e4 }); sha[p] = r.content.sha; } catch (e) { if (e.code === 'missing') throw err('readonly', 404); throw e; } }
  // 试一试这把钥匙：要能看到仓库，仓库要是私有的
  async function open(t) {
    t = t.trim(); if (!/^github_pat_\w{20,}$/.test(t)) throw err('shape'); const r = await api(`repos/${repo}`, {}, t); if (!r.private) throw err('public');
    const old = c, id = c?.id || Math.random().toString(36).slice(2, 8); c = { t, r: repo, id, at: Date.now() };
    try { await get(`devices/${id}.json`); await put(`devices/${id}.json`, JSON.stringify({ id, name: device(), at: new Date().toISOString() }), `接上一台设备：${device()}`); } catch (e) { c = old; throw e; }
    localStorage.setItem(K, JSON.stringify(c));
  }
  const device = () => /iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) ? 'iPad' : /Android/.test(navigator.userAgent) ? '安卓手机' : /Mac/.test(navigator.userAgent) ? 'Mac 电脑' : /Windows/.test(navigator.userAgent) ? 'Windows 电脑' : '这台设备';
  const close = () => { c = null; localStorage.removeItem(K); for (const k in sha) delete sha[k]; };
  const keyUrl = `https://github.com/settings/personal-access-tokens/new?name=${encodeURIComponent(name.slice(0, 40))}&description=${encodeURIComponent('模拟交易软件用，只能读写练习记录')}&expires_in=366&contents=write`;
  return { get on() { return !!c; }, get id() { return c?.id || ''; }, get at() { return c?.at || 0; }, repo, keyUrl, get, put, open, close, device };
})();
