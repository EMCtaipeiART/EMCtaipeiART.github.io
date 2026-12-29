// 遊戲公告。發新公告：在 NEWS 最前面加一則（id 不可重複），大家下次進來會自動跳一次；舊公告留在下面可回顧。
export const NEWS = [
  { id: '2026-12-29-daily', date: '2026/12/29', title: '每日任務上線！', items: [
    ['完成任 3 個，送 100 能量', '每天有 5 個任務，挑 3 個完成，就能按「領取」拿 100 點能量。'],
    ['今天做什麼？', '送同事的辦公桌按讚 3 次、花費能量 100 點、購買 100 點能量 1 次、交付訂單 3 張。第 5 個任務每天輪流換。'],
    ['在哪裡看', '首頁下方的「每日任務」，或棋盤上方的「每日」。每天 00:00 換新，獎品要當天領。'],
  ], go: 'daily' },
];
const KEY = 'officeMergeNews';
export const unread = () => { try { return localStorage.getItem(KEY) !== NEWS[0].id; } catch (e) { return false; } };
export const markRead = () => { try { localStorage.setItem(KEY, NEWS[0].id); } catch (e) {} };
const body = n => `<ul>${n.items.map(([title, text]) => `<li><b>${title}</b>${text}</li>`).join('')}</ul>`;
export function newsHTML() {
  const [now, ...old] = NEWS;
  return `<div id="news"><small>${now.date}</small><h3>${now.title}</h3>${body(now)}
    <div class="row">${now.go === 'daily' ? '<button type="button" class="buy" data-news-daily>看每日任務</button>' : ''}<button type="button" class="buy ok" data-news-ok>知道了</button></div>
    ${old.map(n => `<details><summary>${n.date}　${n.title}</summary>${body(n)}</details>`).join('')}</div>`;
}
