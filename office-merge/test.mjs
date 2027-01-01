// 規則測試：node office-merge/test.mjs（改 logic.js 後必跑，約一分鐘）
// 檢查能量、關卡、舊存檔升級，再讓機器人玩家打通全部關卡，確認不會卡死。
import * as G from './logic.js';
import assert from 'node:assert';
import { createCloudSave } from './savesync.js';

const gen = s => s.cells.findIndex(c => c?.gen);
{
  const s = G.newGame(Math.random, 0), i = gen(s);
  assert.equal(s.energy, 100);
  G.spawn(s, i, Math.random, 1000); assert.equal(s.energy, 99);
  G.refill(s, 60999); assert.equal(s.energy, 99);
  G.refill(s, 61000); assert.equal(s.energy, 100);
  s.energy = 0; s.energyAt = 0;
  assert(G.spawn(s, i, Math.random, 59999).tired);
  G.refill(s, 150000); assert.equal(s.energy, 2); assert.equal(G.nextEnergyIn(s, 150000), 30000);
  G.refill(s, 1e9); assert.equal(s.energy, 100);
  s.energy = 130; G.refill(s, 2e9); assert.equal(s.energy, 130);   // 超量不回也不扣
  G.spawn(s, i, Math.random, 2e9); assert.equal(s.energy, 129); assert(G.isValidSave(s));
  s.energy = 5; s.energyAt = 5e9; G.refill(s, 1000); assert.equal(s.energy, 5); assert.equal(s.energyAt, 1000);   // 時鐘倒退
  s.cells = s.cells.map(c => c?.gen ? c : { line: 's', lv: 1 }); assert(G.spawn(s, i, Math.random, 1000).full); assert.equal(s.energy, 5);
  const old = JSON.parse(JSON.stringify(s)); delete old.energy; delete old.energyAt; delete old.xp; old.done = 10;
  assert(G.isValidSave(G.upgradeSave(old))); assert.equal(old.energy, 100); assert.equal(G.levelInfo(old.xp).level, 4);
}
{ // 雲端能量：同一個領取編號只加一次，沒有上限
  const s = G.newGame(Math.random, 0);
  assert.equal(G.addBonus(s, 'a', 100, 0), 100); assert.equal(s.energy, 200);
  assert.equal(G.addBonus(s, 'a', 100, 0), 0); assert.equal(s.energy, 200);
  for (let i = 0; i < 20; i++) G.addBonus(s, 'b' + i, 500, 0);
  assert.equal(s.energy, 10200); assert(G.isValidSave(s)); G.refill(s, 1e9); assert.equal(s.energy, 10200);
}
{ // 關卡＝章節
  assert.equal(G.CHAPTERS.length, 150);
  const goals = G.CHAPTERS.map((_, n) => G.levelGoal(n));
  assert.deepEqual([goals[0], goals[50], goals[149]], [8, 9, 10]);
  for (const line of Object.values(G.LINES)) assert.equal(line.items.length, G.MAX_LV);
  // 全部過完拿到的碎片，夠把每條線升滿
  const total = {};
  G.CHAPTERS.forEach((_, n) => { for (const [k, v] of Object.entries(G.chapterLoot(n).shards)) total[k] = (total[k] || 0) + v; });
  const need = G.SHARD_COST.reduce((a, b) => a + b, 0);
  for (const line of Object.keys(G.LINES)) assert(total[line] >= need, `${line} 碎片 ${total[line]} < ${need}`);
  const at = G.stageInfo({ chapter: 11, progress: 1 });
  assert.deepEqual([at.no, at.have, at.goal, at.ready], [12, 1, 8, false]);
  const over = G.stageInfo({ chapter: G.CHAPTERS.length, overtime: 23 });
  assert.deepEqual([over.no, over.have, over.extra], [G.CHAPTERS.length + 3, 3, true]);
}

