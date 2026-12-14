import { env, runInDurableObject } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { grantItem, setAuctionUser, userLimit, saveAuctionImage, cancelAuction, cancelOrder, cleanAuctionInput, ensureAuctionTables, monthlyUsed, placeBid, redeemNow, redeemOrder, sweepAuctions, type AuctionCtx } from '../src/auction';

async function withCtx(run: (ctx: AuctionCtx, bal: Record<string, number>, mails: string[]) => Promise<void>) {
  const stub = (env.MINIGAME_BOARD as any).getByName('auction-' + crypto.randomUUID());
  await runInDurableObject(stub, async (_i: unknown, state: DurableObjectState) => {
    ensureAuctionTables(state.storage.sql);
    const bal: Record<string, number> = { A: 5000, B: 5000, C: 100 };   // 十分之一點
    const mails: string[] = [];
    const ctx: AuctionCtx = {
      sql: state.storage.sql, balance: h => bal[h] || 0,
      append: async (inputs, precheck, extra) => { precheck?.(); for (const i of inputs) bal[i.holder] = (bal[i.holder] || 0) + i.amount; extra?.(); },
      mail: async (to, subject) => { mails.push(`${to}|${subject}`); return 'sent'; }
    };
    await run(ctx, bal, mails);
  });
}
const mk = (ctx: AuctionCtx, over: Record<string, unknown> = {}) => {
  const c = cleanAuctionInput({ title: '保溫杯', ...over });
  const id = crypto.randomUUID(), now = Date.now();
  ctx.sql.exec("INSERT INTO auction_items(id,qty,title,start_price,step,cap,duration_h,redeem_days,start_at,end_at,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,'live',?,?)", id, c.qty, c.title, c.start_price, c.step, c.cap, c.duration_h, c.redeem_days, now - 1000, now + 3_600_000, now, now);
  return id;
};

