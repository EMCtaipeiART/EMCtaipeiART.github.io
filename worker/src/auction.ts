// 福利品競標（2026-12-14）：公司福利品用平台幣競標。預設規則（取自企劃書的數字，後台每件可改）：
// 100 點起標、每次加價 100 點、300 點封頂（出價到封頂價立刻得標）、48 小時結標。
// 出價當下就從出價者的平台幣帳本扣款（託管）；被別人超標時全額退回；結標得標者的託管款即為購買款。
// 得標後產生兌換碼，到現場由管理者輸入兌換碼完成兌換。所有扣款／退款都走平台幣帳本（有雜湊串接，不可竄改）。

import { COIN_TENTHS, type CoinKind } from './coins';

export const AUCTION_DEFAULTS = { startPrice: 100, step: 100, cap: 300, durationH: 48, redeemDays: 30, monthlyLimit: 3, stock: 1, cost: 0 } as const;
export const AUCTION_MAX_POINTS = 100_000;

export type AuctionStatus = 'draft' | 'live' | 'ended' | 'cancelled';
export type AuctionItem = {
  id: string; title: string; description: string; image: string; category: string;
  start_price: number; step: number; cap: number; duration_h: number; redeem_days: number;
  mode: 'bid' | 'redeem'; stock: number; cost: number; qty: number; start_at: number; end_at: number; status: AuctionStatus; redeem_note: string; created_at: number; updated_at: number; created_by: string;
};
export type AuctionBid = { id: string; item_id: string; holder: string; account: string; amount: number; at: number; status: 'active' | 'outbid' | 'won' | 'refunded' };
export type AuctionOrder = {
  id: string; item_id: string; holder: string; account: string; email: string; code: string; price: number;
  status: 'pending' | 'redeemed' | 'cancelled'; created_at: number; redeem_until: number; redeemed_at: number; redeemed_by: string; mail_status: string; note: string;
};

export type AuctionCtx = {
  sql: SqlStorage;
  balance(holder: string): number;
  /** 在同一把鎖與同一個交易裡寫入帳本；extra 會在交易內執行（寫競標資料）。 */
  append(inputs: Array<{ kind: CoinKind; holder: string; amount: number; ref?: string; memo?: string; actor?: string }>, precheck?: () => void, extra?: () => void): Promise<unknown>;
  mail(to: string, subject: string, html: string): Promise<string>;
};

const text = (value: unknown): string => String(value ?? '').trim();
const esc = (value: string): string => value.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] || ch);
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function newRedeemCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, byte => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('');
}