{ // 雲端存檔：兩台裝置輪流玩
  const server = { rev: 0, state: null, down: false };
  const request = async (op, { baseRev, state, device: by } = {}) => {
    await null;
    if (server.down) throw new Error('network');
    if (op === 'load') return { rev: server.rev, state: structuredClone(server.state) };
    const own = by && by === server.by && state.savedAt >= server.state?.savedAt;
    if (baseRev !== server.rev && !own) return { conflict: true, rev: server.rev, by: server.by, state: structuredClone(server.state) };
    server.rev++; server.state = structuredClone(state); server.by = by;
    if (server.lose) throw new Error('reply lost');
    return { rev: server.rev };
  };
  const device = () => {
    const d = { state: { done: 0, xp: 0, savedAt: 0, mark: 'new' }, meta: null };
    d.sync = createCloudSave({ enabled: true, request, delay: 1e9, retry: 1e9, readMeta: () => d.meta, writeMeta: m => { d.meta = m; }, getState: () => d.state, adopt: s => { d.state = structuredClone(s); return true; } });
    d.play = (mark, at, done = d.state.done) => { d.state = { ...d.state, mark, done, savedAt: at }; d.sync.changed(); };
    return d;
  };
  const pc = device(); pc.state = { done: 5, xp: 50, savedAt: 1, mark: 'old-local' };
  await pc.sync.load(); assert.equal(server.state.mark, 'old-local');                 // 原本只在本機的進度傳上去
  const phone = device(); await phone.sync.load(); assert.equal(phone.state.mark, 'old-local');   // 新裝置接著玩
  phone.play('phone-1', 10); await phone.sync.flush(); assert.equal(server.state.mark, 'phone-1');
  await pc.sync.load(); assert.equal(pc.state.mark, 'phone-1');                       // 回到電腦接續手機
  phone.play('phone-2', 20); await phone.sync.flush();
  pc.play('pc-stale', 30); await pc.sync.flush();                                     // 舊畫面不能蓋掉手機剛玩的
  assert.equal(server.state.mark, 'phone-2'); assert.equal(pc.state.mark, 'phone-2');
  server.down = true; pc.play('pc-offline', 40); assert.equal(await pc.sync.flush(), false); assert.equal(pc.sync.status, 'offline');
  server.down = false; await pc.sync.flush(); assert.equal(server.state.mark, 'pc-offline');       // 斷線時玩的，連上後補傳
  server.down = true; phone.play('phone-old', 35); await phone.sync.flush(); server.down = false;
  await phone.sync.load(); assert.equal(phone.state.mark, 'pc-offline'); assert.equal(server.state.mark, 'pc-offline');   // 較早的離線進度讓位
  const slow = pc.sync.load(); pc.play('during-load', 99); await slow; await pc.sync.flush();
  assert.equal(server.state.mark, 'during-load');                                     // 版本沒變時，讀檔途中的操作照常上傳
  // 回應遺失（伺服器有存、這台沒收到）後繼續玩：不能退回自己的舊版
  await phone.sync.load(); server.lose = true; phone.play('lost-reply', 200); await phone.sync.flush(); server.lose = false;
  phone.play('after-lost', 210); await phone.sync.flush();
  assert.equal(server.state.mark, 'after-lost'); assert.equal(phone.state.mark, 'after-lost');
  console.log('通過：雲端存檔跨裝置情境');
}

