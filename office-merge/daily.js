// 每日任務：每天（台北時間 0:00 換新）5 個任務，完成任 3 個就能領獎。規則與數值都在這裡，不碰畫面。
// 進度存在存檔的 daily（選填欄位）：{ day, n: { 任務代號: 次數 }, got: 是否領過 }。
import { refill } from './logic.js?v=14';

export const DAILY_NEED = 3, DAILY_ENERGY = 100;   // 完成幾個可以領獎；獎品能量
// 代號: [說明, 目標次數, 圖示, 「前往」去哪裡]
const TASKS = {
  like: ['送同事的辦公桌按讚', 3, 'heart', 'home'],
  spend: ['花費能量', 100, 'zap', 'board'],
  buy: ['購買 100 點能量', 1, 'zap', 'energy'],
  order: ['完成任務（交付訂單）', 3, 'items/s6.png', 'board'],
  merge: ['合成物品', 30, 'items/s7.png', 'board'],
  rush: ['交付急件訂單', 1, 'items/s2.png', 'board'],
  ticket: ['送同事冷卻券', 2, 'items/w2.png', 'home'],
};
const FIXED = ['like', 'spend', 'buy', 'order'];
const ROTATE = ['merge', 'rush', 'ticket'];   // 第 5 個任務每天輪流
const dayNo = now => Math.floor((now + 8 * 3600000) / 86400000);
export const nextDayIn = now => 86400000 - (now + 8 * 3600000) % 86400000;

// 今天的紀錄；跨日就重新開始
function today(s, now) {
  const day = dayNo(now);
  if (s.daily?.day !== day || !s.daily.n) s.daily = { day, n: {}, got: false };
  return s.daily;
}
export function dailyTasks(s, now = Date.now()) {
  const d = today(s, now);
  const list = [...FIXED, ROTATE[d.day % ROTATE.length]].map(id => {
    const [name, goal, icon, go] = TASKS[id], have = Math.min(goal, d.n[id] || 0);
    return { id, name, goal, icon, go, have, done: have >= goal };
  });
  const count = list.filter(t => t.done).length;
  return { list, count, got: d.got, ready: !d.got && count >= DAILY_NEED };
}
export function countDaily(s, id, n = 1, now = Date.now()) {
  const d = today(s, now);
  d.n[id] = (d.n[id] || 0) + n;
}
// 按讚、送券以後端今天的紀錄為準（只往上記）
export function atLeastDaily(s, id, n, now = Date.now()) {
  const d = today(s, now);
  if (n <= (d.n[id] || 0)) return false;
  d.n[id] = n;
  return true;
}
// 領獎：每天一次，能量可超過上限
export function claimDaily(s, now = Date.now()) {
  if (!dailyTasks(s, now).ready) return 0;
  s.daily.got = true;
  refill(s, now);
  s.energy += DAILY_ENERGY;
  return DAILY_ENERGY;
}
