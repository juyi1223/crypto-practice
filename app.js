// 页面、任务和存档
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const view = $('#view'), LES = STAGES.flatMap((s, i) => s.lessons.map(l => ({ ...l, stage: i })));
const byId = id => LES.find(l => l.id === id);
const KEY = 'shallow-end-v1', TYPES = { market: '市价', limit: '限价', stop: '止损', oco: '止盈止损', tp: '止盈', stopl: '限价止盈止损', trail: '跟踪委托' };
let S, L = null, V = 'home', cloud = false, cloudT = 0, writing = false, dirty = false, play = 0, playT = 0, tab = 'hold', sel = null;
const touched = {}; const untouch = () => { for (const k in touched) delete touched[k]; };
let F = { c: 'BTC', side: 'buy', type: 'market', amt: '', p: '', tp: '', sp: '', cb: '1', act: '' }, bar = 4, tf = 60;
const isL = () => S.mode === 'l', acc = () => isL() ? S.live : S.acct, setDec = () => { Eng.mode.live = isL() && !L; };
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), p2 = x => String(x).padStart(2, '0');
const lday = ms => { const d = new Date(ms); return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`; }, ltime = ms => { const d = new Date(ms); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const when = t => isL() ? ltime(t) : dayHour(t), dayOf = t => isL() ? lday(t) : day(t);
const WHYS = { trend: '顺着趋势', dip: '跌到支撑', break: '突破前高', news: '看到消息', feel: '凭感觉', follow: '跟着别人', test: '只是练手' };
const EXS = { plan: '按计划', turn: '买入理由没了', fear: '害怕继续跌', greed: '怕利润没了', cash: '想换别的' };
const whyT = r => (r.why || []).map(w => WHYS[w]).join('、') + (r.txt ? `（${esc(r.txt)}）` : '');

/* ---------- 存档 ---------- */
// 全部清零。u 有值时，现货账户里直接放 u 个 USDT，银行卡是 0
const zeroAll = (s, u = 0) => { const got = s.w.got; Tm.use(s.tm = Tm.fresh(s.tm)); s.live = Eng.freshLive(); s.w = Pay.fresh(); if (u) { s.live.cash = s.live.net = u; s.w.bank = 0; s.w.start = u * Pay.MID; s.w.got = got; } s.fu = { ...Fut.fresh(), ok: s.fu.ok }; s.all = []; s.cal = {}; s.day = null; s.gr = []; delete s.old1; };
const cleanAll = o => {
  const s = { done: {}, colors: o?.colors === 'cn' ? 'cn' : 'intl', saved: +o?.saved || 0, ms: null, acct: Eng.clean(o?.acct), mode: o?.v === 3 ? (o.mode === 'h' ? 'h' : 'l') : o?.ms ? 'h' : 'l', v: 3, live: Eng.clean(o?.live, 1), w: Pay.clean(o?.w), seen: { c2c: o?.seen?.c2c ? 1 : 0 }, hide: o?.hide ? 1 : 0, nosy: o?.nosy ? 1 : 0, ma: o?.ma ? 1 : 0, rsi: o?.rsi ? 1 : 0, im: ['ma', 'ema', 'boll', ''].includes(o?.im) ? o.im : 'ma', is: ['macd', 'kdj', 'rsi'].includes(o?.is) ? o.is : '', qk: o?.qk ? 1 : 0, fu: Fut.clean(o?.fu), tm: Tm.clean(o?.tm) };
  const nn = x => Number.isFinite(+x) ? +x : 0; s.fav = [...new Set(Array.isArray(o?.fav) ? o.fav : [])].filter(c => Eng.COINS[c]); s.all = (Array.isArray(o?.all) ? o.all : s.live.eq).filter(Array.isArray).slice(-760).map(x => [0, 1, 2, 3].map(i => nn(x[i])));
  s.cal = {}; for (const [k, v] of Object.entries(o?.cal || {})) if (/^\d{4}-\d\d-\d\d$/.test(k)) s.cal[k] = nn(v); s.day = o?.day && /^\d{4}-\d\d-\d\d$/.test(o.day.k) ? { k: o.day.k, o: nn(o.day.o), l: nn(o.day.l) } : null;
  const G = Array.isArray(o?.gr) ? o.gr : s.live.log.filter(x => x.side === 'buy' && x.why).map(x => ({ t: x.t, k: 's', c: x.c, sd: 1, r: x.risk, ok: x.why.length && x.psp > 0 && x.risk > 0 && x.risk <= 0.0105 ? 1 : 0, why: x.why })); s.gr = G.filter(x => x && Eng.COINS[x.c]).slice(0, 300).map(x => ({ t: nn(x.t), k: x.k === 'f' ? 'f' : 's', c: x.c, sd: x.sd < 0 ? -1 : 1, r: nn(x.r), ok: x.ok ? 1 : 0, why: (Array.isArray(x.why) ? x.why : []).filter(w => Eng.WHY.includes(w)) }));
  for (const l of LES) if (o?.done?.[l.id]) s.done[l.id] = 1;
  if (o?.old1) s.old1 = o.old1; else if (o?.live && +o.live.v !== 2 && o.live.log?.length) s.old1 = o.live; // 第二版的当前行情账户，只留底
  s.gd = {}; for (const d of DR) if (o?.gd?.[d.id]) s.gd[d.id] = 1;
  s.g = null; const g = o?.g, gd = g && DR.find(d => d.id === g.id), num0 = x => { const r = {}; for (const [k, v] of Object.entries(x && typeof x === 'object' ? x : {})) if (typeof v === 'number') r[k] = v; else if (k === 'c' && Eng.COINS[v]) r[k] = v; else if (k === 'res' && Array.isArray(v)) r[k] = v.map(Number).filter(Number.isFinite).slice(0, 9); return r; };
  if (gd) s.g = { id: gd.id, i: Math.min(gd.s.length - 1, Math.max(0, g.i | 0)), st: -1, solo: g.solo ? 1 : 0, n: num0(g.n), b: num0(g.b), then: DR.some(d => d.id === g.then) ? g.then : '', les: byId(g.les) ? g.les : '', ...(gd.own ? { keep: Eng.clean(g.keep) } : {}) }; else if (g?.keep) s.acct = Eng.clean(g.keep);
  if (o?.ms && MISSIONS[o.ms.id] && byId(o.ms.lesson)) s.ms = { id: o.ms.id, lesson: o.ms.lesson, i: Math.min(MISSIONS[o.ms.id].length - 1, Math.max(0, +o.ms.i || 0)), h: +o.ms.h || 0 };
  s.rz = 1;
  return s;
};
let localAt = 0; function local() { localAt = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } }
function save(auto) { S.saved = Math.max(Date.now(), S.saved + 1, al.b + 1); if (auto !== 1) mark({ m: S.saved }); local(); dirty = true; clearTimeout(cloudT); cloudT = setTimeout(push, 5000); }
/* ---------- 同步到自己的 GitHub 仓库 ---------- */
// b 是上次和仓库对齐时那份存档的时间，m 是本机最后一次动手操作的时间，s 是本机最近往仓库存过的几份
const BK = KEY + '-base', al = { b: 0, m: 0, s: [] }; let pushAt = 0, choose = false, pulling = false, hold = false, fails = 0; const sy = { at: 0, err: '' };
try { const x = JSON.parse(localStorage.getItem(BK)); if (x?.b >= 0) Object.assign(al, x); } catch { }
const mark = x => { Object.assign(al, x); try { localStorage.setItem(BK, JSON.stringify(al)); } catch { } }, setBase = b => mark({ b });
const later = () => { clearTimeout(cloudT); cloudT = setTimeout(cloud ? push : pull, Math.min(3e5, 4e3 * 2 ** fails++)); }, stuck = c => ['key', 'readonly', 'missing', 'two'].includes(c);
const played = s => Object.keys(s.done).length + Object.keys(s.gd).length + s.live.log.length + s.fu.log.length + s.w.ords.length + s.acct.log.length > 0;
async function push(now) {
  clearTimeout(cloudT); if (!GH.on || !dirty || writing || pulling || choose) return;
  if (!cloud) { if (!stuck(sy.err)) later(); return; }
  if (now !== true && Date.now() - pushAt < 3e4) { cloudT = setTimeout(push, 3e4); return; }
  writing = true; dirty = false; pushAt = Date.now(); const t = S.saved; mark({ s: [...al.s.slice(-7), t] });
  try { await GH.put('progress.json', JSON.stringify(S), `进度 ${ltime(Date.now())}，${GH.device()}`); setBase(t); sy.at = Date.now(); sy.err = ''; fails = 0; }
  catch (e) { dirty = true; pushAt = 0; sy.err = e.code || 'server'; if (sy.err === 'conflict') cloud = false; if (!stuck(sy.err)) later(); }
  writing = false; if (dirty && !sy.err) cloudT = setTimeout(push, 3e4); paintSync();
}
function adopt(raw) { S = cleanAll(raw); Tm.use(S.tm); oid = txid = 0; local(); setBase(S.saved); dirty = false; setDec(); fitMode(); if (sheet.open) sheet.close(); paintAll(); beat(true); runW(); coach(); }
// 看看仓库里有没有别的设备存的新进度
async function pull() {
  if (!GH.on || pulling || writing || choose || FF.on) return; pulling = true; clearTimeout(cloudT);
  try {
    const f = await GH.get('progress.json'), raw = f && JSON.parse(f), t = +raw?.saved || 0; if (FF.on) throw Object.assign(new Error('ff'), { code: 'busy' });
    sy.err = ''; sy.at = Date.now(); fails = 0; cloud = true;
    if (!raw) { if (played(S)) dirty = true; }
    else if (t > al.b) { if (al.s.includes(t)) setBase(t); else if (S.saved > al.b && al.m > al.b && played(S)) pick2(raw); else adopt(raw); }
  } catch (e) { cloud = false; sy.err = e.code || 'server'; if (!stuck(sy.err)) later(); }
  pulling = false; paintSync(); if (cloud) { push(); pushJ(); }
}
// 两边都有新的操作，让用户自己选
function pick2(raw) {
  choose = true; const r = cleanAll(raw), one = (x, n, k) => { const q = Eng.equity(x.live) + Fut.equity(x.fu) + x.w.fund; return `<button class="pk2" data-pk2="${k}"><b>${n}</b><span class="mut sm">最后操作 ${ltime(x.saved)}<br>平台里 ${n2(q)} USDT，现货成交 ${x.live.log.length} 笔，合约记录 ${x.fu.log.length} 条，学过 ${Object.keys(x.done).length} 节课</span></button>`; };
  openSheet(`<h2>两份进度，用哪一份？</h2><p>这台设备和你的 GitHub 仓库里，都有新的操作。选一份接着用，另一份会存进仓库的 conflicts 文件夹，不会丢。</p>${one(S, '这台设备上的', 'me')}${one(r, 'GitHub 仓库里的', 'gh')}`);
  const end = () => { sheet.removeEventListener('click', f); sheet.removeEventListener('close', shut); choose = false; }, shut = () => { end(); cloud = false; sy.err = 'two'; paintSync(); if (V === 'home') render(); };
  const f = e => {
    const k = e.target.closest('[data-pk2]')?.dataset.pk2; if (!k) return; end(); const lose = JSON.stringify(k === 'me' ? raw : S);
    GH.put(`conflicts/${new Date().toISOString().replace(/[:.]/g, '-')}.json`, lose, '没选用的一份进度').catch(() => { });
    if (k === 'gh') adopt(raw); else { setBase(+raw.saved || 0); save(); sheet.close(); push(true); } toast('好了，另一份也留着。');
  };
  sheet.addEventListener('click', f); sheet.addEventListener('close', shut);
}
// 操作记录：每一步都记一条，按天存到自己的云端，方便以后复盘
const JKEY = 'shallow-end-j-v1'; let J = [], jT = 0, jBusy = false, jAt = 0;
try { const a = JSON.parse(localStorage.getItem(JKEY)); if (Array.isArray(a)) J = a.filter(x => x && +x.at > 0); } catch { }
const saveJ = () => { try { localStorage.setItem(JKEY, JSON.stringify(J)); } catch { } };
function note(k, o = {}) { jAt = Math.max(Date.now(), jAt + 1); J.push({ at: jAt, m: S.mode, ...(isL() ? {} : { t: S.acct.t }), ...(S.g ? { g: S.g.id } : {}), k, ...o }); if (J.length > 6000) J.splice(0, J.length - 6000); saveJ(); if (J.length === 1 || !jT) { clearTimeout(jT); jT = setTimeout(() => { jT = 0; pushJ(); }, 3e4); } }
async function pushJ() {
  if (!GH.on || !cloud || jBusy || !J.length) return; jBusy = true;
  const days = {}; for (const x of J) (days[lkey(x.at)] ||= []).push(x);
  try {
    for (const d in days) {
      const p = `journal/${d}.json`; let old = []; try { old = JSON.parse(await GH.get(p) || '[]'); } catch (e) { if (e.code) throw e; } const seen = new Set(old.map(x => x.at + x.k));
      const add = days[d].filter(x => !seen.has(x.at + x.k)), all = [...old, ...add].sort((a, b) => a.at - b.at);
      if (add.length) await GH.put(p, '[\n' + all.map(x => JSON.stringify(x)).join(',\n') + '\n]\n', `记录 ${d}，新增 ${add.length} 条`); J = J.filter(x => !days[d].includes(x)); saveJ();
    }
  } catch (e) { if (e.code === 'key' || e.code === 'readonly') sy.err = e.code; else { clearTimeout(jT); jT = setTimeout(pushJ, 6e4); } }
  jBusy = false; paintSync();
}
const lkey = t => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const rec = r => { const o = { c: r.c, side: r.side, type: r.type }; for (const k of ['p', 'usd', 'fee', 'pnl', 'size', 'risk', 'psp', 'ptp', 'R']) if (r[k] != null) o[k] = +r[k].toPrecision(7); for (const k of ['why', 'txt', 'amt', 'q', 'sp', 'auto']) if (r[k] != null) o[k] = r[k]; return o; };
const noteFill = r => { note('fill', { ...rec(r), eq: Math.round(Eng.equity(acc()) * 100) / 100 }); if (isL()) { if (r.side === 'buy' && r.why) PR.grade('s', r); PR.stamp(1); const i = Pay.got(S.w, r.side, Eng.now()); if (i >= 0) setTimeout(() => doneStep(i, r), 0); } };
/* ---------- 小零件 ---------- */
const words = s => s.replace(/\[\[(.+?)\]\]/g, (_, w) => `<button class="word" data-w="${w}">${w}</button>`);
let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }
const sheet = $('#sheet');
function openSheet(html) { sheet.innerHTML = html; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; if (S?.g) setTimeout(coach, 0); }
sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('[data-close]')) sheet.close(); });
document.addEventListener('click', e => { const w = e.target.closest?.('[data-w]'); if (w && WORDS[w.dataset.w]) openSheet(`<h2>${w.dataset.w}</h2><p>${WORDS[w.dataset.w]}</p><button class="btn" data-close>知道了</button>`); });

/* ---------- 学习 ---------- */
function drList() {
  const nx = drNext(), n = DR.filter(d => S.gd[d.id]).length;
  return `<h2 class="lh">跟我做</h2><p class="mut">不用做题。在练习页面上一步一步操作，每一步都会指给你看。已完成 ${n} / ${DR.length}</p><ol class="drs">${DR.map((d, i) => `<li><button data-dr="${d.id}" class="${S.gd[d.id] ? 'ok' : d === nx ? 'next' : ''}"><i>${S.gd[d.id] ? '✓' : i + 1}</i><span><b>${d.t}</b><small>${d.s2}</small></span><em>${S.gd[d.id] ? '再做' : d === nx ? '开始' : ''}</em></button></li>`).join('')}</ol>`;
}
function learn() {
  const nx = LES.find(l => !S.done[l.id]), n = LES.filter(l => S.done[l.id]).length;
  view.innerHTML = `<div class="wrap"><header class="htop"><h1 style="flex:1;font-size:22px">学习</h1><a class="ico" href="#words" aria-label="词典">${ic('book')}</a></header>
  ${drList()}<h2 class="lh">课程</h2><p class="mut">已完成 ${n} / ${LES.length} 节</p><div class="prog"><i style="width:${n / LES.length * 100}%"></i></div>
  ${nx ? `<button class="btn ghost" data-go="${nx.id}" style="width:100%">${n ? '继续' : '开始'}：${nx.t}</button>` : ''}
  <div style="margin-top:14px">${STAGES.map((s, i) => { const d = s.lessons.filter(l => S.done[l.id]).length; return `<details class="stage" ${s.lessons.some(l => l.id === nx?.id) || (!nx && i === STAGES.length - 1) ? 'open' : ''}><summary><div><b>第 ${i + 1} 阶段：${s.n}</b><span class="mut sm">${s.note}</span></div><em>${s.lessons.length ? `${d} / ${s.lessons.length}` : '制作中'}</em></summary>
  ${s.lessons.length ? `<ol class="les">${s.lessons.map(l => `<li><button data-go="${l.id}" class="${S.done[l.id] ? 'ok' : l.id === nx?.id ? 'next' : ''}"><i></i><span>${l.t}</span><em>${S.done[l.id] ? '学过' : l.c.some(c => c.k === 'm' || c.k === 'g') ? '要动手' : ''}</em></button></li>`).join('')}</ol>` : `<p class="soon">${s.soon || '还在制作。'}</p>`}</details>`; }).join('')}</div></div>`;
}

/* ---------- 课程 ---------- */
const lesson = $('#lesson');
function openLesson(id, i = 0) { stop(); $('#toast').classList.remove('on'); L = { id, i, score: 0 }; setDec(); lesson.hidden = false; document.body.style.overflow = 'hidden'; card(); }
function closeLesson() { L = null; setDec(); beat(); lesson.hidden = true; lesson.innerHTML = ''; document.body.style.overflow = ''; if (V !== 'learn') location.hash = '#learn'; else render(); }
function card() {
  const l = byId(L.id), n = l.c.length, c = l.c[L.i], end = L.i >= n, pass = !l.exam || L.score >= l.exam;
  const X = '<button class="x" data-x aria-label="退出这一节"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button>';
  let body, btn = '继续', off = false;
  if (end) {
    if (pass && !S.done[l.id]) { S.done[l.id] = 1; note('done', { id: l.id }); save(); }
    const qn = l.c.filter(x => x.k === 'q').length;
    const nx = LES[LES.findIndex(x => x.id === l.id) + 1];
    body = l.exam && !pass ? `<h2>答对 ${L.score} / ${qn}，还差一点</h2><p>对 ${l.exam} 道算过。刚才的解释都看过了，再考一次多半能过。</p>` : `<h2>${l.exam ? `答对 ${L.score} / ${qn}，通过了` : '记住这几句'}</h2><ul class="sum">${l.sum.map(s => `<li><span>${words(s)}</span></li>`).join('')}</ul>`;
    btn = l.exam && !pass ? '再考一次' : nx ? `下一节：${nx.t}` : '回到首页';
  } else {
    body = (c.svg || (c.pic ? PIC(c.pic, c.h) : '')) + (c.h ? `<h2>${c.h}</h2>` : '') + (c.p || []).map(p => `<p>${words(p)}</p>`).join('');
    if (c.k === 'q') { body = `<h2>${words(c.q)}</h2><div class="opts"></div><div class="say" hidden aria-live="polite"></div>`; off = true; if (LES2DR[l.id]) body += `<button class="dob" data-dr="${LES2DR[l.id]}"><b>看不懂题目？动手做一遍</b><small>${DR.find(d => d.id === LES2DR[l.id]).t}</small></button>`; }
    if (c.k === 'w') { body += '<div class="wg"></div><div class="say" hidden aria-live="polite"></div>'; off = true; }
    if (c.k === 'g') btn = '开始动手';
    if (c.k === 'm') btn = S.ms?.lesson === l.id ? '回到练习区继续' : '去练习区';
  }
  lesson.innerHTML = `<div class="ltop">${X}<div class="rope" role="img" aria-label="第 ${Math.min(L.i + 1, n)} 步，共 ${n} 步">${l.c.map((_, i) => `<b class="${i < L.i ? 'on' : ''}"></b>`).join('')}</div><button class="ask" data-ask>问老师</button></div><div class="lbody"><div class="lin">${body}</div></div><div class="lfoot">${c?.k === 'g' ? '<button class="btn ghost" data-skipc>以后再做</button>' : c?.k === 'q' && !l.exam ? '<button class="btn ghost" data-skipc>跳过这题</button>' : ''}<button class="btn" data-next ${off ? 'disabled' : ''}>${btn}</button></div>`;
  const ok = () => { $('[data-next]', lesson).disabled = false; };
  const say = (html) => { const s = $('.say', lesson), first = s.hidden; s.hidden = false; s.innerHTML = html; if (first) s.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  if (c?.k === 'q') {
    // 选项顺序打乱，避免总是同一个位置对
    const os = c.o.map((o, i) => [o, Math.random()]).sort((a, b) => a[1] - b[1]).map(x => x[0]), box = $('.opts', lesson); let over = false;
    box.innerHTML = os.map((o, i) => `<button data-o="${i}">${words(o[0]).replace(/<button[^>]*>|<\/button>/g, '')}</button>`).join('');
    box.onclick = e => {
      const b = e.target.closest('[data-o]'); if (!b || over) return; const o = os[+b.dataset.o];
      b.className = o[1] ? 'good' : 'bad'; if (!o[1]) note('wrong', { id: l.id, q: c.q.slice(0, 60), pick: o[0].slice(0, 60) });
      if (l.exam) { over = true; if (o[1]) L.score++; else $$('button', box)[os.findIndex(x => x[1])].className = 'good'; }
      if (o[1]) over = true;
      say(`<b class="t">${o[1] ? '对了' : '不对'}</b>${words((l.exam && !o[1] ? o[2] + ' 正确的是：' + os.find(x => x[1])[2] : o[2]).replace(/^对[，。]/, ''))}${!o[1] && !l.exam ? ' 再选一次。' : ''}`);
      if (over) ok();
    };
  }
  if (c?.k === 'w') { const g = $('.wg', lesson), run = () => W[c.w](g, m => { say(m); ok(); }); if (Eng.ready()) run(); else { g.innerHTML = '<p class="cen">正在载入真实行情…</p>'; const id = L.id, i = L.i; load('old').then(() => { if (L?.id === id && L.i === i) run(); }, () => { g.innerHTML = '<p>行情没有载入成功。请检查网络，然后重新打开页面。</p>'; }); } }
}
lesson.addEventListener('click', e => {
  if (e.target.closest('[data-x]')) return closeLesson();
  if (e.target.closest('[data-skipc]')) { const c = byId(L.id).c[L.i]; if (c.k === 'q') note('qskip', { id: L.id, q: c.q.slice(0, 60) }); L.i++; card(); return; }
  if (!e.target.closest('[data-next]')) return;
  const l = byId(L.id), c = l.c[L.i];
  if (c?.k === 'm') { startMission(c.m, l.id); return; }
  if (c?.k === 'g') { startDrill(c.g); return; }
  if (L.i >= l.c.length) {
    if (l.exam && L.score < l.exam) return openLesson(l.id);
    const nx = LES[LES.findIndex(x => x.id === l.id) + 1]; return nx ? openLesson(nx.id) : closeLesson();
  }
  L.i++; card();
});

/* ---------- 练习任务 ---------- */
const has = c => Eng.freeCoin(S.acct, c) > 0, any = () => Object.keys(S.acct.hold).some(has);
const MISSIONS = {
  market: [
    { t: '用市价买入 1,000 USDT 的 BTC', how: '选“买入”和“市价”，金额填 1000，再点“买入 BTC”。', c: 'BTC', hl: '#go', on: (e, r) => e === 'fill' && r.side === 'buy' && r.c === 'BTC' },
    { t: '让时间过一天', how: '点“+1天”，看看价格去了哪里。', hl: '[data-skip="24"]', h: 24 },
    { t: '把 BTC 全部卖出', how: '先看下面“持仓”是赚是亏。再选“卖出”，点 100%，然后点“卖出 BTC”。', c: 'BTC', hl: '.bs .sell', on: (e, r) => e === 'fill' && r.side === 'sell' && !S.acct.hold.BTC },
  ],
  limit: [
    { t: '挂一张比现价低的限价买单', how: '选“买入”和“限价”，点一两次“−1%”把价格调低，金额填 500，再下单。', c: 'BTC', hl: '#types [data-t=limit]', on: (e, r) => e === 'order' && r.side === 'buy' },
    { t: '等价格来找你', how: '点几次“+1天”。实在等不到，就在“挂单”里撤掉，也算完成。', hl: '[data-skip="24"]', on: (e, r) => (e === 'fill' && r.type === 'limit') || (e === 'cancel' && r.side === 'buy') },
  ],
  stop: [
    { t: '用市价买入 500 USDT 的 ETH', how: '上方切到 ETH，选“买入”和“市价”，金额填 500。', c: 'ETH', hl: '#go', skip: () => has('ETH'), on: (e, r) => e === 'fill' && r.side === 'buy' && r.c === 'ETH' },
    { t: '给 ETH 设一张止损单', how: '选“卖出”，订单类型选“市价止盈止损”，触发价比现价低 5% 左右，数量点 100%。', c: 'ETH', hl: '.bs .sell', on: (e, r) => e === 'order' && r.sp && r.c === 'ETH' },
    { t: '让时间走一周', how: '点“+1周”。价格碰到止损价，系统会自动帮你卖掉。', hl: '[data-skip="168"]', h: 168, back: 1, on: (e, r) => e === 'fill' && r.type === 'stop' },
  ],
  oco: [
    { t: '用市价买入 500 USDT 的任意一种币', how: '先选币，再选“买入”和“市价”，金额填 500。', hl: '#go', skip: any, on: (e, r) => e === 'fill' && r.side === 'buy' },
    { t: '同时设好止盈和止损', how: '选“卖出”和“止盈止损”。试试止盈 +6%、止损 −3%，数量点 100%。', hl: '.bs .sell', pick: () => has(F.c) ? F.c : Object.keys(S.acct.hold).find(has), on: (e, r) => e === 'order' && r.type === 'oco' },
    { t: '放手，等结果', how: '点“+1周”，直到其中一边成交。', hl: '[data-skip="168"]', back: 1, on: (e, r) => e === 'fill' && (r.type === 'tp' || r.type === 'stop') },
  ],
  plan: [
    { t: '按计划买一笔，最多亏总资金的 1%', how: '点“买入”，选理由，检查止损，再点“按 1% 算好金额”，最后确认。', hl: '#go', on: (e, r) => (e === 'fill' && r.side === 'buy' && r.why && r.risk > 0 && r.risk <= 0.0105) || (e !== 'time' && (heldRisk() ?? 1) <= 0.0105) },
    { t: '不插手，等它自己结束', how: '点“+1天”，直到止损或止盈成交。', hl: '[data-skip="24"]', on: (e, r) => e === 'fill' && r.side === 'sell' },
  ],
};
// 手上写过理由的持仓，跌到已挂的止损会亏总资产的多少；没有完整止损就是 null
function heldRisk() {
  const A = S.acct, out = [];
  for (const [c, h] of Object.entries(A.hold)) { const st = A.orders.filter(o => o.c === c && o.sp), avg = h.cost / h.q; if (h.why?.length && st.reduce((s, o) => s + o.q, 0) >= h.q * 0.999) out.push(st.reduce((s, o) => s + o.q * Math.max(0, avg - o.sp), 0) / Eng.equity(A)); }
  return out.length ? Math.min(...out) : null;
}
const planStep = () => !isL() && S.ms?.id === 'plan' && S.ms.i === 0;
// 第一步没通过时，说清楚原因，并让人可以往下走
function planHelp() {
  if (!planStep()) return null; const r = heldRisk();
  if (r != null) return { how: `你已经买了，也挂了止损。但跌到止损会亏总资产的 ${(r * 100).toFixed(1)}%，超过了 1%，所以没有自动通过。下次在计划里点“按 1% 算好金额”就行。`, go: 1 };
  if (Object.values(S.acct.hold).some(h => h.why?.length)) return { how: '你已经买了，但还没有挂止损。选“卖出”和“止损”，数量点 100%，再下单。' };
  return null;
}
function startMission(id, lid) {
  shown = ''; if (isL()) { S.mode = 'h'; note('mode'); }
  if (S.ms?.lesson !== lid) S.ms = { id, lesson: lid, i: 0, h: 0 };
  L = null; setDec(); lesson.hidden = true; lesson.innerHTML = ''; document.body.style.overflow = '';
  settle(); save(); location.hash = '#trade'; if (V === 'trade') render(); else route(); scrollTo(0, 0);
}
function settle() { const m = S.ms && MISSIONS[S.ms.id]; if (!m || !Eng.ready(Eng.seg(S.acct.t).id)) return; while (m[S.ms.i].skip?.()) S.ms.i++; const c = m[S.ms.i].c ?? m[S.ms.i].pick?.(); if (c) F.c = c; }
let msDone = null, shown = '';
function emit(e, r) {
  const ms = S.ms; if (!ms || isL()) return; const m = MISSIONS[ms.id], st = m[ms.i];
  if (e === 'time') ms.h += r;
  if (e === 'cancel' && st.back != null && r.side === 'sell') { ms.i = st.back; ms.h = 0; return; }
  if (!(st.on?.(e, r) || (st.h && e === 'time' && ms.h >= st.h))) return;
  ms.i++; ms.h = 0;
  if (ms.i >= m.length) { msDone = ms.lesson; S.ms = null; S.done[msDone] = 1; note('done', { id: msDone }); save(); return; }
  const f = F.c; settle(); if (F.c !== f) { F.amt = F.p = F.tp = F.sp = ''; untouch(); }
}
function finishMission() { if (!msDone) return ''; return '<button class="btn" data-msdone>任务完成，回到课程</button>'; }
sheet.addEventListener('click', e => { if (e.target.closest('[data-msdone]')) sheet.close(); });
sheet.addEventListener('close', () => { if (msDone) { const id = msDone; msDone = null; S.mode = 'l'; openLesson(id, byId(id).c.length); } });

/* ---------- 当前行情 ---------- */
// 手指按着的时候不重画，不然按钮会在手底下换掉，点了没反应
let press = 0; addEventListener('pointerdown', () => { press = 1; }, true); for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, () => { setTimeout(() => { press = 0; }, 60); }, true);
let beatT = 0, beating = false, again = false, lErr = '', lAt = 0, sending = false, cx = ''; // cx：K 线页看的是哪个合约，空就是现货
const cc = () => V === 'chart' && cx ? cx + '.P' : V === 'fut' ? FX.X.c + '.P' : F.c, perps = () => [...new Set([...Object.keys(S.fu.pos), ...S.fu.orders.map(o => o.c)])].map(c => c + '.P'), isT = v => v === 'trade' || v === 'chart' || v === 'fut';
const errT = e => e?.code === 'nofile' ? '行情文件还没有下载好。连上网再点一次，下载过以后没网也能用。' : '暂时算不出价格，等一下会自动再试。';
const spots = A => [...new Set(['BTC', F.c, ...Object.keys(A.hold), ...A.orders.map(o => o.c)])], isMk = v => v === 'home' || v === 'market';
async function beat(force) {
  clearTimeout(beatT); if (!isL() || document.hidden) return;
  paintSync(); beatT = setTimeout(beat, lErr ? 5e3 : isT(V) ? 1000 - Eng.now() % 1000 + 5 : 2e3);
  if (L || FF.on) return; if (beating) { again = true; return; }
  beating = true; const A = S.live, FA = S.fu, c = cc(), k = tf, v = V, now = Date.now(), gap = Eng.now() - A.at, fgap = Eng.now() - FA.at, fills = [], ff = [];
  try {
    await Live.init();
    const need = [...new Set([...spots(A), ...perps(), ...(v === 'fut' || v === 'chart' ? [c] : [])])];
    if (force === true || isMk(v) || !lAt) await Live.tickers(); else for (const x of need) await Live.ticker(x);
    if (v === 'chart' && Live.stale(c, k)) await Live.candles(c, k);
    // 离开过一段时间：把这段时间的行情补上，检查挂单和仓位
    const bars = async (cs, from) => { const o = {}, to = Eng.now(); for (const x of cs) o[x.replace('.P', '')] = await Live.since(x, from, to); return o; };
    if (!hold) {
      if (gap > 2500 && A.orders.length) { const b = await bars([...new Set(A.orders.map(o => o.c))], A.at); if (S.live === A && !sending) fills.push(...Eng.catchUp(A, b)); }
      if (fgap > 2500 && perps().length) { const b = await bars(perps(), FA.at); if (S.fu === FA && !sending) ff.push(...Fut.catchUp(FA, b)); }
      if (S.live === A && !sending) fills.push(...Eng.tick(A)); if (S.fu === FA && !sending) ff.push(...Fut.tick(FA));
    }
    lErr = ''; lAt = Date.now();
  } catch (e) { lErr = errT(e); if (!e?.code) console.error(e); }
  beating = false; if (!isL() || S.live !== A || S.fu !== FA) { if (again) { again = false; beat(); } return; }
  for (const f of fills) noteFill(f); for (const f of ff) FX.noteF(f); PR.stamp(fills.length + ff.length);
  if (fills.length + ff.length) save(1); else if (Date.now() - localAt > 8e3) local();
  if (!L && !press) {
    if (V === 'trade') { if ($('#form') && Eng.Q[F.c]?.book) live(); else render(); } else if (V === 'fut') { if ($('#xf') && Eng.Q[cc()]?.book) FX.live(); else render(); } else if (V === 'chart') { if ($('#k') && ready1()) live(); else render(); }
    else if (isMk(V)) { const el = $('#rows'), bl = $('#bal'), t = $('#mt'); if (el) el.innerHTML = coinRows(); if (bl) bl.innerHTML = balH(); if (t) t.textContent = `${stampT()}点一个币，看它的 K 线。`; } else if (V === 'assets' && (at !== 'rev' || fills.length || $('.wait'))) render();
  }
  const real = ff.filter(f => f.k !== 'fund' && f.k !== 'fail'); if (ff.some(f => f.k === 'fail')) toast('有一张合约委托触发了，但保证金不够，已经自动撤销。');
  if (real.length && !L) { if (sheet.open || fills.length) queue.push(() => FX.fillSheet(real)); else FX.fillSheet(real); }
  if (fills.length && !sheet.open && !L) fillSheet(fills); else if (fills.length) toast(`有 ${fills.length} 笔挂单成交了，在“历史成交”里看。`);
  if (again) { again = false; beat(); }
}
const stampT = () => lErr || (lAt ? '模拟行情，每秒更新。涨跌节奏取自 2023 到 2026 年的真实历史。' : '');
function setMode(m) {
  if (m === S.mode) return; stop(); S.mode = m;
  setDec(); note('mode'); F.amt = F.p = F.tp = F.sp = ''; untouch(); sel = null; save(); render(); beat();
}
const waitL = () => `<div class="wait">${lErr ? `<p>${lErr}</p><button class="btn" data-fresh>再试一次</button>` : '<p>正在准备行情…</p>'}</div>`;

/* ---------- 交易 ---------- */
const svgI = { play: '<svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>' };
const chips = () => `<div class="chips">${Eng.HC.map(c => `<button data-c="${c}" class="${c === F.c ? 'on' : ''}">${c}</button>`).join('')}</div>`;
function trade() {
  if (isL()) return tradeL(); if (!Eng.HC.includes(F.c)) F.c = 'BTC'; if (tab === 'oh') tab = 'log';
  view.innerHTML = `<div class="ms" id="ms" hidden></div><div class="wrap">${topTabs('h')}<div class="pair"><b>历史练习</b><span class="mut sm">重放过去的真实行情</span><span class="g"></span>${askB}</div>${chips()}<div class="tgrid"><div>
  <div class="px" id="px"></div>
  <div class="clock"><time id="tm"></time><button data-play aria-label="播放或暂停"></button><button data-skip="1">+1时</button><button data-skip="24">+1天</button><button data-skip="168">+1周</button></div>
  <div class="ints">${[[1, '1时'], [4, '4时'], [24, '1日']].map(([n, t]) => `<button data-b="${n}" class="${n === bar ? 'on' : ''}">${t}</button>`).join('')}<span></span><button data-ind="ma" aria-pressed="${!!S.ma}" class="ind">均线</button><button data-ind="rsi" aria-pressed="${!!S.rsi}" class="ind">RSI</button></div>
  <p class="read" id="rd"></p><div id="k"></div><div id="ri"></div></div>
  <div class="desk"><div id="form"></div><div class="bk" id="bk"></div></div></div>
  <div class="tabs">${[['hold', '持仓'], ['ord', '挂单'], ['log', '记录']].map(([k, n]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div><div id="pn"></div>
  <p class="fine">价格是真实历史，买卖盘是按当时价格模拟的。钱是虚拟的。每次成交收 0.1% 手续费。这里的盈亏不代表真实交易会有同样结果。</p></div>`;
  form(); live();
}
const adj = (id, k, n, v) => `<div class="fld"><span>${n}</span><div><input id="${id}" data-f="${k}" inputmode="decimal" autocomplete="off" aria-label="${n}" value="${v}"><button data-adj="${k}" data-m="0.99" aria-label="${n}降低 1%">−1%</button><button data-adj="${k}" data-m="1.01" aria-label="${n}提高 1%">+1%</button></div></div>`;
function form() {
  const c = F.c, s = F.side === 'sell'; if ((!s && (F.type === 'oco' || (F.type === 'stop' && !isL()))) || (!isL() && (F.type === 'stopl' || F.type === 'trail'))) F.type = 'market';
  if (isL()) return formL(); defaults();
  const price = (k, n) => adj('f-' + k, k, n, F[k]);
  $('#form').innerHTML = `<div class="bs"><button class="buy ${s ? '' : 'on'}" data-side="buy">买入</button><button class="sell ${s ? 'on' : ''}" data-side="sell">卖出</button></div>
  <div class="types ${s ? '' : 'two'}" id="types">${(s ? ['market', 'limit', 'stop', 'oco'] : ['market', 'limit']).map(t => `<button data-t="${t}" class="${t === F.type ? 'on' : ''}">${t === 'oco' ? '止盈止损' : TYPES[t]}</button>`).join('')}</div>
  ${F.type === 'limit' ? price('p', s ? '你愿意卖的价格' : '你愿意买的价格') : ''}${F.type === 'oco' ? price('tp', '止盈价，涨到就卖') : ''}${F.type === 'stop' || F.type === 'oco' ? price('sp', '止损价，跌到就卖') : ''}
  <div class="fld"><span>${s ? `卖多少 ${c}` : '花多少 USDT'}</span><div><input id="f-amt" data-f="amt" inputmode="decimal" autocomplete="off" aria-label="${s ? '数量' : '金额'}" value="${F.amt}" placeholder="0"></div></div>
  <div class="pct">${[25, 50, 75, 100].map(p => `<button data-pct="${p}">${p}%</button>`).join('')}</div>
  <p class="pre" id="pre"></p><button class="go ${F.side}" id="go">${s ? '卖出' : '买入'} ${c}</button>`;
  pre(); pulse();
}
// 价格框的默认值跟着行情走，直到用户自己改过
function defaults() {
  const now = Eng.px(acc(), F.c), def = (k, m) => { if (touched[k] && num(F[k]) > 0) return; F[k] = (now * m).toFixed(Eng.din(F.c, now * m)); const i = $('#f-' + k); if (i) i.value = F[k]; };
  if (isL() && (F.type === 'stop' || F.type === 'stopl')) { const m = F.side === 'buy' ? 1.01 : 0.97; def('sp', m); if (F.type === 'stopl') def('p', m * (F.side === 'buy' ? 1.001 : 0.999)); return; }
  if (F.type === 'limit') def('p', 1); if (F.type === 'oco') def('tp', 1.06); if (F.type === 'stop' || F.type === 'oco') def('sp', F.type === 'oco' ? 0.97 : 0.95);
}
const num = x => { const v = parseFloat(String(x).replace(/[,，\s]/g, '')); return Number.isFinite(v) ? v : NaN; };
function pre() {
  if (!$('#pre')) return; if (isL()) return preL();
  const A = acc(), c = F.c, a = num(F.amt), el = $('#pre'); if (!el) return; let m;
  if (F.side === 'buy') {
    const p = F.type === 'limit' ? num(F.p) : a > 0 ? Eng.walkBuy(A, c, a).avg : 0;
    m = `可用 ${n2(Eng.freeCash(A))} USDT`;
    if (a > 0 && p > 0) m += `<br>约得到 ${Eng.fmtQ(c, a / p * (1 - Eng.FEE))} ${c}<br>手续费约 ${n2(a * Eng.FEE)} USDT`;
  } else {
    const h = A.hold[c]; m = `可卖 ${Eng.fmtQ(c, Eng.freeCoin(A, c))} ${c}`;
    const res = p => { const net = a * p * (1 - Eng.FEE), g = net - a * h.cost / h.q; return `<b class="${ud(g)}">${sg(g)}</b>`; };
    if (h && a > 0) {
      if (F.type === 'market') { const w = Eng.walkSell(A, c, a); m += `<br>约得到 ${n2(w.usd * (1 - Eng.FEE))} USDT<br>这笔盈亏约 ${res(w.avg)}`; }
      if (F.type === 'limit' && num(F.p) > 0) m += `<br>成交后盈亏约 ${res(num(F.p))}`;
      if (F.type === 'oco' && num(F.tp) > 0) m += `<br>到止盈约 ${res(num(F.tp))}`;
      if ((F.type === 'stop' || F.type === 'oco') && num(F.sp) > 0) m += `<br>到止损约 ${res(num(F.sp))}`;
    }
  }
  el.innerHTML = m;
}
function live() {
  if (isL()) {
    if (V === 'trade' && $('#form')) { const q = Eng.Q[F.c], e = $('#pchg'); e.className = `sm ${ud(q.chg)}`; e.textContent = pc(q.chg); bookView(); panel(); defaults(); sync(document.activeElement?.dataset?.f); pre(); }
    else if (V !== 'chart' || !$('#k')) return; const t = $('#tm'); if (t) t.textContent = `${stampT()}${lAt && !lErr && V === 'trade' ? '' : ''}`;
    if (V === 'trade') return;
  } else if (V !== 'trade' || !$('#k')) return;
  const A = acc(), c = isL() ? cc() : F.c, lv = isL(), q = Eng.Q[c], p = Eng.px(A, c), g = lv ? q.chg : Eng.chg(c, A.t), d1 = lv ? null : Eng.candles(c, A.t, 1, 24);
  $('#px').innerHTML = `<div><span class="mut sm">${Eng.COINS[c].n} ${lv && cx ? `${cx}USDT 永续` : `${c}/USDT`}</span><strong class="${lv ? tickD(c, p) : ''}">${Eng.fmtP(c, p)}</strong><span class="${ud(g)}">${pc(g)}</span> <span class="mut sm">24 小时</span></div><dl><dt>24 时最高</dt><dd>${Eng.fmtP(c, lv ? q.hi : Math.max(...d1.map(x => x.h)))}</dd><dt>24 时最低</dt><dd>${Eng.fmtP(c, lv ? q.lo : Math.min(...d1.map(x => x.l)))}</dd>${lv && cx ? `<dt>标记价格</dt><dd>${Eng.fmtP(c, Fut.mark(S.fu, cx))}</dd>` : ''}${lv ? `<dt>24 时成交额</dt><dd>${q.vol ? vol(q.vol) : ''}</dd>` : `<dt>总资产</dt><dd>${n0(Eng.equity(A))}</dd>`}</dl>`;
  if (lv) { chart(); depth(); return; }
  { $('#tm').textContent = dayHour(A.t); $('[data-play]').innerHTML = play ? svgI.pause : svgI.play; }
  chart(); bookView(); panel(); defaults(); pre(); mission();
}
const lastP = {}; const tickD = (c, p) => { const x = lastP[c] ||= { p, d: '' }; if (p !== x.p) { x.d = p > x.p ? 'up' : 'down'; x.p = p; } return x.d; }; // 比上一秒涨了还是跌了
let K;
const MAC = ['var(--l1)', 'var(--l2)', 'var(--l3)'];
function chart() {
  const A = acc(), lv = isL(), c = lv ? cc() : F.c, fx = lv && cx, el = $('#k'), w = el.clientWidth, n = Math.max(24, Math.min(110, Math.floor((w - 58) / (lv ? 7 : 8)))), all = lv ? Live.shown(c, tf) : Eng.candles(c, A.t, bar, n + (S.ma ? 99 : S.rsi ? 40 : 0)), cs = all.slice(-n), h = A.hold[c], v = all.map(x => x.c);
  const lines = fx ? FX.lines(cx) : []; if (h && !fx) lines.push({ p: h.cost / h.q, label: '你的均价' });
  if (!fx) for (const o of A.orders) if (o.c === c) { if (o.up != null) { lines.push({ p: o.sp, label: '触发价' }); continue; } if (o.p) lines.push({ p: o.p, label: o.side === 'buy' ? '挂单买' : o.type === 'oco' || o.auto ? '止盈' : '挂单卖' }); if (o.sp) lines.push({ p: o.sp, label: '止损' }); }
  if (sel != null && sel >= cs.length) sel = null;
  const bo = lv && S.im === 'boll' ? Eng.boll(v) : null, ma = (bo ? [['上轨', bo.up], ['中轨', bo.mid], ['下轨', bo.dn]] : (lv ? S.im : S.ma) ? [7, 25, 99].filter(k => !lv || k < v.length).map(k => [lv ? `${S.im.toUpperCase()}${k}` : `均线 ${k}`, (lv && S.im === 'ema' ? Eng.ema : Eng.sma)(v, k)]) : []).map(([k, z], i) => ({ k, v: z.slice(-cs.length), col: MAC[i] })), i = sel ?? cs.length - 1;
  K = kline(cs, { c, w, h: innerWidth < 900 ? 250 : 380, vol: 1, lines: lines.slice(0, 6), ma, fit: !!bo, local: lv, marks: (fx ? FX.marks(cx) : A.log).filter(r => (fx || r.c === c) && r.t >= (lv ? cs[0].ms : cs[0].s) && (!lv || r.t < cs[cs.length - 1].me)).slice(0, 14), sel });
  el.innerHTML = K.svg;
  const x = cs[i], r = x.c / x.o - 1;
  $('#rd').innerHTML = `${sel == null ? '最新一根' : (lv ? ltime(x.ms) : dayHour(x.s - 1)) + ' 起'}：<b class="${ud(r)}">${Math.abs(r) < 5e-5 ? '平 0.00%' : (r >= 0 ? '涨 ' : '跌 ') + pc(r)}</b><br>开 ${Eng.fmtA(c, x.o)}，高 ${Eng.fmtA(c, x.h)}，低 ${Eng.fmtA(c, x.l)}，收 ${Eng.fmtA(c, x.c)}${ma.length ? `<br>${ma.map(m => `<span class="lg"><i style="background:${m.col}"></i>${m.k}：${m.v[i] == null ? '不够长' : Eng.fmtA(c, m.v[i])}</span>`).join(' ')}` : ''}`;
  const ri = $('#ri'); if (lv) { ri.innerHTML = S.is ? PR.sub(S.is, all, cs.length, w, i) : ''; return; } if (!S.rsi) { ri.innerHTML = ''; return; }
  const k = Eng.rsi(v).slice(-n), W = w - 58, bw = W / cs.length, Y = z => 6 + (100 - z) / 100 * 58;
  let q = '', on = 0; k.forEach((z, j) => { if (z == null) { on = 0; return; } q += `${on ? 'L' : 'M'}${((j + 0.5) * bw).toFixed(1)} ${Y(z).toFixed(1)}`; on = 1; });
  ri.innerHTML = `<svg width="${w}" height="70" viewBox="0 0 ${w} 70" role="img" aria-label="RSI 图">${[70, 30].map(z => `<line x1="0" x2="${W}" y1="${Y(z)}" y2="${Y(z)}" stroke="var(--line)" stroke-dasharray="4 4"/><text x="${W + 6}" y="${Y(z) + 4}" font-size="12">${z}</text>`).join('')}<path d="${q}" fill="none" stroke="var(--l1)" stroke-width="2"/></svg><p class="mut sm">RSI：<b>${k[i] == null ? '不够长' : k[i].toFixed(0)}</b>${k[i] > 70 ? '，偏热' : k[i] < 30 ? '，偏冷' : ''}</p>`;
}
// 买卖盘里的数量只留三位有效数字，窄屏才放得下
const bq = (c, q) => q >= 1e8 ? (q / 1e8).toFixed(q >= 1e9 ? 1 : 2) + '亿' : q >= 1e6 ? n0(q / 1e4) + '万' : q >= 1e5 ? (q / 1e4).toFixed(1) + '万' : Eng.fmtQ(c, q >= 100 ? Math.round(q) : +q.toPrecision(3));
function bookView() {
  const A = acc(), c = F.c, b = Eng.bookOf(A, c), lv = isL(), n = lv ? (F.type === 'oco' ? 9 : 8) : F.type === 'oco' && F.side === 'sell' ? 8 : 6, mx = Math.max(...[...b.asks.slice(0, n), ...b.bids.slice(0, n)].map(x => x.q * x.p)), row = (x, k) => `<button data-px="${x.p}" style="--w:${(x.q * x.p / mx * 100).toFixed(0)}%;--k:var(--${k})"><span class="${k}">${Eng.fmtP(c, x.p)}</span><span>${lv ? bq(c, x.q) : n0(x.q * x.p)}</span></button>`;
  if (lv) { const sum = a => a.slice(0, 20).reduce((s, x) => s + x.q * x.p, 0), z = sum(b.bids) / (sum(b.bids) + sum(b.asks)) * 100, last = Eng.px(A, c); $('#bk').innerHTML = `<p class="hd"><span>价格(USDT)</span><span>数量(${c})</span></p>${b.asks.slice(0, n).reverse().map(x => row(x, 'down')).join('')}<strong class="${ud(Eng.Q[c].chg)}">${Eng.fmtP(c, last)}<small>≈ ¥${n2(last * Pay.MID)}</small></strong>${b.bids.slice(0, n).map(x => row(x, 'up')).join('')}<div class="bsr" role="img" aria-label="前 20 档里，买单占 ${z.toFixed(0)}%"><span class="a" style="width:${Math.min(75, Math.max(25, z)).toFixed(0)}%">买 ${z.toFixed(0)}%</span><span class="b">${(100 - z).toFixed(0)}% 卖</span></div>`; return; }
  $('#bk').innerHTML = `<p><button class="word" data-w="买卖盘" style="display:inline;width:auto;height:auto">买卖盘</button><span>USDT</span></p>${b.asks.slice(0, n).reverse().map(x => row(x, 'down')).join('')}<strong>${Eng.fmtP(c, Eng.px(A, c))}</strong>${b.bids.slice(0, n).map(x => row(x, 'up')).join('')}`;
}
const what = o => `${o.side === 'buy' ? '买入' : '卖出'} ${o.c}`;
function panel() {
  const A = acc(), el = $('#pn'); $('[data-tab=ord]').textContent = `${isL() ? '当前委托' : '挂单'}${A.orders.length ? `(${A.orders.length})` : ''}`;
  if (tab === 'hold') el.innerHTML = Object.entries(A.hold).map(([c, h]) => { const v = h.q * Eng.px(A, c), g = v - h.cost, st = A.orders.filter(o => o.c === c && o.side === 'sell' && o.sp && !o.up).map(o => Eng.fmtP(c, o.sp)); return `<div class="it"><b>${c} ${Eng.fmtQ(c, h.q)}</b><b class="e">${n2(v)} USDT</b><span class="mut sm">均价 ${Eng.fmtP(c, h.cost / h.q)}<br>${st.length ? `止损 ${st.join('、')}` : '<b class="warn">还没设止损</b>'}</span><span class="e ${ud(g)}">${sg(g)}（${pc(g / h.cost)}）</span></div>`; }).join('') || '<p class="emp">还没有持仓。买入以后，赚亏会显示在这里。</p>';
  if (tab === 'oh') el.innerHTML = (A.oh || []).slice(0, 40).map(o => `<div class="it"><b>${what(o)}</b><b class="e">${o.st === 'f' ? '已成交' : '已撤销'}</b><span class="mut sm">${TN[o.type] || TYPES[o.type]}，${ltime(o.et)}<br>${o.p ? `价格 ${Eng.fmtP(o.c, o.p)}，` : ''}${o.sp ? `触发价 ${Eng.fmtP(o.c, o.sp)}，` : ''}${o.amt != null ? `${n2(o.amt)} USDT` : `${Eng.fmtQ(o.c, o.q || 0)} ${o.c}`}</span><span></span></div>`).join('') || '<p class="emp">还没有历史委托。</p>';
  if (tab === 'ord') el.innerHTML = (isL() && A.orders.length > 1 ? '<div class="allc"><button data-cancelall>全部撤单</button></div>' : '') + A.orders.map(o => `<div class="it"><div><b>${what(o)}</b><br><span class="mut sm">${o.type === 'trail' ? `跟踪委托，回调 ${+(o.cb * 100).toFixed(2)}%${o.on ? '' : `，激活价 ${Eng.fmtP(o.c, o.act)}`}` : o.up != null ? `${TN[o.type]}，触发价 ${Eng.fmtP(o.c, o.sp)}${o.p ? `，委托价 ${Eng.fmtP(o.c, o.p)}` : ''}` : o.p ? `${o.type === 'oco' || o.auto ? '止盈' : '限价'} ${Eng.fmtP(o.c, o.p)}` : ''}${o.up == null && o.p && o.sp ? '，' : ''}${o.up == null && o.sp ? `止损 ${Eng.fmtP(o.c, o.sp)}` : ''}<br>${o.side === 'buy' ? `锁住 ${n2(o.amt)} USDT` : `锁住 ${Eng.fmtQ(o.c, o.q)} ${o.c}`}</span></div><button data-cancel="${o.id}">撤单</button></div>`).join('') || '<p class="emp">没有等待成交的单子。</p>';
  if (tab === 'log') el.innerHTML = A.log.slice(0, 40).map(r => `<div class="it"><b>${what(r)}（${TYPES[r.type]}）</b><b class="e">${n2(r.usd)}</b><span class="mut sm">${when(r.t)}<br>价格 ${Eng.fmtP(r.c, r.p)}，手续费 ${n2(r.fee)}${r.side === 'buy' && r.why ? `<br>理由：${whyT(r)}` : ''}</span><span class="e ${ud(r.pnl)}">${r.pnl != null ? sg(r.pnl) : ''}</span></div>`).join('') || '<p class="emp">还没有成交记录。</p>';
}
function mission() {
  const el = $('#ms'), ms = isL() ? null : S.ms; if (!el) return; el.hidden = !ms; if (!ms) { pulse(); return; }
  const m = MISSIONS[ms.id], s = m[ms.i], x = planHelp();
  el.innerHTML = `<div class="wrap"><div><b>任务 ${ms.i + 1}/${m.length}：${s.t}</b>${x?.how || s.how}${x?.go ? '<button class="msgo" data-msnext>进入任务 2</button>' : ''}</div><button data-quit>先不做</button></div>`; pulse();
  // 换到新的一步时，把要点的地方滚到眼前
  const k = ms.id + ms.i; if (k !== shown) { const first = !shown; shown = k; if (!first || ms.i) setTimeout(() => { if (!sheet.open) $('.pulse')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); else sheet.addEventListener('close', () => $('.pulse')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), { once: true }); }, 60); }
}
function pulse() { $$('.pulse').forEach(x => x.classList.remove('pulse')); const m = !isL() && S.ms && MISSIONS[S.ms.id]?.[S.ms.i]; if (!m) return; let q = m.hl; if (q === '.bs .sell' && F.side === 'sell') q = null; if (q?.startsWith('#types') && F.type === 'limit') q = null; if (q) $(q)?.classList.add('pulse'); }

/* ---------- 下单计划 ---------- */
let P = null;
const estP = o => o.type === 'stop' ? o.sp : o.type === 'stopl' ? o.p : o.type === 'limit' ? Math.min(o.p, Eng.bookOf(acc(), o.c).asks[0].p) : Eng.walkBuy(acc(), o.c, o.amt > 0 ? o.amt : 100).avg;
function planSheet(o) {
  const c = o.c, p = estP(o), d = Eng.din(c, p); P = { o, why: new Set(), sp: (p * 0.95).toFixed(d), tp: (p * 1.1).toFixed(d), amt: o.amt > 0 ? String(o.amt) : '' };
  openSheet(`<h2>先写计划，再买 ${c}</h2>${isL() ? '<p class="mut sm">这一步是教学加的，写了计划才算进毕业进度。想点了就下单，在“设置”里改。</p>' : ''}<p class="mut sm">${{ limit: '限价', stop: '触发价', stopl: '委托价' }[o.type] || '市价约'} ${Eng.fmtP(c, p)}</p>
  <p class="lab">为什么现在买？可以选几个</p><div class="tags">${Object.entries(WHYS).map(([k, n]) => `<button data-why="${k}" aria-pressed="false">${n}</button>`).join('')}</div>
  <div class="fld"><div><input id="p-txt" maxlength="80" autocomplete="off" aria-label="补充说明" placeholder="补充一句（可不填）" style="font-weight:400"></div></div>
  <div class="g2">${adj('p-sp', 'psp', '止损价，跌到就卖', P.sp)}${adj('p-tp', 'ptp', '止盈价，可不填', P.tp)}</div>
  <div class="fld"><span>花多少 USDT，可用 ${n2(Eng.freeCash(acc()))}</span><div><input id="p-amt" data-f="pamt" inputmode="decimal" autocomplete="off" aria-label="金额" value="${P.amt}" placeholder="0"><button data-one style="width:auto;padding:0 12px">按 1% 算好金额</button></div></div>
  <label class="chk"><input type="checkbox" id="p-auto" checked>买完自动挂上止损和止盈</label>
  <div id="p-sum"></div><div class="pf"><p id="p-msg" class="sm"></p><div><button class="btn ghost" data-close>先不买</button><button class="btn" data-pgo disabled>确认买入</button></div></div>`);
  planSum();
}
function planRead() { const o = P.o, v = k => num($(k, sheet).value), amt = v('#p-amt'), p = estP({ ...o, amt }), eq = Eng.equity(acc()); return { amt, sp: v('#p-sp'), tp: v('#p-tp'), p, eq }; }
function planSum(msg) {
  const { amt, sp, tp, p, eq } = planRead(), out = [], miss = [], free = Eng.freeCash(acc()); let bad = '';
  if (!P.why.size) miss.push('选一个理由'); if (!(amt > 0)) miss.push('填金额');
  if (amt > free + 0.005) bad = `可用的钱只有 ${n2(free)}。`; else if (sp >= p) bad = '止损价要比买入价低。'; else if (tp <= p) bad = '止盈价要比买入价高，或者留空。';
  const one = planStep() && !bad && amt > 0 && !(sp > 0 && amt * (1 - sp / p) / eq <= 0.0105);
  if (one) bad = sp > 0 ? '这个任务要求最多亏 1%。点“按 1% 算好金额”就能通过。' : '这个任务要求填止损价。';
  $('[data-one]', sheet).classList.toggle('pulse', planStep() && (one || !(amt > 0)));
  if (amt > 0) {
    out.push(['占总资产', `${(amt / eq * 100).toFixed(1)}%`]);
    if (sp > 0 && sp < p) { const l = amt * (1 - sp / p), k = l / eq; out.push(['跌到止损，约亏', `<span class="${k > 0.0105 ? 'down' : ''}">${n2(l)}（总资产的 ${(k * 100).toFixed(1)}%）</span>`]); if (tp > p) out.push(['涨到止盈，约赚', `${n2(amt * (tp / p - 1))}（亏损的 ${((tp / p - 1) / (1 - sp / p)).toFixed(1)} 倍）`]); }
    else if (!(sp > 0)) out.push(['没有止损', '<span class="down">可能亏掉全部投入</span>']);
  }
  const over = amt > 0 && sp > 0 && sp < p && amt * (1 - sp / p) / eq > 0.0105;
  $('#p-sum', sheet).innerHTML = `${out.length ? `<table>${out.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>` : ''}`; const m = $('#p-msg', sheet); m.className = `sm ${msg || bad ? 'down' : 'mut'}`; m.textContent = `${msg || bad || (miss.length ? `还差：${miss.join('、')}` : over ? '超过 1% 了。可以点“按 1% 算好金额”，也可以自己决定。' : '计划写好了。')}`;
  $('[data-pgo]', sheet).disabled = !!(bad || miss.length);
}
sheet.addEventListener('input', e => { if (P && e.target.id?.startsWith('p-')) planSum(); });
sheet.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.ex && exR) { exR.ex = d.ex; note('exit', { c: exR.c, ex: d.ex }); save(); $$('[data-ex]', sheet).forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
  if (!P) return;
  if (d.why) { P.why.has(d.why) ? P.why.delete(d.why) : P.why.add(d.why); b.setAttribute('aria-pressed', P.why.has(d.why)); planSum(); }
  else if (d.adj) { const i = $(d.adj === 'psp' ? '#p-sp' : '#p-tp', sheet); const x = num(i.value) * d.m || planRead().p * (d.adj === 'psp' ? 0.95 : 1.1); i.value = x.toFixed(Eng.din(P.o.c, x)); planSum(); }
  else if ('one' in d) { const { sp, p, eq } = planRead(); if (!(sp > 0 && sp < p)) return planSum('先填一个比买入价低的止损价。'); $('#p-amt', sheet).value = (Math.floor(Math.min(Eng.freeCash(acc()), eq * 0.01 / (1 - sp / p)) * 100) / 100).toFixed(2); planSum(); }
  else if ('pgo' in d) {
    if (b.disabled) return; const { amt, sp, tp } = planRead(), o = { ...P.o, amt, plan: { why: [...P.why], txt: $('#p-txt', sheet).value.trim().slice(0, 80), sp: sp > 0 ? sp : 0, tp: tp > 0 ? tp : 0, auto: $('#p-auto', sheet).checked ? 1 : 0 } };
    b.disabled = true; b.textContent = isL() ? '正在取最新报价…' : '下单中…'; const keep = P; P = null;
    if (!await send(o, m => { P = keep; b.textContent = '确认买入'; planSum(m); })) return;
  }
});
sheet.addEventListener('close', () => { if (P) { note('skip', { c: P.o.c, why: [...P.why] }); P = null; } exR = null; });

function review(r) { // 对这一笔的点评
  const A = acc(), out = [], S0 = !isL() && S.ms?.id === 'plan' && S.ms.i === 0;
  if (r.side === 'buy') {
    const share = r.size ?? r.usd / Eng.equity(A), g = isL() ? Eng.Q[r.c].chg : Eng.chg(r.c, r.t);
    if (S0) out.push('这笔还不算完成任务：要写理由、设止损，并且最多亏总资金的 1%。可以再买一笔。');
    if (r.risk > 0.0105) out.push(`按计划跌到止损，会亏总资金的 ${(r.risk * 100).toFixed(1)}%，超过了 1%。下次可以让它自动算金额。`);
    else if (r.risk > 0) out.push(`最多亏总资金的 ${(r.risk * 100).toFixed(1)}%，金额控制得好。接下来按计划等，不用一直盯着。`);
    else if (share > 0.5) out.push(`这一笔用掉了总资金的 ${n0(share * 100)}%。如果跌 10%，你会少约 ${n0(r.usd * 0.1)} USDT。练习时每笔先控制在 10% 左右。`);
    if (r.why && !r.psp) out.push('这笔没有止损。想清楚：跌到哪里就说明你看错了？');
    if (r.why?.some(w => w === 'feel' || w === 'follow')) out.push('理由里有“凭感觉”或“跟着别人”。做完以后回头看看，这类交易的成绩和别的有没有差别。');
    if (g > 0.08 && r.type === 'market') out.push(`它 24 小时里已经涨了 ${pc(g, 0)}，现在才买就是“追涨”，容易买在高处。`);
    if (!out.length) out.push(S.done['2-7'] ? '买好了。记得想清楚：跌到哪里就卖。可以现在就设止损。' : '金额控制得不错，不会一笔就伤得很重。');
  } else {
    const rr = r.pnl / r.cost, fees = r.fee + r.cost * Eng.FEE;
    if (r.type === 'trail') out.push(rr >= 0 ? '跟踪委托在价格回头时帮你卖掉了，一部分利润留住了。' : '跟踪委托触发了。价格还没涨就先回头，所以小亏离场。'); else if (r.type === 'stop') out.push(rr < -0.0005 ? '止损按计划执行了，亏损被控制在你设的范围里。这是做对了，不是失败。' : '止损触发时你还是赚的，等于把利润保住了。');
    else if (r.type === 'tp') out.push('价格到了你的目标，系统自动卖掉了。计划好、执行好，比多赚一点更重要。');
    else if (rr < -0.1) out.push(`这笔亏了 ${pc(rr, 1)}。回头想想：如果当初设了 5% 的止损，会少亏多少？`);
    else if (Math.abs(r.pnl) < fees * 1.2) out.push('价格没怎么动，结果主要被手续费决定了。太频繁地进出，钱会慢慢漏掉。');
    else if (r.pnl > 0) out.push('这笔赚了。先别急着觉得自己很准，看看多做几笔以后的总成绩。');
    else out.push('小亏很正常。只要每次都亏得不多，后面就还有机会。');
    if (r.R != null) out.push(Math.abs(r.R) < 0.05 ? '和计划相比，这次基本打平。' : r.R >= 0 ? `你计划最多亏 1 份，这次赚了 ${r.R.toFixed(1)} 份。` : `你计划最多亏 1 份，这次亏了 ${(-r.R).toFixed(1)} 份${r.R < -1.3 ? '，比计划多，看看是滑点还是止损太晚' : ''}。`);
  }
  return out.map(x => `<p>${x}</p>`).join('');
}
let exR = null;
function fillSheet(rs, instant) {
  const r = rs[0], buy = r.side === 'buy', rows = buy
    ? [['成交平均价', Eng.fmtP(r.c, r.p)], ['花了', n2(r.usd) + ' USDT'], ['手续费', n2(r.fee) + ' USDT'], ['实际得到', `${Eng.fmtQ(r.c, r.q)} ${r.c}`]]
    : [['卖出价', Eng.fmtP(r.c, r.p)], ['你的买入均价', Eng.fmtP(r.c, r.avg)], ['卖出手续费', n2(r.fee) + ' USDT'], ['这笔盈亏', `<span class="${ud(r.pnl)}">${sg(r.pnl)} USDT（${pc(r.pnl / r.cost)}）</span>`]];
  if (buy && r.psp) { const o = acc().orders.find(x => x.auto && x.c === r.c); rows.push(['止损', o?.sp ? `${Eng.fmtP(r.c, o.sp)}，已挂好` : `${Eng.fmtP(r.c, r.psp)}，还没挂`]); }
  const ask = !buy && r.type === 'market' && !msDone && (isL() || !S.ms);
  openSheet(`<h2>${what(r)}，${{ limit: '限价单成交了', stop: buy ? '条件单触发了' : '止损单触发了', tp: '止盈单成交了', trail: '跟踪委托触发了' }[r.type] || '成交了'}</h2>${instant ? '<p>你定的价格能马上成交，所以直接按市场价成交了。想排队等，买单要定得比现价低，卖单要定得比现价高。</p>' : ''}${r.type === 'market' ? '' : `<p class="mut">${when(r.t)}</p>`}<table>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>${review(r)}${rs.length > 1 ? `<p class="mut">同时还有 ${rs.length - 1} 笔成交，可以在“${isL() ? '历史成交' : '记录'}”里看。</p>` : ''}${ask ? `<p class="lab">为什么现在卖？（记下来，方便以后复盘）</p><div class="tags">${Object.entries(EXS).map(([k, n]) => `<button data-ex="${k}" aria-pressed="false">${n}</button>`).join('')}</div>` : ''}${finishMission() || '<button class="btn" data-close>继续</button>'}`);
  exR = ask ? r : null;
}
function submit() {
  const a = num(F.amt), o = { c: F.c, side: F.side, type: F.type };
  if (o.side === 'buy') o.amt = a; else o.q = a;
  if (o.type === 'limit' || o.type === 'stopl') o.p = num(F.p); if (o.type === 'oco') o.p = num(F.tp); if (o.type === 'stop' || o.type === 'oco' || o.type === 'stopl') o.sp = num(F.sp); if (o.type === 'trail') { o.cb = num(F.cb) / 100; if (num(F.act) > 0) o.act = num(F.act); }
  if (o.side === 'buy' && !dstep()?.quick && !(isL() && S.qk && !S.g) && (isL() || !S.ms || S.ms.id === 'plan')) {
    if (o.type === 'limit' && !(o.p > 0)) return toast('先填你愿意买的价格。'); if ((o.type === 'stop' || o.type === 'stopl') && !(o.sp > 0)) return toast('先填触发价。'); if (o.type === 'stopl' && !(o.p > 0)) return toast('先填触发以后的委托价。');
    if (Eng.freeCash(acc()) < Eng.min(acc())) return toast(isL() && S.w.fund > 1 ? '现货账户里没有 USDT。你的钱在资金账户，先划转过来。' : isL() && !S.live.log.length ? '现货账户里还没有 USDT。先用人民币买 USDT，再划转过来。' : `可用的 USDT 不到 ${Eng.min(acc())}，先卖出或撤掉挂单。`);
    return planSheet(o);
  }
  send(o);
}
// 真正下单。当前行情会先取一次最新的买卖盘。成功返回 true
async function send(o, say = toast) {
  const A = acc(); if (sending) return false;
  if (isL()) { sending = true; const g = $('#go'); if (g) g.disabled = true; let err = ''; try { await Live.init(); await Live.book(o.c); } catch (e) { err = errT(e); } sending = false; if (g) g.disabled = false; if (A !== acc()) return false; if (err) { say(`这一单没有下。${err}`); return false; } }
  const r = Eng.place(A, o); if (r.err) { say(r.err); return false; }
  F.amt = '';
  if (r.fill) { tab = 'hold'; noteFill(r.fill); emit('fill', r.fill); fillSheet([r.fill], r.instant); }
  else {
    tab = 'ord'; note('order', { ...rec(r.order), ...(o.plan || {}) }); emit('order', r.order); untouch(); if (sheet.open) sheet.close();
    const now = Eng.px(A, o.c), far = o.type === 'limit' ? Math.abs(o.p / now - 1) : 0;
    toast(far > 0.2 ? '挂上了。不过价格离现在超过 20%，可能很久都等不到。' : `挂上了，在“${isL() ? '当前委托' : '挂单'}”里能看到。${o.side === 'buy' ? '条件到了会自动买入。' : '条件到了会自动卖出。'}`);
  }
  save(); syncTabs(); form(); live(); return true;
}
function advance(h) {
  const A = S.acct, all = []; let i = 0, end = false;
  for (; i < h; i++) { const r = Eng.step(A); if (r.end) { end = true; break; } if (r.fills.length) { all.push(...r.fills); i++; break; } }
  sel = null;
  if (i) emit('time', i);
  for (const f of all) { noteFill(f); emit('fill', f); }
  if (all.length) { stop(); F.amt = ''; }
  if (end) { stop(); toast('这段历史放完了。到“资产”页可以重新开始，或者回到“现货”用当前行情练。'); }
  live(); if (all.length) { form(); if (!dstep()?.quiet) fillSheet(all); }
  else if (msDone) { const c = MISSIONS[byId(msDone).c.find(x => x.k === 'm').m]; openSheet(`<h2>任务完成</h2><p>${c === MISSIONS.stop ? '这一周没有碰到止损价，止损单还在“当前委托”里继续守着。没用上，不代表白设。' : '做得好。'}</p>${finishMission()}`); }
  return all.length || end;
}
function stop() { if (!play) return; play = 0; clearInterval(playT); save(); if ($('[data-play]')) $('[data-play]').innerHTML = svgI.play; }
function syncTabs() { $$('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); }

/* ---------- 资产和复盘 ---------- */
function stats(A) {
  const eq = Eng.equity(A), sells = A.log.filter(r => r.side === 'sell'), buys = A.log.filter(r => r.side === 'buy'), avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
  const eqAt = t => { let v = Eng.START_CASH; for (const p of A.eq) { if (p[0] > t) break; v = p[1]; } return v; };
  const ix = Eng.index(A, [Eng.now(), eq, Eng.Q.BTC?.last || 0, A.net]); let peak = 0, dd = 0; for (const p of ix) { peak = Math.max(peak, p[1]); dd = Math.max(dd, 1 - p[1] / peak); }
  const w = sells.filter(r => r.pnl > 0).map(r => r.pnl), l = sells.filter(r => r.pnl <= 0).map(r => -r.pnl), by = {};
  for (const r of sells) for (const k of r.why || []) { const b = by[k] ||= { n: 0, win: 0, pnl: 0 }; b.n++; b.win += r.pnl > 0; b.pnl += r.pnl; }
  return { eq, ix, gain: eq - (A.live ? A.net : Eng.START_CASH), sells, buys, win: w.length, aw: avg(w), al: avg(l), ev: avg(sells.map(r => r.pnl)), dd, by, big: Math.max(0, ...buys.map(r => r.size ?? r.usd / eqAt(r.t))), plan: buys.filter(r => r.why).length, stop: buys.filter(r => r.psp).length, ok: buys.filter(r => r.why && r.risk > 0 && r.risk <= 0.0105).length, whim: buys.filter(r => r.why?.some(x => x === 'feel' || x === 'follow')).length, fee: A.log.reduce((s, r) => s + r.fee, 0) };
}
function tips(s) {
  const o = [], n = s.buys.length; if (!n) return ['还没有交易。做几笔以后，这里会指出你最该改的地方。'];
  if (s.big > 0.5) o.push(`最大一笔用了总资产的 ${n0(s.big * 100)}%。一次看错就会伤得很重，每笔先控制在 10% 到 20%。`);
  if (s.plan && s.stop < s.plan) o.push(`有 ${s.plan - s.stop} 笔写了计划却没有止损。`);
  if (s.plan && s.stop > s.ok) o.push(`有 ${s.stop - s.ok} 笔的止损亏损超过了总资产的 1%。`);
  if (s.whim) o.push(`有 ${s.whim} 笔是凭感觉或跟着别人买的。`);
  if (s.win && s.sells.length > s.win && s.al > s.aw) o.push(`平均亏一次 ${n2(s.al)}，比平均赚一次 ${n2(s.aw)} 还多。让赚的多走一会儿，亏的早点停。`);
  if (s.dd > 0.1) o.push(`账户从最高点最多跌过 ${(s.dd * 100).toFixed(1)}%，超过了 10% 的停手线。`);
  if (!o.length) o.push('目前没有明显的坏习惯，继续按计划做。');
  o.length = Math.min(3, o.length); if (s.sells.length < 30) o.push(`才结束 ${s.sells.length} 笔，输赢还看不出水平，至少做到 30 笔再下结论。`);
  return o;
}
function assets() {
  if (isL()) return assetsL();
  view.innerHTML = `<div class="wrap">${aTabs()}<div id="rev"></div></div>`; reviewInto($('#rev'), S.acct, 0);
}
// 成绩和复盘。lv 为真时是当前行情账户，起点算 100，转入转出不算赚亏
function reviewInto(box, A, lv) {
  if (lv && !PR.known()) { box.innerHTML = waitL(); return; }
  const s = stats(A), fh = lv ? S.fu.hist : []; if (lv) { const p = PR.prog(); s.dd = p.dd; s.gain = p.g; s.ix = Eng.index({ live: 1, eq: S.all }, [Eng.now(), Eng.equity(A) + Fut.equity(S.fu), Eng.Q.BTC?.last || 0, A.net + S.fu.net]); }
  const eq = s.eq, g = s.gain, B = lv ? Eng.Q.BTC?.last || 0 : Eng.price('BTC', A.t), K0 = lv ? 100 : Eng.START_CASH, f0 = lv ? (x => x.toFixed(1)) : n0;
  let pts = (lv ? s.ix : [...A.eq, [A.t, eq]].map(p => [p[0], p[1] / K0])).map(p => [p[0], p[1] * K0, p[2]]); if (lv) pts = pts.filter(p => p[2] > 0);
  const b0 = lv ? pts[0]?.[2] : Eng.price('BTC', A.t0), hodl = pts.map(p => (lv ? p[2] : Eng.price('BTC', p[0])) / b0 * K0), last = hodl[hodl.length - 1], row = (a, b, c = '') => `<div class="it"><span>${a}</span><b class="e ${c}">${b}</b></div>`;
  box.innerHTML = `<div class="page" style="padding-top:14px">${lv ? `<p class="mut sm">累计盈亏，现货加合约，USDT</p><p class="tot ${ud(g)}">${sg(g)}</p><p class="mut sm">今天 <b class="${ud(PR.today())}">${sg(PR.today())}</b>。只算交易的结果，转入转出不算。</p>` : `<p class="mut">历史练习账户，虚拟 USDT，练习时间 ${dayHour(A.t)}</p><p class="tot">${n2(eq)}</p><p class="${ud(g)}">比开始时 ${sg(g)}（${pc(g / Eng.START_CASH)}）</p>`}
  ${pts.length > 2 ? `<div class="key"><span><i style="background:var(--l2)"></i>${lv ? '你的交易' : '你的账户'} ${lv ? f0(pts[pts.length - 1][1]) : n0(eq)}</span><span><i style="background:var(--l1)"></i>一开始全买 BTC 不动 ${f0(last)}</span></div><div id="eq"></div><p class="read" id="er">${lv ? '起点都算 100。' : ''}按住图可以看每一天。</p>` : `<p class="fine">${lv ? '用上一两个小时以后' : '练习时间过了一天以后'}，这里会画出你的资产变化，并和“一开始全买 BTC 不动”比较。</p>`}
  ${lv ? '' : `<h2>钱在哪里</h2><div class="it"><b>USDT</b><b class="e">${n2(A.cash)}</b><span class="mut sm">可用 ${n2(Eng.freeCash(A))}</span></div>${Object.entries(A.hold).map(([c, h]) => { const v = h.q * Eng.px(A, c), x = v - h.cost; return `<div class="it"><b>${c} ${Eng.fmtQ(c, h.q)}</b><b class="e">${n2(v)}</b><span class="mut sm">占总资产 ${n0(v / eq * 100)}%</span><span class="e ${ud(x)}">${sg(x)}</span></div>`; }).join('')}`}
  ${lv ? `<h2>盈亏日历</h2><div id="cal">${PR.cal()}</div>` : ''}
  <h2>${lv ? '复盘，现货' : '复盘'}</h2><ul class="sum" style="margin:10px 0 6px">${tips(s).map(t => `<li><span>${t}</span></li>`).join('')}</ul><button class="btn ask" data-ask="请看我最近的交易记录，用简单的话告诉我：做得好的一点，最该改的一点，下一笔具体怎么做。">请老师点评我的交易</button>
  ${s.sells.length ? row('结束的交易', `${s.sells.length} 笔，赚 ${s.win} 笔`) + row('平均赚一次', n2(s.aw)) + row('平均亏一次', n2(s.al)) + row('平均每笔', sg(s.ev), ud(s.ev)) : ''}${row('从最高点最多跌过', (s.dd * 100).toFixed(1) + '%')}${row('付出的手续费', n2(s.fee))}
  ${Object.keys(s.by).length ? `<h3>哪种理由更靠谱</h3>${Object.entries(s.by).sort((a, b) => b[1].n - a[1].n).map(([k, b]) => row(`${WHYS[k]}，${b.n} 笔赚 ${b.win} 笔`, sg(b.pnl), ud(b.pnl))).join('')}` : ''}
  ${s.sells.length ? `<h3>每一笔的结果</h3>${s.sells.slice(0, 20).map(r => `<div class="it"><b>${r.c}（${TYPES[r.type]}）</b><b class="e ${ud(r.pnl)}">${sg(r.pnl)}</b><span class="mut sm">${when(r.t)}<br>${r.why ? '理由：' + whyT(r) : '没写理由'}${r.ex ? `。卖出：${EXS[r.ex]}` : ''}</span><span class="e mut sm">${r.R != null ? `${sg(Math.round(r.R * 10) / 10, x => x.toFixed(1))} 份` : pc(r.pnl / r.cost)}</span></div>`).join('')}${s.sells.some(r => r.R != null) ? '<p class="fine" style="margin-top:8px">1 份，就是你买入时计划最多亏的那笔钱。</p>' : ''}` : ''}
  ${lv ? `<h2>复盘，合约</h2>${S.fu.log.length ? (() => { const w = fh.filter(h => h.pnl > 0), l = fh.filter(h => h.pnl <= 0), av = x => x.length ? x.reduce((z, h) => z + h.pnl, 0) / x.length : 0, op = S.fu.log.filter(r => r.k === 'open' || r.k === 'add'), lq = fh.filter(h => h.how === 'liq').length; return row('平掉的仓位', `${fh.length} 个，赚 ${w.length} 个`) + row('平均赚一次', n2(av(w))) + row('平均亏一次', n2(-av(l))) + row('被强平', `${lq} 次`, lq ? 'down' : '') + row('没设止损的开仓', `${op.filter(r => !r.psl).length} 次`) + row('平均杠杆', op.length ? `${(op.reduce((z, r) => z + r.lev, 0) / op.length).toFixed(1)}x` : '没有') + row('手续费', n2(S.fu.log.reduce((z, r) => z + (r.fee || 0), 0))) + row('资金费', sg(S.fu.log.reduce((z, r) => z + (r.k === 'fund' ? r.pnl : 0), 0))); })() : '<p class="emp">还没有用过合约。</p>'}<a class="flow" href="#grad" style="margin-top:22px;color:inherit;text-decoration:none"><div><small>毕业进度</small><b>有计划的交易 ${S.gr.length} / 100 笔</b></div><i>去看</i></a>` : ''}
  ${lv ? '' : `<h3>离毕业还有多远</h3>${row('写了计划的交易', `${s.plan} / 100`)}${row('其中最多亏 1% 的', `${s.ok}，要 95 以上`)}${row('最大回撤', `${(s.dd * 100).toFixed(1)}%，要在 10% 以内`)}${row('扣掉手续费后', sg(g), ud(g))}`}
  <p class="fine">你的每次买卖、撤单、理由和答错的题都会自动记下来，只有你自己能看到。同步到你的 GitHub 以后，去 Claude 的讨论串说一句“看看我的操作”，就能得到更详细的评价。</p>
  ${lv ? '' : '<div class="set" style="margin-top:24px"><button class="btn ghost" data-reset>重新开始历史练习账户</button></div>'}
  <p class="fine">学习进度和两个练习账户会自动保存。历史价格来自币安公开的数据，当前行情是照历史模拟的，不是此刻的真实价格。这个软件和币安没有关系。这里不碰真钱，也不构成投资建议。</p></div>`;
  const el = $('#eq'); if (!el) return;
  const draw = i => {
    const w = el.clientWidth, h = 220, all = [...pts.map(p => p[1]), ...hodl], hi = Math.max(...all) * (lv ? 1.002 : 1.01), lo = Math.min(...all) * (lv ? 0.998 : 0.99), T = pts.map(p => p[0]), X = k => (T[k] - T[0]) / (T[T.length - 1] - T[0] || 1) * (w - 60) + 2, Y = v => 8 + (hi - v) / (hi - lo) * (h - 32), ln = (v, c) => `<polyline points="${v.map((q, k) => `${X(k).toFixed(1)},${Y(q).toFixed(1)}`).join(' ')}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/>`;
    el.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;touch-action:pan-y" role="img" aria-label="资产变化图">${ticks(lo, hi, 4).map(v => `<line x1="0" x2="${w - 56}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${w - 52}" y="${Y(v) + 4}" font-size="12">${f0(v)}</text>`).join('')}${ln(hodl, 'var(--l1)')}${ln(pts.map(p => p[1]), 'var(--l2)')}${i != null ? `<line x1="${X(i)}" x2="${X(i)}" y1="0" y2="${h - 24}" stroke="var(--ink)" stroke-dasharray="3 3"/>` : ''}<text x="2" y="${h - 5}" font-size="12">${dayOf(T[0])}</text><text x="${w - 58}" y="${h - 5}" font-size="12" text-anchor="end">${dayOf(T[T.length - 1])}</text></svg>`;
    if (i != null) $('#er').textContent = `${lv ? ltime(T[i]) : day(T[i])}：你 ${f0(pts[i][1])}，全买 BTC 不动 ${f0(hodl[i])}`;
  };
  draw();
  el.onpointerdown = el.onpointermove = e => { const w = el.clientWidth, x = (e.clientX - el.getBoundingClientRect().left - 2) / (w - 60), tt = pts[0][0] + x * (pts[pts.length - 1][0] - pts[0][0]); let k = 0; pts.forEach((p, j) => { if (Math.abs(p[0] - tt) < Math.abs(pts[k][0] - tt)) k = j; }); draw(k); };
}
function resetSheet() {
  openSheet(isL() ? '<h2>重新开始</h2><p>平台和钱包里的钱、现货、合约仓位、订单、成绩和毕业进度都会清空。历史练习账户和学习进度不受影响。选一个起点：</p><button class="btn" data-lreset="300">现货账户里放 300 USDT</button><button class="btn ghost" data-lreset="">银行卡里放 ¥2,000，自己去买 USDT</button><button class="btn ghost" data-close>先不重来</button>'
    : `<h2>重新开始</h2><p>历史练习账户会回到 10,000 虚拟 USDT，持仓和成绩会清空，学习进度保留。选一段行情：</p><div class="pick set" style="margin-top:14px">${Eng.STARTS.map(s => `<button data-start="${s.id}">从 ${s.n}开始</button>`).join('')}</div><button class="btn ghost" data-close>先不重来</button>`);
}
sheet.addEventListener('click', e => {
  const s = Eng.STARTS.find(x => x.id === e.target.closest('[data-start]')?.dataset.start), l = e.target.closest('[data-lreset]'); if (!s && !l) return;
  note('reset', { from: Math.round(l ? Eng.equity(S.live) : S.acct.eq.at(-1)[1]), start: s?.id });
  if (S.g) quitDrill(1); const was = Tm.off; if (l) { zeroAll(S, +l.dataset.lreset); oid = txid = 0; if (was) for (const c in Eng.Q) delete Eng.Q[c]; } else { S.acct = Eng.fresh(s.t); if (S.ms) { S.ms.i = 0; S.ms.h = 0; } }
  sel = null; F.amt = F.p = F.tp = F.sp = ''; untouch(); save(); sheet.close(); render(); toast(l ? +l.dataset.lreset ? '好了，现货账户里有 300 USDT。' : '好了，银行卡里又有 2,000 元了。' : `已经回到 ${s.n}，祝你顺利。`); if (l && was) beat(true);
});

/* ---------- 问老师 ---------- */
const askD = $('#ask');
const plain = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
function context() {
  const A = acc(), out = [`学过的课：${LES.filter(l => S.done[l.id]).length}/${LES.length}`];
  if (!isL() && S.ms) { const m = MISSIONS[S.ms.id], s = m[S.ms.i]; out.push(`正在做的任务（第 ${S.ms.i + 1} 步，共 ${m.length} 步）：${s.t}。做法：${planHelp()?.how || s.how}${planHelp()?.go ? ' 页面顶部的任务条里有“进入任务 2”按钮，可以直接点。' : ''}${m[S.ms.i + 1] ? ` 下一步是：${m[S.ms.i + 1].t}。` : ''}`); }
  if (dr() && dstep()) { const s0 = dstep(); out.push(`学生正在做实操《${dr().t}》，第 ${S.g.i + 1} 步，共 ${dr().s.length} 步。屏幕上的提示：${plain(txt(s0.h))}。${plain(txt(s0.w))}`); }
  if (L) {
    const l = byId(L.id), c = l.c[L.i]; out.push(`学生正在上课《${l.t}》。`);
    if (c) out.push('当前卡片：' + plain(words([c.h, ...(c.p || []), c.q].filter(Boolean).join(' '))) + (c.o ? ` 选项：${c.o.map(o => plain(words(o[0]))).join(' / ')}。这是测验题，只给提示，不要直接说答案。` : ''));
  } else if (V !== 'trade' && V !== 'chart' && V !== 'assets') { out.push(moneyCtx()); if (isL()) out.push(FX.ctx()); }
  else if (isL() ? Object.keys(A.hold).every(c => Eng.Q[c]) : Eng.ready(Eng.seg(A.t).id)) {
    const s = stats(A), c = F.c, ok = !isL() || Eng.Q[c]; out.push(`账户：${isL() ? '模拟行情（照真实历史的涨跌节奏模拟，不是真实价格）' : '历史练习（重放真实历史，学生不知道后来的走势，不要透露）'}，时间 ${isL() ? ltime(Eng.now()) : dayHour(A.t)}，总资产 ${n2(s.eq)}，${isL() ? `净转入 ${n2(A.net)}` : '起始 10,000'}，可用 ${n2(Eng.freeCash(A))}。`); if (isL()) out.push(moneyCtx(), FX.ctx(), FF.ctx());
    if (ok) { const b = isL() ? Live.shown(c, tf) : Eng.candles(c, A.t, bar, 30); out.push(`正在看 ${c}：现价 ${Eng.fmtP(c, Eng.px(A, c))}，24 小时 ${pc(isL() ? Eng.Q[c].chg : Eng.chg(c, A.t))}。`); if (b) out.push(`最近 K 线（${isL() ? Live.TF[tf] : bar + ' 小时'}，从旧到新，高/低/收）：${b.slice(-24).map(x => [x.h, x.l, x.c].map(v => Eng.fmtP(c, v)).join('/')).join(' ')}`); }
    out.push('持仓：' + (Object.entries(A.hold).map(([k, h]) => `${k} ${Eng.fmtQ(k, h.q)}，均价 ${Eng.fmtP(k, h.cost / h.q)}，现在 ${pc(h.q * Eng.px(A, k) / h.cost - 1)}`).join('；') || '无'));
    out.push('挂单：' + (A.orders.map(o => `${what(o)} ${o.p ? '价格 ' + Eng.fmtP(o.c, o.p) : ''} ${o.sp ? '止损 ' + Eng.fmtP(o.c, o.sp) : ''}`).join('；') || '无'));
    out.push('最近成交（从新到旧）：' + (A.log.slice(0, 16).map(r => `${when(r.t)} ${what(r)} ${TYPES[r.type]} ${n2(r.usd)}${r.size ? ` 占总资产${n0(r.size * 100)}%` : ''}${r.risk ? ` 计划亏${(r.risk * 100).toFixed(1)}%` : r.side === 'buy' ? ' 下单时没写止损' : ''}${r.pnl != null ? ` 盈亏${sg(r.pnl)}` : ''}${r.why ? ` 理由:${(r.why || []).map(w => WHYS[w]).join('、')}${r.txt ? '（' + r.txt + '）' : ''}` : ''}${r.ex ? ` 卖出原因:${EXS[r.ex]}` : ''}`).join('；') || '无'));
    out.push(`统计：结束 ${s.sells.length} 笔，赚 ${s.win} 笔，平均赚 ${n2(s.aw)}，平均亏 ${n2(s.al)}，最大回撤 ${(s.dd * 100).toFixed(1)}%，最大一笔占 ${n0(s.big * 100)}%。`);
  }
  return out.join('\n');
}
// 钱走到哪一步，给老师看
const PN = { home: '首页', market: '行情', trade: '交易', chart: 'K 线', assets: '资产', c2c: 'C2C', order: 'C2C 订单', withdraw: '提币', tx: '链上转账进度', deposit: '充值', bank: '练习银行', wallet: '我的钱包', bills: '账单', learn: '学习', words: '词典', fut: '合约', grad: '毕业进度' };
function moneyCtx() {
  const w = S.w, i = Pay.step(w), o = Pay.openOrd(w), t = w.txs[0];
  return [`学生在“${PN[V]}”页。练习银行卡 ¥${n2(w.bank)}，资金账户 ${n2(w.fund)} USDT，现货账户 ${n2(Eng.equity(S.live))} USDT，自己的钱包 ${n2(Pay.wallet(w))} USDT（${Object.entries(Pay.NETS).map(([k, N]) => `${N.s} ${n2(w.w[k])}`).join('，')}）。`, i < 7 ? `“走一遍”进行到第 ${i + 1} 步，共 7 步：${Pay.STEPS[i].t}。做法：${HOW[i].how}` : '“走一遍”七步都完成了。', o ? `没做完的 C2C 订单：${o.side === 'buy' ? '买' : '卖'} ${n2(o.u)} USDT，${n2(o.cny)} 元，状态：${OST[o.st]}${o.side === 'buy' ? (o.paid ? '，已经在练习银行付过款' : '，还没付款') : (o.paid ? '，练习银行已收到钱' : '，练习银行还没收到钱')}。` : '', t ? `最近一次链上转账：${t.k === 'wd' ? '提币' : '充值'} ${t.amt} USDT，${Pay.NETS[t.net].n}，${{ go: '进行中', ok: '已到账', wrong: '网络选错，没到账' }[t.st]}。` : ''].filter(Boolean).join('\n');
}
const HEAD = '我在用一个模拟交易练习软件，钱是虚拟的，行情是照真实历史模拟的。请用简体中文、通俗的话回答，不要预测涨跌，也不要对真钱投资给建议；下面的数据里没有的事就说不知道。';
function openAsk(q) {
  stop(); const qs = L ? ['这里我没看懂，换个说法讲', '举一个生活里的例子', '这个在交易时怎么用？'] : V === 'fut' ? ['强平价是怎么算的？', '我这个仓位危险吗？', '杠杆该用几倍？'] : isT(V) || V === 'assets' ? ['这张图现在该怎么看？', '我的仓位有什么问题？', '看看我最近的操作'] : ['我现在该做哪一步？', '这一页是做什么的？', '网络是什么？我还是不懂'];
  askD.innerHTML = `<div class="ah"><h2>问老师</h2><button class="x" data-aclose aria-label="关闭"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div><p>老师在 Claude 里。写下问题，点复制，再到 Claude 里粘贴，它会连同你现在的情况一起看到。</p><div class="tags" id="qk">${qs.map(x => `<button data-q>${x}</button>`).join('')}</div><form id="af"><textarea id="aq" rows="3" maxlength="500" aria-label="你的问题" placeholder="有什么不明白，直接写"></textarea><button class="btn" id="as">复制问题和我的情况</button></form><p class="sm" id="ar" role="status"></p>`;
  if (!askD.open) askD.showModal(); $('#aq', askD).value = q || '';
}
async function copyAsk() {
  const q = $('#aq', askD).value.trim(), r = $('#ar', askD); if (!q) { r.textContent = '先写一个问题。'; return; } const t = `${HEAD}\n\n我的问题：${q}\n\n我现在的情况：\n${context()}`; note('ask', { q: q.slice(0, 200) });
  try { await navigator.clipboard.writeText(t); r.textContent = '复制好了。打开 Claude，粘贴，发送就行。'; } catch { const a = $('#aq', askD); a.maxLength = 1e5; a.value = t; a.select(); r.textContent = '浏览器不让自动复制。上面的文字已经选中，按住它点“拷贝”。'; }
}
askD.addEventListener('click', e => { if (e.target === askD || e.target.closest('[data-aclose]')) return askD.close(); const q = e.target.closest('[data-q]'); if (q) $('#aq', askD).value = q.textContent; });
askD.addEventListener('submit', e => { e.preventDefault(); copyAsk(); });
document.addEventListener('click', e => { const b = e.target.closest?.('[data-ask]'); if (b) openAsk(b.dataset.ask); });

/* ---------- 图标和小零件（平台界面） ---------- */
const zs = s => /^[A-Z]/.test(s) ? ' ' + s : s; // 中文后面接英文时空一格
const IC = { cloud: 'M7 18h10a4 4 0 00.6-7.95A6 6 0 006.1 9.2 4.5 4.5 0 007 18z',
  back: 'M15 5l-7 7 7 7', search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l4 4', bill: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', c2c: 'M9 11a3 3 0 100-6 3 3 0 000 6zM3 19c0-3 3-5 6-5s6 2 6 5M16 5.5a3 3 0 010 5M17.5 14.5c2 .6 3.500 2.200 3.500 4.500',
  move: 'M4 8h14l-3.500-3.500M20 16H6l3.500 3.500', up: 'M12 16V4M7.500 8.500L12 4l4.500 4.500M4 14v6h16v-6', down: 'M12 4v12M7.500 11.500L12 16l4.500-4.500M4 14v6h16v-6', bank: 'M3 9l9-5 9 5zM5 9v8M9.700 9v8M14.300 9v8M19 9v8M3 20h18', wal: 'M4 7h15a1 1 0 011 1v11a1 1 0 01-1 1H5a2 2 0 01-2-2V6a2 2 0 012-2h11v3M16 13.500h.1',
  book: 'M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM9 9h6M9 13h6', bars: 'M7 4v3M7 15v4M17 3v4M17 14v5M5 7h4v8H5zM15 7h4v7h-4z', eye: 'M2 12s4-6.500 10-6.500S22 12 22 12s-4 6.500-10 6.500S2 12 2 12zM12 14.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5z', swap: 'M8 4v16M8 20l-3.500-3.500M16 20V4M16 4l3.500 3.500', ask: 'M4 5h16v11H9l-5 4zM9 10.500h.1M12 10.500h.1M15 10.500h.1',
};
Object.assign(IC, { ff: 'M4 6l8 6-8 6zM12 6l8 6-8 6z', cap: 'M12 5L2 10l10 5 10-5zM6 12.500V17c2 2 10 2 12 0v-4.500', flag: 'M6 21V4M6 5h11l-2.500 3.500L17 12H6', more: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z', star: 'M12 4l2.500 5.200 5.700.700-4.200 3.900 1.100 5.600L12 16.600 6.900 19.400 8 13.800 3.800 9.900l5.700-.700z', gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100', hist: 'M4 12a8 8 0 108-8 8 8 0 00-6.500 3.400M4 4v4h4M12 8v4l3 2' });
const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
const yuan = x => '¥' + n2(x), U2 = x => n2(Pay.f2(x)), cnyOf = u => yuan(u * Pay.MID);
const kv = (a, b) => `<p class="kv"><span>${a}</span><span>${b}</span></p>`, kvs = r => `<div class="kvs">${r.map(x => kv(...x)).join('')}</div>`;
const askB = '<button class="ask" data-ask>问老师</button>';
const subTop = (t, right = '<span class="sim">模拟</span>') => `<header class="st"><button class="x" data-back aria-label="返回">${ic('back')}</button><h1>${t}</h1>${right}${right.includes('data-ask') ? '' : askB}</header>`;
const SUBS = ['chart', 'c2c', 'order', 'withdraw', 'tx', 'deposit', 'bank', 'wallet', 'bills', 'grad'];
const go = h => { if (sheet.open) sheet.close(); if (location.hash === '#' + h) render(); else location.hash = '#' + h; };
const exU = () => Pay.inEx(S.w, S.live) + Fut.equity(S.fu), tot = () => Pay.total(S.w, S.live) + Fut.equity(S.fu) * Pay.MID, hide = () => S.hide;

// 钱在哪里：四个地方，从左走到右，再走回来
function moneyMap(hi) {
  const w = S.w, box = (id, h, i, n, v) => `<a href="#${h}" class="${hi === id ? 'hi' : ''}">${ic(i)}<span>${n}</span><b>${v}</b></a>`;
  return `<div class="map">${box('bank', 'bank', 'bank', '银行卡', '¥' + n0(w.bank))}<span></span>${box('fund', 'assets', 'c2c', '资金账户', U2(w.fund + Pay.locked(w)))}<span></span>${box('spot', 'trade', 'bars', '现货账户', U2(Eng.equity(S.live)))}<span></span>${box('wal', 'wallet', 'wal', '我的钱包', U2(Pay.wallet(w)))}</div>${S.fu.cash > 0.005 ? `<a class="mapx" href="#fut"><span>合约账户，从现货划转过去的</span><b>${U2(Fut.equity(S.fu))} USDT</b></a>` : ''}`;
}

/* ---------- 跟我做：指着按钮，一步一步带着操作 ---------- */
const DR = DRILLS({ Eng, Pay, $, num: x => num(x), n0, n2, yuan: x => yuan(x), U2: x => U2(x), sheet, go: h => go(h), render: () => render(), advance: h => advance(h), S: () => S, V: () => V, F: () => F, C: () => C, M: () => M, N1: () => N1, plan: () => P, planRead: () => planRead(), tab: t => { if (t) { tab = t; syncTabs(); if ($('#pn')) panel(); } return tab; }, setAcct: A => { S.acct = A; untouch(); sel = null; } });
const dr = () => S?.g && DR.find(d => d.id === S.g.id), dstep = () => dr()?.s[S.g.i], txt = x => typeof x === 'function' ? x() : x || '';
const co = document.createElement('div'); co.id = 'co'; co.innerHTML = '<i class="ring"></i><div class="cb" role="status"></div>';
let coH = '', coT = 0, coLost = 0, coEl = null, coBusy = false;
const PNAME = () => ({ home: '首页', trade: '交易', c2c: 'C2C', order: '订单', bank: '练习银行', withdraw: '提币', tx: '转账进度' });
// 钱现在各在哪里，用来显示“刚才哪些数字变了”
function purse() { const w = S.w, r = { '银行卡': w.bank, '资金账户': Pay.f2(w.fund), '现货账户 USDT': S.live.cash, '我的钱包': Pay.wallet(w) }; for (const [c, h] of Object.entries(S.live.hold)) r[c] = h.q; return r; }
const pfmt = (k, v) => k === '银行卡' ? yuan(v) : Eng.COINS[k] ? Eng.fmtQ(k, v) : n2(v);
function diffRows() { const a = S.g.n || {}, b = purse(); return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => Math.abs((a[k] || 0) - (b[k] || 0)) > (Eng.COINS[k] ? 1e-8 : 0.004)).map(k => { const x = a[k] || 0, y = b[k] || 0; return `<span class="dr1"><span>${k}</span><s>${pfmt(k, x)}</s><b class="${y > x ? 'up' : 'down'}">${pfmt(k, y)}</b></span>`; }).join(''); }
function startDrill(id, deep = 0, solo = 0, les = L?.id || '', then = '') {
  if (S.g) quitDrill(1); const d = DR.find(x => x.id === id), need = d.need?.();
  if (L) { L = null; lesson.hidden = true; lesson.innerHTML = ''; document.body.style.overflow = ''; setDec(); }
  if (need === 'order') { toast('先把没做完的订单处理完。'); oid = Pay.openOrd(S.w).id; return go('order'); }
  if (need && deep < 2) { toast(`这一课要先有钱可以用，先做：${DR.find(x => x.id === need).t}。`); return startDrill(need, deep + 1, 0, les, then || id); }
  if (need) { S.mode = 'l'; setDec(); resetSheet(); return; }
  queue.length = 0; if (sheet.open) sheet.close(); stop();
  S.g = { id, i: 0, st: -1, solo, hi: -1, hn: 0, b: {}, n: {}, les, then };
  if (d.own) { S.g.keep = S.acct; S.g.ms = S.ms; S.ms = null; S.acct = Eng.fresh(d.own); Object.assign(F, { c: 'BTC', side: 'buy', type: 'market', amt: '', p: '', tp: '', sp: '' }); untouch(); S.mode = 'h'; setDec(); }
  d.set?.(); S.g.n = purse(); note('drill', { e: 'start', solo }); save(); const to = d.own ? 'trade' : 'home'; if (V === to) go(to); else { go(to); route(); } scrollTo(0, 0); coach();
}
function quitDrill(quiet) {
  const g = S.g; if (!g) return; if (!quiet) note('drill', { e: 'quit', i: g.i + 1 });
  if (g.keep) { S.acct = g.keep; if (g.ms) S.ms = g.ms; S.mode = 'l'; setDec(); F.amt = F.p = F.tp = F.sp = ''; untouch(); }
  S.g = null; save(); coach(); if (!quiet) { if (sheet.open) sheet.close(); render(); beat(); toast('先停在这里。想继续时，从首页的“学习”再点一次。'); }
}
function endDrill() {
  const g = S.g, d = dr(), lines = txt(d.end); S.gd[d.id] = 1; note('drill', { e: 'done', solo: g.solo, hint: g.hn || 0 }); const own = !!g.keep; quitDrill(1); if (sheet.open) sheet.close();
  const nx = DR.find(x => x.id === g.then) || drNext(), again = d.solo && !d.need?.(); render(); beat();
  setTimeout(() => openSheet(`<h2>${g.solo ? (g.hn ? `做完了，看了 ${g.hn} 次提示` : '没看提示，全做对了') : `做完了：${d.t}`}</h2>${own ? '' : moneyMap()}<ul class="sum" style="margin:12px 0 4px">${lines.map(x => `<li><span>${x}</span></li>`).join('')}</ul>${g.les && !g.then ? `<button class="btn" data-go2="${g.les}">回到刚才的课程</button>` : ''}${nx ? `<button class="btn ${g.les && !g.then ? 'ghost' : ''}" data-dr="${nx.id}" data-les="${g.then ? g.les : ''}">${g.then ? '现在可以做' : '下一课'}：${nx.t}</button>` : ''}${again ? `<button class="btn ghost" data-solo="${d.id}">不看提示，自己再做一次</button>` : ''}<button class="btn ghost" data-close>先到这里</button>`), 80);
}
function coach() {
  clearTimeout(coT); const g = S?.g, d = dr();
  if (!g || !d || L || askD.open) { co.remove(); coH = ''; coEl = null; delete document.documentElement.dataset.coach; if (g && d) coT = setTimeout(coach, 400); return; }
  if (coBusy) return; coBusy = true; document.documentElement.dataset.coach ||= '1'; let s, moved = false;
  try {
    for (let n = 0; n < 60; n++) {
      s = d.s[g.i]; if (!s) break;
      if (s.skip?.() || (g.solo && (s.ns || (s.info && !s.btn)))) { g.i++; moved = true; continue; }
      if (d.own ? V === 'trade' && isL() : V === 'trade' && !isL() && s.p === 'trade') { S.mode = d.own ? 'h' : 'l'; setDec(); render(); beat(); }
      if (g.st !== g.i && onPage(d, s)) { g.st = g.i; coLost = 0; if (s.set?.()) render(); }
      if (s.ok?.()) { nextStep(s); moved = true; continue; }
      if (s.bk && s.bk[0]()) { jump(d, s.bk[1]); continue; }
      if (s.in && !(sheet.open && $(s.in[0], sheet))) { if (++coLost > 3) { jump(d, s.in[1]); coLost = 0; continue; } } else coLost = 0;
      break;
    }
  } finally { coBusy = false; }
  if (moved) save(); if (!s) return endDrill();
  paintCoach(d, s); coT = setTimeout(coach, 250);
}
const onPage = (d, s) => d.own ? V === 'trade' : !s.p || [].concat(s.p).includes(V);
const jump = (d, id) => { S.g.i = Math.max(0, d.s.findIndex(x => x.id === id)); S.g.st = -1; };
function nextStep(s) { const g = S.g; if (s.close && sheet.open) sheet.close(); if (s.diff) g.n = purse(); g.i++; }
function paintCoach(d, s) {
  const g = S.g, on = onPage(d, s), host = sheet.open ? sheet : document.body, hint = !g.solo || g.hi === g.i; if (co.parentNode !== host) { host.append(co); coH = ''; }
  const bad = on && s.bad?.(); let el = null, h, w, bt = '', act = '';
  if (!on) { const p = d.own ? 'trade' : [].concat(s.p)[0]; h = `先回到“${PNAME()[p]}”`; w = '刚才做到一半，从那里接着做。'; bt = '带我回去'; act = 'page'; if (s.way && g.st !== g.i) [h, w, bt] = s.way; if (sheet.open) { h = '看完了，点下面的按钮'; w = ''; bt = ''; el = $('.btn[data-close],[data-close]', sheet); } }
  else if (bad) { [h, w, bt] = bad; act = 'bad'; el = bad[4] ? $(bad[4], sheet.open ? sheet : view) : null; }
  else {
    const q0 = txt(s.el); el = q0 ? (sheet.open ? $(q0, sheet) : $(q0, view) || $(q0)) : null;
    if (sheet.open && !el && !s.info && !s.in && $('[data-close]', sheet)) { el = $('.btn[data-close]', sheet) || $('[data-close]', sheet); h = '看完这一页，点这里继续'; w = ''; }
    else { h = txt(s.h); w = txt(s.w); if (s.btn) { bt = txt(s.bt); act = 'btn'; } else if (s.info) { bt = s.bt || '知道了'; act = 'ok'; } }
  }
  const quiet = !hint && !bad && on && !s.btn; if (quiet) el = null; document.documentElement.dataset.coach = quiet ? 'solo' : '1';
  const n = d.s.length, html = quiet ? `<div class="ct"><span>不看提示，${g.i + 1} / ${n}</span><button data-cx aria-label="退出跟我做">退出</button></div><div class="gl"><b>${d.goal}</b><button class="btn" data-ca="hint">看提示</button></div>` : `<div class="ct"><span>${d.t}</span><span>${g.i + 1} / ${n}</span><button data-cx aria-label="退出跟我做">退出</button></div><b class="ch2">${h}</b>${w ? `<p>${w}</p>` : ''}${s.diff && on && hint && !bad ? `<div class="drs1"><small>刚才变了的数字</small>${diffRows()}</div>` : ''}${(s.wait && on) || bad?.[5] ? '<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}${bt ? `<button class="btn" data-ca="${act}">${bt}</button>` : ''}`;
  const box = $('.cb', co), fresh = html !== coH; if (fresh && !(s.cl && coH && box.contains(document.activeElement))) { box.innerHTML = coH = html; s.on?.(box); }
  const vis = el && el.getClientRects().length; if (!vis) el = null;
  if (el && el !== coEl) { const r = el.getBoundingClientRect(), top = sheet.open ? sheet.getBoundingClientRect().top + 10 : 60, bot = innerHeight - (sheet.open ? 20 : 90); if (r.top < top || r.bottom > bot || (r.height < 200 && r.top > innerHeight * 0.72 && !el.closest('#nav,.pf'))) el.scrollIntoView({ block: s.up ? 'center' : 'center' }); }
  coEl = el; placeCoach(s);
}
function placeCoach(s = dstep()) {
  const ring = $('.ring', co), box = $('.cb', co), el = coEl?.isConnected ? coEl : null; if (!co.isConnected) return; const H0 = innerHeight, bh = box.offsetHeight;
  box.style.left = el && innerWidth > 700 ? `${Math.min(innerWidth - 196, Math.max(196, el.getBoundingClientRect().left + el.offsetWidth / 2))}px` : '';
  if (!el) { ring.style.cssText = 'display:none'; box.style.top = document.documentElement.dataset.coach === 'solo' && sheet.open ? '8px' : `${Math.max(8, H0 - bh - (sheet.open ? 12 : document.documentElement.dataset.sub ? 16 : 78))}px`; return; }
  const r = el.getBoundingClientRect(), p = 5, big = r.height > H0 * 0.55; ring.style.cssText = `left:${r.left - p}px;top:${r.top - p}px;width:${r.width + 2 * p}px;height:${r.height + 2 * p}px`;
  const below = r.bottom + 14, above = r.top - bh - 14, okB = below + bh <= H0 - 6, okA = above >= 6; let y = s?.up ? (okA ? above : okB ? below : H0 - bh - 8) : okB ? below : okA ? above : H0 - bh - 8; if (big && !okA && !okB) y = H0 - bh - 8; box.style.top = `${y}px`;
}
for (const t of [window, sheet]) t.addEventListener('scroll', () => { if (S?.g) placeCoach(); }, { passive: true });
document.addEventListener('click', e => {
  const b = e.target.closest?.('button,a'); if (!b) return; const k = b.dataset;
  if (k.go2) { sheet.close(); location.hash = '#learn'; const l = byId(k.go2), i = Math.max(0, l.c.findIndex(c => c.k === 'q' || c.k === 'g')); setTimeout(() => openLesson(k.go2, l.c[i].k === 'g' ? i + 1 : i), 60); return; }
  if (k.solo) return startDrill(k.solo, 0, 1); if (!S?.g) return; const g = S.g, d = dr(), s = dstep();
  if ('cx' in k) return quitDrill();
  if (k.ca === 'ok') { nextStep(s); save(); coH = ''; coach(); } else if (k.ca === 'btn') { s.btn(); save(); coach(); } else if (k.ca === 'page') { if (d.own) S.mode = 'h'; go(d.own ? 'trade' : [].concat(s.p)[0]); coach(); }
  else if (k.ca === 'bad') { s.bad?.()?.[3]?.(); coach(); } else if (k.ca === 'hint') { g.hi = g.i; g.hn = (g.hn || 0) + 1; coH = ''; coach(); } else setTimeout(coach, 30);
});

/* ---------- 七步走一遍 ---------- */
const HOW = [
  { how: '打开“C2C 买币”，选一位商家，付 2,000 元。', go: '去买 USDT', act: () => { C.side = 'buy'; go('c2c'); } },
  { how: 'USDT 现在在资金账户。买币要用现货账户里的钱，先挪过去。', go: '去划转', act: () => moveSheet('in') },
  { how: '去“交易”，选好币，写计划，点“按 1% 算好金额”再买。', go: '去买币', act: () => { F.side = 'buy'; go('trade'); } },
  { how: '从平台转 10 USDT 到自己的钱包，这次要自己选网络。', go: '去提币', act: () => go('withdraw') },
  { how: '等止损或止盈自动成交，或者自己卖出。想多等几天也可以，先不急。', go: '去卖出', act: () => { const c = Object.keys(S.live.hold)[0]; if (c) F.c = c; F.side = 'sell'; go('trade'); } },
  { how: '要换回人民币，先把 USDT 从现货账户挪回资金账户。', go: '去划转', act: () => moveSheet('out') },
  { how: '在“C2C”里选“出售”，等钱真的到了银行卡，再放币。', go: '去卖 USDT', act: () => { C.side = 'sell'; go('c2c'); } },
];
const FD = ['d1', 'd2', 'd2', 'd3', 'd4', 'd4', 'd4'];
function flowBar() {
  const i = Pay.step(S.w); if (i >= 7 || S.g) return '';
  return `<button class="flow" data-dr="${FD[i]}"><div><small>下一步</small><b>${Pay.STEPS[i].t}</b></div><i>带我做</i></button>`;
}
const drNext = () => DR.find(d => !S.gd[d.id] && !d.need?.()) || DR.find(d => !S.gd[d.id]);
function flowCard() {
  if (S.g) return ''; const d = drNext(), n = DR.filter(x => S.gd[x.id]).length, bar = `<span class="seven" style="grid-template-columns:repeat(${DR.length},1fr)">${DR.map(x => `<i class="${S.gd[x.id] ? 'on' : ''}"></i>`).join('')}</span>`;
  if (!d) return `<button class="flow" data-sum><div><small>${DR.length} 课实操都做完了</small><b>看这一圈花了多少钱</b>${bar}</div><i>看总账</i></button>`;
  return `<button class="flow" data-dr="${d.id}"><div><small>跟我做，已完成 ${n} / ${DR.length}</small><b>${d.t}</b><small>${d.s2}</small>${bar}</div><i>带我做</i></button>`;
}
const queue = []; // 等前一个弹窗关掉再出
sheet.addEventListener('close', () => { if (queue.length && !msDone) setTimeout(() => { if (!sheet.open && queue.length) queue.shift()(); }, 60); });
function doneStep(i, o = {}) {
  if (i == null || i < 0) return; note('flow', { i: i + 1 }); save(); if (L || S.g) return;
  const w = S.w, nx = Pay.step(w), last = w.log[0] || {};
  const say = [
    () => [`你在银行里付了 ${yuan(o.cny)}，收到 ${U2(o.u)} USDT。它现在在<b>资金账户</b>。`, '你的钱是直接转给卖家的，平台没有碰你的人民币。平台做的事，是先锁住卖家的 USDT，等卖家说“钱收到了”再放给你。', '这就叫 C2C：人和人直接买卖，平台在中间担保。'],
    () => [`${U2(last.u)} USDT 从资金账户挪到了<b>现货账户</b>。`, '像把钱从一个抽屉放进另一个抽屉，免费，马上到。钱一直在平台里，还是你的。'],
    () => ['你用 USDT 换到了币，手续费是成交额的 0.1%。', '到这里，“付款”和“交易”就分清了：付款是人民币换 USDT，交易是 USDT 换别的币。'],
    () => [`平台扣了 ${U2(o.amt)} USDT，你的钱包收到 ${U2(o.amt - o.fee)}，中间的 ${o.fee} 是网络费。`, `这次走的是${zs(Pay.NETS[o.net].s)}。币离开平台以后，平台就管不到它了，密码和安全都靠你自己。`, '真实里第一次提，也要像这样先提一小笔。'],
    () => ['币又换回了 USDT，留在现货账户里。赚亏在“资产”的“交易分析”里看。'],
    () => ['USDT 回到了资金账户。C2C 出售时，只能卖资金账户里的。'],
    () => [`银行卡收到 ${yuan(o.cny)}，你才放出 ${U2(o.u)} USDT。这个先后顺序不能反。`, '这才是真正的“提现到银行卡”：不是平台给你打钱，而是另一个人用人民币买走了你的 USDT。'],
  ][i]();
  const show = () => openSheet(`<h2>第 ${i + 1} 步完成：${Pay.STEPS[i].t}</h2>${moneyMap(['fund', 'spot', 'spot', 'wal', 'spot', 'fund', 'bank'][i])}${say.map(x => `<p style="margin-top:8px">${x}</p>`).join('')}${nx < 7 ? `<button class="btn" data-flow>下一步：${Pay.STEPS[nx].t}</button><button class="btn ghost" data-close>先不急</button>` : '<button class="btn" data-sum>七步走完了，看总账</button>'}`);
  if (sheet.open) queue.push(show); else show();
}
function sumSheet() {
  const w = S.w, tf = S.live.log.reduce((s, r) => s + r.fee, 0), t = tot(), pnl = S.live.log.reduce((s, r) => s + (r.pnl || 0), 0);
  openSheet(`<h2>这一圈的总账</h2>${moneyMap()}${kvs([['开始时', yuan(w.start)], ['现在全部折成人民币', yuan(t)], ['结束的交易赚亏', `<span class="${ud(pnl)}">${sg(pnl)} USDT</span>`], ['其中交易手续费', `${n2(tf)} USDT`], ['提币网络费', `${n2(w.fee.net)} USDT`], ['C2C 买贵、卖便宜的差价', yuan(w.fee.c2c)]])}<p style="margin-top:12px">人民币进来一次、出去一次，就算币价没动，也会少一点。本金越小，来回折腾越不划算。</p><button class="btn" data-close>知道了</button>`);
}

/* ---------- 首页和行情 ---------- */
let mk = 'hot';
const coinRows = () => PR.rows(mk, V === 'home' ? 10 : 0);
const vol = v => PR.vol(v);
const mkTabs = () => `<div class="lt sml">${[['hot', '热门'], ['up', '涨幅榜'], ['dn', '跌幅榜'], ['vol', '24h 成交额']].map(([k, n]) => `<button data-mk="${k}" class="${k === mk ? 'on' : ''}">${n}</button>`).join('')}</div>`;
const balH = () => { const u = exU(), t = PR.today(); return `<div><p class="mut sm" style="display:flex;align-items:center">总资产估值<button class="ico" data-eye aria-label="显示或隐藏金额" style="height:28px;margin:-4px 0">${ic('eye')}</button></p><strong>${hide() ? '****' : U2(u)} <small>USDT</small></strong><p class="mut sm">≈ ${hide() ? '****' : cnyOf(u)}</p><p class="mut sm">今日盈亏 ${hide() ? '****' : `<b class="${ud(t)}">${sg(t)} USDT</b>`}</p></div><button class="btn" data-add>添加资金</button>`; };
function home() {
  const n = S.gr.length;
  view.innerHTML = `<div class="wrap hm"><header class="htop"><button class="ava" data-set aria-label="设置"><span>浅</span></button><a class="srch" href="#market">${ic('search')}搜索币种</a><span class="sim">模拟</span><button class="ico syb" id="syb" data-sync>${ic('cloud')}<i></i></button></header>
  ${FF.strip()}${syCard()}<section class="bal" id="bal">${balH()}</section>
  ${flowCard()}
  <nav class="sc" aria-label="快捷功能"><a href="#c2c">${ic('c2c')}C2C 买币</a><button data-mv>${ic('move')}划转</button><button data-out>${ic('up')}提现</button><a href="#deposit">${ic('down')}充值</a><a href="#learn">${ic('cap')}学习</a><a href="#grad">${ic('flag')}毕业进度</a><a href="#wallet">${ic('wal')}我的钱包</a><button data-more>${ic('more')}更多</button></nav>
  <a class="gp" href="#grad"><span>毕业进度，有计划的交易</span><b>${n} / 100</b><i><u style="width:${Math.min(100, n)}%"></u></i></a>
  <h2 style="font-size:17px;margin-top:14px">你的钱在哪里</h2>${moneyMap()}
  ${mkTabs()}<div id="rows">${coinRows()}</div><a class="btn ghost" href="#market" style="width:100%;margin-top:10px">看全部 ${Eng.SC.length} 个币和 ${Eng.PC.length} 个合约</a><p class="fine">行情是模拟的，涨跌节奏取自真实历史，不是此刻的真实价格。人民币按 1 USDT = ${Pay.MID} 元估算。钱全是虚拟的。</p></div>`;
}
/* ---------- 同步的界面 ---------- */
const SYE = { key: '钥匙不对，或者已经过期了，换一把新的就行。', readonly: '这把钥匙只能看，不能存。生成时，Contents 要选 Read and write。', missing: `这把钥匙看不到 ${GH.repo}。生成时，要在 Repository access 里选中它。`, shape: '钥匙是 github_pat_ 开头的一长串，复制时别漏掉。', public: `${GH.repo} 现在是公开的，谁都能看到你的记录。先在 GitHub 把它改成私有，再回来。`, offline: '连不上 GitHub，检查一下网络。', busy: 'GitHub 要我们慢一点，过一会儿会自动再试。', server: 'GitHub 暂时没有回应，过一会儿会自动再试。', conflict: '另一台设备刚存过，正在重新对齐。', two: '这台设备和仓库里的进度不一样，要你选一份。' };
const syT = () => { const t = new Date(sy.at); return !GH.on ? ['还没有同步，只存在这台设备', 'off'] : navigator.onLine === false ? ['现在没网，先存在这台设备', 'wait'] : sy.err ? [SYE[sy.err] || SYE.server, stuck(sy.err) ? 'bad' : 'wait'] : !cloud ? ['正在连接…', 'wait'] : dirty || J.length ? ['有新的操作，马上存', 'wait'] : [`已同步，${p2(t.getHours())}:${p2(t.getMinutes())}`, 'ok']; };
function paintSync() { const [t, k] = syT(), b = $('#syb'), p = $('#syt'); if (b) { b.className = 'ico syb ' + k; b.setAttribute('aria-label', '记录同步：' + t); } if (p) p.textContent = t; const c = $('#syc'); if (c && (GH.on ? k !== 'bad' : S.nosy)) c.remove(); }
const syCard = () => { const [t, k] = syT(); return GH.on ? k === 'bad' ? `<div class="syc" id="syc"><p><b>记录没有存上去</b><small>${t}</small></p><button class="btn" data-sync>去处理</button></div>` : '' : S.nosy ? '' : `<div class="syc" id="syc"><p><b>把记录存到你的 GitHub</b><small>手机和电脑进度一样，Claude 也能读到你的操作</small></p><button class="btn" data-sync>去设置</button><button class="x" data-nosy aria-label="先不用"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>`; };
function syncSheet(again) {
  const nm = GH.repo.split('/')[1];
  if (GH.on && again !== true) { openSheet(`<h2>记录同步</h2><p id="syt"></p>${kvs([['存到', `<a href="https://github.com/${GH.repo}" target="_blank" rel="noopener noreferrer">${esc(nm)}</a>`], ['这台设备', GH.device()], ['接上的日子', lday(GH.at)]])}<button class="btn" data-synow>现在同步</button><button class="btn ghost" data-sykey>换一把钥匙</button><button class="btn ghost" data-syoff>断开这台设备</button><p class="fine">钥匙有效期一年，快到期时 GitHub 会给你发邮件。</p>`); paintSync(); return; }
  openSheet(`<h2>把记录存到你的 GitHub</h2><p class="mut sm">只要做一次，每台设备各做一次。钥匙只能读写 ${esc(nm)} 这一个私有仓库。</p>${/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone ? '<p class="note"><b>想把它放到主屏幕？先放，再回来做这一步。</b>点 Safari 的分享按钮，选“添加到主屏幕”，以后都从主屏幕打开。主屏幕上的和 Safari 里的，数据是分开的。</p>' : ''}<ol class="sys"><li><b>打开 GitHub 的钥匙页面</b><small>名字、期限和权限已经替你填好。</small><a class="btn ghost" href="${GH.keyUrl}" target="_blank" rel="noopener noreferrer">打开钥匙页面</a></li><li><b>选仓库</b><small>找到 Repository access，选 Only select repositories，再选中 <u>${esc(nm)}</u>。</small></li><li><b>生成</b><small>拉到最下面点 Generate token，复制 github_pat_ 开头的那一长串。它只显示这一次。</small></li><li><b>贴到这里</b><input id="sy-k" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="钥匙" placeholder="github_pat_…"></li></ol><p class="sm down" id="sy-m" role="alert"></p><button class="btn" data-sygo>接上</button><p class="fine">钥匙只存在这台设备的浏览器里，不会写进记录，也不会发给别人。不要把它发给任何人，包括 Claude。</p>`);
}
async function syGo(b) {
  const i = $('#sy-k', sheet), m = $('#sy-m', sheet); b.disabled = true; b.textContent = '正在试…'; m.textContent = '';
  try { await GH.open(i.value); i.value = ''; sy.err = ''; cloud = false; fails = 0; sheet.close(); toast('接上了，正在对齐进度。'); await pull(); if (V === 'home') render(); } catch (e) { m.textContent = SYE[e.code] || SYE.server; b.disabled = false; b.textContent = '接上'; }
}
// 把存档和还没上传的记录存成一个文件
function download() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ progress: S, journal: J }, null, 1)], { type: 'application/json' })); a.download = `练习记录-${lkey(Date.now())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); }
const marketL = () => PR.market(mkTabs());
const moreSheet = () => openSheet(`<h2>全部功能</h2><nav class="sc" style="grid-template-columns:repeat(4,1fr)">${[['#c2c', 'c2c', 'C2C 买币'], ['#deposit', 'down', '充值'], ['#withdraw', 'up', '提币'], ['#bills', 'bill', '账单'], ['#bank', 'bank', '练习银行'], ['#wallet', 'wal', '我的钱包'], ['#learn', 'cap', '学习'], ['#words', 'book', '词典'], ['#grad', 'flag', '毕业进度'], ['#fut', 'swap', '合约']].map(([h, i, n]) => `<a href="${h}" data-close>${ic(i)}${n}</a>`).join('')}<button data-ff>${ic('ff')}快进时间</button><button data-tohist>${ic('hist')}历史练习</button><button data-set>${ic('gear')}设置</button></nav>`);

/* ---------- 交易和 K 线（当前行情） ---------- */
const TN = { market: '市价单', limit: '限价单', stop: '市价止盈止损', stopl: '限价止盈止损', trail: '跟踪委托', oco: '止盈止损 OCO' };
const topTabs = on => `<div class="lt">${[['l', '现货'], ['c', 'C2C'], ['h', '历史练习']].map(([k, n]) => k === 'c' ? `<a href="#c2c">${n}</a>` : `<button data-mode="${k}" class="${k === on ? 'on' : ''}">${n}</button>`).join('')}${on === 'l' ? FF.btn() : ''}</div>${on === 'l' ? FF.strip() : ''}`;
const pairBar = right => `<div class="pair"><button data-pairs>${F.c}/USDT</button><span id="pchg" class="sm"></span><span class="g"></span>${right}</div>`;
const ready1 = () => Live.shown(cc(), tf) && Eng.Q[cc()]?.book;
function tradeL() {
  if (!Eng.Q[F.c]?.book) { view.innerHTML = `<div class="wrap">${topTabs('l')}${pairBar(askB)}${waitL()}</div>`; return; }
  view.innerHTML = `<div class="wrap lv">${topTabs('l')}${flowBar()}${pairBar(`<a class="ico" href="#chart" aria-label="看 K 线图">${ic('bars')}</a>${askB}`)}
  <div class="desk"><div id="form"></div><div class="bk" id="bk"></div></div>
  <div class="tabs scr">${[['ord', '当前委托'], ['hold', '持有币种'], ['oh', '历史委托'], ['log', '历史成交']].map(([k, n]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div><div id="pn"></div>
  <p class="fine" id="tm"></p><p class="fine" style="margin-top:4px">每次成交收 0.1% 手续费。离开以后，挂单会在你回来时按这段时间的 K 线补算。钱是虚拟的，这里的盈亏不代表真实交易会有同样结果。</p></div>`;
  form(); live();
}
function chartL() {
  const c = cc(), st = `<button class="ico star ${S.fav.includes(c) ? 'on' : ''}" data-star="${c}" aria-pressed="${S.fav.includes(c)}" aria-label="自选">${ic('star')}</button>${askB}`, t = cx ? `${cx}USDT 永续` : `${F.c}/USDT`;
  if (!ready1()) { view.innerHTML = `<div class="wrap">${subTop(t, st)}${waitL()}</div>`; return; }
  view.innerHTML = `<div class="wrap lv">${subTop(t, st)}${FF.strip()}<div class="px" id="px"></div>
  <div class="ints scr" style="margin-top:8px">${[[1, '1分'], [5, '5分'], [15, '15分'], [60, '1小时'], [240, '4小时'], [1440, '日线']].map(([n, x]) => `<button data-b="${n}" class="${n === tf ? 'on' : ''}">${x}</button>`).join('')}</div>
  <p class="read" id="rd"></p><div id="k"></div><div id="ri"></div>
  <div class="inds">${[['ma', 'MA'], ['ema', 'EMA'], ['boll', 'BOLL']].map(([k, n]) => `<button data-im="${k}" aria-pressed="${S.im === k}">${n}</button>`).join('')}<span></span>${[['macd', 'MACD'], ['kdj', 'KDJ'], ['rsi', 'RSI']].map(([k, n]) => `<button data-is="${k}" aria-pressed="${S.is === k}">${n}</button>`).join('')}</div>
  <div class="lt" style="margin-top:4px">${[['book', '委托订单'], ['tape', '最新成交']].map(([k, n]) => `<button data-dt="${k}" class="${k === dt ? 'on' : ''}">${n}</button>`).join('')}</div><div class="dep" id="dep"></div>
  <p class="fine" id="tm"></p><div class="foot2 f3">${FF.btn()}${cx ? '<button class="go buy" data-dox="1">做多</button><button class="go sell" data-dox="-1">做空</button>' : '<button class="go buy" data-do="buy">买入</button><button class="go sell" data-do="sell">卖出</button>'}</div></div>`;
  live();
}
let dt = 'book';
function depth() {
  if (dt === 'tape') { const c = cc(); $('#dep').innerHTML = `<div class="bk tape"><p class="hd"><span>时间</span><span>价格(USDT)</span><span>数量(${c.replace('.P', '')})</span></p>${Live.trades(c, 20).map(x => { const t = new Date(x.t); return `<p><span>${p2(t.getHours())}:${p2(t.getMinutes())}:${p2(t.getSeconds())}</span><span class="${x.sg > 0 ? 'up' : 'down'}">${Eng.fmtP(c, x.p)}</span><span>${bq(c, x.q)}</span></p>`; }).join('')}</div>`; return; }
  if (!$('#d1')) $('#dep').innerHTML = '<div class="bk" id="d1"></div><div class="bk" id="d2"></div>';
  const c = cc(), b = Eng.bookOf(S.live, c), n = 10, mx = Math.max(...[...b.asks.slice(0, n), ...b.bids.slice(0, n)].map(x => x.q)), row = (x, k) => `<button tabindex="-1" style="--w:${(x.q / mx * 100).toFixed(0)}%;--k:var(--${k})"><span class="${k}">${Eng.fmtP(c, x.p)}</span><span>${x.q >= 1e5 ? bq(c, x.q) : Eng.fmtQ(c, x.q)}</span></button>`;
  $('#d1').innerHTML = `<p class="hd"><span>买单价格</span><span>数量(${c.replace('.P', '')})</span></p>${b.bids.slice(0, n).map(x => row(x, 'up')).join('')}`; $('#d2').innerHTML = `<p class="hd"><span>卖单价格</span><span>数量(${c.replace('.P', '')})</span></p>${b.asks.slice(0, n).map(x => row(x, 'down')).join('')}`;
}
const pNow = () => (F.type === 'limit' || F.type === 'stopl') && num(F.p) > 0 ? num(F.p) : F.type === 'stop' && num(F.sp) > 0 ? num(F.sp) : F.side === 'buy' ? Eng.Q[F.c].ask : Eng.Q[F.c].bid;
function formL() {
  const c = F.c, s = F.side === 'sell'; defaults();
  const step = (k, n) => `<div class="bx"><button data-adj="${k}" data-m="0.999" aria-label="${n}降低一点">−</button><div><label for="f-${k}">${n} (USDT)</label><input id="f-${k}" data-f="${k}" inputmode="decimal" autocomplete="off" value="${F[k]}"></div><button data-adj="${k}" data-m="1.001" aria-label="${n}提高一点">+</button></div>`, one = (id, f, n) => `<div class="bx w"><div><label for="${id}">${n}</label><input id="${id}" data-f="${f}" inputmode="decimal" autocomplete="off" placeholder="0"></div></div>`;
  $('#form').innerHTML = `<div class="bs"><button class="buy ${s ? '' : 'on'}" data-side="buy">买入</button><button class="sell ${s ? 'on' : ''}" data-side="sell">卖出</button></div>
  <button class="selb" data-types>${TN[F.type]}</button>
  ${F.type === 'stop' || F.type === 'stopl' ? step('sp', '触发价') : ''}${F.type === 'limit' || F.type === 'stopl' ? step('p', F.type === 'stopl' ? '委托价' : '价格') : ''}${F.type === 'trail' ? `<div class="bx w"><div><label for="f-cb">回调比例 (%)</label><input id="f-cb" data-f="cb" inputmode="decimal" autocomplete="off" value="${F.cb}"></div></div><div class="bx w"><div><label for="f-act">激活价，可不填</label><input id="f-act" data-f="act" inputmode="decimal" autocomplete="off" placeholder="马上开始" value="${F.act}"></div></div>` : ''}${F.type === 'market' ? '<div class="bx no">按当前最优价成交</div>' : ''}${F.type === 'oco' ? step('tp', '止盈价') : ''}${F.type === 'oco' ? step('sp', '止损价') : ''}
  ${one('f-q', 'q', `数量 (${c})`)}<div class="slw"><input type="range" id="f-sl" min="0" max="100" step="1" value="0" aria-label="用可用余额的百分之几"><p><span>0</span><span>25</span><span>50</span><span>75</span><span>100%</span></p></div>${one('f-u', 'u', '成交额 (USDT)')}
  <div class="pre" id="pre"></div><button class="go ${F.side}" id="go">${s ? '卖出' : '买入'} ${c}</button>`;
  sync(); pre();
}
// 数量和成交额互相换算。买入以成交额为准，卖出以数量为准
function sync(from) {
  const s = F.side === 'sell', a = num(F.amt), p = pNow(), q = $('#f-q'), u = $('#f-u'); if (!q) return;
  const qs = x => Eng.fmtQ(F.c, x).replace(/,/g, '');
  if (from !== 'q') q.value = a > 0 ? (s ? F.amt : qs(a / p)) : ''; if (from !== 'u') u.value = a > 0 ? (s ? (a * p).toFixed(2) : F.amt) : '';
  if (from !== 'sl') { const free = s ? Eng.freeCoin(S.live, F.c) : Eng.freeCash(S.live); $('#f-sl').value = free > 0 && a > 0 ? Math.min(100, a / free * 100) : 0; }
}
function preL() {
  const A = S.live, c = F.c, a = num(F.amt), s = F.side === 'sell', p = pNow(), free = Eng.freeCash(A), h = A.hold[c]; let r;
  if (!s) r = [['可用', `${U2(free)} USDT`], ['最大可买', `${Eng.fmtQ(c, free / p)} ${c}`], ['预估手续费', `${n2(a > 0 ? a * Eng.FEE : 0)} USDT`]];
  else {
    r = [['可用', `${Eng.fmtQ(c, Eng.freeCoin(A, c))} ${c}`], ['预估手续费', `${n2(a > 0 ? a * p * Eng.FEE : 0)} USDT`]];
    const res = x => { const g = a * x * (1 - Eng.FEE) - a * h.cost / h.q; return `<b class="${ud(g)}">${sg(g)}</b>`; };
    if (h && a > 0) { if (F.type === 'market') r.push(['预计盈亏', res(Eng.walkSell(A, c, a).avg)]); if (F.type === 'limit') r.push(['成交后盈亏', res(p)]); if (F.type === 'oco' && num(F.tp) > 0) r.push(['到止盈', res(num(F.tp))]); if (F.type === 'oco' && num(F.sp) > 0) r.push(['到止损', res(num(F.sp))]); if ((F.type === 'stop' || F.type === 'stopl') && num(F.sp) > 0) r.push(['触发后盈亏', res(F.type === 'stop' ? num(F.sp) : p)]); }
  }
  $('#pre').innerHTML = r.map(x => kv(...x)).join('');
}
function typeSheet() {
  const s = F.side === 'sell', T = { limit: '自己定价格，排队等。价格没到就不成交。', market: '不挑价格，马上成交。金额大时会吃到更差的价。', stop: s ? '价格碰到触发价，就用市价卖出。设在现价下面是止损，上面是止盈。' : '价格碰到触发价，就用市价买入。常用来追突破，或者等跌到支撑再买。', stopl: '价格碰到触发价，才挂出你定的限价单。价格跑得太快时，可能卖不掉或买不到。', trail: s ? '价格往上走，触发价跟着往上走；从最高点回落超过你定的比例就卖出。' : '价格往下走，触发价跟着往下走；从最低点反弹超过你定的比例就买入。', oco: '同时挂一个止盈、一个止损，先碰到哪个就执行哪个，另一个自动取消。' };
  openSheet(`<h2>订单类型</h2><div class="menu">${['limit', 'market', 'stopl', 'stop', 'trail', ...(s ? ['oco'] : [])].map(k => `<button data-ty="${k}"><b>${TN[k]}</b><small>${T[k]}</small></button>`).join('')}</div>${s ? '' : '<p class="mut sm">买入以后的止损和止盈，在下一步的计划里一起设。</p>'}`);
}
function pairSheet() {
  openSheet(`<h2>选择币种</h2><div class="inp" style="margin-bottom:4px"><input id="ps" type="search" autocomplete="off" aria-label="搜索币种" placeholder="搜索，比如 ETH"></div><div class="menu" id="psl"></div>`);
  const f = () => { const z = $('#ps', sheet).value.trim().toUpperCase(), l = [...new Set([...S.fav.filter(c => !c.endsWith('.P')), ...PR.HOT, ...Eng.SC])].filter(c => (c + Eng.COINS[c].n).toUpperCase().includes(z)); $('#psl', sheet).innerHTML = l.map(c => { const q = Eng.Q[c]; return `<button data-pr="${c}" class="sb"><span><b>${c}/USDT</b><small>${Eng.COINS[c].n}</small></span>${q?.last ? `<span style="text-align:end">${Eng.fmtP(c, q.last)}<br><small class="${ud(q.chg)}">${pc(q.chg)}</small></span>` : ''}</button>`; }).join('') || '<p class="emp">没有这个币。</p>'; }; $('#ps', sheet).oninput = f; f();
}

/* ---------- 添加资金、提现、划转 ---------- */
const addSheet = () => openSheet('<h2>添加资金</h2><p class="mut sm">钱要先变成 USDT，才能在平台里买卖。</p><div class="menu"><a href="#c2c" data-buyc><b>C2C 买币</b><small>手里是人民币，选这个。从别的用户那里买 USDT。</small></a><a href="#deposit" data-close><b>链上充值</b><small>手里已经有 USDT，在自己的钱包里，选这个。</small></a></div>');
const outSheet = () => openSheet('<h2>你想提到哪里？</h2><p class="mut sm">“提现”有两种意思，走的路完全不同。</p><div class="menu"><a href="#withdraw" data-close><b>提币到自己的钱包</b><small>拿到的还是 USDT。走区块链，要选网络，收网络费。</small></a><a href="#c2c" data-sellc><b>换成人民币，回银行卡</b><small>把 USDT 卖给别的用户，对方用银行转账付你人民币。不用选网络。</small></a></div>');
let M = { dir: 'in' };
const MV = { in: ['w', 's'], out: ['s', 'w'], sf: ['s', 'f'], fs: ['f', 's'], ff: ['w', 'f'], bf: ['f', 'w'] }, MA3 = { w: '资金账户', s: '现货账户', f: '合约账户' }, mdir = (x, y) => Object.keys(MV).find(k => MV[k][0] === x && MV[k][1] === y);
const mhave = k => k === 'w' ? S.w.fund : k === 's' ? Eng.freeCash(S.live) : Fut.movable(S.fu);
function moveSheet(dir) {
  M.dir = MV[dir] ? dir : S.w.fund > 0.005 ? 'in' : 'out'; const [x, y] = MV[M.dir], sel1 = (n, v) => `<select data-msel="${n}" aria-label="${n === 'x' ? '从哪个账户' : '到哪个账户'}">${Object.entries(MA3).map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  openSheet(`<h2>划转</h2><div class="swap"><p><span>从</span>${sel1('x', x)}</p><p><span>到</span>${sel1('y', y)}</p><button data-swap aria-label="交换方向">${ic('swap')}</button></div>
  <p class="lab2">数量，USDT</p><div class="inp"><input id="m-amt" inputmode="decimal" autocomplete="off" aria-label="划转数量" placeholder="0"><button data-mall>全部</button></div><p class="mut sm">可划转 ${U2(mhave(x))} USDT。免费，马上到。</p>
  <p class="note"><b>资金账户</b>用来买进、卖出 USDT。<b>现货账户</b>用来买卖币。<b>合约账户</b>用来做多做空。三个都在平台里，都是你的。</p><p class="sm down" id="m-msg" role="alert"></p><button class="btn" data-mgo>确认划转</button>`);
}
sheet.addEventListener('change', e => { const k = e.target.dataset?.msel; if (!k) return; let [x, y] = MV[M.dir], v = e.target.value; if (k === 'x') { if (v === y) y = x; x = v; } else { if (v === x) x = y; y = v; } moveSheet(mdir(x, y)); });
// 和合约账户之间的划转。没平仓的盈利不能转走
function moveF(dir, u) {
  const [x, y] = MV[dir], have = mhave(x); if (!(u > 0)) return { err: '先填要划转多少。' }; if (u > have + 0.005) return { err: `${MA3[x]}里能划转的只有 ${Pay.f2(have).toFixed(2)} USDT。` }; u = have - u < 0.005 ? have : u;
  const put = (k, v) => { if (k === 'w') S.w.fund = Math.max(0, Math.round((S.w.fund + v) * 1e6) / 1e6); else if (k === 's') Eng.flow(S.live, v); else Fut.flow(S.fu, v); }; PR.stamp(1); put(x, -u); put(y, u); PR.stamp(1); Pay.log(S.w, { at: Eng.now(), k: dir, u }); return { u };
}

/* ---------- C2C ---------- */
let C = { side: 'buy', zone: 'pick', cny: '', u: '' }, oid = 0, txid = 0;
const adCard = a => `<div class="adc"><div class="who"><span>${a.n[0]}</span><b>${a.n}</b><span class="mut sm" style="width:auto;background:none;margin-inline-start:auto;font-weight:400">${n0(a.deals)} 单，完成率 ${a.rate}%</span></div><div><strong><small>¥</small> ${a.p.toFixed(2)}</strong><p>数量 ${n0(a.q)} USDT<br>限额 ¥${n0(a.lo)} 到 ¥${n0(a.hi)}<br>平均${C.side === 'buy' ? '放币' : '付款'} ${a.mins} 分钟</p></div><div><p class="pays">${a.pay.map(p => `<span>${p}</span>`).join('')}</p><button class="btn ${C.side}" data-ad="${a.id}">${C.side === 'buy' ? '购买' : '出售'}</button></div></div>`;
function c2c() {
  const b = C.side === 'buy', open = Pay.openOrd(S.w), list = (b ? Pay.SELLERS : Pay.BUYERS).slice().sort((x, y) => b ? x.p - y.p : y.p - x.p);
  view.innerHTML = `<div class="wrap sub">${subTop('C2C')}<div class="lt"><button data-cs="buy" class="${b ? 'on' : ''}">购买</button><button data-cs="sell" class="${b ? '' : 'on'}">出售</button><button data-cz="fast" class="${C.zone === 'fast' ? 'on' : ''}" style="margin-inline-start:auto">快捷区</button><button data-cz="pick" class="${C.zone === 'pick' ? 'on' : ''}">自选区</button></div>
  ${open ? `<button class="flow" data-oo="${open.id}"><div><small>有一笔没做完的订单</small><b>${open.side === 'buy' ? '购买' : '出售'} ${U2(open.u)} USDT</b></div><i>继续</i></button>` : flowBar()}
  ${C.zone === 'fast' ? `<p class="lab2">${b ? '我要付' : '我要卖'}</p><div class="inp"><input id="c-v" inputmode="decimal" autocomplete="off" aria-label="${b ? '人民币金额' : 'USDT 数量'}" placeholder="${b ? '例如 2000' : '例如 100'}" value="${b ? C.cny : C.u}"><b>${b ? '人民币' : 'USDT'}</b><button data-call>全部</button></div><p class="mut sm">${b ? `银行卡余额 ${yuan(S.w.bank)}` : `资金账户 ${U2(S.w.fund)} USDT`}</p>${kvs([[b ? '约收到' : '约收到人民币', '<span id="c-get">0.00</span>'], ['单价', `约 ¥${(b ? 6.62 : 6.59).toFixed(2)}`], ['付款方式', '银行卡']])}<p class="note">快捷区由平台帮你挑一位信誉好的商家。省事，价格不一定最低。</p><p class="sm down" id="c-msg" role="alert"></p><button class="btn go ${C.side}" data-cfast>${b ? '购买' : '出售'} USDT</button>`
    : `<p class="mut sm" style="margin-top:12px">${b ? `银行卡余额 ${yuan(S.w.bank)}。选商家看三点：单数多，完成率高，限额包含你的金额。` : `资金账户 ${U2(S.w.fund)} USDT。选买家先看完成率，再看价格。`}</p>${list.map(adCard).join('')}`}
  <p class="fine">商家、价格和订单都是编的。报价按 ${Pay.AS_OF} 场外大约 ${Pay.MID} 元一个 USDT 设定，不会变动。<button class="word" data-rule>真实里要先知道什么</button></p></div>`;
  if (C.zone === 'fast') cget();
}
function cget() { const b = C.side === 'buy', v = num($('#c-v')?.value), el = $('#c-get'); if ($('#c-msg')) $('#c-msg').textContent = ''; if (el) el.textContent = v > 0 ? (b ? U2(v / 6.62) + ' USDT' : yuan(Pay.f2(v * 6.59))) : '0.00'; }
const ruleSheet = () => { S.seen.c2c = 1; save(); openSheet('<h2>动真钱之前，先知道三件事</h2><p><b>这里全是假的。</b>银行、商家、付款都只是练习，不要填任何真实的卡号或密码。</p><p style="margin-top:10px"><b>如果你在中国大陆：</b>2026 年 2 月，央行等八个部门发文，法定货币和虚拟货币兑换的业务一律禁止。买卖出了事，损失自己承担。收到来路不明的钱，银行卡还可能被冻结。</p><p style="margin-top:10px"><b>如果你在美国：</b>币安主站不给美国居民用，也就用不了这种人民币 C2C。通常是在当地合规的平台，用银行转账直接买。</p><p style="margin-top:10px">练习这套流程，是为了看懂钱怎么走，不代表在你那里就可以这样做。</p><button class="btn" data-close>明白，开始练习</button>'); };
function adSheet(id) {
  const a = Pay.ad(id), b = C.side === 'buy';
  openSheet(`<h2>${b ? '购买' : '出售'} USDT</h2>${kvs([['商家', `${a.n}，${n0(a.deals)} 单，完成率 ${a.rate}%`], ['单价', '¥' + a.p.toFixed(2)], ['限额', `¥${n0(a.lo)} 到 ¥${n0(a.hi)}`]])}
  <p class="lab2">${b ? '要付多少人民币' : '要卖多少 USDT'}</p><div class="inp"><input id="a-v" inputmode="decimal" autocomplete="off" aria-label="${b ? '人民币金额' : 'USDT 数量'}" placeholder="0" value="${b ? C.cny : C.u}"><button data-aall>全部</button></div><p class="mut sm" id="a-get">${b ? `银行卡余额 ${yuan(S.w.bank)}` : `资金账户 ${U2(S.w.fund)} USDT`}</p>
  <p class="say2"><small>商家的话</small>${a.say}</p><p class="sm down" id="a-msg" role="alert"></p><button class="btn ${C.side}" data-ago="${id}">下单</button>`);
}
function place2(id, v, say) {
  const b = C.side === 'buy', r = b ? Pay.buyAd(S.w, id, v, Eng.now()) : Pay.sellAd(S.w, id, v, Eng.now()); if (r.err) { say(r.err); return; }
  oid = r.o.id; C.cny = C.u = ''; note('c2c', { side: r.o.side, ad: Pay.ad(id).n, cny: r.o.cny, u: r.o.u }); save(); go('order'); runW();
}
const left = o => { const s = Math.max(0, Math.round((o.end - Eng.now()) / 1000)); return `${Math.floor(s / 60)}:${p2(s % 60)}`; };
const OST = { pay: '待付款', rel: '等卖家放币', stuck: '卖家没有放币', wait: '等买家付款', claimed: '请确认收款', done: '已完成', cancel: '已取消', late: '超时，已自动取消', lost: '申诉结束' };
function order() {
  const o = Pay.ord(S.w, oid) || Pay.openOrd(S.w) || S.w.ords[0]; if (!o) { view.innerHTML = `<div class="wrap sub">${subTop('订单')}<p class="emp">还没有订单。</p><a class="btn" href="#c2c">去 C2C</a></div>`; return; }
  oid = o.id; const a = Pay.ad(o.ad), b = o.side === 'buy', st = o.st; let steps, body = '', btn = '';
  if (b) {
    const at = st === 'pay' ? (o.paid ? 2 : 1) : st === 'rel' || st === 'stuck' ? 3 : st === 'done' ? 5 : 9;
    steps = [['下单，平台锁住卖家的 USDT', '卖家拿不走了，你可以放心付款。'], [`在银行转 ${yuan(o.cny)} 给卖家`, '平台里没有付款按钮，付款要去银行里做。'], ['回来点“我已完成付款，通知卖家”', '没付就点，算违规。'], ['卖家看到钱，放币给你', 'USDT 进入资金账户。']].map((x, i) => [...x, i < at ? 'ok' : i === at ? 'now' : '']);
    if (st === 'pay') { body = `<p class="say2"><small>${a.n}</small>${a.say}</p>`; btn = o.paid ? '<button class="btn" data-claim>我已完成付款，通知卖家</button>' : '<button class="btn" data-pay>打开练习银行，去付款</button><button class="btn ghost" data-claim>我已完成付款，通知卖家</button><button class="btn ghost" data-ocancel>取消订单</button>'; }
    if (st === 'rel') body = '<p class="note" aria-live="polite">已经通知卖家。卖家正在查看银行，看到钱就会放币，等几秒。</p><button class="btn ghost" data-ocancel>取消订单</button>';
    if (st === 'stuck') { body = `<p class="note red"><b>卖家一直不放币。</b>回头看：订单上的卖家实名是<b>${a.real}</b>，你却把钱转给了<b>${a.payee}</b>。钱没有进卖家本人的账户，平台就很难帮你。</p>`; btn = '<button class="btn" data-appeal>申诉</button>'; }
    if (st === 'lost') body = '<p class="note red">真实里，这笔钱多半追不回来。练习版把钱还给了你，记住三个信号：<b>价格低得离谱，完成率很低，收款人和实名不一致。</b></p>';
  } else {
    const at = st === 'wait' ? 1 : st === 'claimed' ? 2 : st === 'done' ? 4 : 9;
    steps = [[`下单，平台锁住你的 ${U2(o.u)} USDT`, '现在对方拿不到，你也动不了。'], ['买家用银行转账付你', '真实里等几分钟，这里几秒。'], ['打开自己的银行，确认钱到了', '看余额和付款人姓名，不看对方发来的截图。'], ['点“确认收款并放币”', 'USDT 交给买家，不能反悔。']].map((x, i) => [...x, i < at ? 'ok' : i === at ? 'now' : '']);
    if (st === 'claimed') { body = `<p class="say2"><small>${a.n}</small>${a.say}</p>`; btn = '<a class="btn" href="#bank">打开练习银行，看钱到了没有</a><button class="btn ghost" data-rel>确认收款并放币</button>'; }
    if (o.risk && st === 'done') body = '<p class="note red">你给付款人不是本人的订单放了币。如果那笔钱来路不明，银行卡可能会被冻结。下次先退款，再申诉。</p>';
  }
  const fin = st === 'done' ? `<p class="note">${b ? `<b>${U2(o.u)} USDT 已经在资金账户。</b>想买币，要先划转到现货账户。` : `<b>${yuan(o.cny)} 已经在你的银行卡。</b>`}</p>${b ? '<button class="btn" data-mv="in">划转到现货账户</button>' : '<a class="btn" href="#bank">看银行卡</a>'}` : '';
  view.innerHTML = `<div class="wrap sub">${subTop('订单详情')}<h2 style="margin-top:8px">${OST[st]}${st === 'pay' && !o.paid ? ` <span id="left">${left(o)}</span>` : ''}</h2>${kvs([[b ? '付款金额' : '收款金额', `<b>${yuan(o.cny)}</b>`], ['数量', `${U2(o.u)} USDT`], ['单价', '¥' + o.p.toFixed(2)], [b ? '卖家实名' : '买家实名', `<b>${a.real}</b>`]])}${st === 'cancel' || st === 'late' || st === 'lost' ? '' : `<ol class="steps" style="margin-top:18px">${steps.map(x => `<li class="${x[2]}">${x[0]}${x[2] === 'now' || !x[2] ? `<small>${x[1]}</small>` : ''}</li>`).join('')}</ol>`}${body}${btn ? `<div class="set">${btn}</div>` : ''}${fin}${st === 'cancel' || st === 'late' || st === 'lost' ? '<a class="btn" href="#c2c" style="margin-top:12px">重新选一位商家</a>' : ''}</div>`;
}
function paySheet() {
  const o = Pay.ord(S.w, oid), a = Pay.ad(o.ad);
  openSheet(`<h2>练习银行：转账</h2>${kvs([['收款人', `<b>${a.payee}</b>`], ['收款账户', '练习卡，尾号 0000'], ['金额', `<b>${yuan(o.cny)}</b>`], ['你的余额', yuan(S.w.bank)]])}<p class="note">先核对：订单上的卖家实名是<b>${a.real}</b>。收款人是同一个名字吗？</p><button class="btn" data-bank="1">名字一样，确认转账</button><button class="btn ghost" data-bank="0">名字不一样，不转</button>`);
}

/* ---------- 练习银行和钱包 ---------- */
const LN = { bankout: '转出', bankin: '收到转账', back: '退回', c2cbuy: 'C2C 购买', c2csell: 'C2C 出售', in: '划转，资金到现货', out: '划转，现货到资金', wd: '提币到钱包', dep: '链上充值', sf: '划转，现货到合约', fs: '划转，合约到现货', ff: '划转，资金到合约', bf: '划转，合约到资金' };
function bank() {
  const w = S.w, o = Pay.openOrd(w), L1 = w.log.filter(x => ['bankout', 'bankin', 'back'].includes(x.k)); let tip = '';
  if (o?.side === 'sell' && o.st === 'claimed') { const a = Pay.ad(o.ad); tip = o.paid ? `<p class="note">收到 <b>${yuan(o.cny)}</b>，付款人是<b>${a.payer}</b>。订单上的买家实名是<b>${a.real}</b>。${a.bad ? '名字对不上。' : '金额和名字都对，可以放币。'}</p>` : `<p class="note red">买家说已经付了 ${yuan(o.cny)}，但这里还没有。钱没到，就不要放币。</p>`; tip += '<a class="btn" href="#order" style="width:100%">回到订单</a>'; }
  if (o?.side === 'buy' && o.st === 'pay') tip = '<a class="btn" href="#order" style="width:100%">回到订单</a>';
  view.innerHTML = `<div class="wrap sub">${subTop('练习银行')}<div class="card2"><p class="mut sm">储蓄卡，练习用，尾号 0000</p><p class="tot">${yuan(w.bank)}</p></div>${tip}<h2 style="font-size:17px;margin-top:20px">明细</h2>${L1.map(x => `<div class="row3 n"><span><b>${x.n || LN[x.k]}</b><small>${ltime(x.at)}</small></span><b class="e ${ud(x.cny)}">${sg(x.cny)}</b></div>`).join('') || '<p class="emp">还没有转账。</p>'}<p class="fine">这是假的银行，用来看清“付款”发生在平台外面。</p></div>`;
}
let clip = '';
const adr = a => `<p class="addr">${a}</p>`;
function wallet() {
  const w = S.w;
  view.innerHTML = `<div class="wrap sub">${subTop('我的钱包')}<p class="tot" style="margin-top:6px">${U2(Pay.wallet(w))} <small style="font-size:15px">USDT</small></p><p class="mut sm">这个钱包归你自己管，平台看不到，也动不了。同样是 USDT，放在不同网络上，是分开算的。</p>
  ${Object.entries(Pay.NETS).map(([k, N]) => `<div class="card2"><div style="display:flex;justify-content:space-between"><b>${N.s}</b><b>${U2(w.w[k])} USDT</b></div><p class="mut sm">${N.n}，网络费用 ${N.gas} 付，你有 ${+w.gas[k].toFixed(5)} ${N.gas}</p><p class="mut sm" style="margin-top:8px">收款地址</p>${adr(Pay.walAddr(k))}<div class="g2"><button class="btn ghost" data-copy="${Pay.walAddr(k)}">复制地址</button><button class="btn ghost" data-send="${k}" ${w.w[k] > 0 ? '' : 'disabled'}>转出</button></div></div>`).join('')}
  <p class="fine">地址是编的，在真实网络上不存在，不要往里转真的币。</p></div>`;
}
let N1 = { net: '', to: '', amt: '', from: '' }, D1 = 'bsc';
function sendSheet(k) { const N = Pay.NETS[k]; N1.wn = k; openSheet(`<h2>从钱包转到平台</h2>${kvs([['网络', N.n], ['可转', `${U2(S.w.w[k])} USDT`], ['网络费', `${N.cost} ${N.gas}，你有 ${+S.w.gas[k].toFixed(5)}`]])}<p class="lab2">平台给你的充值地址</p><div class="inp"><input class="ad2" id="s-to" autocomplete="off" aria-label="充值地址" placeholder="到“充值”页复制"><button data-paste="s-to">粘贴</button></div><p class="lab2">数量，USDT</p><div class="inp"><input id="s-amt" inputmode="decimal" autocomplete="off" aria-label="数量" placeholder="0"><button data-sall>全部</button></div><p class="sm down" id="s-msg" role="alert"></p><div id="s-gas"></div><button class="btn" data-sgo>确认转出</button>`); }
function deposit() {
  const N = Pay.NETS[D1];
  view.innerHTML = `<div class="wrap sub">${subTop('充值 USDT')}<p class="mut sm" style="margin-top:4px">把钱包里的 USDT 转进平台。先选网络，要和你转出时用的一样。</p><div class="netc">${Object.entries(Pay.NETS).map(([k, x]) => `<button data-dn="${k}" class="${k === D1 ? 'on' : ''}"><b>${x.n}</b><small>${x.t}到账</small></button>`).join('')}</div><div class="card2"><div class="qr"><span>练习用</span></div><p class="mut sm">充值地址，只收${zs(N.s)}上的 USDT</p>${adr(Pay.EX[D1])}<button class="btn" data-copy="${Pay.EX[D1]}" style="width:100%">复制地址</button></div><a class="btn ghost" href="#wallet" style="width:100%">去我的钱包转出</a><p class="note">到账后，钱会直接进入现货账户。如果用错网络，平台看不到这笔钱，可能找不回来。</p></div>`;
}

/* ---------- 提币 ---------- */
const NSVG = `<svg class="road" viewBox="0 0 340 150" role="img" aria-label="平台和钱包之间有三条路，两边要走同一条"><g style="fill:none;stroke:var(--line);stroke-width:16;stroke-linecap:round"><path d="M70 75C110 25 230 25 270 75"/><path d="M70 75H270"/><path d="M70 75C110 125 230 125 270 75"/></g><path d="M70 75H270" style="fill:none;stroke:var(--ring);stroke-width:16;stroke-linecap:round"/><g style="fill:var(--ink)"><rect x="14" y="50" width="62" height="50" rx="8"/><rect x="264" y="50" width="62" height="50" rx="8"/></g><g text-anchor="middle" font-size="14"><text x="45" y="80" style="fill:var(--bg)">平台</text><text x="295" y="80" style="fill:var(--bg)">钱包</text></g><g text-anchor="middle" font-size="12.5" style="paint-order:stroke;stroke:var(--bg);stroke-width:4px"><text x="170" y="33" style="fill:var(--ink)">以太坊</text><text x="170" y="126" style="fill:var(--ink)">波场</text></g><text x="170" y="80" text-anchor="middle" font-size="12.5" style="fill:var(--on)">BNB 智能链</text></svg>`;
const netHelp = () => openSheet(`<h2>网络是什么</h2>${NSVG}<p>把 USDT 想成包裹，<b>网络就是送货的公司</b>。同一个包裹，可以交给不同的公司送，价钱和快慢不一样。</p><p style="margin-top:8px"><b>地址就是收件地址。</b>波场的地址 T 开头，以太坊和 BNB 智能链的地址 0x 开头。</p><p style="margin-top:8px"><b>唯一的规则：</b>对方用哪家收，你就用哪家寄。寄错了，包裹会送到没人去取的地方，可能找不回来。</p><p class="mut sm" style="margin-top:8px">手续费便宜不是第一位，对方支不支持才是。</p><button class="btn" data-close>懂了</button>`);
function withdraw() {
  const w = S.w, N = Pay.NETS[N1.net] || {}; if (!N1.from) N1.from = Eng.freeCash(S.live) >= w.fund ? 'spot' : 'fund';
  view.innerHTML = `<div class="wrap sub">${subTop('提币 USDT', '<button class="word sm" data-nh>网络是什么</button>')}${flowBar()}
  <p class="lab2">1. 收款地址</p><div class="inp"><input class="ad2" id="w-to" autocomplete="off" aria-label="收款地址" placeholder="粘贴钱包的收款地址" value="${esc(N1.to)}"><button data-paste="w-to">粘贴</button></div><button class="word sm" data-pickad>去我的钱包拿地址</button>
  <p class="lab2">2. 网络</p><button class="inp" data-netpick style="width:100%;justify-content:space-between"><b>${N.n || '<span class="mut">请选择</span>'}</b><span class="mut">${N.n ? '更换' : '选择'}</span></button><div id="w-fit"></div>
  <p class="lab2">3. 数量，USDT</p><div class="inp"><input id="w-amt" inputmode="decimal" autocomplete="off" aria-label="提币数量" placeholder="最少 5" value="${esc(N1.amt)}"><button data-wall>全部</button></div>
  <p class="sm mut">从 <button class="word" data-wfrom>${N1.from === 'fund' ? '资金账户' : '现货账户'}</button> 扣，可用 ${U2(N1.from === 'fund' ? w.fund : Eng.freeCash(S.live))}</p>
  <div style="margin-top:14px" id="w-sum"></div><p class="sm down" id="w-msg" role="alert"></p><button class="btn" data-wgo style="width:100%">提币</button><p class="fine">网络费和最低数量参考 2026 年 12 月的公开资料，真实的会变，以平台当时显示的为准。</p></div>`;
  wsum();
}
function wsum() {
  const N = Pay.NETS[N1.net], a = num(N1.amt), to = N1.to.trim(), fit = !to || !N || Pay.fits(N1.net, to);
  $('#w-sum').innerHTML = kvs([['网络费', N ? `${N.fee} USDT` : '选好网络后显示'], ['钱包收到', `<b>${N && a > N.fee ? n2(a - N.fee) : '0.00'} USDT</b>`]]);
  $('#w-fit').innerHTML = fit ? '' : `<p class="note red">地址和网络对不上。${to[0] === 'T' ? 'T 开头的是波场地址，网络要选 Tron (TRC20)。' : to.startsWith('0x') ? '0x 开头的是以太坊或 BNB 智能链的地址，不能走波场。' : '这不像一个钱包地址。'}</p>`;
}
const netSheet = () => openSheet(`<h2>选择网络</h2><p class="mut sm">先看你的钱包用哪条网络收款，再看手续费。</p><div class="netc">${Object.entries(Pay.NETS).map(([k, x]) => { const ok = !N1.to || Pay.fits(k, N1.to); return `<button data-net="${k}" class="${k === N1.net ? 'on' : ''} ${ok ? '' : 'bad'}"><b>${x.n}</b><small>手续费 ${x.fee} USDT，最少 ${x.min}，${x.t}</small>${ok ? '' : '<small>和你填的地址对不上</small>'}</button>`; }).join('')}</div>`);
const adrSheet = () => openSheet(`<h2>我的钱包收款地址</h2><p class="mut sm">在真实的钱包里，也是先选网络，再复制地址。</p>${[['trx', '波场（TRC20）'], ['bsc', 'BNB 智能链（BEP20）和以太坊（ERC20）共用']].map(([k, n]) => `<div class="card2"><b>${n}</b>${adr(Pay.walAddr(k))}<button class="btn ghost" data-useadr="${Pay.walAddr(k)}">用这个地址</button></div>`).join('')}`);
function wdConfirm() {
  const N = Pay.NETS[N1.net], a = num(N1.amt), to = N1.to.trim();
  openSheet(`<h2>确认提币</h2>${kvs([['数量', `${n2(a)} USDT`], ['网络', N.n], ['网络费', `${N.fee} USDT`], ['钱包收到', `<b>${n2(a - N.fee)} USDT</b>`]])}<p class="lab2">地址，从头到尾看一遍</p>${adr(to)}<p class="note">链上转账发出去就追不回来。${a > 50 ? '第一次提，建议先提 10 USDT 试试。' : '先提一小笔试试，这个做法很好。'}</p><button class="btn" data-wok>地址和网络都对，提币</button><p class="fine" style="margin-top:8px">真实平台这一步会要你的通行密钥或验证码，练习版直接通过。</p>`);
}
function txView() {
  const t = S.w.txs.find(x => x.id === txid) || S.w.txs[0]; if (!t) { view.innerHTML = `<div class="wrap sub">${subTop('转账进度')}<p class="emp">还没有转账。</p></div>`; return; }
  txid = t.id; const p = Pay.phase(t, Eng.now()), N = Pay.NETS[t.net], wd = t.k === 'wd', L2 = [[wd ? '平台审核' : '钱包签名', wd ? '检查有没有风险' : '用你的钥匙确认'], ['送上网络', `交给${zs(N.s)}`], [`网络确认 ${p.c} / ${N.conf}`, '很多台电脑一起核对这笔账，确认够了才算数'], [wd ? '钱包收到' : '平台入账', wd ? `${n2(t.amt - t.fee)} USDT` : `${n2(t.amt)} USDT，进入现货账户`]];
  view.innerHTML = `<div class="wrap sub">${subTop('转账进度')}<h2 style="margin-top:8px" aria-live="polite">${t.st === 'go' ? '正在路上' : t.st === 'ok' ? '到账了' : '平台没有收到'}</h2>${kvs([['数量', `${n2(t.amt)} USDT`], ['网络', N.n], ['网络费', wd ? `${t.fee} USDT` : `${N.cost} ${N.gas}`]])}<ol class="steps" style="margin-top:18px">${L2.map((x, i) => `<li class="${t.st === 'ok' || i < p.i ? 'ok' : t.st === 'go' && i === p.i ? 'now' : ''}">${x[0]}<small>${x[1]}</small></li>`).join('')}</ol>${t.st === 'wrong' ? `<p class="note red">你用${zs(N.s)}寄出，但填的是另一条网络的充值地址。钱已经离开钱包，平台却看不到。真实里要找客服，不一定能找回来。</p>` : ''}${t.st === 'go' ? '<p class="mut sm">真实里大约要一两分钟，这里十几秒。</p>' : `<a class="btn" href="#${wd ? 'wallet' : 'assets'}">${wd ? '看我的钱包' : '看资产'}</a>`}</div>`;
}
function bills() {
  view.innerHTML = `<div class="wrap sub">${subTop('账单')}<p class="mut sm" style="margin-top:4px">钱每动一次，这里记一条。买卖币的记录在“交易”的“历史成交”里。</p>${S.w.log.map(x => `<div class="row3 n"><span><b>${LN[x.k] || x.k}</b><small>${ltime(x.at)}${x.n ? '，' + esc(x.n) : ''}</small></span><span class="e">${x.u != null ? `<b>${MV[x.k] ? n2(x.u) : sg(x.u)} USDT</b>` : ''}${x.cny != null ? `<small>${x.cny < 0 ? '−' : '+'}${yuan(Math.abs(x.cny))}</small>` : ''}${x.fee ? `<small>网络费 ${x.fee}</small>` : ''}</span></div>`).join('') || '<p class="emp">还没有记录。</p>'}</div>`;
}

// 订单和转账按时间往前走
let wT = 0;
function runW() {
  clearTimeout(wT); const ev = Pay.tick(S.w, S.live, Eng.now());
  if (Pay.busy(S.w)) wT = setTimeout(runW, 1000);
  if (ev.length) { for (const e of ev) note('money', { e: e.k, ...(e.o ? { ad: Pay.ad(e.o.ad).n, cny: e.o.cny, u: e.o.u } : { net: e.t.net, amt: e.t.amt }) }); save(); }
  if (!L) {
    if (V === 'order') { if (ev.length) render(); else { const o = Pay.ord(S.w, oid), el = $('#left'); if (el && o) el.textContent = left(o); } }
    else if (V === 'tx') { if (ev.length || Pay.busy(S.w)) render(); }
    else if (ev.length && ['bank', 'wallet', 'home', 'c2c', 'assets', 'bills'].includes(V)) render();
  }
  for (const e of ev) {
    if (e.step >= 0) doneStep(e.step, e.o || e.t);
    else if (e.k === 'claimed' && V !== 'order') toast('买家说已经付款了。先去练习银行看钱到了没有。');
    else if (e.k === 'landed') toast(`练习银行收到 ${yuan(e.o.cny)}。`);
    else if (e.k === 'wd' && V !== 'tx') toast('提币到账了，在“我的钱包”里看。'); else if (e.k === 'dep' && V !== 'tx') toast('充值到账了，在现货账户里。');
  }
}

/* ---------- 资产（当前行情） ---------- */
let at = 'all';
const aTabs = () => `<div class="lt">${[['all', '总览'], ['spot', '现货'], ['fut', '合约'], ['fund', '资金'], ['rev', '交易分析'], ['h', '历史练习']].map(([k, n]) => `<button data-at="${k}" class="${(isL() ? at : 'h') === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
function assetsL() {
  const w = S.w, A = S.live, u = exU(), three = '<div class="three"><button data-add>添加资金</button><button data-out>提现</button><button data-mv>划转</button></div>', head = (t, v) => `<p class="mut sm" style="margin-top:14px">${t}</p><p class="tot">${U2(v)} <small style="font-size:15px">USDT</small></p><p class="mut sm">≈ ${cnyOf(v)}</p>`;
  const row = (h, a, b, c, d = '') => `<${h ? `button data-at="${h}"` : 'div'} class="row3"><span class="dot">${a}</span><span><b>${b}</b><small>${c}</small></span><span class="e">${d}</span></${h ? 'button' : 'div'}>`, val = v => `<b>${U2(v)}</b><small>${cnyOf(v)}</small>`;
  let body;
  if (at === 'all') { const t = tot(), td = PR.today(); body = `${head('平台里的总资产', u)}<button class="tdp" data-at="rev">今日盈亏 <b class="${ud(td)}">${sg(td)} USDT</b></button>${three}${flowBar()}${row('spot', '现货', '现货账户', '买卖币用', val(Eng.equity(A)))}${row('fut', '合约', '合约账户', Object.keys(S.fu.pos).length ? `${Object.keys(S.fu.pos).length} 个仓位` : '做多做空用', val(Fut.equity(S.fu)))}${row('fund', '资金', '资金账户', '买进、卖出 USDT 用', val(w.fund + Pay.locked(w)))}<h2>平台外面</h2><a class="row3" href="#bank"><span class="dot">银行</span><span><b>练习银行卡</b><small>人民币</small></span><b class="e">${yuan(w.bank)}</b></a><a class="row3" href="#wallet"><span class="dot">钱包</span><span><b>我的钱包</b><small>自己保管的 USDT</small></span><span class="e">${val(Pay.wallet(w))}</span></a><p class="fine">全部加起来约 ${yuan(t)}，开始时是 ${yuan(w.start)}。</p>`; }
  if (at === 'spot') { const lock = Eng.lockedCash(A); body = `${head('现货账户', Eng.equity(A))}${three}${row('', 'USDT', 'USDT', lock > 0 ? `冻结在挂单里 ${n2(lock)}` : '泰达币，和美元差不多一比一', val(A.cash))}${Object.entries(A.hold).map(([c, h]) => { const v = h.q * Eng.px(A, c), g = v - h.cost; return `<button class="row3" data-hc="${c}"><span class="dot">${c}</span><span><b>${c}</b><small>${Eng.fmtQ(c, h.q)}，均价 ${Eng.fmtP(c, h.cost / h.q)}</small></span><span class="e"><b>${U2(v)}</b><small class="${ud(g)}">${sg(g)}（${pc(g / h.cost)}）</small></span></button>`; }).join('')}`; }
  if (at === 'fut') { const f = S.fu, cs = Object.keys(f.pos), g = Fut.equity(f) - f.cash; body = `${head('合约账户，保证金余额', Fut.equity(f))}<div class="three"><a href="#fut">去交易</a><button data-mv="sf">转入</button><button data-mv="fs">转出</button></div><div class="fac">${kv('钱包余额', `${n2(f.cash)} USDT`)}${kv('未实现盈亏', `<span class="${ud(g)}">${sg(g)} USDT</span>`)}${kv('可用', `${n2(Fut.free(f))} USDT`)}</div>${cs.map(FX.card).join('') || '<p class="emp">没有仓位。</p>'}`; }
  if (at === 'fund') body = `${head('资金账户', w.fund + Pay.locked(w))}${three}${row('', 'USDT', 'USDT', Pay.locked(w) > 0 ? `锁在 C2C 订单里 ${U2(Pay.locked(w))}` : '可以划转，或者在 C2C 出售', val(w.fund))}`;
  view.innerHTML = `<div class="wrap">${aTabs()}${at === 'rev' ? '<div id="rev"></div>' : body}</div>`; if (at === 'rev') reviewInto($('#rev'), A, 1);
}
function setSheet() {
  openSheet(`<h2>设置</h2><p class="mut sm">涨跌颜色</p><div class="seg" id="col" style="margin:6px 0 16px"><button data-col="intl" class="${S.colors === 'intl' ? 'on' : ''}">绿涨红跌</button><button data-col="cn" class="${S.colors === 'cn' ? 'on' : ''}">红涨绿跌</button></div><p class="mut sm">开仓方式，现货买入和合约都一样</p><div class="seg" style="margin:6px 0 4px"><button data-qk="0" class="${S.qk ? '' : 'on'}">先写计划</button><button data-qk="1" class="${S.qk ? 'on' : ''}">直接下单</button></div><p class="mut sm" style="margin-bottom:16px">和真实平台一样快，就选“直接下单”。只有写了计划的，才算进毕业进度。</p><button class="btn ghost" data-sync>记录同步</button><button class="btn ghost" data-dl>把记录存成文件</button><button class="btn ghost" data-reset>清空，重新开始</button><p class="fine">这是教学软件“浅水区”，照着常见交易所的布局和步骤做，和任何交易所都没有关系。不碰真钱，也不构成投资建议。版本 ${(document.querySelector('script[src^="app.js"]')?.src.split('v=')[1] || '').slice(0, 6)}</p>`);
}

/* ---------- 词典 ---------- */
function dict() {
  view.innerHTML = `<div class="wrap sub">${subTop('词典', '<span></span>')}<p class="mut">遇到不懂的词，来这里查。</p><input id="find" type="search" placeholder="搜索，比如：止损" aria-label="搜索生词"><dl class="dict" id="dl"></dl></div>`;
  const f = () => { const q = $('#find').value.trim().toLowerCase(), r = Object.entries(WORDS).filter(([k, v]) => (k + v).toLowerCase().includes(q)); $('#dl').innerHTML = r.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('') || '<p class="emp">没找到这个词。换个说法试试。</p>'; };
  $('#find').oninput = f; f();
}

/* ---------- 事件与路由 ---------- */
view.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.go) return openLesson(d.go);
  if (d.mode) return setMode(d.mode);
  if ('fresh' in d) { if (lErr) { lErr = ''; render(); } return beat(true); }
  if (isMk(V)) { if (d.c) { if (d.c.endsWith('.P')) { cx = d.c.slice(0, -2); FX.pick(cx); } else { cx = ''; pick(d.c); } sel = null; location.hash = '#chart'; } else if (d.mk) { mk = d.mk; $$('[data-mk]').forEach(x => x.classList.toggle('on', x.dataset.mk === mk)); $('#rows').innerHTML = coinRows(); } return; }
  if (V !== 'trade' && V !== 'chart') return;
  if (d.c) { pick(d.c); if (isL()) { render(); beat(); return; } $$('.chips button').forEach(x => x.classList.toggle('on', x.dataset.c === F.c)); form(); live(); }
  else if (d.skip) { stop(); advance(+d.skip); save(); }
  else if ('play' in d) { if (play) stop(); else { play = 1; playT = setInterval(() => { advance(1); if (S.acct.t % 12 === 0) local(); }, 700); live(); } }
  else if (d.b) { sel = null; if (isL()) { tf = +d.b; $$('[data-b]').forEach(x => x.classList.toggle('on', +x.dataset.b === tf)); if (Live.shown(cc(), tf)) chart(); else { $('#rd').textContent = '正在读取…'; beat(); } return; } bar = +d.b; $$('[data-b]').forEach(x => x.classList.toggle('on', +x.dataset.b === bar)); chart(); }
  else if (d.im != null || d.is != null) { const k = d.im ? 'im' : 'is', v = d.im || d.is; S[k] = S[k] === v ? '' : v; $$(`[data-${k}]`).forEach(x => x.setAttribute('aria-pressed', x.dataset[k] === S[k])); save(); chart(); }
  else if ('cancelall' in d) { const A = S.live, n = A.orders.length; while (A.orders.length) { const o = Eng.cancel(A, A.orders[0].id); Eng.past(A, o, 'x', Eng.now()); note('cancel', rec(o)); } save(); form(); live(); toast(`撤掉了 ${n} 张委托。注意检查止损还在不在。`); }
  else if (d.ind) { S[d.ind] = S[d.ind] ? 0 : 1; b.setAttribute('aria-pressed', !!S[d.ind]); save(); chart(); }
  else if (d.side) { F.side = d.side; F.amt = ''; untouch(); form(); bookView(); }
  else if (d.t) { F.type = d.t; untouch(); form(); bookView(); }
  else if (d.adj) { touched[d.adj] = 1; const x = Math.max(0, num(F[d.adj]) * d.m || Eng.px(acc(), F.c)); F[d.adj] = x.toFixed(Eng.din(F.c, x)); $('#f-' + d.adj).value = F[d.adj]; if (isL()) sync(); pre(); }
  else if (d.pct) { const A = acc(), free = F.side === 'buy' ? Eng.freeCash(A) : Eng.freeCoin(A, F.c); if (!free) return toast(F.side === 'buy' ? '没有可用的 USDT 了。' : A.hold[F.c] ? `你的 ${F.c} 都锁在挂单里，先到“挂单”撤掉才能再卖。` : `你还没有 ${F.c}，要先买入。`); F.amt = F.side === 'buy' ? (Math.floor(free * d.pct) / 100).toFixed(2) : Eng.fmtQ(F.c, free * d.pct / 100).replace(/,/g, ''); $('#f-amt').value = F.amt; pre(); }
  else if (d.px) { if (F.type === 'limit') { touched.p = 1; F.p = d.px; $('#f-p').value = d.px; if (isL()) sync(); pre(); } else toast('选“限价”后，点这里的价格可以直接填进去。'); }
  else if (d.tab) { tab = d.tab; syncTabs(); panel(); }
  else if (d.cancel) { const o = Eng.cancel(acc(), +d.cancel); if (o) { Eng.past(acc(), o, 'x', Eng.now()); note('cancel', rec(o)); emit('cancel', o); save(); form(); live(); if (msDone) openSheet(`<h2>撤单了</h2><p>没等到价格，就把单子撤掉，锁住的 USDT 已经还给你。没买到也是正常结果，钱还在手里。</p>${finishMission()}`); else toast(o.sp ? '已撤单。注意：这部分币现在没有止损了。' : '已撤单，锁住的部分还给你了。'); } }
  else if ('msnext' in d) { if (planStep()) { S.ms.i++; S.ms.h = 0; note('msnext'); settle(); save(); mission(); toast('已经进入任务 2。点“+1天”，等止损或止盈成交。'); } }
  else if ('quit' in d) { S.ms = null; save(); mission(); }
  else if (b.id === 'go') submit();
});
view.addEventListener('input', e => {
  const t = e.target, k = t.dataset.f;
  if (t.id === 'c-v') { C[C.side === 'buy' ? 'cny' : 'u'] = t.value; return cget(); }
  if (t.id === 'w-to') { N1.to = t.value; return wsum(); } if (t.id === 'w-amt') { N1.amt = t.value; return wsum(); }
  if (t.id === 'f-sl') { const s = F.side === 'sell', free = s ? Eng.freeCoin(S.live, F.c) : Eng.freeCash(S.live), v = +t.value; F.amt = !(free > 0) || !v ? '' : s ? Eng.fmtQ(F.c, free * v / 100).replace(/,/g, '') : (Math.floor(free * v) / 100).toFixed(2); sync('sl'); return pre(); }
  if (!k) return;
  if (k === 'q' || k === 'u') { const a = num(t.value), p = pNow(), s = F.side === 'sell'; F.amt = !(a > 0) ? '' : (k === 'q') === s ? t.value : s ? Eng.fmtQ(F.c, a / p).replace(/,/g, '') : (a * p).toFixed(2); sync(k); return pre(); }
  F[k] = t.value; touched[k] = 1; if (isL()) sync(); pre();
});
view.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.f) e.target.blur(); });
for (const ev of ['pointerdown', 'pointermove']) view.addEventListener(ev, e => { const k = e.target.closest?.('#k'); if (!k || !K || (ev === 'pointermove' && e.pointerType === 'mouse' && !e.buttons && sel == null)) return; const i = K.idx(e.clientX - k.getBoundingClientRect().left); if (i !== sel) { sel = i; chart(); } });
function pick(c) { if (F.c !== c) { F.c = c; F.amt = F.p = F.tp = F.sp = ''; untouch(); sel = null; } }
// 新界面里的按钮，弹窗和页面共用一套
const trail = [];
document.addEventListener('click', e => {
  const b = e.target.closest?.('button,a'); if (!b || b.disabled) return; const d = b.dataset, w = S.w, A = S.live, has2 = k => k in d;
  if (FX.click(d, b) || PR.click(d, b) || FF.click(d)) return;
  if (has2('back')) { const p = trail.pop() || (V === 'chart' ? (cx ? 'fut' : 'trade') : 'home'); back = 1; go(p); }
  else if (d.dr) startDrill(d.dr, 0, 0, d.les || undefined); else if (has2('flow')) { const i = Pay.step(w); queue.length = 0; if (sheet.open) sheet.close(); if (i < 7) HOW[i].act(); }
  else if (has2('sum')) { queue.length = 0; sumSheet(); }
  else if (has2('sync')) { if (sy.err === 'two') { sy.err = ''; pull(); } else syncSheet(sy.err === 'key' || sy.err === 'readonly' || sy.err === 'missing' ? true : 0); } else if (has2('sykey')) syncSheet(true); else if (has2('sygo')) syGo(b); else if (has2('nosy')) { S.nosy = 1; save(); $('#syc')?.remove(); } else if (has2('synow')) { $('#syt').textContent = '正在同步…'; pushAt = fails = 0; pull(); } else if (has2('syoff')) { GH.close(); cloud = false; sy.err = ''; mark({ b: 0, s: [] }); syncSheet(); toast('断开了。进度还在这台设备上。'); if (V === 'home') render(); } else if (has2('dl')) download();
  else if (d.dt) { dt = d.dt; $$('[data-dt]').forEach(x => x.classList.toggle('on', x === b)); depth(); }
  else if (has2('add')) addSheet(); else if (has2('out')) outSheet(); else if (has2('set')) setSheet(); else if (has2('nh')) netHelp(); else if (has2('rule')) ruleSheet();
  else if (has2('mv')) moveSheet(d.mv); else if (has2('swap')) moveSheet(mdir(MV[M.dir][1], MV[M.dir][0]));
  else if (has2('mall')) $('#m-amt').value = Pay.f2(mhave(MV[M.dir][0])).toFixed(2);
  else if (has2('mgo')) { const u0 = num($('#m-amt').value), r = MV[M.dir].includes('f') ? moveF(M.dir, u0) : Pay.move(w, A, M.dir, u0, Eng.now()); if (r.err) { $('#m-msg').textContent = r.err; return; } note('money', { e: M.dir, u: r.u }); save(); sheet.close(); render(); PR.stamp(1); toast(`${U2(r.u)} USDT 已经到${MA3[MV[M.dir][1]]}。`); doneStep(r.step); }
  else if (has2('buyc') || has2('sellc')) { e.preventDefault(); C.side = has2('buyc') ? 'buy' : 'sell'; go('c2c'); }
  else if (has2('eye')) { S.hide = S.hide ? 0 : 1; save(); render(); }
  else if (d.col) { S.colors = d.col; save(); if (sheet.open) $$('[data-col]', sheet).forEach(x => x.classList.toggle('on', x === b)); render(); }
  else if (has2('reset')) resetSheet(); else if (has2('more')) moreSheet(); else if (has2('tohist')) { sheet.close(); if (V !== 'trade') go('trade'); setTimeout(() => setMode('h'), 80); }
  else if (d.qk) { S.qk = +d.qk; note('qk', { v: S.qk }); save(); $$('[data-qk]', sheet).forEach(x => x.classList.toggle('on', x === b)); if (V === 'fut') FX.form(); }
  else if (d.dox) go('fut');
  else if (d.at) { at = d.at === 'h' ? at : d.at; if (V === 'assets') { const m = d.at === 'h' ? 'h' : 'l'; if (S.mode !== m) setMode(m); else render(); beat(); } }
  else if (d.hc) { pick(d.hc); F.side = 'sell'; go('trade'); }
  else if (has2('pairs')) pairSheet(); else if (b.matches('a[href="#chart"]')) cx = ''; else if (d.pr) { pick(d.pr); sheet.close(); render(); beat(); }
  else if (has2('types')) typeSheet(); else if (d.ty) { F.type = d.ty; untouch(); sheet.close(); form(); bookView(); }
  else if (d.do) { F.side = d.do; go('trade'); }
  else if (d.cs) { C.side = d.cs; render(); } else if (d.cz) { C.zone = d.cz; render(); }
  else if (has2('call')) { const x = $('#c-v'); x.value = (C.side === 'buy' ? w.bank : Pay.f2(w.fund)).toFixed(2); C[C.side === 'buy' ? 'cny' : 'u'] = x.value; cget(); }
  else if (has2('cfast')) place2(C.side === 'buy' ? 's3' : 'b2', num($('#c-v').value), m => { $('#c-msg').textContent = m; });
  else if (d.ad) { adSheet(d.ad); aget(); }
  else if (has2('aall')) { $('#a-v').value = (C.side === 'buy' ? w.bank : Pay.f2(w.fund)).toFixed(2); aget(); }
  else if (d.ago) place2(d.ago, num($('#a-v').value), m => { $('#a-msg').textContent = m; });
  else if (d.oo) { oid = +d.oo; go('order'); }
  else if (has2('pay')) paySheet();
  else if (d.bank) {
    const o = Pay.ord(w, oid), a = Pay.ad(o.ad), same = a.real === a.payee;
    if (d.bank === '0') { note('money', { e: same ? 'namecheck-wrong' : 'namecheck-ok', ad: a.n }); save(); return openSheet(same ? '<h2>再看一眼</h2><p>两个名字其实一样，可以放心付款。</p><button class="btn" data-pay>回去付款</button>' : `<h2>你躲过了一个坑</h2><p>卖家实名是${a.real}，却让你转给${a.payee}。钱不进卖家本人的账户，平台就很难帮你追。</p><p style="margin-top:8px">正确的做法：不付款，取消订单，换一位商家。</p><button class="btn" data-ocancel>取消订单</button>`); }
    const r = Pay.bankPay(w, oid, Eng.now()); if (r.err) return toast(r.err); note('money', { e: 'paid', ad: a.n, cny: o.cny, bad: a.bad ? 1 : 0 }); save(); go('order'); toast(`练习银行转出 ${yuan(o.cny)}。现在告诉卖家。`);
  }
  else if (has2('claim')) { const r = Pay.claim(w, oid, Eng.now()); if (r.err === 'nopay') { note('money', { e: 'claim-early' }); return openSheet('<h2>你还没有付款</h2><p>在真实平台，没付钱就点这个按钮，会被当成恶意操作，账户可能受限。先去银行把钱转过去，再回来点。</p><button class="btn" data-close>知道了</button>'); } if (r.err) return toast(r.err); save(); render(); runW(); }
  else if (has2('ocancel')) { const r = Pay.cancel(w, oid); if (sheet.open) sheet.close(); if (r.err === 'paid') { note('money', { e: 'cancel-after-pay' }); return openSheet('<h2>付过款了，不能取消</h2><p>钱已经转给卖家。这时取消，平台会把 USDT 还给卖家，你就可能两头空。真实里只有卖家先把钱退回来，才能取消。</p><button class="btn" data-close>不取消</button>'); } if (r.err) return toast(r.err); save(); render(); toast('订单取消了，你没有付款，所以没有损失。'); }
  else if (has2('appeal')) { Pay.appeal(w, oid, Eng.now()); note('money', { e: 'appeal' }); save(); render(); }
  else if (has2('rel') || has2('relf')) {
    const o = Pay.ord(w, oid), a = Pay.ad(o.ad), r = Pay.release(w, oid, Eng.now(), has2('relf')); note('money', { e: r.err ? 'release-' + r.err : 'release', bad: a.bad ? 1 : 0 }); save();
    if (r.err === 'early') return openSheet('<h2>先别放，钱还没到</h2><p>买家说“已付款”，不等于你收到了钱。练习银行里现在还没有这一笔。</p><p style="margin-top:8px">在真实平台，这一下点下去，USDT 就给了对方，追不回来。这里替你拦住了。</p><a class="btn" href="#bank" data-close>去练习银行看看</a>');
    if (r.err === 'name') return openSheet(`<h2>付款人的名字不对</h2><p>买家实名是${a.real}，转钱给你的却是${a.payer}。这笔钱可能来路不明，收了以后，银行卡有被冻结的风险。</p><button class="btn" data-refund>把钱退回去，不卖给他</button><button class="btn ghost" data-relf>不管，照样放币</button>`);
    if (r.err) return toast(r.err); if (sheet.open) sheet.close(); render(); doneStep(r.step, r.o);
  }
  else if (has2('refund')) { const r = Pay.refund(w, oid, Eng.now()); if (r.err) return toast(r.err); note('money', { e: 'refund' }); save(); sheet.close(); render(); toast('钱退回去了，USDT 也回到你的资金账户。'); }
  else if (d.copy) { clip = d.copy; navigator.clipboard?.writeText?.(clip).catch(() => { }); toast('地址复制好了。'); }
  else if (d.paste) { if (!clip) return toast('还没有复制地址。先去复制一个。'); const x = $('#' + d.paste); x.value = clip; if (d.paste === 'w-to') { N1.to = clip; wsum(); } }
  else if (has2('pickad')) adrSheet(); else if (d.useadr) { N1.to = clip = d.useadr; sheet.close(); render(); }
  else if (has2('netpick')) netSheet(); else if (d.net) { N1.net = d.net; sheet.close(); render(); }
  else if (has2('wfrom')) { N1.from = N1.from === 'fund' ? 'spot' : 'fund'; render(); }
  else if (has2('wall')) { N1.amt = Pay.f2(N1.from === 'fund' ? w.fund : Eng.freeCash(A)).toFixed(2); $('#w-amt').value = N1.amt; wsum(); }
  else if (has2('wgo')) { const t = Pay.clean(JSON.parse(JSON.stringify(w))), r = Pay.withdraw(t, Eng.clean(JSON.parse(JSON.stringify(A)), 1), { ...N1, amt: num(N1.amt) }, Eng.now()); if (r.err) { if (r.err === 'fit') note('money', { e: 'net-mismatch', net: N1.net }); $('#w-msg').textContent = r.err === 'fit' ? '地址和网络对不上，先改好再提。' : r.err; return; } $('#w-msg').textContent = ''; wdConfirm(); }
  else if (has2('wok')) { const r = Pay.withdraw(w, A, { ...N1, amt: num(N1.amt) }, Eng.now()); if (r.err) return toast(r.err); txid = r.t.id; N1.amt = ''; note('money', { e: 'withdraw', net: r.t.net, amt: r.t.amt }); save(); go('tx'); runW(); }
  else if (d.dn) { D1 = d.dn; render(); }
  else if (d.send) { sendSheet(d.send); if (Object.values(Pay.EX).includes(clip)) $('#s-to').value = clip; }
  else if (has2('sall')) $('#s-amt').value = w.w[N1.wn].toFixed(2);
  else if (has2('sgo')) {
    const net = N1.wn, N = Pay.NETS[net], r = Pay.send(w, { net, to: $('#s-to').value, amt: num($('#s-amt').value) }, Eng.now()), m = $('#s-msg');
    if (r.err) { m.textContent = r.err === 'fit' ? `这个地址不是${zs(N.s)}的。到“充值”页，把网络选成 ${N.n}，再复制地址。` : r.err === 'gas' ? `你有 USDT，但没有 ${N.gas} 付网络费，转不出去。这是很多新手会遇到的事。` : r.err; $('#s-gas').innerHTML = r.err === 'gas' ? `<button class="btn ghost" data-gas="${net}">练习用：给钱包加一点 ${N.gas}</button>` : ''; note('money', { e: 'send-' + (r.err.length < 5 ? r.err : 'err'), net }); return; }
    txid = r.t.id; note('money', { e: 'deposit', net, amt: r.t.amt }); save(); go('tx'); runW();
  }
  else if (d.gas) { Pay.addGas(w, d.gas); save(); $('#s-msg').textContent = ''; $('#s-gas').innerHTML = '<p class="mut sm">加好了，再点一次“确认转出”。</p>'; }
});
const aget = () => { const b = C.side === 'buy', v = num($('#a-v')?.value), p = Pay.ad($('[data-ago]', sheet).dataset.ago).p; $('#a-get').textContent = v > 0 ? (b ? `约收到 ${U2(v / p)} USDT` : `约收到 ${yuan(Pay.f2(v * p))}`) : b ? `银行卡余额 ${yuan(S.w.bank)}` : `资金账户 ${U2(S.w.fund)} USDT`; };
sheet.addEventListener('input', e => { if (e.target.id === 'a-v') aget(); });
let back = 0;
const PAGES = ['learn', 'home', 'market', 'trade', 'fut', 'assets', 'words', ...SUBS];
const FX = FUTUI({ ffbtn: () => FF.btn(), ffstrip: () => FF.strip(), $, $$, view, sheet, num, kv, kvs, openSheet, toast, esc, ltime, WHYS, EXS, whyT, U2, p2, ic, askB, waitL, bq, stampT, errT, moveSheet, note, save, render, go, beat, S: () => S, V: () => V, busy: x => x == null ? sending : (sending = !!x), stamp: x => PR.stamp(x), grade: (k, r) => PR.grade(k, r), chart: c => { cx = c; sel = null; go('chart'); } });
const FF = FFUI({ $, sheet, openSheet, toast, num, p2, ic, ltime, U2, kvs, errT, render, save, beat, note, noteFill, S: () => S, noteF: f => FX.noteF(f), stamp: x => PR.stamp(x), hot: () => PR.HOT, coin: () => cc(), beating: () => beating, busy: x => x == null ? sending : (sending = !!x) });
const PR = PRO({ $, view, sheet, openSheet, ltime, whyT, p2, ic, esc, subTop, askB, waitL, stampT, save, render, toast, rows: () => coinRows(), S: () => S });
function render() {
  const R = document.documentElement; R.dataset.c = S.colors; R.toggleAttribute('data-sub', SUBS.includes(V) || V === 'words');
  $$('#nav a').forEach(a => a.classList.toggle('on', a.hash === '#' + (V === 'learn' ? 'home' : V)));
  const direct = { learn, words: dict, home, fut: FX.page, grad: PR.grad, market: marketL, chart: chartL, c2c, order, bank, wallet, deposit, withdraw, tx: txView, bills }[V];
  if (direct) { direct(); if (V === 'home') paintSync(); if (V === 'c2c' && !S.seen.c2c && !sheet.open) ruleSheet(); return; }
  const id = Eng.seg(S.acct.t).id;
  if (!isL() && !Eng.ready(id)) { view.innerHTML = '<p class="wait">正在载入真实历史行情…</p>'; const v = V; load(id).then(() => { if (V === v) { settle(); render(); } }, () => { if (V === v) view.innerHTML = '<p class="wait">行情没有载入成功。请检查网络，然后重新打开页面。</p>'; }); return; }
  ({ trade, assets })[V]();
}
function paintAll() { if (!L) render(); else document.documentElement.dataset.c = S.colors; }
// 首页、行情和资金类页面都用当前行情；做历史练习的任务时，交易页自动回到历史练习
function fitMode() { const m = V === 'trade' && (S.ms || dr()?.own) ? 'h' : ['trade', 'assets', 'learn', 'words'].includes(V) ? S.mode : 'l'; if (m !== S.mode) { S.mode = m; setDec(); F.amt = F.p = F.tp = F.sp = ''; untouch(); sel = null; } }
function route() { const v = location.hash.slice(1) || 'home'; if (!PAGES.includes(v)) return; if (v !== V) { stop(); if (back) back = 0; else { if (!SUBS.includes(v) && v !== 'words') trail.length = 0; trail.push(V); if (trail.length > 20) trail.shift(); } V = v; fitMode(); render(); scrollTo(0, 0); beat(); } }
addEventListener('hashchange', route);
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; if (!L) { if ($('#k')) chart(); if (V === 'assets') render(); } });
// 从别的设备换过来时，先看仓库里有没有新进度，再补算离开的这段时间
async function wake() { fails = 0; if (GH.on && navigator.onLine !== false && !FF.on) { hold = true; await Promise.race([pull(), new Promise(r => setTimeout(r, 6e3))]); hold = false; } beat(true); runW(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); if (FF.on) save(); else local(); push(true); pushJ(); } else { beat(); wake(); } });
addEventListener('pagehide', local); addEventListener('online', wake); addEventListener('offline', () => paintSync());
setInterval(() => { if (!document.hidden && !dirty && GH.on && !FF.on && !sheet.open) pull(); }, 3e5);

const packs = {};
function load(id) { const g = Eng.SEG.find(x => x.id === id); return packs[id] ||= Promise.all(Eng.HC.map(async c => { const r = await fetch(`data/${c.toLowerCase()}${g.f}.csv`); if (!r.ok) throw new Error(c); Eng.load(c, await r.text(), g); })).catch(e => { delete packs[id]; throw e; }); }
function start() {
  let o = null; try { o = JSON.parse(localStorage.getItem(KEY)); } catch { }
  S = cleanAll(o); if (!o) zeroAll(S, 300); Tm.use(S.tm);
  if (!Eng.COINS[F.c]) F.c = 'BTC'; if (!TYPES[F.type] || F.type === 'tp') F.type = 'market'; if (F.side !== 'sell') F.side = 'buy';
  V = PAGES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home'; fitMode();
  setDec(); render(); runW(); coach(); load('old').catch(() => { });
  dirty = S.saved > al.b; hold = GH.on && navigator.onLine !== false; beat(); wake(); navigator.storage?.persist?.().catch(() => { });
}
start();
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => setTimeout(() => { if (!navigator.connection?.saveData) r.active.postMessage('all'); }, 6e3)).catch(() => { });
}