{ // 元宇宙圖鑑對照：每個物件都有，編號在範圍內、不重複指到同一格
  const keys = Object.entries(G.LINES).flatMap(([k, l]) => l.items.map((_, i) => k + (i + 1)));
  const { DEX, dexIds } = await import('./dexmap.js');
  const extra = [...G.MACHINES.map(([l]) => 'M' + l), ...G.CRAFT.items.map((_, i) => 'x' + (i + 1))];   // 合成機與合成道具：地上第 51～75 款＋會議室第 51～55 款
  assert.deepEqual(Object.keys(DEX).sort(), [...keys, ...extra].sort());
  for (const area of ['d', 'n']) { const all = keys.flatMap(k => DEX[k][area] || []); assert(all.every(n => n >= 0 && n < 50)); assert.equal(new Set(all).size, all.length); }
  const at = area => extra.flatMap(k => DEX[k][area] || []).sort((a, b) => a - b);
  assert.deepEqual(at('d'), Array.from({ length: 25 }, (_, i) => 50 + i)); assert.deepEqual(at('n'), [50, 51, 52, 53, 54]);
  assert.deepEqual(dexIds(['s5', 'w3', 'zz']), { d: [10, 0], n: [8] });
}
{ // 加送產生器：每條線湊滿 4 台；過關時發、舊存檔補發、不重複發
  for (const k of Object.keys(G.LINES)) {
    const base = G.START_LINES.includes(k) ? 2 : 1;
    assert.equal(base + G.BONUS_GENS.filter(g => g[1] === k).length, 4, k);
    assert(G.BONUS_GENS.every(([no]) => no <= G.CHAPTERS.length));
  }
  for (let lv = 2; lv <= G.GEN_MAX; lv++) assert(G.GEN_CAP[lv - 1] >= 2 * G.GEN_CAP[lv - 2]);
  const s = G.newGame(Math.random, 0); s.chapter = 21; delete s.spare;
  const u = G.upgradeSave(s);
  assert.deepEqual(u.gifts.map(g => g.machine ? 'machine-' + g.line : g.line), ['i', 'm', 'd', 'w', 'machine-t', 'machine-s', 'machine-i', 'machine-m']); assert(G.isValidSave(u));
  assert.equal(G.upgradeSave(u).gifts.length, 8);
  const at = G.claimGift(u).at; assert.deepEqual(u.cells[at], { gen: true, line: 'i', lv: 1 });
  assert.equal(G.chapterLoot(7).gen, 'i'); assert.equal(G.chapterLoot(0).gen, '');
}
{ // 解除冷卻
  const s = G.newGame(Math.random, 0), i = s.cells.findIndex(c => c?.gen), at = { a: 'cell', i };
  s.coins = 600;
  assert.equal(G.buyCooldown(s, at, 0), false); assert.equal(s.coins, 600);   // 沒在冷卻不收錢
  s.cells[i].used = G.GEN_CAP[0]; s.cells[i].readyAt = 60000;
  assert(G.buyCooldown(s, at, 0)); assert.equal(s.coins, 600 - G.COOL_PRICE); assert.equal(G.genStatus(s.cells[i], 0).left, G.GEN_CAP[0]);
  s.cells[i].readyAt = 60000; assert.equal(G.buyCooldown(s, at, 0), false); assert.equal(s.coins, 100);   // 金幣不夠
  s.coins = 99999;
  for (let n = 1; n < G.COOL_DAILY; n++) { s.cells[i].readyAt = 60000; assert(G.buyCooldown(s, at, 0)); }
  s.cells[i].readyAt = 60000; assert.equal(G.buyCooldown(s, at, 0), false); assert.equal(G.coolLeft(s, 0), 0);   // 每天 10 次
  s.cells[i].readyAt = 86400000 + 60000; assert(G.buyCooldown(s, at, 86400000));
}
{ // 冷卻券：縮短 30 分鐘，不到 30 分鐘就解除；沒在冷卻不作用
  const s = G.newGame(Math.random, 0), i = s.cells.findIndex(c => c?.gen), at = { a: 'cell', i };
  assert.equal(G.useTicket(s, at, 0), false);
  s.cells[i].used = G.GEN_CAP[0]; s.cells[i].readyAt = 10 * 60000;
  assert.equal(G.useTicket(s, at, 0), 'cleared'); assert.equal(s.cells[i].readyAt, undefined); assert.equal(G.genStatus(s.cells[i], 0).left, G.GEN_CAP[0]);
  s.cells[i].used = G.GEN_CAP[0]; s.cells[i].readyAt = G.GEN_COOL_MS[0];   // 剛好 30 分鐘
  assert.equal(G.useTicket(s, at, 0), 'cleared');
}
{ assert.deepEqual(G.multsFor(24), [1]); assert.deepEqual(G.multsFor(25), [1, 2]); assert.deepEqual(G.multsFor(50), [1, 2, 4]); }
{ // 倍數點擊：×2 花 2 能量、算 2 次、高一階；剩餘次數或能量不夠就不動
  const s = G.newGame(Math.random, 0), i = s.cells.findIndex(c => c?.gen);
  s.energy = 10; s.cells = s.cells.map(c => c && !c.gen && !c.box ? null : c);
  const r = G.spawn(s, i, () => .99, 0, 2); assert.equal(s.energy, 8); assert.equal(s.cells[i].used, 2); assert.equal(r.item.lv, 2);
  assert.equal(G.spawn(s, i, () => .99, 0, 4).item.lv, 3); assert.equal(s.energy, 4);
  s.energy = 3; assert.equal(G.spawn(s, i, Math.random, 0, 4).tired, true); assert.equal(s.energy, 3);
  s.energy = 50; s.cells[i].used = G.GEN_CAP[0] - 3; { const r = G.spawn(s, i, Math.random, 0, 4); assert.equal(r.mult, 2); assert.equal(s.energy, 48); }   // 剩 3 次 ×4 → 降成 ×2
  s.cells[i].used = G.GEN_CAP[0] - 1; { const r = G.spawn(s, i, Math.random, 0, 4); assert.equal(r.mult, 1); assert.equal(s.energy, 47); }   // 剩 1 次 → ×1
}
{ // 產生器冷卻
  const s = G.newGame(Math.random, 0), i = s.cells.findIndex(c => c?.gen);
  s.energy = 100;
  const clear = () => { s.cells = s.cells.map(c => c && !c.gen && !c.box ? null : c); };
  for (let n = 0; n < G.GEN_CAP[0]; n++) { clear(); assert(G.spawn(s, i, Math.random, 0).item); }
  clear(); const hit = G.spawn(s, i, Math.random, 1000); assert.equal(hit.cooling, G.GEN_COOL_MS[0] - 1000); assert.equal(s.energy, 100 - G.GEN_CAP[0]);
  assert.equal(G.spawn(s, i, Math.random, -9e9).cooling, G.GEN_COOL_MS[0]);   // 時鐘倒退
  s.cells[i].readyAt = G.GEN_COOL_MS[0];
  assert(G.spawn(s, i, Math.random, G.GEN_COOL_MS[0]).item); assert.equal(G.genStatus(s.cells[i], G.GEN_COOL_MS[0]).left, G.GEN_CAP[0] - 1);
  s.cells[20] = { gen: true, line: 's', lv: 1, used: 20, readyAt: 9e12 }; s.cells[21] = { gen: true, line: 's', lv: 1, used: 5 };
  G.move(s, { a: 'cell', i: 20 }, { a: 'cell', i: 21 }); assert.deepEqual(s.cells[21], { gen: true, line: 's', lv: 2 });
  assert(G.isValidSave(s));
}
{ // 金幣換能量
  const s = G.newGame(Math.random, 0);
  s.coins = 999; assert.equal(G.buyEnergy(s, 0), false); assert.equal(s.energy, 100);
  s.coins = 5500; for (let n = 0; n < G.COIN_DAILY; n++) assert(G.buyEnergy(s, 0));
  assert.equal(G.buyEnergy(s, 0), false); assert.deepEqual([s.coins, s.energy, G.shopLeft(s, 0)], [2500, 400, 0]);
  assert.equal(G.shopLeft(s, 86400000), G.COIN_DAILY); assert(G.buyEnergy(s, 86400000));
}
{ // 劇情：解鎖物品線、提升圖鑑等級
  for (const c of G.CHAPTERS) { for (const code of c.need) assert(G.LINES[code[0]].items[Number(code.slice(1)) - 1], code); for (const [who] of [...c.say, c.end]) assert(G.PEOPLE.includes(who), who); }
  // 要交的物品一定來自當時已解鎖的線，升級的線也要已解鎖
  const open = [...G.START_LINES];
  for (const c of G.CHAPTERS) { for (const code of c.need) assert(open.includes(code[0]), c.title); if (c.rank) assert(open.includes(c.rank)); if (c.unlock) open.push(c.unlock); }
  assert.equal(open.length, Object.keys(G.LINES).length);
  const s = G.newGame(Math.random, 0);
  const story = () => s.orders[0], empty = () => s.cells.findIndex(o => !o);
  const give = () => { for (const r of story().need) s.cells[empty()] = { ...r }; };
  assert.equal(story().story, 0); assert.equal(s.orders.filter(o => o.story !== undefined).length, 1);
  assert.equal(G.deliver(s, story().id, Math.random, 0), null);
  give();
  assert.deepEqual(G.deliver(s, story().id, Math.random, 0), { blocked: 'locked', left: 8 });
  s.progress = 8;
  const r = G.deliver(s, story().id, Math.random, 0);
  assert(r.cleared.no === 1 && r.cleared.next.no === 2 && s.lines.includes('i') && s.chapter === 1 && s.progress === 0 && s.done === 1 && s.cells[r.cleared.placed].line === 'i' && s.energy >= 120);
  assert.equal(story().story, 1);
  // 棋盤滿、物品都在暫存格：放不下新產生器就不能交
  const full = JSON.parse(JSON.stringify(s)); full.progress = 99;
  full.cells = full.cells.map(c => c && !c.box ? c : { line: 's', lv: 7 }); full.slots = full.orders[0].need.map(n => ({ ...n }));
  assert.equal(G.deliver(full, full.orders[0].id, Math.random, 0).blocked, 'space'); assert.equal(full.chapter, 1);
  s.chapter = 4; G.upgradeSave(s); assert.equal(story().story, 4);
  const normal = () => G.makeOrder({ ...s, orders: [], lines: ['s'], made: 0 }, () => 0).reward, base = G.makeOrder({ ...s, orders: [], lines: ['s'], rank: {}, made: 0 }, () => 0).reward;
  s.progress = 99; give();
  const had = s.shards.s || 0, won = G.deliver(s, story().id, Math.random, 0).cleared;
  assert(won.shards.s >= G.SHARDS_BONUS && s.shards.s === had + won.shards.s && won.materials.length === 2 && G.rankOf(s, 's') === 1);
  assert.equal(G.upgradeRank({ ...s, shards: { s: 19 } }, 's'), false);
  s.shards = { s: 25 }; assert(G.upgradeRank(s, 's')); assert.equal(G.rankOf(s, 's'), 2); assert.equal(s.shards.s, 5); assert(normal() > base);
  // 棋盤滿時材料寄放，有空格才領得到
  s.gifts = [{ line: 's', lv: 3 }]; const spot = s.cells.findIndex(c => !c), keep = s.cells.slice();
  s.cells = s.cells.map(c => c || { line: 't', lv: 1 }); assert.equal(G.claimGift(s), null); assert.equal(s.gifts.length, 1);
  s.cells = keep; assert.equal(G.claimGift(s).at, spot); assert.equal(s.gifts.length, 0);
  s.chapter = G.CHAPTERS.length - 1; s.progress = 99; G.upgradeSave(s); give(); assert(G.deliver(s, story().id, Math.random, 0));
  assert(!G.chapter(s) && s.orders.length === 3 && s.orders.every(o => o.story === undefined));
  assert(G.isValidSave(s));
  // 舊版存檔（兩條線、沒有劇情欄位）照樣能讀
  const old = JSON.parse(JSON.stringify(G.newGame(Math.random, 0))); delete old.lines; delete old.rank; delete old.chapter; delete old.ver;
  delete old.progress; delete old.overtime; delete old.shards; delete old.gifts;
  assert(G.isValidSave(G.upgradeSave(old))); assert.deepEqual([old.lines, old.chapter, old.progress, old.ver], [['s', 't'], 0, 0, G.SAVE_VERSION]);
}
{ // 舊版頁面讀不懂新版雲端存檔時，不能把它蓋掉
  let pushed = 0;
  const sync = createCloudSave({ enabled: true, delay: 1e9, retry: 1e9, request: async op => { if (op === 'save') pushed++; return { rev: 3, state: { ver: 9, done: 1, xp: 1, savedAt: 9 } }; }, readMeta: () => null, writeMeta: () => {}, getState: () => ({ ver: 2, done: 0, xp: 0, savedAt: 0 }), adopt: () => false });
  await sync.load(); assert.equal(pushed, 0); assert.equal(sync.status, 'old');
}

