// 走春牧羊・據點的畫面：看守方、挑羊、對決結果、寫給同事的話。規則在 herd-war.js。
import * as R from './herd-rules.js?v=68';
import * as W from './herd-war.js?v=68';
import { isle, st, warAct } from './herd-save.js?v=68';
import { faceImg } from './who.js?v=22';
import { now } from './cloud.js?v=22';
import { play } from './sound.js?v=21';

const pic = f => `art/herd/${f}.webp?v=12`, safe = v => String(v).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
let at = 0, mode = '', group = 0, team = [], lane = 0, result = null, busy = false, hooks = null, near = () => false;
export const setup = h => { hooks = h; near = h.near; };
export const show = i => { at = i; mode = ''; result = null; };
export const groups = i => (isle.war[i] || Array(W.sizeOf(i).groups).fill(null));
export const owners = i => [...new Set(groups(i).filter(Boolean).map(q => q.n))];
const mineCount = () => Object.values(isle.war).filter(l => l.some(q => q?.n === st.me)).length;
const el = k => (k ? `<i class="el el-${R.BREEDS[k].type}">${R.TYPES[R.BREEDS[k].type]}</i>` : '<i class="el">?</i>');
const face = (k, extra = '') => (k ? `<span class="ft-ewe"><img src="${pic(k + 'f')}" alt="${R.BREEDS[k].n}">${el(k)}${extra}</span>` : `<span class="ft-ewe hid"><b>?</b>${el('')}${extra}</span>`);
const hours = ms => (ms >= R.HOUR ? `${Math.ceil(ms / R.HOUR)} 小時` : `${Math.max(1, Math.ceil(ms / 60000))} 分鐘`);
const size = () => W.sizeOf(at);
const head = (title, sub) => `<h2>${title}<span>${sub}</span></h2><button class="x" aria-label="關閉"></button>`;
/** 一路的勝率；守方看不到的那兩路當一半一半 */
const odds = (k, d) => (d?.[0] ? W.odds([k, st.p.sheep[k]], d) : .5);

function overview() {
  const S = size(), n = R.World.place(at, 0).n, l = groups(at), here = near(at), held = mineCount(), tries = W.triesLeft(st.p, now()), had = l.some(q => q?.n === st.me);
  const cards = l.map((q, g) => {
    const label = S.groups > 1 ? `第 ${g + 1} 組` : '守方';
    if (!q) return `<div class="ft-card empty"><b>${label}・還沒人守</b>${st.online && here && !had && held < W.WAR.hold ? `<button class="act" data-fort="hold" data-g="${g}">派 ${S.lanes} 隻羊佔領</button>` : ''}</div>`;
    const mine = q.n === st.me, safeFor = q.safe - now();
    return `<div class="ft-card${mine ? ' mine' : ''}"><div class="ft-who">${faceImg(q.n)}<div><b>${mine ? '你' : safe(q.n)}守著${S.groups > 1 ? `第 ${g + 1} 組` : ''}</b><small>再 ${hours(q.at + W.WAR.stay - now())}羊回家${safeFor > 0 ? `・保護中 ${hours(safeFor)}` : ''}</small></div></div>
      ${q.text ? `<p class="ft-say">${safe(q.text)}</p>` : ''}${q.rec ? `<p class="ft-say rec"><em>推薦</em>${safe(q.rec)}</p>` : ''}
      <div class="ft-row">${q.t.map(s => face(s[0])).join('')}</div>
      ${mine ? `<div class="ft-two"><button class="act" data-fort="write" data-g="${g}">寫給同事</button><button class="act ghost" data-fort="leave" data-g="${g}">撤回羊</button></div>`
        : st.online && here && !had && held < W.WAR.hold ? `<button class="act" data-fort="fight" data-g="${g}"${safeFor > 0 || !tries ? ' disabled' : ''}>${safeFor > 0 ? '保護中' : tries ? '挑戰' : '今天挑戰次數用完'}</button>` : ''}</div>`;
  }).join('');
  const why = !st.online ? '登入後才能佔點' : !here ? '走到旁邊才能佔領或挑戰' : held >= W.WAR.hold && !had ? `你已經守 ${W.WAR.hold} 處，撤回一處才能再佔` : '';
  return `${head(n, S.n)}${why ? `<p class="ft-why">${why}</p>` : ''}${cards}<p class="ft-foot">守到隔天，每天送${S.gift}。今天還能挑戰 ${tries} 次，你守著 ${held}/${W.WAR.hold} 處。</p>`;
}

