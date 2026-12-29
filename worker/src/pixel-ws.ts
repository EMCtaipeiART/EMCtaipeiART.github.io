/** 3D 辦公室的即時位置：前台透過 WebSocket 直接送位置，後端只做身分確認、檢查格式、轉發（不寫資料庫）。純邏輯，方便測試。 */

export const PIXEL_MOVE_MIN_GAP_MS = 40;   // 同一條連線兩則位置至少間隔這麼久，太密的丟掉

export interface PixelMove { fx: number; fy: number; d: string }

/** 登入帳號是否就是這位同仁：帳號名稱或信箱前綴（不分大小寫）要等於角色名字。不符就不給走即時通道（前台會退回 HTTP，不影響使用）。 */
export function sessionMatchesName(session: { user?: unknown; account?: unknown } | null | undefined, name: string): boolean {
  if (!session || !name) return false;
  const low = (v: unknown) => String(v ?? '').trim().toLowerCase();
  const n = low(name), user = low(session.user), account = low(session.account).split('@')[0];
  return Boolean(n) && (user === n || account === n);
}

/** 驗證前台送來的位置訊息；格式不對回傳 null。 */
export function parseMove(raw: unknown): PixelMove | null {
  const m = raw && typeof raw === 'object' ? raw as Record<string, unknown> : null;
  if (!m || m.t !== 'p') return null;
  const fx = Number(m.fx), fy = Number(m.fy), d = String(m.d ?? '');
  if (!Number.isFinite(fx) || !Number.isFinite(fy) || Math.abs(fx) > 20000 || Math.abs(fy) > 20000) return null;
  return { fx: Math.round(fx), fy: Math.round(fy), d: ['up', 'down', 'left', 'right'].includes(d) ? d : '' };
}

export const PIXEL_DANCE_MIN_GAP_MS = 200;

/** 驗證跳舞訊息（開始／停止＋目前拍子，讓大家跳在同一拍）；格式不對回傳 null。 */
export function parseDance(raw: unknown): { on: boolean; beat: number } | null {
  const m = raw && typeof raw === 'object' ? raw as Record<string, unknown> : null;
  if (!m || m.t !== 'dance' || typeof m.on !== 'boolean') return null;
  const beat = Number(m.beat);
  return { on: m.on, beat: Number.isFinite(beat) && beat > 0 ? Math.min(100000, Math.round(beat * 100) / 100) : 0 };
}

/** 每條連線各自的限速紀錄（太密的丟掉）。 */
export interface PixelGate { p?: number; lv?: number; dance?: number; fest?: number }

/** 節慶場景互動（拉炮、撕月曆、DJ…）：k＝哪一種、i＝第幾個、v＝結果。格式不對回傳 null。 */
export function parseFest(raw: unknown): { k: string; i: number; v: number } | null {
  const m = raw && typeof raw === 'object' ? raw as Record<string, unknown> : null;
  if (!m || m.t !== 'fest') return null;
  const k = String(m.k ?? ''), i = Number(m.i ?? 0), v = Number(m.v ?? 0);
  if (!/^[a-z]{2,8}$/.test(k) || !Number.isInteger(i) || i < 0 || i > 99 || !Number.isInteger(v) || v < 0 || v > 9999) return null;
  return { k, i, v };
}

/** 已確認身分的連線送來的即時訊息 → 要轉給其他人的內容；格式不對或太密回傳空字串。 */
export function pixelFrame(m: Record<string, unknown>, who: string, now: number, gate: PixelGate): string {
  if (m.t === 'lv') {   // 升級特效：每條連線 0.4 秒最多一次
    if (now - (gate.lv || 0) < 400) return '';
    gate.lv = now;
    return JSON.stringify({ t: 'lv', n: who, lv: Math.max(1, Math.min(999, Math.floor(Number(m.lv)) || 1)) });
  }
  if (m.t === 'dance') {   // 跳舞：停止訊息不限速，才不會漏掉
    const dance = parseDance(m);
    if (!dance || (dance.on && now - (gate.dance || 0) < PIXEL_DANCE_MIN_GAP_MS)) return '';
    gate.dance = now;
    return JSON.stringify({ t: 'dance', n: who, on: dance.on, beat: dance.beat });
  }
  if (m.t === 'fest') {   // 節慶互動：每條連線 0.1 秒最多一次
    const fest = parseFest(m);
    if (!fest || now - (gate.fest || 0) < 100) return '';
    gate.fest = now;
    return JSON.stringify({ t: 'fest', n: who, ...fest });
  }
  const move = parseMove(m);
  if (!move || now - (gate.p || 0) < PIXEL_MOVE_MIN_GAP_MS) return '';
  gate.p = now;
  return JSON.stringify({ t: 'p', n: who, fx: move.fx, fy: move.fy, d: move.d, ts: now });
}