{ // 合成機：每條線一台，過關陸續送；放同線材料、製作時間、取出道具；過關任務會要道具
  const s = G.newGame(Math.random, 0); s.chapter = G.MACHINE_AT - 1; G.upgradeSave(s);
  assert(!s.gifts.some(g => g.machine)); s.chapter = 12; G.upgradeSave(s);
  assert.deepEqual(s.gifts.filter(g => g.machine).map(g => g.line), ['t', 's']); G.upgradeSave(s); assert.equal(s.gifts.filter(g => g.machine).length, 2);
  // 第一版沒有分線的合成機（存檔版本 7）變成茶水合成機，做到一半的照樣能取
  const v7 = G.newGame(Math.random, 0); v7.chapter = 6; v7.mach = 1; v7.cells[30] = { machine: true, job: { lv: 2, readyAt: 5 } }; G.upgradeSave(v7);
  assert.equal(v7.cells[30].line, 't'); assert.equal(v7.mach, 1); assert(G.isValidSave(v7));
  s.cells = s.cells.map(c => c?.gen ? c : null); s.gifts = [];
  const mi = 30; s.cells[mi] = { machine: true, line: 't' };
  assert.deepEqual(G.machineStatus(s.cells[mi], 0), { state: 'idle' });
  assert.deepEqual(G.startCraft(s, mi, 1, 0), { missing: true });
  assert.equal(G.startCraft(s, mi, 5, 0), null);   // 茶水機不能做文具的道具
  s.cells[0] = { line: 't', lv: 3 }; s.slots[0] = { line: 't', lv: 4 };
  assert.equal(G.startCraft(s, mi, 1, 0).lv, 1); assert.equal(s.cells[0], null); assert.equal(s.slots[0], null);
  assert.equal(G.startCraft(s, mi, 1, 0), null);   // 一次做一樣
  assert(G.isValidSave(JSON.parse(JSON.stringify(s))));
  const full = G.RECIPES[0].min * 60000;
  assert.equal(G.machineStatus(s.cells[mi], 1000).state, 'busy'); assert.equal(G.collectCraft(s, mi, 1000), null);
  assert.equal(G.machineStatus(s.cells[mi], -9e9).wait, full);   // 時鐘倒退最多等一輪
  const got = G.collectCraft(s, mi, full); assert.deepEqual(got.item, { line: 'x', lv: 1 }); assert(s.seen.x1); assert.equal(s.cells[mi].job, undefined);
  assert.equal(G.nameOf(got.item), G.CRAFT.items[0]); assert.equal(G.nameOf(s.cells[mi]), '茶水合成機');
  // 把材料拖進合成機：另一樣在就開始做（優先做任務要的），不在就回報還差什麼
  s.cells[got.at ?? 99] = null; s.cells.forEach((c, j) => { if (c?.line === 'x') s.cells[j] = null; });
  s.cells[0] = { line: 't', lv: 4 };
  assert.deepEqual(G.loadCraft(s, { a: 'cell', i: 0 }, mi, [], 0), { missing: { line: 't', lv: 3, for: 1 } });
  assert.equal(G.loadCraft(s, { a: 'cell', i: 0 }, 0, [], 0), null);   // 不是合成機
  assert(!G.canLoad({ line: 's', lv: 4 }, s.cells[mi]) && G.canLoad(s.cells[0], s.cells[mi]));
  s.cells[1] = { line: 't', lv: 3 }; s.slots[1] = { line: 't', lv: 5 };
  assert.equal(G.loadCraft(s, { a: 'cell', i: 0 }, mi, [10], 0).lv, 10);   // 任務要的先做
  assert.equal(s.cells[0], null); assert.equal(s.slots[1], null); assert.deepEqual(s.cells[1], { line: 't', lv: 3 });
  s.cells[0] = { line: 't', lv: 4 }; assert.equal(G.loadCraft(s, { a: 'cell', i: 0 }, mi, [], 0), null);   // 忙碌中
  s.cells[mi].job = undefined; assert.equal(G.loadCraft(s, { a: 'cell', i: 0 }, mi, [], 0).lv, 1);
  s.cells[mi].job = undefined; s.cells[0] = s.cells[1] = null;
  s.cells[2] = { line: 'x', lv: 24 }; assert(G.isValidSave(JSON.parse(JSON.stringify(s))));
  s.cells[2] = { line: 'x', lv: 25 }; assert(!G.isValidSave(JSON.parse(JSON.stringify(s)))); s.cells[2] = null;
  // 道具不能合成、不能賣；機器不能合成、不能賣、不能放暫存格
  s.cells[1] = { line: 'x', lv: 1 };
  assert.equal(G.canMerge(s.cells[1], s.cells[got.at]), false); assert.equal(G.sell(s, { a: 'cell', i: 1 }), 0);
  assert.equal(G.canMerge({ machine: true, line: 't' }, { machine: true, line: 't' }), false);
  assert.equal(G.sell(s, { a: 'cell', i: mi }), 0); assert.equal(G.move(s, { a: 'cell', i: mi }, { a: 'slot', i: 1 }), null);
  assert.equal(G.move(s, { a: 'cell', i: 1 }, { a: 'slot', i: 1 }).type, 'move');
  // 配方：每台 4 種、只用自己那條線；24 種都有
  assert.equal(G.RECIPES.length, G.CRAFT.items.length); assert.equal(G.MACHINES.length, Object.keys(G.LINES).length);
  for (const [k] of G.MACHINES) { const list = G.recipesOf(k); assert.equal(list.length, 4); for (const r of list) { assert.equal(r.line, k); for (const n of r.need) { assert.equal(n.line, k); assert(G.LINES[k].items[n.lv - 1]); } } }
  // 過關任務：第 7 關起每 3 關要一個，要的一定是已經拿到合成機的線；150 關內 24 種都會用到
  assert.deepEqual(G.craftNeed(5), []); assert.deepEqual(G.craftNeed(6), [1]); assert.deepEqual(G.craftNeed(7), []);
  const used = new Set(); let total = 0;
  G.CHAPTERS.forEach((_, n) => {
    const list = G.craftNeed(n); total += list.length;
    assert.equal(list.length, G.craftCount(n + 1), `第 ${n + 1} 關道具數`);
    assert.equal(new Set(list.map(k => G.RECIPES[k - 1].line)).size, list.length, `第 ${n + 1} 關要不同合成機`);
    for (const k of list) { used.add(k); const at = G.MACHINES.find(([l]) => l === G.RECIPES[k - 1].line)[1]; assert(at <= n, `第 ${n + 1} 關要的道具還沒有機器`); }
  });
  assert.equal(used.size, G.CRAFT.items.length); assert(total > 200, `合成道具需求 ${total}`);
  assert.equal(G.craftNeed(59).length, 2); assert.equal(G.craftNeed(100).length, 2);
  const c = G.chapter({ chapter: 6 }); assert.deepEqual(c.need.at(-1), { line: 'x', lv: 1 }); assert.deepEqual(c.craft, [1]);
  // 過第 MACHINE_AT 關時跟著過關禮發
  const t = G.newGame(Math.random, 0); t.chapter = G.MACHINE_AT - 1; G.upgradeSave(t); t.progress = 99;
  for (const r of t.orders[0].need) t.cells[t.cells.findIndex(o => !o)] = { ...r };
  const won = G.deliver(t, t.orders[0].id, Math.random, 0).cleared; assert.deepEqual(won.machine, ['t']);
  assert([...t.cells, ...t.gifts].some(o => o?.machine && o.line === 't'));
  console.log('通過：六台合成機與合成道具');
}

