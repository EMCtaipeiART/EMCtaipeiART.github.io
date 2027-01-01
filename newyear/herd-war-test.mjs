import assert from 'node:assert/strict';
const W = await import('./herd-war.js?v=68'), R = await import('./herd-rules.js?v=68');
const H = R.HOUR, t = (n, f) => { f(); console.log('✓', n); };
const now = Date.UTC(2027, 0, 5, 4);   // 台北中午
const at = i => R.World.place(i, 0);
const player = (sheep, i) => ({ ...R.newHerd(now), sheep, x: at(i).x, y: at(i).y });
const rnd = v => () => v;

t('據點清單：4 大 8 中 16 小，都是存在的景點', () => {
  const l = Object.entries(W.POINTS); assert.equal(l.length, 28);
  assert.deepEqual(['l', 'm', 's'].map(s => l.filter(q => q[1] === s).length), [4, 8, 16]);
  assert.ok(l.every(([i]) => at(Number(i))));
});
t('佔領：留下的羊不在身邊；要走到、要有羊、至少留一隻', () => {
  const s = {}, a = player({ white: 3, plum: 1 }, 139);
  assert.ok(W.warAct(a, s, '甲', { do: 'hold', i: 139, t: ['white', 'white'] }, now).error);
  assert.ok(W.warAct({ ...a, x: 0, y: 0 }, s, '甲', { do: 'hold', i: 139, t: ['white', 'white', 'plum'] }, now).error);
  assert.ok(W.warAct(player({ white: 3 }, 139), s, '甲', { do: 'hold', i: 139, t: ['white', 'white', 'white'] }, now).error);
  assert.equal(W.warAct(a, s, '甲', { do: 'hold', i: 139, t: ['white', 'white', 'plum'] }, now).done, 'hold');
  assert.deepEqual(a.guard, { white: 2, plum: 1 }); assert.deepEqual(W.atHome(a), { white: 1 }); assert.equal(R.flockOf(a).length, 1);
  assert.ok(W.warAct(a, s, '甲', { do: 'hold', i: 105, t: ['white', 'white', 'white'] }, now).error);
  assert.deepEqual(W.guardOf(s, '甲', now + W.WAR.stay), {}, '滿 3 天羊回家');
});
t('挑戰：保護時間、次數、冷卻；贏了換人，輸了羊都還在', () => {
  const s = {}, a = player({ white: 5 }, 139), b = player({ dragon: 4, plum: 4 }, 139);
  W.warAct(a, s, '甲', { do: 'hold', i: 139, t: ['white', 'white', 'white'] }, now);
  const team = ['dragon', 'dragon', 'dragon'];
  const lose = W.warAct(b, s, '乙', { do: 'fight', i: 139, t: team }, now, { rnd: rnd(.999) });
  assert.equal(lose.win, false); assert.equal(lose.lanes.length, 3); assert.equal(s[139].g[0].n, '甲'); assert.equal(W.triesLeft(b, now), 4); assert.equal(b.sheep.dragon, 4);
  assert.match(W.warAct(b, s, '乙', { do: 'fight', i: 139, t: team }, now + H).error, /2 小時/);
  const win = W.warAct(b, s, '乙', { do: 'fight', i: 139, t: team }, now + 2 * H, { rnd: rnd(0) });
  assert.equal(win.win, true); assert.equal(win.from, '甲'); assert.equal(s[139].g[0].n, '乙'); assert.deepEqual(W.guardOf(s, '甲', now + 2 * H), {});
  const c = player({ dragon: 4 }, 139); assert.match(W.warAct(c, s, '丙', { do: 'fight', i: 139, t: team }, now + 3 * H).error, /保護/);
});
t('最多守 3 處；大據點一人只能守一組', () => {
  const s = {}, a = player({ white: 30 }, 139), five = Array(5).fill('white');
  for (const i of [139, 105, 106]) { Object.assign(a, { x: at(i).x, y: at(i).y }); assert.equal(W.warAct(a, s, '甲', { do: 'hold', i, t: ['white', 'white', 'white'] }, now).done, 'hold'); }
  Object.assign(a, { x: at(103).x, y: at(103).y }); assert.match(W.warAct(a, s, '甲', { do: 'hold', i: 103, t: ['white', 'white', 'white'] }, now).error, /3 處/);
  const b = player({ white: 30 }, 235); assert.equal(W.warAct(b, s, '乙', { do: 'hold', i: 235, g: 0, t: five }, now).done, 'hold');
  assert.match(W.warAct(b, s, '乙', { do: 'hold', i: 235, g: 1, t: five }, now).error, /已經有一組/);
  const seen = W.view(s, '甲', now)[235][0].t; assert.deepEqual(seen.map(q => q[0]), ['white', 'white', 'white', '', ''], '別人只看得到 3 隻'); assert.equal(W.view(s, '乙', now)[235][0].t[4][0], 'white');
});
t('分享的話：只有守著的人能改、限字數、換人就清掉', () => {
  const s = {}, a = player({ white: 5 }, 139); W.warAct(a, s, '甲', { do: 'hold', i: 139, t: ['white', 'white', 'white'] }, now);
  W.warAct(a, s, '甲', { do: 'say', i: 139, text: '一二三四五六七八九十一二三四五六七<b>', rec: '不能寫' }, now);
  assert.equal([...s[139].g[0].text].length, 15); assert.equal(s[139].g[0].rec, '');
  assert.ok(W.warAct(a, s, '乙', { do: 'say', i: 139, text: 'x' }, now).error);
  assert.equal(W.warAct(a, s, '甲', { do: 'leave', i: 139 }, now).done, 'leave'); assert.deepEqual(a.guard, {});
});
t('守點獎勵：隔天才領，每處每天一次', () => {
  const s = {}, a = player({ white: 20 }, 139); W.warAct(a, s, '甲', { do: 'hold', i: 139, t: ['white', 'white', 'white'] }, now);
  assert.deepEqual(W.settle(a, s, '甲', now + H), []); const cake = a.cake || 0;
  assert.equal(W.settle(a, s, '甲', now + 24 * H).length, 1); assert.equal(a.cake, cake + 1); assert.deepEqual(W.settle(a, s, '甲', now + 25 * H), []);
});
t('平衡：屬性對了弱的打得贏強的；同一隻守方略佔便宜', () => {
  assert.ok(W.odds(['white', 1], ['white', 1]) < .5);
  const strong = R.KINDS.filter(k => R.BREEDS[k].type === 'water'), weak = R.KINDS.filter(k => R.BREEDS[k].type === 'earth' && R.BREEDS[k].tier === 0);
  assert.ok(W.odds([weak[0], 1], [strong[0], 10]) > .55, '土剋水');
  assert.ok(Math.abs(W.chance([1, 1, 0]) - 1) < 1e-9); assert.ok(Math.abs(W.chance([.5, .5, .5]) - .5) < 1e-9);
});
