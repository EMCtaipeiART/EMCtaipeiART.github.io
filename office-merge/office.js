// 選配專案與辦公室收藏。只使用遊戲幣及既有道具，不佔主線訂單。
import { findNeed, refill, LINES, RECIPES } from './logic.js?v=9';

export const themes = [
  ['晨光辦公桌', 0, 0], ['薄荷工作室', 1, 600], ['櫻花會客室', 5, 1500],
  ['星夜景觀室', 15, 3000], ['琥珀主管室', 30, 5000]
];
export function decorate(s, id) {
  const t = themes[id];
  if (!t || !Number.isInteger(id) || s.chapter < t[1]) return false;
  const desk = s.desk ||= {};
  if (id && !desk.themes?.includes(id)) {
    if (s.coins < t[2]) return false;
    s.coins -= t[2];
    (desk.themes ||= []).push(id);
  }
  desk.theme = id;
  return true;
}

// 台北週一零時切換；1970-01-05 為週一。
const weekOf = now => Math.floor((now + 8*3600000 - 4*86400000) / 604800000);
const briefs = [
  ['新同事報到','s3','t3','s7'], ['遠端簡報','m3','i4','m5'], ['品牌提案','d4','s4','d6'],
  ['團建午茶','w3','t5','t6'], ['外景勘查','m4','i5','i7'], ['創意工作坊','s5','d5','d8'],
  ['尾牙籌備','w5','m5','w7'], ['出差救援','i5','t6','i9'], ['周年禮盒','w6','s5','w8'],
  ['展場直播','i6','m6','m7'], ['新品發表','d6','m6','d9'], ['貴賓接待','t7','w6','t9'],
  ['年度報告','s7','i6','s9'], ['總部改造','d7','w7','w9'], ['跨國峰會','m7','t7','m9']
];
const weekly = [
  ['早會提神','s3','t3','t8'], ['下午茶筆記','s4','t3','s8'],
  ['歡迎派對','s3','t4','w4'], ['點心評鑑','s4','t4','t5']
];
const item = code => ({ line:code[0], lv:+code[1] });
export function projects(s, now = Date.now()) {
  const week = weekOf(now), count = s.desk?.passed || 0;
  const list = [];
  function add(id, [name,a,b,prize], label, done, energy) {
    const need = [item(a),item(b)];
    list.push({id,name,label,need,prize,done,energy,ready:!!findNeed(s,{need})});
  }
  add('w'+week, weekly[week % weekly.length], '每週委託', s.desk?.week >= week, 15);
  if (count < briefs.length && s.chapter + 1 >= (count+1)*10)
    add('b'+count, briefs[count], '主管考驗 · 第 '+(count+1)*10+' 關', false, 30);
  return list;
}

export function submitProject(s, id, now = Date.now()) {
  const p = projects(s,now).find(p => p.id === id);
  if (!p || p.done || !p.ready) return false;
  const used = findNeed(s,p);
  for (const pos of used) (pos.a === 'slot' ? s.slots : s.cells)[pos.i] = null;
  const desk = s.desk ||= {};
  if (id.startsWith('w')) {
    desk.week = weekOf(now);
    desk.weeks = (desk.weeks || 0) + 1;
  } else desk.passed = (desk.passed || 0) + 1;
  if (!desk.display?.includes(p.prize)) (desk.display ||= []).push(p.prize);
  desk.show = p.prize;
  refill(s,now);
  s.energy += p.energy;
  return true;
}
export function badges(s) {
  const d = s.desk || {};
  return [
    ['職場新人','加入辦公室',true], ['接單達人','完成 100 張訂單',s.done>=100],
    ['跨部門高手','解鎖全部物品線',s.lines.length===Object.keys(LINES).length],
    ['創意總監','通過 5 次主管考驗',d.passed>=5], ['週週有約','完成 4 週委託',d.weeks>=4],
    ['收藏家','取得 8 款擺飾',d.display?.length>=8],
    ['翻身傳奇','完成 150 關',s.chapter>=150], ['神祕合夥人','做出任一最高階合成道具',RECIPES.some(r => r.tier === 4 && s.seen['x'+r.lv])]
  ];
}