for (const r of G.RECIPES) {
  const s = G.newGame();
  s.cells.fill(null);
  s.cells[0] = { machine: true, line: r.line };
  const item = lv => ({ line: r.line, lv });
  s.cells[1] = item(r.need[0].lv);
  s.cells[2] = item(r.need[0].lv);
  s.cells[3] = item(r.need[1].lv + 1);
  const before = JSON.stringify(s);
  assert.equal(G.assemble(s, 0, r.lv), null);
  assert.equal(JSON.stringify(s), before);
  s.slots[0] = item(r.need[0].lv);
  assert.equal(G.assemble(s, 0, r.lv, 0).used.length, 3);
  assert(s.cells[3] && !s.slots[0]);
  assert.equal(G.collectCraft(s, 0, r.min * 60000).item.lv, r.lv);
}
{
  const s = G.newGame();
  s.chapter = 59;
  s.cells.fill(null);
  const targets = G.chapter(s).craft;
  targets.forEach((lv, i) => {
    s.cells[i] = { machine: true, line: G.RECIPES[lv - 1].line, job: { lv, readyAt: G.RECIPES[lv - 1].min * 60000 } };
  });
  const order = s.orders[1];
  assert.equal(G.deliver(s, order.id, Math.random, 0), null);
  order.need.forEach((o, i) => { s.cells[10 + i] = o; });
  assert.equal(G.deliver(s, order.id, Math.random, 0).boosted, 2);
  targets.forEach((lv, i) => assert.equal(s.cells[i].job.readyAt, G.RECIPES[lv - 1].min * 54000));
}
const RUNS = 2;
let now = 0, taps = 0, top = 0;
for (let run = 0; run < RUNS; run++) {
  const s = G.newGame(Math.random, now);
  let steps = 0, cleared = 0, ups = 0;
  while ((G.chapter(s) || s.overtime < G.EXTRA_GOAL + 2) && steps++ < 3000000) {
    for (const line of s.lines) G.upgradeRank(s, line);
    if (s.cells.filter(c => !c).length > 6 || s.gifts[0]?.machine) G.claimGift(s);
    // 合成機：做好了就取出；任務要元件、材料湊齊就開始做；材料也算進要準備的東西
    const doneAt = s.cells.findIndex(c => c?.machine && G.machineStatus(c, now).state === 'done');
    if (doneAt >= 0 && G.collectCraft(s, doneAt, now)?.item) continue;
    const crafts = s.orders.flatMap(o => o.need).filter(r => r.line === 'x' && ![...s.cells, ...s.slots].some(c => c && c.line === 'x' && c.lv === r.lv));
    const machineOf = r => s.cells.findIndex(c => c?.machine && c.line === G.RECIPES[r.lv - 1].line);
    // 先挑機器空著、材料湊齊的；沒有就挑機器空著的；都沒有就第一個
    const craft = crafts.find(r => machineOf(r) >= 0 && G.machineStatus(s.cells[machineOf(r)], now).state === 'idle' && G.findNeed(s, G.RECIPES[r.lv - 1]))
      || crafts.find(r => machineOf(r) >= 0 && G.machineStatus(s.cells[machineOf(r)], now).state === 'idle') || crafts[0];
    const mi = craft ? machineOf(craft) : -1, m = mi >= 0 ? G.machineStatus(s.cells[mi], now) : null;
    if (craft && mi < 0 && s.gifts.some(g => g.machine)) { if (G.claimGift(s)) continue; }
    if (craft && m?.state === 'idle' && G.startCraft(s, mi, craft.lv, now)?.lv) continue;
    if (craft && m?.state === 'busy' && m.lv === craft.lv && !s.orders.some(o => G.findNeed(s, o) && !G.needsSpace(s, o) && (o.story === undefined || G.stageInfo(s).ready))) {
      const ord = s.orders.filter(o => o.story === undefined);
      if (ord.every(o => G.findNeed(s, o)) || G.stageInfo(s).ready) { now += m.wait; continue; }
    }
    const wanted = s.orders.flatMap(o => o.need).flatMap(r => r.line === 'x' ? (crafts.includes(r) && machineOf(r) >= 0 && G.machineStatus(s.cells[machineOf(r)], now).state === 'idle' ? G.RECIPES[r.lv - 1].need : []) : [r]);
    if (!wanted.length) { now += 60000; continue; }
    const o = s.orders.find(o => G.findNeed(s, o) && !G.needsSpace(s, o) && (o.story === undefined || G.stageInfo(s).ready));
    if (o) {
      const r = G.deliver(s, o.id, Math.random, now); assert(r.order && r.xp > 0);
      if (r.cleared) cleared++;
      assert(!r.blocked);
      ups += r.levelUps.length; continue;
    }
    let merged = false;
    for (let i = 0; i < G.SIZE && !merged; i++) for (let j = 0; j < G.SIZE; j++) {
      const a = s.cells[i], b = s.cells[j];
      if (i !== j && G.canMerge(a, b) && (a.gen || s.cells.filter(c => c && !c.box && !c.gen && c.line === a.line && c.lv === a.lv).length - 2 >= wanted.filter(r => r.line === a.line && r.lv === a.lv).length || (steps % 7 === 0 && Math.random() < .3))) {
        assert.equal(G.move(s, { a: 'cell', i }, { a: 'cell', i: j }).type, 'merge'); merged = true; break;
      }
    }
    if (merged) continue;
    const gens = s.cells.map((c, i) => c?.gen ? i : -1).filter(i => i >= 0);
    const need = wanted[Math.floor(Math.random() * wanted.length)].line;
    const g = gens.find(i => s.cells[i].line === need && !G.genStatus(s.cells[i], now + 60000).wait) ?? gens.find(i => s.cells[i].line === need);
    const res = G.spawn(s, g, Math.random, now += 60000);
    assert(!res.tired);
    if (res.cooling) { now += res.cooling; continue; }
    if (res.full) {
      const loose = s.cells.map((c, i) => c && !c.box && !c.gen && !c.machine && c.line !== 'x' ? i : -1).filter(i => i >= 0);
      const spare = loose.filter(i => !wanted.some(r => r.line === s.cells[i].line && r.lv === s.cells[i].lv));
      const pool = spare.length ? spare : loose;
      const junk = pool.sort((a, b) => s.cells[a].lv - s.cells[b].lv)[Math.floor(Math.random() * Math.ceil(pool.length / 2))];
      assert(junk !== undefined, '棋盤上沒有東西可以清');
      G.sell(s, { a: 'cell', i: junk });
    } else taps++;
    assert(G.isValidSave(JSON.parse(JSON.stringify(s))));
  }
  assert(!G.chapter(s) && s.overtime >= G.EXTRA_GOAL, `run ${run} stalled：第 ${s.chapter + 1} 關`);
  assert.equal(cleared, G.CHAPTERS.length + Math.floor(s.overtime / G.EXTRA_GOAL)); assert.equal(ups, G.levelInfo(s.xp).level - 1);
  top += G.levelInfo(s.xp).level;
}
console.log(`通過：${RUNS} 場打完全部 ${G.CHAPTERS.length} 關，平均點 ${Math.round(taps / RUNS)} 次產生器、結束 Lv.${(top / RUNS).toFixed(1)}`);