function picking() {
  const S = size(), foe = mode === 'fight' ? groups(at)[group]?.t : null; if (mode === 'fight' && !foe) { mode = ''; return overview(); }
  const home = W.atHome(st.p), used = {}; for (const k of team) if (k) used[k] = (used[k] || 0) + 1;
  const d = foe?.[lane], score = k => (d?.[0] ? odds(k, d) : W.powerOf(k, st.p.sheep[k]));
  const list = Object.keys(home).filter(k => home[k] - (used[k] || 0) > 0).sort((a, b) => score(b) - score(a));
  const rows = Array.from({ length: S.lanes }, (_, i) => {
    const k = team[i], p = k && foe ? Math.round(odds(k, foe[i]) * 100) : 0;
    return `<button class="ft-lane${i === lane ? ' on' : ''}" data-fort="lane" data-i="${i}">${foe ? face(foe[i][0]) : `<span class="ft-no">${i + 1}</span>`}<em>${foe ? 'VS' : '→'}</em>${k ? face(k) : '<span class="ft-ewe hid"><b>＋</b></span>'}<s${p >= 50 ? ' class="good"' : ''}>${foe && k ? (foe[i][0] ? `${p}%` : '未知') : ''}</s></button>`;
  }).join('');
  const full = team.filter(Boolean).length === S.lanes, win = full && foe ? Math.round(W.chance(team.map((k, i) => odds(k, foe[i]))) * 100) : null;
  const grid = list.map(k => { const e = d?.[0] ? W.edgeOf(k, d[0]) : 1; return `<button class="ft-pick" data-fort="pick" data-k="${k}">${face(k)}<b>${R.BREEDS[k].n}</b><small class="${e > 1 ? 'up' : e < 1 ? 'down' : ''}">${e > 1 ? '剋制' : e < 1 ? '被剋' : `×${home[k] - (used[k] || 0)}`}</small></button>`; }).join('');
  return `${head(foe ? '挑羊挑戰' : '挑羊守點', foe ? '贏過半數的路就拿下' : `留下 ${S.lanes} 隻`)}<div class="ft-lanes">${rows}</div>
    <div class="ft-two"><button class="act ghost" data-fort="auto">幫我挑</button><button class="act" data-fort="go"${full && !busy ? '' : ' disabled'}>${foe ? (win === null ? '出戰' : `出戰・勝算 ${win}%`) : '留下守著'}</button></div>
    <p class="ft-foot">木剋土、土剋水、水剋火、火剋金、金剋木。先點上面哪一路，再點下面的羊。</p><div class="ft-grid">${grid || '<p class="ft-why">家裡沒有別的羊了</p>'}</div>
    <button class="act ghost" data-fort="back">先不要</button>`;
}

function writing() {
  const S = size(), q = groups(at)[group]; if (q?.n !== st.me) { mode = ''; return overview(); }
  return `${head('寫給同事', R.World.place(at, 0).n)}<label class="ft-in">一句話（${S.text} 字）<input id="ft-text" maxlength="${S.text}" value="${safe(q.text)}" placeholder="今天想說的話"></label>
    ${S.rec ? `<label class="ft-in">推薦一個好店好物（${S.rec} 字）<input id="ft-rec" maxlength="${S.rec}" value="${safe(q.rec)}" placeholder="例如：巷口那家豆花"></label>` : ''}
    <button class="act" data-fort="save"${busy ? ' disabled' : ''}>放上去</button><p class="ft-foot">同事都看得到。被搶走或羊回家，這段話就會清掉。</p><button class="act ghost" data-fort="back">先不要</button>`;
}

function outcome() {
  const r = result, n = r.lanes.length;
  return `${head(r.win ? '拿下了！' : '沒打贏', R.World.place(at, 0).n)}<div class="ft-lanes done">${r.lanes.map((ok, i) => `<div class="ft-lane ${ok ? 'won' : 'lost'}" style="animation-delay:${i * .35}s">${face(r.foe[i])}<em>VS</em>${face(r.mine[i])}<s>${ok ? '贏' : '輸'}</s></div>`).join('')}</div>
    <p class="ft-big" style="animation-delay:${n * .35}s">${r.lanes.filter(Boolean).length} 勝 ${r.lanes.filter(v => !v).length} 敗${r.win ? `，換你守了` : '，羊都平安回來'}</p><button class="act" data-fort="back">好</button>`;
}

export const html = () => (mode === 'write' ? writing() : mode === 'done' ? outcome() : mode ? picking() : overview());

async function send(a) {
  if (busy) return; busy = true; hooks.again();
  const j = await warAct({ i: at, g: group, ...a }); busy = false;
  if (!j.ok) { hooks.nay(j.error || '連不上雲端，等一下再試'); return hooks.again(); }
  if (j.result.done === 'fight') { result = j.result; mode = 'done'; play('tap'); }
  else { mode = ''; hooks.say({ hold: '羊留下來守著了', say: '寫好了', leave: '羊回來了' }[j.result.done]); }
  hooks.done();
}
export function click(b) {
  const v = b.dataset.fort, S = size(); play('tap');
  if (v === 'hold' || v === 'fight') { mode = v; group = Number(b.dataset.g); team = Array(S.lanes).fill(''); lane = 0; return hooks.again(true); }
  if (v === 'write') { mode = v; group = Number(b.dataset.g); return hooks.again(true); }
  if (v === 'back') { mode = ''; return hooks.again(true); }
  if (v === 'lane') { const i = Number(b.dataset.i); if (lane === i) team[i] = ''; lane = i; return hooks.again(); }
  if (v === 'pick') { team[lane] = b.dataset.k; const next = team.findIndex((k, i) => !k && i > lane); lane = next >= 0 ? next : team.findIndex(k => !k) >= 0 ? team.findIndex(k => !k) : lane; return hooks.again(); }
  if (v === 'auto') { const l = W.suggest(st.p, mode === 'fight' ? groups(at)[group]?.t : null, S.lanes); team = Array.from({ length: S.lanes }, (_, i) => l[i] || ''); return hooks.again(); }
  if (v === 'go') return send({ do: mode, t: team });
  if (v === 'leave') { group = Number(b.dataset.g); return send({ do: 'leave' }); }
  if (v === 'save') return send({ do: 'say', text: document.getElementById('ft-text')?.value || '', rec: document.getElementById('ft-rec')?.value || '' });
}