describe('福利品競標', () => {
  it('設定驗證：封頂價要對得上階梯', () => {
    expect(cleanAuctionInput({ title: '杯子' })).toMatchObject({ start_price: 100, step: 100, cap: 300, duration_h: 48 });
    expect(() => cleanAuctionInput({ title: '杯子', cap: 250 })).toThrow();
    expect(() => cleanAuctionInput({ title: '杯' })).toThrow();
  });
  it('出價託管、超標退回、封頂立刻得標並產生兌換碼', async () => {
    await withCtx(async (ctx, bal, mails) => {
      const id = mk(ctx), now = Date.now();
      await placeBid(ctx, { itemId: id, holder: 'A', account: 'a@x.com', now });
      expect(bal.A).toBe(4000);
      await expect(placeBid(ctx, { itemId: id, holder: 'A', account: 'a@x.com', now })).rejects.toThrow('最高出價者');
      await expect(placeBid(ctx, { itemId: id, holder: 'C', account: 'c@x.com', now })).rejects.toThrow('平台幣不足');
      await placeBid(ctx, { itemId: id, holder: 'B', account: 'b@x.com', now });
      expect(bal.A).toBe(5000); expect(bal.B).toBe(3000);
      const r = await placeBid(ctx, { itemId: id, holder: 'A', account: 'a@x.com', amount: 300, now });
      expect(r.won).toBe(true); expect(String(r.code)).toHaveLength(8);
      expect(bal.A).toBe(2000); expect(bal.B).toBe(5000);
      await expect(placeBid(ctx, { itemId: id, holder: 'B', account: 'b@x.com', now })).rejects.toThrow('結標');
      expect(mails.some(m => m.startsWith('a@x.com|【福利品】恭喜得標'))).toBe(true);
      expect(mails.some(m => m.startsWith('b@x.com|【福利品】你被超標'))).toBe(true);
      const code = String(r.code);
      expect((redeemOrder(ctx, code, 'admin', now) as any).order.status).toBe('redeemed');
      expect(() => redeemOrder(ctx, code, 'admin', now)).toThrow('兌換過');
    });
  });
  it('時間到自動結標；無人出價流標；取消退款', async () => {
    await withCtx(async (ctx, bal) => {
      const id = mk(ctx), empty = mk(ctx), now = Date.now();
      await placeBid(ctx, { itemId: id, holder: 'B', account: 'b@x.com', now });
      ctx.sql.exec('UPDATE auction_items SET end_at = ?', now - 1);
      expect((await sweepAuctions(ctx, now)).ended).toBe(2);
      const order = ctx.sql.exec<any>('SELECT * FROM auction_orders').toArray()[0];
      expect(order.holder).toBe('B'); expect(bal.B).toBe(4000);
      expect(ctx.sql.exec<any>('SELECT status FROM auction_items WHERE id = ?', empty).toArray()[0].status).toBe('ended');
      await cancelOrder(ctx, order.id, 'admin', '品項已無庫存', now);
      expect(bal.B).toBe(5000);
      expect(() => redeemOrder(ctx, order.code, 'admin', now)).toThrow('已取消');
    });
    await withCtx(async (ctx, bal) => {
      const id = mk(ctx), now = Date.now();
      await placeBid(ctx, { itemId: id, holder: 'A', account: 'a@x.com', now });
      await cancelAuction(ctx, id, 'admin', now);
      expect(bal.A).toBe(5000);
    });
  });
  it('兌換制：每人每月 3 次、庫存用完下架、取消後次數與庫存回復、點數不足擋下', async () => {
    await withCtx(async (ctx, bal, mails) => {
      const c = cleanAuctionInput({ title: '咖啡券', mode: 'redeem', stock: 4, cost: 50 });
      const id = crypto.randomUUID(), now = Date.now();
      ctx.sql.exec("INSERT INTO auction_items(id,mode,stock,cost,title,start_price,step,cap,duration_h,redeem_days,start_at,end_at,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,0,'live',?,?)", id, 'redeem', c.stock, c.cost, c.title, 100, 100, 300, 48, 30, now - 1, now, now);
      const go = (holder: string) => redeemNow(ctx, { itemId: id, holder, account: holder.toLowerCase() + '@x.com', limit: 3, now });
      await go('A'); await go('A'); const third = await go('A');
      expect(third.left).toBe(0); expect(bal.A).toBe(5000 - 3 * 500);
      await expect(go('A')).rejects.toThrow('本月 3 次');
      await expect(go('C')).rejects.toThrow('平台幣不足');
      await go('B');                                   // 庫存最後一件
      await expect(go('B')).rejects.toThrow('兌換完');
      expect(ctx.sql.exec<any>('SELECT status FROM auction_items WHERE id = ?', id).toArray()[0].status).toBe('ended');
      expect(mails.some(m => m.includes('兌換成功'))).toBe(true);
      const o = ctx.sql.exec<any>("SELECT * FROM auction_orders WHERE holder = 'A' LIMIT 1").toArray()[0];
      await cancelOrder(ctx, o.id, 'admin', '測試取消', now);
      expect(bal.A).toBe(5000 - 2 * 500);
      expect(ctx.sql.exec<any>('SELECT status, stock FROM auction_items WHERE id = ?', id).toArray()[0]).toMatchObject({ status: 'live', stock: 1 });
      await go('A');                                   // 次數回復後可再兌換
    });
  });
  it('照片上傳：只收圖片、過大擋下、品項可用 img: 參照', async () => {
    await withCtx(async ctx => {
      const ok = saveAuctionImage(ctx.sql, 'data:image/jpeg;base64,/9j/4AAQSkZJRg==', 'admin', Date.now());
      expect(ok).toMatch(/^img:[0-9a-f-]{36}$/);
      expect(ctx.sql.exec<any>('SELECT mime FROM auction_images').toArray()[0].mime).toBe('image/jpeg');
      expect(() => saveAuctionImage(ctx.sql, 'data:text/html;base64,PGI+', 'a', 1)).toThrow('只支援');
      expect(() => saveAuctionImage(ctx.sql, 'data:image/png;base64,' + 'A'.repeat(1_300_000), 'a', 1)).toThrow('太大');
      expect(cleanAuctionInput({ title: '杯子', image: ok }).image).toBe(ok);
      expect(() => cleanAuctionInput({ title: '杯子', image: 'javascript:alert(1)' })).toThrow();
    });
  });
  it('多件競標：前 N 高者得標、榜滿要高一階才擠得進去、被擠出退款、封頂立刻得標一件', async () => {
    await withCtx(async (ctx, bal, mails) => {
      bal.D = 5000;
      const id = mk(ctx, { qty: 2 }), now = Date.now();
      await placeBid(ctx, { itemId: id, holder: 'A', account: 'a@x.com', now: now - 3 });
      await placeBid(ctx, { itemId: id, holder: 'B', account: 'b@x.com', now: now - 2 });
      expect(bal.A).toBe(4000); expect(bal.B).toBe(4000);
      await expect(placeBid(ctx, { itemId: id, holder: 'D', account: 'd@x.com', amount: 100, now })).rejects.toThrow('至少要 200');
      await placeBid(ctx, { itemId: id, holder: 'D', account: 'd@x.com', amount: 200, now: now - 1 });
      expect(bal.D).toBe(3000); expect(bal.B).toBe(5000);                // 同價者中後出價的 B 被擠出並退款
      expect(mails.some(m => m.startsWith('b@x.com|【福利品】你被超標'))).toBe(true);
      const up = await placeBid(ctx, { itemId: id, holder: 'A', account: 'a@x.com', amount: 300, now });   // 已在榜上加價到封頂：立刻得標一件
      expect(up.won).toBe(true); expect(bal.A).toBe(2000);               // 原 100 先退回、再扣 300
      expect((up.item as any).slotsLeft).toBe(1);
      ctx.sql.exec('UPDATE auction_items SET end_at = ?', now - 1);
      await sweepAuctions(ctx, now);
      const orders = ctx.sql.exec<any>('SELECT holder FROM auction_orders ORDER BY created_at').toArray().map(o => o.holder).sort();
      expect(orders).toEqual(['A', 'D']);                                // 兩件：A（封頂）、D（結標時榜上最高）
      expect(bal.D).toBe(3000);
    });
    await withCtx(async (ctx, bal) => {
      const id = mk(ctx, { qty: 2 }), now = Date.now();
      await placeBid(ctx, { itemId: id, holder: 'A', account: 'a@x.com', now: now - 2 });
      await placeBid(ctx, { itemId: id, holder: 'B', account: 'b@x.com', amount: 300, now: now - 1 });
      await placeBid(ctx, { itemId: id, holder: 'C', account: 'c@x.com', amount: 100, now }).catch(() => 0);
      const r = await placeBid(ctx, { itemId: id, holder: 'A', account: 'a@x.com', amount: 300, now });
      expect(r.won).toBe(true);                                          // 名額用完，提早結束
      expect(ctx.sql.exec<any>('SELECT status FROM auction_items WHERE id = ?', id).toArray()[0].status).toBe('ended');
      expect(bal.A).toBe(2000); expect(bal.B).toBe(2000);
    });
  });
  it('帳號管理：個人額度覆寫、本月加贈、停權擋下出價與兌換、手動發放不佔次數', async () => {
    await withCtx(async (ctx, bal) => {
      const now = Date.now();
      expect(userLimit(ctx, 'A', 3, now)).toBe(3);
      setAuctionUser(ctx, { holder: 'A', limit: 5, bonus: 2, blocked: false, note: '', actor: 'admin', now });
      expect(userLimit(ctx, 'A', 3, now)).toBe(7);
      expect(userLimit(ctx, 'A', 3, now + 40 * 86_400_000)).toBe(5);       // 加贈只在當月有效
      setAuctionUser(ctx, { holder: 'B', limit: null, bonus: -5, blocked: false, note: '', actor: 'admin', now });
      expect(userLimit(ctx, 'B', 3, now)).toBe(0);                         // 不會變負數
      expect(() => setAuctionUser(ctx, { holder: 'B', limit: null, bonus: 0, blocked: true, note: '', actor: 'admin', now })).toThrow('原因');
      setAuctionUser(ctx, { holder: 'B', limit: null, bonus: 0, blocked: true, note: '違規轉售', actor: 'admin', now });
      const bidItem = mk(ctx);
      await expect(placeBid(ctx, { itemId: bidItem, holder: 'B', account: 'b@x.com', now })).rejects.toThrow('已被暫停');
      const c = cleanAuctionInput({ title: '咖啡券', mode: 'redeem', stock: 3, cost: 50 });
      const rid = crypto.randomUUID();
      ctx.sql.exec("INSERT INTO auction_items(id,mode,stock,cost,title,start_price,step,cap,duration_h,redeem_days,start_at,end_at,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,0,'live',?,?)", rid, 'redeem', c.stock, c.cost, c.title, 100, 100, 300, 48, 30, now - 1, now, now);
      await expect(redeemNow(ctx, { itemId: rid, holder: 'B', account: 'b@x.com', limit: 3, now })).rejects.toThrow('已被暫停');
      await grantItem(ctx, { itemId: rid, holder: 'B', account: 'b@x.com', actor: 'admin', now });   // 管理者發放不受停權、不收費、不佔次數
      expect(bal.B).toBe(5000);
      expect(monthlyUsed(ctx, 'B', now)).toBe(0);
      expect(ctx.sql.exec<any>('SELECT stock FROM auction_items WHERE id = ?', rid).toArray()[0].stock).toBe(2);
    });
  });
});