import {projects, submitProject, decorate, badges} from './office.js';
{
  const s = G.newGame();
  s.ver = 8;
  s.chapter = 150;
  s.coins = 1000;
  G.upgradeSave(s);
  assert.equal(s.ver,G.SAVE_VERSION);
  assert(!decorate(s,4));
  assert(decorate(s,1) && decorate(s,0) && decorate(s,1));
  assert.equal(s.coins,400);
  const monday = Date.parse('2026-12-14T00:00:00+08:00');
  const old = projects(s,monday-1)[0];
  s.cells.fill(null);
  s.cells[0] = old.need[0];
  s.slots[0] = old.need[1];
  assert(!submitProject(s,old.id,monday));
  assert(submitProject(s,old.id,monday-1));
  s.cells[0] = old.need[0]; s.slots[0] = old.need[1];
  assert(!submitProject(s,old.id,monday-1));
  assert(!projects(s,monday)[0].done);
  for(let i=0;i<15;i++){
    const p = projects(s,monday)[1];
    s.cells[0] = p.need[0]; s.slots[0] = p.need[1];
    assert(submitProject(s,p.id,monday));
    assert(!submitProject(s,p.id,monday));
  }
  assert.equal(projects(s,monday).length,1);
  assert(badges(s)[3][2]);
  assert(G.isValidSave(G.upgradeSave(JSON.parse(JSON.stringify(s)))));
  console.log('通過：裝潢、15 個跨線考驗、換週及防重領');
}