/** 驗證並整理一件競標品的設定；不合法就丟錯。 */
export function cleanAuctionInput(payload: Record<string, unknown>): Pick<AuctionItem, 'mode' | 'stock' | 'cost' | 'qty' | 'title' | 'description' | 'image' | 'category' | 'start_price' | 'step' | 'cap' | 'duration_h' | 'redeem_days' | 'redeem_note'> {
  const title = text(payload.title).slice(0, 60);
  if (title.length < 2) throw new Error('請填品名（至少 2 個字）');
  const int = (value: unknown, fallback: number, label: string, min: number, max: number): number => {
    const raw = value === undefined || value === null || value === '' ? fallback : Number(value);
    if (!Number.isInteger(raw) || raw < min || raw > max) throw new Error(`${label}請填 ${min}～${max} 的整數`);
    return raw;
  };
  const mode: 'bid' | 'redeem' = payload.mode === 'redeem' ? 'redeem' : 'bid';
  const image0 = text(payload.image).slice(0, 400);
  if (mode === 'redeem') {
    if (image0 && !/^https:\/\/[^\s'"()<>\\]+$|^(?:\.{0,2}\/)?[\w./-]+$|^img:[0-9a-f-]{36}$/.test(image0)) throw new Error('圖片格式不正確');
    return {
      mode, qty: 1, title, description: text(payload.description).slice(0, 1000), image: image0, category: text(payload.category).slice(0, 20),
      stock: int(payload.stock, AUCTION_DEFAULTS.stock, '可兌換數量', 0, 9999), cost: int(payload.cost, AUCTION_DEFAULTS.cost, '兌換所需點數', 0, AUCTION_MAX_POINTS),
      start_price: AUCTION_DEFAULTS.startPrice, step: AUCTION_DEFAULTS.step, cap: AUCTION_DEFAULTS.cap, duration_h: AUCTION_DEFAULTS.durationH,
      redeem_days: int(payload.redeemDays, AUCTION_DEFAULTS.redeemDays, '兌換期限天數', 1, 365), redeem_note: text(payload.redeemNote).slice(0, 300)
    };
  }
  const startPrice = int(payload.startPrice, AUCTION_DEFAULTS.startPrice, '起標價', 1, AUCTION_MAX_POINTS);
  const step = int(payload.step, AUCTION_DEFAULTS.step, '每次加價', 1, AUCTION_MAX_POINTS);
  const cap = int(payload.cap, AUCTION_DEFAULTS.cap, '封頂價', startPrice, AUCTION_MAX_POINTS);
  if ((cap - startPrice) % step !== 0) throw new Error('封頂價必須等於「起標價 + 加價的整數倍」，否則出價階梯對不上');
  const image = text(payload.image).slice(0, 400);
  if (image && !/^https:\/\/[^\s'"()<>\\]+$|^(?:\.{0,2}\/)?[\w./-]+$|^img:[0-9a-f-]{36}$/.test(image)) throw new Error('圖片格式不正確');
  return {
    mode, qty: int(payload.qty, 1, '競標件數', 1, 200), stock: 0, cost: 0, title, description: text(payload.description).slice(0, 1000), image, category: text(payload.category).slice(0, 20),
    start_price: startPrice, step, cap, duration_h: int(payload.durationH, AUCTION_DEFAULTS.durationH, '競標時數', 1, 24 * 30),
    redeem_days: int(payload.redeemDays, AUCTION_DEFAULTS.redeemDays, '兌換期限天數', 1, 365), redeem_note: text(payload.redeemNote).slice(0, 300)
  };
}

/** 2026-12-14 第二版：加上「兌換制」欄位（舊資料庫補欄位）。 */
export function ensureAuctionV2(sql: SqlStorage): void {
  const cols = new Set(sql.exec<{ name: string }>("PRAGMA table_info(auction_items)").toArray().map(c => c.name));
  if (!cols.has('mode')) sql.exec("ALTER TABLE auction_items ADD COLUMN mode TEXT NOT NULL DEFAULT 'bid'");
  if (!cols.has('stock')) sql.exec('ALTER TABLE auction_items ADD COLUMN stock INTEGER NOT NULL DEFAULT 0');
  if (!cols.has('cost')) sql.exec('ALTER TABLE auction_items ADD COLUMN cost INTEGER NOT NULL DEFAULT 0');
  if (!cols.has('qty')) sql.exec('ALTER TABLE auction_items ADD COLUMN qty INTEGER NOT NULL DEFAULT 1');
}

export function ensureAuctionTables(sql: SqlStorage): void {
  sql.exec(`CREATE TABLE IF NOT EXISTS auction_items (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', image TEXT NOT NULL DEFAULT '', category TEXT NOT NULL DEFAULT '',
    start_price INTEGER NOT NULL, step INTEGER NOT NULL, cap INTEGER NOT NULL, duration_h INTEGER NOT NULL, redeem_days INTEGER NOT NULL DEFAULT 30,
    start_at INTEGER NOT NULL DEFAULT 0, end_at INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'draft', redeem_note TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, created_by TEXT NOT NULL DEFAULT '')`);
  sql.exec(`CREATE TABLE IF NOT EXISTS auction_bids (
    id TEXT PRIMARY KEY, item_id TEXT NOT NULL, holder TEXT NOT NULL, account TEXT NOT NULL, amount INTEGER NOT NULL, at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'active')`);
  sql.exec('CREATE INDEX IF NOT EXISTS auction_bids_item ON auction_bids(item_id, amount)');
  sql.exec(`CREATE TABLE IF NOT EXISTS auction_orders (
    id TEXT PRIMARY KEY, item_id TEXT NOT NULL, holder TEXT NOT NULL, account TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', code TEXT NOT NULL UNIQUE, price INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', created_at INTEGER NOT NULL, redeem_until INTEGER NOT NULL, redeemed_at INTEGER NOT NULL DEFAULT 0,
    redeemed_by TEXT NOT NULL DEFAULT '', mail_status TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '')`);
  ensureAuctionV2(sql);
  sql.exec(`CREATE TABLE IF NOT EXISTS auction_users (
    holder TEXT PRIMARY KEY, monthly_limit INTEGER, bonus INTEGER NOT NULL DEFAULT 0, bonus_month TEXT NOT NULL DEFAULT '',
    blocked INTEGER NOT NULL DEFAULT 0, note TEXT NOT NULL DEFAULT '', updated_at INTEGER NOT NULL DEFAULT 0, updated_by TEXT NOT NULL DEFAULT '')`);
  sql.exec('CREATE TABLE IF NOT EXISTS auction_images (id TEXT PRIMARY KEY, mime TEXT NOT NULL, data BLOB NOT NULL, at INTEGER NOT NULL, by TEXT NOT NULL DEFAULT \'\')');
}

/** 上傳的福利品照片（前端已縮到最長邊 1200px 的 JPEG／WebP）；存在 DO 的 SQL 裡，用 img:<id> 當品項的圖片。 */
export function saveAuctionImage(sql: SqlStorage, dataUrl: string, by: string, now: number): string {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) throw new Error('只支援 JPG、PNG、WebP 圖片');
  const bin = atob(m[2]);
  if (bin.length > 900_000) throw new Error('圖片太大（壓縮後需小於 900KB），請換一張或縮小');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  const id = crypto.randomUUID();
  sql.exec('INSERT INTO auction_images(id, mime, data, at, by) VALUES (?, ?, ?, ?, ?)', id, m[1], bytes.buffer, now, by);
  return `img:${id}`;
}

/** 榜上（尚未被擠出、尚未得標）的出價，高價在前、同價先出價者在前。 */
const activeBids = (ctx: AuctionCtx, itemId: string): AuctionBid[] =>
  ctx.sql.exec<AuctionBid>("SELECT * FROM auction_bids WHERE item_id = ? AND status = 'active' ORDER BY amount DESC, at ASC", itemId).toArray();
const wonCount = (ctx: AuctionCtx, itemId: string): number =>
  Number(ctx.sql.exec<{ n: number }>("SELECT COUNT(*) AS n FROM auction_bids WHERE item_id = ? AND status = 'won'", itemId).toArray()[0]?.n) || 0;
export const auctionGetItem = (ctx: AuctionCtx, id: string): AuctionItem | undefined => ctx.sql.exec<AuctionItem>('SELECT * FROM auction_items WHERE id = ?', id).toArray()[0];

/** 這個人現在要出價至少要多少點（已在榜上＝自己加一階；榜滿＝擠掉最低價需高一階；榜未滿＝起標價）。 */
function minBidFor(item: AuctionItem, active: AuctionBid[], slots: number, holder: string): number {
  const own = active.find(b => b.holder === holder);
  if (own) return Math.min(item.cap, own.amount / COIN_TENTHS + item.step);
  if (active.length < slots) return item.start_price;
  const lowest = active[Math.min(slots, active.length) - 1];
  return Math.min(item.cap, (lowest ? lowest.amount / COIN_TENTHS : item.start_price - item.step) + item.step);
}

export function publicItem(ctx: AuctionCtx, item: AuctionItem, me: string, now: number, admin = false): Record<string, unknown> {
  const active = activeBids(ctx, item.id);
  const taken = wonCount(ctx, item.id);
  const slots = Math.max(0, item.qty - taken);
  const count = Number(ctx.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM auction_bids WHERE item_id = ?', item.id).toArray()[0]?.n) || 0;
  const winning = active.slice(0, slots);
  const lowest = winning.length >= slots && slots > 0 ? winning[winning.length - 1].amount / COIN_TENTHS : 0;
  const top = active[0];
  const orders = ctx.sql.exec<AuctionOrder>("SELECT * FROM auction_orders WHERE item_id = ? AND status != 'cancelled' ORDER BY created_at DESC", item.id).toArray();
  const mine = active.find(b => b.holder === me);
  const out: Record<string, unknown> = {
    id: item.id, mode: item.mode, stock: item.stock, cost: item.cost, qty: item.qty, slotsLeft: slots, inBoard: active.length, title: item.title, description: item.description, image: item.image, category: item.category,
    startPrice: item.start_price, step: item.step, cap: item.cap, durationH: item.duration_h, redeemDays: item.redeem_days, redeemNote: item.redeem_note,
    startAt: item.start_at, endAt: item.end_at, status: item.status, now,
    phase: item.mode === 'redeem' ? (item.status === 'live' ? (item.stock > 0 ? 'open' : 'soldout') : item.status) : item.status === 'live' ? (now < item.start_at ? 'upcoming' : 'open') : item.status,
    current: top ? top.amount / COIN_TENTHS : 0, lowestWinning: lowest, nextBid: item.status === 'live' ? minBidFor(item, active, slots, me) : item.start_price,
    bidCount: count, leader: admin ? winning.map(b => b.holder).join('、') : (mine ? me : ''), iAmLeader: Boolean(mine), myBid: mine ? mine.amount / COIN_TENTHS : 0,
    winner: item.status === 'ended' && orders.length ? (admin ? orders.map(o => o.holder).join('、') : orders.some(o => o.holder === me) ? me : '已得標') : ''
  };
  if (admin) { out.createdBy = item.created_by; out.order = orders[0] ? publicOrder(orders[0], item.title, now) : null; out.orderCount = orders.length; }
  return out;
}

export function publicOrder(order: AuctionOrder, title: string, now: number): Record<string, unknown> {
  return {
    id: order.id, itemId: order.item_id, title, holder: order.holder, account: order.account, email: order.email, code: order.code, price: order.price / COIN_TENTHS,
    status: order.status === 'pending' && now > order.redeem_until ? 'expired' : order.status, rawStatus: order.status,
    createdAt: order.created_at, redeemUntil: order.redeem_until, redeemedAt: order.redeemed_at, redeemedBy: order.redeemed_by, mailStatus: order.mail_status, note: order.note
  };
}

const money = (tenths: number): string => `${tenths / COIN_TENTHS} 點`;
const mailShell = (title: string, body: string): string =>
  `<div style="font-family:-apple-system,'Noto Sans TC',Arial,sans-serif;max-width:520px;margin:0;text-align:left;padding:20px;border:1px solid #dce4df;border-radius:10px"><h2 style="margin:0 0 12px;color:#0f6b4a">${esc(title)}</h2>${body}<p style="color:#8a948f;font-size:12px;margin-top:18px">此信由 EMC 福利品系統自動寄出，請勿直接回覆。</p></div>`;

export async function sweepAuctions(ctx: AuctionCtx, now: number): Promise<{ ended: number }> {
  const due = ctx.sql.exec<AuctionItem>("SELECT * FROM auction_items WHERE status = 'live' AND end_at > 0 AND end_at <= ?", now).toArray();
  for (const item of due) await finalizeAuction(ctx, item, now);
  return { ended: due.length };
}

/** 結標：榜上每一位都得標（各自產生兌換碼）；沒人出價就流標。呼叫前必須已持有帳本鎖。 */
async function finalizeAuction(ctx: AuctionCtx, item: AuctionItem, now: number): Promise<AuctionOrder[]> {
  const fresh = auctionGetItem(ctx, item.id);
  if (!fresh || fresh.status !== 'live') return [];
  const winners = activeBids(ctx, item.id).slice(0, Math.max(0, item.qty - wonCount(ctx, item.id)));
  ctx.sql.exec("UPDATE auction_items SET status = 'ended', end_at = MIN(end_at, ?), updated_at = ? WHERE id = ?", now, now, item.id);
  const orders: AuctionOrder[] = [];
  for (const bid of winners) orders.push(createOrder(ctx, item, bid, now));
  for (const order of orders) await sendWinMail(ctx, order, item);
  return orders;
}

function createOrder(ctx: AuctionCtx, item: AuctionItem, bid: AuctionBid, now: number): AuctionOrder {
  const order: AuctionOrder = {
    id: crypto.randomUUID(), item_id: item.id, holder: bid.holder, account: bid.account, email: bid.account.includes('@') ? bid.account : '', code: newRedeemCode(), price: bid.amount,
    status: 'pending', created_at: now, redeem_until: now + item.redeem_days * 86_400_000, redeemed_at: 0, redeemed_by: '', mail_status: '', note: ''
  };
  ctx.sql.exec("UPDATE auction_bids SET status = 'won' WHERE id = ?", bid.id);
  ctx.sql.exec(`INSERT INTO auction_orders(id, item_id, holder, account, email, code, price, status, created_at, redeem_until, mail_status) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, '')`,
    order.id, order.item_id, order.holder, order.account, order.email, order.code, order.price, order.created_at, order.redeem_until);
  return order;
}

async function sendWinMail(ctx: AuctionCtx, order: AuctionOrder, item: AuctionItem): Promise<string> {
  if (!order.email) { ctx.sql.exec("UPDATE auction_orders SET mail_status = 'no-email' WHERE id = ?", order.id); return 'no-email'; }
  const until = new Date(order.redeem_until + 8 * 3_600_000).toISOString().slice(0, 10);
  const redeemMode = item.mode === 'redeem';
  const html = mailShell(redeemMode ? '兌換成功！' : '恭喜得標！', `<p>${esc(order.holder)} 你好，${redeemMode ? `你已兌換「<b>${esc(item.title)}</b>」${order.price ? `（扣除 <b>${money(order.price)}</b>）` : ''}。` : `你以 <b>${money(order.price)}</b> 得標「<b>${esc(item.title)}</b>」。`}</p>
    <p style="font-size:13px;color:#68756f;margin:14px 0 4px">你的兌換碼</p><p style="font-size:30px;letter-spacing:6px;font-weight:700;margin:0;color:#0f8f61">${order.code}</p>
    <p>請在 <b>${until}</b> 前，出示兌換碼給管理者完成兌換。${item.redeem_note ? `</p><p>兌換方式：${esc(item.redeem_note)}` : ''}</p><p>${redeemMode ? '' : '得標款項已由平台幣扣除，不需再付款。'}也可在福利品頁的「我的福利品」隨時查看兌換碼。</p>`);
  const status = await ctx.mail(order.email, `【福利品】${redeemMode ? '兌換成功' : '恭喜得標'}：${item.title}`, html).catch(() => 'failed');
  ctx.sql.exec('UPDATE auction_orders SET mail_status = ? WHERE id = ?', status, order.id);
  return status;
}

/** 使用者出價（多件：榜上最高的前 N 人得標；榜滿時要高過最低價一階才擠得進去）。 */
export async function placeBid(ctx: AuctionCtx, input: { itemId: string; holder: string; account: string; amount?: number; now: number }): Promise<Record<string, unknown>> {
  const { holder, account, now } = input;
  if (!holder) throw new Error('這個帳號沒有平台幣帳戶，無法參與競標');
  assertNotBlocked(ctx, holder);
  await sweepAuctions(ctx, now);
  const item = auctionGetItem(ctx, input.itemId);
  if (!item || item.mode !== 'bid') throw new Error('找不到這件福利品');
  if (item.status !== 'live') throw new Error(item.status === 'ended' ? '這件已經結標了' : '這件目前不能出價');
  if (now < item.start_at) throw new Error('還沒開始競標');
  const active = activeBids(ctx, item.id);
  const slots = item.qty - wonCount(ctx, item.id);
  if (slots <= 0) throw new Error('這件已經結標了');
  const own = active.find(b => b.holder === holder);
  if (own && item.qty === 1) throw new Error('你目前已經是最高出價者');
  const min = minBidFor(item, active, slots, holder);
  const points = input.amount === undefined ? min : Number(input.amount);
  if (!Number.isInteger(points) || points < min) throw new Error(`出價至少要 ${min} 點`);
  if (points > item.cap) throw new Error(`最高只能出到封頂價 ${item.cap} 點`);
  if ((points - item.start_price) % item.step !== 0) throw new Error(`出價必須是 ${item.start_price} 點起、每次加 ${item.step} 點的階梯`);
  const tenths = points * COIN_TENTHS;
  const bidId = crypto.randomUUID();
  const entries: Array<{ kind: CoinKind; holder: string; amount: number; ref: string; memo: string; actor: string }> = [];
  const dropped: AuctionBid[] = [];
  if (own) entries.push({ kind: 'auction_refund', holder, amount: own.amount, ref: `aucr:${own.id}`, memo: `競標加價，退回原出價：${item.title}`, actor: 'system' });
  // 新出價進榜後若超過名額，榜上最低的一位（同價取後出價者）被擠出並退款
  const after = [...active.filter(b => b.holder !== holder), { id: bidId, item_id: item.id, holder, account, amount: tenths, at: now, status: 'active' } as AuctionBid]
    .sort((a, b) => b.amount - a.amount || a.at - b.at);
  const slotsAfterWin = points >= item.cap ? slots - 1 : slots;       // 出到封頂價：這一位立刻得標，佔掉一個名額
  const board = points >= item.cap ? after.filter(b => b.id !== bidId) : after;
  for (const b of board.slice(Math.max(0, slotsAfterWin))) { dropped.push(b); entries.push({ kind: 'auction_refund', holder: b.holder, amount: b.amount, ref: `aucr:${b.id}`, memo: `競標被超標退回：${item.title}`, actor: 'system' }); }
  entries.push({ kind: 'auction_hold', holder, amount: -tenths, ref: `auc:${item.id}:${bidId}`, memo: `競標出價：${item.title}`, actor: account });
  const droppedIds = new Set(dropped.map(b => b.id));
  await ctx.append(entries, () => {
    const balance = ctx.balance(holder) + (own ? own.amount : 0);   // 加價時原出價會先退回
    if (balance < tenths) throw new Error(`平台幣不足：目前 ${ctx.balance(holder) / COIN_TENTHS} 點${own ? `（加價時原出價 ${own.amount / COIN_TENTHS} 點會先退回）` : ''}，這次出價需要 ${points} 點`);
  }, () => {
    if (own) ctx.sql.exec("UPDATE auction_bids SET status = 'refunded' WHERE id = ?", own.id);
    for (const b of dropped) if (b.id !== own?.id) ctx.sql.exec("UPDATE auction_bids SET status = 'outbid' WHERE id = ?", b.id);
    ctx.sql.exec("INSERT INTO auction_bids(id, item_id, holder, account, amount, at, status) VALUES (?, ?, ?, ?, ?, ?, 'active')", bidId, item.id, holder, account, tenths, now);
  });
  for (const b of dropped) if (b.id !== own?.id && b.account.includes('@')) {
    void ctx.mail(b.account, `【福利品】你被超標了：${item.title}`, mailShell('你被超標了', `<p>「<b>${esc(item.title)}</b>」你先前出價的平台幣已全數退回。</p><p>想再爭取，請回福利品頁再出價（目前進榜門檻較高）。</p>`)).catch(() => 'failed');
  }
  let order: AuctionOrder | null = null;
  if (points >= item.cap) {
    const mineBid = ctx.sql.exec<AuctionBid>('SELECT * FROM auction_bids WHERE id = ?', bidId).toArray()[0];
    order = createOrder(ctx, item, mineBid, now);                       // 封頂價：立刻得標一件
    await sendWinMail(ctx, order, item);
    if (item.qty - wonCount(ctx, item.id) <= 0) await finalizeAuction(ctx, item, now);   // 名額用完，提早結束
  }
  const fresh = auctionGetItem(ctx, item.id)!;
  return { ok: true, won: Boolean(order), code: order?.code || '', item: publicItem(ctx, fresh, holder, now), balance: ctx.balance(holder) / COIN_TENTHS };
}

/** 管理者：下架／取消（退回所有榜上出價者的平台幣）。 */
export async function cancelAuction(ctx: AuctionCtx, itemId: string, actor: string, now: number): Promise<void> {
  const item = auctionGetItem(ctx, itemId);
  if (!item) throw new Error('找不到這件福利品');
  if (item.status === 'ended' || item.status === 'cancelled') throw new Error('這件已經結束，不能取消（已得標請到「兌換」處理）');
  const active = activeBids(ctx, itemId);
  const run = () => { for (const b of active) ctx.sql.exec("UPDATE auction_bids SET status = 'refunded' WHERE id = ?", b.id); ctx.sql.exec("UPDATE auction_items SET status = 'cancelled', updated_at = ? WHERE id = ?", now, itemId); };
  if (!active.length) { run(); return; }
  await ctx.append(active.map(b => ({ kind: 'auction_refund' as CoinKind, holder: b.holder, amount: b.amount, ref: `aucr:${b.id}`, memo: `競標取消退回：${item.title}`, actor })), undefined, run);
}

/** 管理者：立即結標（提早結束，榜上的人全部得標）。 */
export async function endAuctionNow(ctx: AuctionCtx, itemId: string, now: number): Promise<AuctionOrder[]> {
  const item = auctionGetItem(ctx, itemId);
  if (!item || item.status !== 'live') throw new Error('只有競標中的福利品可以提早結標');
  return finalizeAuction(ctx, item, now);
}

/** 管理者：兌換碼核銷。 */
export function redeemOrder(ctx: AuctionCtx, code: string, actor: string, now: number): Record<string, unknown> {
  const order = ctx.sql.exec<AuctionOrder>('SELECT * FROM auction_orders WHERE code = ?', text(code).toUpperCase()).toArray()[0];
  if (!order) throw new Error('查無此兌換碼');
  const item = auctionGetItem(ctx, order.item_id);
  if (order.status === 'redeemed') throw new Error(`這組兌換碼已於 ${new Date(order.redeemed_at + 8 * 3_600_000).toISOString().slice(0, 16).replace('T', ' ')} 兌換過了`);
  if (order.status === 'cancelled') throw new Error('這筆得標已取消（款項已退回）');
  if (now > order.redeem_until) throw new Error('這組兌換碼已超過兌換期限，如需兌換請先在後台延長期限');
  ctx.sql.exec("UPDATE auction_orders SET status = 'redeemed', redeemed_at = ?, redeemed_by = ? WHERE id = ?", now, actor, order.id);
  return { ok: true, order: publicOrder({ ...order, status: 'redeemed', redeemed_at: now, redeemed_by: actor }, item?.title || '', now) };
}

export async function cancelOrder(ctx: AuctionCtx, orderId: string, actor: string, reason: string, now: number): Promise<void> {
  const order = ctx.sql.exec<AuctionOrder>('SELECT * FROM auction_orders WHERE id = ?', orderId).toArray()[0];
  if (!order) throw new Error('找不到這筆得標／兌換');
  if (order.status !== 'pending') throw new Error('只有尚未兌換的訂單可以取消');
  const item = auctionGetItem(ctx, order.item_id);
  const run = () => {
    ctx.sql.exec("UPDATE auction_orders SET status = 'cancelled', note = ? WHERE id = ?", reason, order.id);
    if (item?.mode === 'redeem') ctx.sql.exec("UPDATE auction_items SET stock = stock + 1, status = CASE WHEN status = 'ended' THEN 'live' ELSE status END, end_at = 0 WHERE id = ?", item.id);   // 庫存回補，本月次數也一併回復
  };
  if (order.price <= 0) { run(); return; }
  await ctx.append([{ kind: 'auction_refund', holder: order.holder, amount: order.price, ref: `aucr:order:${order.id}`, memo: `取消退回：${item?.title || ''}（${reason}）`.slice(0, 120), actor }], undefined, run);
}

export function extendOrder(ctx: AuctionCtx, orderId: string, days: number): void {
  const d = Math.round(days);
  if (!Number.isFinite(d) || d < 1 || d > 365) throw new Error('延長天數請填 1～365');
  const order = ctx.sql.exec<AuctionOrder>('SELECT * FROM auction_orders WHERE id = ?', orderId).toArray()[0];
  if (!order || order.status !== 'pending') throw new Error('只有尚未兌換的得標可以延長');
  ctx.sql.exec('UPDATE auction_orders SET redeem_until = ? WHERE id = ?', Math.max(order.redeem_until, Date.now()) + d * 86_400_000, orderId);
}

export async function resendOrderMail(ctx: AuctionCtx, orderId: string): Promise<string> {
  const order = ctx.sql.exec<AuctionOrder>('SELECT * FROM auction_orders WHERE id = ?', orderId).toArray()[0];
  const item = order && auctionGetItem(ctx, order.item_id);
  if (!order || !item) throw new Error('找不到這筆得標');
  return sendWinMail(ctx, order, item);
}

/** 台北時間本月 1 日 00:00 的時間戳。 */
export function taipeiMonthStart(now: number): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit' }).formatToParts(new Date(now)).map(x => [x.type, x.value]));
  return Date.parse(`${p.year}-${p.month}-01T00:00:00+08:00`);
}

/** 這個人本月已用掉幾次兌換（只算兌換制、未取消的）。 */
export function monthlyUsed(ctx: AuctionCtx, holder: string, now: number): number {
  return Number(ctx.sql.exec<{ n: number }>(
    "SELECT COUNT(*) AS n FROM auction_orders o JOIN auction_items i ON i.id = o.item_id WHERE i.mode = 'redeem' AND o.holder = ? AND o.status != 'cancelled' AND o.note != '管理者發放' AND o.created_at >= ?", holder, taipeiMonthStart(now)).toArray()[0]?.n) || 0;
}

/** 兌換制：每人每月限 N 次（N 由管理者設定，預設 3），即時兌換、立刻產生兌換碼。 */
export async function redeemNow(ctx: AuctionCtx, input: { itemId: string; holder: string; account: string; limit: number; now: number }): Promise<Record<string, unknown>> {
  const { holder, account, now } = input;
  if (!holder) throw new Error('這個帳號沒有平台幣帳戶，無法兌換');
  assertNotBlocked(ctx, holder);
  const item = auctionGetItem(ctx, input.itemId);
  if (!item || item.mode !== 'redeem') throw new Error('找不到這件福利品');
  if (item.stock <= 0 && item.status !== 'draft') throw new Error('已經兌換完了');
  if (item.status !== 'live') throw new Error('這件目前不能兌換');
  const used = monthlyUsed(ctx, holder, now);
  if (used >= input.limit) throw new Error(`本月 ${input.limit} 次兌換額度已用完，下個月 1 日重新計算`);
  const cost = item.cost * COIN_TENTHS;
  const order: AuctionOrder = {
    id: crypto.randomUUID(), item_id: item.id, holder, account, email: account.includes('@') ? account : '', code: newRedeemCode(), price: cost,
    status: 'pending', created_at: now, redeem_until: now + item.redeem_days * 86_400_000, redeemed_at: 0, redeemed_by: '', mail_status: '', note: ''
  };
  const save = () => {
    ctx.sql.exec(`INSERT INTO auction_orders(id, item_id, holder, account, email, code, price, status, created_at, redeem_until, mail_status) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, '')`,
      order.id, order.item_id, order.holder, order.account, order.email, order.code, order.price, order.created_at, order.redeem_until);
    ctx.sql.exec("UPDATE auction_items SET stock = stock - 1, updated_at = ?, status = CASE WHEN stock - 1 <= 0 THEN 'ended' ELSE status END, end_at = CASE WHEN stock - 1 <= 0 THEN ? ELSE end_at END WHERE id = ?", now, now, item.id);
  };
  const guard = () => {
    if (ctx.balance(holder) < cost) throw new Error(`平台幣不足：目前 ${ctx.balance(holder) / COIN_TENTHS} 點，需要 ${item.cost} 點`);
  };
  if (cost > 0) await ctx.append([{ kind: 'auction_hold', holder, amount: -cost, ref: `aucx:${order.id}`, memo: `福利品兌換：${item.title}`, actor: account }], guard, save);
  else save();
  await sendWinMail(ctx, order, item);
  return { ok: true, code: order.code, left: input.limit - used - 1, balance: ctx.balance(holder) / COIN_TENTHS, item: publicItem(ctx, auctionGetItem(ctx, item.id)!, holder, now) };
}

export const GRANT_NOTE = '管理者發放';
export type AuctionUser = { holder: string; monthly_limit: number | null; bonus: number; bonus_month: string; blocked: number; note: string; updated_at: number; updated_by: string };
export const taipeiMonthKey = (now: number): string => new Date(now + 8 * 3_600_000).toISOString().slice(0, 7);
export const getAuctionUser = (ctx: AuctionCtx, holder: string): AuctionUser | undefined => ctx.sql.exec<AuctionUser>('SELECT * FROM auction_users WHERE holder = ?', holder).toArray()[0];

/** 這個人本月的兌換額度：個人覆寫（沒有就用全域預設）＋本月加贈。 */
export function userLimit(ctx: AuctionCtx, holder: string, globalLimit: number, now: number): number {
  const u = getAuctionUser(ctx, holder);
  const base = u && u.monthly_limit !== null ? u.monthly_limit : globalLimit;
  const bonus = u && u.bonus_month === taipeiMonthKey(now) ? u.bonus : 0;
  return Math.max(0, base + bonus);
}

export function assertNotBlocked(ctx: AuctionCtx, holder: string): void {
  const u = getAuctionUser(ctx, holder);
  if (u?.blocked) throw new Error(`你的福利品參與權限已被暫停${u.note ? `（${u.note}）` : ''}，如有疑問請洽管理者`);
}

/** 管理者調整某位同仁：每月額度覆寫（null＝跟全域）、本月加贈／扣減、暫停／恢復參與。 */
export function setAuctionUser(ctx: AuctionCtx, input: { holder: string; limit: number | null; bonus: number; blocked: boolean; note: string; actor: string; now: number }): void {
  if (input.limit !== null && (!Number.isInteger(input.limit) || input.limit < 0 || input.limit > 100)) throw new Error('每月額度請填 0～100 的整數，或留空使用全站預設');
  if (!Number.isInteger(input.bonus) || input.bonus < -100 || input.bonus > 100) throw new Error('本月加贈請填 -100～100 的整數');
  if (input.blocked && input.note.length < 2) throw new Error('暫停參與請寫下原因（至少 2 個字）');
  ctx.sql.exec(`INSERT INTO auction_users(holder, monthly_limit, bonus, bonus_month, blocked, note, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(holder) DO UPDATE SET monthly_limit = excluded.monthly_limit, bonus = excluded.bonus, bonus_month = excluded.bonus_month, blocked = excluded.blocked, note = excluded.note, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
    input.holder, input.limit, input.bonus, input.bonus ? taipeiMonthKey(input.now) : '', input.blocked ? 1 : 0, input.note.slice(0, 60), input.now, input.actor);
}

/** 管理者手動發放兌換品給某位同仁：免費、不佔每月次數，產生兌換碼並寄信；庫存照扣。 */
export async function grantItem(ctx: AuctionCtx, input: { itemId: string; holder: string; account: string; actor: string; now: number }): Promise<Record<string, unknown>> {
  const item = auctionGetItem(ctx, input.itemId);
  if (!item || item.mode !== 'redeem') throw new Error('只能發放兌換制的福利品');
  if (item.stock <= 0) throw new Error('這件已經沒有庫存');
  const order: AuctionOrder = {
    id: crypto.randomUUID(), item_id: item.id, holder: input.holder, account: input.account, email: input.account.includes('@') ? input.account : '', code: newRedeemCode(), price: 0,
    status: 'pending', created_at: input.now, redeem_until: input.now + item.redeem_days * 86_400_000, redeemed_at: 0, redeemed_by: '', mail_status: '', note: GRANT_NOTE
  };
  ctx.sql.exec(`INSERT INTO auction_orders(id, item_id, holder, account, email, code, price, status, created_at, redeem_until, mail_status, note) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, '', ?)`,
    order.id, order.item_id, order.holder, order.account, order.email, order.code, 0, order.created_at, order.redeem_until, GRANT_NOTE);
  ctx.sql.exec("UPDATE auction_items SET stock = stock - 1, updated_at = ?, status = CASE WHEN stock - 1 <= 0 THEN 'ended' ELSE status END, end_at = CASE WHEN stock - 1 <= 0 THEN ? ELSE end_at END WHERE id = ?", input.now, input.now, item.id);
  await sendWinMail(ctx, order, item);
  return { ok: true, code: order.code };
}
