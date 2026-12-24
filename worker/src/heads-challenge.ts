// 頭頭是道「發起挑戰」（事後比分，2026-12-24 Machi）：玩完一局把分數當挑戰書丟給同事（或任何人），
// 對方有空時玩同一個模式／同一關，分數一到就比出輸贏。比的是「原始分數」（不乘主角等級倍數）。
// 獎勵（Machi 定的）：贏家拿自己這局的遊戲幣＋對方這局的遊戲幣，輸家 0，平手各拿各的；所以每張挑戰書只收一位應戰者。
// 資料放 DO storage `heads-chal`（不進 Git 快照），7 天後自動清掉（發起人的押注由前端退回）。
export interface HeadsReply { name: string; score: number; main: string; gold: number; at: number }
export interface HeadsChallenge {
  id: string; from: string; to: string; mode: 'classic' | 'stage'; stage: number; diff: string;
  score: number; main: string; gold: number; at: number; replies: HeadsReply[];
}
export const CHAL_TTL = 7 * 86400_000;
export const CHAL_OPEN_PER_USER = 10;    // 每人同時最多幾張還在有效期的挑戰書
const CHAL_MAX = 400;
const int = (v: unknown, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.floor(Number(v)) || lo));
const name12 = (v: unknown) => String(v ?? '').trim().slice(0, 12);

export function prune(list: HeadsChallenge[], now: number): HeadsChallenge[] {
  return list.filter(c => now - c.at < CHAL_TTL).slice(-CHAL_MAX);
}
export function createChallenge(list: HeadsChallenge[], me: string, p: Record<string, unknown>, now: number, id: string): HeadsChallenge | string {
  const mode = 'classic' as const;   // Machi：挑戰書只用在經典模式（闖關雙打只做即時版）
  const to = name12(p.to);
  if (to && to === me) return '不能挑戰自己';
  if (list.filter(c => c.from === me).length >= CHAL_OPEN_PER_USER) return `同時最多 ${CHAL_OPEN_PER_USER} 張挑戰書，等舊的過期（7 天）再發`;
  const score = int(p.score, 0, 5e6);
  if (!score) return '這局沒有分數';
  return { id, from: me, to, mode, stage: 0, diff: '',
    score, main: name12(p.main), gold: int(p.gold, 0, 5000), at: now, replies: [] };
}
export function replyChallenge(c: HeadsChallenge, me: string, p: Record<string, unknown>, now: number): string {
  if (c.from === me) return '這是你自己發的挑戰書';
  if (c.to && c.to !== me) return '這張挑戰書不是給你的';
  if (c.replies.some(r => r.name === me)) return '你已經應戰過了';
  if (c.replies.length >= 1) return '已經有人應戰過這張挑戰書了';
  c.replies.push({ name: me, score: int(p.score, 0, 5e6), main: name12(p.main), gold: int(p.gold, 0, 5000), at: now });
  return '';
}
/** 給某人看的清單：收到的（還沒應戰）、自己發的、自己應戰過的 */
export function challengesFor(list: HeadsChallenge[], me: string) {
  const newest = (a: HeadsChallenge, b: HeadsChallenge) => b.at - a.at;
  return {
    incoming: list.filter(c => c.from !== me && (!c.to || c.to === me) && !c.replies.length).sort(newest).slice(0, 20),
    mine: list.filter(c => c.from === me).sort(newest).slice(0, 20),
    answered: list.filter(c => c.replies.some(r => r.name === me)).sort(newest).slice(0, 20),
  };
}