import {annual, finishStage} from './year.js';
import {safeLayout, furniture, unlocked} from './gallery.js';
{
  const start=Date.parse('2026-12-14T00:00:00+08:00'), week=604800000;
  const s=G.newGame(Math.random,start);
  s.lines=Object.keys(G.LINES);s.cells.fill(null);
  const names=new Set();
  for(let i=0;i<156;i++){
    const now=start+Math.floor(i/3)*week;
    const p=annual(s,now);
    names.add(p.name);
    assert.equal(p.step,i);
    assert.notEqual(p.need[0].line,p.need[1].line);
    assert(!finishStage(s,i,now));
    s.cells[0]=p.need[0];s.slots[0]=p.need[1];
    if(i && i%3===0)assert(!finishStage(s,i,now-1));
    assert(finishStage(s,i,now));
    assert(!finishStage(s,i,now));
  }
  assert.equal(names.size,52);assert.equal(s.desk.display.length,52);
  assert(annual(s,start+52*week).complete);
  assert.equal(badges(s).length,64);
  assert(unlocked(s,furniture.at(-1)));
  assert.deepEqual(safeLayout([[0,-1,9999,100,0],['s9',10,20,90,1],['bad',1,2,3,4]],[]),[[0,0,1000,100,0]]);
  assert(G.isValidSave(G.upgradeSave(JSON.parse(JSON.stringify(s)))));
  console.log('通過：年度 52 案 156 階段、64 成就、房間配置');
}

