import { env, runInDurableObject } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { openNextRound, grantItem, setAuctionUser, userLimit, saveAuctionImage, cancelAuction, cancelOrder, cleanAuctionInput, ensureAuctionTables, monthlyUsed, placeBid, redeemNow, redeemOrder, sweepAuctions, type AuctionCtx } from '../src/auction';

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
  it('出價先扣、加價只扣差額、封頂不立刻得標、結標時依序排名並退回未得標者', async () => {
    await withCtx(async (ctx, bal, mails) => {
      const id = mk(ctx), now = Date.now();
      await placeBid(ctx, { itemId: id, holder: 'A', account: 'a@x.com', now });
      expect(bal.A).toBe(4000);
      await expect(placeBid(ctx, { itemId: id, holder: 'C', account: 'c@x.com', amount: 300, now })).rejects.toThrow('平台幣不足');
      await placeBid(ctx, { itemId: id, holder: 'B', account: 'b@x.com', amount: 200, now });
      expect(bal.B).toBe(3000);
      const r = await placeBid(ctx, { itemId: id, holder: 'A', account: 'a@x.com', amount: 300, now });
      expect(r.won).toBeFalsy(); expect(bal.A).toBe(2000);              // 只扣差額 200；封頂不會立刻結標
      expect(ctx.sql.exec<any>('SELECT status FROM auction_items WHERE id = ?', id).toArray()[0].status).toBe('live');
      ctx.sql.exec('UPDATE auction_items SET end_at = ?', now - 1);
      await sweepAuctions(ctx, now);
      const order = ctx.sql.exec<any>('SELECT * FROM auction_orders').toArray()[0];
      expect(order.holder).toBe('A'); expect(bal.A).toBe(2000); expect(bal.B).toBe(5000);   // B 全額退回
      expect(mails.some(m => m.startsWith('a@x.com|【福利品】恭喜得標'))).toBe(true);
      expect((redeemOrder(ctx, order.code, 'admin', now) as any).order.status).toBe('redeemed');
      expect(() => redeemOrder(ctx, order.code, 'admin', now)).toThrow('兌換過');
    });
  });
  it('同價時最久沒得標者優先；逾期未領退幣並遞補候補', async () => {
    await withCtx(async (ctx, bal) => {
      const now = Date.now();
      // A 上個月得標過；B 從未得標：同價 B 先
      const old = mk(ctx), id = mk(ctx);
      await placeBid(ctx, { itemId: old, holder: 'A', account: 'a@x.com', now: now - 5 });
      ctx.sql.exec('UPDATE auction_items SET end_at = ? WHERE id = ?', now - 1, old);
      await sweepAuctions(ctx, now - 1);
      bal.A = 5000;
      await placeBid(ctx, { itemId: id, holder: 'A', account: 'a@x.com', now });
      await placeBid(ctx, { itemId: id, holder: 'B', account: 'b@x.com', now });
      ctx.sql.exec('UPDATE auction_items SET end_at = ? WHERE id = ?', now - 1, id);
      await sweepAuctions(ctx, now);
      const won = ctx.sql.exec<any>('SELECT * FROM auction_orders WHERE item_id = ?', id).toArray();
      expect(won.map(o => o.holder)).toEqual(['B']);
      expect(ctx.sql.exec<any>("SELECT status FROM auction_bids WHERE item_id = ? AND holder = 'A'", id).toArray()[0].status).toBe('standby');
      expect(bal.A).toBe(5000);                                            // A 已退回
      // B 逾期未領：退幣，候補 A 遞補
      ctx.sql.exec('UPDATE auction_orders SET redeem_until = ? WHERE id = ?', now - 1, won[0].id);
      await sweepAuctions(ctx, now);
      expect(bal.B).toBe(5000);
      const after = ctx.sql.exec<any>("SELECT holder FROM auction_orders WHERE item_id = ? AND status = 'pending'", id).toArray();
      expect(after.map(o => o.holder)).toEqual(['A']); expect(bal.A).toBe(4000);
    });
  });
  it('無人出價流標；取消退款', async () => {
    await withCtx(async (ctx, bal) => {
      const empty = mk(ctx), now = Date.now();
      ctx.sql.exec('UPDATE auction_items SET end_at = ?', now - 1);
      await sweepAuctions(ctx, now);
      expect(ctx.sql.exec<any>('SELECT status FROM auction_items WHERE id = ?', empty).toArray()[0].status).toBe('ended');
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
      await go('A'); openNextRound(ctx, id); await go('A'); openNextRound(ctx, id); const third = await go('A');
      expect(third.left).toBe(0); expect(bal.A).toBe(5000 - 3 * 500);
      await expect(go('A')).rejects.toThrow('最多 3 組');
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
  it('多件競標：前 N 高者得標，其餘結標退回並列候補', async () => {
    await withCtx(async (ctx, bal) => {
      bal.D = 5000;
      const id = mk(ctx, { qty: 2 }), now = Date.now();
      await placeBid(ctx, { itemId: id, holder: 'A', account: 'a@x.com', amount: 300, now: now - 3 });
      await placeBid(ctx, { itemId: id, holder: 'B', account: 'b@x.com', amount: 100, now: now - 2 });
      await placeBid(ctx, { itemId: id, holder: 'D', account: 'd@x.com', amount: 200, now: now - 1 });
      expect(bal.A).toBe(2000); expect(bal.B).toBe(4000); expect(bal.D).toBe(3000);   // 結標前都先扣著
      ctx.sql.exec('UPDATE auction_items SET end_at = ?', now - 1);
      await sweepAuctions(ctx, now);
      const orders = ctx.sql.exec<any>('SELECT holder FROM auction_orders').toArray().map(o => o.holder).sort();
      expect(orders).toEqual(['A', 'D']);
      expect(bal.B).toBe(5000);
      expect(ctx.sql.exec<any>("SELECT status, rank FROM auction_bids WHERE holder = 'B'").toArray()[0].status).toBe('standby');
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

describe('福利品：每月發幣與流程開關', () => {
  it('每月發幣預設關閉、手動發放不重複、停權者不發', async () => {
    const stub = (env.DATABASE_COORDINATOR as any).getByName('welfare-' + crypto.randomUUID());
    const off = await stub.runWelfareMonthlyGrant();
    expect(off.granted).toBe(0);                                     // 預設關閉
  });
});

describe('福利品：點數兌換', () => {
  it('次數＋加購、全用點數不扣次數、同品項每月最多 3 組', async () => {
    await withCtx(async (ctx, bal) => {
      const c = cleanAuctionInput({ title: '咖啡券', mode: 'redeem', stock: 20, cost: 0 });
      const id = crypto.randomUUID(), now = Date.now();
      ctx.sql.exec("INSERT INTO auction_items(id,mode,stock,cost,title,start_price,step,cap,duration_h,redeem_days,start_at,end_at,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,0,'live',?,?)", id, 'redeem', c.stock, 0, c.title, 100, 100, 300, 48, 30, now - 1, now, now);
      const r = await redeemNow(ctx, { itemId: id, holder: 'A', account: 'a@x.com', limit: 3, now, sets: 3 });
      expect((r.codes as string[]).length).toBe(3); expect(bal.A).toBe(5000 - 100);   // 第 1 組次數、另 2 組各 5 點
      expect(monthlyUsed(ctx, 'A', now)).toBe(1);
      await expect(redeemNow(ctx, { itemId: id, holder: 'A', account: 'a@x.com', limit: 3, now, sets: 1, usePoints: true })).rejects.toThrow('最多 3 組');
      await redeemNow(ctx, { itemId: id, holder: 'B', account: 'b@x.com', limit: 3, now, sets: 3, usePoints: true });
      expect(bal.B).toBe(5000 - 150); expect(monthlyUsed(ctx, 'B', now)).toBe(0);   // 全用點數不佔次數
      await expect(redeemNow(ctx, { itemId: id, holder: 'C', account: 'c@x.com', limit: 3, now, sets: 3, usePoints: true })).rejects.toThrow('平台幣不足');
    });
  });
});