import {desktopOf,safeDesk,seatOf,padOf,extras,accents} from './desk-items.js';
{
  const d={layout:[[0,500,800,100,0],[2,70,770,105,0],['t3',700,850,100,1]]};
  const old=structuredClone(d.layout);
  assert.deepEqual(desktopOf(d),old.slice(1));
  d.desktop=[['m50',520,1100,200,1],['x24',400,500,95,0],['x25',1,2,100,0]];
  assert.deepEqual(desktopOf(d),[['m50',520,1000,150,1],['x24',400,500,95,0]]);
  assert.deepEqual(d.layout,old);
  assert.deepEqual(desktopOf({desktop:[]}),[]);
  assert.deepEqual([seatOf({seat:0}),padOf({pad:4}),seatOf({seat:99})],[0,4,1]);
  assert.equal(safeDesk(Array(40).fill(['f02',25,50,80,0])).length,32);
  assert.equal(Object.keys(extras).length+accents.length+54+24,107);
  console.log('通過：桌面轉換、角色座位、桌墊、擺設上限');
}

import {dailyTasks, countDaily, atLeastDaily, claimDaily, nextDayIn} from './daily.js';
{
  const now = Date.parse('2026-12-29T23:59:00+08:00'), s = G.newGame(Math.random, now);
  assert.equal(nextDayIn(now), 60000);
  assert.equal(dailyTasks(s, now).list.length, 5);
  countDaily(s, 'spend', 99, now); countDaily(s, 'order', 3, now);
  assert.equal(dailyTasks(s, now).count, 1);
  countDaily(s, 'spend', 4, now); assert.equal(dailyTasks(s, now).count, 2); assert.equal(claimDaily(s, now), 0);
  assert(atLeastDaily(s, 'like', 3, now)); assert(!atLeastDaily(s, 'like', 2, now));
  const kept = G.upgradeSave(JSON.parse(JSON.stringify(s)), Math.random, now);
  assert(G.isValidSave(kept)); assert(dailyTasks(kept, now).ready);
  s.energy = 90; s.energyAt = now;
  assert.equal(claimDaily(s, now), 100); assert.equal(s.energy, 190); assert.equal(claimDaily(s, now), 0);
  assert.equal(dailyTasks(s, now + 60000).count, 0); assert(!s.daily.got);   // 台北 0:00 換新
  const fifth = [0, 1, 2].map(d => dailyTasks(s, now + d * 86400000).list[4].id);
  assert.equal(new Set(fifth).size, 3);
  console.log('通過：每日任務計數、任三個領獎、防重領與跨日');
}

{ // 離職同仁不再當客人：新訂單不出現；舊存檔沒交的訂單換人接手、需求與獎勵不變
  const s = G.newGame ? G.newGame() : null; assert(s);
  for (let i = 0; i < 400; i++) assert(!G.leftPeople().includes(G.makeOrder(s).who));
  const old = JSON.parse(JSON.stringify(s)), o = old.orders.find(x => x.story === undefined), was = JSON.stringify([o.need, o.reward]);
  o.who = '邱品豪'; assert(G.isValidSave(old));
  const now = G.upgradeSave(old), same = now.orders.find(x => x.id === o.id);
  assert(!now.orders.some(x => x.who === '邱品豪')); assert.equal(JSON.stringify([same.need, same.reward]), was);
  assert.equal(new Set(now.orders.map(x => x.who)).size, now.orders.length);
  console.log('通過：離職同仁下架、舊訂單換人接手');
}

{ // 做好人物的新同事自動當客人；清單上沒有的人不會出現、不認得的客人換人接手而不是整批重抽
  const keep = globalThis.localStorage, mem = { plazaCloudChars: JSON.stringify({ characters: { 新人甲: 1, 設計測試組: 1, Anna: 2 } }) };
  Object.defineProperty(globalThis, 'localStorage', { value: { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } }, configurable: true, writable: true });
  assert.deepEqual(G.newPeople(), ['新人甲']); assert(G.customers().includes('新人甲')); assert(!G.customers().includes('設計測試組'));
  const s = G.newGame(), o = s.orders.find(x => x.story === undefined); o.who = '新人甲';
  const same = G.upgradeSave(JSON.parse(JSON.stringify(s))); assert(G.isValidSave(same)); assert(same.orders.some(x => x.who === '新人甲'));
  delete mem.plazaCloudChars;   // 換到還不認得他的裝置
  const other = G.upgradeSave(JSON.parse(JSON.stringify(s))), n = other.orders.find(x => x.id === o.id);
  assert(G.isValidSave(other)); assert.notEqual(n.who, '新人甲'); assert.deepEqual(n.need, o.need);
  mem.plazaCloudChars = JSON.stringify({ characters: { 新人甲: 1 } }); mem.headsLeft = JSON.stringify(['新人甲']); assert(!G.customers().includes('新人甲'));
  Object.defineProperty(globalThis, 'localStorage', { value: keep, configurable: true, writable: true });
  console.log('通過：新同事自動當客人');
}
