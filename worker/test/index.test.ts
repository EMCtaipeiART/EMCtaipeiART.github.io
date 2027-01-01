import { goldFor, grantGold, readWallet } from '../src/game-gold';
import { env } from 'cloudflare:workers';
import { reset, runInDurableObject, SELF } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_CUSTOMER_NAMES, emptyDatabase } from '../../backend/schema.mjs';
import { plazaSceneAt, pixelOfficeMergeStreak, pixelOfficeBusyMeetingNow, pixelOfficeCalendarEventState, pixelOfficeMeetingRoomOf, pixelOfficeOfflineStatus, pixelOfficeStaffStatus, pixelOfficeIsWorkday, setPixelAllWorkUntil } from '../src/database-coordinator';
import { pruneIdempotency } from '../src/model';
import type { DatabaseCoordinator } from '../src/database-coordinator';
import { hasRowCapability, matchesCustomerEditRule, normalizeDepartmentName, normalizeSettingsDepartments } from '../src/model';
import type { DatabaseSnapshot, SessionRecord } from '../src/types';

const ORIGIN = 'https://emctaipeiart.github.io';

function toBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeBase64UrlText(value: string): string {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
  return new TextDecoder('utf-8').decode(bytes);
}

function testDatabase(): DatabaseSnapshot {
  const database = emptyDatabase() as DatabaseSnapshot;
  database.revision = 7;
  database.source = { type: 'test' };
  database.tables['設定'].rows.push({
    '部門': '管理者',
    '組別': '管理者',
    '名字': 'Machi',
    '顯示名': 'Machi',
    '帳號': 'machi.chen@emctaipei.com'
  });
  // 刻意留空的部門／組別，跟正式資料一致：管理者權限必須由 SHORTCUT_ADMIN_ACCOUNT 授權，不能靠這兩個欄位。
  database.tables['設定'].rows.push({
    '部門': '',
    '組別': '',
    '名字': '管理員',
    '顯示名': '管理員',
    '帳號': 'admin@emctaipei.com'
  });
  database.tables['設定'].rows.push({
    '部門': '測試組',
    '組別': '測試專員',
    '名字': '測試使用者',
    '顯示名': '測試使用者',
    '帳號': 'test.user@emctaipei.com'
  });
  database.tables.database.rows.push({
    '案件編號': '26080001',
    '月份': '8月',
    '客戶別': '測試客戶',
    '專案名稱': 'Worker 測試案件',
    '狀態': '未開始'
  });
  return database;
}

async function seedDatabase(): Promise<void> {
  const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
  await runInDurableObject(stub, async (_instance, state) => {
    const database = testDatabase();
    state.storage.sql.exec(
      `INSERT INTO database_state(id, json, github_sha, updated_at)
       VALUES (?, ?, ?, ?)`,
      'primary', JSON.stringify(database), 'test-file-sha', new Date().toISOString()
    );
  });
}

async function seedCalendarToken(scopes = 'https://www.googleapis.com/auth/calendar.freebusy'): Promise<void> {
  const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
  await runInDurableObject(stub, async (_instance, state) => {
    state.storage.sql.exec(
      `INSERT INTO gmail_tokens(account, refresh_token, access_token, access_token_expires_at, gmail_address, scopes, connected_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      'machi.chen@emctaipei.com', 'refresh', 'access-token', Date.now() + 3_600_000,
      'machi.chen@emctaipei.com', scopes, new Date().toISOString(), new Date().toISOString()
    );
  });
}

/** 讓 freeBusy 回傳指定的忙碌時段。keys 是信箱，值是 [開始, 結束] 的毫秒。 */
function mockFreeBusy(busyByEmail: Record<string, [number, number][] | { errors: unknown[] }>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input: RequestInfo | URL) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.includes('oauth2.googleapis.com/token')) {
      return new Response(JSON.stringify({ access_token: 'fresh', expires_in: 3600 }), { status: 200 });
    }
    if (url.includes('calendar/v3/freeBusy')) {
      const calendars: Record<string, unknown> = {};
      for (const [email, value] of Object.entries(busyByEmail)) {
        calendars[email] = Array.isArray(value)
          ? { busy: value.map(([start, end]) => ({ start: new Date(start).toISOString(), end: new Date(end).toISOString() })) }
          : value;
      }
      return new Response(JSON.stringify({ calendars }), { status: 200 });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
}

/** 同時模擬 freeBusy 與 Events:list。事件詳細資料讀不到時，正式程式應只針對該人退回 freeBusy。 */
function mockCalendarApi(
  busyByEmail: Record<string, [number, number][] | { errors: unknown[] }>,
  eventsByEmail: Record<string, Record<string, unknown>[] | { status: number; message?: string }>
) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input: RequestInfo | URL) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.includes('oauth2.googleapis.com/token')) {
      return new Response(JSON.stringify({ access_token: 'fresh', expires_in: 3600 }), { status: 200 });
    }
    if (url.includes('calendar/v3/freeBusy')) {
      const calendars: Record<string, unknown> = {};
      for (const [email, value] of Object.entries(busyByEmail)) {
        calendars[email] = Array.isArray(value)
          ? { busy: value.map(([start, end]) => ({ start: new Date(start).toISOString(), end: new Date(end).toISOString() })) }
          : value;
      }
      return new Response(JSON.stringify({ calendars }), { status: 200 });
    }
    const match = /\/calendar\/v3\/calendars\/([^/]+)\/events/.exec(url);
    if (match) {
      const email = decodeURIComponent(match[1]);
      const value = eventsByEmail[email] || [];
      if (!Array.isArray(value)) {
        return new Response(JSON.stringify({ error: { message: value.message || 'calendar details unavailable' } }), { status: value.status });
      }
      return new Response(JSON.stringify({ items: value }), { status: 200 });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
}

async function runCalendarSync(nowMs: number): Promise<Record<string, unknown>> {
  const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
  return await runInDurableObject(stub, async instance => await instance.runPixelOfficeCalendarSync(nowMs)) as Record<string, unknown>;
}

async function statusOfPerson(name: string): Promise<{ status?: unknown; statusSource?: unknown }> {
  const people = (await api({ action: 'pixelOfficeState' })).people as Record<string, unknown>[];
  return (people.find(person => person.name === name) || {}) as { status?: unknown; statusSource?: unknown };
}

async function seedAccountPermission(account: string, role: string, capabilities: string[]): Promise<void> {
  const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
  await runInDurableObject(stub, async (_instance, state) => {
    const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
    const database = JSON.parse(stored.json) as DatabaseSnapshot;
    database.tables['帳號權限'].rows.push({
      '帳號': account, '角色範本': role, '狀態': '啟用',
      '頁面權限': JSON.stringify(['request']), '功能權限': JSON.stringify(capabilities)
    });
    state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
  });
}

async function seedCustomerOwner(customerName: string, account: string): Promise<void> {
  const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
  await runInDurableObject(stub, async (_instance, state) => {
    const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
    const database = JSON.parse(stored.json) as DatabaseSnapshot;
    let row = database.tables['客戶別'].rows.find(item => item['客戶別'] === customerName);
    if (!row) {
      row = { '客戶別': customerName, '專案負責人': '[]', '設計負責人': '[]', '部門組別': '[]', '更新時間': '', '更新者': '' };
      database.tables['客戶別'].rows.push(row);
    }
    const owners = JSON.parse(String(row['專案負責人'] || '[]')) as string[];
    if (!owners.includes(account)) owners.push(account);
    row['專案負責人'] = JSON.stringify(owners);
    state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
  });
}

/** 補一筆新的案件到測試資料庫——testDatabase() 預設只有 26080001 一筆，bindExistingThread 需要「一個
 * 存在、但還沒有 Gmail信件串ID」的案件才能測試手動貼 Message-ID 這條路徑（26080001 在同一支測試裡
 * 前面已經被綁定過，不能重複使用）。 */
async function seedCase(caseId: string, extra: Record<string, unknown> = {}): Promise<void> {
  const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
  await runInDurableObject(stub, async (_instance, state) => {
    const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
    const database = JSON.parse(stored.json) as DatabaseSnapshot;
    if (!database.tables.database.rows.some(row => row['案件編號'] === caseId)) {
      database.tables.database.rows.push({ '案件編號': caseId, '月份': '8月', '客戶別': '測試客戶', '專案名稱': `測試案件 ${caseId}`, '狀態': '未開始', ...extra });
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    }
  });
}

async function sha256Base64UrlForTest(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  const bytes = new Uint8Array(digest);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

/** 直接在 sessions 表插入一筆有效 session，模擬「這個帳號已經登入」——不需要這個帳號在「設定」／「帳號權限」
 * 表裡有任何資料，因為 Gmail 信件串查看/回覆的權限依據現在是信件內容本身（見 accountIsGmailThreadParticipant），
 * 不是角色權限，用這個 helper 可以直接測試任意 email 帳號、不用另外走一次完整的登入流程。 */
async function seedSession(account: string, user = account): Promise<string> {
  const token = `test-session-${crypto.randomUUID()}`;
  const tokenHash = await sha256Base64UrlForTest(token);
  const expiresAt = Date.now() + 60 * 60 * 1000;
  const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
  await runInDurableObject(stub, async (_instance, state) => {
    const payload = JSON.stringify({ user, account, provider: 'google', expiresAt });
    state.storage.sql.exec('INSERT INTO sessions(token_hash, payload, expires_at) VALUES (?, ?, ?)', tokenHash, payload, expiresAt);
  });
  return token;
}

/** 直接在 DO 的 gmail_tokens 表插入一筆已連接的 Gmail 帳號，讓 getValidGmailAccessToken() 不用重跑一次
 * 完整的 OAuth connect 流程就能拿到可用的 access token——排程寄信/回信的測試大多要模擬「這個帳號已經連過
 * Gmail」這個前提，用這個 helper 一次到位，跟既有測試（見 gmail_tokens 直接 INSERT 的既有案例）同一套做法。 */
async function seedGmailTokens(account: string, accessToken: string, gmailAddress = `${account.split('@')[0]}@gmail.example`, scopes = 'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.compose'): Promise<void> {
  const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
  await runInDurableObject(stub, async (_instance, state) => {
    state.storage.sql.exec(
      `INSERT INTO gmail_tokens(account, refresh_token, access_token, access_token_expires_at, gmail_address, scopes, connected_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      account, `refresh-${account}`, accessToken, Date.now() + 3600 * 1000, gmailAddress, scopes, new Date().toISOString(), new Date().toISOString()
    );
  });
}

async function api(payload: Record<string, unknown>, token = ''): Promise<Record<string, unknown>> {
  const response = await SELF.fetch('https://worker.test/api', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: ORIGIN,
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify(payload)
  });
  expect(response.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
  return response.json() as Promise<Record<string, unknown>>;
}

async function login(): Promise<string> {
  const result = await api({
    action: 'login',
    account: 'machi.chen@emctaipei.com',
    password: 'test-admin-password'
  });
  expect(result.ok).toBe(true);
  expect(result.provider).toBe('password');
  return String(result.token);
}

beforeEach(async () => {
  await reset();
  await seedDatabase();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Machi Design API Worker', () => {
  it('accepts Gmail editor payloads larger than the old 2 MiB ceiling', async () => {
    const result = await api({ action: 'ping', padding: 'x'.repeat(2 * 1024 * 1024 + 1024) });
    expect(result).toMatchObject({ ok: true, action: 'ping' });
  });

  it('returns the latest enabled system announcement without requiring login', async () => {
    const result = await api({ action: 'getSystemAnnouncement' });
    expect(result.ok).toBe(true);
    expect(result.action).toBe('getSystemAnnouncement');
    expect(result.announcement).toMatchObject({ version: 'v4.7' });
    const content = String((result.announcement as Record<string, unknown>)?.content || '');
    expect(content).toContain('Gmail');
    expect(content).not.toMatch(/[📢🎉✉📝💬🖼👥⚙🔔🚀]/u);
  });

  it('records one read receipt per signed-in account for each announcement', async () => {
    const token = await login();
    const githubPut = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'announcement-read-file-sha' }, commit: { sha: 'announcement-read-commit-sha' } });
    });
    const first = await api({ action: 'markSystemAnnouncementRead', version: 'v4.7', account: 'spoofed@emctaipei.com' }, token);
    const repeated = await api({ action: 'markSystemAnnouncementRead', version: 'v4.7' }, token);
    expect(first).toMatchObject({ ok: true, action: 'markSystemAnnouncementRead', version: 'v4.7', readCount: 1 });
    expect(repeated).toMatchObject({ ok: true, readCount: 1, unchanged: true });
    const rows = await api({ action: 'adminTableRows', table: '系統公告欄' }, token);
    const records = JSON.parse(String((rows.rows as Array<Record<string, unknown>>)[0]['已讀紀錄'])) as Array<Record<string, unknown>>;
    expect(records).toEqual([expect.objectContaining({ account: 'machi.chen@emctaipei.com', name: 'Machi' })]);
    expect(githubPut).toHaveBeenCalledTimes(1);
  });

  it('resolves customer edit permissions from current department and group membership', () => {
    const database = testDatabase();
    const customer = { '客戶別': '動態權限客戶', '專案負責人': JSON.stringify(['department:測試組']), '設計負責人': '[]', '部門組別': '[]' };
    database.tables['客戶別'].rows.push(customer);
    const row = { '客戶別': '動態權限客戶' };
    const session: SessionRecord = {
      user: '測試使用者', account: 'test.user@emctaipei.com', provider: 'password', expiresAt: Date.now() + 60_000
    };

    expect(hasRowCapability(database, session, 'request.edit', row)).toBe(true);

    customer['專案負責人'] = JSON.stringify(['group:設計測試組']);
    database.tables['設定'].rows.find(item => item['帳號'] === session.account)!['組別'] = '設計測試組';
    expect(hasRowCapability(database, session, 'request.delete', row)).toBe(true);

    // 「設計部」是設計組的上層規則：即使帳號部門是測試員，只要目前組別是平面／影音仍會動態納入。
    customer['專案負責人'] = JSON.stringify(['department:設計部']);
    const settings = database.tables['設定'].rows.find(item => item['帳號'] === session.account)!;
    settings['部門'] = '測試員';
    settings['組別'] = '平面';
    expect(hasRowCapability(database, session, 'request.mail', row)).toBe(true);

    settings['組別'] = '非設計組';
    expect(hasRowCapability(database, session, 'request.mail', row)).toBe(false);
  });

  it('enforces exact-origin CORS and answers health checks', async () => {
    const denied = await SELF.fetch('https://worker.test/api?action=ping', {
      headers: { Origin: 'https://evil.example' }
    });
    expect(denied.status).toBe(403);
    expect(await denied.json()).toMatchObject({ ok: false, error: '不允許的網站來源' });

    const allowed = await SELF.fetch('https://worker.test/api?action=ping', {
      headers: { Origin: ORIGIN }
    });
    expect(allowed.status).toBe(200);
    expect(allowed.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
    expect(await allowed.json()).toMatchObject({ ok: true, storage: 'cloudflare-worker-github-json', revision: 7 });
  });

  it('creates a hashed session and returns the live manager access profile', async () => {
    const token = await login();
    const verified = await api({ action: 'verifyToken' }, token);
    expect(verified).toMatchObject({
      ok: true,
      account: 'machi.chen@emctaipei.com',
      user: 'Machi',
      access: { role: '管理者', status: '啟用' }
    });

    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const stored = await runInDurableObject(stub, async (_instance, state) => ({
      plainTokenRows: state.storage.sql.exec<{ count: number }>(
        'SELECT COUNT(*) AS count FROM sessions WHERE token_hash = ?', token
      ).one().count,
      sessionRows: state.storage.sql.exec<{ count: number }>('SELECT COUNT(*) AS count FROM sessions').one().count,
      migrations: state.storage.sql.exec<{ version: number }>('SELECT version FROM _sql_schema_migrations').toArray()
    }));
    expect(stored.plainTokenRows).toBe(0);
    expect(stored.sessionRows).toBe(1);
    expect(stored.migrations).toEqual([{ version: 1 }, { version: 2 }, { version: 3 }, { version: 4 }, { version: 5 }, { version: 6 }, { version: 7 }, { version: 8 }, { version: 9 }, { version: 10 }, { version: 11 }, { version: 12 }, { version: 13 }, { version: 14 }, { version: 15 }, { version: 16 }, { version: 17 }, { version: 18 }, { version: 19 }, { version: 20 }, { version: 21 }, { version: 22 }, { version: 23 }, { version: 24 }, { version: 25 }]);
  });

  it('rejects removed shortcuts and legacy sessions', async () => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Taipei', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(part => [part.type, part.value]));
    for (const password of ['test', `${parts.month}${parts.day}`]) expect(await api({ action: 'login', password })).toMatchObject({ ok: false });
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    for (const account of ['admin@emctaipei.com', 'test.user@emctaipei.com']) {
      const token = `old-${account}`, hash = await sha256Base64UrlForTest(token), expiresAt = Date.now() + 60000;
      await runInDurableObject(stub, async (_instance, state) => { state.storage.sql.exec('INSERT INTO sessions(token_hash, payload, expires_at) VALUES (?, ?, ?)', hash, JSON.stringify({ user: account, account, provider: 'password', expiresAt }), expiresAt); });
      expect(await api({ action: 'verifyToken' }, token)).toMatchObject({ ok: false });
    }
    const adminToken = await seedSession('admin@emctaipei.com', 'admin');
    expect(await api({ action: 'verifyToken' }, adminToken)).toMatchObject({ ok: true, access: { role: '管理者' } });
    expect(await api({ action: 'login', account: 'machi.chen@emctaipei.com', password: 'test-admin-password' })).toMatchObject({ ok: true });
  });

  it('blocks anonymous admin reads and serves authorized table data', async () => {
    expect(await api({ action: 'adminTables' })).toMatchObject({ ok: false });
    const token = await login();
    const metadata = await api({ action: 'adminTables' }, token);
    expect(metadata).toMatchObject({
      ok: true,
      revision: 7,
      tables: { database: { primaryKey: '案件編號', rowCount: 1 } }
    });
    const rows = await api({ action: 'adminTableRows', table: 'database', sort: '案件編號', order: 'desc' }, token);
    expect(rows).toMatchObject({ ok: true, total: 1 });
    expect((rows.rows as Array<Record<string, unknown>>)[0]['案件編號']).toBe('26080001');
  });

  it('commits an authorized admin mutation to GitHub and persists the new SHA', async () => {
    const token = await login();
    let requestBody: Record<string, unknown> | null = null;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer test-github-token');
      requestBody = JSON.parse(String(init?.body));
      return Response.json({ content: { sha: 'next-file-sha' }, commit: { sha: 'next-commit-sha' } });
    });

    const inserted = await api({
      action: 'adminTableInsert',
      table: '系統公告欄',
      row: { '公告版本': 'v99', '公告標題': '測試公告', '公告內容': '內容', '是否啟用': '否' }
    }, token);
    expect(inserted).toMatchObject({
      ok: true,
      revision: 8,
      githubCommitSha: 'next-commit-sha',
      changedTables: ['系統公告欄']
    });
    expect(requestBody).toMatchObject({ sha: 'test-file-sha', branch: 'main' });

    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const stored = await runInDurableObject(stub, async (_instance, state) => state.storage.sql.exec<{
      github_sha: string;
      json: string;
    }>('SELECT github_sha, json FROM database_state WHERE id = ?', 'primary').one());
    expect(stored.github_sha).toBe('next-file-sha');
    const database = JSON.parse(stored.json) as DatabaseSnapshot;
    expect(database.revision).toBe(8);
    expect(database.tables['系統公告欄'].rows).toContainEqual(expect.objectContaining({ '公告版本': 'v99' }));
  });

  it('keeps supplement URLs long and never rewrites them into short links', async () => {
    const token = await seedSession('machi.chen@emctaipei.com', 'Machi');
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'supplement-file-sha' }, commit: { sha: 'supplement-commit-sha' } });
    });
    const longUrl = 'https://example.com/brief/with/a/long/path?source=form';
    const created = await api({
      action: 'add', requestId: 'long-supplement-url',
      row: { client: '測試客戶', project: '長網址案件', briefUrl: longUrl, briefNote: '設計簡報' }
    }, token);
    expect(created.ok).toBe(true);
    expect((created.row as Record<string, unknown>).briefUrl).toBe(longUrl);
    const createdId = String((created.row as Record<string, unknown>).id);
    const migrated = await api({
      action: 'update', id: createdId,
      row: { briefUrl: `https://emctaipeiart.github.io/a/${createdId}` },
      writeHeaders: ['設計簡報連結']
    }, token);
    expect((migrated.row as Record<string, unknown>).briefUrl).toBe(longUrl);

    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const database = await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return JSON.parse(stored.json) as DatabaseSnapshot;
    });
    expect(database.tables['補充資料連結'].rows).toContainEqual(expect.objectContaining({ A: longUrl }));

    expect(database.tables['短連結'].rows).toHaveLength(0);
  });

  it('creates, renames, edits, resolves and deletes short links with custom alphanumeric codes', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ content: { sha: 'short-link-file-sha' }, commit: { sha: 'short-link-commit-sha' } }));
    const tester = await seedSession('test.user@emctaipei.com', '測試使用者');
    expect(await api({ action: 'listShortLinks' })).toMatchObject({ ok: false });

    const created = await api({ action: 'createShortLink', url: 'https://example.com/a/very/long/path', name: '夏季素材', code: 'Summer2026', project: '夏季檔期' }, tester);
    expect(created).toMatchObject({ ok: true, link: { code: 'Summer2026', name: '夏季素材', project: '夏季檔期', clicks: 0, url: 'https://example.com/a/very/long/path', canEdit: true } });

    expect(await api({ action: 'createShortLink', url: 'https://example.com/x', code: 'summer2026' }, tester)).toMatchObject({ ok: false });
    expect(await api({ action: 'createShortLink', url: 'https://example.com/x', code: 'ab' }, tester)).toMatchObject({ ok: false });
    expect(await api({ action: 'createShortLink', url: 'https://example.com/x', code: 'bad-code' }, tester)).toMatchObject({ ok: false });
    expect(await api({ action: 'createShortLink', url: 'https://example.com/x', code: 'index' }, tester)).toMatchObject({ ok: false });
    expect(await api({ action: 'createShortLink', url: 'ftp://example.com/x', code: 'okcode' }, tester)).toMatchObject({ ok: false });

    const auto = await api({ action: 'createShortLink', url: 'https://example.com/auto' }, tester);
    expect(String((auto.link as Record<string, unknown>).code)).toMatch(/^[A-Za-z0-9]{6}$/);

    const redirect = await SELF.fetch('https://worker.test/Summer2026', { redirect: 'manual' });
    expect(redirect.status).toBe(302);
    expect(redirect.headers.get('Location')).toBe('https://example.com/a/very/long/path');
    expect(redirect.headers.get('Cache-Control')).toBe('no-store');
    await SELF.fetch('https://worker.test/summer2026', { redirect: 'manual' });
    expect((await SELF.fetch('https://worker.test/nope123', { redirect: 'manual' })).status).toBe(404);

    const updated = await api({ action: 'updateShortLink', code: 'Summer2026', newCode: 'Autumn2026', name: '秋季素材', url: 'https://example.com/new' }, tester);
    expect(updated).toMatchObject({ ok: true, link: { code: 'Autumn2026', name: '秋季素材', url: 'https://example.com/new' } });
    expect(await api({ action: 'resolveShortLink', code: 'Summer2026' })).toMatchObject({ ok: false });
    expect(await api({ action: 'resolveShortLink', code: 'autumn2026' })).toMatchObject({ ok: true, url: 'https://example.com/new' });

    const listed = await api({ action: 'listShortLinks' }, tester);
    expect((listed.links as unknown[]).length).toBe(2);
    expect(listed.links).toContainEqual(expect.objectContaining({ code: 'Autumn2026', project: '夏季檔期', clicks: 2 }));

    const batch = await api({ action: 'createShortLinksBatch', project: '批次專案', visibility: 'all', items: [
      { url: 'https://example.com/b1', name: '第一個' }, { url: 'https://example.com/b2', code: 'Batch2' },
      { url: 'not a url' }, { url: 'https://example.com/b3', code: 'Batch2' }
    ] }, tester);
    expect(batch).toMatchObject({ ok: true });
    expect((batch.created as unknown[]).length).toBe(2);
    expect((batch.failed as Array<{ index: number }>).map(f => f.index)).toEqual([2, 3]);
    expect(await api({ action: 'resolveShortLink', code: 'batch2' })).toMatchObject({ ok: true, url: 'https://example.com/b2' });
    expect(await api({ action: 'createShortLinksBatch', items: [] }, tester)).toMatchObject({ ok: false });
    const bulkDel = await api({ action: 'deleteShortLinks', codes: ['Batch2', 'nonexistent'] }, tester);
    expect(bulkDel).toMatchObject({ ok: true, skipped: [] });
    expect(await api({ action: 'resolveShortLink', code: 'Batch2' })).toMatchObject({ ok: false });
    expect(await api({ action: 'deleteShortLinks', codes: [] }, tester)).toMatchObject({ ok: false });
    // UTM：自動補在目的網址上，目的網址已有的參數不覆蓋
    await api({ action: 'createShortLink', url: 'https://example.com/p?utm_medium=keep&x=1#top', code: 'utmtest', utmSource: 'line', utmMedium: 'social', utmCampaign: 'summer 2026' }, tester);
    const utmResolved = await api({ action: 'resolveShortLink', code: 'utmtest' });
    const utmUrl = new URL(String(utmResolved.url));
    expect(Object.fromEntries(utmUrl.searchParams)).toEqual({ utm_medium: 'keep', x: '1', utm_source: 'line', utm_campaign: 'summer 2026' });
    expect(utmUrl.hash).toBe('#top');
    await api({ action: 'deleteShortLinks', codes: ['utmtest'] }, tester);
    // 中文短碼 + 不重複點擊
    expect(await api({ action: 'createShortLink', url: 'https://example.com/zh', code: '夏季活動' }, tester)).toMatchObject({ ok: true, link: { code: '夏季活動' } });
    expect(await api({ action: 'createShortLink', url: 'https://example.com/zh', code: '夏' }, tester)).toMatchObject({ ok: false });
    expect(await api({ action: 'createShortLink', url: 'https://example.com/zh', code: '夏季-活動' }, tester)).toMatchObject({ ok: false });
    for (const ua of ['UA-A', 'UA-A', 'UA-B']) {
      const r = await SELF.fetch('https://worker.test/' + encodeURIComponent('夏季活動'), { redirect: 'manual', headers: { 'User-Agent': ua, 'CF-Connecting-IP': '1.2.3.4' } });
      expect(r.status).toBe(302);
    }
    const zh = ((await api({ action: 'listShortLinks' }, tester)).links as Array<{ code: string; clicks: number; uniqueClicks: number }>).find(l => l.code === '夏季活動');
    expect(zh).toMatchObject({ clicks: 3, uniqueClicks: 2 });
    // 隱私：沒有組別相同的人，別人（非管理者）看不到；管理者看得到全部。
    const adminList = await api({ action: 'listShortLinks' }, String((await api({ action: 'login', account: 'machi.chen@emctaipei.com', password: 'test-admin-password' })).token));
    expect((adminList.links as unknown[]).length).toBe(4);
    const other = String((await api({ action: 'login', account: 'machi.chen@emctaipei.com', password: 'test-admin-password' })).token);
    expect(await api({ action: 'deleteShortLink', code: 'Autumn2026' }, other)).toMatchObject({ ok: true });
    // 另一個沒有組別、非建立者的帳號：看不到管理者建立的短網址
    const created2 = await api({ action: 'createShortLink', url: 'https://example.com/private', code: 'Private1' }, other);
    expect(created2.ok).toBe(true);
    expect(((await api({ action: 'listShortLinks' }, tester)).links as Array<{ code: string }>).map(l => l.code)).not.toContain('Private1');
    // 可見範圍「全部」：所有登入者都看得到；「僅自己」：連同組也看不到（建立者與管理者除外）
    await api({ action: 'updateShortLink', code: 'Private1', visibility: 'all' }, other);
    expect(((await api({ action: 'listShortLinks' }, tester)).links as Array<{ code: string }>).map(l => l.code)).toContain('Private1');
    await api({ action: 'updateShortLink', code: 'Private1', visibility: 'self' }, other);
    expect(((await api({ action: 'listShortLinks' }, tester)).links as Array<{ code: string }>).map(l => l.code)).not.toContain('Private1');
    expect(await api({ action: 'resolveShortLink', code: 'Private1' })).toMatchObject({ ok: true });
    expect(await api({ action: 'resolveShortLink', code: 'Autumn2026' })).toMatchObject({ ok: false });
  });

  it('saves numbered mail templates and their default through personal settings', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'personal-settings-file-sha' }, commit: { sha: 'personal-settings-commit-sha' } });
    });
    const saved = await api({
      action: 'saveUserSettings',
      settings: {
        displayName: 'Machi Template QA',
        replyTemplates: { '範本 1': '第一筆內容', '範本 2': '第二筆內容' },
        replyTemplateDefault: '範本 2'
      }
    }, token);
    expect(saved).toMatchObject({
      ok: true,
      action: 'saveUserSettings',
      account: 'machi.chen@emctaipei.com',
      settings: {
        displayName: 'Machi Template QA',
        replyTemplates: { '範本 1': '第一筆內容', '範本 2': '第二筆內容' },
        replyTemplateDefault: '範本 2'
      }
    });

    const current = await api({ action: 'getUserSettings' }, token);
    expect(current.settings).toMatchObject({
      replyTemplates: { '範本 1': '第一筆內容', '範本 2': '第二筆內容' },
      replyTemplateDefault: '範本 2'
    });
  });

  it('saves named signature presets and their default through personal settings, independently of reply templates', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'signature-settings-file-sha' }, commit: { sha: 'signature-settings-commit-sha' } });
    });
    const saved = await api({
      action: 'saveUserSettings',
      settings: {
        signaturePresets: { '正常': 'Machi Chen<br>EMC 設計組', '休假': '目前休假中，緊急事項請洽 02-1234-5678' },
        signaturePresetDefault: '休假'
      }
    }, token);
    expect(saved).toMatchObject({
      ok: true,
      action: 'saveUserSettings',
      settings: {
        signaturePresets: { '正常': 'Machi Chen<br>EMC 設計組', '休假': '目前休假中，緊急事項請洽 02-1234-5678' },
        signaturePresetDefault: '休假'
      }
    });

    const current = await api({ action: 'getUserSettings' }, token);
    expect(current.settings).toMatchObject({
      signaturePresets: { '正常': 'Machi Chen<br>EMC 設計組', '休假': '目前休假中，緊急事項請洽 02-1234-5678' },
      signaturePresetDefault: '休假'
    });
    // 指定一個不存在於清單裡的預設值要被忽略、退回清單第一筆，跟既有回信範本同一套防呆規則。
    const invalidDefault = await api({ action: 'saveUserSettings', settings: { signaturePresetDefault: '不存在的名稱' } }, token);
    expect((invalidDefault.settings as Record<string, unknown>).signaturePresetDefault).toBe('正常');
  });

  it('accepts formatted signature content up to 20000 characters (raised from the reply-template limit to fit HTML markup), and silently drops entries beyond it', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'signature-length-file-sha' }, commit: { sha: 'signature-length-commit-sha' } });
    });
    const withinLimit = 'x'.repeat(20000);
    const overLimit = 'y'.repeat(20001);
    const saved = await api({
      action: 'saveUserSettings',
      settings: { signaturePresets: { '正常': withinLimit, '太長': overLimit }, signaturePresetDefault: '正常' }
    }, token);
    const savedPresets = (saved.settings as Record<string, unknown>).signaturePresets as Record<string, string>;
    expect(savedPresets['正常']).toBe(withinLimit);
    expect(savedPresets['太長']).toBeUndefined();
  });

  it('saves account settings and permissions in one GitHub commit', async () => {
    const token = await login();
    const githubPut = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'account-file-sha' }, commit: { sha: 'account-commit-sha' } });
    });
    const account = 'designer.qa@emctaipei.com';
    const saved = await api({
      action: 'adminAccountSave',
      account,
      expectSettingsMissing: true,
      expectPermissionMissing: true,
      settingsRow: {
        '帳號': account,
        '部門': '設計部',
        '組別': '影音',
        '名字': 'Designer QA',
        '顯示名': 'QA Designer',
        '頭像連結': 'https://example.com/avatar.png',
        '頭像大圖連結': 'https://example.com/poster.png',
        '分享音樂': 'https://example.com/music',
        '音樂起始秒數': '8',
        '技能': '影片, 動畫',
        '對話框': '品質確認',
        '新專案輪值': '2',
        '篩選月份': '8月 , 9月',
        '深淺模式': '深色'
      },
      permissionRow: {
        '帳號': account,
        '角色範本': '設計師',
        '狀態': '啟用',
        '頁面權限': JSON.stringify(['request', 'dashboard']),
        '功能權限': JSON.stringify(['request.create', 'profile.edit'])
      }
    }, token);
    expect(saved).toMatchObject({
      ok: true,
      account,
      revision: 8,
      githubCommitSha: 'account-commit-sha',
      changedTables: ['設定', '帳號權限'],
      settingsRow: { '帳號': account, '技能': '影片 , 動畫' },
      permissionRow: { '帳號': account, '角色範本': '設計師' }
    });
    const hiddenProfiles = await api({ action: 'listDesignerProfiles' }, token);
    expect((hiddenProfiles.profiles as Array<Record<string, unknown>>).some(profile => profile.account === account)).toBe(false);
    const designerSaved = await api({
      action: 'adminDesignerSave', account, expectedSettingsRow: saved.settingsRow,
      profile: {
        group: '影音', rotation: 9, avatar: 'https://example.com/avatar.png', poster: 'https://example.com/poster.png',
        musicUrl: 'https://example.com/music', musicStartAt: 5, quote: '影音設計 QA',
        skillMappings: [{ name: '短影音', type: '影音', stage: '後製' }],
        replyTemplates: { '範本 1': '影音剪輯回信內容' }, replyTemplateDefault: '範本 1'
      }
    }, token);
    expect(designerSaved).toMatchObject({
      ok: true, action: 'adminDesignerSave', changedTables: ['設定'],
      settingsRow: { '帳號': account, '設計師顯示': 'v', '技能': '短影音', '回信範本設定': JSON.stringify({ '範本 1': '影音剪輯回信內容' }), '預設回信範本': '範本 1' }
    });
    const activeProfiles = await api({ action: 'listDesignerProfiles' }, token);
    expect((activeProfiles.profiles as Array<Record<string, unknown>>).find(profile => profile.account === account)).toMatchObject({
      name: 'Designer QA', designType: '影音', skillMappings: [{ name: '短影音', type: '影音', stage: '後製' }],
      replyTemplates: { '範本 1': '影音剪輯回信內容' }, replyTemplateDefault: '範本 1'
    });
    expect(githubPut).toHaveBeenCalledTimes(2);

    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const database = await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return JSON.parse(stored.json) as DatabaseSnapshot;
    });
    expect(database.tables['設定'].rows).toContainEqual(expect.objectContaining({ '帳號': account, '對話框': '影音設計 QA', '設計師顯示': 'v' }));
    expect(database.tables['帳號權限'].rows).toContainEqual(expect.objectContaining({ '帳號': account, '角色範本': '設計師' }));
  });

  it('bulk imports accounts from a parsed roster, skips invalid/duplicate rows, and commits once', async () => {
    const token = await login();
    const githubPut = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'bulk-import-file-sha' }, commit: { sha: 'bulk-import-commit-sha' } });
    });
    const imported = await api({
      action: 'adminAccountBulkImport',
      role: '一般使用者',
      employees: [
        { name: '蔡啓泓', department: '凱曜專案部', group: 'Poppy組', account: 'eric.tsai@emctaipei.com' },
        { name: '徐千涵', department: '凱曜管理部', group: '人資行政組', account: 'tina.hsu@emctaipei.com' },
        { name: '外部廠商', account: 'vendor@gmail.com' },
        { name: '', account: 'noname@emctaipei.com' },
        { name: '重複', account: 'Eric.Tsai@emctaipei.com' }
      ]
    }, token);
    expect(imported).toMatchObject({
      ok: true,
      created: ['eric.tsai@emctaipei.com', 'tina.hsu@emctaipei.com'],
      changedTables: ['設定', '帳號權限']
    });
    expect(imported.skipped as Array<Record<string, unknown>>).toHaveLength(3);
    expect(githubPut).toHaveBeenCalledTimes(1);

    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const database = await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return JSON.parse(stored.json) as DatabaseSnapshot;
    });
    expect(database.tables['設定'].rows).toContainEqual(expect.objectContaining({
      '帳號': 'eric.tsai@emctaipei.com', '名字': '蔡啓泓', '顯示名': '蔡啓泓', '部門': '專案部', '組別': 'Poppy組'
    }));
    // 「凱曜」是公司名稱，匯入時去掉前綴：凱曜管理部＝管理部。
    expect(database.tables['設定'].rows).toContainEqual(expect.objectContaining({ '帳號': 'tina.hsu@emctaipei.com', '部門': '管理部' }));
    expect(database.tables['帳號權限'].rows).toContainEqual(expect.objectContaining({
      '帳號': 'eric.tsai@emctaipei.com', '角色範本': '一般使用者', '狀態': '啟用', '登入方式': '公司信箱'
    }));

    // 重新匯入同一個帳號：視為已存在，略過，不會產生新的 GitHub commit。
    const reimported = await api({
      action: 'adminAccountBulkImport',
      employees: [{ name: '蔡啓泓', account: 'eric.tsai@emctaipei.com' }]
    }, token);
    expect(reimported).toMatchObject({ ok: true, created: [] });
    expect(githubPut).toHaveBeenCalledTimes(1);
  });

  it('creates a password-only account without email and logs in with its assigned role', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'local-account-file-sha' }, commit: { sha: 'local-account-commit-sha' } });
    });
    const account = 'local:5f248437-c19c-4efa-9b03-18dce289b882';
    const password = 'qa-designer-2026';
    const saved = await api({
      action: 'adminAccountSave',
      account,
      loginPassword: password,
      expectSettingsMissing: true,
      expectPermissionMissing: true,
      settingsRow: {
        '帳號': account,
        '部門': '測試部',
        '組別': '自訂測試組',
        '名字': '權限測試員',
        '顯示名': '權限測試員'
      },
      permissionRow: {
        '帳號': account,
        '登入方式': '密碼',
        '角色範本': '唯讀',
        '狀態': '啟用',
        '頁面權限': JSON.stringify(['request']),
        '功能權限': JSON.stringify([])
      }
    }, token);
    expect(saved).toMatchObject({
      ok: true,
      account,
      permissionRow: { '登入方式': '密碼', '角色範本': '唯讀' }
    });
    expect(saved.permissionRow).toMatchObject({ _credentialConfigured: true });
    expect((saved.permissionRow as Record<string, unknown>)['密碼雜湊']).toBeUndefined();
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const savedHash = await runInDurableObject(stub, async (_instance, state) => state.storage.sql.exec<{ password_hash: string }>(
      'SELECT password_hash FROM local_password_accounts WHERE account = ?', account
    ).one().password_hash);
    expect(savedHash).toMatch(/^pbkdf2-sha256\$100000\$/);
    expect(savedHash).not.toContain(password);

    const updated = await api({
      action: 'adminAccountSave',
      account,
      settingsRow: {
        ...(saved.settingsRow as Record<string, unknown>),
        '部門': '',
        '組別': '已修改測試組'
      },
      permissionRow: saved.permissionRow,
      expectedSettingsRow: saved.settingsRow,
      expectedPermissionRow: saved.permissionRow
    }, token);
    expect(updated).toMatchObject({
      ok: true,
      settingsRow: { '部門': '', '組別': '已修改測試組' },
      permissionRow: { '登入方式': '密碼', _credentialConfigured: true }
    });

    const signedIn = await api({ action: 'login', password });
    expect(signedIn).toMatchObject({
      ok: true,
      provider: 'password',
      account,
      email: '',
      user: '權限測試員',
      settings: { department: '', group: '已修改測試組' },
      access: { role: '唯讀', status: '啟用' }
    });
    expect(String(signedIn.token)).not.toBe('');

    const deleted = await api({
      action: 'adminAccountDelete',
      account,
      expectedSettingsRow: updated.settingsRow,
      expectedPermissionRow: updated.permissionRow
    }, token);
    expect(deleted).toMatchObject({ ok: true, action: 'adminAccountDelete', account });
    const afterDelete = await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return {
        database: JSON.parse(stored.json) as DatabaseSnapshot,
        credentials: state.storage.sql.exec<{ count: number }>('SELECT COUNT(*) AS count FROM local_password_accounts WHERE account = ?', account).one().count
      };
    });
    expect(afterDelete.database.tables['設定'].rows.some(row => row['帳號'] === account)).toBe(false);
    expect(afterDelete.database.tables['帳號權限'].rows.some(row => row['帳號'] === account)).toBe(false);
    expect(afterDelete.credentials).toBe(0);
    expect(await api({ action: 'login', password })).toMatchObject({ ok: false, error: '帳號或密碼不正確' });
  });

  it('adds, renames and deletes department/group options while synchronizing account values', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: `organization-file-${crypto.randomUUID()}` }, commit: { sha: 'organization-commit' } });
    });
    const renamed = await api({ action: 'adminOrganizationOptionSave', kind: '部門', oldName: '測試組', name: '測試部門' }, token);
    expect(renamed).toMatchObject({ ok: true, kind: '部門', oldName: '測試組', name: '測試部門', affectedAccounts: 1 });
    const removed = await api({ action: 'adminOrganizationOptionDelete', kind: '部門', name: '測試部門' }, token);
    expect(removed).toMatchObject({ ok: true, kind: '部門', name: '測試部門', affectedAccounts: 1 });
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const database = await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return JSON.parse(stored.json) as DatabaseSnapshot;
    });
    expect(database.tables['設定'].rows.find(row => row['帳號'] === 'test.user@emctaipei.com')?.['部門']).toBe('');
    expect(database.tables['組織選項'].rows.some(row => row['種類'] === '部門' && row['名稱'] === '測試部門')).toBe(false);
  });

  it('lets an account with only media.manage (no request.edit) save the design image source folder link, but still blocks other field edits', async () => {
    // 對應 26080059 案件過稿中無法填入 NAS 路徑的回報：production 的「設計師」角色範本目前沒有 request.edit，
    // 只靠 media.manage 授權「設定來源資料夾」這個動作，其餘一般欄位編輯仍然要 request.edit。
    await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.create', 'request.status', 'media.manage']);
    const tester = { token: await seedSession('test.user@emctaipei.com', '測試使用者') };
    const token = String(tester.token);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'link-file-sha' }, commit: { sha: 'link-commit-sha' } });
    });

    const linkUpdate = await api({
      action: 'update',
      id: '26080001',
      row: { id: '26080001', designImageFolderUrl: '專案企劃部/執行中/客戶/案件資料夾' }
    }, token);
    expect(linkUpdate).toMatchObject({ ok: true, id: '26080001' });
    expect((linkUpdate.row as Record<string, unknown>).designImageFolderUrl).toBe('專案企劃部/執行中/客戶/案件資料夾');

    // 同一組操作也要能一起帶「設計圖檔名關鍵字」（NAS 資料夾選擇器同一個畫面收集，用來從
    // 共用月份資料夾裡篩出只屬於這個案件的檔案），一起送出時一樣只需要 media.manage。
    const linkAndKeywordUpdate = await api({
      action: 'update',
      id: '26080001',
      row: { id: '26080001', designImageFolderUrl: '專案企劃部/執行中/客戶/案件資料夾', designImageFolderKeyword: 'DJI_360II' }
    }, token);
    expect(linkAndKeywordUpdate).toMatchObject({ ok: true, id: '26080001' });
    expect((linkAndKeywordUpdate.row as Record<string, unknown>).designImageFolderKeyword).toBe('DJI_360II');

    // 單獨改關鍵字（重新設定既有資料夾的關鍵字，不動路徑）也只需要 media.manage。
    const keywordOnlyUpdate = await api({
      action: 'update',
      id: '26080001',
      row: { id: '26080001', designImageFolderKeyword: 'Epson_V4000' }
    }, token);
    expect(keywordOnlyUpdate).toMatchObject({ ok: true, id: '26080001' });

    // 多資料夾複選（2026-09 新增的「設計圖資料夾清單」JSON 陣列）跟舊的兩個單一欄位一起
    // 送出——同樣的操作（NAS 資料夾選擇器一次性寫回），一樣只需要 media.manage。
    const foldersJson = JSON.stringify([
      { path: '專案企劃部/執行中/客戶/案件資料夾A', keyword: 'DJI_360II' },
      { path: '專案企劃部/執行中/客戶/案件資料夾B', keyword: '' }
    ]);
    const multiFolderUpdate = await api({
      action: 'update',
      id: '26080001',
      row: {
        id: '26080001',
        designImageFolderUrl: '專案企劃部/執行中/客戶/案件資料夾A',
        designImageFolderKeyword: 'DJI_360II',
        designImageFolders: foldersJson
      }
    }, token);
    expect(multiFolderUpdate).toMatchObject({ ok: true, id: '26080001' });
    expect((multiFolderUpdate.row as Record<string, unknown>).designImageFolders).toBe(foldersJson);

    const editAttempt = await api({
      action: 'update',
      id: '26080001',
      row: { id: '26080001', client: '應該被擋下' }
    }, token);
    expect(editAttempt).toMatchObject({ ok: false, error: '此帳號沒有「request.edit」權限' });

    // 混著改其他一般欄位時，即使同一次也帶了資料夾連結，仍然要退回需要 request.edit，
    // 不能靠夾帶這兩個欄位繞過一般欄位編輯的權限限制。
    const mixedAttempt = await api({
      action: 'update',
      id: '26080001',
      row: { id: '26080001', designImageFolderUrl: '專案企劃部/執行中/客戶/案件資料夾', client: '不應該被放行' }
    }, token);
    expect(mixedAttempt).toMatchObject({ ok: false, error: '此帳號沒有「request.edit」權限' });

    // 混著改一般欄位時，即使同一次也帶了「設計圖資料夾清單」，同樣不能靠它繞過一般欄位編輯的限制。
    const mixedFoldersAttempt = await api({
      action: 'update',
      id: '26080001',
      row: { id: '26080001', designImageFolders: foldersJson, client: '不應該被放行' }
    }, token);
    expect(mixedFoldersAttempt).toMatchObject({ ok: false, error: '此帳號沒有「request.edit」權限' });
  });

  it('lets a media.manage account add and remove case design images from the modification log, blocking accounts without the capability', async () => {
    const tester = { token: await seedSession('test.user@emctaipei.com', '測試使用者') };
    const token = String(tester.token);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'images-file-sha' }, commit: { sha: 'images-commit-sha' } });
    });

    const blocked = await api({
      action: 'removeCaseDesignImage',
      caseId: '26080001',
      round: 0,
      url: 'https://example.com/a.jpg'
    }, token);
    expect(blocked).toMatchObject({ ok: false, error: '此帳號沒有「media.manage」權限' });

    // 比照 26080059 案件過稿中的權限現況：正式資料庫的「設計師」角色範本沒有 request.edit，
    // 這裡只給 media.manage，驗證「瀏覽器選檔案上傳」與「修改紀錄彈窗刪除圖片」都只靠這個權限就能動作。
    await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.create', 'request.status', 'media.manage']);

    const added = await api({
      action: 'addCaseDesignImages',
      caseId: '26080001',
      round: 0,
      images: [
        { fileName: 'a.jpg', url: 'https://example.com/a.jpg' },
        { fileName: 'b.jpg', url: 'https://example.com/b.jpg' }
      ]
    }, token);
    expect(added).toMatchObject({ ok: true, caseId: '26080001', round: 0 });
    expect(added.images).toEqual([
      { fileName: 'a.jpg', url: 'https://example.com/a.jpg' },
      { fileName: 'b.jpg', url: 'https://example.com/b.jpg' }
    ]);

    const removed = await api({
      action: 'removeCaseDesignImage',
      caseId: '26080001',
      round: 0,
      url: 'https://example.com/a.jpg'
    }, token);
    expect(removed).toMatchObject({ ok: true, caseId: '26080001', round: 0 });
    expect(removed.images).toEqual([{ fileName: 'b.jpg', url: 'https://example.com/b.jpg' }]);

    const removeAgain = await api({
      action: 'removeCaseDesignImage',
      caseId: '26080001',
      round: 0,
      url: 'https://example.com/a.jpg'
    }, token);
    expect(removeAgain).toMatchObject({ ok: false, error: '找不到該張圖片' });
  });

  it('marks cancelled-reply design images as unsent and clears the mark, requiring media.manage', async () => {
    const tester = { token: await seedSession('test.user@emctaipei.com', '測試使用者') };
    const token = String(tester.token);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ content: { sha: 'unsent-file-sha' }, commit: { sha: 'unsent-commit-sha' } }));
    const a = { fileName: 'a.jpg', url: 'https://example.com/a.jpg' };
    const b = { fileName: 'b.jpg', url: 'https://example.com/b.jpg' };

    const blocked = await api({ action: 'markCaseDesignImagesUnsent', caseId: '26080001', round: 0, urls: [a.url], unsent: true }, token);
    expect(blocked).toMatchObject({ ok: false, error: '此帳號沒有「media.manage」權限' });

    await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.create', 'request.status', 'media.manage']);
    await api({ action: 'addCaseDesignImages', caseId: '26080001', round: 0, images: [a, b] }, token);

    // 缺少網址時不能標記（避免整輪圖片被誤標成尚未發信）
    const noUrls = await api({ action: 'markCaseDesignImagesUnsent', caseId: '26080001', round: 0, unsent: true }, token);
    expect(noUrls).toMatchObject({ ok: false, error: '缺少要註記的圖片網址' });

    const marked = await api({ action: 'markCaseDesignImagesUnsent', caseId: '26080001', round: 0, urls: [a.url], unsent: true }, token);
    expect(marked).toMatchObject({ ok: true, updated: 1 });
    expect(marked.images).toEqual([{ ...a, unsent: true, unsentAt: expect.any(String) }, b]);

    // 重複標記同一張不會再更動
    const again = await api({ action: 'markCaseDesignImagesUnsent', caseId: '26080001', round: 0, urls: [a.url], unsent: true }, token);
    expect(again).toMatchObject({ ok: true, updated: 0 });

    // 寄出後清除：沒帶網址就清除該輪所有註記，其他圖片不受影響
    const cleared = await api({ action: 'markCaseDesignImagesUnsent', caseId: '26080001', round: 0, unsent: false }, token);
    expect(cleared).toMatchObject({ ok: true, updated: 1 });
    expect(cleared.images).toEqual([a, b]);
  });

  it('purges unsent design images after 14 days, stamping old marks first', async () => {
    const tester = { token: await seedSession('test.user@emctaipei.com', '測試使用者') };
    const token = String(tester.token);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ content: { sha: 'purge-file-sha' }, commit: { sha: 'purge-commit-sha' } }));
    await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.create', 'request.status', 'media.manage']);
    const a = { fileName: 'a.jpg', url: 'https://example.com/a.jpg' };
    const b = { fileName: 'b.jpg', url: 'https://example.com/b.jpg' };
    await api({ action: 'addCaseDesignImages', caseId: '26080001', round: 0, images: [a, b] }, token);
    const marked = await api({ action: 'markCaseDesignImagesUnsent', caseId: '26080001', round: 0, urls: [a.url], unsent: true }, token);
    const markedImages = marked.images as { unsentAt?: string }[];
    expect(markedImages[0]).toMatchObject({ ...a, unsent: true });
    expect(typeof markedImages[0].unsentAt).toBe('string');

    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const now = Date.now();
    // 13 天：還不能清
    expect(await runInDurableObject(stub, async instance => await instance.purgeStaleUnsentImages(now + 13 * 86400000))).toMatchObject({ purged: 0 });
    // 6 小時內不重複掃
    expect(await runInDurableObject(stub, async instance => await instance.purgeStaleUnsentImages(now + 13 * 86400000 + 3600000))).toMatchObject({ purged: 0, stamped: 0 });
    // 超過 14 天：只清掉尚未發信的那張，一般圖片不動
    expect(await runInDurableObject(stub, async instance => await instance.purgeStaleUnsentImages(now + 15 * 86400000))).toMatchObject({ purged: 1 });
    const after = await api({ action: 'markCaseDesignImagesUnsent', caseId: '26080001', round: 0, unsent: false }, token);
    expect(after.images).toEqual([b]);
  });

  it('keeps a NAS file name immutable inside one revision while allowing the same file in the next revision', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'nas-image-file-sha' }, commit: { sha: 'nas-image-commit-sha' } });
    });

    const draft = await api({
      action: 'addCaseDesignImages',
      serviceKey: 'test-nas-watcher-key',
      source: 'nas-watcher',
      caseId: '26080001',
      round: 0,
      images: [{ fileName: 'draft.png', url: 'https://example.com/draft-v1.jpg' }]
    });
    expect(draft.images).toEqual([{ fileName: 'draft.png', url: 'https://example.com/draft-v1.jpg' }]);

    const repeatedDraft = await api({
      action: 'addCaseDesignImages',
      serviceKey: 'test-nas-watcher-key',
      source: 'nas-watcher',
      caseId: '26080001',
      round: 0,
      images: [{ fileName: 'DRAFT.PNG', url: 'https://example.com/draft-v2.jpg' }]
    });
    expect(repeatedDraft.images).toEqual([{ fileName: 'draft.png', url: 'https://example.com/draft-v1.jpg' }]);
    expect(repeatedDraft.ignoredImages).toBe(1);

    const firstRevision = await api({
      action: 'addCaseDesignImages',
      serviceKey: 'test-nas-watcher-key',
      source: 'nas-watcher',
      caseId: '26080001',
      round: 1,
      images: [{ fileName: 'draft.png', url: 'https://example.com/revision-v1.jpg' }]
    });
    expect(firstRevision.images).toEqual([{ fileName: 'draft.png', url: 'https://example.com/revision-v1.jpg' }]);
    expect(firstRevision.ignoredImages).toBe(0);
  });

  it('lets a media.manage-only account save designer profiles for poster management', async () => {
    await seedAccountPermission('test.user@emctaipei.com', '自訂', ['media.manage']);
    const tester = { token: await seedSession('test.user@emctaipei.com', '測試使用者') };
    const token = String(tester.token);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'designer-file-sha' }, commit: { sha: 'designer-commit-sha' } });
    });

    const saved = await api({
      action: 'saveDesignerProfiles',
      editorToken: token,
      profiles: [{
        name: 'Machi',
        poster: 'https://example.com/new-poster.jpg',
        replyTemplates: { '範本 1': '影音剪輯回信內容', '範本 2': '字幕字卡回信內容' }, replyTemplateDefault: '範本 2'
      }]
    }, token);
    expect(saved).toMatchObject({ ok: true, action: 'saveDesignerProfiles' });

    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const database = await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return JSON.parse(stored.json) as DatabaseSnapshot;
    });
    expect(database.tables['設定'].rows).toContainEqual(expect.objectContaining({
      '名字': 'Machi',
      '頭像大圖連結': 'https://example.com/new-poster.jpg',
      '回信範本設定': JSON.stringify({ '範本 1': '影音剪輯回信內容', '範本 2': '字幕字卡回信內容' }),
      '預設回信範本': '範本 2'
    }));
  });

  it('removes deleted Drive media references from settings and reels in one JSON commit', async () => {
    await seedAccountPermission('test.user@emctaipei.com', '自訂', ['media.manage']);
    const tester = { token: await seedSession('test.user@emctaipei.com', '測試使用者') };
    const token = String(tester.token);
    const avatarId = 'drive-avatar-file';
    const posterId = 'drive-poster-file';
    const storyId = 'drive-story-file';
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      const profile = database.tables['設定'].rows.find(row => row['名字'] === 'Machi')!;
      profile['頭像連結'] = `https://drive.google.com/thumbnail?id=${avatarId}&sz=w1000`;
      profile['頭像大圖連結'] = `https://drive.google.com/thumbnail?id=${posterId}&sz=w1000`;
      database.tables.reels.rows.push({
        '名字': 'Machi',
        '限時動態連結': `https://lh3.googleusercontent.com/d/${storyId}=w1600`,
        '保留期限': '永久',
        '留言': '[]'
      });
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });
    const githubPut = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'media-file-sha' }, commit: { sha: 'media-commit-sha' } });
    });

    const deleted = await api({
      action: 'deleteDesignerMediaFiles',
      designer: 'Machi',
      fileIds: [avatarId, posterId, storyId]
    }, token);
    expect(deleted).toMatchObject({
      ok: true,
      action: 'deleteDesignerMediaFiles',
      cleared: ['avatar', 'poster'],
      deletedStories: 1,
      changedTables: ['設定', 'reels'],
      githubCommitSha: 'media-commit-sha'
    });
    expect(githubPut).toHaveBeenCalledTimes(1);

    const database = await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return JSON.parse(stored.json) as DatabaseSnapshot;
    });
    const profile = database.tables['設定'].rows.find(row => row['名字'] === 'Machi')!;
    expect(profile['頭像連結']).toBe('');
    expect(profile['頭像大圖連結']).toBe('');
    // 圖片刪除後，reels 資料列改成下架（保留留言／按讚紀錄），不是整列消失。
    const storyRow = database.tables.reels.rows.find(row => String(row['限時動態連結']).includes(storyId));
    expect(storyRow).toBeTruthy();
    expect(storyRow?.['狀態']).toBe('下架');
    const listed = await api({ action: 'listReels' }, token);
    expect((listed.reels as Array<{ id: string }>).some(reel => reel.id === storyId)).toBe(false);
  });

  it('hides (not deletes) reel rows when a story is unset, preserving comments/likes, and republishing clears the hidden status', async () => {
    await seedAccountPermission('test.user@emctaipei.com', '自訂', ['media.manage', 'reel.interact']);
    const tester = { token: await seedSession('test.user@emctaipei.com', '測試使用者') };
    const token = String(tester.token);
    const storyId = 'drive-hide-story-file';
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      // upsertDesignerStories 要求「設定」表裡存在一筆平面／影音組別的同名設計師。
      database.tables['設定'].rows.find(row => row['名字'] === 'Machi')!['組別'] = '平面';
      database.tables.reels.rows.push({
        '名字': 'Machi',
        '限時動態連結': `https://lh3.googleusercontent.com/d/${storyId}=w1600`,
        '保留期限': '永久',
        '按讚': '陳柏政',
        '倒讚': '',
        '留言': JSON.stringify([{ id: 'c1', name: '陳柏政', text: '好看', createdAt: new Date().toISOString() }])
      });
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'hide-file-sha' }, commit: { sha: 'hide-commit-sha' } });
    });

    // 上架時可見。
    expect((await api({ action: 'listReels' }, token)).reels).toContainEqual(expect.objectContaining({ id: storyId }));

    // 取消限時動態設定＝下架，不是刪除。
    const unset = await api({ action: 'deleteDesignerStories', designer: 'Machi', fileIds: [storyId] }, token);
    expect(unset).toMatchObject({ ok: true, action: 'deleteDesignerStories', deleted: 1 });
    const afterHide = await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return JSON.parse(stored.json) as DatabaseSnapshot;
    });
    const hiddenRow = afterHide.tables.reels.rows.find(row => String(row['限時動態連結']).includes(storyId))!;
    expect(hiddenRow['狀態']).toBe('下架');
    expect(hiddenRow['按讚']).toBe('陳柏政');
    expect(JSON.parse(String(hiddenRow['留言']))).toHaveLength(1);
    expect((await api({ action: 'listReels' }, token)).reels).not.toContainEqual(expect.objectContaining({ id: storyId }));

    // 重新設定成限時動態＝重新上架，留言／按讚紀錄依然保留。
    const republished = await api({
      action: 'upsertDesignerStories',
      designer: 'Machi',
      fileIds: [storyId],
      imageUrls: [`https://lh3.googleusercontent.com/d/${storyId}=w1600`],
      expiresAt: 0
    }, token);
    expect(republished).toMatchObject({ ok: true, action: 'upsertDesignerStories' });
    const afterRestore = await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return JSON.parse(stored.json) as DatabaseSnapshot;
    });
    const restoredRow = afterRestore.tables.reels.rows.find(row => String(row['限時動態連結']).includes(storyId))!;
    expect(restoredRow['狀態']).toBe('');
    expect(restoredRow['按讚']).toBe('陳柏政');
    expect(JSON.parse(String(restoredRow['留言']))).toHaveLength(1);
    expect((await api({ action: 'listReels' }, token)).reels).toContainEqual(expect.objectContaining({ id: storyId }));
  });

  it('lets an admin toggle a reel row hidden/visible via adminTableUpdate, preserving comments/likes', async () => {
    const token = await login();
    const storyId = 'drive-admin-toggle-story';
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      database.tables.reels.rows.push({
        '名字': 'Machi',
        '限時動態連結': `https://lh3.googleusercontent.com/d/${storyId}=w1600`,
        '保留期限': '永久',
        '按讚': '陳柏政',
        '倒讚': '',
        '留言': JSON.stringify([{ id: 'c1', name: '陳柏政', text: '好看', createdAt: new Date().toISOString() }]),
        '狀態': ''
      });
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'admin-toggle-sha' }, commit: { sha: 'admin-toggle-commit-sha' } });
    });

    const rows = (await api({ action: 'adminTableRows', table: 'reels', limit: 1000 }, token)).rows as Array<Record<string, unknown>>;
    const row = rows.find(item => String(item['限時動態連結']).includes(storyId))!;
    expect(row).toBeTruthy();

    const hidden = await api({
      action: 'adminTableUpdate',
      table: 'reels',
      rowNumber: row._rowNumber,
      expectedRow: row,
      row: { ...row, '狀態': '下架' }
    }, token);
    expect(hidden).toMatchObject({ ok: true, action: 'adminTableUpdate', table: 'reels' });
    expect((await api({ action: 'listReels' }, token)).reels).not.toContainEqual(expect.objectContaining({ id: storyId }));

    const rowsAfterHide = (await api({ action: 'adminTableRows', table: 'reels', limit: 1000 }, token)).rows as Array<Record<string, unknown>>;
    const hiddenRow = rowsAfterHide.find(item => String(item['限時動態連結']).includes(storyId))!;
    expect(hiddenRow['狀態']).toBe('下架');
    expect(hiddenRow['按讚']).toBe('陳柏政');
    expect(JSON.parse(String(hiddenRow['留言']))).toHaveLength(1);

    const restored = await api({
      action: 'adminTableUpdate',
      table: 'reels',
      rowNumber: hiddenRow._rowNumber,
      expectedRow: hiddenRow,
      row: { ...hiddenRow, '狀態': '', '到期時間': '' }
    }, token);
    expect(restored).toMatchObject({ ok: true, action: 'adminTableUpdate', table: 'reels' });
    expect((await api({ action: 'listReels' }, token)).reels).toContainEqual(expect.objectContaining({ id: storyId }));
  });

  it('records unique viewer names for markReelViewed, is idempotent per person, and skips a GitHub commit on repeat views', async () => {
    const storyId = 'drive-view-tracking-story';
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      database.tables.reels.rows.push({
        '名字': 'Machi',
        '限時動態連結': `https://lh3.googleusercontent.com/d/${storyId}=w1600`,
        '保留期限': '永久', '按讚': '', '倒讚': '', '留言': '[]', '狀態': ''
      });
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });
    const githubPut = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'view-file-sha' }, commit: { sha: 'view-commit-sha' } });
    });
    await seedAccountPermission('viewer1@emctaipei.com', '自訂', ['reel.interact']);
    await seedAccountPermission('viewer2@emctaipei.com', '自訂', ['reel.interact']);
    const viewer1Token = await seedSession('viewer1@emctaipei.com', '陳柏政');
    const viewer2Token = await seedSession('viewer2@emctaipei.com', '許芷芸');

    const firstView = await api({ action: 'markReelViewed', reelId: storyId }, viewer1Token);
    expect(firstView).toMatchObject({ ok: true, action: 'markReelViewed' });
    expect((firstView.story as { viewers: string[] }).viewers).toEqual(['陳柏政']);
    expect((firstView.story as { viewerCount: number }).viewerCount).toBe(1);
    expect(githubPut).toHaveBeenCalledTimes(1);

    // 同一個人重複瀏覽同一則限動：不應該再多寫一次 GitHub commit（unchanged 短路）。
    const repeatView = await api({ action: 'markReelViewed', reelId: storyId }, viewer1Token);
    expect(repeatView).toMatchObject({ ok: true, unchanged: true });
    expect((repeatView.story as { viewers: string[] }).viewers).toEqual(['陳柏政']);
    expect(githubPut).toHaveBeenCalledTimes(1);

    // 另一個人第一次瀏覽：名字會累加，且真的觸發一次新的 commit。
    const secondViewer = await api({ action: 'markReelViewed', reelId: storyId }, viewer2Token);
    expect((secondViewer.story as { viewers: string[] }).viewers).toEqual(['陳柏政', '許芷芸']);
    expect((secondViewer.story as { viewerCount: number }).viewerCount).toBe(2);
    expect(githubPut).toHaveBeenCalledTimes(2);

    const listed = (await api({ action: 'listReels' }, viewer1Token)).reels as Array<{ id: string; viewerCount: number; viewers: string[] }>;
    const story = listed.find(item => item.id === storyId)!;
    expect(story.viewerCount).toBe(2);
    expect(story.viewers).toEqual(['陳柏政', '許芷芸']);

    const database = await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return JSON.parse(stored.json) as DatabaseSnapshot;
    });
    const row = database.tables.reels.rows.find(item => String(item['限時動態連結']).includes(storyId))!;
    expect(row['已讀']).toBe('陳柏政 , 許芷芸');

    const denied = await api({ action: 'markReelViewed', reelId: storyId });
    expect(denied.ok).toBe(false);
  });

  it('derives 繳交時間 from the initial-draft record and never from status changes', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'status-file-sha' }, commit: { sha: 'status-commit-sha' } });
    });

    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const submittedAtFor = async (): Promise<string> => {
      const database = await runInDurableObject(stub, async (_instance, state) => {
        const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
        return JSON.parse(stored.json) as DatabaseSnapshot;
      });
      return String(database.tables.database.rows.find(row => row['案件編號'] === '26080001')?.['繳交時間']);
    };

    const toReview = await api({ action: 'update', id: '26080001', row: { id: '26080001', status: '過稿中' } }, token);
    expect(toReview).toMatchObject({ ok: true, id: '26080001' });
    expect(await submittedAtFor()).toBe('');

    const initialDraft = await api({
      action: 'addCaseDesignImages',
      caseId: '26080001',
      round: 0,
      images: [{ fileName: 'initial.jpg', url: 'https://example.com/initial.jpg' }]
    }, token);
    const draftCreatedAt = String((initialDraft.record as Record<string, unknown>)['建立日期']);
    expect(draftCreatedAt).toMatch(/^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}$/);
    expect(await submittedAtFor()).toBe(draftCreatedAt);

    await api({ action: 'update', id: '26080001', row: { id: '26080001', status: '執行中' } }, token);
    await api({ action: 'update', id: '26080001', row: { id: '26080001', status: '過稿中' } }, token);
    expect(await submittedAtFor()).toBe(draftCreatedAt);
  });

  it('renaming a weight stage carries existing cases along so scores survive, while 下架 keeps scoring and delete does not', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'weight-file-sha' }, commit: { sha: 'weight-commit-sha' } });
    });

    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const snapshot = async () => runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return JSON.parse(stored.json) as DatabaseSnapshot;
    });
    // Give the seeded case a scoreable 平面/後製 combination.
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      const row = database.tables.database.rows.find(item => String(item['案件編號']) === '26080001')!;
      row['設計種類'] = '平面'; row['階段'] = '後製'; row['數量'] = '10'; row['項目細節'] = '影音包框, 修圖';
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });

    const caseRow = async () => (await snapshot()).tables.database.rows.find(row => String(row['案件編號']) === '26080001')!;
    const ruleRow = async (stage: string, detail: string) => (await snapshot()).tables['加權計分標準'].rows
      .find(row => row['設計種類'] === '平面' && row['階段'] === stage && row['項目細節'] === detail);

    const renamed = await api({ action: 'adminWeightScopeSave', type: '平面', stage: '後製', newStage: '後期' }, token);
    expect(renamed).toMatchObject({ ok: true, renamedCases: 1, changedTables: ['加權計分標準', 'database'] });
    expect((await caseRow())['階段']).toBe('後期');
    expect((await caseRow())['加權']).toBe('25');

    const detailRenamed = await api({ action: 'adminWeightScopeSave', type: '平面', stage: '後期', detail: '影音包框', newDetail: '包框影片' }, token);
    expect(detailRenamed).toMatchObject({ ok: true, renamedCases: 1 });
    // Only the matching entry of the multi-value field changes; the rest keep their order and separator.
    expect((await caseRow())['項目細節']).toBe('包框影片, 修圖');
    expect((await caseRow())['加權']).toBe('25');

    const hidden = await api({ action: 'adminWeightScopeSave', type: '平面', stage: '後期', detail: '包框影片', status: '下架' }, token);
    expect(hidden).toMatchObject({ ok: true });
    expect((await ruleRow('後期', '包框影片'))?.['狀態']).toBe('下架');
    expect((await caseRow())['加權']).toBe('25');

    const removed = await api({ action: 'adminWeightScopeDelete', type: '平面', stage: '後期', detail: '包框影片' }, token);
    expect(removed).toMatchObject({ ok: true, removedRules: 1, affectedCases: 1 });
    expect((await caseRow())['加權']).toBe('5');

    const badStatus = await api({ action: 'adminWeightScopeSave', type: '平面', stage: '後期', status: '停用' }, token);
    expect(badStatus).toMatchObject({ ok: false });
  });

  it('deleting a case clears its modification records and supplement links so a reused case id starts clean', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'cascade-file-sha' }, commit: { sha: 'cascade-commit-sha' } });
    });

    await api({ action: 'addModificationRecord', record: { caseId: '26080001', modifyDate: '2026-09-10', content: '一修內容' } }, token);
    await api({ action: 'addModificationRecord', record: { caseId: '26080001', modifyDate: '2026-09-10', content: '二修內容' } }, token);
    await api({ action: 'update', id: '26080001', row: { briefUrl: 'https://example.com/brief-old' }, writeHeaders: ['設計簡報連結'] }, token);

    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const snapshot = async () => runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return JSON.parse(stored.json) as DatabaseSnapshot;
    });
    const countFor = (database: DatabaseSnapshot, table: string) =>
      database.tables[table].rows.filter(row => String(row['案件編號']) === '26080001').length;

    const before = await snapshot();
    expect(countFor(before, '修改統計表')).toBe(2);
    expect(countFor(before, '補充資料連結')).toBe(1);

    const deleted = await api({ action: 'delete', id: '26080001' }, token);
    expect(deleted).toMatchObject({ ok: true, id: '26080001', removedModificationRows: 2, removedSupplementRows: 1 });
    expect(deleted.changedTables).toEqual(['database', '修改統計表', '補充資料連結']);

    // Case ids are "highest number this month + 1", so the next case reuses the deleted id -- leaving
    // these rows behind is what made a brand new case open with the previous case's rounds and images.
    const after = await snapshot();
    expect(countFor(after, '修改統計表')).toBe(0);
    expect(countFor(after, '補充資料連結')).toBe(0);
    expect(after.tables.database.rows.some(row => String(row['案件編號']) === '26080001')).toBe(false);
  });

  it('listCustomers returns the live 客戶別 rows to a logged-in user', async () => {
    await seedCustomerOwner('即時客戶', 'pm@emctaipei.com');
    const listed = await api({ action: 'listCustomers' }, await login());
    expect(listed.ok).toBe(true);
    expect((listed.rows as Array<Record<string, unknown>>).some(row => row['客戶別'] === '即時客戶')).toBe(true);
  });

  it('keeps text hyperlinks of a modification request (修改內容連結), dropping unsafe or unrelated links', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'links-file-sha' }, commit: { sha: 'links-commit-sha' } });
    });
    const saved = await api({
      action: 'addModificationRecord',
      record: {
        caseId: '26080001', modifyDate: '2026-09-17', content: '需要調整封面，詳細請看：調整需求。',
        links: [
          { text: '調整需求', url: 'https://docs.google.com/document/d/abc' },
          { text: '調整需求', url: 'https://docs.google.com/document/d/abc' },
          { text: '惡意', url: 'javascript:alert(1)' },
          { text: '不在內文', url: 'https://example.com/other' }
        ]
      }
    }, token);
    expect(saved).toMatchObject({ ok: true, count: 1 });
    expect(JSON.parse(String((saved.record as Record<string, unknown>)['修改內容連結']))).toEqual([
      { text: '調整需求', url: 'https://docs.google.com/document/d/abc' }
    ]);
    const plain = await api({ action: 'addModificationRecord', record: { caseId: '26080001', modifyDate: '2026-09-17', content: '沒有連結' } }, token);
    expect((plain.record as Record<string, unknown>)['修改內容連結']).toBe('');
  });

  it('creates a missing 初稿 (round 0) on demand and deletes a whole modification round without renumbering the rest', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'draft-file-sha' }, commit: { sha: 'draft-commit-sha' } });
    });

    // Unchanged default: the first record is 一修, so a case that never went through NAS auto-backup
    // (which is what normally creates 初稿) could not get a 初稿 at all before this.
    const firstModification = await api({
      action: 'addModificationRecord',
      record: { caseId: '26080001', modifyDate: '2026-09-10', content: '一修內容' }
    }, token);
    expect(firstModification).toMatchObject({ ok: true, count: 1 });

    // draft:true creates round 0 and marks it confirmed immediately -- a 初稿 is complete by
    // definition and must not be counted as an outstanding modification request.
    const draftRecord = await api({
      action: 'addModificationRecord',
      record: { caseId: '26080001', modifyDate: '2026-09-08', content: '初稿完成', draft: true }
    }, token);
    expect(draftRecord).toMatchObject({ ok: true, count: 0, changedTables: ['修改統計表', 'database'] });
    expect((draftRecord.record as Record<string, unknown>)['修改次數']).toBe('0');
    expect((draftRecord.record as Record<string, unknown>)['確認修正日']).toBeTruthy();

    const duplicate = await api({
      action: 'addModificationRecord',
      record: { caseId: '26080001', modifyDate: '2026-09-08', content: '又一個初稿', draft: true }
    }, token);
    expect(duplicate).toMatchObject({ ok: false });
    expect(String(duplicate.error)).toMatch(/已經有初稿/);

    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const roundsOf = async () => {
      const database = await runInDurableObject(stub, async (_instance, state) => {
        const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
        return JSON.parse(stored.json) as DatabaseSnapshot;
      });
      return database.tables['修改統計表'].rows
        .filter(row => String(row['案件編號']) === '26080001')
        .map(row => Number(row['修改次數']) || 0)
        .sort((a, b) => a - b);
    };
    expect(await roundsOf()).toEqual([0, 1]);

    const deleted = await api({ action: 'deleteModificationRecord', caseId: '26080001', count: 1 }, token);
    expect(deleted).toMatchObject({ ok: true, count: 1, changedTables: ['修改統計表', 'database'] });
    // Round 0 keeps its own number: renumbering would rewrite the other records' identities and
    // desync the NAS watcher's per-file assignedRound bookkeeping.
    expect(await roundsOf()).toEqual([0]);

    const missing = await api({ action: 'deleteModificationRecord', caseId: '26080001', count: 9 }, token);
    expect(missing).toMatchObject({ ok: false });
    expect(String(missing.error)).toMatch(/找不到指定的修改紀錄/);
  });

  it('moves a case to 修改中 when a new modification request comes in, but not for a 初稿 and never revives a cancelled case', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: `status-file-${crypto.randomUUID()}` }, commit: { sha: 'status-commit-sha' } });
    });
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const statusOf = () => runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return (JSON.parse(stored.json) as DatabaseSnapshot).tables.database.rows.find(row => row['案件編號'] === '26080001')?.['狀態'];
    });
    const setStatus = (status: string) => runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      database.tables.database.rows.find(row => row['案件編號'] === '26080001')!['狀態'] = status;
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });

    // 初稿不是修改需求，狀態不動。
    await setStatus('過稿中');
    const draftRecord = await api({ action: 'addModificationRecord', record: { caseId: '26080001', modifyDate: '2026-09-15', content: '初稿完成', draft: true } }, token);
    expect(draftRecord).toMatchObject({ ok: true, count: 0 });
    expect(await statusOf()).toBe('過稿中');

    // 一修進來：過稿中 → 修改中，並回傳給前台同步畫面用的欄位。
    const first = await api({ action: 'addModificationRecord', record: { caseId: '26080001', modifyDate: '2026-09-15', content: '一修內容' } }, token);
    expect(first).toMatchObject({ ok: true, count: 1, status: '修改中', previousStatus: '過稿中', statusChanged: true });
    expect(await statusOf()).toBe('修改中');

    // 已經是修改中：不重複改，statusChanged 為 false。
    const second = await api({ action: 'addModificationRecord', record: { caseId: '26080001', modifyDate: '2026-09-15', content: '二修內容' } }, token);
    expect(second).toMatchObject({ ok: true, count: 2, status: '修改中', statusChanged: false });

    // 暫停中（原「已取消」已併入）的案件不會因為一筆修改紀錄被救回來。
    await setStatus('暫停中');
    const cancelled = await api({ action: 'addModificationRecord', record: { caseId: '26080001', modifyDate: '2026-09-15', content: '三修內容' } }, token);
    expect(cancelled).toMatchObject({ ok: true, count: 3, status: '暫停中', statusChanged: false });
    expect(await statusOf()).toBe('暫停中');
  });

  it('does not add a second 修改紀錄 round when the same modification request is written twice within minutes (one mail both scheduled and sent now)', async () => {
    const token = await login();
    let commits = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      commits += 1;
      return Response.json({ content: { sha: `dup-file-${crypto.randomUUID()}` }, commit: { sha: 'dup-commit-sha' } });
    });
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const roundsOf = () => runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return (JSON.parse(stored.json) as DatabaseSnapshot).tables['修改統計表'].rows
        .filter(row => row['案件編號'] === '26080001').map(row => `${row['修改次數']}:${row['修改內容']}`);
    });
    const add = (content: string) => api({ action: 'addModificationRecord', record: { caseId: '26080001', modifyDate: '2026-09-21', content } }, token);
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      // 15:15:16 排程建立時記錄一次。
      vi.setSystemTime(new Date('2026-09-21T07:15:16Z'));
      const first = await add('客戶有想要微調');
      expect(first).toMatchObject({ ok: true });
      expect(first.deduplicated).toBeUndefined();
      const baseCount = Number(first.count);
      const commitsAfterFirst = commits;

      // 15:15:19（三秒後，案件 26090053 實際發生的情況）又寫一次同樣內容：不新增一輪、不寫入 GitHub、回傳既有那一輪。
      vi.setSystemTime(new Date('2026-09-21T07:15:19Z'));
      const duplicate = await add('客戶有想要微調');
      expect(duplicate).toMatchObject({ ok: true, deduplicated: true, count: baseCount, statusChanged: false });
      expect(commits).toBe(commitsAfterFirst);
      expect(await roundsOf()).toEqual([`${baseCount}:客戶有想要微調`]);

      // 內容不同就是新的一輪。
      vi.setSystemTime(new Date('2026-09-21T07:16:00Z'));
      expect(await add('另一個修改')).toMatchObject({ ok: true, count: baseCount + 1 });
      expect(await roundsOf()).toHaveLength(2);

      // 超過 10 分鐘才又送同樣內容，視為使用者刻意再要求一次，新增一輪。
      vi.setSystemTime(new Date('2026-09-21T07:30:00Z'));
      expect(await add('另一個修改')).toMatchObject({ ok: true, count: baseCount + 2 });

      // 設計師已經確認過最新一輪之後，同樣內容也是新的一輪（不是重複寫入）。
      const confirmed = await api({ action: 'updateModificationConfirm', record: { caseId: '26080001', count: baseCount + 2 } }, token);
      expect(confirmed).toMatchObject({ ok: true });
      vi.setSystemTime(new Date('2026-09-21T07:31:00Z'));
      expect(await add('另一個修改')).toMatchObject({ ok: true, count: baseCount + 3 });
      expect(await roundsOf()).toHaveLength(4);
    } finally {
      vi.useRealTimers();
    }
  });

  it('recalculates the database row 修改次數 whenever a modification round is added, but only reduces it on an explicit admin delete', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'mod-file-sha' }, commit: { sha: 'mod-commit-sha' } });
    });

    const first = await api({
      action: 'addModificationRecord',
      record: { caseId: '26080001', modifyDate: '2026-08-13', content: '一修內容' }
    }, token);
    expect(first).toMatchObject({ ok: true, count: 1, changedTables: ['修改統計表', 'database'] });

    const second = await api({
      action: 'addModificationRecord',
      record: { caseId: '26080001', modifyDate: '2026-08-14', content: '二修內容' }
    }, token);
    expect(second).toMatchObject({ ok: true, count: 2 });

    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const afterAdd = await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return JSON.parse(stored.json) as DatabaseSnapshot;
    });
    expect(afterAdd.tables.database.rows.find(row => row['案件編號'] === '26080001')?.['修改次數']).toBe('2');

    const deleted = await api({
      action: 'adminTableDelete',
      table: '修改統計表',
      rowNumber: 3
    }, token);
    expect(deleted).toMatchObject({ ok: true, changedTables: ['修改統計表', 'database'] });

    const afterDelete = await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return JSON.parse(stored.json) as DatabaseSnapshot;
    });
    expect(afterDelete.tables.database.rows.find(row => row['案件編號'] === '26080001')?.['修改次數']).toBe('1');
  });

  it('drops the deprecated 時間標記 header while keeping 修改次數 in adminTables, and filters adminTableRows by structured field match', async () => {
    const token = await login();
    const tables = await api({ action: 'adminTables' }, token);
    const databaseHeaders = ((tables.tables as Record<string, { headers: string[] }>).database).headers;
    expect(databaseHeaders).not.toContain('時間標記');
    expect(databaseHeaders).toContain('修改次數');
    expect(databaseHeaders.indexOf('修改次數')).toBe(databaseHeaders.indexOf('狀態') - 1);

    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      database.tables.database.rows.push({ '案件編號': '26080002', '客戶別': '測試客戶', '狀態': '過稿中' });
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });

    const filtered = await api({ action: 'adminTableRows', table: 'database', filters: { '狀態': '過稿中' } }, token);
    expect((filtered.rows as Record<string, unknown>[]).map(row => row['案件編號'])).toEqual(['26080002']);
    expect(filtered.total).toBe(1);

    const unfiltered = await api({ action: 'adminTableRows', table: 'database' }, token);
    expect(unfiltered.total).toBe(2);
  });

  it('keeps each designer\'s signature presets with their profile, so 設計師設定 can edit them too', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ content: { sha: 'designer-sig-sha' }, commit: { sha: 'designer-sig-commit' } }));
    // 測試資料裡的 Machi 組別是「管理者」，不算設計師列；先設成平面，listDesignerProfiles 才會列出來。
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      database.tables['設定'].rows.find(row => row['名字'] === 'Machi')!['組別'] = '平面';
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });

    const saved = await api({
      action: 'saveDesignerProfiles',
      profiles: [{
        name: 'Machi',
        signaturePresets: { '正常': 'Machi Chen<br>EMC', '休假': '休假中，請聯絡 Anna', '': '空名稱要被濾掉' },
        signaturePresetDefault: '休假'
      }]
    }, token);
    expect(saved).toMatchObject({ ok: true, action: 'saveDesignerProfiles' });

    const profiles = await api({ action: 'listDesignerProfiles' }, token);
    const machi = (profiles.profiles as Record<string, unknown>[]).find(profile => profile.name === 'Machi');
    expect(machi?.signaturePresets).toEqual({ '正常': 'Machi Chen<br>EMC', '休假': '休假中，請聯絡 Anna' });
    expect(machi?.signaturePresetDefault).toBe('休假');

    // 預設值指到不存在的名稱時，會退回第一組，不會留下壞掉的預設。
    await api({ action: 'saveDesignerProfiles', profiles: [{ name: 'Machi', signaturePresets: { '正常': 'Machi Chen' }, signaturePresetDefault: '休假' }] }, token);
    const after = await api({ action: 'listDesignerProfiles' }, token);
    const updated = (after.profiles as Record<string, unknown>[]).find(profile => profile.name === 'Machi');
    expect(updated?.signaturePresets).toEqual({ '正常': 'Machi Chen' });
    expect(updated?.signaturePresetDefault).toBe('正常');

    // 沒有帶 signaturePresets 的更新不可以把既有簽名檔洗掉。
    await api({ action: 'saveDesignerProfiles', profiles: [{ name: 'Machi', quote: '今天也把需求整理得清清楚楚' }] }, token);
    const untouched = await api({ action: 'listDesignerProfiles' }, token);
    const kept = (untouched.profiles as Record<string, unknown>[]).find(profile => profile.name === 'Machi');
    expect(kept?.signaturePresets).toEqual({ '正常': 'Machi Chen' });
  });

  it('moves selected design images from one modification round to another without touching Drive', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ content: { sha: 'move-file-sha' }, commit: { sha: 'move-commit-sha' } }));
    const draft = [
      { fileName: 'a.jpg', url: 'https://lh3.googleusercontent.com/d/a' },
      { fileName: 'b.jpg', url: 'https://lh3.googleusercontent.com/d/b' },
      { fileName: 'c.jpg', url: 'https://lh3.googleusercontent.com/d/c' }
    ];
    await api({ action: 'addCaseDesignImages', serviceKey: 'test-nas-watcher-key', caseId: '26080001', round: 0, images: draft });
    await api({ action: 'addCaseDesignImages', serviceKey: 'test-nas-watcher-key', caseId: '26080001', round: 1, images: [{ fileName: 'd.jpg', url: 'https://lh3.googleusercontent.com/d/d' }] });

    const moved = await api({
      action: 'moveCaseDesignImages',
      caseId: '26080001',
      toRound: 1,
      images: [
        { round: 0, url: 'https://lh3.googleusercontent.com/d/b' },
        { round: 0, url: 'https://lh3.googleusercontent.com/d/c' },
        { round: 1, url: 'https://lh3.googleusercontent.com/d/d' },
        { round: 0, url: 'https://lh3.googleusercontent.com/d/missing' }
      ]
    }, token);
    // 已經在目標輪次的、以及找不到的，都只是略過，不影響其他張。
    expect(moved).toMatchObject({ ok: true, action: 'moveCaseDesignImages', caseId: '26080001', toRound: 1, moved: 2, skipped: 2 });

    const records = await api({ action: 'listModificationRecords', ids: ['26080001'] }, token);
    const rows = records.rows as Record<string, unknown>[];
    const imagesOf = (round: number) => JSON.parse(String(rows.find(row => Number(row['修改次數']) === round)?.['圖片連結'] || '[]')) as { fileName: string; url: string }[];
    expect(imagesOf(0).map(image => image.fileName)).toEqual(['a.jpg']); // 搬走的圖要從初稿移除
    expect(imagesOf(1).map(image => image.fileName)).toEqual(['d.jpg', 'b.jpg', 'c.jpg']); // 檔名與網址原樣搬到一修
    expect(String(rows.find(row => Number(row['修改次數']) === 1)?.['圖片來源'])).toBe('manual-move');

    // 目標輪次不存在時要明確擋下來，不可以自動生出一輪。
    const missingRound = await api({ action: 'moveCaseDesignImages', caseId: '26080001', toRound: 5, images: [{ round: 0, url: 'https://lh3.googleusercontent.com/d/a' }] }, token);
    expect(missingRound).toMatchObject({ ok: false });
    expect(String(missingRound.error)).toContain('請先建立那一輪');

    // 沒有 media.manage 權限不能搬。
    const tester = { token: await seedSession('test.user@emctaipei.com', '測試使用者') };
    const denied = await api({ action: 'moveCaseDesignImages', caseId: '26080001', toRound: 1, images: [{ round: 0, url: 'https://lh3.googleusercontent.com/d/a' }] }, String(tester.token));
    expect(denied).toMatchObject({ ok: false });
    expect(String(denied.error)).toContain('media.manage');
  });

  it('nas-refresh upload replaces the same-named image in that round instead of waiting for the next round', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ content: { sha: 'rf-file-sha' }, commit: { sha: 'rf-commit-sha' } }));
    const key = 'test-nas-watcher-key';
    await api({ action: 'addCaseDesignImages', serviceKey: key, caseId: '26080001', round: 0, images: [{ fileName: 'x.png', url: 'https://lh3.googleusercontent.com/d/old1' }, { fileName: 'y.png', url: 'https://lh3.googleusercontent.com/d/y1' }] });
    // 一般 NAS 自動同步：同檔名新版被擋（留給下一輪）。
    const locked = await api({ action: 'addCaseDesignImages', serviceKey: key, source: 'nas-watcher', caseId: '26080001', round: 0, images: [{ fileName: 'x.png', url: 'https://lh3.googleusercontent.com/d/new1' }] });
    expect(locked).toMatchObject({ ignoredImages: 1 });
    // 設計師手動回覆（nas-refresh）：原位置換成新版，不多出一張。
    const refreshed = await api({ action: 'addCaseDesignImages', serviceKey: key, source: 'nas-refresh', caseId: '26080001', round: 0, images: [{ fileName: 'x.png', url: 'https://lh3.googleusercontent.com/d/new1' }, { fileName: 'z.png', url: 'https://lh3.googleusercontent.com/d/z1' }] });
    expect((refreshed.images as { fileName: string; url: string }[]).map(i => `${i.fileName}=${i.url.split('/').pop()}`)).toEqual(['x.png=new1', 'y.png=y1', 'z.png=z1']);
    void token;
  });

  it('cross-case move creates the target case\'s next round (merged-mail classification) but not a gap', async () => {
    const token = await login();
    await seedCase('26080002');
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ content: { sha: 'cls-file-sha' }, commit: { sha: 'cls-commit-sha' } }));
    await api({ action: 'addCaseDesignImages', serviceKey: 'test-nas-watcher-key', caseId: '26080001', round: 0, images: [{ fileName: 'c1.jpg', url: 'https://lh3.googleusercontent.com/d/c1' }] });
    await api({ action: 'addCaseDesignImages', serviceKey: 'test-nas-watcher-key', caseId: '26080001', round: 1, images: [{ fileName: 'c2.jpg', url: 'https://lh3.googleusercontent.com/d/c2' }] });
    await api({ action: 'addCaseDesignImages', serviceKey: 'test-nas-watcher-key', caseId: '26080002', round: 0, images: [{ fileName: 'k.jpg', url: 'https://lh3.googleusercontent.com/d/k' }] });
    const ok = await api({ action: 'moveCaseDesignImages', caseId: '26080001', toCaseId: '26080002', toRound: 1, images: [{ round: 1, url: 'https://lh3.googleusercontent.com/d/c2' }] }, token);
    expect(ok).toMatchObject({ ok: true, moved: 1 });
    const gap = await api({ action: 'moveCaseDesignImages', caseId: '26080001', toCaseId: '26080002', toRound: 5, images: [{ round: 0, url: 'https://lh3.googleusercontent.com/d/c1' }] }, token);
    expect(gap).toMatchObject({ ok: false });
  });

  it('classifyCaseFiles writes the merged-mail classification into each sibling\'s NAS tracking', async () => {
    const token = await login();
    await seedCase('26080002');
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ content: { sha: 'cf-file-sha' }, commit: { sha: 'cf-commit-sha' } }));
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_i, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const db = JSON.parse(stored.json) as DatabaseSnapshot;
      for (const row of db.tables.database.rows) if (row['案件編號'] === '26080001' || row['案件編號'] === '26080002') row['Gmail信件串ID'] = 'thread-x';
      const a = db.tables.database.rows.find(r => r['案件編號'] === '26080001');
      if (a) a['設計圖資料夾清單'] = JSON.stringify([{ path: '客戶/共用', keyword: 'KW' }]);
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(db), 'primary');
    });
    const res = await api({ action: 'classifyCaseFiles', caseId: '26080001', assignments: { 'a.png': '26080001', 'B.png': '26080002' } }, token);
    expect(res).toMatchObject({ ok: true, applied: 2 });
    const listed = await api({ action: 'list' }, token);
    const rows = (listed.rows || listed.data) as Record<string, unknown>[];
    const folders = (id: string) => JSON.parse(String(rows.find(r => (r.id || r['案件編號']) === id)?.designImageFolders || '[]'));
    expect(folders('26080001')).toEqual([{ path: '客戶/共用', keyword: 'KW', pin: ['a'], skip: ['b'] }]);
    expect(folders('26080002')).toEqual([{ path: '客戶/共用', keyword: '', pinOnly: true, pin: ['b'], skip: ['a'] }]);
  });

  it('cross-case image move carries NAS tracking: source skips the moved files, target pins them on the same folder', async () => {
    const token = await login();
    await seedCase('26080002');
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ content: { sha: 'trk-file-sha' }, commit: { sha: 'trk-commit-sha' } }));
    await api({ action: 'update', id: '26080001', row: { id: '26080001', designImageFolderUrl: '客戶/資料夾', designImageFolderKeyword: 'KW', designImageFolders: JSON.stringify([{ path: '客戶/資料夾', keyword: 'KW' }]) } }, token);
    await api({ action: 'addCaseDesignImages', serviceKey: 'test-nas-watcher-key', caseId: '26080001', round: 0, images: [
      { fileName: 'a1.jpg', url: 'https://lh3.googleusercontent.com/d/ta1' },
      { fileName: 'B1.png', url: 'https://lh3.googleusercontent.com/d/tb1' }
    ] });
    const moved = await api({ action: 'moveCaseDesignImages', caseId: '26080001', toCaseId: '26080002', toRound: 0, images: [{ round: 0, url: 'https://lh3.googleusercontent.com/d/tb1' }] }, token);
    expect(moved).toMatchObject({ ok: true, moved: 1 });
    const listed = await api({ action: 'list' }, token);
    const rows = (listed.rows || listed.data) as Record<string, unknown>[];
    const folders = (id: string) => JSON.parse(String(rows.find(r => (r.id || r['案件編號']) === id)?.designImageFolders || '[]'));
    expect(folders('26080001')).toEqual([{ path: '客戶/資料夾', keyword: 'KW', skip: ['b1'] }]);
    expect(folders('26080002')).toEqual([{ path: '客戶/資料夾', keyword: '', pinOnly: true, pin: ['b1'] }]);
  });

  it('moves design images to another case (merged-mail scenario), auto-creating that case\'s draft round and rejecting an unknown target case', async () => {
    const token = await login();
    await seedCase('26080002');
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ content: { sha: 'xmove-file-sha' }, commit: { sha: 'xmove-commit-sha' } }));
    await api({ action: 'addCaseDesignImages', serviceKey: 'test-nas-watcher-key', caseId: '26080001', round: 0, images: [
      { fileName: 'a1.jpg', url: 'https://lh3.googleusercontent.com/d/a1' },
      { fileName: 'b1.jpg', url: 'https://lh3.googleusercontent.com/d/b1' }
    ] });

    const moved = await api({ action: 'moveCaseDesignImages', caseId: '26080001', toCaseId: '26080002', toRound: 0, images: [{ round: 0, url: 'https://lh3.googleusercontent.com/d/b1' }] }, token);
    expect(moved).toMatchObject({ ok: true, caseId: '26080001', toCaseId: '26080002', toRound: 0, moved: 1 });
    // 目標案件收到初稿備份 → 狀態自動改成過稿中
    expect(moved).toMatchObject({ status: '過稿中', statusChanged: true });

    const imagesOf = async (caseId: string) => {
      const records = await api({ action: 'listModificationRecords', ids: [caseId] }, token);
      const row = (records.rows as Record<string, unknown>[]).find(item => Number(item['修改次數']) === 0 && item['案件編號'] === caseId);
      return row ? (JSON.parse(String(row['圖片連結'] || '[]')) as { fileName: string }[]).map(image => image.fileName) : null;
    };
    expect(await imagesOf('26080001')).toEqual(['a1.jpg']);
    expect(await imagesOf('26080002')).toEqual(['b1.jpg']); // 目標案件原本沒有初稿，自動建立

    const unknownCase = await api({ action: 'moveCaseDesignImages', caseId: '26080001', toCaseId: '29990101', toRound: 0, images: [{ round: 0, url: 'https://lh3.googleusercontent.com/d/a1' }] }, token);
    expect(unknownCase).toMatchObject({ ok: false });
    expect(String(unknownCase.error)).toContain('找不到目標案件');
  });

  it('sets the target case to 過稿中 when it receives the 初稿 from another case, but leaves 過稿中／已完成／暫停中 and same-case moves alone', async () => {
    const token = await login();
    await seedCase('26080003', { '狀態': '執行中' });
    await seedCase('26080004', { '狀態': '已完成' });
    await seedCase('26080005', { '狀態': '過稿中' });
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ content: { sha: 'status-move-file-sha' }, commit: { sha: 'status-move-commit-sha' } }));
    await api({ action: 'addCaseDesignImages', serviceKey: 'test-nas-watcher-key', caseId: '26080001', round: 0, images: [
      { fileName: 's1.jpg', url: 'https://lh3.googleusercontent.com/d/s1' },
      { fileName: 's2.jpg', url: 'https://lh3.googleusercontent.com/d/s2' },
      { fileName: 's3.jpg', url: 'https://lh3.googleusercontent.com/d/s3' }
    ] });
    const move = (toCaseId: string, name: string) => api({ action: 'moveCaseDesignImages', caseId: '26080001', toCaseId, toRound: 0, images: [{ round: 0, url: `https://lh3.googleusercontent.com/d/${name}` }] }, token);

    expect(await move('26080003', 's1')).toMatchObject({ ok: true, status: '過稿中', statusChanged: true });
    expect(await move('26080004', 's2')).toMatchObject({ ok: true, status: '已完成', statusChanged: false });
    expect(await move('26080005', 's3')).toMatchObject({ ok: true, status: '過稿中', statusChanged: false });

    const list = await api({ action: 'list' }, token);
    const statusOf = (id: string) => (list.rows as Record<string, unknown>[] | undefined)?.find(row => row.id === id)?.status;
    if (list.rows) {
      expect(statusOf('26080003')).toBe('過稿中');
      expect(statusOf('26080004')).toBe('已完成');
    }
  });

  it('treats the designer-reply photo backup as done when Apps Script already recorded the images, even if Google fails to return the result page', async () => {
    const token = await login();
    const tinyPng = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const state = await runInDurableObject(stub, async (_instance, doState) => doState);
    // 模擬 Apps Script 執行完成時已經回頭寫入修改紀錄（addCaseDesignImages），然後才回 302。
    const recordUploaded = (fileName: string) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      database.tables['修改統計表'].rows.push({ '案件編號': '26080001', '修改次數': '1', '修改內容': '一修', '圖片連結': JSON.stringify([{ fileName, url: 'https://lh3.googleusercontent.com/d/uploaded' }]), '圖片來源': 'mail-inline-upload' });
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    };
    const requested: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
      const url = String(input);
      requested.push(url);
      if (url.startsWith('https://script.google.com/')) {
        recordUploaded('reply-photo.png');
        return new Response(null, { status: 302, headers: { location: 'https://script.googleusercontent.com/macros/echo?user_content_key=x' } });
      }
      return new Response('<html>找不到網頁</html>', { status: 404 });
    });
    const result = await api({ action: 'backupReplyInlineImages', caseId: '26080001', round: 1, images: [{ fileName: 'reply-photo.png', mimeType: 'image/png', base64: tinyPng }] }, token);
    expect(result).toMatchObject({ ok: true, count: 1, confirmedByDatabase: true });
    expect(requested.some(url => url.includes('googleusercontent.com/macros/echo'))).toBe(false);

    // 沒有寫入、結果頁又是錯誤頁：回報可以理解的錯誤，而不是「回應格式錯誤」。
    requested.length = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
      const url = String(input);
      requested.push(url);
      if (url.startsWith('https://script.google.com/')) return new Response(null, { status: 302, headers: { location: 'https://script.googleusercontent.com/macros/echo?user_content_key=y' } });
      return new Response('<html>找不到網頁</html>', { status: 404 });
    });
    const failed = await api({ action: 'backupReplyInlineImages', caseId: '26080001', round: 1, images: [{ fileName: 'never-saved.png', mimeType: 'image/png', base64: tinyPng }] }, token);
    expect(failed).toMatchObject({ ok: false });
    expect(String(failed.error)).toContain('暫時沒有回應');
    expect(requested.some(url => url.includes('user_content_key=y'))).toBe(true);
  });

  it('backs up photos uploaded inside a designer reply into the reply round of 修改紀錄 via the Apps Script case design uploader', async () => {
    const token = await login();
    const tinyPng = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    let sent: Record<string, unknown> | null = null;
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      expect(String(input)).toBe('https://script.google.com/macros/s/AKfycbzgK-0G-MQ1xk3veoI19aFWgkRA6jvsMvFa2TPC8jax9sDf5GUCXUT9h-iqwu0VZDjZ/exec');
      sent = JSON.parse(String(init?.body));
      return Response.json({ success: true, count: 2, imageUrls: ['https://lh3.googleusercontent.com/d/a', 'https://lh3.googleusercontent.com/d/b'], jsonRevision: 9 });
    });

    const result = await api({
      action: 'backupReplyInlineImages',
      caseId: '26080001',
      round: 1,
      images: [
        { fileName: 'fix-1.png', mimeType: 'image/png', base64: `data:image/png;base64,${tinyPng}` },
        { fileName: 'fix-2.png', mimeType: 'image/png', base64: tinyPng },
        { fileName: 'notes.pdf', mimeType: 'application/pdf', base64: 'JVBERi0x' }
      ]
    }, token);

    expect(result).toMatchObject({ ok: true, action: 'backupReplyInlineImages', caseId: '26080001', round: 1, count: 2 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = sent as unknown as Record<string, unknown>;
    // 走 Apps Script 既有的 NAS 上傳入口與服務金鑰，來源標成信件照片備份（不套用 NAS 檔名鎖）。
    expect(body).toMatchObject({ action: 'uploadCaseDesignImages', serviceKey: 'test-nas-watcher-key', caseId: '26080001', round: 1, source: 'mail-inline-upload' });
    const images = body.images as Record<string, string>[];
    // 非圖片的附件不備份；data URL 前綴會被拿掉。
    expect(images.map(image => image.fileName)).toEqual(['fix-1.png', 'fix-2.png']);
    expect(images.every(image => image.base64 === tinyPng)).toBe(true);
    // 同內容的照片得到同一把防重鍵，Apps Script 會找到同一個 Drive 檔案、修改紀錄不會重複。
    expect(images[0].dedupeKey).toMatch(/^[a-f0-9]{64}$/);
    expect(images[1].dedupeKey).toBe(images[0].dedupeKey);

    // 沒有圖片就不呼叫 Apps Script。
    const empty = await api({ action: 'backupReplyInlineImages', caseId: '26080001', round: 1, images: [] }, token);
    expect(empty).toMatchObject({ ok: true, count: 0 });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // 沒登入不能備份。
    const denied = await api({ action: 'backupReplyInlineImages', caseId: '26080001', round: 1, images: [{ fileName: 'a.png', mimeType: 'image/png', base64: tinyPng }] });
    expect(denied).toMatchObject({ ok: false });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('labels a round created by a mail photo backup as such instead of as a NAS auto-sync', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ content: { sha: 'mail-photo-file-sha' }, commit: { sha: 'mail-photo-commit-sha' } }));
    const result = await api({
      action: 'addCaseDesignImages',
      serviceKey: 'test-nas-watcher-key',
      caseId: '26080001',
      round: 0,
      images: [{ fileName: 'fix.jpg', url: 'https://lh3.googleusercontent.com/d/mail-photo' }],
      source: 'mail-inline-upload'
    });
    expect(result).toMatchObject({ ok: true, round: 0 });
    expect((result.record as Record<string, unknown>)['修改內容']).toBe('初稿完成（信件照片備份）');
    expect((result.record as Record<string, unknown>)['修改人']).toBe('信件照片備份');
    expect((result.record as Record<string, unknown>)['圖片來源']).toBe('mail-inline-upload');
  });

  it('backs up the database table to the spreadsheet by matching column names only, and rejects when the secret is missing', async () => {
    const token = await login();
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      expect(String(input)).toBe('https://script.google.com/macros/s/AKfycbzgK-0G-MQ1xk3veoI19aFWgkRA6jvsMvFa2TPC8jax9sDf5GUCXUT9h-iqwu0VZDjZ/exec');
      const body = JSON.parse(String(init?.body));
      expect(body.action).toBe('backupDatabaseTableToSheet');
      expect(body.serviceKey).toBe('test-database-backup-key');
      expect(body.primaryKey).toBe('案件編號');
      expect(body.headers).toContain('修改次數');
      expect(body.headers).not.toContain('時間標記');
      expect(body.rows.find((row: Record<string, unknown>) => row['案件編號'] === '26080001')).toBeTruthy();
      return Response.json({ success: true, matchedColumns: 20, updated: 1, appended: 0, sheetName: 'database', updatedAt: '2026-08-13T09:00:00.000Z' });
    });

    const result = await api({ action: 'backupDatabaseToSheet' }, token);
    expect(result).toMatchObject({ ok: true, matchedColumns: 20, updated: 1, appended: 0, sheetName: 'database' });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const denied = await api({ action: 'backupDatabaseToSheet' });
    expect(denied).toMatchObject({ ok: false });
  });

  it('gates the Gmail feature behind request.mail, connects an account, sends one case mail, blocks a second send, and refreshes an expired access token before reading the thread', async () => {
    const tester = { token: await seedSession('test.user@emctaipei.com', '測試使用者') };
    const token = String(tester.token);

    const blocked = await api({ action: 'gmailOauthConnect', code: 'auth-code', redirectUri: 'https://emc-art.com' }, token);
    expect(blocked).toMatchObject({ ok: false, error: '此帳號沒有「request.mail」權限' });

    await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://oauth2.googleapis.com/token') {
        const body = new URLSearchParams(String(init?.body));
        expect(body.get('client_id')).toBe('910684492076-ehgnu9u5sbgir0lm6pscdlaj0vgcsrpu.apps.googleusercontent.com');
        expect(body.get('client_secret')).toBe('test-gmail-oauth-secret');
        if (body.get('grant_type') === 'authorization_code') {
          expect(body.get('code')).toBe('auth-code');
          return Response.json({ access_token: 'gmail-access-1', refresh_token: 'gmail-refresh-1', expires_in: 3600 });
        }
        throw new Error(`unexpected token grant_type: ${body.get('grant_type')}`);
      }
      if (url === 'https://www.googleapis.com/oauth2/v2/userinfo') {
        return Response.json({ email: 'designer.mailbox@gmail.com' });
      }
      throw new Error(`unexpected fetch during connect: ${url}`);
    });
    const connected = await api({ action: 'gmailOauthConnect', code: 'auth-code', redirectUri: 'https://emc-art.com' }, token);
    expect(connected).toMatchObject({ ok: true, gmailAddress: 'designer.mailbox@gmail.com' });

    const status = await api({ action: 'gmailStatus' }, token);
    expect(status).toMatchObject({ ok: true, connected: true, gmailAddress: 'designer.mailbox@gmail.com' });

    let githubPutCount = 0;
    let capturedRaw = '';
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-1');
        const body = JSON.parse(String(init?.body));
        expect(typeof body.raw).toBe('string');
        capturedRaw = body.raw;
        return Response.json({ id: 'gmail-msg-1', threadId: 'gmail-thread-1' });
      }
      if (url.startsWith('https://api.github.com/')) {
        githubPutCount += 1;
        return Response.json({ content: { sha: `sha-${githubPutCount}` }, commit: { sha: `commit-${githubPutCount}` } });
      }
      throw new Error(`unexpected fetch during send: ${url}`);
    });
    const sentBodyHtml = 'Hi，這是測試信件內容<br><br>參考連結：<a href="https://example.com/brief">簡報連結</a><br><img src="cid:machi-test@inline">';
    const sentSignatureHtml = '<strong>Machi</strong> 敬上';
    const sent = await api({
      action: 'sendCaseMail', caseId: '26080001',
      to: '設計師 <designer@emctaipei.com>', cc: '客戶窗口 <client@example.com>',
      subject: '【26080001】測試客戶_Worker 測試案件', bodyHtml: sentBodyHtml, signatureHtml: sentSignatureHtml,
      inlineImages: [{ contentId: 'machi-test@inline', fileName: '測試.png', mimeType: 'image/png', base64: 'iVBORw0KGgo=' }]
    }, token);
    expect(sent).toMatchObject({ ok: true, threadId: 'gmail-thread-1', gmailMessageId: 'gmail-msg-1' });
    // 含照片時外層是 multipart/related，裡面保留 multipart/alternative 與 CID 內嵌圖片。
    const decodedMime = decodeBase64UrlText(capturedRaw);
    expect(decodedMime).toContain('Content-Type: multipart/related');
    expect(decodedMime).toContain('Content-Type: multipart/alternative');
    expect(decodedMime).toContain('Content-ID: <machi-test@inline>');
    expect(decodedMime).toContain('Content-Disposition: inline; filename="inline-1.png"');
    const extractPart = (contentType: string) => {
      const match = decodedMime.match(new RegExp(`Content-Type: ${contentType}[\\s\\S]*?\\r\\n\\r\\n([\\s\\S]*?)(?=\\r\\n--|$)`, 'i'));
      return decodeBase64UrlText((match?.[1] || '').replace(/\r?\n/g, ''));
    };
    const plainPartBody = extractPart('text/plain');
    expect(plainPartBody).toContain('簡報連結');
    expect(plainPartBody).not.toContain('<a href');
    expect(plainPartBody).toContain('\n\nMachi 敬上');
    expect(plainPartBody).not.toContain('-- \n');
    const htmlPartBody = extractPart('text/html');
    expect(htmlPartBody).toContain(sentBodyHtml);
    expect(htmlPartBody).toContain(`<div>${sentSignatureHtml}</div>`);
    expect(htmlPartBody).not.toContain('class="gmail_signature"');
    expect(htmlPartBody).not.toContain('data-smartmail="gmail_signature"');
    // 收件人／副本的中文顯示名必須依 RFC 2047 編碼，標頭段落本身只能是 ASCII——否則部分郵件用戶端（含 Gmail 本身）在收件匣清單會把顯示名顯示成亂碼。
    const headerSection = decodedMime.slice(0, decodedMime.indexOf('\r\n\r\n'));
    expect(headerSection).toContain('To: =?UTF-8?B?');
    expect(headerSection).toContain('<designer@emctaipei.com>');
    expect(headerSection).toContain('Cc: =?UTF-8?B?');
    expect(headerSection).toContain('<client@example.com>');
    expect(/^[\x00-\x7f]*$/.test(headerSection)).toBe(true);

    const listed = await api({ action: 'list' }, token);
    const caseRow = (listed.rows as Array<Record<string, unknown>>).find(row => row.id === '26080001');
    expect(caseRow).toMatchObject({ gmailThreadId: 'gmail-thread-1', gmailThreadOwnerAccount: 'test.user@emctaipei.com' });

    const secondSend = await api({
      action: 'sendCaseMail', caseId: '26080001', to: 'designer@emctaipei.com', subject: '再寄一次', bodyText: '不應該成功'
    }, token);
    expect(secondSend).toMatchObject({ ok: false, reason: 'THREAD_EXISTS' });

    // 2026-08-19 起查看/回覆信件串需要同時通過兩層檢查：①客戶別「權限設定」白名單（或一般角色 request.mail），
    // ②這個帳號的 email 有沒有出現在信件串本身的收件人/寄件人/副本裡（accountIsGmailThreadParticipant）——這裡
    // 專門驗證第②層：admin@emctaipei.com（每日 shortcut 密碼登入的管理者帳號，一律不受客戶別白名單限制）故意
    // 拿來測試「客戶別權限沒問題、但不是這封信的相關人」這種情境，應該被擋下；designer@emctaipei.com 確實出現
    // 在下面 mock 訊息的 From/To 裡，用 seedSession 直接模擬「這個帳號已經登入」，不需要它在「設定」／「帳號
    // 權限」表裡有任何資料——但因為它預設的「一般使用者」角色範本沒有 request.mail，這裡額外把它加進客戶別
    // 白名單（跟發信的第①層要求一致），讓測試能精準只驗證第②層的討論串相關人判斷。
    const adminToken = await seedSession('admin@emctaipei.com', '管理員');
    // test.user 自己是這條信件串的寄件帳號，稍後（threadAfterRefresh）還要再用它讀一次信，一併加進白名單
    // 才不會因為客戶別白名單一旦非空就不再看一般角色權限（取代不是疊加）而被自己的白名單意外擋下。
    await seedCustomerOwner('測試客戶', 'designer@emctaipei.com');
    await seedCustomerOwner('測試客戶', 'test.user@emctaipei.com');
    const designerToken = await seedSession('designer@emctaipei.com');
    await seedGmailTokens('designer@emctaipei.com', 'gmail-access-designer', 'designer@emctaipei.com');

    const plainTextBody = 'Hi，這是設計師的回覆內容';
    const originalMessageBody = 'A. 設計簡報：P26~P30';
    const originalMessageUrl = 'https://example.com/design-brief#p26';
    const plainTextBodyBase64Url = toBase64Url(`${plainTextBody}\n\n設計師簽名檔\n\nOn Mon, 17 Aug 2026 at 10:00, test.user@emctaipei.com wrote:\n> ${originalMessageBody}`);
    // 第二封信刻意用 multipart/mixed 夾帶一張圖片附件（有 attachmentId），驗證瀏覽信件串時內嵌圖片會被抓回來顯示。
    const mockThreadMessages = [
      {
        id: 'gmail-msg-1', snippet: '',
        payload: {
          mimeType: 'text/html', body: { data: toBase64Url(`<p>A. 設計簡報：<a href="${originalMessageUrl}">P26~P30</a></p><div class="gmail_signature"><a href="https://example.com/signature">簽名連結</a></div><div class="gmail_quote"><a href="https://example.com/quoted">引用連結</a></div>`) },
          headers: [
            { name: 'From', value: 'test.user@emctaipei.com' }, { name: 'To', value: 'designer@emctaipei.com' },
            { name: 'Date', value: 'Mon, 17 Aug 2026 10:00:00 +0800' }
          ]
        }
      },
      {
        id: 'gmail-msg-2', snippet: plainTextBody,
        payload: {
          mimeType: 'multipart/mixed',
          headers: [
            { name: 'From', value: 'designer@emctaipei.com' }, { name: 'To', value: 'test.user@emctaipei.com' },
            { name: 'Cc', value: 'client@example.com' },
            // 刻意用 UTC 標示（+0000），驗證顯示時真的有轉換成台北時區，不是原封不動把標頭字串丟給使用者看——
            // 這個時間換算成台北時間是 11:00（+8 小時），如果沒有正確轉換，顯示出來會誤判成 03:00。
            { name: 'Date', value: 'Mon, 17 Aug 2026 03:00:00 +0000' }, { name: 'Message-Id', value: '<msg2@mail.gmail.com>' },
            { name: 'References', value: '<msg1@mail.gmail.com>' }, { name: 'Subject', value: 'Re: 測試主旨' }
          ],
          parts: [
            { mimeType: 'text/plain', body: { data: plainTextBodyBase64Url } },
            { mimeType: 'image/png', filename: 'reply-photo.png', body: { attachmentId: 'gmail-att-1', size: 12 } }
          ]
        }
      }
    ];

    // 讀信件串：admin（不是相關人）應該直接被擋下，只呼叫了 thread 端點，完全不會走到抓圖片附件那一步
    // （權限檢查在抓圖片之前）。
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === `https://gmail.googleapis.com/gmail/v1/users/me/threads/gmail-thread-1?format=full`) {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-1');
        return Response.json({ id: 'gmail-thread-1', messages: mockThreadMessages });
      }
      throw new Error(`unexpected fetch while a non-participant reads: ${url}`);
    });
    const rejectedRead = await api({ action: 'getCaseMailThread', caseId: '26080001' }, adminToken);
    expect(rejectedRead).toMatchObject({ ok: false, reason: 'GMAIL_THREAD_NOT_PARTICIPANT' });

    // designer（確實是相關人）讀信件串應該成功，只回傳純文字內容，且第二封信的圖片附件要被抓回來轉成 data: URI。
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === `https://gmail.googleapis.com/gmail/v1/users/me/threads/gmail-thread-1?format=full`) {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-1');
        return Response.json({ id: 'gmail-thread-1', messages: mockThreadMessages });
      }
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/gmail-msg-2/attachments/gmail-att-1') {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-1');
        return Response.json({ attachmentId: 'gmail-att-1', size: 12, data: toBase64Url('fake-image-bytes') });
      }
      throw new Error(`unexpected fetch during thread read: ${url}`);
    });
    const thread = await api({ action: 'getCaseMailThread', caseId: '26080001', signatureHtml: '<b>設計師簽名檔</b>' }, designerToken);
    expect(thread.ok).toBe(true);
    // 2026-08-20：getCaseMailThread 現在也會算出「回覆全部」風格的建議收件人／副本一併回傳，給前端信件編輯器
    // 預先帶入、使用者可以再修改——跟下面 replyCaseMail 沒有帶 to/cc 時會用的 fallback 是同一套計算方式
    // （computeReplySuggestion），這裡先確認回傳值本身正確：目前回信者是 designer，最後一封信也是 designer
    // 寄給 test.user，因此應回給 test.user；副本扣掉自己與回覆對象後只剩 client@example.com。
    expect(thread.replyFrom).toBe('designer@emctaipei.com');
    expect(thread.suggestedTo).toBe('test.user@emctaipei.com');
    expect(thread.suggestedCc).toBe('client@example.com');
    const messages = thread.messages as Array<Record<string, unknown>>;
    expect(messages).toHaveLength(2);
    expect(messages[0]).toMatchObject({
      bodyText: originalMessageBody,
      links: [{ text: 'P26~P30', url: originalMessageUrl }]
    });
    expect(messages[1]).toMatchObject({
      from: 'designer@emctaipei.com', to: 'test.user@emctaipei.com', cc: 'client@example.com',
      bodyText: plainTextBody, date: '2026/08/17 11:00'
    });
    const secondMessageImages = messages[1].images as Array<{ dataUrl: string }>;
    expect(secondMessageImages).toHaveLength(1);
    expect(secondMessageImages[0].dataUrl.startsWith('data:image/png;base64,')).toBe(true);

    // 回覆：admin（不是相關人）應該被擋下；designer（相關人）應該成功——歷史用原寄件者 token 讀取，
    // 但送出必須使用 designer 自己的 token。原 threadId 屬於 test.user 的信箱，不能傳給 designer 的 Gmail API。
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/gmail-thread-1?format=full') {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-1');
        return Response.json({ id: 'gmail-thread-1', messages: mockThreadMessages });
      }
      // 跨帳號回信（designer≠owner）現在會先用寄件帳號自己的 token 查一次 rfc822msgid，找不到對應的
      // threadId（這裡刻意模擬設計師自己的信箱裡沒有這封信的副本）就照舊不帶 threadId 建立新訊息，
      // 驗證這條「查不到就安全退回舊行為」的路徑不會擋住整封回信送出。
      if (url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/messages?')) {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-designer');
        expect(url).toContain(encodeURIComponent('rfc822msgid:msg2@mail.gmail.com'));
        return Response.json({ messages: [] });
      }
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-designer');
        const body = JSON.parse(String(init?.body));
        expect(body.threadId).toBeUndefined();
        // 最後一封信是 designer 自己寄給 test.user，所以新回覆要給 test.user，不可變成設計師寄給自己。
        const decodedRaw = decodeBase64UrlText(String(body.raw));
        expect(decodedRaw).toContain('To: test.user@emctaipei.com');
        // 副本比照「回覆全部」：上一封信（msg2）的收件人 test.user@emctaipei.com 與副本 client@example.com
        // 都要留住，扣掉這次的回覆對象（designer@emctaipei.com）本身與寄件帳號自己（test.user@emctaipei.com）——
        // 精確只比對標頭段落的 Cc 那一行，不是整段 raw text，避免跟引用內文裡出現的同一組 email 混在一起判斷。
        const headerSection = decodedRaw.slice(0, decodedRaw.indexOf('\r\n\r\n'));
        const ccHeaderLine = headerSection.split(/\r\n(?!\s)/).find(line => line.startsWith('Cc:'));
        expect(ccHeaderLine).toBe('Cc: client@example.com');
        expect(decodedRaw).toContain('In-Reply-To: <msg2@mail.gmail.com>');
        expect(decodedRaw).toContain('References: <msg1@mail.gmail.com> <msg2@mail.gmail.com>');
        const extractReplyPart = (contentType: string) => {
          const match = decodedRaw.match(new RegExp(`Content-Type: ${contentType}[\\s\\S]*?\\r\\n\\r\\n([\\s\\S]*?)(?=\\r\\n--|$)`, 'i'));
          return decodeBase64UrlText((match?.[1] || '').replace(/\r?\n/g, ''));
        };
        const replyPlainText = extractReplyPart('text/plain');
        expect(replyPlainText).toContain('收到，謝謝回報');
        expect(replyPlainText).toContain('test.user@emctaipei.com 寫道：');
        expect(replyPlainText).toContain(`> ${originalMessageBody}`);
        expect(replyPlainText).toContain('designer@emctaipei.com 寫道：');
        expect(replyPlainText).toContain(`> ${plainTextBody}`);
        expect(replyPlainText.split(originalMessageBody)).toHaveLength(2);
        expect(replyPlainText.split(plainTextBody)).toHaveLength(2);
        const replyHtml = extractReplyPart('text/html');
        expect(replyHtml).toContain('收到，謝謝回報');
        expect(replyHtml).toContain('class="gmail_quote"');
        expect(replyHtml).toContain(originalMessageBody);
        // 引用區塊沿用 Gmail 自己的標記，Gmail 才會剛好從這裡開始收合，不會把簽名檔一起吃進去。
        expect(replyHtml).toContain('class="gmail_attr"');
        expect(replyHtml).toContain(`<blockquote class="gmail_quote" style="margin:0px 0px 0px 0.8ex;border-left:1px solid rgb(204,204,204);padding-left:1ex">${plainTextBody}`);
        return Response.json({ id: 'gmail-msg-3', threadId: 'gmail-thread-1' });
      }
      throw new Error(`unexpected fetch during reply: ${url}`);
    });
    const rejectedReply = await api({ action: 'replyCaseMail', caseId: '26080001', bodyText: '不應該成功' }, adminToken);
    expect(rejectedReply).toMatchObject({ ok: false, reason: 'GMAIL_THREAD_NOT_PARTICIPANT' });
    const replied = await api({
      action: 'replyCaseMail', caseId: '26080001', bodyText: '收到，謝謝回報', signatureHtml: '<b>設計師簽名檔</b>'
    }, designerToken);
    expect(replied).toMatchObject({ ok: true, gmailMessageId: 'gmail-msg-3' });

    // 2026-08-20：信件編輯器新增可編輯的收件人／副本欄位——前端這次如果帶了 to/cc，要直接採用，不能被
    // computeReplySuggestion 算出的「回覆全部」預設值蓋掉；cc 傳空字串代表使用者在編輯器裡手動清空副本，
    // 同樣要真的生效（不是被當成「沒帶」而 fallback 回自動算出的 client@example.com）。
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/gmail-thread-1?format=full') {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-1');
        return Response.json({ id: 'gmail-thread-1', messages: mockThreadMessages });
      }
      if (url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/messages?')) {
        return Response.json({ messages: [] });
      }
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-designer');
        const body = JSON.parse(String(init?.body));
        expect(body.threadId).toBeUndefined();
        const decodedRaw = decodeBase64UrlText(String(body.raw));
        const headerSection = decodedRaw.slice(0, decodedRaw.indexOf('\r\n\r\n'));
        expect(headerSection.split(/\r\n(?!\s)/).find(line => line.startsWith('To:'))).toBe('To: custom-recipient@example.com');
        // 沒有任何 Cc 標頭——不是自動算出來的 client@example.com，也不是空字串的 Cc 標頭，而是整行都不存在。
        expect(headerSection.split(/\r\n(?!\s)/).some(line => line.startsWith('Cc:'))).toBe(false);
        return Response.json({ id: 'gmail-msg-4', threadId: 'gmail-thread-1' });
      }
      throw new Error(`unexpected fetch during reply with manual to/cc: ${url}`);
    });
    const repliedWithOverride = await api({
      action: 'replyCaseMail', caseId: '26080001', bodyText: '手動改過收件人的回覆',
      to: 'custom-recipient@example.com', cc: ''
    }, designerToken);
    expect(repliedWithOverride).toMatchObject({ ok: true, gmailMessageId: 'gmail-msg-4' });

    // 2026-09-18：信件串最後一封是草稿（排程寄信建立的 Gmail 草稿、或使用者自己沒寄出的回覆）時，草稿
    // 常常沒有 Message-Id，以前回信會直接失敗，或 In-Reply-To 指向沒寄出的信而接不進原信件串。讀信與回信
    // 都要略過草稿／垃圾桶／垃圾郵件，回覆最後一封真的寄出去的信（msg2）。
    const draftMessage = {
      id: 'gmail-draft-1', labelIds: ['DRAFT'], snippet: '還沒寄出的草稿',
      payload: {
        mimeType: 'text/plain', body: { data: toBase64Url('還沒寄出的草稿內容') },
        headers: [{ name: 'From', value: 'test.user@emctaipei.com' }, { name: 'To', value: 'someone-else@example.com' }, { name: 'Subject', value: 'Re: 測試主旨' }]
      }
    };
    const trashedMessage = { ...draftMessage, id: 'gmail-trash-1', labelIds: ['TRASH'] };
    const threadWithDraft = [...mockThreadMessages, draftMessage, trashedMessage];
    let draftAwareRaw = '';
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/gmail-thread-1?format=full') {
        return Response.json({ id: 'gmail-thread-1', messages: threadWithDraft });
      }
      if (url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/messages?')) return Response.json({ messages: [] });
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
        draftAwareRaw = decodeBase64UrlText(String(JSON.parse(String(init?.body)).raw));
        return Response.json({ id: 'gmail-msg-5', threadId: 'gmail-thread-1' });
      }
      if (url.includes('/attachments/')) return Response.json({ data: toBase64Url('img') });
      throw new Error(`unexpected fetch with a draft in the thread: ${url}`);
    });
    const draftAwareReply = await api({ action: 'replyCaseMail', caseId: '26080001', bodyText: '略過草稿的回覆', to: 'test.user@emctaipei.com' }, designerToken);
    expect(draftAwareReply).toMatchObject({ ok: true, gmailMessageId: 'gmail-msg-5' });
    expect(draftAwareRaw).toContain('In-Reply-To: <msg2@mail.gmail.com>');
    expect(draftAwareRaw).not.toContain('還沒寄出的草稿內容');
    const draftAwareThread = await api({ action: 'getCaseMailThread', caseId: '26080001' }, designerToken);
    expect((draftAwareThread.messages as unknown[]).length).toBe(2);

    // 2026-12-28（26120205）：退信通知排在信件串最後一封時，回信的收件人被帶成 mailer-daemon，信寄給機器人、
    // 專案負責人收不到。建議收件人、回覆對象、主旨都要跳過退信通知與先前誤寄給退信地址的信。
    const daemon = 'Mail Delivery Subsystem <mailer-daemon@googlemail.com>';
    const bounceMessage = {
      id: 'gmail-bounce-1', snippet: '', payload: {
        mimeType: 'text/plain', body: { data: toBase64Url('找不到地址，退信內容') },
        headers: [
          { name: 'From', value: daemon }, { name: 'To', value: 'test.user@emctaipei.com' },
          { name: 'Message-Id', value: '<bounce1@mail.gmail.com>' }, { name: 'Subject', value: 'Delivery Status Notification (Failure)' }
        ]
      }
    };
    const misdirectedReply = {
      id: 'gmail-misdirected-1', snippet: '', payload: {
        mimeType: 'text/plain', body: { data: toBase64Url('誤寄給機器人的回覆') },
        headers: [
          { name: 'From', value: 'designer@emctaipei.com' }, { name: 'To', value: daemon },
          { name: 'Message-Id', value: '<misdirected@mail.gmail.com>' }, { name: 'Subject', value: 'Re: Delivery Status Notification (Failure)' }
        ]
      }
    };
    const beforeBounce = await (async () => {
      vi.spyOn(globalThis, 'fetch').mockImplementation(async input => String(input).includes('/attachments/')
        ? Response.json({ data: toBase64Url('img') }) : Response.json({ id: 'gmail-thread-1', messages: mockThreadMessages }));
      return api({ action: 'getCaseMailThread', caseId: '26080001' }, designerToken);
    })();
    const bounceRaws: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/gmail-thread-1?format=full') {
        return Response.json({ id: 'gmail-thread-1', messages: [...mockThreadMessages, bounceMessage, misdirectedReply] });
      }
      if (url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/messages?')) return Response.json({ messages: [] });
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
        bounceRaws.push(decodeBase64UrlText(String(JSON.parse(String(init?.body)).raw)));
        return Response.json({ id: 'gmail-msg-6', threadId: 'gmail-thread-1' });
      }
      if (url.includes('/attachments/')) return Response.json({ data: toBase64Url('img') });
      throw new Error(`unexpected fetch with a bounce in the thread: ${url}`);
    });
    const bounceThread = await api({ action: 'getCaseMailThread', caseId: '26080001' }, designerToken);
    expect(bounceThread).toMatchObject({ ok: true, suggestedTo: beforeBounce.suggestedTo, suggestedCc: beforeBounce.suggestedCc });
    expect(String(bounceThread.suggestedTo)).toContain('@');
    // 讀信畫面仍看得到退信通知。
    expect((bounceThread.messages as unknown[]).length).toBe(4);
    // 舊分頁或暫存草稿仍帶著退信地址時，後端改用正確的收件人。
    const bounceReply = await api({ action: 'replyCaseMail', caseId: '26080001', bodyText: '初稿請查收', to: daemon, cc: '' }, designerToken);
    expect(bounceReply).toMatchObject({ ok: true, gmailMessageId: 'gmail-msg-6' });
    expect(bounceRaws).toHaveLength(1);
    expect(bounceRaws[0]).toContain('In-Reply-To: <msg2@mail.gmail.com>');
    expect(bounceRaws[0].slice(0, bounceRaws[0].indexOf('\r\n\r\n'))).not.toMatch(/mailer-daemon/i);

    // 2026-12-29（26120202）：讀信件串斷線後的重試帶 skipImages，不抓圖但收件人照常帶出；圖片合計太大時也略過。
    const bigImageThread = [...mockThreadMessages, {
      id: 'gmail-big', snippet: '', payload: {
        mimeType: 'multipart/mixed',
        headers: [{ name: 'From', value: 'test.user@emctaipei.com' }, { name: 'To', value: 'designer@emctaipei.com' }, { name: 'Message-Id', value: '<big@mail.gmail.com>' }, { name: 'Subject', value: '測試主旨' }],
        parts: [
          { mimeType: 'text/plain', body: { data: toBase64Url('大圖') } },
          { mimeType: 'image/png', headers: [], body: { attachmentId: 'too-big', size: 16 * 1024 * 1024 } }
        ]
      }
    }];
    const fetchedImages: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
      const url = String(input);
      if (url.includes('/attachments/')) { fetchedImages.push(url); return Response.json({ data: toBase64Url('img') }); }
      return Response.json({ id: 'gmail-thread-1', messages: bigImageThread });
    });
    const lightThread = await api({ action: 'getCaseMailThread', caseId: '26080001', skipImages: true }, designerToken);
    expect(lightThread).toMatchObject({ ok: true, suggestedTo: 'test.user@emctaipei.com' });
    expect(Number(lightThread.imagesSkipped)).toBeGreaterThan(0);
    expect(fetchedImages).toEqual([]);
    const cappedThread = await api({ action: 'getCaseMailThread', caseId: '26080001' }, designerToken);
    expect(cappedThread).toMatchObject({ ok: true, imagesSkipped: 1 });
    expect(fetchedImages.length).toBeGreaterThan(0);
    expect(fetchedImages.some(url => url.includes('too-big'))).toBe(false);

    // 2026-12-28（26120205）：寄件人自己的信箱沒有最後一封、但有更早的一封時，仍要接回同一條信件串；
    // 完全找不到時要回報 threaded:false 與原因，不能悄悄寄成獨立的一封。
    const threadSends: Array<Record<string, unknown>> = [];
    let ownMailboxHas = '<msg1@mail.gmail.com>';
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/gmail-thread-1?format=full') return Response.json({ id: 'gmail-thread-1', messages: mockThreadMessages });
      if (url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/messages?')) {
        const query = new URL(url).searchParams.get('q') || '';
        return Response.json({ messages: ownMailboxHas && `<${query.replace('rfc822msgid:', '')}>` === ownMailboxHas ? [{ id: 'own-1', threadId: 'designer-own-thread' }] : [] });
      }
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
        threadSends.push(JSON.parse(String(init?.body)));
        return Response.json({ id: 'gmail-msg-7', threadId: 'designer-own-thread' });
      }
      throw new Error(`unexpected fetch while locating the own thread: ${url}`);
    });
    const olderOwned = await api({ action: 'replyCaseMail', caseId: '26080001', bodyText: '接回較早的信', to: 'test.user@emctaipei.com' }, designerToken);
    expect(olderOwned).toMatchObject({ ok: true, threaded: true });
    expect(threadSends[0].threadId).toBe('designer-own-thread');
    ownMailboxHas = '';
    const notOwned = await api({ action: 'replyCaseMail', caseId: '26080001', bodyText: '信箱裡沒有原信', to: 'test.user@emctaipei.com' }, designerToken);
    expect(notOwned).toMatchObject({ ok: true, threaded: false, threadNote: '寄件人信箱裡找不到原信件串' });
    expect(threadSends[1].threadId).toBeUndefined();

    // 「串信」綁定的信件串就在綁定者自己的信箱裡；本人可能是密件副本或透過群組信箱收到，標頭沒有自己，
    // 也要能讀、能回。
    const bccOnlyThread = [{
      id: 'gmail-msg-bcc', snippet: '', payload: {
        mimeType: 'text/plain', body: { data: toBase64Url('客戶寄給群組信箱') },
        headers: [
          { name: 'From', value: 'client@example.com' }, { name: 'To', value: 'group@emctaipei.com' },
          { name: 'Message-Id', value: '<bcc@mail.gmail.com>' }, { name: 'Subject', value: '客戶需求' }
        ]
      }
    }];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/gmail-thread-1?format=full') return Response.json({ id: 'gmail-thread-1', messages: bccOnlyThread });
      throw new Error(`unexpected fetch for the owner-only thread: ${url}`);
    });
    const ownerRead = await api({ action: 'getCaseMailThread', caseId: '26080001' }, token);
    expect(ownerRead.ok).toBe(true);
    const outsiderRead = await api({ action: 'getCaseMailThread', caseId: '26080001' }, designerToken);
    expect(outsiderRead).toMatchObject({ ok: false, reason: 'GMAIL_THREAD_NOT_PARTICIPANT' });

    // 手動把 access token 改成已過期，驗證下一次呼叫會先用 refresh_token 換一組新的再讀信。
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => {
      state.storage.sql.exec('UPDATE gmail_tokens SET access_token_expires_at = ? WHERE account = ?', 1, 'test.user@emctaipei.com');
    });
    let refreshedAccessTokenUsed = false;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://oauth2.googleapis.com/token') {
        const body = new URLSearchParams(String(init?.body));
        expect(body.get('grant_type')).toBe('refresh_token');
        expect(body.get('refresh_token')).toBe('gmail-refresh-1');
        return Response.json({ access_token: 'gmail-access-2', expires_in: 3600 });
      }
      if (url === `https://gmail.googleapis.com/gmail/v1/users/me/threads/gmail-thread-1?format=full`) {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-2');
        refreshedAccessTokenUsed = true;
        // 至少要有一封信讓 test.user（寄件帳號本人）通過「是不是這封信的相關人」檢查，真實的 Gmail 信件串
        // 本來就不可能是空的（至少有當初寄出的那一封）；這裡不需要圖片附件，用簡化過、沒有圖片的單封信即可。
        return Response.json({
          id: 'gmail-thread-1',
          messages: [{
            id: 'gmail-msg-1', snippet: '', payload: {
              mimeType: 'text/plain', body: { data: toBase64Url('') },
              headers: [{ name: 'From', value: 'test.user@emctaipei.com' }, { name: 'To', value: 'designer@emctaipei.com' }]
            }
          }]
        });
      }
      throw new Error(`unexpected fetch during token refresh: ${url}`);
    });
    const threadAfterRefresh = await api({ action: 'getCaseMailThread', caseId: '26080001' }, token);
    expect(threadAfterRefresh.ok).toBe(true);
    expect(refreshedAccessTokenUsed).toBe(true);

    // 中斷連線：Google 撤銷呼叫失敗也不擋斷線，DO 端的紀錄一樣會被清掉。
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => { throw new Error('network down'); });
    const disconnected = await api({ action: 'gmailDisconnect' }, token);
    expect(disconnected).toMatchObject({ ok: true });
    const statusAfterDisconnect = await api({ action: 'gmailStatus' }, token);
    expect(statusAfterDisconnect).toMatchObject({ ok: true, connected: false });
  });

  it('sendCaseMail can attach arbitrary non-image files (not just inline images) via multipart/mixed, safely encodes a non-ASCII filename with RFC 2231 star-encoding plus an ASCII fallback, strips CR/LF/quote header-injection attempts from the filename, keeps the existing multipart/related+alternative body nested as the first mixed part when both an inline image and an attachment are present, and rejects an over-limit attachment', async () => {
    const token = await login();
    await seedGmailTokens('machi.chen@emctaipei.com', 'gmail-access-admin');

    let capturedRaw = '';
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
        const body = JSON.parse(String(init?.body));
        capturedRaw = body.raw;
        return Response.json({ id: 'gmail-msg-attach-1', threadId: 'gmail-thread-attach-1' });
      }
      if (url.startsWith('https://api.github.com/')) {
        return Response.json({ content: { sha: 'sha-attach' }, commit: { sha: 'commit-attach' } });
      }
      throw new Error(`unexpected fetch during attachment send: ${url}`);
    });

    // 先驗證超過單檔上限（15 MB）會被擋下、完全不會呼叫 Gmail API——用一段解碼後約 16 MB 的 base64
    // 內容（base64 膨脹約 4/3 倍，約 21.3 MB 文字，仍遠低於 index.ts 的 28 MB 整體請求上限，確保這裡
    // 真正測到的是 resolveGmailAttachments 自己的檔案大小檢查，不是被更前面那道籠統的請求過大擋下）。
    const oversizedBase64 = 'A'.repeat(Math.ceil((16 * 1024 * 1024 * 4) / 3));
    const oversizedAttempt = await api({
      action: 'sendCaseMail', caseId: '26080001', to: 'designer@emctaipei.com', subject: '附件太大',
      bodyText: 'x', attachments: [{ fileName: 'huge.zip', mimeType: 'application/zip', base64: oversizedBase64 }]
    }, token);
    expect(oversizedAttempt).toMatchObject({ ok: false, error: expect.stringContaining('超過 15 MB') });

    // 正式送出：同時帶一張內嵌圖片（cid 參照）與兩個附件——其中一個是含中文字元的檔名，另一個檔名
    // 刻意夾帶 CR/LF 與雙引號，模擬惡意或不小心壞掉的檔名，驗證標頭注入防護。
    const sent = await api({
      action: 'sendCaseMail', caseId: '26080001', to: 'designer@emctaipei.com', subject: '含附件的測試信',
      bodyHtml: '本文內容 <img src="cid:machi-inline@test">',
      inlineImages: [{ contentId: 'machi-inline@test', fileName: 'inline.png', mimeType: 'image/png', base64: 'aGVsbG8=' }],
      attachments: [
        { fileName: '報價單_第二版.pdf', mimeType: 'application/pdf', base64: 'JVBERi0xLjQK' },
        { fileName: 'evil"\r\nX-Injected: yes\r\n.txt', mimeType: 'text/plain', base64: 'aGVsbG8gd29ybGQ=' }
      ]
    }, token);
    expect(sent).toMatchObject({ ok: true, threadId: 'gmail-thread-attach-1', gmailMessageId: 'gmail-msg-attach-1' });

    const decodedMime = decodeBase64UrlText(capturedRaw);
    const headerSection = decodedMime.slice(0, decodedMime.indexOf('\r\n\r\n'));
    // 最外層一定是 multipart/mixed（因為有附件），且整個標頭段落只能是 ASCII。
    expect(headerSection).toContain('Content-Type: multipart/mixed');
    expect(/^[\x00-\x7f]*$/.test(headerSection)).toBe(true);
    // 有附件也有內嵌圖片時，multipart/related（連同裡面的 multipart/alternative）要完整保留、成為
    // mixed 底下的第一個 part——不是被附件流程取代掉。
    expect(decodedMime).toContain('Content-Type: multipart/related');
    expect(decodedMime).toContain('Content-Type: multipart/alternative');
    expect(decodedMime).toContain('Content-ID: <machi-inline@test>');
    expect(decodedMime).toContain('Content-Disposition: inline; filename="inline-1.png"');
    // 附件本身用 Content-Disposition: attachment（不是 inline），且不帶 Content-ID（不需要被本文的
    // cid: 參照）。
    const attachmentSection = decodedMime.slice(decodedMime.indexOf('application/pdf') - 200);
    expect(attachmentSection).toContain('Content-Disposition: attachment');
    expect(decodedMime).not.toMatch(/Content-ID:[^\r\n]*報價單/);
    // 中文檔名：純 ASCII 保底版本（非 ASCII 字元逐一替換成底線，保留檔案原本的長度/副檔名輪廓，
    // 不是隨便換成一個通用的「attachment」字面字串）+ RFC 2231 star 參數版本都要同時存在。
    expect(decodedMime).toContain('filename="_______.pdf"; filename*=UTF-8\'\'');
    expect(decodedMime).toContain(encodeURIComponent('報價單_第二版.pdf'));
    // 標頭注入防護：惡意檔名裡的 CR/LF 與雙引號必須被拿掉，不會在 MIME 內容裡出現一行真正獨立的
    // `X-Injected: yes` 標頭（如果防護失敗，這行會被誤判成一個新的、獨立的標頭欄位）。
    expect(decodedMime).not.toMatch(/\r\nX-Injected: yes\r\n/);
    expect(decodedMime).not.toContain('"\r\nX-Injected');

    const listed = await api({ action: 'list' }, token);
    const caseRow = (listed.rows as Array<Record<string, unknown>>).find(row => row.id === '26080001');
    expect(caseRow).toMatchObject({ gmailThreadId: 'gmail-thread-attach-1' });
  });

  it('searchGmailThreads requires request.mail, dedupes by threadId keeping the newest message as the representative, and reports zero results as an empty (not failed) list', async () => {
    const denied = { token: await seedSession('test.user@emctaipei.com', '測試使用者') };
    const deniedToken = String(denied.token);
    const blocked = await api({ action: 'searchGmailThreads', caseId: '26080001' }, deniedToken);
    expect(blocked).toMatchObject({ ok: false, error: '此帳號沒有「request.mail」權限' });

    await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
    await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-search');

    let listQuery = '';
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/messages?')) {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-search');
        listQuery = url;
        return Response.json({ messages: [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }] });
      }
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/m1?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date') {
        return Response.json({
          threadId: 'thread-a', snippet: '第一封（同一條討論串較舊的一封）', internalDate: '1000',
          payload: { headers: [{ name: 'From', value: 'PM <pm@example.com>' }, { name: 'Subject', value: '案件 26080001 討論' }] }
        });
      }
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/m2?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date') {
        return Response.json({
          threadId: 'thread-a', snippet: '第二封（同一條討論串較新的一封，應該當作代表）', internalDate: '2000',
          payload: { headers: [{ name: 'From', value: 'Designer <designer@example.com>' }, { name: 'Subject', value: 'Re: 案件 26080001 討論' }] }
        });
      }
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/m3?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date') {
        return Response.json({
          threadId: 'thread-b', snippet: '另一條完全不相干的討論串', internalDate: '1500',
          payload: { headers: [{ name: 'From', value: 'Other <other@example.com>' }, { name: 'Subject', value: '別的案件' }] }
        });
      }
      throw new Error(`unexpected fetch during search: ${url}`);
    });
    const found = await api({ action: 'searchGmailThreads', caseId: '26080001' }, deniedToken);
    expect(found.ok).toBe(true);
    expect(listQuery).toContain(encodeURIComponent('26080001'));
    const threads = found.threads as Array<Record<string, unknown>>;
    // thread-a 出現了兩封符合搜尋的信，應該被合併成一張卡片，且採用時間較新（m2）的寄件人/主旨/摘要當代表；
    // thread-b 是獨立的一張卡片；結果依最新時間排序，thread-a（internalDate 2000）排在 thread-b（1500）前面。
    expect(threads).toHaveLength(2);
    expect(threads[0]).toMatchObject({
      threadId: 'thread-a', from: 'Designer <designer@example.com>', subject: 'Re: 案件 26080001 討論',
      snippet: '第二封（同一條討論串較新的一封，應該當作代表）', messageCount: 2
    });
    expect(threads[1]).toMatchObject({ threadId: 'thread-b', messageCount: 1 });

    vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
      const url = String(input);
      if (url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/messages?')) return Response.json({ messages: [] });
      throw new Error(`unexpected fetch for empty search: ${url}`);
    });
    const empty = await api({ action: 'searchGmailThreads', caseId: '26080001', query: '完全找不到的關鍵字' }, deniedToken);
    expect(empty).toMatchObject({ ok: true, threads: [] });
  });

  it('bindExistingThread writes Gmail信件串ID／Gmail寄件帳號 from a chosen threadId, rejects when the case already has a thread, and resolves a manually pasted Message-ID via findOwnMailboxThreadId when no threadId is supplied', async () => {
    const tester = { token: await seedSession('test.user@emctaipei.com', '測試使用者') };
    const token = String(tester.token);
    await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
    await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-bind');

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/thread-a?format=minimal') {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-bind');
        return Response.json({ id: 'thread-a' });
      }
      if (url.startsWith('https://api.github.com/')) return Response.json({ content: { sha: `bind-file-${crypto.randomUUID()}` }, commit: { sha: 'bind-commit-sha' } });
      throw new Error(`unexpected fetch during bind: ${url}`);
    });
    const bound = await api({ action: 'bindExistingThread', caseId: '26080001', threadId: 'thread-a' }, token);
    expect(bound).toMatchObject({ ok: true, threadId: 'thread-a' });
    const listed = await api({ action: 'list' }, token);
    const caseRow = (listed.rows as Array<Record<string, unknown>>).find(row => row.id === '26080001');
    expect(caseRow).toMatchObject({ gmailThreadId: 'thread-a', gmailThreadOwnerAccount: 'test.user@emctaipei.com' });

    const alreadyBound = await api({ action: 'bindExistingThread', caseId: '26080001', threadId: 'thread-b' }, token);
    expect(alreadyBound).toMatchObject({ ok: false, reason: 'THREAD_EXISTS' });

    // 另一個案件（26080001 已經被上面綁定過，不能重複測）、沒有選卡片改成手動貼 Message-ID——反查失敗
    // （信箱裡真的找不到）跟反查成功（找到、驗證通過）兩種情境都要驗證，且反查與驗證都要用「目前登入
    // 帳號自己」的 token，不是隨便一個帳號。
    await seedCase('26080002');
    const missingLookup = await api({
      action: 'bindExistingThread', caseId: '26080002', messageId: '<not-found@mail.gmail.com>'
    }, token);
    expect(missingLookup).toMatchObject({ ok: false });
    expect(String(missingLookup.error)).toContain('找不到');

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/messages?')) {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-bind');
        expect(url).toContain(encodeURIComponent('rfc822msgid:manual@mail.gmail.com'));
        return Response.json({ messages: [{ threadId: 'thread-manual' }] });
      }
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/thread-manual?format=minimal') {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-bind');
        return Response.json({ id: 'thread-manual' });
      }
      if (url.startsWith('https://api.github.com/')) return Response.json({ content: { sha: `bind-manual-file-${crypto.randomUUID()}` }, commit: { sha: 'bind-manual-commit-sha' } });
      throw new Error(`unexpected fetch during manual bind: ${url}`);
    });
    const manuallyBound = await api({
      action: 'bindExistingThread', caseId: '26080002', messageId: '<manual@mail.gmail.com>'
    }, token);
    expect(manuallyBound).toMatchObject({ ok: true, threadId: 'thread-manual' });

    const deniedWithoutSession = await api({ action: 'bindExistingThread', caseId: '26080001', threadId: 'thread-c' });
    expect(deniedWithoutSession).toMatchObject({ ok: false, error: '請先登入後再執行此操作' });
  });

  it('replies to a "串接"-bound thread whose subject has no English Re: prefix by retrying with the original subject before giving up threadId, and reports threaded:false only as a last resort', async () => {
    await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
    await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-bound');
    const token = await seedSession('test.user@emctaipei.com', '測試使用者');
    await seedCase('26080010', { 'Gmail信件串ID': 'outside-thread-1', 'Gmail寄件帳號': 'test.user@emctaipei.com' });
    // 這條信件串的最後一封信主旨沒有英文 "Re:" 前綴（例如 Outlook 往來、或已經是 "回覆：" 這種中文前綴）——
    // 模擬「串接」到一條完全在系統之外建立的既有討論串。
    const threadMessages = [{
      id: 'outside-msg-1', labelIds: ['INBOX'], snippet: '',
      payload: {
        mimeType: 'text/plain', body: { data: toBase64Url('原始內容') },
        headers: [
          { name: 'From', value: 'client@example.com' }, { name: 'To', value: 'test.user@emctaipei.com' },
          { name: 'Message-Id', value: '<outside-1@mail.example.com>' }, { name: 'Subject', value: '回覆：舊系統討論串' }
        ]
      }
    }];
    const sentRaws: string[] = [];
    let sendAttempts = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/outside-thread-1?format=full') {
        return Response.json({ id: 'outside-thread-1', messages: threadMessages });
      }
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
        sendAttempts += 1;
        const body = JSON.parse(String(init?.body));
        const decoded = decodeBase64UrlText(String(body.raw));
        sentRaws.push(decoded);
        // 第一次嘗試（推算出來的 "Re: 回覆：舊系統討論串"）刻意讓 Gmail 拒絕，模擬主旨跟討論串對不上；
        // 第二次嘗試（原封不動的 "回覆：舊系統討論串"）才成功。
        if (decoded.includes('Subject:') && sendAttempts === 1) {
          return Response.json({ error: { message: 'Precondition check failed.' } }, { status: 400 });
        }
        expect(body.threadId).toBe('outside-thread-1');
        return Response.json({ id: 'outside-msg-2', threadId: 'outside-thread-1' });
      }
      throw new Error(`unexpected fetch while replying to a bound external thread: ${url}`);
    });
    const replied = await api({ action: 'replyCaseMail', caseId: '26080010', bodyText: '回覆內容', to: 'client@example.com' }, token);
    expect(replied).toMatchObject({ ok: true, gmailMessageId: 'outside-msg-2', threaded: true });
    expect(sendAttempts).toBe(2);
    const decodeMimeSubject = (raw: string) => {
      const match = raw.match(/Subject: =\?UTF-8\?B\?([^?]+)\?=/);
      return match ? decodeBase64UrlText(match[1]) : '';
    };
    // 第一次嘗試用推算出來的主旨（加上 Re:）；第二次改用信件串原封不動的主旨，理論上一定通過 Gmail 自己的驗證。
    expect(decodeMimeSubject(sentRaws[0])).toBe('Re: 回覆：舊系統討論串');
    expect(decodeMimeSubject(sentRaws[1])).toBe('回覆：舊系統討論串');

    // 兩種主旨都被拒絕：最後才真的放棄 threadId，回報 threaded:false，不再悄悄假裝一切正常。
    await seedCase('26080011', { 'Gmail信件串ID': 'outside-thread-2', 'Gmail寄件帳號': 'test.user@emctaipei.com' });
    const stubbornThread = [{ ...threadMessages[0], payload: { ...threadMessages[0].payload, headers: threadMessages[0].payload.headers.map(h => h.name === 'Message-Id' ? { name: 'Message-Id', value: '<outside-2@mail.example.com>' } : h) } }];
    let stubbornAttempts = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/outside-thread-2?format=full') {
        return Response.json({ id: 'outside-thread-2', messages: stubbornThread });
      }
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
        stubbornAttempts += 1;
        const body = JSON.parse(String(init?.body));
        if (body.threadId) return Response.json({ error: { message: 'Precondition check failed.' } }, { status: 400 });
        return Response.json({ id: 'outside-msg-3', threadId: 'brand-new-thread' });
      }
      throw new Error(`unexpected fetch while both subject variants are rejected: ${url}`);
    });
    const gaveUp = await api({ action: 'replyCaseMail', caseId: '26080011', bodyText: '回覆內容', to: 'client@example.com' }, token);
    expect(gaveUp).toMatchObject({ ok: true, gmailMessageId: 'outside-msg-3', threaded: false });
    expect(stubbornAttempts).toBe(3);
  });

  it('2026-08-26: getCaseMailThread 用「所有已知簽名檔」逐一比對，不是只認目前的預設一組——一封用非預設命名簽名檔寄出的歷史信件，只有把該簽名檔一起放進 signatureCandidates 才會被正確截掉；同時回傳結構化的 bodyHtml（保留原始格式，不是壓平的純文字）與 images[].contentId（供前端把內嵌圖片安插回本文原本的位置）', async () => {
    await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
    await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-1');
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      const row = database.tables.database.rows.find(item => item['案件編號'] === '26080001')!;
      row['Gmail信件串ID'] = 'multi-signature-thread';
      row['Gmail寄件帳號'] = 'test.user@emctaipei.com';
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });
    const token = await seedSession('test.user@emctaipei.com', '測試使用者');

    // 這封信寄出當下用的是「休假」這組命名簽名檔（不是目前的預設「正常」），比照這個系統自己寄信時的既有
    // 寫法（見 sendCaseMail 測試：signatureHtml 原封不動包成 <div>...</div> 接在本文最後、沒有 gmail_signature
    // class 標記），所以只能靠「跟已知簽名檔的原始字串完全相符」這個路徑辨識，不會被 class 標記那條路徑攔到。
    const bodyOpeningHtml = '<p>休假期間自動回覆：<b>目前無法即時處理</b>，請見諒。</p>';
    const vacationSignatureHtml = '<div style="color:#999">休假中，緊急事項請洽 <a href="mailto:anna@emctaipei.com">Anna</a></div>';
    const inlineImageHtml = '<img src="cid:vacation-note@inline">';
    const messageHtml = `${bodyOpeningHtml}${inlineImageHtml}<div>${vacationSignatureHtml}</div>`;
    const mockMessage = {
      id: 'multi-sig-msg-1', snippet: '休假期間自動回覆',
      payload: {
        mimeType: 'multipart/related',
        headers: [
          { name: 'From', value: 'test.user@emctaipei.com' }, { name: 'To', value: 'client@example.com' },
          { name: 'Date', value: 'Tue, 25 Aug 2026 09:00:00 +0800' }
        ],
        parts: [
          { mimeType: 'text/html', body: { data: toBase64Url(messageHtml) } },
          {
            mimeType: 'image/png', body: { attachmentId: 'vacation-att-1', size: 8 },
            headers: [{ name: 'Content-ID', value: '<vacation-note@inline>' }]
          }
        ]
      }
    };
    const currentDefaultSignatureHtml = '<b>正常簽名檔（目前預設，跟這封信實際用的不是同一組）</b>';
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/multi-signature-thread?format=full') {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-1');
        return Response.json({ id: 'multi-signature-thread', messages: [mockMessage] });
      }
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/multi-sig-msg-1/attachments/vacation-att-1') {
        return Response.json({ attachmentId: 'vacation-att-1', size: 8, data: toBase64Url('fake-vacation-note-bytes') });
      }
      throw new Error(`unexpected fetch during multi-signature thread read: ${url}`);
    });

    // 先只送「目前的預設簽名檔」——重現使用者回報的問題：對不上這封信實際用的那組，簽名檔完全沒被截掉，
    // 整段（含格式）原封不動出現在 bodyHtml／bodyText 裡。
    const withOnlyDefaultCandidate = await api({
      action: 'getCaseMailThread', caseId: '26080001', signatureCandidates: [currentDefaultSignatureHtml]
    }, token);
    expect(withOnlyDefaultCandidate.ok).toBe(true);
    const messageWithOnlyDefault = (withOnlyDefaultCandidate.messages as Array<Record<string, unknown>>)[0];
    expect(String(messageWithOnlyDefault.bodyHtml)).toContain('休假中，緊急事項請洽');
    expect(String(messageWithOnlyDefault.bodyText)).toContain('休假中，緊急事項請洽');

    // 把這封信實際用的那組（休假簽名檔）也加進候選清單——現在應該正確截掉，不管它在陣列裡排第幾個。
    const withBothCandidates = await api({
      action: 'getCaseMailThread', caseId: '26080001',
      signatureCandidates: [currentDefaultSignatureHtml, vacationSignatureHtml]
    }, token);
    expect(withBothCandidates.ok).toBe(true);
    const message = (withBothCandidates.messages as Array<Record<string, unknown>>)[0];
    expect(String(message.bodyHtml)).not.toContain('休假中，緊急事項請洽');
    expect(String(message.bodyText)).not.toContain('休假中，緊急事項請洽');

    // bodyHtml 保留原始格式標籤（不是被壓平成純文字）——前端會用自己的 DOMParser 白名單過濾器渲染，
    // Worker 端這裡完全不做淨化，原始標籤要原封不動保留才能讓前端正確重建格式。截斷點是用
    // html.lastIndexOf(已知簽名檔字串) 找到的，簽名檔外層包的 <div> 標籤本身不算在「已知簽名檔」字串裡，
    // 所以截斷後會留下一個沒有內容、緊接著被前端 DOMParser 自動補完關閉的空 <div>——這是既有的既定行為
    // （不是這次改動引入的），不影響顯示結果（前端渲染出來就是一個沒有任何內容的空標籤）。
    expect(String(message.bodyHtml)).toContain(`${bodyOpeningHtml}${inlineImageHtml}`);
    expect(String(message.bodyHtml)).toContain('<b>目前無法即時處理</b>');
    expect(String(message.bodyHtml).length).toBeLessThan(messageHtml.length);

    // 內嵌圖片要帶回對應的 contentId（已經去掉標頭原始格式的頭尾尖括號），前端才能把它安插回本文裡
    // <img src="cid:vacation-note@inline"> 原本引用的位置，而不是變成跟本文脫節、只能另外看的縮圖。
    const images = message.images as Array<{ dataUrl: string; contentId: string }>;
    expect(images).toHaveLength(1);
    expect(images[0].contentId).toBe('vacation-note@inline');
    expect(images[0].dataUrl.startsWith('data:image/png;base64,')).toBe(true);
  });

  it('2026-08-20: computeReplySuggestion 組出的建議副本要保留聯絡人顯示名，不能被裁成只剩一長串信箱——回信編輯器的「副本」聯絡人晶片才有名字可以顯示', async () => {
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      database.tables.database.rows.push({
        '案件編號': '26080005', '客戶別': '測試客戶', '專案名稱': '副本顯示名測試案件', '狀態': '過稿中',
        'Gmail信件串ID': 'gmail-thread-named-cc', 'Gmail寄件帳號': 'test.user@emctaipei.com'
      });
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });
    await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
    await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-named-cc');
    const token = await seedSession('test.user@emctaipei.com');

    // 最後一封信是客戶寄來的（不是寄件帳號自己寄出的），所以建議收件人應該直接是這封信的寄件人（含顯示名，
    // 因為 to 這個欄位本身沒有經過任何裁切顯示名的處理）；副本裡「傅思凱」有顯示名、「another@example.com」
    // 沒有顯示名——修正前的舊邏輯（extractEmailAddressesFromHeader）會把兩者都裁成只剩信箱，這裡要驗證
    // 「傅思凱」這個名字有被保留下來，不是巧合通過。
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/gmail-thread-named-cc?format=full') {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-named-cc');
        return Response.json({
          id: 'gmail-thread-named-cc',
          messages: [{
            id: 'gmail-msg-named-cc', snippet: '',
            payload: {
              mimeType: 'text/plain', body: { data: toBase64Url('麻煩再確認一下這次的修改內容') },
              headers: [
                { name: 'From', value: '"客戶窗口" <client@example.com>' },
                { name: 'To', value: 'test.user@emctaipei.com' },
                { name: 'Cc', value: '"傅思凱" <sikai.fu@emctaipei.com>, another@example.com' }
              ]
            }
          }]
        });
      }
      throw new Error(`unexpected fetch: ${url}`);
    });
    const thread = await api({ action: 'getCaseMailThread', caseId: '26080005' }, token);
    expect(thread.ok).toBe(true);
    expect(thread.suggestedTo).toBe('"客戶窗口" <client@example.com>');
    expect(thread.suggestedCc).toBe('傅思凱 <sikai.fu@emctaipei.com>, another@example.com');
  });

  it('2026-08-21: computeReplySuggestion 排除自己後如果收件人變成空字串，要退回上一封的寄件人，不能讓建議收件人整個空白——最常見於同一個帳號兼任 PM 與設計師（例如「設計師回覆信」）：第一封信是自己填單寄給自己（設計負責人），回信時排除自己後完全沒有剩下任何人', async () => {
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      database.tables.database.rows.push({
        '案件編號': '26080006', '客戶別': '測試客戶', '專案名稱': '自己回自己測試案件', '狀態': '過稿中',
        'Gmail信件串ID': 'gmail-thread-self-reply', 'Gmail寄件帳號': 'machi@emctaipei.com'
      });
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });
    await seedAccountPermission('machi@emctaipei.com', '自訂', ['request.mail']);
    await seedGmailTokens('machi@emctaipei.com', 'gmail-access-machi', 'machi.real@gmail.example');
    const token = await seedSession('machi@emctaipei.com');

    // 唯一一封信：Machi 用自己的帳號填單寄出第一封信，收件人是這個案件的「設計負責人」——但設計負責人
    // 剛好也是 Machi 自己（同一個人兼兩個角色），所以 To 欄位就是 Machi 自己的信箱，From 則是他實際連接
    // 的 Gmail 地址（跟系統帳號別名是兩個不同字串，比照既有 Google Workspace 別名情境的測試慣例）。
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/gmail-thread-self-reply?format=full') {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-machi');
        return Response.json({
          id: 'gmail-thread-self-reply',
          messages: [{
            id: 'gmail-msg-self-reply', snippet: '',
            payload: {
              mimeType: 'text/plain', body: { data: toBase64Url('請協助這次的設計需求') },
              headers: [
                { name: 'From', value: 'machi.real@gmail.example' },
                { name: 'To', value: 'machi@emctaipei.com' },
                { name: 'Cc', value: '"傅思凱" <eric.fu@emctaipei.com>' }
              ]
            }
          }]
        });
      }
      throw new Error(`unexpected fetch: ${url}`);
    });
    const thread = await api({ action: 'getCaseMailThread', caseId: '26080006' }, token);
    expect(thread.ok).toBe(true);
    // 排除自己（machi@emctaipei.com／machi.real@gmail.example）後，To 欄位完全沒有剩下任何人——正確退回
    // 用上一封信的寄件人（就是 Machi 自己）當建議收件人，不能讓欄位整個留空。
    expect(thread.suggestedTo).toBe('machi.real@gmail.example');
    // 副本不受這個退回機制影響，仍然正確排除自己、保留其他真正的第三方（傅思凱）。
    expect(thread.suggestedCc).toBe('傅思凱 <eric.fu@emctaipei.com>');
  });

  it('2026-08-19: getCaseMailThread／replyCaseMail 也納入客戶別「權限設定」白名單——即使是討論串本身的實際收件人，不在白名單裡一樣被擋；加進白名單後才會走到既有的討論串相關人檢查並成功', async () => {
    await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
    // 白名單只有別人，不含 test.user——即使他之後確實是討論串的收件人也一樣被擋。
    await seedCustomerOwner('測試客戶', 'someone.else@emctaipei.com');

    // 直接在 DO 裡準備好一個「已經寄出過信、test.user 確實是收件人」的假狀態，不用重跑一次完整的連接
    // Gmail／寄信流程——這裡只是要驗證「即使是討論串相關人，不在客戶別白名單也一樣被擋」。
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      const row = database.tables.database.rows.find(item => item['案件編號'] === '26080001')!;
      row['客戶別'] = '測試客戶';
      row['Gmail信件串ID'] = 'gmail-thread-locked';
      row['Gmail寄件帳號'] = 'test.user@emctaipei.com';
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
      state.storage.sql.exec(
        `INSERT INTO gmail_tokens(account, refresh_token, access_token, access_token_expires_at, gmail_address, connected_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        'test.user@emctaipei.com', 'refresh-locked', 'gmail-access-locked', Date.now() + 3600 * 1000,
        'test.user@gmail.example', new Date().toISOString(), new Date().toISOString()
      );
    });

    const tester = { token: await seedSession('test.user@emctaipei.com', '測試使用者') };
    const token = String(tester.token);

    vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/gmail-thread-locked?format=full') {
        return Response.json({
          id: 'gmail-thread-locked',
          messages: [{
            id: 'gmail-msg-locked', snippet: '',
            payload: {
              mimeType: 'text/plain', body: { data: toBase64Url('hi') },
              headers: [{ name: 'From', value: 'client@example.com' }, { name: 'To', value: 'test.user@emctaipei.com' }]
            }
          }]
        });
      }
      throw new Error(`unexpected fetch while whitelist blocks a real participant: ${url}`);
    });

    // test.user 確實是這封信的收件人（討論串相關人），但客戶別白名單只有別人——要被客戶別權限擋下
    // （reason 是 REQUEST_MAIL_DENIED），不是被「不是討論串相關人」擋下（那是完全不同的另一種原因）。
    const blockedRead = await api({ action: 'getCaseMailThread', caseId: '26080001' }, token);
    expect(blockedRead).toMatchObject({ ok: false, reason: 'REQUEST_MAIL_DENIED' });
    const blockedReply = await api({ action: 'replyCaseMail', caseId: '26080001', bodyText: '不該成功' }, token);
    expect(blockedReply).toMatchObject({ ok: false, reason: 'REQUEST_MAIL_DENIED' });

    // 白名單放行後，才會真的走到既有的討論串相關人檢查並成功讀信。
    await seedCustomerOwner('測試客戶', 'test.user@emctaipei.com');
    const allowedRead = await api({ action: 'getCaseMailThread', caseId: '26080001' }, token);
    expect(allowedRead.ok).toBe(true);
  });

  it('reads the Gmail signature for the connected send-as address, and reports a clear reason when the token lacks gmail.settings.basic', async () => {
    await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
    const tester = { token: await seedSession('test.user@emctaipei.com', '測試使用者') };
    const token = String(tester.token);

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url === 'https://oauth2.googleapis.com/token') return Response.json({ access_token: 'gmail-access-1', refresh_token: 'gmail-refresh-1', expires_in: 3600 });
      if (url === 'https://www.googleapis.com/oauth2/v2/userinfo') return Response.json({ email: 'designer.mailbox@gmail.com' });
      throw new Error(`unexpected fetch during connect: ${url}`);
    });
    await api({ action: 'gmailOauthConnect', code: 'auth-code', redirectUri: 'https://emc-art.com' }, token);

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/settings/sendAs') {
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-1');
        return Response.json({
          sendAs: [
            { sendAsEmail: 'someone.else@gmail.com', displayName: '其他別名', isPrimary: false, signature: '不該被選到的簽名' },
            { sendAsEmail: 'designer.mailbox@gmail.com', displayName: 'Machi', isPrimary: true, signature: '<b>Machi</b><br>EMC 設計組' },
            { sendAsEmail: 'no-signature@gmail.com', isPrimary: false, signature: '' }
          ]
        });
      }
      throw new Error(`unexpected fetch during signature read: ${url}`);
    });
    const signature = await api({ action: 'getGmailSignature' }, token);
    expect(signature).toMatchObject({ ok: true, signature: '<b>Machi</b><br>EMC 設計組' });
    // signatures 應該把有實際內容的傳送郵件地址各自攤開回傳（供前端「選擇不同預設簽名檔」的選單使用），
    // 不是只回傳自動帶入那一筆——這是這次新增、跟舊行為疊加、不取代舊欄位的部分；完全沒有填簽名檔內容
    // 的別名（no-signature@gmail.com）正確被濾掉，不會出現一個選了也沒有東西可插入的空選項。
    expect(signature.signatures).toEqual([
      { email: 'someone.else@gmail.com', displayName: '其他別名', isPrimary: false, signature: '不該被選到的簽名' },
      { email: 'designer.mailbox@gmail.com', displayName: 'Machi', isPrimary: true, signature: '<b>Machi</b><br>EMC 設計組' }
    ]);

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/settings/sendAs') return new Response('insufficient scope', { status: 403 });
      throw new Error(`unexpected fetch during insufficient-scope read: ${url}`);
    });
    const insufficientScope = await api({ action: 'getGmailSignature' }, token);
    expect(insufficientScope).toMatchObject({ ok: false, reason: 'INSUFFICIENT_SCOPE' });
  });

  it('starts with the 28 default customers, preserves existing assignments plus extra admin-added customers, and does not resurrect a deleted default customer on the next normalize', async () => {
    await seedCustomerOwner('Epson', 'test.user@emctaipei.com');
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: 'customer-extra-file-sha' }, commit: { sha: 'customer-extra-commit-sha' } });
    });
    // 後台通用的 adminTableInsert 新增一個不在預設清單裡的客戶別，確認既有的預設客戶別不會被洗掉。
    const inserted = await api({
      action: 'adminTableInsert', table: '客戶別',
      row: { '客戶別': '後台自訂客戶', '專案負責人': '[]', '設計負責人': '[]', '部門組別': '[]', '更新時間': '', '更新者': 'Machi' }
    }, token);
    expect(inserted.ok).toBe(true);

    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const readSnapshot = async () => runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return JSON.parse(stored.json) as DatabaseSnapshot;
    });
    const database = await readSnapshot();
    const customerRows = database.tables['客戶別'].rows;
    expect(customerRows).toHaveLength(DEFAULT_CUSTOMER_NAMES.length + 1);
    expect(customerRows.map(row => row['客戶別'])).toEqual(expect.arrayContaining([...DEFAULT_CUSTOMER_NAMES, '後台自訂客戶']));
    expect(JSON.parse(String(customerRows.find(row => row['客戶別'] === 'Epson')?.['專案負責人']))).toEqual(['test.user@emctaipei.com']);

    // 迴歸測試：2026-08-19 實際發生過的真人回報 bug——刪除任何一個「預設」客戶別（不是後台自訂新增的）都會在
    // 下一次讀取（例如下一個 API 請求重新載入快照，`snapshot()` 每次都會呼叫 `storedSnapshot()`→`normalizeSnapshot()`
    // 重新從 SQL 儲存讀出並套用 normalizeDatabaseShape）時被舊版合併邏輯無聲加回來，等於功能上永遠刪不掉。
    // 這裡明確刪除一個預設客戶別（'統一'），並透過兩種完全獨立的後續請求確認它真的消失、不會被重新種回去。
    const deleted = await api({ action: 'adminTableDelete', table: '客戶別', key: '統一' }, token);
    expect(deleted).toMatchObject({ ok: true, table: '客戶別' });
    const afterDeleteDirect = await readSnapshot();
    expect(afterDeleteDirect.tables['客戶別'].rows.some(row => row['客戶別'] === '統一')).toBe(false);
    expect(afterDeleteDirect.tables['客戶別'].rows).toHaveLength(DEFAULT_CUSTOMER_NAMES.length);

    const tablesAfterDelete = await api({ action: 'adminTables' }, token);
    const customerMeta = (tablesAfterDelete.tables as Record<string, { rowCount: number }>)?.['客戶別'];
    expect(customerMeta?.rowCount).toBe(DEFAULT_CUSTOMER_NAMES.length);
    const rowsAfterDelete = await api({ action: 'adminTableRows', table: '客戶別', offset: 0, limit: 100 }, token);
    const rowsList = (rowsAfterDelete.rows as Array<Record<string, unknown>>) || [];
    expect(rowsList.some(row => row['客戶別'] === '統一')).toBe(false);
    expect(rowsList).toHaveLength(DEFAULT_CUSTOMER_NAMES.length);
  });

  it('lets any request.create account add a bare customer via addCustomer, rejects duplicates, and rejects anonymous submitters', async () => {
    const tester = { token: await seedSession('test.user@emctaipei.com', '測試使用者') };
    const token = String(tester.token);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: `add-customer-file-${crypto.randomUUID()}` }, commit: { sha: 'add-customer-commit-sha' } });
    });
    const created = await api({ action: 'addCustomer', name: '新測試客戶' }, token);
    expect(created).toMatchObject({ ok: true, action: 'addCustomer', customer: { '客戶別': '新測試客戶' } });
    // 新客戶別要自帶「預設信箱」：填完案件跳出的信件編輯器會用它當副本名單（設計部平面四位＋負責人）。
    expect(JSON.parse(String((created.customer as Record<string, unknown>)['預設信箱']))).toEqual([
      'machi.chen@emctaipei.com', 'anna.hsu@emctaipei.com', 'amber.tian@emctaipei.com', 'leona.chen@emctaipei.com', 'eric.fu@emctaipei.com'
    ]);

    const duplicate = await api({ action: 'addCustomer', name: '新測試客戶' }, token);
    expect(duplicate).toMatchObject({ ok: false, error: '這個客戶別已經存在' });

    const empty = await api({ action: 'addCustomer', name: '   ' }, token);
    expect(empty).toMatchObject({ ok: false, error: '請輸入客戶別名稱' });

    // 新增客戶別需要有效登入。
    const anonymous = await api({ action: 'addCustomer', name: '匿名新增客戶' });
    expect(anonymous).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });

    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const database = await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return JSON.parse(stored.json) as DatabaseSnapshot;
    });
    expect(database.tables['客戶別'].rows.filter(row => row['客戶別'] === '新測試客戶')).toHaveLength(1);
    expect(database.tables['客戶別'].rows.some(row => row['客戶別'] === '匿名新增客戶')).toBe(false);
  });

  it('2026-08-19: 客戶別「權限設定」名單制——只要客戶別設定過名單，名單內帳號可對該客戶別「所有」案件發信／編輯／刪除（不再要求案件本身的專案負責人文字＝自己），沒設定過名單的客戶別退回一般角色權限', async () => {
    // 完全沒有 request.edit／request.delete／request.mail，只靠客戶別的「權限設定」名單額外放行。
    await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.create']);
    await seedCustomerOwner('測試客戶', 'test.user@emctaipei.com');

    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      // 26080001（既有種子案件）的專案負責人比對「設定」表的顯示名，不是帳號本身。
      database.tables.database.rows.find(row => row['案件編號'] === '26080001')!['專案負責人'] = '測試使用者';
      database.tables.database.rows.push(
        { '案件編號': '26080002', '客戶別': '測試客戶', '專案負責人': '別人', '專案名稱': '同客戶別、案件本身寫別人', '狀態': '未開始' },
        { '案件編號': '26080003', '客戶別': '測試客戶', '專案負責人': '測試使用者', '專案名稱': '刪除測試案件', '狀態': '未開始' },
        { '案件編號': '26080004', '客戶別': '沒有設定權限名單的客戶', '專案負責人': '測試使用者', '專案名稱': '不同客戶別，即使案件本身寫自己也一樣', '狀態': '未開始' }
      );
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });

    const tester = { token: await seedSession('test.user@emctaipei.com', '測試使用者') };
    const token = String(tester.token);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: `owner-file-${crypto.randomUUID()}` }, commit: { sha: 'owner-commit-sha' } });
    });

    // 編輯自己負責的案件：成功。
    const ownUpdate = await api({ action: 'update', id: '26080001', row: { id: '26080001', project: '自己負責的更新' } }, token);
    expect(ownUpdate).toMatchObject({ ok: true, id: '26080001' });

    // 編輯同一客戶別、但案件本身「專案負責人」文字是別人的案件：2026-08-19 起也放行——
    // 客戶別「權限設定」現在是整個客戶別的白名單，不再要求案件本身的專案負責人文字要等於自己。
    const sameCustomerUpdate = await api({ action: 'update', id: '26080002', row: { id: '26080002', project: '同客戶別現在也能改' } }, token);
    expect(sameCustomerUpdate).toMatchObject({ ok: true, id: '26080002' });

    // 不同客戶別（該客戶別完全沒有設定「權限設定」名單）：退回一般角色權限判斷——test.user 只有
    // request.create，所以還是被擋，即使案件本身的專案負責人文字剛好是自己。
    const otherCustomerUpdate = await api({ action: 'update', id: '26080004', row: { id: '26080004', project: '不該被改' } }, token);
    expect(otherCustomerUpdate).toMatchObject({ ok: false, error: '此帳號沒有「request.edit」權限' });

    // batchUpdate 不套用這個放寬，即使是自己負責的客戶別也一樣要求 request.edit。
    const batchAttempt = await api({ action: 'batchUpdate', rows: [{ id: '26080001', row: { project: '批次不應該成功' } }] }, token);
    expect(batchAttempt).toMatchObject({ ok: false, error: '此帳號沒有「request.edit」權限' });

    // 發信：2026-08-19 起跟編輯／刪除統一走同一套客戶別白名單——同客戶別「測試客戶」的案件，不管案件
    // 本身「專案負責人」文字寫的是誰，只要帳號在客戶別白名單裡就能發信；26080004 是完全沒設定過白名單
    // 的不同客戶別，退回一般角色權限判斷，test.user 沒有 request.mail，一樣被擋。
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') return Response.json({ id: 'msg-1', threadId: 'thread-1' });
      if (url.startsWith('https://api.github.com/')) return Response.json({ content: { sha: `mail-file-${crypto.randomUUID()}` }, commit: { sha: 'mail-commit-sha' } });
      throw new Error(`unexpected fetch during owner-mail test: ${url}`);
    });
    // 尚未連接 Gmail，所以直接呼叫 sendCaseMail 會在權限檢查之後卡在「尚未連接 Gmail」，
    // 這裡只驗證權限層是否放行／擋下（用是否還是「此帳號沒有「request.mail」權限」這個特定錯誤字串來判斷）。
    const ownMailAttempt = await api({ action: 'sendCaseMail', caseId: '26080001', to: 'x@example.com', subject: 'test', bodyText: 'x' }, token);
    expect(ownMailAttempt.error).not.toBe('此帳號沒有「request.mail」權限');
    const sameCustomerMailAttempt = await api({ action: 'sendCaseMail', caseId: '26080002', to: 'x@example.com', subject: 'test', bodyText: 'x' }, token);
    expect(sameCustomerMailAttempt.error).not.toBe('此帳號沒有「request.mail」權限');
    const otherCustomerMailAttempt = await api({ action: 'sendCaseMail', caseId: '26080004', to: 'x@example.com', subject: 'test', bodyText: 'x' }, token);
    expect(otherCustomerMailAttempt).toMatchObject({ ok: false, error: '此帳號沒有「request.mail」權限' });

    // 刪除：同客戶別、案件本身專案負責人文字是別人的也放行（跟編輯一致）；不同客戶別仍被擋。
    const sameCustomerDelete = await api({ action: 'delete', id: '26080002' }, token);
    expect(sameCustomerDelete).toMatchObject({ ok: true, id: '26080002', pending: true });
    // 一般帳號的「刪除」只是申請：案件還在資料表裡，只多一筆刪除申請；管理者審核後才真的刪除或還原。
    {
      const adminToken = await login();
      const stubDel = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
      const read = () => runInDurableObject(stubDel, async (_instance, state) => JSON.parse(state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one().json) as DatabaseSnapshot);
      let snap = await read();
      expect(snap.tables.database.rows.some(row => String(row['案件編號']) === '26080002')).toBe(true);
      expect(snap.tables['刪除申請'].rows.map(row => String(row['案件編號']))).toContain('26080002');
      expect(await api({ action: 'confirmDeleteCases', ids: ['26080002'] }, token)).toMatchObject({ ok: false });
      const restored = await api({ action: 'rejectDeleteCases', ids: ['26080002'] }, adminToken);
      expect(restored).toMatchObject({ ok: true, restored: 1 });
      snap = await read();
      expect(snap.tables['刪除申請'].rows).toHaveLength(0);
      expect(snap.tables.database.rows.some(row => String(row['案件編號']) === '26080002')).toBe(true);
      await api({ action: 'delete', id: '26080002' }, token);
      const confirmed = await api({ action: 'confirmDeleteCases', ids: ['26080002'] }, adminToken);
      expect(confirmed).toMatchObject({ ok: true, deleted: 1 });
      snap = await read();
      expect(snap.tables.database.rows.some(row => String(row['案件編號']) === '26080002')).toBe(false);
      expect(snap.tables['刪除申請'].rows).toHaveLength(0);
    }
    const ownDelete = await api({ action: 'delete', id: '26080003' }, token);
    expect(ownDelete).toMatchObject({ ok: true, id: '26080003' });
    const otherCustomerDelete = await api({ action: 'delete', id: '26080004' }, token);
    expect(otherCustomerDelete).toMatchObject({ ok: false, error: '此帳號沒有「request.delete」權限' });

    // archive.edit 分支不受這個放寬影響：即使是自己負責的客戶別，帶 accessContext:'archive' 一樣要求 archive.edit。
    const archiveDelete = await api({ action: 'delete', id: '26080001', accessContext: 'archive' }, token);
    expect(archiveDelete).toMatchObject({ ok: false, error: '此帳號沒有「archive.edit」權限' });
  });

  it('2026-08-19: 客戶別「權限設定」名單制是取代、不是疊加——即使帳號一般角色權限本來就有 request.edit/request.delete/request.mail，只要不在該客戶別的名單裡一樣被擋', async () => {
    await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.create', 'request.edit', 'request.delete', 'request.mail']);
    // 名單只有別人，不包含 test.user——即使案件本身的專案負責人文字寫的剛好是自己也一樣被擋。
    await seedCustomerOwner('測試客戶', 'someone.else@emctaipei.com');

    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      database.tables.database.rows.find(row => row['案件編號'] === '26080001')!['專案負責人'] = '測試使用者';
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });

    const tester = { token: await seedSession('test.user@emctaipei.com', '測試使用者') };
    const token = String(tester.token);
    const blockedUpdate = await api({ action: 'update', id: '26080001', row: { id: '26080001', project: '不該被改' } }, token);
    expect(blockedUpdate).toMatchObject({ ok: false, error: '此帳號沒有「request.edit」權限' });
    const blockedMail = await api({ action: 'sendCaseMail', caseId: '26080001', to: 'x@example.com', subject: 'test', bodyText: 'x' }, token);
    expect(blockedMail).toMatchObject({ ok: false, error: '此帳號沒有「request.mail」權限' });
    const blockedDelete = await api({ action: 'delete', id: '26080001' }, token);
    expect(blockedDelete).toMatchObject({ ok: false, error: '此帳號沒有「request.delete」權限' });
  });

  it('lets the manager account edit, delete and mail any case regardless of customer assignment, even when the customer has a 權限設定 whitelist that excludes them', async () => {
    // 26080001 的客戶別（測試客戶）刻意設定一份完全不含管理者的白名單，確認管理者仍然不受限。
    await seedCustomerOwner('測試客戶', 'someone.else@emctaipei.com');
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') return Response.json({ id: 'manager-msg-1', threadId: 'manager-thread-1' });
      expect(init?.method).toBe('PUT');
      return Response.json({ content: { sha: `manager-file-${crypto.randomUUID()}` }, commit: { sha: 'manager-commit-sha' } });
    });
    const managerUpdate = await api({ action: 'update', id: '26080001', row: { id: '26080001', project: '管理者不受限' } }, token);
    expect(managerUpdate).toMatchObject({ ok: true, id: '26080001' });
    // 管理者尚未連接 Gmail，寄信會在權限檢查之後卡在「尚未連接 Gmail」——這裡只驗證權限層沒有擋下
    // （不是卡在「此帳號沒有「request.mail」權限」這個特定錯誤），證明管理者對客戶別白名單一樣不受限。
    const managerMail = await api({ action: 'sendCaseMail', caseId: '26080001', to: 'x@example.com', subject: 'test', bodyText: 'x' }, token);
    expect(managerMail.error).not.toBe('此帳號沒有「request.mail」權限');
    const managerDelete = await api({ action: 'delete', id: '26080001' }, token);
    expect(managerDelete).toMatchObject({ ok: true, id: '26080001' });
  });

  it('stores the assistant on/off switch in personal settings (default on) and returns it from getUserSettings', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ content: { sha: 'assistant-switch-sha' }, commit: { sha: 'assistant-switch-commit' } }));
    const before = await api({ action: 'getUserSettings' }, token) as { settings: { assistantEnabled: boolean } };
    expect(before.settings.assistantEnabled).toBe(true);
    const off = await api({ action: 'saveUserSettings', settings: { assistantEnabled: false } }, token) as { settings: { assistantEnabled: boolean } };
    expect(off.settings.assistantEnabled).toBe(false);
    const read = await api({ action: 'getUserSettings' }, token) as { settings: { assistantEnabled: boolean } };
    expect(read.settings.assistantEnabled).toBe(false);
    const on = await api({ action: 'saveUserSettings', settings: { assistantEnabled: true } }, token) as { settings: { assistantEnabled: boolean } };
    expect(on.settings.assistantEnabled).toBe(true);
    const pinned = await api({ action: 'saveUserSettings', settings: { assistantEnabled: true, assistantPick: 'pet-calico-2026-11' } }, token) as { settings: { assistantEnabled: boolean; assistantPick: string } };
    expect(pinned.settings).toMatchObject({ assistantEnabled: true, assistantPick: 'pet-calico-2026-11' });
    const random = await api({ action: 'saveUserSettings', settings: { assistantEnabled: true, assistantPick: '' } }, token) as { settings: { assistantPick: string } };
    expect(random.settings.assistantPick).toBe('');
  });

  it('does not commit to GitHub when saveUserSettings would leave the settings row exactly as it was', async () => {
    const token = await login();
    let commits = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      if (String(input) === `https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/backend/data/db.json`) {
        expect(init?.method).toBe('PUT');
        commits += 1;
        return Response.json({ content: { sha: `settings-file-${crypto.randomUUID()}` }, commit: { sha: 'settings-commit-sha' } });
      }
      throw new Error(`unexpected fetch: ${String(input)}`);
    });

    // 第一次是真的改了深淺模式，要提交。
    const first = await api({ action: 'saveUserSettings', settings: { theme: 'dark', '深淺模式': '深色' } }, token);
    expect(first).toMatchObject({ ok: true, action: 'saveUserSettings' });
    expect(commits).toBe(1);

    // 第二次送出一模一樣的設定：畫面照常拿到成功結果，但不可以再提交一次（每次提交都會觸發網站重新部署）。
    const second = await api({ action: 'saveUserSettings', settings: { theme: 'dark', '深淺模式': '深色' } }, token);
    expect(second).toMatchObject({ ok: true, action: 'saveUserSettings', unchanged: true });
    expect(commits).toBe(1);

    // 再改回淺色又是真的變動，照常提交。
    await api({ action: 'saveUserSettings', settings: { theme: 'light', '深淺模式': '淺色' } }, token);
    expect(commits).toBe(2);
  });

  describe('new 客戶別 defaults', () => {
    /** 在「設定」表補一位人員，讓 newCustomerDefaults() 讀得到他的部門／組別。 */
    async function seedStaff(account: string, department: string, group: string, name = account): Promise<void> {
      const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
      await runInDurableObject(stub, async (_instance, state) => {
        const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
        const database = JSON.parse(stored.json) as DatabaseSnapshot;
        // 同一個帳號在「設定」表只會有一列（settingsRow 取第一筆），既有的要覆寫而不是再 push 一列。
        const existing = database.tables['設定'].rows.find(row => String(row['帳號'] || '').toLowerCase() === account.toLowerCase());
        if (existing) Object.assign(existing, { '部門': department, '組別': group, '名字': name, '顯示名': name });
        else database.tables['設定'].rows.push({ '部門': department, '組別': group, '名字': name, '顯示名': name, '帳號': account });
        state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
      });
    }
    async function customerRow(name: string): Promise<Record<string, unknown> | undefined> {
      const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
      return runInDurableObject(stub, async (_instance, state) => {
        const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
        const database = JSON.parse(stored.json) as DatabaseSnapshot;
        return database.tables['客戶別'].rows.find(row => row['客戶別'] === name);
      });
    }
    function mockGitHubCommit(): void {
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        if (String(input) === `https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/backend/data/db.json`) {
          expect(init?.method).toBe('PUT');
          return Response.json({ content: { sha: `customer-file-${crypto.randomUUID()}` }, commit: { sha: 'customer-commit-sha' } });
        }
        throw new Error(`unexpected fetch: ${String(input)}`);
      });
    }

    it('gives a customer created from the request form the three standing departments plus the creator\'s own project group', async () => {
      await seedAccountPermission('pm@emctaipei.com', '自訂', ['request.create']);
      await seedStaff('pm@emctaipei.com', '專案部', 'Celine組', '專案同仁');
      const token = await seedSession('pm@emctaipei.com', '專案同仁');
      mockGitHubCommit();

      const created = await api({ action: 'addCustomer', name: '新客戶A' }, token);
      expect(created.ok).toBe(true);
      const row = await customerRow('新客戶A');
      // 「部門／組別」＝前台看得到這個客戶別案件的範圍；「專案負責人」＝編輯／刪除／發信白名單。
      expect(JSON.parse(String(row?.['部門組別']))).toEqual(['測試員', '設計部', '企劃部', 'Celine組']);
      expect(JSON.parse(String(row?.['專案負責人']))).toEqual([
        'department:測試員', 'department:設計部', 'department:企劃部', 'group:Celine組'
      ]);
      // 「喜愛設定」是每個客戶別各自不同的偏好，沒有共通預設，維持空白。
      expect(row?.['設計負責人']).toBe('[]');
    });

    it('adds no group for a creator outside a project department, and keeps the creator reachable when none of the standing departments covers them', async () => {
      await seedAccountPermission('design@emctaipei.com', '自訂', ['request.create']);
      await seedStaff('design@emctaipei.com', '設計部', '平面', '設計同仁');
      const designerToken = await seedSession('design@emctaipei.com', '設計同仁');
      mockGitHubCommit();
      await api({ action: 'addCustomer', name: '設計建立的客戶' }, designerToken);
      const designerRow = await customerRow('設計建立的客戶');
      // 設計部本來就在預設三個部門裡，不需要再多加這個人的帳號。
      expect(JSON.parse(String(designerRow?.['部門組別']))).toEqual(['測試員', '設計部', '企劃部']);
      expect(JSON.parse(String(designerRow?.['專案負責人']))).toEqual(['department:測試員', 'department:設計部', 'department:企劃部']);

      await seedAccountPermission('hr@emctaipei.com', '自訂', ['request.create']);
      await seedStaff('hr@emctaipei.com', '管理部', '人資行政組', '管理同仁');
      const hrToken = await seedSession('hr@emctaipei.com', '管理同仁');
      await api({ action: 'addCustomer', name: '管理部建立的客戶' }, hrToken);
      const hrRow = await customerRow('管理部建立的客戶');
      // 管理部不在預設名單裡，也不是專案部（沒有「整組」可加）。如果就這樣送出，建立者會在建立的當下
      // 就失去自己剛建立的客戶別的編輯與發信權限，所以把他本人加進去。
      expect(JSON.parse(String(hrRow?.['部門組別']))).toEqual(['測試員', '設計部', '企劃部', 'hr@emctaipei.com']);
      expect(JSON.parse(String(hrRow?.['專案負責人']))).toEqual([
        'department:測試員', 'department:設計部', 'department:企劃部', 'hr@emctaipei.com'
      ]);
    });

    it('applies the same defaults to the admin "+ 新增客戶別" insert, but never overwrites lists the admin filled in', async () => {
      // 刻意不用管理者帳號：管理者對每一筆案件本來就一律放行，用一般的 database.manage 帳號才看得出
      // 「建立者所屬專案組」這條規則有沒有真的被套用。
      await seedAccountPermission('admin.pm@emctaipei.com', '自訂', ['database.manage']);
      await seedStaff('admin.pm@emctaipei.com', '專案部', 'Odin組', '後台專案同仁');
      const token = await seedSession('admin.pm@emctaipei.com', '後台專案同仁');
      mockGitHubCommit();

      await api({
        action: 'adminTableInsert', table: '客戶別',
        row: { '客戶別': '後台新客戶', '排序': '', '專案負責人': '[]', '設計負責人': '[]', '部門組別': '[]', '更新時間': '', '更新者': '管理者' }
      }, token);
      const row = await customerRow('後台新客戶');
      expect(JSON.parse(String(row?.['部門組別']))).toEqual(['測試員', '設計部', '企劃部', 'Odin組']);
      expect(JSON.parse(String(row?.['專案負責人']))).toEqual([
        'department:測試員', 'department:設計部', 'department:企劃部', 'group:Odin組'
      ]);

      // 新增時就明確指定名單的話，一律以指定的為準，不可被預設值蓋掉。
      await api({
        action: 'adminTableInsert', table: '客戶別',
        row: { '客戶別': '指定名單的客戶', '排序': '', '專案負責人': JSON.stringify(['department:監測部']), '設計負責人': '[]', '部門組別': JSON.stringify(['監測部']), '更新時間': '', '更新者': '管理者' }
      }, token);
      const explicit = await customerRow('指定名單的客戶');
      expect(JSON.parse(String(explicit?.['部門組別']))).toEqual(['監測部']);
      expect(JSON.parse(String(explicit?.['專案負責人']))).toEqual(['department:監測部']);
    });

    it('actually grants the creating project group edit/mail rights on that customer\'s cases, and keeps an unrelated group out', async () => {
      await seedAccountPermission('pm@emctaipei.com', '自訂', ['request.create', 'request.edit', 'request.mail']);
      await seedStaff('pm@emctaipei.com', '專案部', 'Celine組', '專案同仁');
      await seedAccountPermission('other@emctaipei.com', '自訂', ['request.edit', 'request.mail']);
      await seedStaff('other@emctaipei.com', '專案部', 'Joyce組', '別組同仁');
      const token = await seedSession('pm@emctaipei.com', '專案同仁');
      mockGitHubCommit();
      await api({ action: 'addCustomer', name: '權限驗證客戶' }, token);

      const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
      const { database, sameGroup, otherGroup } = await runInDurableObject(stub, async (_instance, state) => {
        const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
        return {
          database: JSON.parse(stored.json) as DatabaseSnapshot,
          sameGroup: { user: '專案同仁', account: 'pm@emctaipei.com', provider: 'password', expiresAt: Date.now() + 1000 } as SessionRecord,
          otherGroup: { user: '別組同仁', account: 'other@emctaipei.com', provider: 'password', expiresAt: Date.now() + 1000 } as SessionRecord
        };
      });
      const caseRow = { '案件編號': '26090100', '客戶別': '權限驗證客戶' };
      expect(hasRowCapability(database, sameGroup, 'request.mail', caseRow)).toBe(true);
      expect(hasRowCapability(database, sameGroup, 'request.edit', caseRow)).toBe(true);
      // 白名單一旦有值就取代一般角色權限（見 hasRowCapability），別組即使角色有 request.edit 也進不來。
      expect(hasRowCapability(database, otherGroup, 'request.edit', caseRow)).toBe(false);
    });

    describe('saveCustomerSettings（個人設定 › 客戶設定）', () => {
      async function seedPlanners(): Promise<string> {
        await seedStaff('livia.chu@emctaipei.com', '企劃部', '', '朱祖翎');
        await seedStaff('allen.li@emctaipei.com', '企劃部', '', '李明庭');
        await seedStaff('anna.hsu@emctaipei.com', '設計部', '平面', 'Anna');
        await seedStaff('amber.tian@emctaipei.com', '設計部', '平面', 'Amber');
        await seedAccountPermission('livia.chu@emctaipei.com', '自訂', ['request.create']);
        await seedCustomerOwner('丹士特', 'department:設計部');
        await seedCustomerOwner('丹士特', 'group:Celine組');
        await seedCustomerOwner('丹士特', 'livia.chu@emctaipei.com');
        return seedSession('livia.chu@emctaipei.com', '朱祖翎');
      }

      it('lets a customer owner grant another planner, set default CC and favourite designers, while keeping department:/group: rules and the caller', async () => {
        const token = await seedPlanners();
        mockGitHubCommit();
        const saved = await api({
          action: 'saveCustomerSettings', customer: '丹士特',
          // 故意沒勾自己：後端仍要把自己留在名單，不然設定完就再也打不開這個畫面。
          owners: ['allen.li@emctaipei.com', 'nobody@emctaipei.com'],
          mails: ['Amber <amber.tian@emctaipei.com>', 'eric.fu@emctaipei.com'],
          designers: ['Amber', 'Anna']
        }, token);
        expect(saved).toMatchObject({ ok: true, action: 'saveCustomerSettings' });
        const row = await customerRow('丹士特');
        expect(JSON.parse(String(row?.['專案負責人']))).toEqual([
          'department:設計部', 'group:Celine組', 'allen.li@emctaipei.com', 'livia.chu@emctaipei.com'
        ]);
        // 被授權的人也要看得到這個客戶別的案件；不存在的帳號不會被寫進去。
        expect(JSON.parse(String(row?.['部門組別']))).toEqual(['allen.li@emctaipei.com', 'livia.chu@emctaipei.com']);
        expect(JSON.parse(String(row?.['預設信箱']))).toEqual(['Amber <amber.tian@emctaipei.com>', 'eric.fu@emctaipei.com']);
        expect(JSON.parse(String(row?.['設計負責人']))).toEqual(['Amber', 'Anna']);
        expect(row?.['更新者']).toBe('朱祖翎');

        const allenToken = await seedSession('allen.li@emctaipei.com', '李明庭');
        const byAllen = await api({ action: 'saveCustomerSettings', customer: '丹士特', designers: ['Anna'] }, allenToken);
        expect(byAllen).toMatchObject({ ok: true });
        // 只帶 designers 時，其他名單原封不動。
        const after = await customerRow('丹士特');
        expect(JSON.parse(String(after?.['設計負責人']))).toEqual(['Anna']);
        expect(JSON.parse(String(after?.['預設信箱']))).toEqual(['Amber <amber.tian@emctaipei.com>', 'eric.fu@emctaipei.com']);
      });

      it('lets the owner toggle department/group rules (前台「全選」) while keeping hidden test rules and existing visibility', async () => {
        const token = await seedPlanners();
        await seedCustomerOwner('丹士特', 'department:測試員');
        await seedStaff('pm@emctaipei.com', '專案部', 'Ann組', '專案同仁');
        mockGitHubCommit();
        const before = await customerRow('丹士特');
        const unitsBefore = JSON.parse(String(before?.['部門組別'] || '[]')) as string[];
        const saved = await api({
          action: 'saveCustomerSettings', customer: '丹士特',
          // 取消 group:Celine組、加上 department:企劃部 與 group:Ann組；前台沒送出隱藏的 department:測試員。
          rules: ['department:設計部', 'department:企劃部', 'group:Ann組']
        }, token);
        expect(saved).toMatchObject({ ok: true });
        const row = await customerRow('丹士特');
        expect(JSON.parse(String(row?.['專案負責人']))).toEqual([
          'department:測試員', 'department:設計部', 'department:企劃部', 'group:Ann組', 'livia.chu@emctaipei.com'
        ]);
        // 新加入的規則補進可見範圍；取消的規則不動可見範圍。
        const units = JSON.parse(String(row?.['部門組別'])) as string[];
        expect(units).toEqual(expect.arrayContaining([...unitsBefore.filter(unit => !unit.includes('@')), '企劃部', 'Ann組', 'livia.chu@emctaipei.com']));

        expect(await api({ action: 'saveCustomerSettings', customer: '丹士特', rules: ['group:不存在組'] }, token))
          .toMatchObject({ ok: false, error: '權限規則「group:不存在組」不是有效的部門或組別' });
        expect(await api({ action: 'saveCustomerSettings', customer: '丹士特', rules: ['everyone'] }, token))
          .toMatchObject({ ok: false });
      });

      it('rejects accounts without customer rights, unknown designers and malformed emails', async () => {
        const token = await seedPlanners();
        mockGitHubCommit();
        await seedStaff('outsider@emctaipei.com', '管理部', '人資行政組', '外人');
        const outsider = await seedSession('outsider@emctaipei.com', '外人');
        expect(await api({ action: 'saveCustomerSettings', customer: '丹士特', designers: ['Anna'] }, outsider))
          .toMatchObject({ ok: false, error: '你沒有客戶別「丹士特」的權限，無法調整設定' });
        expect(await api({ action: 'saveCustomerSettings', customer: '丹士特', designers: ['Karl2'] }, token))
          .toMatchObject({ ok: false });
        expect(await api({ action: 'saveCustomerSettings', customer: '丹士特', mails: ['不是信箱'] }, token))
          .toMatchObject({ ok: false });
        expect(await api({ action: 'saveCustomerSettings', customer: '丹士特', designers: ['Anna'] }))
          .toMatchObject({ ok: false });
      });
    });
  });

  it('rejects anonymous and expired sessions for every case write alias', async () => {
    for (const action of ['append', 'create', 'add', 'submit', 'save', 'batchAdd', 'batchAppend', 'addRows', 'update', 'batchUpdate', 'addModificationRecord', 'addCustomer']) {
      for (const token of ['', 'expired-token']) {
        const result = await api({ action }, token);
        expect(result).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });
        expect(String(result.error)).toContain('請先登入後再');
      }
    }
  });

  it('refuses to create a 客戶別 as anonymous when the request carries a login token the Worker no longer recognises, and rejects a genuinely anonymous request', async () => {
    // 專案部 Ann 組的 Jerry：畫面上是登入狀態，手上的登入憑證卻已經失效。以前後端默默當成匿名建立，
    // 客戶別只拿到三個預設部門，他自己那一組沒有權限，填完單才發現不能寄信。
    const expired = await api({ action: 'addCustomer', name: '失效憑證建立的客戶' }, 'token-that-is-no-longer-valid');
    expect(expired).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });
    expect(String(expired.error)).toContain('登入狀態已失效');
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const created = await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      return (JSON.parse(stored.json) as DatabaseSnapshot).tables['客戶別'].rows.some(row => row['客戶別'] === '失效憑證建立的客戶');
    });
    expect(created).toBe(false);

    const anonymous = await api({ action: 'addCustomer', name: '匿名填單建立的客戶' });
    expect(anonymous).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });
  });

  describe('scheduled mail (指定排程時間)', () => {
    async function schedulerStub(): Promise<DurableObjectStub<DatabaseCoordinator>> {
      return env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    }
    /** 直接把某筆排程的 scheduled_at 往前改，模擬「已經到了排定寄送的時間」——測試不用真的等待。 */
    async function forceScheduledAtDue(id: string, offsetMs = -1000): Promise<void> {
      const stub = await schedulerStub();
      await runInDurableObject(stub, async (_instance, state) => {
        state.storage.sql.exec('UPDATE scheduled_mail SET scheduled_at = ? WHERE id = ?', Date.now() + offsetMs, id);
      });
    }
    async function scheduledMailRow(id: string): Promise<{ status: string; error_message: string | null } | undefined> {
      const stub = await schedulerStub();
      return runInDurableObject(stub, async (_instance, state) =>
        state.storage.sql.exec<{ status: string; error_message: string | null }>('SELECT status, error_message FROM scheduled_mail WHERE id = ?', id).toArray()[0]
      );
    }
    async function scheduledMailDraftId(id: string): Promise<string> {
      const stub = await schedulerStub();
      const row = await runInDurableObject(stub, async (_instance, state) =>
        state.storage.sql.exec<{ draft_id: string | null }>('SELECT draft_id FROM scheduled_mail WHERE id = ?', id).toArray()[0]
      );
      return row?.draft_id || '';
    }

    /** 2026-09-30 起排程信**不會**在使用者的 Gmail 信箱建立草稿（草稿躺在草稿匣裡會被同事當成「沒寄出」
     * 刪掉，時間到整封信就沒寄出去）。這裡刻意只留 DELETE（清掉舊版殘留的草稿）——create／update／send
     * 一律讓它炸掉，任何測試只要不小心又走回建草稿的老路就會立刻失敗。 */
    beforeEach(() => {
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        const url = String(input);
        const method = String(init?.method || 'GET').toUpperCase();
        if (url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/drafts/') && method === 'DELETE') {
          return Response.json({ id: url.split('/').pop() });
        }
        throw new Error(`unexpected fetch (scheduled mail default stub): ${method} ${url}`);
      });
    });

    it('rejects an invalid scheduledAt (too soon / missing) and rejects when the case already has a thread', async () => {
      await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
      await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-1');
      const token = await seedSession('test.user@emctaipei.com', '測試使用者');

      const missing = await api({ action: 'scheduleCaseMail', caseId: '26080001', to: 'client@example.com', subject: 'x', bodyText: 'x' }, token);
      expect(missing).toMatchObject({ ok: false, error: '請指定合法的排程寄送時間（1 分鐘後到 1 年內）' });

      const tooSoon = await api({
        action: 'scheduleCaseMail', caseId: '26080001', to: 'client@example.com', subject: 'x', bodyText: 'x',
        scheduledAt: new Date(Date.now() + 5000).toISOString()
      }, token);
      expect(tooSoon).toMatchObject({ ok: false, error: '請指定合法的排程寄送時間（1 分鐘後到 1 年內）' });

      const firstSchedule = await api({
        action: 'scheduleCaseMail', caseId: '26080001', to: 'client@example.com', subject: 'x', bodyText: 'x',
        scheduledAt: new Date(Date.now() + 5 * 60 * 1000).toISOString()
      }, token);
      expect(firstSchedule.ok).toBe(true);
      const duplicateSchedule = await api({
        action: 'scheduleCaseMail', caseId: '26080001', to: 'client@example.com', subject: 'x', bodyText: 'x',
        scheduledAt: new Date(Date.now() + 6 * 60 * 1000).toISOString()
      }, token);
      expect(duplicateSchedule).toMatchObject({ ok: false, reason: 'SCHEDULE_EXISTS', scheduledId: firstSchedule.scheduledId });

      const stub = await schedulerStub();
      await runInDurableObject(stub, async (_instance, state) => {
        const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
        const database = JSON.parse(stored.json) as DatabaseSnapshot;
        database.tables.database.rows.find(row => row['案件編號'] === '26080001')!['Gmail信件串ID'] = 'already-sent-thread';
        state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
      });
      const threadExists = await api({
        action: 'scheduleCaseMail', caseId: '26080001', to: 'client@example.com', subject: 'x', bodyText: 'x',
        scheduledAt: new Date(Date.now() + 5 * 60 * 1000).toISOString()
      }, token);
      expect(threadExists).toMatchObject({ ok: false, reason: 'THREAD_EXISTS' });
    });

    it('schedules a first-send mail, and runScheduledDispatch actually sends it once it is due, writing the thread id back to the case row', async () => {
      await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
      await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-1');
      const token = await seedSession('test.user@emctaipei.com', '測試使用者');

      const scheduled = await api({
        action: 'scheduleCaseMail', caseId: '26080001', to: 'client@example.com', subject: '排程寄信測試', bodyText: '排程內容',
        scheduledAt: new Date(Date.now() + 5 * 60 * 1000).toISOString()
      }, token);
      expect(scheduled.ok).toBe(true);
      const scheduledId = String(scheduled.scheduledId);
      expect(scheduledId).toBeTruthy();

      // 還沒到排定時間——這次呼叫不應該寄出任何東西。
      const notYet = await (await schedulerStub()).runScheduledDispatch();
      expect(notYet).toEqual({ processed: 0, sent: 0, failed: 0 });

      // 排程期間不會在 Gmail 留下任何草稿；到期時寄的是系統存下來的內容。
      expect(await scheduledMailDraftId(scheduledId)).toBe('');
      await forceScheduledAtDue(scheduledId);
      let sendCalls = 0;
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        const url = String(input);
        if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/drafts/send') {
          throw new Error('不可以再走草稿寄送（drafts.send）');
        }
        if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
          sendCalls += 1;
          const body = JSON.parse(String(init?.body));
          expect(String(body.raw)).toBeTruthy();
          expect(body.id).toBeUndefined();
          return Response.json({ id: 'scheduled-msg-1', threadId: 'scheduled-thread-1' });
        }
        // 送出成功後，dispatchScheduledMailItem 會跟立即寄信（sendCaseMail）一樣呼叫 mutate() 把
        // Gmail信件串ID／Gmail寄件帳號寫回 database 表，這一步會真的呼叫 GitHub Contents API 提交。
        if (url === `https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/backend/data/db.json`) {
          expect(init?.method).toBe('PUT');
          return Response.json({ content: { sha: `scheduled-file-${crypto.randomUUID()}` }, commit: { sha: 'scheduled-commit-sha' } });
        }
        throw new Error(`unexpected fetch during scheduled send dispatch: ${url}`);
      });
      const result = await (await schedulerStub()).runScheduledDispatch();
      expect(result).toEqual({ processed: 1, sent: 1, failed: 0 });
      expect(sendCalls).toBe(1);

      const row = await scheduledMailRow(scheduledId);
      expect(row?.status).toBe('sent');

      // 案件本身要跟立即寄信一樣，正確寫回 Gmail信件串ID／Gmail寄件帳號。
      const list = await api({ action: 'list' }, token);
      const caseRow = (list.rows as Array<Record<string, unknown>>).find(item => item.id === '26080001');
      expect(caseRow?.gmailThreadId).toBe('scheduled-thread-1');
      expect(caseRow?.gmailThreadOwnerAccount).toBe('test.user@emctaipei.com');

      // 前端用這個輕量查詢追蹤排程首信；必須直接從 Durable Object 帶回信件串狀態，
      // 不用等 GitHub Pages 將靜態 db.json 重新部署後才把按鈕從「發信」切成「回信」。
      const scheduledList = await api({ action: 'listScheduledMail', caseId: '26080001' }, token);
      expect(scheduledList).toMatchObject({
        ok: true,
        gmailThreadId: 'scheduled-thread-1',
        gmailThreadOwnerAccount: 'test.user@emctaipei.com'
      });
    });

    it('dispatches only one legacy duplicate first-send schedule and cancels the other item claimed in the same cron batch', async () => {
      await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
      await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-1');
      const token = await seedSession('test.user@emctaipei.com', '測試使用者');
      const scheduled = await api({
        action: 'scheduleCaseMail', caseId: '26080001', to: 'client@example.com', subject: '舊重複排程', bodyText: '只能寄一封',
        scheduledAt: new Date(Date.now() + 5 * 60 * 1000).toISOString()
      }, token);
      const firstId = String(scheduled.scheduledId);
      const duplicateId = `legacy-duplicate-${crypto.randomUUID()}`;
      const stub = await schedulerStub();
      await runInDurableObject(stub, async (_instance, state) => {
        state.storage.sql.exec(
          `INSERT INTO scheduled_mail(
             id, case_id, kind, owner_account, requested_by, to_address, cc_address, subject,
             body_html, signature_html, inline_images, scheduled_at, status, error_message, created_at, updated_at
           )
           SELECT ?, case_id, kind, owner_account, requested_by, to_address, cc_address, subject,
             body_html, signature_html, inline_images, ?, 'pending', NULL, created_at, updated_at
           FROM scheduled_mail WHERE id = ?`,
          duplicateId, Date.now() - 1000, firstId
        );
        state.storage.sql.exec('UPDATE scheduled_mail SET scheduled_at = ? WHERE id = ?', Date.now() - 2000, firstId);
      });

      let sendCalls = 0;
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        const url = String(input);
        // 兩筆都用系統存下來的內容寄（不再有草稿路徑），確認整批只會真的寄出一封。
        if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
          sendCalls += 1;
          return Response.json({ id: 'single-message', threadId: 'single-thread' });
        }
        if (url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/drafts/') && String(init?.method).toUpperCase() === 'DELETE') {
          return Response.json({});
        }
        if (url === `https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/backend/data/db.json`) {
          expect(init?.method).toBe('PUT');
          return Response.json({ content: { sha: 'single-file-sha' }, commit: { sha: 'single-commit-sha' } });
        }
        throw new Error(`unexpected fetch during legacy duplicate dispatch: ${url}`);
      });
      const result = await stub.runScheduledDispatch();
      expect(result).toEqual({ processed: 2, sent: 1, failed: 0 });
      expect(sendCalls).toBe(1);
      expect((await scheduledMailRow(firstId))?.status).toBe('sent');
      expect((await scheduledMailRow(duplicateId))?.status).toBe('canceled');
    });

    it('schedules a reply, and re-fetches the thread at dispatch time so a message that arrived after scheduling is still the one replied to', async () => {
      await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
      await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-1');
      const stub = await schedulerStub();
      await runInDurableObject(stub, async (_instance, state) => {
        const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
        const database = JSON.parse(stored.json) as DatabaseSnapshot;
        const row = database.tables.database.rows.find(item => item['案件編號'] === '26080001')!;
        row['Gmail信件串ID'] = 'reply-thread-1';
        row['Gmail寄件帳號'] = 'test.user@emctaipei.com';
        state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
      });
      const token = await seedSession('test.user@emctaipei.com', '測試使用者');

      const messagesAtScheduleTime = [{
        id: 'thread-msg-1', snippet: '', payload: {
          mimeType: 'text/plain', body: { data: toBase64Url('第一封') },
          headers: [
            { name: 'From', value: 'client@example.com' }, { name: 'To', value: 'test.user@emctaipei.com' },
            { name: 'Message-Id', value: '<msg1@mail.gmail.com>' }, { name: 'Subject', value: '測試主旨' }
          ]
        }
      }];
      vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
        const url = String(input);
        if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/reply-thread-1?format=full') {
          return Response.json({ id: 'reply-thread-1', messages: messagesAtScheduleTime });
        }
        throw new Error(`unexpected fetch while scheduling reply: ${url}`);
      });
      const scheduled = await api({
        action: 'scheduleCaseReply', caseId: '26080001', bodyText: '排程回覆內容',
        scheduledAt: new Date(Date.now() + 5 * 60 * 1000).toISOString()
      }, token);
      expect(scheduled.ok).toBe(true);
      const scheduledId = String(scheduled.scheduledId);
      await forceScheduledAtDue(scheduledId);

      // 排程等待期間，這條討論串多了一封新信（client 又追加寄了一封）——真正寄出時應該接在這封「當時最新」的
      // 信件後面，不是沿用排程建立當下（第一封信）算出的舊 In-Reply-To/References。
      const messagesAtDispatchTime = [
        ...messagesAtScheduleTime,
        {
          id: 'thread-msg-2', snippet: '', payload: {
            mimeType: 'text/plain', body: { data: toBase64Url('第二封，排程等待期間才寄到') },
            headers: [
              { name: 'From', value: 'client@example.com' }, { name: 'To', value: 'test.user@emctaipei.com' },
              { name: 'Message-Id', value: '<msg2@mail.gmail.com>' }, { name: 'References', value: '<msg1@mail.gmail.com>' },
              { name: 'Subject', value: 'Re: 測試主旨' }
            ]
          }
        }
      ];
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        const url = String(input);
        if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/reply-thread-1?format=full') {
          return Response.json({ id: 'reply-thread-1', messages: messagesAtDispatchTime });
        }
        if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
          const body = JSON.parse(String(init?.body));
          expect(body.threadId).toBe('reply-thread-1');
          // 這裡的重點是「真正寄出時有沒有正確接在排程等待期間才出現的最新一封信後面」，內文本身是巢狀
          // base64 編碼、不會直接出現在外層解碼結果，組信正確性已經有既有測試涵蓋，這裡不重複驗證。
          const decoded = decodeBase64UrlText(String(body.raw));
          expect(decoded).toContain('In-Reply-To: <msg2@mail.gmail.com>');
          expect(decoded).toContain('References: <msg1@mail.gmail.com> <msg2@mail.gmail.com>');
          return Response.json({ id: 'scheduled-reply-msg-1', threadId: 'reply-thread-1' });
        }
        throw new Error(`unexpected fetch during scheduled reply dispatch: ${url}`);
      });
      const result = await (await schedulerStub()).runScheduledDispatch();
      expect(result).toEqual({ processed: 1, sent: 1, failed: 0 });
      const row = await scheduledMailRow(scheduledId);
      expect(row?.status).toBe('sent');
    });

    it('sends a scheduled reply from the account that scheduled it, not from the account that created the original thread', async () => {
      await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
      await seedAccountPermission('designer@emctaipei.com', '自訂', ['request.mail']);
      await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-owner', 'test.user@emctaipei.com');
      await seedGmailTokens('designer@emctaipei.com', 'gmail-access-designer', 'designer@emctaipei.com');
      const stub = await schedulerStub();
      await runInDurableObject(stub, async (_instance, state) => {
        const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
        const database = JSON.parse(stored.json) as DatabaseSnapshot;
        const row = database.tables.database.rows.find(item => item['案件編號'] === '26080001')!;
        row['Gmail信件串ID'] = 'cross-account-reply-thread';
        row['Gmail寄件帳號'] = 'test.user@emctaipei.com';
        state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
      });
      const designerToken = await seedSession('designer@emctaipei.com', '設計師');
      const threadMessages = [{
        id: 'original-message', snippet: '', payload: {
          mimeType: 'text/plain', body: { data: toBase64Url('原始案件信') },
          headers: [
            { name: 'From', value: 'test.user@emctaipei.com' }, { name: 'To', value: 'designer@emctaipei.com' },
            { name: 'Message-Id', value: '<original@mail.gmail.com>' }, { name: 'Subject', value: '案件主旨' }
          ]
        }
      }];

      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        const url = String(input);
        if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/cross-account-reply-thread?format=full') {
          expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-owner');
          return Response.json({ id: 'cross-account-reply-thread', messages: threadMessages });
        }
        throw new Error(`unexpected fetch while scheduling cross-account reply: ${url}`);
      });
      const scheduled = await api({
        action: 'scheduleCaseReply', caseId: '26080001', bodyText: '設計師排程回覆',
        scheduledAt: new Date(Date.now() + 5 * 60 * 1000).toISOString()
      }, designerToken);
      expect(scheduled.ok).toBe(true);
      const scheduledId = String(scheduled.scheduledId);
      await forceScheduledAtDue(scheduledId);

      // 2026-08-21：跨帳號（threadOwner≠寄件帳號）寄送前，現在會先用寄件帳號自己的 token 查一次
      // rfc822msgid，找到的話要改用「寄件帳號自己視角」下的 threadId（不是 owner 那個），確保寄件人自己
      // 在 Gmail 裡也看得到正確歸進同一條討論串的回覆，而不是一封孤立、跟原討論串脫節的「Re:」信。
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        const url = String(input);
        if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/cross-account-reply-thread?format=full') {
          expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-owner');
          return Response.json({ id: 'cross-account-reply-thread', messages: threadMessages });
        }
        if (url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/messages?')) {
          expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-designer');
          expect(url).toContain(encodeURIComponent('rfc822msgid:original@mail.gmail.com'));
          return Response.json({ messages: [{ id: 'designer-copy-of-original', threadId: 'designer-own-mailbox-thread' }] });
        }
        if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
          expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer gmail-access-designer');
          const body = JSON.parse(String(init?.body));
          expect(body.threadId).toBe('designer-own-mailbox-thread');
          const decoded = decodeBase64UrlText(String(body.raw));
          expect(decoded).toContain('To: test.user@emctaipei.com');
          expect(decoded).toContain('In-Reply-To: <original@mail.gmail.com>');
          return Response.json({ id: 'designer-scheduled-reply', threadId: 'designer-own-mailbox-thread' });
        }
        throw new Error(`unexpected fetch during cross-account reply dispatch: ${url}`);
      });
      const result = await (await schedulerStub()).runScheduledDispatch();
      expect(result).toEqual({ processed: 1, sent: 1, failed: 0 });
      expect((await scheduledMailRow(scheduledId))?.status).toBe('sent');
    });

    it('falls back to sending without a threadId if the looked-up own-mailbox thread turns out to be stale/mismatched and Gmail rejects the send', async () => {
      await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
      await seedAccountPermission('designer@emctaipei.com', '自訂', ['request.mail']);
      await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-owner-2', 'test.user@emctaipei.com');
      await seedGmailTokens('designer@emctaipei.com', 'gmail-access-designer-2', 'designer@emctaipei.com');
      const stub = await schedulerStub();
      await runInDurableObject(stub, async (_instance, state) => {
        const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
        const database = JSON.parse(stored.json) as DatabaseSnapshot;
        const row = database.tables.database.rows.find(item => item['案件編號'] === '26080001')!;
        row['Gmail信件串ID'] = 'fallback-reply-thread';
        row['Gmail寄件帳號'] = 'test.user@emctaipei.com';
        state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
      });
      const designerToken = await seedSession('designer@emctaipei.com', '設計師');
      const threadMessages = [{
        id: 'original-message-2', snippet: '', payload: {
          mimeType: 'text/plain', body: { data: toBase64Url('原始案件信') },
          headers: [
            { name: 'From', value: 'test.user@emctaipei.com' }, { name: 'To', value: 'designer@emctaipei.com' },
            { name: 'Message-Id', value: '<original2@mail.gmail.com>' }, { name: 'Subject', value: '案件主旨' }
          ]
        }
      }];
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        const url = String(input);
        if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/fallback-reply-thread?format=full') {
          return Response.json({ id: 'fallback-reply-thread', messages: threadMessages });
        }
        throw new Error(`unexpected fetch while scheduling fallback reply: ${url}`);
      });
      const scheduled = await api({
        action: 'scheduleCaseReply', caseId: '26080001', bodyText: '設計師排程回覆（測試 threadId 不準的退回路徑）',
        scheduledAt: new Date(Date.now() + 5 * 60 * 1000).toISOString()
      }, designerToken);
      expect(scheduled.ok).toBe(true);
      const scheduledId = String(scheduled.scheduledId);
      await forceScheduledAtDue(scheduledId);

      let sendAttempts = 0;
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        const url = String(input);
        if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/threads/fallback-reply-thread?format=full') {
          return Response.json({ id: 'fallback-reply-thread', messages: threadMessages });
        }
        if (url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/messages?')) {
          // 查到一個 threadId，但這個 threadId 其實已經不準了（例如剛好過期/被搬移）——驗證重點是
          // 「即使查到東西，只要真正送出時被 Gmail 拒絕，也要能自動退回不帶 threadId 重試，而不是讓
          // 整封回信寄送失敗」。
          return Response.json({ messages: [{ id: 'stale-copy', threadId: 'stale-mismatched-thread' }] });
        }
        if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
          sendAttempts += 1;
          const body = JSON.parse(String(init?.body));
          // 兩種主旨版本（推算出來的 "Re: 案件主旨"、信件串原封不動的 "案件主旨"）都用這個查到的
          // （其實已經不準的）threadId 送出，一律拒絕；第三次徹底放棄 threadId 才成功。
          if (body.threadId) {
            expect(body.threadId).toBe('stale-mismatched-thread');
            return new Response(JSON.stringify({ error: { message: 'Precondition check failed.' } }), { status: 400 });
          }
          return Response.json({ id: 'designer-scheduled-reply-fallback', threadId: 'brand-new-thread' });
        }
        throw new Error(`unexpected fetch during fallback reply dispatch: ${url}`);
      });
      const result = await (await schedulerStub()).runScheduledDispatch();
      expect(result).toEqual({ processed: 1, sent: 1, failed: 0 });
      expect(sendAttempts).toBe(3);
      const row = await scheduledMailRow(scheduledId);
      expect(row?.status).toBe('sent');
      // 完全放棄 threadId 之後的信在寄件人視角是一封孤立的新信，不再假裝一切正常：把原因記進這筆排程，
      // 供之後查詢／除錯（目前排程清單只顯示待寄送與失敗項目，這則提醒暫時不會出現在畫面上）。
      expect(row?.error_message).toContain('可能沒有正確歸進原本的 Gmail 信件串');
    });

    it('lists pending scheduled mail for a case and lets a pending item be canceled (but not twice, and not once already dispatched)', async () => {
      await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
      await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-1');
      const token = await seedSession('test.user@emctaipei.com', '測試使用者');

      const scheduled = await api({
        action: 'scheduleCaseMail', caseId: '26080001', to: 'client@example.com', subject: 'x', bodyText: 'x',
        scheduledAt: new Date(Date.now() + 5 * 60 * 1000).toISOString()
      }, token);
      const scheduledId = String(scheduled.scheduledId);

      const listed = await api({ action: 'listScheduledMail', caseId: '26080001' }, token);
      expect(listed.ok).toBe(true);
      expect(listed.items).toMatchObject([{ id: scheduledId, kind: 'send', to: 'client@example.com', status: 'pending' }]);

      const canceled = await api({ action: 'cancelScheduledMail', id: scheduledId }, token);
      expect(canceled).toMatchObject({ ok: true, id: scheduledId });
      const listedAfterCancel = await api({ action: 'listScheduledMail', caseId: '26080001' }, token);
      // 已取消的排程不會出現在「待寄送」清單裡（前端只顯示 pending/failed，這裡直接驗證後端回傳的原始狀態）。
      expect((listedAfterCancel.items as Array<{ status: string }>)[0].status).toBe('canceled');

      const cancelAgain = await api({ action: 'cancelScheduledMail', id: scheduledId }, token);
      expect(cancelAgain).toMatchObject({ ok: false, error: '這筆排程已經處理過，無法取消' });

      // 已取消的排程即使到了排定時間，也不應該被 runScheduledDispatch 寄出。
      await forceScheduledAtDue(scheduledId);
      vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
        throw new Error(`不該有任何 Gmail 呼叫，已取消的排程不該被寄出: ${String(input)}`);
      });
      const dispatch = await (await schedulerStub()).runScheduledDispatch();
      expect(dispatch).toEqual({ processed: 0, sent: 0, failed: 0 });
    });

    it('lists every pending scheduled mail across cases for the case board, hiding canceled ones and requiring a session', async () => {
      await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
      await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-1');
      const token = await seedSession('test.user@emctaipei.com', '測試使用者');
      const at = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      const first = await api({ action: 'scheduleCaseMail', caseId: '26080001', to: 'a@example.com', subject: '甲', bodyText: 'x', scheduledAt: at }, token);
      await api({ action: 'cancelScheduledMail', id: String(first.scheduledId) }, token);
      const second = await api({ action: 'scheduleCaseMail', caseId: '26080001', to: 'b@example.com', subject: '乙', bodyText: 'x', scheduledAt: new Date(Date.now() + 9 * 60 * 1000).toISOString() }, token);
      expect(second.ok).toBe(true);

      const listed = await api({ action: 'listPendingScheduledMail' }, token);
      expect(listed.ok).toBe(true);
      expect(listed.items).toMatchObject([{ id: String(second.scheduledId), kind: 'send', to: 'b@example.com', subject: '乙', caseIds: ['26080001'] }]);
      expect((listed.items as Array<Record<string, unknown>>)).toHaveLength(1);
      expect((listed.items as Array<Record<string, unknown>>)[0]).not.toHaveProperty('bodyHtml');

      const noSession = await api({ action: 'listPendingScheduledMail' });
      expect(noSession.ok).toBe(false);
    });

    it('reads and updates the original pending schedule without creating a second item, then blocks edits after dispatch claims it', async () => {
      await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
      await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-1');
      const token = await seedSession('test.user@emctaipei.com', '測試使用者');
      const firstTime = new Date(Date.now() + 6 * 60 * 1000).toISOString();
      const scheduled = await api({
        action: 'scheduleCaseMail', caseId: '26080001', to: 'old@example.com', cc: 'copy@example.com',
        subject: '修改前主旨', bodyHtml: '修改前內容<img src="cid:edit-image@test">',
        signatureHtml: '<table><tbody><tr><td>修改前簽名</td></tr></tbody></table>',
        inlineImages: [{ contentId: 'edit-image@test', mimeType: 'image/png', base64: 'aGVsbG8=' }],
        scheduledAt: firstTime
      }, token);
      const scheduledId = String(scheduled.scheduledId);

      const draft = await api({ action: 'getScheduledMail', id: scheduledId }, token);
      expect(draft).toMatchObject({
        ok: true,
        item: {
          id: scheduledId, caseId: '26080001', kind: 'send', ownerAccount: 'test.user@emctaipei.com',
          to: 'old@example.com', cc: 'copy@example.com', subject: '修改前主旨',
          bodyHtml: '修改前內容<img src="cid:edit-image@test">',
          signatureHtml: '<table><tbody><tr><td>修改前簽名</td></tr></tbody></table>',
          inlineImages: [{ contentId: 'edit-image@test', mimeType: 'image/png', base64: 'aGVsbG8=' }]
        }
      });

      const nextTime = new Date(Date.now() + 12 * 60 * 1000).toISOString();
      const updated = await api({
        action: 'updateScheduledMail', id: scheduledId, to: 'new@example.com', cc: '', subject: '修改後主旨',
        bodyHtml: '修改後內容', inlineImages: [], signatureHtml: '<table><tbody><tr><td>修改後簽名</td></tr></tbody></table>', scheduledAt: nextTime
      }, token);
      expect(updated).toMatchObject({ ok: true, id: scheduledId });
      const listed = await api({ action: 'listScheduledMail', caseId: '26080001' }, token);
      expect((listed.items as Array<Record<string, unknown>>).filter(item => item.status === 'pending')).toMatchObject([
        { id: scheduledId, to: 'new@example.com', cc: '', subject: '修改後主旨' }
      ]);
      const editedDraft = await api({ action: 'getScheduledMail', id: scheduledId }, token);
      expect(editedDraft).toMatchObject({
        item: {
          id: scheduledId,
          bodyHtml: '修改後內容',
          signatureHtml: '<table><tbody><tr><td>修改後簽名</td></tr></tbody></table>',
          inlineImages: []
        }
      });

      const stub = await schedulerStub();
      await runInDurableObject(stub, async (_instance, state) => {
        state.storage.sql.exec('UPDATE scheduled_mail SET status = ? WHERE id = ?', 'sending', scheduledId);
      });
      const tooLate = await api({
        action: 'updateScheduledMail', id: scheduledId, to: 'late@example.com', subject: '來不及修改',
        bodyHtml: '不應寫入', scheduledAt: new Date(Date.now() + 20 * 60 * 1000).toISOString()
      }, token);
      expect(tooLate).toMatchObject({ ok: false, reason: 'SCHEDULE_NOT_PENDING' });
      expect(await api({ action: 'getScheduledMail', id: scheduledId }, token)).toMatchObject({ ok: false, reason: 'SCHEDULE_NOT_PENDING' });
    });

    it('cancels a due first-send schedule instead of showing a false failure when the case was already sent through another path', async () => {
      await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
      await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-1');
      const token = await seedSession('test.user@emctaipei.com', '測試使用者');

      const scheduled = await api({
        action: 'scheduleCaseMail', caseId: '26080001', to: 'client@example.com', subject: 'x', bodyText: 'x',
        scheduledAt: new Date(Date.now() + 5 * 60 * 1000).toISOString()
      }, token);
      const scheduledId = String(scheduled.scheduledId);
      await forceScheduledAtDue(scheduledId);

      // 模擬「排程等待期間，這個案件已經被用其他方式（例如使用者直接按了『寄出』）建立過信件串」。
      const stub = await schedulerStub();
      await runInDurableObject(stub, async (_instance, state) => {
        const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
        const database = JSON.parse(stored.json) as DatabaseSnapshot;
        database.tables.database.rows.find(row => row['案件編號'] === '26080001')!['Gmail信件串ID'] = 'already-sent-by-someone-else';
        state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
      });

      // 新排程本身已經不會建草稿；這裡塞一個舊版留下來的 draft_id，驗證殘留草稿仍然會被清掉。
      await runInDurableObject(stub, async (_instance, state) => {
        state.storage.sql.exec('UPDATE scheduled_mail SET draft_id = ? WHERE id = ?', 'legacy-draft-1', scheduledId);
      });
      let draftDeletes = 0;
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        const url = String(input);
        // 這封信不會再寄出，舊版留在 Gmail 草稿匣的那份殘留草稿要一併刪掉。
        if (url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/drafts/') && String(init?.method).toUpperCase() === 'DELETE') {
          draftDeletes += 1;
          return Response.json({});
        }
        throw new Error(`不該呼叫 Gmail 送信——案件已經有信件串了: ${url}`);
      });
      const result = await (await schedulerStub()).runScheduledDispatch();
      expect(result).toEqual({ processed: 1, sent: 0, failed: 0 });
      expect(draftDeletes).toBe(1);
      expect(await scheduledMailRow(scheduledId)).toMatchObject({ status: 'canceled' });
      expect((await scheduledMailRow(scheduledId))?.error_message).toContain('已經有 Gmail 信件串');

      // 舊版已經留下的同類 failed 紀錄，下次讀取清單時也要自動轉成 canceled，才不會繼續顯示紅色誤報。
      await runInDurableObject(stub, async (_instance, state) => {
        state.storage.sql.exec(
          'UPDATE scheduled_mail SET status = ?, error_message = ? WHERE id = ?',
          'failed', '此案件已經有 Gmail 信件串（可能已用其他方式寄出），排程未重複寄送', scheduledId
        );
      });
      const listed = await api({ action: 'listScheduledMail', caseId: '26080001' }, token);
      expect((listed.items as Array<{ id: string; status: string }>).find(item => item.id === scheduledId)?.status).toBe('canceled');
      expect(await scheduledMailRow(scheduledId)).toMatchObject({ status: 'canceled', error_message: null });
    });

    it('never dispatches an item that is already "sending" (the claim step this relies on is the same guarantee that prevents the class of duplicate-send bug fixed for the NAS uploader)', async () => {
      await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
      await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-1');
      const token = await seedSession('test.user@emctaipei.com', '測試使用者');

      const scheduled = await api({
        action: 'scheduleCaseMail', caseId: '26080001', to: 'client@example.com', subject: 'x', bodyText: 'x',
        scheduledAt: new Date(Date.now() + 5 * 60 * 1000).toISOString()
      }, token);
      const scheduledId = String(scheduled.scheduledId);
      await forceScheduledAtDue(scheduledId);

      // runScheduledDispatch() 只挑 status='pending' 的到期項目（見該方法裡 claim 的 SQL：先 SELECT
      // WHERE status='pending'，再同步 UPDATE 成 'sending'，中間完全沒有 await）——這裡直接把這筆排程
      // 標成「已經在 sending 中」，模擬「另一輪 Cron 呼叫剛好已經搶到並開始處理這筆」的狀態，驗證這一輪
      // 呼叫會正確跳過它、不會重複呼叫 Gmail 送出第二次。比起真的併發呼叫兩次 runScheduledDispatch()
      // （在這個測試環境會讓 Workers 執行環境本身崩潰，不是穩定可重現的驗證方式），這樣直接驗證 claim
      // 機制實際依賴的 SQL 條件（WHERE status='pending'）本身是正確的，是更直接、更穩定的驗證方式；
      // 「sending 狀態卡住超過 10 分鐘會被收回 pending 重新排隊」則由下一個測試涵蓋，兩者合起來完整涵蓋
      // claim 機制「不重複寄送」與「不會永遠卡住」這兩個保證。
      const stub = await schedulerStub();
      await runInDurableObject(stub, async (_instance, state) => {
        state.storage.sql.exec('UPDATE scheduled_mail SET status = ?, updated_at = ? WHERE id = ?', 'sending', new Date().toISOString(), scheduledId);
      });

      vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
        throw new Error(`不該呼叫 Gmail 送信——這筆排程已經被標成 sending，不該被重複挑到: ${String(input)}`);
      });
      const result = await stub.runScheduledDispatch();
      expect(result).toEqual({ processed: 0, sent: 0, failed: 0 });
      const row = await scheduledMailRow(scheduledId);
      expect(row?.status).toBe('sending');
    });

    it('2026-09-30：排程信完全不在 Gmail 建立草稿（草稿躺在草稿匣會被同事當成沒寄出而刪掉），時間到用系統存的內容寄出', async () => {
      await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
      await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-1');
      const token = await seedSession('test.user@emctaipei.com', '測試使用者');

      // 預設 stub 只放行 drafts 的 DELETE；只要排程流程還想建立／更新草稿就會在這裡炸掉。
      const scheduled = await api({
        action: 'scheduleCaseMail', caseId: '26080001', to: 'client@example.com', subject: '不要進草稿匣', bodyText: '時間到再寄',
        scheduledAt: new Date(Date.now() + 5 * 60 * 1000).toISOString()
      }, token);
      expect(scheduled.ok).toBe(true);
      // 回傳值不再有草稿相關欄位，前端也就沒有草稿訊息可顯示。
      expect(scheduled.draftId).toBeUndefined();
      expect(scheduled.draftError).toBeUndefined();
      const scheduledId = String(scheduled.scheduledId);
      expect(await scheduledMailDraftId(scheduledId)).toBe('');

      await forceScheduledAtDue(scheduledId);
      let sendCalls = 0;
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        const url = String(input);
        if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
          sendCalls += 1;
          expect(decodeBase64UrlText(String(JSON.parse(String(init?.body)).raw))).toContain('To: client@example.com');
          return Response.json({ id: 'no-draft-msg', threadId: 'no-draft-thread' });
        }
        if (url === `https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/backend/data/db.json`) {
          return Response.json({ content: { sha: `no-draft-file-${crypto.randomUUID()}` }, commit: { sha: 'no-draft-commit' } });
        }
        throw new Error(`unexpected fetch during no-draft dispatch: ${url}`);
      });
      expect(await (await schedulerStub()).runScheduledDispatch()).toEqual({ processed: 1, sent: 1, failed: 0 });
      expect(sendCalls).toBe(1);
    });

    it('2026-09-30：使用者把舊版留下的殘留草稿在 Gmail 刪掉，時間到照樣寄出（刪草稿不再等於取消排程）', async () => {
      await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
      await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-1');
      const token = await seedSession('test.user@emctaipei.com', '測試使用者');

      const scheduled = await api({
        action: 'scheduleCaseMail', caseId: '26080001', to: 'client@example.com', subject: '草稿被刪掉', bodyText: '還是要寄出去',
        scheduledAt: new Date(Date.now() + 5 * 60 * 1000).toISOString()
      }, token);
      const scheduledId = String(scheduled.scheduledId);
      // 模擬舊版留下來、還沒寄出的排程：帶著 draft_id，而使用者已經把那份草稿刪掉了。
      const stub = await schedulerStub();
      await runInDurableObject(stub, async (_instance, state) => {
        state.storage.sql.exec('UPDATE scheduled_mail SET draft_id = ? WHERE id = ?', 'legacy-draft-gone', scheduledId);
      });
      await forceScheduledAtDue(scheduledId);

      let sendCalls = 0;
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        const url = String(input);
        if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
          sendCalls += 1;
          return Response.json({ id: 'sent-anyway', threadId: 'sent-anyway-thread' });
        }
        // 殘留草稿已經被使用者刪掉，清理時回 404 也不能影響寄出。
        if (url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/drafts/') && String(init?.method).toUpperCase() === 'DELETE') {
          return Response.json({ error: { message: 'Requested entity was not found.' } }, { status: 404 });
        }
        if (url === `https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/backend/data/db.json`) {
          return Response.json({ content: { sha: `sent-anyway-${crypto.randomUUID()}` }, commit: { sha: 'sent-anyway-commit' } });
        }
        throw new Error(`unexpected fetch: ${url}`);
      });
      expect(await (await schedulerStub()).runScheduledDispatch()).toEqual({ processed: 1, sent: 1, failed: 0 });
      expect(sendCalls).toBe(1);
      expect((await scheduledMailRow(scheduledId))?.status).toBe('sent');
    });

    it('2026-09-30：修改排程內容完全不碰 Gmail；取消排程才把舊版殘留的草稿清掉', async () => {
      await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
      await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-1');
      const token = await seedSession('test.user@emctaipei.com', '測試使用者');

      const draftCalls: string[] = [];
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        const url = String(input);
        const method = String(init?.method || 'GET').toUpperCase();
        if (url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/drafts')) {
          draftCalls.push(`${method} ${url}`);
          if (method === 'DELETE') return Response.json({});
          throw new Error(`排程流程不可以再建立／更新 Gmail 草稿: ${method} ${url}`);
        }
        throw new Error(`unexpected fetch: ${method} ${url}`);
      });

      const scheduled = await api({
        action: 'scheduleCaseMail', caseId: '26080001', to: 'old@example.com', subject: '修改前主旨', bodyText: '修改前內容',
        scheduledAt: new Date(Date.now() + 6 * 60 * 1000).toISOString()
      }, token);
      const scheduledId = String(scheduled.scheduledId);
      expect(scheduled).toMatchObject({ ok: true });
      expect(draftCalls).toEqual([]);

      const updated = await api({
        action: 'updateScheduledMail', id: scheduledId, to: 'new@example.com', cc: '', subject: '修改後主旨',
        bodyHtml: '修改後內容', inlineImages: [], signatureHtml: '', scheduledAt: new Date(Date.now() + 12 * 60 * 1000).toISOString()
      }, token);
      expect(updated).toMatchObject({ ok: true });
      expect(updated.draftError).toBeUndefined();
      // 改內容只改系統這邊，完全不碰 Gmail。
      expect(draftCalls).toEqual([]);

      // 舊版留下來的殘留草稿：取消排程時要順手刪掉，不留一封看起來還會自動寄的草稿。
      const stub = await schedulerStub();
      await runInDurableObject(stub, async (_instance, state) => {
        state.storage.sql.exec('UPDATE scheduled_mail SET draft_id = ? WHERE id = ?', 'legacy-draft-xyz', scheduledId);
      });
      expect(await api({ action: 'cancelScheduledMail', id: scheduledId }, token)).toMatchObject({ ok: true });
      expect(draftCalls).toEqual(['DELETE https://gmail.googleapis.com/gmail/v1/users/me/drafts/legacy-draft-xyz']);
    });

    it('schedules one merged mail covering several cases, refuses a second schedule that overlaps any of them, and binds one thread to every case at dispatch', async () => {
      await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
      await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-1');
      const token = await seedSession('test.user@emctaipei.com', '測試使用者');
      const stub = await schedulerStub();
      // 批次新增拆成三筆案件的情境（使用者把其中兩筆合併成同一封信寄出）。
      await runInDurableObject(stub, async (_instance, state) => {
        const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
        const database = JSON.parse(stored.json) as DatabaseSnapshot;
        database.tables.database.rows.push({ '案件編號': '26080002', '月份': '8月', '客戶別': '測試客戶', '專案名稱': '合併案件二', '狀態': '未開始' });
        state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
      });

      const scheduled = await api({
        action: 'scheduleCaseMail', caseId: '26080001', caseIds: ['26080001', '26080002'],
        to: 'client@example.com', subject: '【26080001、26080002】合併信件', bodyText: '合併內容',
        scheduledAt: new Date(Date.now() + 5 * 60 * 1000).toISOString()
      }, token);
      expect(scheduled).toMatchObject({ ok: true, caseIds: ['26080001', '26080002'] });
      const scheduledId = String(scheduled.scheduledId);

      // 合併信件只有一列排程，但兩筆案件各自的排程清單裡都要看得到它——前端「全部寄出」就是靠這個
      // 查詢判斷「這封已排程、不要再立即寄一次」。
      for (const caseId of ['26080001', '26080002']) {
        const listed = await api({ action: 'listScheduledMail', caseId }, token);
        expect((listed.items as Array<{ id: string; status: string }>).map(item => item.id)).toContain(scheduledId);
      }

      // 其中任何一筆案件都不能再排第二封首次寄信。
      const overlap = await api({
        action: 'scheduleCaseMail', caseId: '26080002', to: 'client@example.com', subject: '重複', bodyText: 'x',
        scheduledAt: new Date(Date.now() + 8 * 60 * 1000).toISOString()
      }, token);
      expect(overlap).toMatchObject({ ok: false, reason: 'SCHEDULE_EXISTS', scheduledId });

      await forceScheduledAtDue(scheduledId);
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        const url = String(input);
        if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') return Response.json({ id: 'merged-msg', threadId: 'merged-thread' });
        if (url === `https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/backend/data/db.json`) {
          expect(init?.method).toBe('PUT');
          return Response.json({ content: { sha: `merged-file-${crypto.randomUUID()}` }, commit: { sha: 'merged-commit-sha' } });
        }
        throw new Error(`unexpected fetch during merged dispatch: ${url}`);
      });
      expect(await stub.runScheduledDispatch()).toEqual({ processed: 1, sent: 1, failed: 0 });

      // 同一條信件串要綁到合併的每一筆案件上，之後兩筆案件才都能正常「回信」。
      const list = await api({ action: 'list' }, token);
      const rows = list.rows as Array<Record<string, unknown>>;
      for (const caseId of ['26080001', '26080002']) {
        expect(rows.find(item => item.id === caseId)?.gmailThreadId).toBe('merged-thread');
      }
    });

    it('tells the front end up front whether the connected Gmail grant can create drafts, so the missing scope is visible before anything is scheduled', async () => {
      await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
      // 舊帳號：只有 gmail.send，沒有 gmail.compose——正是「排程了卻沒有草稿」的原因。
      await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-1', 'test.user@gmail.example', 'https://www.googleapis.com/auth/gmail.send');
      const token = await seedSession('test.user@emctaipei.com', '測試使用者');
      expect(await api({ action: 'gmailStatus' }, token)).toMatchObject({ ok: true, connected: true, canCreateDraft: false });

      // 重新授權拿到 gmail.compose 之後，同一個帳號就會回報成可以建立草稿。
      const stub = await schedulerStub();
      await runInDurableObject(stub, async (_instance, state) => {
        state.storage.sql.exec(
          'UPDATE gmail_tokens SET scopes = ? WHERE account = ?',
          'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.compose', 'test.user@emctaipei.com'
        );
      });
      expect(await api({ action: 'gmailStatus' }, token)).toMatchObject({ connected: true, canCreateDraft: true });

      // 這個欄位是後來才加的，既有資料是 NULL；那些帳號本來就是在加上 gmail.compose 之前授權的，
      // 必須算成「不能建立草稿」，否則前端不會提示他們重新連接。
      await runInDurableObject(stub, async (_instance, state) => {
        state.storage.sql.exec('UPDATE gmail_tokens SET scopes = NULL WHERE account = ?', 'test.user@emctaipei.com');
      });
      expect(await api({ action: 'gmailStatus' }, token)).toMatchObject({ connected: true, canCreateDraft: false });
    });

    it('reclaims a schedule stuck in "sending" for more than 10 minutes and retries it on the next dispatch pass', async () => {
      await seedAccountPermission('test.user@emctaipei.com', '自訂', ['request.mail']);
      await seedGmailTokens('test.user@emctaipei.com', 'gmail-access-1');
      const token = await seedSession('test.user@emctaipei.com', '測試使用者');

      const scheduled = await api({
        action: 'scheduleCaseMail', caseId: '26080001', to: 'client@example.com', subject: 'x', bodyText: 'x',
        scheduledAt: new Date(Date.now() + 5 * 60 * 1000).toISOString()
      }, token);
      const scheduledId = String(scheduled.scheduledId);
      await forceScheduledAtDue(scheduledId);

      // 模擬「上一輪執行到一半，Worker 被平台中止」留下的卡住狀態：status='sending'、但 updated_at 已經是
      // 11 分鐘前，超過 10 分鐘的異常判定門檻。
      const stub = await schedulerStub();
      await runInDurableObject(stub, async (_instance, state) => {
        const staleUpdatedAt = new Date(Date.now() - 11 * 60 * 1000).toISOString();
        state.storage.sql.exec('UPDATE scheduled_mail SET status = ?, updated_at = ? WHERE id = ?', 'sending', staleUpdatedAt, scheduledId);
      });

      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        const url = String(input);
        if (url === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') return Response.json({ id: 'recovered-msg-1', threadId: 'recovered-thread-1' });
        if (url === `https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/backend/data/db.json`) {
          expect(init?.method).toBe('PUT');
          return Response.json({ content: { sha: `recovered-file-${crypto.randomUUID()}` }, commit: { sha: 'recovered-commit-sha' } });
        }
        throw new Error(`unexpected fetch: ${url}`);
      });
      const result = await (await schedulerStub()).runScheduledDispatch();
      expect(result).toEqual({ processed: 1, sent: 1, failed: 0 });
      const row = await scheduledMailRow(scheduledId);
      expect(row?.status).toBe('sent');
    });
  });
});

describe('凱曜 department prefix', () => {
  it('treats 凱曜專案部 as 專案部 for names, customer rules and stored settings', () => {
    expect(normalizeDepartmentName('凱曜專案部')).toBe('專案部');
    expect(normalizeDepartmentName(' 凱曜管理部 ')).toBe('管理部');
    expect(normalizeDepartmentName('凱曜')).toBe('凱曜');
    expect(normalizeDepartmentName('設計部')).toBe('設計部');

    const database = testDatabase();
    database.tables['設定'].rows.push({ '部門': '凱曜專案部', '組別': 'Odin組', '名字': '楊詠涵', '顯示名': '楊詠涵', '帳號': 'sally.yang@emctaipei.com' });
    const session = { user: '楊詠涵', account: 'sally.yang@emctaipei.com' } as SessionRecord;
    expect(matchesCustomerEditRule(database, session, 'department:專案部')).toBe(true);
    expect(matchesCustomerEditRule(database, session, 'group:Odin組')).toBe(true);
    expect(matchesCustomerEditRule(database, session, 'department:管理部')).toBe(false);

    expect(normalizeSettingsDepartments(database)).toBe(true);
    expect(database.tables['設定'].rows).toContainEqual(expect.objectContaining({ '帳號': 'sally.yang@emctaipei.com', '部門': '專案部' }));
    expect(normalizeSettingsDepartments(database)).toBe(false);
  });
});

describe('Pixel Office shared state', () => {
  async function pixelApi(payload: Record<string, unknown>, token = ''): Promise<Record<string, unknown>> {
    const guarded = ['pixelOfficeUpdate', 'pixelOfficeStaffBack', 'pixelOfficeStoryAdd', 'pixelOfficeStoryRemove', 'pixelOfficeProgress', 'pixelOfficeFun', 'pixelOfficeLevelTitlesUpdate'];
    const action = String(payload.action), op = String(payload.op || '');
    if (!token && (guarded.includes(action) || (action === 'officeMergeRank' && op === 'save') || (action === 'pixelOfficeCat' && (['act', 'care'].includes(op) || (op.startsWith('name') && op !== 'nameGet'))))) {
      const name = action === 'pixelOfficeStoryRemove' || action === 'pixelOfficeLevelTitlesUpdate' ? 'Machi' : String(payload.name || 'Machi');
      token = await seedSession(name === 'Machi' ? 'machi.chen@emctaipei.com' : name.toLowerCase() + '@example.com', name);
    }
    return api(payload, token);
  }

  it('enforces actor identity and preserves anonymous reads', async () => {
    const anna = await seedSession('anna@example.com', 'Anna');
    const noise = await seedSession('noise@example.com', 'Noise');
    const admin = await seedSession('machi.chen@emctaipei.com', 'Machi');
    const update = { action: 'pixelOfficeUpdate', name: 'Anna', patch: { mood: 'happy' } };
    expect(await api(update)).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });
    expect(await api(update, anna)).toMatchObject({ ok: true });
    expect(await api(update, noise)).toMatchObject({ ok: false, reason: 'FORBIDDEN' });
    expect(await api(update, admin)).toMatchObject({ ok: true });
    expect(await api({ action: 'pixelOfficeProgress', name: 'Anna', op: 'get' }, noise)).toMatchObject({ ok: false, reason: 'FORBIDDEN' });
    expect(await api({ action: 'officeMergeRank', op: 'save', name: 'Anna', done: 1, xp: 1 }, admin)).toMatchObject({ ok: false, reason: 'FORBIDDEN' });
    expect(await api({ action: 'officeMergeRank', op: 'list' })).toMatchObject({ ok: true });
    expect(await api({ action: 'pixelOfficeCat', op: 'nameGet' })).toMatchObject({ ok: true });
    expect(await api({ action: 'pixelOfficeCat', op: 'care', name: 'Anna', kind: 'pet' }, noise)).toMatchObject({ ok: false, reason: 'FORBIDDEN' });
    expect(await api({ action: 'pixelOfficeFun', id: 'd:test', v: 1 })).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });
    expect(await api({ action: 'pixelOfficeLevelTitlesUpdate' }, noise)).toMatchObject({ ok: false, reason: 'FORBIDDEN' });
  });

  it('寵物：便便要先吃飯才有、洗澡一週一次、打扮扣自己的平台幣且只扣一次', async () => {
    const care = (kind: string, effect = '') => pixelApi({ action: 'pixelOfficeCat', op: 'care', name: 'Machi', pet: 'dog2', kind, effect });
    expect(await care('clean')).toMatchObject({ ok: true, gained: false });
    const fed = await care('feed', 'food') as { office: { poopAt: number } };
    expect(fed.office.poopAt).toBeGreaterThan(Date.now());
    expect(await care('clean')).toMatchObject({ gained: false });   // 還沒大出來
    expect(await care('bath')).toMatchObject({ gained: true });
    expect(await care('bath')).toMatchObject({ gained: false });
    const token = await seedSession('machi.chen@emctaipei.com', 'Machi');
    expect(await api({ action: 'pixelOfficeCat', op: 'buy', name: 'Machi', pet: 'dog2', item: 'scarf' })).toMatchObject({ ok: false });
    expect(await api({ action: 'pixelOfficeCat', op: 'wear', name: 'Machi', pet: 'dog2', slot: 'neck', item: 'scarf' }, token)).toMatchObject({ ok: false });
  });

  it('寵物：叼禮物給撿拾與能量且一天一次；有人信任度上升，別人少一點（一天最多 3）', async () => {
    const care = (name: string, kind: string) => pixelApi({ action: 'pixelOfficeCat', op: 'care', name, pet: 'cat2', kind }) as Promise<{ gained: boolean; reward?: object; cat: { trust: number } }>;
    expect((await care('Anna', 'gift')).gained).toBe(false);   // 還不熟
    for (let i = 0; i < 3; i++) await care('Anna', 'treat');
    for (let i = 0; i < 3; i++) await care('Anna', 'play');
    for (let i = 0; i < 2; i++) await care('Anna', 'company');
    const gift = await care('Anna', 'gift');
    expect(gift).toMatchObject({ gained: true, reward: { found: 5, energy: 10 }, cat: { trust: 25 } });
    expect((await care('Anna', 'gift')).reward).toBeUndefined();
    for (let i = 0; i < 3; i++) await care('Noise', 'treat');
    await care('Noise', 'play');
    expect((await care('Anna', 'gift')).cat.trust).toBe(22);   // Noise 加了 4 次，Anna 最多少 3
  });

  it('officeMergeRank：闖關榜只往上記、擋掉不認識的名字與錯誤數值', async () => {
    const save = (name: string, done: unknown, xp: unknown) => pixelApi({ action: 'officeMergeRank', op: 'save', name, done, xp });
    expect(await save('余采馨', 12, 300)).toMatchObject({ ok: true, ranks: { 余采馨: { done: 12, xp: 300 } } });
    expect(await save('余采馨', 3, 500)).toMatchObject({ ranks: { 余采馨: { done: 12, xp: 500 } } });
    expect(await save('路人甲', 1, 1)).toMatchObject({ ok: false });
    for (const bad of [-1, 1.5, 1e9, 'abc']) expect(await save('Machi', bad, 0)).toMatchObject({ ok: false });
    const list = await pixelApi({ action: 'officeMergeRank', op: 'list' });
    expect(list).toMatchObject({ ok: true, ranks: { 余采馨: { done: 12 } } });
    expect((list.ranks as Record<string, unknown>).Machi).toBeUndefined();
    const at = (level: number, progress: number) => pixelApi({ action: 'officeMergeRank', op: 'save', name: 'Anna', done: 1, xp: 1, level, progress });
    expect(await at(12, 2)).toMatchObject({ ranks: { Anna: { level: 12, progress: 2 } } });
    expect(await at(11, 5)).toMatchObject({ ranks: { Anna: { level: 12, progress: 2 } } });
    expect(await at(13, 0)).toMatchObject({ ranks: { Anna: { level: 13, progress: 0 }, 余采馨: { level: 1 } } });
    // 離職同仁（預設邱品豪）不列在榜上，名單一起回給前端
    const gone = await save('邱品豪', 5, 50) as { ok: boolean; ranks: Record<string, unknown>; left: string[] };
    expect(gone.ok).toBe(true); expect(gone.ranks).not.toHaveProperty('邱品豪'); expect(gone.left).toEqual(['邱品豪']);
  });

  it('3D 辦公室個人進度：圖鑑取聯集、次數取較大值，換裝置讀得回來；未知名字被拒絕', async () => {
    const empty = await pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'get' });
    expect(empty.ok).toBe(true);
    await pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'save', progress: { dex: { d: [1, 3], n: [2] }, stat: { found: 5, notes: 1, flush: 2 } } });
    const merged = await pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'save', progress: { dex: { d: [3, 4], n: [] }, stat: { found: 2, notes: 7, flush: 0 } } });
    expect(merged.progress).toEqual({ dex: { d: [1, 3, 4], n: [2] }, stat: { found: 5, notes: 7, flush: 2 }, last: null, snackSync: true });
    expect(((await pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'get' })).progress as { dex: { d: number[] } }).dex.d).toEqual([1, 3, 4]);
    const now = Date.now();
    await pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'save', progress: { last: { x: 800, z: 600, at: now - 1000 } } });
    await pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'save', progress: { last: { x: 100, z: 100, at: now - 9000 } } });   // 較舊的不會蓋掉
    expect(((await pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'get' })).progress as { last: { x: number } }).last.x).toBe(800);
    expect((await pixelApi({ action: 'pixelOfficeProgress', name: '路人甲', op: 'save', progress: {} })).ok).toBe(false);
    // 合成遊戲解鎖：只有原本沒有的算新增並標記 fresh，看過就清掉；原本的次數與位置不受影響
    const fromGame = await pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'save', progress: { from: 'merge', dex: { d: [3, 9], n: [2, 7] } } });
    expect(fromGame).toMatchObject({ added: 2, progress: { dex: { d: [1, 3, 4, 9], n: [2, 7] }, fresh: { d: [9], n: [7] }, stat: { found: 5, notes: 7, flush: 2 }, last: { x: 800 } } });
    expect((await pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'save', progress: { from: 'merge', dex: { d: [9], n: [] } } })).added).toBe(0);
    expect(((await pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'save', progress: { seen: { d: [9] } } })).progress as { fresh: unknown }).fresh).toEqual({ d: [], n: [7] });
    await pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'save', progress: { seen: { n: [7] } } });
    expect((await pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'get' })).progress).not.toHaveProperty('fresh');
  });

  it('等級里程碑：舊等級全部補發、同一里程碑只發一次、每天認列有上限；排行榜列出本週新增次數', async () => {
    const stub = env.DATABASE_COORDINATOR.getByName('primary');
    await runInDurableObject(stub, async (_instance, state) => {   // 上線前就存在的進度：Lv.25（120 次）
      state.storage.sql.exec('INSERT INTO pixel_office_settings(key, value, updated_at) VALUES (?, ?, ?)', 'progress:Machi', JSON.stringify({ dex: { d: [1], n: [] }, stat: { found: 120, notes: 0, flush: 0 } }), 1);
    });
    const paid = () => runInDurableObject(stub, async (_instance, state) => state.storage.sql.exec<{ ref: string; amount: number }>("SELECT ref, amount FROM coin_ledger WHERE ref LIKE 'lvpay:%' ORDER BY seq").toArray());
    const save = (found: number) => pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'save', progress: { stat: { found } } });
    const token = await seedSession('machi.chen@emctaipei.com', 'Machi');
    expect((await pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'get' }, token)).levelCoins).toBe(10);
    expect((await pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'get' }, token)).levelCoins).toBeUndefined();
    expect(await paid()).toEqual([{ ref: 'lvpay:Machi:10', amount: 50 }, { ref: 'lvpay:Machi:20', amount: 50 }]);
    expect((await save(100000)).levelCoins).toBe(10);   // 一天最多再認列 100 次 → Lv.45
    expect((await save(100001)).levelCoins).toBeUndefined();
    expect((await paid()).map(row => row.ref)).toEqual(['lvpay:Machi:10', 'lvpay:Machi:20', 'lvpay:Machi:30', 'lvpay:Machi:40']);
    const board = await pixelApi({ action: 'pixelOfficeLeaderboard' });
    expect(board).toMatchObject({ ok: true, rows: [{ name: 'Machi', week: 100, total: 100001, dex: 1 }] });
    // 零食次數以冰箱的伺服器紀錄為準（12/1 起）：瀏覽器回報 1500 次也不採用
    await runInDurableObject(env.MINIGAME_BOARD.getByName('primary'), async (_instance, state) => {
      for (const [day, took] of [['2026-11-30', 30], ['2026-12-02', 25], ['2026-12-03', 3]] as const) state.storage.sql.exec('INSERT INTO fridge_stats (day, nick, took, stocked) VALUES (?, ?, ?, 0)', day, 'Machi', took);
    });
    await pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'save', progress: { stat: { snack: 1500, pet: 4, snackMax: 999, rush: 80 } } });
    await pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'save', progress: { stat: { snack: 2 } } });
    expect(await pixelApi({ action: 'pixelOfficeLeaderboard' })).toMatchObject({ rows: [{ name: 'Machi', total: 100001, snack: 28, pet: 4 }] });   // 零食與毛孩不算進等級
    await expect(pixelApi({ action: 'pixelOfficeProgress', name: 'Machi', op: 'get' })).resolves.toMatchObject({ progress: { stat: { snack: 28, snackMax: 25, rush: 1 }, snackSync: true } });
    const eaten = await pixelApi({ action: 'pixelOfficeUpdate', name: 'Machi', patch: { binge: 'toilet' } }) as { person: { binge: Record<string, number> } };
    expect(eaten.person.binge.toilet - Date.now()).toBeGreaterThan(290_000);
    expect(eaten.person.binge.toilet - Date.now()).toBeLessThanOrEqual(300_000);
    const both = await pixelApi({ action: 'pixelOfficeUpdate', name: 'Machi', patch: { binge: 'burp' } }) as { person: { binge: Record<string, number> } };
    expect(Object.keys(both.person.binge).sort()).toEqual(['burp', 'toilet']);
    expect(await pixelApi({ action: 'pixelOfficeUpdate', name: 'Machi', patch: { binge: 'forever' } })).toMatchObject({ ok: false });
    expect(await pixelApi({ action: 'pixelOfficeUpdate', name: 'Machi', patch: { title: 'h_flush', streak: 3 } })).toMatchObject({ ok: true, person: { title: 'h_flush' } });
    expect((await pixelApi({ action: 'pixelOfficeUpdate', name: 'Machi', patch: { title: '<b>' } })).ok).toBe(false);
  });

  it('連續上線天數以伺服器為準：裝置回報的數字不採用，同一天只算一次', () => {
    const wed = Date.parse('2026-09-16T03:00:00Z');   // 台北週三
    const first = pixelOfficeMergeStreak({}, 5, wed);
    expect(first.streak).toBe(1);
    expect(pixelOfficeMergeStreak(first, 9, wed).streak).toBe(1);
    expect(pixelOfficeMergeStreak(first, 1, wed + 86400000).streak).toBe(2);
    expect(pixelOfficeMergeStreak(first, 1, wed + 3 * 86400000)).toMatchObject({ streak: 0 });   // 週四週五沒上線：週六看已經斷了（週末不算一天）
  });

  it('辦公室小樂趣：先到先得、投影機可反覆切換、狀態回傳所有人共用的紀錄', async () => {
    const first = await pixelApi({ action: 'pixelOfficeFun', id: 'd:5:100:0', v: 1 });
    expect(first.won).toBe(true);
    const second = await pixelApi({ action: 'pixelOfficeFun', id: 'd:5:100:0', v: 1 });
    expect(second.won).toBe(false);
    expect((await pixelApi({ action: 'pixelOfficeFun', id: 'j:5:1:2_3', v: 1 })).won).toBe(true);
    expect((await pixelApi({ action: 'pixelOfficeFun', id: 'j:5:1:2_3', v: 0 })).won).toBe(true);
    expect((await pixelApi({ action: 'pixelOfficeFun', id: '../bad', v: 1 })).ok).toBe(false);
    const state = await pixelApi({ action: 'pixelOfficeState' });
    const claims = state.funClaims as Record<string, number[]>;
    expect(claims['d:5:100:0'][0]).toBe(1);
    expect(claims['j:5:1:2_3'][0]).toBe(0);
  });

  it('keeps one set of level titles per team, shared by everyone and carried on the polling response', async () => {
    const initial = await pixelApi({ action: 'pixelOfficeLevelTitles' });
    expect(initial).toMatchObject({
      ok: true,
      steps: [1, 10, 20, 30, 40, 50],
      videoMembers: ['Noise'],
      titles: {
        graphic: ['改稿見習生', '對齊強迫症', '客戶翻譯機', '一稿過傳說', '打回重做剋星', 'final_真的最終版'],
        video: ['時間軸迷途者', '轉場收集家', '渲染等待者', '一剪入魂', '爆款製造機', '導演剪輯版之神']
      }
    });

    // 稱號跟著狀態一起回，前端不必為了它多打一次 API。
    const state = await pixelApi({ action: 'pixelOfficeState' });
    expect((state.levels as Record<string, unknown>).titles).toEqual(initial.titles);

    // 只送一組不會把另一組洗回預設值；空字串補回預設值；過長的截斷。
    const saved = await pixelApi({
      action: 'pixelOfficeLevelTitlesUpdate',
      titles: { graphic: ['小美工', '', '  切版王  ', '排版之神', '傳奇設計師', '一二三四五六七八九十十一十二十三'] }
    });
    expect((saved.titles as Record<string, string[]>).graphic)
      .toEqual(['小美工', '對齊強迫症', '切版王', '排版之神', '傳奇設計師', '一二三四五六七八九十十一']);
    expect((saved.titles as Record<string, string[]>).video[0]).toBe('時間軸迷途者');

    // 改了稱號也要讓別人的畫面更新：版本號要跟著跳，不能等到有人換狀態才生效。
    const after = await pixelApi({ action: 'pixelOfficeState', since: state.version });
    expect(after.unchanged).toBeUndefined();
    expect((after.levels as Record<string, unknown>).titles).toEqual(saved.titles);

    await expect(pixelApi({ action: 'pixelOfficeLevelTitlesUpdate', titles: ['壞掉的格式'] })).resolves.toMatchObject({ ok: false });
  });

  it('records which floor a person is on (floor 4 heartbeat) and clears it when they return', async () => {
    const up = await pixelApi({ action: 'pixelOfficeUpdate', name: 'Machi', patch: { floor: 4 } });
    expect(up).toMatchObject({ ok: true, person: { name: 'Machi' } });
    expect(Number((up.person as Record<string, unknown>).floor4At)).toBeGreaterThan(Date.now() - 60000);
    const pos = await pixelApi({ action: 'pixelOfficeUpdate', name: 'Machi', patch: { floor: 4, fx: 300.4, fy: 520, fdir: 'left' } });
    expect(pos.person).toMatchObject({ f4x: 300, f4y: 520, f4dir: 'left' });
    const back = await pixelApi({ action: 'pixelOfficeUpdate', name: 'Machi', patch: { floor: 5 } });
    expect((back.person as Record<string, unknown>).floor4At).toBeUndefined();
    expect((back.person as Record<string, unknown>).f4x).toBeUndefined();
  });

  it('shares mood, message, status, position and photos between visitors without a login, and never commits to GitHub', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const empty = await pixelApi({ action: 'pixelOfficeState' });
    expect(empty).toMatchObject({ ok: true, people: [] });

    const updated = await pixelApi({ action: 'pixelOfficeUpdate', name: 'Machi', patch: { mood: 'happy', message: '大家午安', status: 'present', x: 900.4, y: 700, dir: 'left' } });
    expect(updated).toMatchObject({ ok: true, person: { name: 'Machi', mood: 'happy', message: '大家午安', x: 900, y: 700, dir: 'left', photoVersion: 0 } });

    const state = await pixelApi({ action: 'pixelOfficeState' });
    expect(state.people).toEqual([expect.objectContaining({ name: 'Machi', mood: 'happy', message: '大家午安' })]);
    // 沒有變動時只回 unchanged，輪詢幾乎不花流量。
    const unchanged = await pixelApi({ action: 'pixelOfficeState', since: state.version });
    expect(unchanged).toMatchObject({ ok: true, unchanged: true });
    expect(unchanged.people).toBeUndefined();

    // 只改一個欄位，其他欄位保留。
    await pixelApi({ action: 'pixelOfficeUpdate', name: 'Machi', patch: { message: '' } });
    const partial = await pixelApi({ action: 'pixelOfficeState', since: state.version });
    expect(partial.people).toEqual([expect.objectContaining({ name: 'Machi', mood: 'happy', message: '' })]);
    expect(Number(partial.version)).toBeGreaterThan(Number(state.version));

    // 舊的 photo 欄位已改成限時動態：還沒重新整理的舊版畫面送 photo 過來會被忽略，不會存進去。
    const photo = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';
    const legacy = await pixelApi({ action: 'pixelOfficeUpdate', name: 'Anna', patch: { photo, mood: 'joy' } });
    expect(legacy).toMatchObject({ ok: true, person: { mood: 'joy', photoVersion: 0 } });
    expect(await pixelApi({ action: 'pixelOfficePhoto', name: 'Anna' })).toMatchObject({ photo: '', photoVersion: 0 });

    // 驗證：不存在的人、太長的對話、不合法的心情與照片都擋下。
    expect(await pixelApi({ action: 'pixelOfficeUpdate', name: 'Karl', patch: { mood: 'happy' } })).toMatchObject({ ok: false });
    expect(await pixelApi({ action: 'pixelOfficeUpdate', name: 'Noise', patch: { message: 'x'.repeat(61) } })).toMatchObject({ ok: false });
    expect(await pixelApi({ action: 'pixelOfficeUpdate', name: 'Noise', patch: { mood: 'evil' } })).toMatchObject({ ok: false });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('runs 限時動態: 24-hour expiry, like/comment/view, and mirrors every change into the reels table for the admin', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-09-30T02:00:00Z'));
      const puts: Record<string, unknown>[] = [];
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        if (String(input).endsWith('/backend/data/db.json') && init?.method === 'PUT') {
          puts.push(JSON.parse(atob(String(JSON.parse(String(init.body)).content))) as Record<string, unknown>);
          return Response.json({ content: { sha: `story-${crypto.randomUUID()}` }, commit: { sha: 'story-commit' } });
        }
        throw new Error(`unexpected fetch: ${String(input)}`);
      });
      const amber = await seedSession('amber@emctaipei.com', 'Amber');
      const noise = await seedSession('noise@emctaipei.com', 'Noise');
      const anna = await seedSession('anna@emctaipei.com', 'Anna');
      const machi = await seedSession('machi@emctaipei.com', 'Machi');
      const image = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';
      const reelsRows = async () => {
        const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
        return runInDurableObject(stub, async (_instance, state) => {
          const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
          return (JSON.parse(stored.json) as DatabaseSnapshot).tables.reels.rows;
        });
      };

      // 貼出：每位設計師才能貼、只收 data URL 圖片。
      expect(await pixelApi({ action: 'pixelOfficeStoryAdd', name: 'Karl', image })).toMatchObject({ ok: false });
      expect(await pixelApi({ action: 'pixelOfficeStoryAdd', name: 'Leona', image: 'javascript:alert(1)' })).toMatchObject({ ok: false });
      const added = await pixelApi({ action: 'pixelOfficeStoryAdd', name: 'Leona', image });
      expect(added.ok).toBe(true);
      const story = (added.stories as Record<string, unknown>[])[0];
      expect(story).toMatchObject({ name: 'Leona', likes: [], comments: [], expiresAt: Date.parse('2026-10-01T02:00:00Z') });
      expect(JSON.stringify(added)).not.toContain('base64');
      const id = String(story.id);

      // 鏡射到後台 reels 資料表：名字、可直接開的圖片網址、24 小時、到期時間。
      await vi.waitFor(async () => expect((await reelsRows()).length).toBeGreaterThan(0));
      expect((await reelsRows()).find(row => String(row['限時動態連結']).endsWith(`/pixel-story/${id}`)))
        .toMatchObject({ '名字': 'Leona', '保留期限': '24小時', '到期時間': '2026-10-01T02:00:00.000Z', '狀態': '' });

      // 圖片網址可以直接開。
      const served = await SELF.fetch(`https://worker.test/pixel-story/${id}`);
      expect(served.status).toBe(200);
      expect(served.headers.get('Content-Type')).toBe('image/jpeg');

      // 按讚（再按一次取消）、留言、已讀。
      expect(await pixelApi({ action: 'pixelOfficeStoryReact', id }, amber)).toMatchObject({ ok: true });
      expect(await pixelApi({ action: 'pixelOfficeStoryReact', id })).toMatchObject({ ok: false });
      await pixelApi({ action: 'pixelOfficeStoryReact', id }, noise);
      await pixelApi({ action: 'pixelOfficeStoryReact', id }, noise);
      expect(await pixelApi({ action: 'pixelOfficeStoryComment', id, text: '   ' }, amber)).toMatchObject({ ok: false });
      expect(await pixelApi({ action: 'pixelOfficeStoryComment', id, text: 'x'.repeat(101) }, amber)).toMatchObject({ ok: false });
      await pixelApi({ action: 'pixelOfficeStoryComment', id, text: '好可愛' }, amber);
      expect(await pixelApi({ action: 'pixelOfficeStoryView', id }, anna)).toMatchObject({ changed: true });
      expect(await pixelApi({ action: 'pixelOfficeStoryView', id }, anna)).toMatchObject({ changed: false });
      const listed = (await pixelApi({ action: 'pixelOfficeState' })).stories as Record<string, unknown>[];
      expect(listed[0]).toMatchObject({ likes: ['Amber'], viewerCount: 1, comments: [expect.objectContaining({ name: 'Amber', text: '好可愛' })] });
      await vi.waitFor(async () => {
        const row = (await reelsRows()).find(item => String(item['限時動態連結']).endsWith(`/pixel-story/${id}`));
        expect(row).toMatchObject({ '按讚': 'Amber', '已讀': 'Anna' });
        expect(String(row?.['留言'])).toContain('好可愛');
      });

      // 互動會換版本號：其他人的畫面下一次輪詢才會看到。
      const state = await pixelApi({ action: 'pixelOfficeState' });
      await pixelApi({ action: 'pixelOfficeStoryReact', id }, machi);
      expect((await pixelApi({ action: 'pixelOfficeState', since: state.version })).unchanged).toBeUndefined();

      // 24 小時後自動下架：從列表消失、圖片網址 404，而且沒有人動作也會換版本號讓畫面更新。
      const before = await pixelApi({ action: 'pixelOfficeState' });
      vi.setSystemTime(new Date('2026-10-01T02:00:01Z'));
      const after = await pixelApi({ action: 'pixelOfficeState', since: before.version });
      expect(after.unchanged).toBeUndefined();
      expect(after.stories).toEqual([]);
      expect((await SELF.fetch(`https://worker.test/pixel-story/${id}`)).status).toBe(404);
      expect(await pixelApi({ action: 'pixelOfficeStoryReact', id }, amber)).toMatchObject({ ok: false });
      // 互動紀錄留在後台：按讚與留言沒有被清掉。
      const kept = (await reelsRows()).find(item => String(item['限時動態連結']).endsWith(`/pixel-story/${id}`));
      expect(kept).toMatchObject({ '名字': 'Leona' });
      expect(String(kept?.['留言'])).toContain('好可愛');

      // 同時最多 5 則；移除會下架並鏡射。
      vi.setSystemTime(new Date('2026-10-02T02:00:00Z'));
      const ids: string[] = [];
      for (let n = 0; n < 5; n += 1) ids.push(String(((await pixelApi({ action: 'pixelOfficeStoryAdd', name: 'Amber', image })).stories as Record<string, unknown>[]).at(-1)?.id));
      expect(await pixelApi({ action: 'pixelOfficeStoryAdd', name: 'Amber', image })).toMatchObject({ ok: false });
      const removed = await pixelApi({ action: 'pixelOfficeStoryRemove', id: ids[0] });
      expect((removed.stories as unknown[]).length).toBe(4);
      await vi.waitFor(async () => expect((await reelsRows()).find(item => String(item['限時動態連結']).endsWith(`/pixel-story/${ids[0]}`))).toMatchObject({ '狀態': '下架' }));
      expect(puts.length).toBeGreaterThan(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('限時動態 supports GIF and phone videos: chunked storage, Range playback, size limit, and cleanup on removal', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
      if (String(input).endsWith('/backend/data/db.json')) return Response.json({ content: { sha: 'x' }, commit: { sha: 'y' } });
      throw new Error(`unexpected fetch: ${String(input)}`);
    });
    const bytes = Uint8Array.from({ length: 1_200_000 }, (_, index) => index % 251);
    let binary = '';
    for (let index = 0; index < bytes.length; index += 8192) binary += String.fromCharCode(...bytes.subarray(index, index + 8192));
    const base64 = btoa(binary);
    const gif = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
    const video = `data:video/mp4;base64,${base64}`;

    // 種類檢查：只收 GIF 與 mp4／webm／mov 影片，內容不是 base64 也擋下。
    expect(await pixelApi({ action: 'pixelOfficeStoryAdd', name: 'Noise', media: 'data:video/x-msvideo;base64,AAAA' })).toMatchObject({ ok: false });
    expect(await pixelApi({ action: 'pixelOfficeStoryAdd', name: 'Noise', media: 'data:video/mp4;base64,@@@@' })).toMatchObject({ ok: false });
    expect(await pixelApi({ action: 'pixelOfficeStoryAdd', name: 'Noise', media: `data:video/mp4;base64,${'A'.repeat(14_000_004)}` })).toMatchObject({ ok: false });

    const gifAdded = await pixelApi({ action: 'pixelOfficeStoryAdd', name: 'Noise', media: gif });
    expect(gifAdded.ok).toBe(true);
    const gifStory = (gifAdded.stories as Record<string, unknown>[]).find(story => story.mime === 'image/gif');
    expect(gifStory).toMatchObject({ mediaType: 'image', mime: 'image/gif' });
    const gifServed = await SELF.fetch(`https://worker.test/pixel-story/${gifStory?.id}`);
    expect(gifServed.headers.get('Content-Type')).toBe('image/gif');

    // 影片（1.2 MB 超過單列上限，會分段存）：內容原樣還原，Safari 需要的 Range 也要對。
    const added = await pixelApi({ action: 'pixelOfficeStoryAdd', name: 'Noise', media: video });
    expect(added.ok).toBe(true);
    const story = (added.stories as Record<string, unknown>[]).find(item => item.mediaType === 'video');
    expect(story).toMatchObject({ mime: 'video/mp4', mediaType: 'video' });
    const url = `https://worker.test/pixel-story/${story?.id}`;
    const whole = await SELF.fetch(url);
    expect(whole.status).toBe(200);
    expect(whole.headers.get('Accept-Ranges')).toBe('bytes');
    expect(new Uint8Array(await whole.arrayBuffer())).toEqual(bytes);
    const part = await SELF.fetch(url, { headers: { Range: 'bytes=100-199' } });
    expect(part.status).toBe(206);
    expect(part.headers.get('Content-Range')).toBe(`bytes 100-199/${bytes.length}`);
    expect(new Uint8Array(await part.arrayBuffer())).toEqual(bytes.slice(100, 200));
    const tail = await SELF.fetch(url, { headers: { Range: 'bytes=1199990-' } });
    expect(tail.status).toBe(206);
    expect((await tail.arrayBuffer()).byteLength).toBe(10);
    expect((await SELF.fetch(url, { headers: { Range: 'bytes=9999999-' } })).status).toBe(416);

    // 移除後檔案就打不開；內容先留著，要等備份到 Google Drive 之後才清（見下一個測試）。
    await pixelApi({ action: 'pixelOfficeStoryRemove', id: story?.id });
    expect((await SELF.fetch(url)).status).toBe(404);
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const left = await runInDurableObject(stub, async (_instance, state) => state.storage.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM pixel_office_story_chunks WHERE story_id = ?', String(story?.id)).one().n);
    expect(left).toBeGreaterThan(0);
  });

  it('shares what a designer is listening to (Spotify / Apple Music link + title) and only accepts those links', async () => {
    const spotify = 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC';
    const set = await pixelApi({ action: 'pixelOfficeUpdate', name: 'Noise', patch: { music: { url: spotify, title: '  Never Gonna   Give You Up  ' } } });
    expect(set).toMatchObject({ ok: true, person: { music: { url: spotify, provider: 'spotify', title: 'Never Gonna Give You Up' } } });
    const state = await pixelApi({ action: 'pixelOfficeState' });
    expect((state.people as Record<string, unknown>[]).find(person => person.name === 'Noise')).toMatchObject({ music: { provider: 'spotify' } });
    // 其他欄位的更新不會洗掉正在聽的音樂。
    await pixelApi({ action: 'pixelOfficeUpdate', name: 'Noise', patch: { mood: 'happy' } });
    expect(((await pixelApi({ action: 'pixelOfficeState' })).people as Record<string, unknown>[]).find(person => person.name === 'Noise')).toMatchObject({ mood: 'happy', music: { url: spotify } });
    const apple = 'https://music.apple.com/tw/album/some-song/1234567?i=1234568';
    expect(await pixelApi({ action: 'pixelOfficeUpdate', name: 'Noise', patch: { music: { url: apple, title: '' } } }))
      .toMatchObject({ ok: true, person: { music: { provider: 'apple', title: 'Apple Music 單曲' } } });
    // 不是這兩家的連結（含 javascript: 與冒名網域）一律擋下。
    for (const url of ['javascript:alert(1)', 'https://evil.example/https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC', 'https://open.spotify.com.evil.example/track/4uLU6hMCjMI75M1A2tKUQC', 'http://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC', 'https://open.spotify.com/user/someone', 'https://open.spotify.com/artist/37i9dQZF1DXcBWIGoYBM5M', 'https://open.spotify.com/playlist/short']) {
      expect(await pixelApi({ action: 'pixelOfficeUpdate', name: 'Noise', patch: { music: { url, title: 'x' } } })).toMatchObject({ ok: false });
    }
    // Podcast 與歌單、專輯也可以分享。
    for (const kind of ['episode', 'show', 'playlist', 'album']) {
      expect(await pixelApi({ action: 'pixelOfficeUpdate', name: 'Noise', patch: { music: { url: `https://open.spotify.com/${kind}/37i9dQZF1DXcBWIGoYBM5M`, title: kind } } }))
        .toMatchObject({ ok: true, person: { music: { provider: 'spotify' } } });
    }
    // 停止分享。
    const cleared = await pixelApi({ action: 'pixelOfficeUpdate', name: 'Noise', patch: { music: '' } });
    expect((cleared.person as Record<string, unknown>).music).toBeUndefined();
  });

  it('backs expired 限時動態 up to Google Drive before clearing them, retries on failure, and falls back to a 30-day hold', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-09-30T02:00:00Z'));
      const scriptCalls: Record<string, unknown>[] = [];
      let driveOk = false;
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
        const target = String(input);
        if (target.endsWith('/backend/data/db.json')) return Response.json({ content: { sha: 'x' }, commit: { sha: 'y' } });
        if (target.startsWith('https://script.google.com/')) {
          scriptCalls.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
          // Apps Script 的真實行為：先回 302，結果在 location 那一頁。
          return new Response(null, { status: 302, headers: { location: 'https://script.googleusercontent.com/result' } });
        }
        if (target === 'https://script.googleusercontent.com/result') {
          return driveOk ? Response.json({ success: true, url: 'https://drive.google.com/thumbnail?id=drive-file-1' }) : Response.json({ success: false, message: 'Drive 暫時無法使用' });
        }
        throw new Error(`unexpected fetch: ${target}`);
      });
      const amber = await seedSession('amber@emctaipei.com', 'Amber');
      const image = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';
      const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
      const backup = () => runInDurableObject(stub, async instance => instance.runPixelOfficeStoryBackup());
      const stored = (id: string) => runInDurableObject(stub, async (_instance, state) => state.storage.sql.exec<{ image: string; backed_up: number; backup_url: string }>('SELECT image, backed_up, backup_url FROM pixel_office_stories WHERE id = ?', id).one());
      const reels = () => runInDurableObject(stub, async (_instance, state) => (JSON.parse(state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one().json) as DatabaseSnapshot).tables.reels.rows);

      const added = await pixelApi({ action: 'pixelOfficeStoryAdd', name: 'Leona', media: image });
      const id = String((added.stories as Record<string, unknown>[])[0].id);
      await pixelApi({ action: 'pixelOfficeStoryReact', id }, amber);

      // 還沒到期：不備份。
      expect(await backup()).toMatchObject({ due: 0 });
      // 到期後：備份失敗（Drive 回錯誤）→ 內容保留、沒有標成已備份。
      vi.setSystemTime(new Date('2026-10-01T02:01:00Z'));
      await pixelApi({ action: 'pixelOfficeState' });
      expect(await backup()).toMatchObject({ due: 1, backedUp: 0, failures: [expect.stringContaining('Drive 暫時無法使用')] });
      expect(await stored(id)).toMatchObject({ backed_up: 0, image });
      // 5 分鐘內不重試，過了才再試。
      expect(await backup()).toMatchObject({ due: 0 });
      driveOk = true;
      vi.setSystemTime(new Date('2026-10-01T02:07:00Z'));
      expect(await backup()).toMatchObject({ due: 1, backedUp: 1, failures: [] });
      // 送去備份的內容：設計師名、類型、原始內容。
      expect(scriptCalls.at(-1)).toMatchObject({ action: 'backupPixelOfficeStory', serviceKey: 'test-nas-watcher-key', designer: 'Leona', storyId: id, mime: 'image/jpeg', base64: '/9j/4AAQSkZJRgABAQ==' });
      // 備份成功才清掉內容；後台 REELS 的連結換成 Drive 上的備份，按讚紀錄還在。
      expect(await stored(id)).toMatchObject({ backed_up: 1, image: '', backup_url: 'https://drive.google.com/thumbnail?id=drive-file-1' });
      await vi.waitFor(async () => expect((await reels()).find(row => row['限時動態連結'] === 'https://drive.google.com/thumbnail?id=drive-file-1')).toMatchObject({ '名字': 'Leona', '按讚': 'Amber' }));
      expect(await backup()).toMatchObject({ due: 0 });

      // 提前移除也要備份。
      vi.setSystemTime(new Date('2026-10-02T02:00:00Z'));
      const second = await pixelApi({ action: 'pixelOfficeStoryAdd', name: 'Noise', media: image });
      const secondId = String((second.stories as Record<string, unknown>[]).at(-1)?.id);
      await pixelApi({ action: 'pixelOfficeStoryRemove', id: secondId });
      expect(await stored(secondId)).toMatchObject({ image, backed_up: 0 });
      expect(await backup()).toMatchObject({ due: 1, backedUp: 1 });
      expect(await stored(secondId)).toMatchObject({ image: '', backed_up: 1 });

      // 備份一直失敗：最多保留 30 天，不讓內容無限增長。
      driveOk = false;
      const third = await pixelApi({ action: 'pixelOfficeStoryAdd', name: 'Anna', media: image });
      const thirdId = String((third.stories as Record<string, unknown>[]).at(-1)?.id);
      vi.setSystemTime(new Date('2026-10-04T02:00:00Z'));
      await pixelApi({ action: 'pixelOfficeState' });
      expect((await stored(thirdId)).image).toBe(image);
      vi.setSystemTime(new Date('2026-11-05T02:00:00Z'));
      await pixelApi({ action: 'pixelOfficeState' });
      expect((await stored(thirdId)).image).toBe('');
    } finally {
      vi.useRealTimers();
    }
  });

  it('shares each designer\'s look (outfit, cap, glasses) and rejects values outside the wardrobe', async () => {
    const set = await pixelApi({ action: 'pixelOfficeUpdate', name: 'Anna', patch: { look: { outfit: 3, cap: 'blue', glasses: 'sun' } } });
    expect(set).toMatchObject({ ok: true, person: { look: { outfit: 3, cap: 'blue', glasses: 'sun' } } });
    expect(((await pixelApi({ action: 'pixelOfficeState' })).people as Record<string, unknown>[]).find(person => person.name === 'Anna')).toMatchObject({ look: { outfit: 3, cap: 'blue', glasses: 'sun' } });
    // 其他欄位更新不會洗掉造型。
    await pixelApi({ action: 'pixelOfficeUpdate', name: 'Anna', patch: { mood: 'joy' } });
    expect(((await pixelApi({ action: 'pixelOfficeState' })).people as Record<string, unknown>[]).find(person => person.name === 'Anna')).toMatchObject({ mood: 'joy', look: { outfit: 3 } });
    for (const look of [{ outfit: 6, cap: '', glasses: '' }, { outfit: 0, cap: 'red', glasses: '' }, { outfit: 0, cap: '', glasses: 'monocle' }, { outfit: -2, cap: '', glasses: '' }]) {
      expect(await pixelApi({ action: 'pixelOfficeUpdate', name: 'Anna', patch: { look } })).toMatchObject({ ok: false });
    }
    // 全是預設值（原本造型）＝清掉。
    const reset = await pixelApi({ action: 'pixelOfficeUpdate', name: 'Anna', patch: { look: { outfit: -1, cap: '', glasses: '' } } });
    expect((reset.person as Record<string, unknown>).look).toBeUndefined();
  });

  it('turns a designer computer heartbeat into 在座／加班／下班 automatically, without ever committing to GitHub', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const key = 'test-nas-watcher-key';
    // 2026-09-21 是星期一。Date 用台北時間換算：UTC 03:00 = 台北 11:00；UTC 11:30 = 台北 19:30。
    const at = (iso: string) => vi.setSystemTime(new Date(iso));
    const heartbeat = (name: string, serviceKey: string | undefined = key) => pixelApi({ action: 'pixelOfficeHeartbeat', name, serviceKey });
    const statusOf = async (name: string) => ((await pixelApi({ action: 'pixelOfficeState' })).people as Record<string, unknown>[]).find(person => person.name === name)?.status;
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      // 金鑰不對、沒帶、名字不存在都擋下。
      at('2026-09-21T03:00:00Z');
      expect(await heartbeat('Noise', 'wrong-key')).toMatchObject({ ok: false });
      expect(await heartbeat('Noise', '')).toMatchObject({ ok: false });
      expect(await heartbeat('Karl')).toMatchObject({ ok: false });
      expect(await statusOf('Noise')).toBeUndefined();

      // 白天開機：在座。
      expect(await heartbeat('Noise')).toMatchObject({ ok: true, status: 'present', changed: true });
      expect(await statusOf('Noise')).toBe('present');

      // 狀態沒變的心跳不能驚動其他人的畫面：版本號不變，since 輪詢仍是 unchanged。
      const before = await pixelApi({ action: 'pixelOfficeState' });
      at('2026-09-21T03:01:00Z');
      expect(await heartbeat('Noise')).toMatchObject({ ok: true, status: 'present', changed: false });
      expect(await pixelApi({ action: 'pixelOfficeState', since: before.version })).toMatchObject({ ok: true, unchanged: true });

      // 電腦一直開著、過了晚上七點：自動切成加班（台北 19:30）。
      at('2026-09-21T11:30:00Z');
      for (let minute = 0; minute < 5; minute += 1) { at(`2026-09-21T11:${String(26 + minute).padStart(2, '0')}:00Z`); await heartbeat('Noise'); }
      at('2026-09-21T11:30:00Z');
      expect(await heartbeat('Noise')).toMatchObject({ status: 'overtime' });
      expect(await statusOf('Noise')).toBe('overtime');

      // 關機：最後一次心跳之後超過 5 分鐘沒消息，讀狀態時自動變下班（4 分鐘內不算）。
      at('2026-09-21T11:34:00Z');
      expect(await statusOf('Noise')).toBe('overtime');
      at('2026-09-21T11:36:00Z');
      expect(await statusOf('Noise')).toBe('offwork');

      // 隔天早上開機（台北 09:00）：自動回到在座。
      at('2026-09-22T01:00:00Z');
      expect(await heartbeat('Noise')).toMatchObject({ status: 'present', changed: true });

      // 使用者手動點「下班」：電腦還開著的期間，心跳不會把它蓋回在座。
      for (const minute of ['02', '04', '06', '08', '10']) { at(`2026-09-22T01:${minute}:00Z`); await heartbeat('Noise'); }
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Noise', patch: { status: 'offwork' } });
      at('2026-09-22T01:11:00Z');
      expect(await heartbeat('Noise')).toMatchObject({ status: 'offwork', changed: false });
      // 電腦關機再開機之後就重新由電腦決定。
      at('2026-09-22T02:00:00Z');
      expect(await heartbeat('Noise')).toMatchObject({ status: 'present', changed: true });

      // 出國／公出：電腦關機時不會被改成下班；下次開機才回到在座。
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Noise', patch: { status: 'abroad' } });
      at('2026-09-22T05:00:00Z');
      expect(await statusOf('Noise')).toBe('abroad');
      expect(await heartbeat('Noise')).toMatchObject({ status: 'present' });

      // 廁所：電腦關機超過門檻就是回家了，改成下班；使用者在電腦離線之後才手動指定的狀態則尊重。
      // 時間用下午三點：中午 12–14 點關機會被判成用餐（見下面那一則），這裡要測的是「回家」。
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Noise', patch: { status: 'toilet' } });
      at('2026-09-22T07:10:00Z');
      expect(await statusOf('Noise')).toBe('offwork');
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Noise', patch: { status: 'present' } });
      at('2026-09-22T07:12:00Z');
      expect(await statusOf('Noise')).toBe('present');

      // 電腦開著時手動解除下班（晚上 22:00），之後電腦離線超過 5 分鐘就直接回到下班，不必等兩小時。
      at('2026-09-22T14:00:00Z');
      await heartbeat('Noise');
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Noise', patch: { status: 'present' } });
      at('2026-09-22T14:02:00Z');
      expect(await statusOf('Noise')).toBe('present');
      at('2026-09-22T14:08:00Z');
      expect(await statusOf('Noise')).toBe('offwork');

      // 'auto' 不是狀態而是出口：把手動標記清掉、交還給電腦判斷。沒有它的話手動點過就只能等
      // 跨時段或關機重開（2026-09-22 誤把 Leona 設成手動的下班，就是靠這個救回來的）。
      at('2026-09-22T03:00:00Z');
      await heartbeat('Noise');
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Noise', patch: { status: 'offwork' } });
      expect(await statusOf('Noise')).toBe('offwork');
      const held = await pixelApi({ action: 'pixelOfficeState' });
      expect((held.people as Record<string, unknown>[]).find(p => p.name === 'Noise')).toMatchObject({ statusSource: 'manual' });
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Noise', patch: { status: 'auto' } });
      const freed = (await pixelApi({ action: 'pixelOfficeState' })).people as Record<string, unknown>[];
      // 台北 11:00 的上班時間，交還之後應該回到在座，而且不再帶手動標記。
      expect(freed.find(p => p.name === 'Noise')).toMatchObject({ status: 'present', statusSource: 'auto' });
      expect(freed.find(p => p.name === 'Noise')).not.toHaveProperty('statusBaseline');

      // 從來沒有心跳的人（沒安裝爬蟲）完全不會被自動改狀態。
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Leona', patch: { status: 'present' } });
      at('2026-09-23T05:00:00Z');
      expect(await statusOf('Leona')).toBe('present');

      // 加班可以由使用者手動指定，也能被驗證接受。
      expect(await pixelApi({ action: 'pixelOfficeUpdate', name: 'Leona', patch: { status: 'overtime' } })).toMatchObject({ ok: true });
      expect(await pixelApi({ action: 'pixelOfficeUpdate', name: 'Leona', patch: { status: 'sleeping' } })).toMatchObject({ ok: false });
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('企劃／專案同仁下班後走動：舊的「在座」變加班，原地不動仍在線，離開頁面五分鐘才回下班', async () => {
    const at = (iso: string) => vi.setSystemTime(new Date(iso));
    const mine = async () => ((await pixelApi({ action: 'pixelOfficeState' })).people as Record<string, unknown>[]).find(p => p.name === '李明庭');
    const walk = (fx: number) => pixelApi({ action: 'pixelOfficeUpdate', name: '李明庭', patch: { floor: 4, fx, fy: 500, fdir: 'down' } });
    await runInDurableObject(env.DATABASE_COORDINATOR.getByName('primary'), async (_instance, state) => {
      state.storage.sql.exec('INSERT OR REPLACE INTO pixel_office_staff(seat, name, account, joined_at) VALUES (?, ?, ?, ?)', 90, '李明庭', '', Date.now());
    });
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      at('2026-09-21T03:00:00Z');
      await pixelApi({ action: 'pixelOfficeUpdate', name: '李明庭', patch: { status: 'auto' } });
      at('2026-09-21T12:00:00Z');   // 台北 20:00
      await walk(700);
      expect(await mine()).toMatchObject({ status: 'overtime' });
      at('2026-09-21T12:04:00Z');
      await walk(760);
      at('2026-09-21T12:08:00Z');
      await walk(760);   // 沒有移動：開著頁面的回報
      at('2026-09-21T12:12:00Z');
      expect(await mine()).toMatchObject({ status: 'overtime' });
      at('2026-09-21T12:13:30Z');
      expect(await mine()).toMatchObject({ status: 'offwork' });
    } finally {
      vi.useRealTimers();
    }
  });

  it('turns Google Calendar meetings into 會議 and hands the status back when the meeting ends', async () => {
    const key = 'test-nas-watcher-key';
    const at = (iso: string) => vi.setSystemTime(new Date(iso));
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      // 2026-09-21（一）台北 14:00 = UTC 06:00，上班時間。
      const now = Date.parse('2026-09-21T06:00:00Z');
      at('2026-09-21T06:00:00Z');
      await seedCalendarToken();
      // 先讓五個人都有資料（心跳），狀態是在座。
      for (const name of ['Machi', 'Anna', 'Amber', 'Leona', 'Noise']) {
        await pixelApi({ action: 'pixelOfficeHeartbeat', name, serviceKey: key, idleSeconds: 3 });
      }

      // Machi 正在開一小時的會、Anna 整天請假（超過四小時的忙碌不算會議）、Amber 沒事、
      // Leona 的行事曆看不到（沒有權限）、Noise 的忙碌時段還沒開始。
      let fetchSpy = mockFreeBusy({
        'machi.chen@emctaipei.com': [[now - 20 * 60_000, now + 40 * 60_000]],
        'anna.hsu@emctaipei.com': [[now - 6 * 60 * 60_000, now + 6 * 60 * 60_000]],
        'amber.tian@emctaipei.com': [],
        'leona.chen@emctaipei.com': { errors: [{ domain: 'global', reason: 'notFound' }] },
        'noise.zhong@emctaipei.com': []
      });
      expect(await runCalendarSync(now)).toMatchObject({ ok: true, meeting: ['Machi'], unreadable: ['Leona'] });
      expect(await statusOfPerson('Machi')).toMatchObject({ status: 'meeting', statusSource: 'calendar' });
      expect(await statusOfPerson('Anna')).toMatchObject({ status: 'present' });
      expect(await statusOfPerson('Amber')).toMatchObject({ status: 'present' });
      expect(await statusOfPerson('Leona')).toMatchObject({ status: 'present' });
      fetchSpy.mockRestore();

      // 開會中敲一下鍵盤還不算回座位：要連續在電腦前 3 分鐘才收回，不然畫面會一直閃。
      at('2026-09-21T06:10:00Z');
      expect(await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Machi', serviceKey: key, idleSeconds: 3 }))
        .toMatchObject({ status: 'meeting', changed: false });

      // 開會中離開座位也不會被改成廁所，而且「連續在電腦前」的計時要被打斷重來。
      at('2026-09-21T06:11:00Z');
      expect(await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Machi', serviceKey: key, idleSeconds: 30 * 60 }))
        .toMatchObject({ status: 'meeting' });
      at('2026-09-21T06:14:00Z');
      expect(await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Machi', serviceKey: key, idleSeconds: 3 }))
        .toMatchObject({ status: 'meeting', changed: false });

      // 散會了但行事曆上的事件還沒結束：人連續在電腦前 3 分鐘，就把會議收回成在座
      // （2026-09-23 使用者要求「人還在電腦前就把狀態改回位置上」）。
      for (const minute of ['15', '16']) {
        at(`2026-09-21T06:${minute}:00Z`);
        await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Machi', serviceKey: key, idleSeconds: 3 });
      }
      at('2026-09-21T06:17:00Z');
      expect(await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Machi', serviceKey: key, idleSeconds: 3 }))
        .toMatchObject({ status: 'present', changed: true });
      expect(await statusOfPerson('Machi')).toMatchObject({ status: 'present', statusSource: 'auto' });

      // 而且行事曆下一分鐘不會再把他設回會議——兩邊來回設的話畫面就會一分鐘閃一次。
      const during = Date.parse('2026-09-21T06:18:00Z');
      at('2026-09-21T06:18:00Z');
      fetchSpy = mockFreeBusy({
        'machi.chen@emctaipei.com': [[during - 20 * 60_000, during + 20 * 60_000]],
        'anna.hsu@emctaipei.com': [], 'amber.tian@emctaipei.com': [],
        'leona.chen@emctaipei.com': [], 'noise.zhong@emctaipei.com': []
      });
      expect(await runCalendarSync(during)).toMatchObject({ detected: { Machi: 'meeting' }, meeting: [], atDesk: ['Machi'] });
      expect(await statusOfPerson('Machi')).toMatchObject({ status: 'present', statusSource: 'auto' });
      fetchSpy.mockRestore();

      // 換一個情境測「散會後交還」：人離開座位去會議室開會，事件結束才由行事曆收回。
      at('2026-09-21T06:20:00Z');
      await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Machi', serviceKey: key, idleSeconds: 30 * 60 });
      const inMeeting = Date.parse('2026-09-21T06:21:00Z');
      at('2026-09-21T06:21:00Z');
      fetchSpy = mockFreeBusy({
        'machi.chen@emctaipei.com': [[inMeeting - 20 * 60_000, inMeeting + 20 * 60_000]],
        'anna.hsu@emctaipei.com': [], 'amber.tian@emctaipei.com': [],
        'leona.chen@emctaipei.com': [], 'noise.zhong@emctaipei.com': []
      });
      expect(await runCalendarSync(inMeeting)).toMatchObject({ meeting: ['Machi'] });
      fetchSpy.mockRestore();
      for (const minute of ['25', '30', '35', '40', '44']) {
        at(`2026-09-21T06:${minute}:00Z`);
        await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Machi', serviceKey: key, idleSeconds: 30 * 60 });
      }
      const after = Date.parse('2026-09-21T06:45:00Z');
      at('2026-09-21T06:45:00Z');
      fetchSpy = mockFreeBusy({
        'machi.chen@emctaipei.com': [], 'anna.hsu@emctaipei.com': [], 'amber.tian@emctaipei.com': [],
        'leona.chen@emctaipei.com': [], 'noise.zhong@emctaipei.com': []
      });
      expect(await runCalendarSync(after)).toMatchObject({ ok: true, released: ['Machi'] });
      expect(await statusOfPerson('Machi')).toMatchObject({ status: 'present', statusSource: 'auto' });
      fetchSpy.mockRestore();

      // 手動點的公出、出國是電腦看不出來的，行事曆不覆蓋（使用者的選擇優先）。
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Amber', patch: { status: 'out' } });
      fetchSpy = mockFreeBusy({
        'machi.chen@emctaipei.com': [], 'anna.hsu@emctaipei.com': [],
        'amber.tian@emctaipei.com': [[after - 10 * 60_000, after + 10 * 60_000]],
        'leona.chen@emctaipei.com': [], 'noise.zhong@emctaipei.com': []
      });
      expect(await runCalendarSync(after)).toMatchObject({ meeting: [], manualHeld: ['Amber'] });
      expect(await statusOfPerson('Amber')).toMatchObject({ status: 'out', statusSource: 'manual' });
      fetchSpy.mockRestore();

      // 但手動點的「在座」這種電腦自己也判斷得出來的狀態，行事曆可以蓋掉——不然手動點過一次之後
      // 行事曆就永遠卡住（2026-09-22 使用者回報「行事曆有會議但狀態沒更新」）。
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Amber', patch: { status: 'present' } });
      fetchSpy = mockFreeBusy({
        'machi.chen@emctaipei.com': [], 'anna.hsu@emctaipei.com': [],
        'amber.tian@emctaipei.com': [[after - 10 * 60_000, after + 10 * 60_000]],
        'leona.chen@emctaipei.com': [], 'noise.zhong@emctaipei.com': []
      });
      expect(await runCalendarSync(after)).toMatchObject({ detected: { Amber: 'meeting' }, meeting: ['Amber'], manualHeld: [] });
      expect(await statusOfPerson('Amber')).toMatchObject({ status: 'meeting', statusSource: 'calendar' });
      fetchSpy.mockRestore();
      // 散會後照樣交還給電腦判斷。
      fetchSpy = mockFreeBusy({
        'machi.chen@emctaipei.com': [], 'anna.hsu@emctaipei.com': [], 'amber.tian@emctaipei.com': [],
        'leona.chen@emctaipei.com': [], 'noise.zhong@emctaipei.com': []
      });
      expect(await runCalendarSync(after)).toMatchObject({ released: ['Amber'] });
      expect(await statusOfPerson('Amber')).toMatchObject({ statusSource: 'auto' });
      fetchSpy.mockRestore();
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Amber', patch: { status: 'out' } });
      fetchSpy = mockFreeBusy({
        'machi.chen@emctaipei.com': [], 'anna.hsu@emctaipei.com': [],
        'amber.tian@emctaipei.com': [[after - 10 * 60_000, after + 10 * 60_000]],
        'leona.chen@emctaipei.com': [], 'noise.zhong@emctaipei.com': []
      });
      expect(await statusOfPerson('Amber')).toMatchObject({ status: 'out', statusSource: 'manual' });
      // 手動點的會議，行事曆散會時也不會幫忙收回——要自己取消。
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Amber', patch: { status: 'meeting' } });
      fetchSpy.mockRestore();
      fetchSpy = mockFreeBusy({
        'machi.chen@emctaipei.com': [], 'anna.hsu@emctaipei.com': [], 'amber.tian@emctaipei.com': [],
        'leona.chen@emctaipei.com': [], 'noise.zhong@emctaipei.com': []
      });
      expect(await runCalendarSync(after)).toMatchObject({ released: [] });
      expect(await statusOfPerson('Amber')).toMatchObject({ status: 'meeting', statusSource: 'manual' });
      fetchSpy.mockRestore();

      // 假日與上班時段以外完全不查（不浪費 API 配額，也不會在週末把人改成會議）。
      const neverCalled = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => { throw new Error('不該查行事曆'); });
      expect(await runCalendarSync(Date.parse('2026-09-26T06:00:00Z'))).toMatchObject({ skipped: 'holiday' });
      expect(await runCalendarSync(Date.parse('2026-09-21T16:00:00Z'))).toMatchObject({ skipped: 'off-hours' });
      expect(neverCalled).not.toHaveBeenCalled();
      neverCalled.mockRestore();
    } finally {
      vi.useRealTimers();
    }
  });

  it('puts 公出／用餐 back to 在座 once the person has been at the computer for a while', async () => {
    const key = 'test-nas-watcher-key';
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const at = (iso: string) => vi.setSystemTime(new Date(Date.parse(iso)));
      // 平日下午（台北 15:00），電腦開著、人在座位上。
      at('2026-09-21T07:00:00Z');
      await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Leona', serviceKey: key, idleSeconds: 3 });

      // 自己點了公出。電腦判斷不出來，所以只要人不在電腦前就一直維持。
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Leona', patch: { status: 'out' } });
      at('2026-09-21T07:01:00Z');
      expect(await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Leona', serviceKey: key, idleSeconds: 30 * 60 }))
        .toMatchObject({ status: 'out' });

      // 回來了：頭兩分鐘還不算數（敲一下鍵盤就跳回去的話畫面會一直閃）。
      at('2026-09-21T07:02:00Z');
      expect(await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Leona', serviceKey: key, idleSeconds: 3 }))
        .toMatchObject({ status: 'out', changed: false });
      at('2026-09-21T07:04:00Z');
      expect(await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Leona', serviceKey: key, idleSeconds: 3 }))
        .toMatchObject({ status: 'out', changed: false });
      // 連續滿 3 分鐘：收回成在座（2026-09-23 使用者要求）。
      at('2026-09-21T07:05:00Z');
      expect(await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Leona', serviceKey: key, idleSeconds: 3 }))
        .toMatchObject({ status: 'present', changed: true });
      expect(await statusOfPerson('Leona')).toMatchObject({ status: 'present', statusSource: 'auto' });

      // 中間離開一次，計時要重來，不能把離開前後的時間加在一起。
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Leona', patch: { status: 'out' } });
      at('2026-09-21T07:06:00Z');
      await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Leona', serviceKey: key, idleSeconds: 3 });
      at('2026-09-21T07:08:00Z');
      await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Leona', serviceKey: key, idleSeconds: 30 * 60 });
      at('2026-09-21T07:10:00Z');
      expect(await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Leona', serviceKey: key, idleSeconds: 3 }))
        .toMatchObject({ status: 'out', changed: false });

      // 手動點的「用餐」也一樣收得回來（中午沒去吃、一直在電腦前）。
      at('2026-09-21T04:00:00Z');
      await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Amber', serviceKey: key, idleSeconds: 3 });
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Amber', patch: { status: 'lunch' } });
      for (const minute of ['01', '02', '03']) {
        at(`2026-09-21T04:${minute}:00Z`);
        await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Amber', serviceKey: key, idleSeconds: 3 });
      }
      at('2026-09-21T04:04:00Z');
      expect(await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Amber', serviceKey: key, idleSeconds: 3 }))
        .toMatchObject({ status: 'present' });

      // 出國與休假不收：那兩個期間開電腦處理一點事很正常，不該被改成在座。
      for (const [name, status] of [['Noise', 'abroad'], ['Anna', 'leave']] as const) {
        at('2026-09-21T07:20:00Z');
        await pixelApi({ action: 'pixelOfficeHeartbeat', name, serviceKey: key, idleSeconds: 3 });
        await pixelApi({ action: 'pixelOfficeUpdate', name, patch: { status } });
        for (const minute of ['21', '22', '23', '24', '25']) {
          at(`2026-09-21T07:${minute}:00Z`);
          await pixelApi({ action: 'pixelOfficeHeartbeat', name, serviceKey: key, idleSeconds: 3 });
        }
        expect(await statusOfPerson(name)).toMatchObject({ status, statusSource: 'manual' });
      }

      // 舊版爬蟲沒回報 idleSeconds：電腦開著不等於人在，不能拿來收回公出。
      at('2026-09-21T08:00:00Z');
      await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Leona', serviceKey: key, idleSeconds: 3 });
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Leona', patch: { status: 'out' } });
      for (const minute of ['01', '02', '03', '04', '05']) {
        at(`2026-09-21T08:${minute}:00Z`);
        await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Leona', serviceKey: key });
      }
      expect(await statusOfPerson('Leona')).toMatchObject({ status: 'out', statusSource: 'manual' });
    } finally {
      vi.useRealTimers();
    }
  });

  it('uses event details to distinguish 休假 from 會議 and falls back per calendar when details are private', async () => {
    const key = 'test-nas-watcher-key';
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const now = Date.parse('2026-09-21T06:00:00Z');
      vi.setSystemTime(new Date(now));
      await seedCalendarToken('https://www.googleapis.com/auth/calendar.freebusy https://www.googleapis.com/auth/calendar.events.readonly');
      for (const name of ['Machi', 'Anna', 'Amber', 'Leona', 'Noise']) {
        await pixelApi({ action: 'pixelOfficeHeartbeat', name, serviceKey: key, idleSeconds: 3 });
      }
      const shortBusy: [number, number][] = [[now - 20 * 60_000, now + 40 * 60_000]];
      const allDayBusy: [number, number][] = [[Date.parse('2026-09-20T16:00:00Z'), Date.parse('2026-09-21T16:00:00Z')]];
      const timed = (eventType: string, summary: string) => ({
        status: 'confirmed', eventType, summary,
        start: { dateTime: new Date(now - 20 * 60_000).toISOString() },
        end: { dateTime: new Date(now + 40 * 60_000).toISOString() }
      });
      let fetchSpy = mockCalendarApi({
        'machi.chen@emctaipei.com': shortBusy,
        'anna.hsu@emctaipei.com': allDayBusy,
        'amber.tian@emctaipei.com': allDayBusy,
        'leona.chen@emctaipei.com': shortBusy,
        'noise.zhong@emctaipei.com': shortBusy
      }, {
        'machi.chen@emctaipei.com': [timed('default', '設計週會')],
        'anna.hsu@emctaipei.com': [{
          status: 'confirmed', eventType: 'outOfOffice', summary: 'Out of office',
          start: { date: '2026-09-21' }, end: { date: '2026-09-22' }
        }],
        'amber.tian@emctaipei.com': [{
          status: 'confirmed', eventType: 'default', summary: '特休', transparency: 'transparent',
          organizer: { email: 'amber.tian@emctaipei.com' },
          start: { date: '2026-09-21' }, end: { date: '2026-09-22' }
        }],
        // 事件內容沒分享，但 freeBusy 看得到：仍能保守判成會議。
        'leona.chen@emctaipei.com': { status: 403 },
        // 專注時間即使顯示 busy，也不是會議。
        'noise.zhong@emctaipei.com': [timed('focusTime', '專心工作')]
      });
      expect(await runCalendarSync(now)).toMatchObject({
        ok: true, meeting: ['Machi', 'Leona'], leave: ['Anna', 'Amber'], detailUnreadable: ['Leona']
      });
      expect(await statusOfPerson('Machi')).toMatchObject({ status: 'meeting', statusSource: 'calendar' });
      expect(await statusOfPerson('Anna')).toMatchObject({ status: 'leave', statusSource: 'calendar' });
      expect(await statusOfPerson('Amber')).toMatchObject({ status: 'leave', statusSource: 'calendar' });
      expect(await statusOfPerson('Leona')).toMatchObject({ status: 'meeting', statusSource: 'calendar' });
      expect(await statusOfPerson('Noise')).toMatchObject({ status: 'present' });
      fetchSpy.mockRestore();

      // 電腦仍有心跳也不覆蓋行事曆休假。
      expect(await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Anna', serviceKey: key, idleSeconds: 3 }))
        .toMatchObject({ status: 'leave', changed: false });

      // 真實團隊行事曆會把「Leona休假」分享給每個人，而且事件本身設為空閒。共享事件只應
      // 讓建立者／被標題點名的 Leona 休假，不能讓五個人的看板一起變成休假。
      const sharedLeonaLeave = {
        status: 'confirmed', eventType: 'default', summary: 'Leona休假', transparency: 'transparent',
        organizer: { email: 'leona.chen@emctaipei.com' },
        start: { date: '2026-09-21' }, end: { date: '2026-09-22' }
      };
      fetchSpy = mockCalendarApi({
        'machi.chen@emctaipei.com': [], 'anna.hsu@emctaipei.com': [], 'amber.tian@emctaipei.com': [],
        'leona.chen@emctaipei.com': [], 'noise.zhong@emctaipei.com': []
      }, {
        'machi.chen@emctaipei.com': [sharedLeonaLeave], 'anna.hsu@emctaipei.com': [sharedLeonaLeave],
        'amber.tian@emctaipei.com': [sharedLeonaLeave], 'leona.chen@emctaipei.com': [sharedLeonaLeave],
        'noise.zhong@emctaipei.com': [sharedLeonaLeave]
      });
      expect(await runCalendarSync(now + 60_000)).toMatchObject({
        leave: ['Leona'], released: expect.arrayContaining(['Machi', 'Anna', 'Amber'])
      });
      expect(await statusOfPerson('Machi')).toMatchObject({ status: 'present', statusSource: 'auto' });
      expect(await statusOfPerson('Anna')).toMatchObject({ status: 'present', statusSource: 'auto' });
      expect(await statusOfPerson('Amber')).toMatchObject({ status: 'present', statusSource: 'auto' });
      expect(await statusOfPerson('Leona')).toMatchObject({ status: 'leave', statusSource: 'calendar' });
      expect(await statusOfPerson('Noise')).toMatchObject({ status: 'present', statusSource: 'auto' });
      fetchSpy.mockRestore();

      // 所有事件結束後才交還自動狀態。
      fetchSpy = mockCalendarApi({
        'machi.chen@emctaipei.com': [], 'anna.hsu@emctaipei.com': [], 'amber.tian@emctaipei.com': [],
        'leona.chen@emctaipei.com': [], 'noise.zhong@emctaipei.com': []
      }, {
        'machi.chen@emctaipei.com': [], 'anna.hsu@emctaipei.com': [], 'amber.tian@emctaipei.com': [],
        'leona.chen@emctaipei.com': { status: 403 }, 'noise.zhong@emctaipei.com': []
      });
      expect(await runCalendarSync(now + 120_000)).toMatchObject({ released: ['Leona'] });
      expect(await statusOfPerson('Anna')).toMatchObject({ status: 'present', statusSource: 'auto' });
      fetchSpy.mockRestore();
    } finally {
      vi.useRealTimers();
    }
  });

  it('never changes anyone when the calendar cannot be read', async () => {
    const key = 'test-nas-watcher-key';
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const now = Date.parse('2026-09-21T06:00:00Z');
      vi.setSystemTime(new Date(now));
      await pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Machi', serviceKey: key, idleSeconds: 3 });

      // 還沒重新授權（沒有帶行事曆權限的 token）：這一輪什麼都不做。
      expect(await runCalendarSync(now)).toMatchObject({ ok: false, reason: 'no-token' });
      expect(await statusOfPerson('Machi')).toMatchObject({ status: 'present' });

      // 授權了但 Google 回錯（例如專案還沒啟用 Calendar API）：一樣什麼都不做。
      await seedCalendarToken();
      const failing = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input: RequestInfo | URL) => {
        const url = String(input instanceof Request ? input.url : input);
        if (url.includes('oauth2.googleapis.com/token')) return new Response(JSON.stringify({ access_token: 'x', expires_in: 3600 }), { status: 200 });
        return new Response(JSON.stringify({ error: { message: 'Google Calendar API has not been used in project' } }), { status: 403 });
      });
      expect(await runCalendarSync(now)).toMatchObject({ ok: false, reason: 'freebusy-failed', status: 403 });
      expect(await statusOfPerson('Machi')).toMatchObject({ status: 'present' });
      failing.mockRestore();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows 用餐 at lunch time when the computer is idle, and 下班 on weekends and public holidays', async () => {
    const key = 'test-nas-watcher-key';
    const at = (iso: string) => vi.setSystemTime(new Date(iso));
    const heartbeat = (idleSeconds?: number) => pixelApi({ action: 'pixelOfficeHeartbeat', name: 'Amber', serviceKey: key, ...(idleSeconds === undefined ? {} : { idleSeconds }) });
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      // 2026-09-21 是星期一。台北 = UTC+8。
      // 中午 12:30 還在打字（閒置 30 秒）：照樣在座。
      at('2026-09-21T04:30:00Z');
      expect(await heartbeat(30)).toMatchObject({ status: 'present' });

      // 中午 12:31 已經離開座位五分鐘：用餐。
      at('2026-09-21T04:31:00Z');
      expect(await heartbeat(5 * 60)).toMatchObject({ status: 'lunch' });

      // 回到座位：自動回到在座，不用手動點。
      at('2026-09-21T04:32:00Z');
      expect(await heartbeat(10)).toMatchObject({ status: 'present' });

      // 兩點之後閒置著就不是用餐而是離開座位（廁所）。
      at('2026-09-21T06:05:00Z');
      expect(await heartbeat(30 * 60)).toMatchObject({ status: 'toilet' });

      // 一般上班時間離開座位滿五分鐘：廁所；回來打字就自動回到在座。
      at('2026-09-21T07:00:00Z');
      expect(await heartbeat(4 * 60)).toMatchObject({ status: 'present' });
      at('2026-09-21T07:05:00Z');
      expect(await heartbeat(5 * 60)).toMatchObject({ status: 'toilet' });
      at('2026-09-21T07:06:00Z');
      expect(await heartbeat(3)).toMatchObject({ status: 'present' });

      const statusNow = async () => ((await pixelApi({ action: 'pixelOfficeState' })).people as Record<string, unknown>[])
        .find(person => person.name === 'Amber')?.status;
      // 離席後電腦跟著睡著、心跳停了：一小時內維持廁所，不當成下班；超過才轉下班。
      at('2026-09-21T07:10:00Z');
      expect(await heartbeat(5 * 60)).toMatchObject({ status: 'toilet' });
      at('2026-09-21T07:40:00Z');
      expect(await statusNow()).toBe('toilet');
      at('2026-09-21T08:12:00Z');
      expect(await statusNow()).toBe('offwork');
      at('2026-09-21T08:20:00Z');
      expect(await heartbeat(3)).toMatchObject({ status: 'present' });

      // 加班時段離開座位也是廁所——閒置著就不算還在工作。
      at('2026-09-21T11:30:00Z');
      expect(await heartbeat(3)).toMatchObject({ status: 'overtime' });
      at('2026-09-21T11:31:00Z');
      expect(await heartbeat(10 * 60)).toMatchObject({ status: 'toilet' });
      at('2026-09-21T11:32:00Z');
      expect(await heartbeat(3)).toMatchObject({ status: 'overtime' });

      // 爬蟲沒回報閒置秒數（舊版本或查不到）時，中午也只會是在座，不會誤判成用餐。
      at('2026-09-21T04:40:00Z');
      expect(await heartbeat()).toMatchObject({ status: 'present' });

      // 午休時間電腦關機／睡著（超過門檻沒心跳）＝去吃飯了，顯示用餐而不是下班
      // （使用者 2026-09-30 中午看到 Leona 與 Machi 掛著下班）。
      at('2026-09-21T04:50:00Z');
      expect(await statusNow()).toBe('lunch');

      // 兩點過後同一台電腦還是沒心跳：回到下班。
      at('2026-09-21T06:20:00Z');
      expect(await statusNow()).toBe('offwork');

      // 隔天中午，這台電腦整天都沒開過：維持下班，不會憑空變成用餐
      // （不然一到 12:00 全隊都會一起變用餐中）。
      at('2026-09-22T04:30:00Z');
      expect(await statusNow()).toBe('offwork');

      // 星期六：電腦開著、人在電腦前算加班（2026-11-08 起）。
      at('2026-09-26T02:00:00Z');
      expect(await heartbeat(5)).toMatchObject({ status: 'overtime' });

      // 國定假日（9/28 教師節，星期一）：電腦開著也算加班。
      at('2026-09-28T02:00:00Z');
      expect(await heartbeat(5)).toMatchObject({ status: 'overtime' });

      // 假日的晚上也是加班。
      at('2026-09-28T12:00:00Z');
      expect(await heartbeat(5)).toMatchObject({ status: 'overtime' });

      // 收假後的星期二早上：自動回到在座。
      at('2026-09-29T01:00:00Z');
      expect(await heartbeat(5)).toMatchObject({ status: 'present' });

      // 手動指定只在同一個時段內有效。晚上手動點在座（規則說是加班）：當晚電腦開著都維持在座。
      at('2026-09-29T11:30:00Z');
      await heartbeat(5);
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Amber', patch: { status: 'present' } });
      at('2026-09-29T11:31:00Z');
      expect(await heartbeat(5)).toMatchObject({ status: 'present', changed: false });

      // 隔天白天時段換了：手動失效，交還給自動。
      at('2026-09-30T01:00:00Z');
      expect(await heartbeat(5)).toMatchObject({ status: 'present' });
      at('2026-09-30T01:01:00Z');
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Amber', patch: { status: 'overtime' } });
      at('2026-09-30T01:02:00Z');
      expect(await heartbeat(5)).toMatchObject({ status: 'overtime', changed: false });
      at('2026-09-30T11:30:00Z');
      for (const minute of ['26', '27', '28', '29']) { at(`2026-09-30T11:${minute}:00Z`); await heartbeat(5); }
      at('2026-09-30T11:31:00Z');
      expect(await heartbeat(5)).toMatchObject({ status: 'overtime' });

      // 會議：電腦看不出來有沒有在開會，所以手動點了就維持——離開座位滿五分鐘也不會被改成廁所。
      at('2026-09-30T02:00:00Z');
      await heartbeat(5);
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Amber', patch: { status: 'meeting' } });
      at('2026-09-30T02:01:00Z');
      expect(await heartbeat(30 * 60)).toMatchObject({ status: 'meeting', changed: false });
      // 帶著筆電去會議室（電腦關機）也不會被改成下班。
      at('2026-09-30T02:30:00Z');
      const inMeeting = (await pixelApi({ action: 'pixelOfficeState' })).people as Record<string, unknown>[];
      expect(inMeeting.find(person => person.name === 'Amber')?.status).toBe('meeting');
      // 回到座位開機：重新由電腦決定。
      expect(await heartbeat(5)).toMatchObject({ status: 'present', changed: true });

      // 出國／公出這類「不是靠電腦判斷」的手動狀態不受時段影響：電腦一直開著、跨過凌晨六點
      //（加班時段結束）也不會被交還給自動。
      at('2026-09-30T21:55:00Z');
      await heartbeat(5);
      await pixelApi({ action: 'pixelOfficeUpdate', name: 'Amber', patch: { status: 'abroad' } });
      at('2026-09-30T21:58:00Z');
      expect(await heartbeat(5)).toMatchObject({ status: 'abroad', changed: false });
      at('2026-09-30T22:01:00Z');
      expect(await heartbeat(5)).toMatchObject({ status: 'abroad', changed: false });
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('Pixel Office calendar: 公出', () => {
  const base = { eventType: 'default', start: { dateTime: '2026-10-29T09:00:00+08:00' }, end: { dateTime: '2026-10-29T18:00:00+08:00' } };
  it('marks the owner as 公出 for their own 公出／外出 events, even all-day length', () => {
    expect(pixelOfficeCalendarEventState({ ...base, summary: '公出', organizer: { email: 'noise@emctaipei.com' } }, 'noise@emctaipei.com', 'Noise')).toBe('out');
    expect(pixelOfficeCalendarEventState({ ...base, summary: 'Noise 外出拍攝', organizer: { email: 'boss@emctaipei.com' } }, 'noise@emctaipei.com', 'Noise')).toBe('out');
  });
  it('counts a 公出 event created by someone else (e.g. 專案 invites the designer), but not one the owner declined', () => {
    expect(pixelOfficeCalendarEventState({ ...base, summary: '(公出)Anker旗艦店_開幕拍攝', organizer: { email: 'pm@emctaipei.com' } }, 'noise@emctaipei.com', 'Noise')).toBe('out');
    expect(pixelOfficeCalendarEventState({ ...base, summary: '(公出)Anker旗艦店_開幕拍攝', attendees: [{ self: true, responseStatus: 'declined' }] }, 'noise@emctaipei.com', 'Noise')).toBe('');
  });
});

describe('Pixel Office calendar: tagged leave notices', () => {
  const base = { eventType: 'default', start: { dateTime: '2026-10-02T09:00:00+08:00' }, end: { dateTime: '2026-10-02T12:00:00+08:00' } };
  it('ignores a short leave notice created by someone else that does not name the owner', () => {
    expect(pixelOfficeCalendarEventState({ ...base, summary: '請假（半天）', organizer: { email: 'other@emctaipei.com' } }, 'anna@emctaipei.com', 'Anna')).toBe('');
  });
  it('still treats a leave notice created by the owner or naming the owner as leave, and a plain event as a meeting', () => {
    expect(pixelOfficeCalendarEventState({ ...base, summary: '請假', organizer: { email: 'anna@emctaipei.com' } }, 'anna@emctaipei.com', 'Anna')).toBe('leave');
    expect(pixelOfficeCalendarEventState({ ...base, summary: 'Anna 休假', organizer: { email: 'x@emctaipei.com' } }, 'anna@emctaipei.com', 'Anna')).toBe('leave');
    expect(pixelOfficeCalendarEventState({ ...base, summary: '專案週會', organizer: { email: 'x@emctaipei.com' } }, 'anna@emctaipei.com', 'Anna')).toBe('meeting');
  });
});

describe('database size: idempotency records', () => {
  it('keeps only the newest entries so the published JSON does not grow forever', () => {
    const idempotency: Record<string, Record<string, unknown>> = {};
    for (let i = 0; i < 250; i += 1) idempotency[`req-${i}`] = { ok: true, n: i };
    const database = { internal: { sessions: {}, idempotency } } as never;
    pruneIdempotency(database, 100);
    const keys = Object.keys(idempotency);
    expect(keys).toHaveLength(100);
    expect(keys[0]).toBe('req-150');
    expect(keys.at(-1)).toBe('req-249');
  });
});

describe('Pixel Office calendar: freeBusy fallback', () => {
  const now = Date.parse('2026-10-02T11:00:00Z');
  const span = (startH: number, endH: number) => ({ start: new Date(now + startH * 3_600_000).toISOString(), end: new Date(now + endH * 3_600_000).toISOString() });
  it('treats a short busy span that covers now as a meeting', () => {
    expect(pixelOfficeBusyMeetingNow([span(-0.5, 0.5)], now)).toBe(true);
  });
  it('ignores an all-day or long busy span (leave, travel)', () => {
    expect(pixelOfficeBusyMeetingNow([span(-9, 9)], now)).toBe(false);
    expect(pixelOfficeBusyMeetingNow([span(-3, 3)], now)).toBe(false);
  });
  it('ignores spans that do not cover now', () => {
    expect(pixelOfficeBusyMeetingNow([span(1, 2), span(-3, -2)], now)).toBe(false);
  });
});

describe('ownerConfirmCases（專案負責人確認過稿中案件已完成）', () => {
  const mockGitHubCommit = () => vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ content: { sha: 'owner-confirm-file-sha' }, commit: { sha: 'owner-confirm-commit-sha' } }));

  it('lets the case owner (no request.status) turn their own 過稿中 cases into 已完成 and records who/when', async () => {
    await seedCase('26090101', { '專案負責人': '王小明', '設計負責人': 'Anna', '狀態': '過稿中' });
    await seedCase('26090102', { '專案負責人': 'wang@emctaipei.com', '設計負責人': 'Anna', '狀態': '過稿中' });
    const nameToken = await seedSession('wang@emctaipei.com', '王小明');
    mockGitHubCommit();

    const result = await api({ action: 'ownerConfirmCases', caseIds: ['26090101', '26090102'] }, nameToken);
    expect(result).toMatchObject({ ok: true, count: 2, skipped: [] });
    const rows = result.rows as Record<string, unknown>[];
    expect(rows.map(row => row.status)).toEqual(['已完成', '已完成']);
    expect(rows[0].confirmedBy).toBe('王小明');
    expect(String(rows[0].confirmedAt)).toMatch(/^\d{4}[-/]\d{2}[-/]\d{2}/);
  });

  it('skips cases that belong to someone else or are not 過稿中, and does not write anything', async () => {
    await seedCase('26090103', { '專案負責人': '李小華', '設計負責人': 'Anna', '狀態': '過稿中' });
    await seedCase('26090104', { '專案負責人': '王小明', '設計負責人': 'Anna', '狀態': '修改中' });
    await seedCase('26090105', { '專案負責人': '王小明', '設計負責人': 'Anna', '狀態': '已完成' });
    const token = await seedSession('wang@emctaipei.com', '王小明');
    const fetchSpy = mockGitHubCommit();

    const result = await api({ action: 'ownerConfirmCases', caseIds: ['26090103', '26090104', '26090105', '99999999'] }, token);
    expect(result).toMatchObject({ ok: true, count: 0, unchanged: true });
    const skipped = result.skipped as { id: string; reason: string }[];
    expect(skipped.map(item => item.id)).toEqual(['26090103', '26090104', '26090105', '99999999']);
    expect(skipped[0].reason).toContain('專案負責人');
    expect(skipped[1].reason).toContain('不是過稿中');
    expect(skipped[2].reason).toContain('已經是已完成');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('requires login and a non-empty case list', async () => {
    const anonymous = await api({ action: 'ownerConfirmCases', caseIds: ['26090101'] });
    expect(anonymous.ok).toBe(false);
    const token = await seedSession('wang@emctaipei.com', '王小明');
    const empty = await api({ action: 'ownerConfirmCases', caseIds: [] }, token);
    expect(empty.ok).toBe(false);
  });
});

describe('平台幣', () => {
  async function seedDesigner(account: string, name: string): Promise<string> {
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      database.tables['設定'].rows.push({ '名字': name, '顯示名': name, '帳號': account });
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });
    return seedSession(account, name);
  }
  async function seedDoneCase(caseId: string, owner: string, end: string, weight: string, status = '已完成'): Promise<void> {
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      database.tables.database.rows.push({ '案件編號': caseId, '月份': '10月', '客戶別': '測試客戶', '專案名稱': `平台幣 ${caseId}`, '設計負責人': owner, '狀態': status, '加權': weight, '結束日期': end });
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });
  }
  const SERVICE = 'test-coin-service-key';
  const uuid = () => crypto.randomUUID();

  it('翻身記：不在固定名單的新同事，用設定表的名字也能存進度、上榜', async () => {
    const who = await seedDesigner('newbie@emctaipei.test', '小新');
    expect(await api({ action: 'officeMergeEnergy', op: 'status' }, who)).toMatchObject({ ok: true, name: '小新' });
    expect(await api({ action: 'officeMergeRank', op: 'save', name: '小新', done: 2, xp: 5, level: 1, progress: 2 }, who)).toMatchObject({ ok: true, ranks: { 小新: { done: 2 } } });
    expect(await api({ action: 'officeMergeRank', op: 'save', name: '路人乙', done: 2, xp: 5 }, who)).toMatchObject({ ok: false });
  });

  it('翻身記：剛進來、還沒完成訂單的新同事也列在排行，並且可以參觀', async () => {
    const fresh = await seedDesigner('fresh1@emctaipei.test', '新人甲'), saved = await seedDesigner('fresh2@emctaipei.test', '新人乙'), viewer = await seedDesigner('fresh3@emctaipei.test', 'Leona');
    // 甲：一進遊戲就送 0 張訂單的進度；乙：排行沒送成功，只有雲端存檔
    expect(await api({ action: 'officeMergeRank', op: 'save', name: '新人甲', done: 0, xp: 0, level: 1, progress: 0 }, fresh)).toMatchObject({ ok: true, ranks: { 新人甲: { done: 0, level: 1 } } });
    const state = { v: 1, cells: Array(63).fill(null), slots: [], orders: [], done: 3, xp: 9, chapter: 1, energy: 50, savedAt: 7 };
    expect(await api({ action: 'officeMergeSave', op: 'save', baseRev: 0, state }, saved)).toMatchObject({ ok: true });
    const list = await api({ action: 'officeMergeRank', op: 'list' }) as { ranks: Record<string, unknown> };
    expect(list.ranks).toMatchObject({ 新人甲: { done: 0, level: 1 }, 新人乙: { done: 3, xp: 9, level: 2 } });
    expect(list.ranks).not.toHaveProperty('Leona');
    for (const to of ['新人甲', '新人乙']) expect(await api({ action: 'officeMergeVisit', op: 'visit', to, viewer: 'Leona', gallery: 12 }, viewer)).toMatchObject({ ok: true, room: { owner: to } });
  });

  it('翻身記雲端存檔：要登入、版本對不上不覆蓋、擋掉壞資料', async () => {
    const who = await seedDesigner('mergesave@emctaipei.test', 'Noise');
    const other = await seedDesigner('mergesave2@emctaipei.test', 'Anna');
    const state = (done: number) => ({ v: 1, cells: Array(63).fill(null), slots: [null, null], orders: [], done, xp: 0, energy: 100, savedAt: done });
    const save = (token: string, baseRev: number, body: unknown) => api({ action: 'officeMergeSave', op: 'save', baseRev, state: body }, token);
    expect(await api({ action: 'officeMergeSave', op: 'load' })).toMatchObject({ ok: false });
    expect(await api({ action: 'officeMergeSave', op: 'load' }, who)).toMatchObject({ ok: true, name: 'Noise', rev: 0, state: null });
    expect(await save(who, 0, state(1))).toMatchObject({ ok: true, rev: 1 });
    expect(await save(who, 1, state(2))).toMatchObject({ rev: 2 });
    expect(await save(who, 1, state(9))).toMatchObject({ conflict: true, rev: 2, state: { done: 2 } });
    expect(await api({ action: 'officeMergeSave', op: 'load' }, who)).toMatchObject({ rev: 2, state: { done: 2 } });
    expect(await api({ action: 'officeMergeSave', op: 'load' }, other)).toMatchObject({ name: 'Anna', rev: 0, state: null });
    for (const bad of [null, { v: 1 }, { ...state(3), cells: [] }, { ...state(3), junk: 'x'.repeat(50_000) }]) expect(await save(who, 2, bad)).toMatchObject({ ok: false });
    expect(await save(who, 2, { ...state(4), ver: 2 })).toMatchObject({ ok: true, rev: 3 });
    expect(await save(who, 3, state(9))).toMatchObject({ ok: false });   // 舊版遊戲不能蓋掉新版存檔
    // 同一頁面（device）的較新進度，版本號落後也照收；別的裝置仍擋
    const by = (device: string, baseRev: number, done: number) => api({ action: 'officeMergeSave', op: 'save', baseRev, device, state: { ...state(done), ver: 2 } }, who);
    expect(await by('phone', 3, 5)).toMatchObject({ ok: true, rev: 4 });
    expect(await by('phone', 3, 6)).toMatchObject({ ok: true, rev: 5 });
    expect(await by('phone', 3, 2)).toMatchObject({ conflict: true, rev: 5, by: 'phone' });   // 較舊的晚到：不覆蓋
    expect(await by('pc', 3, 9)).toMatchObject({ conflict: true, rev: 5 });
    expect(await api({ action: 'officeMergeSave', op: 'load' }, who)).toMatchObject({ rev: 5, state: { ver: 2, done: 6 } });
  });

  it('翻身記參觀：僅展示收藏、限制每日獎勵和按讚、訪客只給本人', async () => {
    const viewer = await seedDesigner('visitl@emctaipei.test','Leona');
    const request = (op:string,to:string, token=viewer, who='Leona') => api({action:'officeMergeVisit',op,to,viewer:who},token);
    expect(await api({action:'officeMergeVisit',op:'status',viewer:'Leona'})).toMatchObject({ok:false});
    expect(await request('visit','Leona')).toMatchObject({ok:false});
    expect(await request('visit','Anna',viewer,'Anna')).toMatchObject({ok:false});
    for (const [i,name] of ['Anna','Amber','Noise','Machi','余采馨','鄭筱舢'].entries()) {
      const host = await seedDesigner('host'+i+'@emctaipei.test',name);
      expect(await api({action:'officeMergeRank',op:'save',name,done:2,xp:10,level:1,progress:2},host)).toMatchObject({ok:true});
      if (!i) {
        const state = {v:1,cells:Array(63).fill(null),slots:[],orders:[],done:2,xp:10,energy:50,savedAt:1,coins:123,desk:{theme:2,display:['t3','invalid'],show:'t3',layout:[[0,500,720,100,0],['t3',100,200,80,1],['s6',0,0,80,0],[999,1,2,3,4]],yearStep:156,title:57,seat:0,pad:3,desktop:[['x4',25,250,80,1],['f02',920,430,105,0],['invalid',100,200,80,0]]}};
        expect(await api({action:'officeMergeSave',op:'save',baseRev:0,state},host)).toMatchObject({ok:true});
        expect(await request('like',name)).toMatchObject({ok:false});
      }
      expect(await request('visit',name)).toMatchObject({ok:true,bonus:i<5?2:0});
      const again=await request('visit',name);
      expect(again).toMatchObject({bonus:0,visitors:[]});
      if (!i) {
        expect(again).toMatchObject({room:{theme:2,display:['t3'],show:'t3'}});
        expect(again).not.toHaveProperty('room.layout');
        const modern = await api({action:'officeMergeVisit',op:'visit',viewer:'Leona',to:name,gallery:11},viewer);
        expect(modern).toMatchObject({bonus:0,room:{title:57,layout:[[0,500,720,100,0],['t3',100,200,80,1]]}});
        expect(modern).not.toHaveProperty('room.desktop');
        const desk = await api({action:'officeMergeVisit',op:'visit',viewer:'Leona',to:name,gallery:12},viewer);
        expect(desk).toMatchObject({bonus:0,room:{seat:0,pad:3,desktop:[['x4',25,250,80,1],['f02',920,430,105,0]]}});
        expect(again).not.toHaveProperty('room.coins');
        expect(again).not.toHaveProperty('room.cells');
        for(let j=0;j<2;j++) expect(await request('like',name)).toMatchObject({board:[{who:name,count:1}]});
        expect(await request('status','',host,name)).toMatchObject({visitors:[{who:'Leona'}]});
      }
    }
    expect(await api({action:'officeMergeEnergy',op:'claim',claimId:uuid()},viewer)).toMatchObject({claimed:10});
  });

  it('翻身記冷卻券：每天對每位同事只能送 1 張、保存 7 天、用掉不重複扣', async () => {
    const giver = await seedDesigner('ticketg@emctaipei.test', 'Leona');
    const taker = await seedDesigner('tickett@emctaipei.test', '余采馨');
    const send = (to: string, token = giver) => api({ action: 'officeMergeTicket', op: 'send', to }, token);
    const use = (id: string) => api({ action: 'officeMergeTicket', op: 'use', useId: id }, taker);
    expect(await api({ action: 'officeMergeTicket', op: 'status' })).toMatchObject({ ok: false });
    expect(await send('Leona')).toMatchObject({ ok: false });   // 不能送自己
    expect(await send('不存在的人')).toMatchObject({ ok: false });
    expect(await send('余采馨')).toMatchObject({ ok: true, sentTo: ['余采馨'] });
    expect(await send('余采馨')).toMatchObject({ ok: false });   // 同一天同一位第二張
    expect(await send('Anna')).toMatchObject({ ok: true, sentTo: ['余采馨', 'Anna'] });   // 換一位可以
    expect(await api({ action: 'officeMergeTicket', op: 'status' }, giver)).toMatchObject({ sentTo: ['余采馨', 'Anna'], count: 0 });
    const status = await api({ action: 'officeMergeTicket', op: 'status' }, taker) as unknown as { count: number; next: number; minutes: number };
    expect(status).toMatchObject({ count: 1, minutes: 30 });
    expect(status.next).toBeGreaterThan(Date.now() + 6.9 * 86_400_000);
    // 隔天（把「最後送出日」改成昨天）可以再送，收到的券累積
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const sql = (fn: (sql: SqlStorage) => void) => runInDurableObject(stub, async (_instance, state) => { fn(state.storage.sql); });
    await sql(q => { q.exec("UPDATE pixel_office_settings SET value = ? WHERE key = 'merge-ticket-day:Leona'", JSON.stringify({ day: '2000-01-01', to: ['余采馨'] })); });
    expect(await send('余采馨')).toMatchObject({ ok: true });
    expect(await api({ action: 'officeMergeTicket', op: 'status' }, taker)).toMatchObject({ count: 2 });
    // 新券提醒：收到幾張新的（小幫手紅圈），標記看過後歸零，之後收到的才再算
    expect(await api({ action: 'officeMergeTicket', op: 'status' }, taker)).toMatchObject({ fresh: 2, freshFrom: ['Leona'] });
    expect(await api({ action: 'officeMergeTicket', op: 'seen' }, taker)).toMatchObject({ ok: true, fresh: 0, count: 2 });
    expect(await send('余采馨', await seedDesigner('ticketn@emctaipei.test', 'Amber'))).toMatchObject({ ok: true });
    expect(await api({ action: 'officeMergeTicket', op: 'status' }, taker)).toMatchObject({ fresh: 1, freshFrom: ['Amber'], count: 3 });
    expect(await api({ action: 'officeMergeTicket', op: 'seen' }, taker)).toMatchObject({ fresh: 0 });
    // 使用：同一個編號重送不會多扣；沒有券就不能用
    const id = uuid();
    expect(await use(id)).toMatchObject({ ok: true, used: true, count: 2 });
    expect(await use(id)).toMatchObject({ ok: true, used: true, count: 2 });
    expect(await use(uuid())).toMatchObject({ ok: true, count: 1 });
    expect(await use(uuid())).toMatchObject({ ok: true, count: 0 });
    expect(await use(uuid())).toMatchObject({ ok: false });
    expect(await use('bad')).toMatchObject({ ok: false });
    // 過期作廢：把收到的券的到期時間改成過去
    expect(await send('Anna', await seedDesigner('tickete@emctaipei.test', 'Noise'))).toMatchObject({ ok: true });   // 另一個送出者
    await sql(q => { q.exec("UPDATE pixel_office_settings SET value = ? WHERE key = 'merge-ticket:Anna'", JSON.stringify({ list: [{ id: 'x', from: 'Noise', exp: Date.now() - 1 }] })); });
    expect(await api({ action: 'officeMergeTicket', op: 'status' }, await seedDesigner('ticketa@emctaipei.test', 'Anna'))).toMatchObject({ count: 0 });
  });

  it('翻身記能量：撿地上道具 +1、領取不重複、平台幣 15 點換 100 能量', async () => {
    const who = await seedDesigner('mergee@emctaipei.test', 'Amber');
    const admin = await login();
    const spy = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    try {
      expect(await api({ action: 'pixelOfficeFun', id: 'd:5:901:0', v: 1, token: who })).toMatchObject({ won: true, energy: 1 });
      expect(await api({ action: 'pixelOfficeFun', id: 'd:5:901:0', v: 1, token: who })).toMatchObject({ won: false, energy: 0 });
      expect(await api({ action: 'pixelOfficeFun', id: 'n:901:0', v: 1, token: who })).toMatchObject({ won: true, energy: 0 });
      expect(await api({ action: 'pixelOfficeFun', id: 'd:5:901:1', v: 1 })).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });
      expect(await api({ action: 'pixelOfficeFun', id: 'p:901:0', v: 1, token: who })).toMatchObject({ won: true, energy: 2 });
      expect(await api({ action: 'pixelOfficeFun', id: 'p:901:0', v: 1, token: who })).toMatchObject({ won: false, energy: 0 });
    } finally { spy.mockRestore(); }
    const first = uuid();
    expect(await api({ action: 'officeMergeEnergy', op: 'claim', claimId: first }, who)).toMatchObject({ ok: true, name: 'Amber', claimed: 3, pending: 0 });
    expect(await api({ action: 'officeMergeEnergy', op: 'claim', claimId: first }, who)).toMatchObject({ claimed: 3 });
    expect(await api({ action: 'officeMergeEnergy', op: 'claim', claimId: uuid() }, who)).toMatchObject({ claimed: 0 });
    expect(await api({ action: 'officeMergeEnergy', op: 'status' })).toMatchObject({ ok: false });

    const request = uuid();
    expect(await api({ action: 'officeMergeEnergy', op: 'buy', requestId: request }, who)).toMatchObject({ ok: false });   // 沒有點數
    await api({ action: 'coinAdjust', holder: 'Amber', amount: 20, reason: '測試加點數' }, admin);
    expect(await api({ action: 'officeMergeEnergy', op: 'status' }, who)).toMatchObject({ balance: 20, price: 15, amount: 100 });
    expect(await api({ action: 'officeMergeEnergy', op: 'buy', requestId: request }, who)).toMatchObject({ ok: true, balance: 5, pending: 100 });
    expect(await api({ action: 'officeMergeEnergy', op: 'buy', requestId: request }, who)).toMatchObject({ ok: true, balance: 5, pending: 100 });   // 重送不重扣
    // 寵物打扮：餘額不夠買不了；補點後扣一次，重按不重扣
    const buy = (item: string) => api({ action: 'pixelOfficeCat', op: 'buy', name: 'Amber', pet: 'dog2', item }, who);
    expect(await buy('scarf')).toMatchObject({ ok: false });
    await api({ action: 'coinAdjust', holder: 'Amber', amount: 10, reason: '測試加點數' }, admin);
    expect(await buy('scarf')).toMatchObject({ ok: true, balance: 5, owned: ['scarf'], office: { wear: { neck: 'scarf', neckBy: 'Amber' } } });
    expect(await buy('scarf')).toMatchObject({ ok: true, balance: 5 });
    // 道具歸個人：別隻寵物也能戴、可換色
    expect(await api({ action: 'pixelOfficeCat', op: 'wear', name: 'Amber', pet: 'cat', item: 'scarf', color: 'blue' }, who)).toMatchObject({ ok: true, balance: 5, office: { wear: { neck: 'scarf', neckColor: 'blue' } } });
    expect(await api({ action: 'pixelOfficeCat', op: 'wardrobe', name: 'Amber' }, who)).toMatchObject({ ok: true, owned: ['scarf'] });
    expect(await api({ action: 'pixelOfficeCat', op: 'wear', name: 'Amber', pet: 'dog2', slot: 'neck', item: '' }, who)).toMatchObject({ ok: true, office: { wear: { neck: '' } } });
    expect(await api({ action: 'officeMergeEnergy', op: 'buy', requestId: uuid() }, who)).toMatchObject({ ok: false });
    expect(await api({ action: 'officeMergeEnergy', op: 'claim', claimId: uuid() }, who)).toMatchObject({ claimed: 100, pending: 0 });
    const cool = uuid();   // 解除冷卻：扣 5 點、不給能量、重送不重扣
    expect(await api({ action: 'officeMergeEnergy', op: 'buy', requestId: cool, item: 'cool' }, who)).toMatchObject({ ok: true, balance: 0, pending: 0, coolPrice: 5 });
    expect(await api({ action: 'officeMergeEnergy', op: 'buy', requestId: cool, item: 'cool' }, who)).toMatchObject({ ok: true, balance: 0, pending: 0 });
    expect(await api({ action: 'officeMergeEnergy', op: 'buy', requestId: uuid(), item: 'cool' }, who)).toMatchObject({ ok: false });
    expect(await api({ action: 'coinLedger' }, admin)).toMatchObject({ ok: true, chain: { ok: true } });
  });

  it('驚喜道具有 0.2%（1/500）機會回饋 1 點平台幣，同一個道具只會發一次', async () => {
    const who = await seedDesigner('funwin@emctaipei.test', 'Leona');
    const spy = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      const hit = await api({ action: 'pixelOfficeFun', id: 'd:5:900:0', v: 1, token: who });
      expect(hit).toMatchObject({ ok: true, won: true, reward: 1 });
      const again = await api({ action: 'pixelOfficeFun', id: 'd:5:900:0', v: 1, token: who });
      expect(again).toMatchObject({ won: false, reward: 0 });
      expect(await api({ action: 'coinMe' }, who)).toMatchObject({ ok: true, balance: 1 });
      spy.mockReturnValue(0.5);
      expect(await api({ action: 'pixelOfficeFun', id: 'd:5:900:1', v: 1, token: who })).toMatchObject({ won: true, reward: 0 });
      spy.mockReturnValue(0.003);   // 舊的 1/100 會中，1/500 不會中
      expect(await api({ action: 'pixelOfficeFun', id: 'd:5:900:2', v: 1, token: who })).toMatchObject({ won: true, reward: 0 });
    } finally { spy.mockRestore(); }
  });

  it('earns 1 coin per completed point from 2026/10/01 and never twice for the same case', async () => {
    const admin = await login();
    const leona = await seedDesigner('leona@emctaipei.test', 'Leona');
    await seedDoneCase('26100501', 'Leona', '2026/10/06', '4');
    await seedDoneCase('26100502', 'Leona', '2026/10/02', '1.5');
    await seedDoneCase('26090501', 'Leona', '2026/09/30', '9');      // 起算日之前
    await seedDoneCase('26100503', 'Leona', '2026/10/07', '3', '執行中'); // 還沒完成
    await seedDoneCase('26100504', 'Karl', '2026/10/07', '5');          // 不是設計師
    expect(await api({ action: 'coinEarnSyncNow' }, admin)).toMatchObject({ ok: true, added: 2 });
    expect(await api({ action: 'coinEarnSyncNow' }, admin)).toMatchObject({ ok: true, added: 0 });
    expect(await api({ action: 'coinMe' }, leona)).toMatchObject({ ok: true, name: 'Leona', designer: true, balance: 5.5, spendPerGeneration: 100, spendPerRegeneration: 50 });
  });

  it('also earns coins for planning/project staff (案件的專案負責人) with the same points, once per case, and lets them transfer', async () => {
    const admin = await login();
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      database.tables['設定'].rows.push({ '名字': '吳企劃', '顯示名': 'Planner Wu', '帳號': 'planner.wu@emctaipei.test', '部門': '企劃部' });
      database.tables['設定'].rows.push({ '名字': '李專案', '顯示名': '李專案', '帳號': 'pm.li@emctaipei.test', '部門': '凱曜專案部' });
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
      const add = (id: string, owner: string, end: string, weight: string) => database.tables.database.rows.push({ '案件編號': id, '月份': '10月', '客戶別': '測試客戶', '專案名稱': `staff ${id}`, '專案負責人': owner, '設計負責人': 'Leona', '狀態': '已完成', '加權': weight, '結束日期': end } as never);
      add('26100601', 'Planner Wu', '2026/10/05', '2');     // 用顯示名寫
      add('26100602', '吳企劃', '2026/10/06', '1.5');        // 用名字寫
      add('26100603', '李專案', '2026/10/07', '3');
      add('26090601', '吳企劃', '2026/09/29', '9');          // 起算日之前
      add('26100604', '路人', '2026/10/07', '4');            // 不是企劃／專案同仁
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });
    expect(await api({ action: 'coinEarnSyncNow' }, admin)).toMatchObject({ ok: true });
    expect(await api({ action: 'coinEarnSyncNow' }, admin)).toMatchObject({ ok: true, added: 0 });
    const planner = await seedSession('planner.wu@emctaipei.test', '吳企劃');
    expect(await api({ action: 'coinMe' }, planner)).toMatchObject({ ok: true, name: '吳企劃', designer: true, pixelDesigner: false, department: '企劃部', balance: 3.5 });
    const pm = await seedSession('pm.li@emctaipei.test', '李專案');
    expect(await api({ action: 'coinMe' }, pm)).toMatchObject({ ok: true, name: '李專案', balance: 3 });
    expect(await api({ action: 'coinTransfer', to: '李專案', amount: 1, memo: '謝謝' }, planner)).toMatchObject({ ok: true, balance: 2.5 });
    const ledger = await api({ action: 'coinLedger' }, admin) as { balances: Record<string, number>; chain: { ok: boolean } };
    expect(ledger.balances).toMatchObject({ 吳企劃: 2.5, 李專案: 4 });
    expect(ledger.chain.ok).toBe(true);
  });

  it('seats planning/project staff in the universe in the order they finish their character (6 seats, one each)', async () => {
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const accounts = Array.from({ length: 19 }, (_, index) => ({ account: `seat${index}@emctaipei.test`, name: `座位${index}` }));
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      for (const item of accounts) database.tables['設定'].rows.push({ '名字': item.name, '顯示名': item.name, '帳號': item.account, '部門': '專案部' });
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });
    const png = 'data:image/png;base64,iVBORw0KGgo=';
    const head = '11111111-1111-1111-1111-111111111111', outfit = '22222222-2222-2222-2222-222222222222';
    const seats: number[] = [];
    for (const item of accounts) {
      const session = await seedSession(item.account, item.name);
      const result = await api({ action: 'personaAvatarSnapshot', png, lookKey: 'persona-1', headId: head, outfitId: outfit }, session) as { seat: number };
      seats.push(result.seat);
      if (item.name === '座位0') expect(await api({ action: 'personaAvatarSnapshot', png, lookKey: 'persona-2', headId: head, outfitId: outfit }, session)).toMatchObject({ ok: true, seat: 0 });   // 已入座的人不會換座位
    }
    expect(seats).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 16, 17, -1, -1, -1]);   // 18 個座位扣掉 12、15（最上排第一行撤掉換成紅箱與書櫃）＝16 個，滿了回 -1
    const avatar = await SELF.fetch(`https://worker.test/avatar/${encodeURIComponent('座位1')}`);   // 中文名字的頭像快照也要拿得到（首頁、側邊欄的頭像框）
    expect(avatar.status).toBe(200);
    expect(avatar.headers.get('Content-Type')).toBe('image/png');
    const state = await api({ action: 'pixelOfficeState' }) as { staff: Array<{ seat: number; name: string }>; people: Array<{ name: string; look?: { outfit: string; head: string } }> };
    expect(state.staff.map(item => item.name)).toEqual(Array.from({ length: 16 }, (_, index) => `座位${index}`));
    expect(state.people.find(item => item.name === '座位2')?.look).toMatchObject({ outfit: `c:${outfit}`, head: `h:${head}` });
    expect(await api({ action: 'pixelOfficeUpdate', name: '座位1', patch: { message: '哈囉', x: 2000, y: 700 } }, await seedSession('seat1@emctaipei.test', '座位1'))).toMatchObject({ ok: true });
    expect(await api({ action: 'pixelOfficeUpdate', name: '座位18', patch: { message: '沒座位' } }, await seedSession('seat18@emctaipei.test', '座位18'))).toMatchObject({ ok: false });
  });

  it('lets the monitor refresh someone else\'s avatar snapshot (target), but nobody else', async () => {
    const admin = await login();
    const leona = await seedDesigner('leona@emctaipei.test', 'Leona');
    const png = 'data:image/png;base64,' + 'iVBORw0KGgo='.repeat(200);   // 空白圖太短會被拒絕，這裡用夠長的假資料
    expect(await api({ action: 'pixelOfficeAvatarSnapshot', target: 'Anna', lookKey: 'k-blank', png: 'data:image/png;base64,iVBORw0KGgo=' }, admin)).toMatchObject({ ok: false });   // 空白圖不收
    expect(await api({ action: 'pixelOfficeAvatarSnapshot', target: 'Anna', lookKey: 'k-anna-1', png }, admin)).toMatchObject({ ok: true, saved: true });
    expect(await api({ action: 'pixelOfficeAvatarSnapshot', target: 'Anna', lookKey: 'k-anna-1' }, admin)).toMatchObject({ ok: true, unchanged: true });   // 已經是這個造型：什麼都不做
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('iVBORw0KGgo='.repeat(200)));
    const hash = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
    expect(await api({ action: 'pixelOfficeAvatarSnapshot', target: 'Anna', lookKey: 'k-anna-1', hash }, admin)).toMatchObject({ ok: true, unchanged: true });   // 圖一樣
    expect(await api({ action: 'pixelOfficeAvatarSnapshot', target: 'Anna', lookKey: 'k-anna-1', hash: 'a'.repeat(64) }, admin)).toMatchObject({ ok: true, need: true });   // 同一個造型代碼、圖不一樣 → 要求補傳
    expect(await api({ action: 'pixelOfficeAvatarSnapshot', target: 'Anna', lookKey: 'c:84d5152c-abc3-4bee-808e-dadd48519311||h:95bbe5f3-ffc5-4f9d-864d-a327e38028ba@20261015092029|c4', png }, admin)).toMatchObject({ ok: true, saved: true });   // 自訂頭像的造型代碼含 @
    expect(await api({ action: 'pixelOfficeAvatarSnapshot', target: 'Anna', lookKey: 'k-anna-2', png }, leona)).toMatchObject({ ok: false });   // 一般人不能代別人更新
    expect(await api({ action: 'pixelOfficeAvatarSnapshot', target: '路人甲', lookKey: 'k-x', png }, admin)).toMatchObject({ ok: false });   // 不認識的名字
    {   // 設定表有、但還沒排進元宇宙座位清單的企劃同仁：管理者也能更新她的頭像快照
      const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
      await runInDurableObject(stub, async (_instance, state) => {
        const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
        const database = JSON.parse(stored.json) as DatabaseSnapshot;
        database.tables['設定'].rows.push({ '部門': '企劃部', '組別': '', '名字': '朱祖翎', '顯示名': '朱祖翎', '帳號': 'livia.chu@emctaipei.com' });
        state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
      });
    }
    expect(await api({ action: 'pixelOfficeAvatarSnapshot', target: '朱祖翎', lookKey: 'k-livia-1', png }, admin)).toMatchObject({ ok: true, saved: true });
  });

  it('lets the monitor (admin or Machi) punish someone: stuck at the seat, no moving or changing clothes, with a reason and a day count', async () => {
    const admin = await login();
    const leona = await seedDesigner('leona@emctaipei.test', 'Leona');
    expect(await api({ action: 'pixelOfficeUpdate', name: 'Leona', patch: { x: 700, y: 500 } }, leona)).toMatchObject({ ok: true });
    expect(await api({ action: 'pixelOfficePunish', name: 'Leona', reason: '遲到', days: 2 }, leona)).toMatchObject({ ok: false });   // 一般人不能處罰
    const punished = await api({ action: 'pixelOfficePunish', name: 'Leona', reason: '遲到', days: 2 }, admin) as { ok: boolean; punish: { reason: string; days: number; until: number } };
    expect(punished).toMatchObject({ ok: true, punish: { reason: '遲到', days: 2 } });
    expect(punished.punish.until).toBeGreaterThan(Date.now() + 86_400_000);
    const state = await api({ action: 'pixelOfficeState' }) as { people: Array<{ name: string; x?: number; y?: number; punish?: { reason: string } }> };
    expect(state.people.find(item => item.name === 'Leona')).toMatchObject({ x: 548, y: 355, punish: { reason: '遲到' } });   // 被放回自己的座位
    expect(await api({ action: 'pixelOfficeUpdate', name: 'Leona', patch: { x: 700, y: 500 } }, leona)).toMatchObject({ ok: false });
    expect(await api({ action: 'pixelOfficeUpdate', name: 'Leona', patch: { look: { outfit: -1, cap: 'black', glasses: '' } } }, leona)).toMatchObject({ ok: false });
    expect(await api({ action: 'pixelOfficeUpdate', name: 'Leona', patch: { message: '我知道錯了' } }, leona)).toMatchObject({ ok: true });   // 對話、心情仍可以
    expect(await api({ action: 'pixelOfficePunish', name: 'Leona', days: 0 }, admin)).toMatchObject({ ok: true, punish: null });
    expect(await api({ action: 'pixelOfficeUpdate', name: 'Leona', patch: { x: 700, y: 500 } }, leona)).toMatchObject({ ok: true });
  });

  it('transfers instantly between designers, refuses overdrafts and self-transfers, and records both sides', async () => {
    const admin = await login();
    const leona = await seedDesigner('leona@emctaipei.test', 'Leona');
    await seedDesigner('amber@emctaipei.test', 'Amber');
    expect(await api({ action: 'coinAdjust', holder: 'Leona', amount: 10, reason: '測試補發' }, admin)).toMatchObject({ ok: true, balance: 10 });
    expect(await api({ action: 'coinTransfer', to: 'Amber', amount: 3.5, memo: '請喝飲料' }, leona)).toMatchObject({ ok: true, balance: 6.5 });
    expect(await api({ action: 'coinTransfer', to: 'Amber', amount: 100 }, leona)).toMatchObject({ ok: false });
    expect(await api({ action: 'coinTransfer', to: 'Leona', amount: 1 }, leona)).toMatchObject({ ok: false });
    expect(await api({ action: 'coinTransfer', to: 'Karl', amount: 1 }, leona)).toMatchObject({ ok: false });
    expect(await api({ action: 'coinTransfer', to: 'Amber', amount: 0.25 }, leona)).toMatchObject({ ok: false });
    const ledger = await api({ action: 'coinLedger' }, admin) as { balances: Record<string, number>; entries: Array<{ kind: string; holder: string; amount: number; memo: string }>; chain: { ok: boolean } };
    expect(ledger.balances).toMatchObject({ Leona: 6.5, Amber: 3.5 });
    expect(ledger.chain.ok).toBe(true);
    expect(ledger.entries.filter(entry => entry.kind.startsWith('transfer'))).toHaveLength(2);
    expect(ledger.entries.find(entry => entry.kind === 'transfer_in')).toMatchObject({ holder: 'Amber', amount: 3.5, memo: '請喝飲料' });
  });

  it('charges 100 per generation (50 per regeneration) only for the generator service, once per generation, and refunds once', async () => {
    const admin = await login();
    const leona = await seedDesigner('leona@emctaipei.test', 'Leona');
    const generation = uuid();
    // 沒有服務金鑰：任何人自己呼叫都不行
    expect(await api({ action: 'coinReserve', ref: generation }, leona)).toMatchObject({ ok: false });
    expect(await api({ action: 'coinReserve', ref: generation, serviceKey: 'wrong' }, leona)).toMatchObject({ ok: false });
    // 點數不足
    expect(await api({ action: 'coinReserve', ref: generation, serviceKey: SERVICE }, leona)).toMatchObject({ ok: false });
    await api({ action: 'coinAdjust', holder: 'Leona', amount: 250, reason: '測試補發' }, admin);
    expect(await api({ action: 'coinReserve', ref: generation, serviceKey: SERVICE }, leona)).toMatchObject({ ok: true, charged: 100, balance: 150 });
    // 同一個生成編號重送不會再扣
    expect(await api({ action: 'coinReserve', ref: generation, serviceKey: SERVICE }, leona)).toMatchObject({ ok: true, balance: 150 });
    // 同一件服裝這一輪不滿意重新生成：只扣 50 點
    const again = uuid();
    expect(await api({ action: 'coinReserve', ref: again, serviceKey: SERVICE, regenerate: true }, leona)).toMatchObject({ ok: true, charged: 50, balance: 100 });
    expect(await api({ action: 'coinRefund', ref: again, serviceKey: SERVICE })).toMatchObject({ ok: true, refunded: true, balance: 150 });
    // 退回只有服務能做、而且只退一次
    expect(await api({ action: 'coinRefund', ref: generation }, leona)).toMatchObject({ ok: false });
    expect(await api({ action: 'coinRefund', ref: generation, serviceKey: SERVICE, reason: '被內容檢查擋下' })).toMatchObject({ ok: true, refunded: true, balance: 250 });
    expect(await api({ action: 'coinRefund', ref: generation, serviceKey: SERVICE })).toMatchObject({ ok: true, refunded: false });
  });

  it('rewards lunch-map activity: rating +2, comment +2, photo +4 (max 3 per visit), report +2, 2-hour once per person, no double pay, service key only', async () => {
    await login();
    await seedDesigner('leona@emctaipei.test', 'Leona');
    const visit = uuid(), p1 = uuid(), p2 = uuid();
    const call = (extra: Record<string, unknown>) => api({ action: 'lunchReward', serviceKey: SERVICE, account: 'leona@emctaipei.test', visitId: visit, ...extra });
    expect(await api({ action: 'lunchReward', account: 'leona@emctaipei.test', visitId: visit, rating: true })).toMatchObject({ ok: false });
    expect(await api({ action: 'lunchReward', serviceKey: 'wrong', account: 'leona@emctaipei.test', visitId: visit, rating: true })).toMatchObject({ ok: false });
    expect(await call({ rating: true, comment: true, photoIds: [p1, p2] })).toMatchObject({ ok: true, awarded: 12, balance: 12 });
    // 重送同一則不會再給；後來補照片只給新的
    expect(await call({ rating: true, comment: true, photoIds: [p1, p2] })).toMatchObject({ ok: true, awarded: 0, balance: 12 });
    expect(await call({ photoIds: [uuid(), uuid(), uuid()] })).toMatchObject({ ok: true, awarded: 4, balance: 16 });
    // 防刷：同一人 2 小時內只算一次（另一則留言不給）
    const visit2 = uuid();
    expect(await api({ action: 'lunchReward', serviceKey: SERVICE, account: 'leona@emctaipei.test', visitId: visit2, rating: true, comment: true, photoIds: [uuid()] })).toMatchObject({ ok: true, awarded: 0, reason: 'cooldown', balance: 16 });
    // 回報問題 +2：同一人對同一家店同一類型只領一次（今天已達上限所以明天才有；這裡用另一位同仁驗證）
    await seedDesigner('amber@emctaipei.test', 'Amber');
    const rep = { action: 'lunchReward', serviceKey: SERVICE, account: 'amber@emctaipei.test', report: true, reportKey: 'place1:closed', storeKey: 'place1' };
    // 同一家店不重複回饋（即使過了冷卻，這裡用不同 reportKey 驗證 storeKey 規則）
    expect(await api(rep)).toMatchObject({ ok: true, awarded: 2, balance: 2 });
    expect(await api(rep)).toMatchObject({ ok: true, awarded: 0, balance: 2 });
    expect(await api({ ...rep, reportKey: 'place1:info' })).toMatchObject({ ok: true, awarded: 0, balance: 2 });
    await seedDesigner('noise@emctaipei.test', 'Noise');
    const v1 = uuid(), v2 = uuid(), store = { account: 'noise@emctaipei.test', serviceKey: SERVICE, action: 'lunchReward', storeKey: 'shopA' };
    expect(await api({ ...store, visitId: v1, rating: true })).toMatchObject({ ok: true, awarded: 2 });
    expect(await api({ ...store, visitId: v1, comment: true })).toMatchObject({ ok: true, awarded: 2, balance: 4 });
    expect(await api({ ...store, visitId: v2, rating: true })).toMatchObject({ ok: true, awarded: 0, balance: 4 });
    // 沒有錢包的帳號略過
    expect(await api({ action: 'lunchReward', serviceKey: SERVICE, account: 'nobody@example.com', visitId: uuid(), rating: true })).toMatchObject({ ok: true, awarded: 0 });
  });

  it('exempts 測試員 department accounts (no coin account) from the character-generation charge', async () => {
    const tester = await seedSession('tester@emctaipei.test', '設計測試組');
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => {
      const stored = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state WHERE id = ?', 'primary').one();
      const database = JSON.parse(stored.json) as DatabaseSnapshot;
      database.tables['設定'].rows.push({ '部門': '測試員', '組別': '影音', '名字': '設計測試組', '顯示名': '設計測試組', '帳號': 'tester@emctaipei.test' });
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(database), 'primary');
    });
    expect(await api({ action: 'coinReserve', ref: uuid(), serviceKey: SERVICE }, tester)).toMatchObject({ ok: true, exempt: true });
  });

  it('exempts admins without a designer identity and blocks other non-designers', async () => {
    const boss = await seedSession('boss@emctaipei.test', 'Boss');
    await seedAccountPermission('boss@emctaipei.test', '管理者', ['database.manage']);
    const stranger = await seedSession('stranger@emctaipei.test', 'Stranger');
    // 管理員但沒有設計師身分：不扣點；管理員本人如果也是設計師（例如 Machi），就照設計師算
    expect(await api({ action: 'coinReserve', ref: uuid(), serviceKey: SERVICE }, boss)).toMatchObject({ ok: true, exempt: true });
    expect(await api({ action: 'coinReserve', ref: uuid(), serviceKey: SERVICE }, stranger)).toMatchObject({ ok: false });
    expect(await api({ action: 'coinLedger' }, stranger)).toMatchObject({ ok: false });
    expect(await api({ action: 'gamePlayStats', days: 7 }, stranger)).toMatchObject({ ok: false });
    expect(await api({ action: 'coinAdjust', holder: 'Leona', amount: 5, reason: '測試補發' }, stranger)).toMatchObject({ ok: false });
  });

  it('detects tampering with the ledger and requires a reason for adjustments', async () => {
    const admin = await login();
    expect(await api({ action: 'coinAdjust', holder: 'Leona', amount: 5, reason: '' }, admin)).toMatchObject({ ok: false });
    expect(await api({ action: 'coinAdjust', holder: 'Leona', amount: 5, reason: '補發 10 月獎勵' }, admin)).toMatchObject({ ok: true });
    expect(await api({ action: 'coinAdjust', holder: 'Leona', amount: -50, reason: '扣回測試' }, admin)).toMatchObject({ ok: false });
    expect(await api({ action: 'coinLedger' }, admin)).toMatchObject({ chain: { ok: true } });
    expect(await api({ action: 'gamePlayStats', days: 7 }, admin)).toMatchObject({ ok: true, action: 'gamePlayStats', days: 7 });
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_instance, state) => { state.storage.sql.exec('UPDATE coin_ledger SET amount = 9999 WHERE seq = 1'); });
    expect(await api({ action: 'coinLedger' }, admin)).toMatchObject({ chain: { ok: false, brokenAtSeq: 1 } });
  });
});

describe('Pixel Office look: custom outfits', () => {
  it('accepts a published custom outfit id and rejects malformed ones', async () => {
    const id = `c:${crypto.randomUUID()}`;
    const admin = await login();
    const ok = await api({ action: 'pixelOfficeUpdate', name: 'Leona', patch: { look: { outfit: id, cap: '', glasses: '' } } }, admin) as { ok: boolean; person?: { look?: { outfit?: string } } };
    expect(ok.ok).toBe(true);
    expect(ok.person?.look?.outfit).toBe(id);
    // 格式不對的字串一律當成「原本造型」，不會被存進去
    const bad = await api({ action: 'pixelOfficeUpdate', name: 'Leona', patch: { look: { outfit: 'c:not-a-uuid' } } }, admin) as { ok: boolean; person?: { look?: unknown } };
    expect(bad.ok).toBe(true);
    expect(bad.person?.look).toBeUndefined();
  });
});

describe('pixel office offline status', () => {
  const at = (iso: string) => Date.parse(`${iso}+08:00`);
  it('planning/project staff follow the time rule: lunch at noon, present in the day, off work otherwise', () => {
    expect(pixelOfficeStaffStatus(at('2026-10-06T12:30:00'))).toBe('lunch');
    expect(pixelOfficeStaffStatus(at('2026-10-06T10:00:00'))).toBe('present');
    expect(pixelOfficeStaffStatus(at('2026-10-06T21:00:00'))).toBe('offwork');
    expect(pixelOfficeStaffStatus(at('2026-10-10T10:00:00'))).toBe('offwork');
  });
  it('a computer that just went to sleep on a weekday daytime counts as a short break, not off work', () => {
    expect(pixelOfficeOfflineStatus(at('2026-10-06T10:12:00'), at('2026-10-06T10:06:00'))).toBe('toilet');
    expect(pixelOfficeOfflineStatus(at('2026-10-06T15:30:00'), at('2026-10-06T15:00:00'))).toBe('toilet');
  });
  it('is off work after a long silence, in the evening, on weekends, or when the computer was never on today', () => {
    expect(pixelOfficeOfflineStatus(at('2026-10-06T11:30:00'), at('2026-10-06T10:06:00'))).toBe('offwork');
    expect(pixelOfficeOfflineStatus(at('2026-10-06T19:10:00'), at('2026-10-06T19:00:00'))).toBe('offwork');
    expect(pixelOfficeOfflineStatus(at('2026-10-06T18:20:00'), at('2026-10-06T18:10:00'))).toBe('toilet');
    expect(pixelOfficeOfflineStatus(at('2026-10-10T10:12:00'), at('2026-10-10T10:06:00'))).toBe('offwork');
    expect(pixelOfficeOfflineStatus(at('2026-10-06T10:12:00'), at('2026-10-05T18:00:00'))).toBe('offwork');
  });
  it('keeps lunch at noon for people who were on today', () => {
    expect(pixelOfficeOfflineStatus(at('2026-10-06T12:20:00'), at('2026-10-06T12:00:00'))).toBe('lunch');
    expect(pixelOfficeOfflineStatus(at('2026-10-06T12:20:00'), 0)).toBe('offwork');
  });
});

describe('記事本（notebook）', () => {
  const SHEET_A = '"AI 工具","",""\n"","Tool A","Tool B"\n"網址","https://a.example",""\n"帳號","user@a","user@b"\n"密碼","pw-a-secret","pw-b-secret"\n';
  const SHEET_B = '"印刷資訊 廠商甲 網址 所屬公司 帳號","https://v.example 公司甲 A1","",""\n"密碼","vp","",""\n';

  function mockSheets() {
    return vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
      const url = String(input instanceof Request ? input.url : input);
      if (url.includes('/gviz/tq')) return new Response(url.includes('gid=1529630212') ? SHEET_B : SHEET_A, { headers: { 'Content-Type': 'text/csv' } });
      throw new Error(`unexpected fetch ${url}`);
    });
  }

  it('refuses anonymous access and accounts without design/admin rights', async () => {
    expect(await api({ action: 'getNotebook' })).toMatchObject({ ok: false });
    const outsider = await seedSession('someone@example.com', 'someone');
    expect(await api({ action: 'getNotebook' }, outsider)).toMatchObject({ ok: false });
  });

  it('imports the old sheet once, then lets designers add, edit, move and delete cards without logging values', async () => {
    const token = await login();
    const fetchSpy = mockSheets();
    const first = await api({ action: 'getNotebook' }, token) as { ok: boolean; items: Array<{ id: string; title: string; category: string; fields: Array<{ label: string; secret: boolean }> }> };
    expect(first.ok).toBe(true);
    expect(first.items.map(i => i.title)).toEqual(['凱曜網路股份有限公司', '承揚股份有限公司', 'Tool A', 'Tool B', '廠商甲']);
    expect(first.items[2].fields.find(f => f.label === '密碼')?.secret).toBe(true);
    const calls = fetchSpy.mock.calls.length;
    await api({ action: 'getNotebook' }, token);
    expect(fetchSpy.mock.calls.length).toBe(calls);

    const created = await api({ action: 'saveNotebookItem', item: { category: 'AI 工具與素材', section: '新區', title: '  新工具 ', fields: [{ label: '帳號', value: 'me@x', secret: false }, { label: '密碼', value: 'brand-new-secret', secret: true }, { label: '', value: 'dropped', secret: false }] } }, token) as { ok: boolean; items: Array<{ id: string; title: string; fields: unknown[] }> };
    expect(created.ok).toBe(true);
    const mine = created.items.find(i => i.title === '新工具')!;
    expect(mine.fields).toHaveLength(2);

    const edited = await api({ action: 'saveNotebookItem', item: { id: mine.id, category: 'AI 工具與素材', section: '新區', title: '新工具 2', fields: [{ label: '帳號', value: 'me2@x', secret: false }] } }, token) as { items: Array<{ id: string; title: string }> };
    expect(edited.items.find(i => i.id === mine.id)?.title).toBe('新工具 2');

    const moved = await api({ action: 'moveNotebookItem', id: edited.items[0].id, dir: 1 }, token) as { items: Array<{ id: string }> };
    expect(moved.items).toHaveLength(6);

    const removed = await api({ action: 'deleteNotebookItem', id: mine.id }, token) as { items: Array<{ id: string }> };
    expect(removed.items.find(i => i.id === mine.id)).toBeUndefined();
    expect(await api({ action: 'deleteNotebookItem', id: mine.id }, token)).toMatchObject({ ok: false });

    // 稽核佇列只記卡片名稱與動作，不含欄位內容（含密碼）
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    const queue = await runInDurableObject(stub, async (_instance, state) => JSON.stringify((await state.storage.get('auditQueue')) || []));
    expect(queue).toContain('記事本：新工具');
    expect(queue).not.toContain('brand-new-secret');
    expect(queue).not.toContain('pw-a-secret');
  });

  it('does not re-import after every card was deleted', async () => {
    const token = await login();
    const fetchSpy = mockSheets();
    const first = await api({ action: 'getNotebook' }, token) as { items: Array<{ id: string }> };
    for (const item of first.items) await api({ action: 'deleteNotebookItem', id: item.id }, token);
    const calls = fetchSpy.mock.calls.length;
    const again = await api({ action: 'getNotebook' }, token) as { items: unknown[] };
    expect(again.items).toEqual([]);
    expect(fetchSpy.mock.calls.length).toBe(calls);
  });
});

describe('記事本：分類順序', () => {
  it('saves a shared category order, ignoring unknown names and duplicates', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
      const url = String(input instanceof Request ? input.url : input);
      if (url.includes('/gviz/tq')) return new Response(url.includes('gid=1529630212') ? '"印刷資訊 廠商甲 網址 所屬公司 帳號","https://v.example 公司甲 A1"\n' : '"AI 工具","",""\n"","Tool A",""\n"帳號","user@a",""\n', { headers: { 'Content-Type': 'text/csv' } });
      throw new Error(`unexpected fetch ${url}`);
    });
    const first = await api({ action: 'getNotebook' }, token) as { categoryOrder: string[]; items: Array<{ category: string }> };
    expect(first.categoryOrder).toEqual([]);
    const saved = await api({ action: 'saveNotebookCategoryOrder', order: ['廠商資訊', '不存在', '廠商資訊', 'AI 工具與素材'] }, token);
    expect(saved).toMatchObject({ ok: true, categoryOrder: ['廠商資訊', 'AI 工具與素材'] });
    const again = await api({ action: 'getNotebook' }, token) as { categoryOrder: string[] };
    expect(again.categoryOrder).toEqual(['廠商資訊', 'AI 工具與素材']);
    expect(await api({ action: 'saveNotebookCategoryOrder', order: [] })).toMatchObject({ ok: false });
  });
});

describe('值日生：自動預約會議室 H 與雙週會', () => {
  const WRITE = 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/gmail.send';
  const READ_ONLY = 'https://www.googleapis.com/auth/calendar.events.readonly https://www.googleapis.com/auth/calendar.freebusy';

  async function seedStaff(): Promise<void> {
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (instance, state) => {
      (instance as unknown as { dutyReplyWaitMs: number }).dutyReplyWaitMs = 0;
      const row = state.storage.sql.exec<{ json: string }>("SELECT json FROM database_state WHERE id = 'primary'").toArray()[0];
      const database = JSON.parse(row.json) as DatabaseSnapshot;
      for (const [name, account] of [['Anna', 'anna.hsu'], ['Noise', 'noise.zhong'], ['Amber', 'amber.tian'], ['Leona', 'leona.chen']]) {
        database.tables['設定'].rows.push({ '部門': '設計部', '組別': '平面', '名字': name, '顯示名': name, '帳號': `${account}@emctaipei.com` });
      }
      state.storage.sql.exec("UPDATE database_state SET json = ? WHERE id = 'primary'", JSON.stringify(database));
    });
  }

  function mockGoogle(existing: Array<{ summary: string }> = [], roomStatus = 'accepted') {
    const posts: Array<Record<string, unknown>> = [];
    const spy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input instanceof Request ? input.url : input);
      if (url.includes('/calendars/primary/events?') && (!init || !init.method || init.method === 'GET')) return Response.json({ items: existing.map(e => ({ ...e, status: 'confirmed', htmlLink: 'https://cal.example/old' })) });
      if (url.includes('/calendars/primary/events?') && init?.method === 'POST') { posts.push(JSON.parse(String(init.body))); return Response.json({ id: `evt-${posts.length}`, htmlLink: `https://cal.example/evt-${posts.length}` }); }
      if (url.includes('/calendars/primary/events/evt-')) return Response.json({ attendees: [{ email: 'meetingroomh.emc@gmail.com', responseStatus: roomStatus }] });
      throw new Error(`unexpected fetch ${url}`);
    });
    return { posts, spy };
  }

  it('needs authorization when the duty person has not connected Google, or only granted read access', async () => {
    await seedStaff();
    const token = await login();
    const none = await api({ action: 'bookDutyMeetings', month: '2026-12' }, token) as { state: { status: string; who: string } };
    expect(none.state).toMatchObject({ status: 'needs-auth', who: 'Machi' });
    await seedGmailTokens('machi.chen@emctaipei.com', 'tok', 'machi@gmail.example', READ_ONLY);
    const readOnly = await api({ action: 'bookDutyMeetings', month: '2026-12' }, token) as { state: { status: string; message: string } };
    expect(readOnly.state.status).toBe('needs-auth');
    expect(readOnly.state.message).toContain('只有讀取');
  });

  it("creates the 2nd and 4th Wednesday meetings with room H and the six people, and never duplicates", async () => {
    await seedStaff();
    await seedGmailTokens('machi.chen@emctaipei.com', 'tok', 'machi@gmail.example', WRITE);
    const token = await login();
    const { posts } = mockGoogle();
    const first = await api({ action: 'bookDutyMeetings', month: '2026-12' }, token) as { state: { status: string; results: Array<{ status: string; date: string }> } };
    expect(first.state.status).toBe('done');
    expect(first.state.results.map(r => [r.status, r.date])).toEqual([['created', '2026-12-09'], ['created', '2026-12-23']]);
    expect(posts.map(p => p.summary)).toEqual(['【設計部雙週會】12月上_案例分享', '【設計部雙週會】12月下_案例分享']);
    const body = posts[0] as { start: { dateTime: string }; end: { dateTime: string }; attendees: Array<{ email: string; resource?: boolean }> };
    expect(body.start.dateTime).toBe('2026-12-09T14:00:00+08:00');
    expect(body.end.dateTime).toBe('2026-12-09T15:00:00+08:00');
    expect(body.attendees.map(a => a.email)).toEqual(['eric.fu@emctaipei.com', 'machi.chen@emctaipei.com', 'anna.hsu@emctaipei.com', 'noise.zhong@emctaipei.com', 'amber.tian@emctaipei.com', 'leona.chen@emctaipei.com', 'meetingroomh.emc@gmail.com']);
    expect(body.attendees.at(-1)?.resource).toBe(true);
    expect((posts[0] as { description: string }).description).toBe('會議摘要：\n\n1. 摘要工作指標(量體/事件)\n\n2. 作品案例討論\n\n3. 提案討論\n\n4. 週會回饋');

    vi.restoreAllMocks();
    const again = mockGoogle([{ summary: '【設計部雙週會】12月上_案例分享' }, { summary: '【設計部雙週會】12月下_案例分享' }]);
    const second = await api({ action: 'bookDutyMeetings', month: '2026-12' }, token) as { state: { status: string; results: Array<{ status: string }> } };
    expect(second.state.results.map(r => r.status)).toEqual(['exists', 'exists']);
    expect(again.posts).toHaveLength(0);
    const stored = await api({ action: 'getDutyBooking', month: '2026-12' }, token) as { state: { attempts: number } };
    expect(stored.state.attempts).toBe(2);
  });

  it('reports a room that declined, and refuses non-duty non-admin callers', async () => {
    await seedStaff();
    await seedGmailTokens('machi.chen@emctaipei.com', 'tok', 'machi@gmail.example', WRITE);
    const token = await login();
    mockGoogle([], 'declined');
    const declined = await api({ action: 'bookDutyMeetings', month: '2026-12' }, token) as { state: { status: string; message: string } };
    expect(declined.state.status).toBe('done');
    expect(declined.state.message).toContain('無法使用');
    const other = await seedSession('anna.hsu@emctaipei.com', 'Anna');
    expect(await api({ action: 'bookDutyMeetings', month: '2026-12' }, other)).toMatchObject({ ok: false });
  });
});

describe('值日生：手動替換', () => {
  it('lets the duty person (or an admin) swap the month to someone else, and clear it again', async () => {
    const token = await login(); // Machi 是管理者
    expect(await api({ action: 'getDutyOverrides' }, token)).toMatchObject({ ok: true, overrides: {} });
    const swapped = await api({ action: 'saveDutyOverride', month: '2026-12', who: 'Anna' }, token) as { who: string; overrides: Record<string, { who: string; by: string }> };
    expect(swapped.who).toBe('Anna');
    expect(swapped.overrides['2026-12']).toMatchObject({ who: 'Anna', by: 'Machi' });
    const booking = await api({ action: 'getDutyBooking', month: '2026-12' }, token) as { who: string; rotationWho: string; override: { who: string } | null };
    expect(booking).toMatchObject({ who: 'Anna', rotationWho: 'Machi', override: { who: 'Anna' } });
    expect(await api({ action: 'saveDutyOverride', month: '2026-12', who: 'Nobody' }, token)).toMatchObject({ ok: false });
    // 換回原本輪值的人＝清除替換
    const cleared = await api({ action: 'saveDutyOverride', month: '2026-12', who: 'Machi' }, token) as { who: string; overrides: Record<string, unknown> };
    expect(cleared.who).toBe('Machi');
    expect(cleared.overrides['2026-12']).toBeUndefined();
  });

  it('refuses people who are neither the current duty person nor an admin', async () => {
    const outsider = await seedSession('anna.hsu@emctaipei.com', 'Anna');
    expect(await api({ action: 'saveDutyOverride', month: '2026-12', who: 'Anna' }, outsider)).toMatchObject({ ok: false });
    expect(await api({ action: 'saveDutyOverride', month: '2026-12', who: 'Leona' })).toMatchObject({ ok: false });
  });
});

describe('值日生：換人後原輪值的人仍可改回', () => {
  it('allows the rotation person to undo a swap made away from them', async () => {
    const admin = await login();
    await api({ action: 'saveDutyOverride', month: '2026-12', who: 'Anna' }, admin);
    const machi = await seedSession('machi.chen@emctaipei.com', 'Machi'); // 12 月原輪值是 Machi（也是管理者）；用 Leona（非管理者、非當月）驗證被拒
    const leona = await seedSession('leona.chen@emctaipei.com', 'Leona');
    expect(await api({ action: 'saveDutyOverride', month: '2026-12', who: 'Leona' }, leona)).toMatchObject({ ok: false });
    expect(await api({ action: 'saveDutyOverride', month: '2026-12', who: 'Machi' }, machi)).toMatchObject({ ok: true, who: 'Machi' });
  });
});

describe('首頁背景：全站共用設定', () => {
  it('is readable by anyone, writable only by admins, and validates the colors', async () => {
    expect(await api({ action: 'getHeroConfig' })).toMatchObject({ ok: true, config: null });
    const admin = await login(); // Machi 是管理者
    const saved = await api({ action: 'saveHeroConfig', auto: false, fixed: '#3D2257|#1b1226|#0b0610|halloween', base: 'junk' }, admin) as { config: { auto: boolean; fixed: string; base: string } };
    expect(saved.config).toMatchObject({ auto: false, fixed: '#3d2257|#1b1226|#0b0610|halloween', base: '' });
    expect(await api({ action: 'getHeroConfig' })).toMatchObject({ config: { auto: false, fixed: '#3d2257|#1b1226|#0b0610|halloween' } });
    const outsider = await seedSession('anna.hsu@emctaipei.com', 'Anna');
    expect(await api({ action: 'saveHeroConfig', auto: true }, outsider)).toMatchObject({ ok: false });
    expect(await api({ action: 'saveHeroConfig', auto: true })).toMatchObject({ ok: false });
  });
});

describe('上下班時段設定', () => {
  it('is readable by anyone, writable only by admins, and falls back to defaults on bad hours', async () => {
    expect(await api({ action: 'getPixelHours' })).toMatchObject({ ok: true, config: { enabled: true, dayStart: 9, lunchStart: 12, lunchEnd: 14, workEnd: 19, overtimeStart: 19 } });
    const admin = await login();
    expect(await api({ action: 'savePixelHours', enabled: false, dayStart: 8, lunchStart: 12, lunchEnd: 13, workEnd: 18, overtimeStart: 20 }, admin)).toMatchObject({ ok: true, config: { enabled: false, dayStart: 8, lunchEnd: 13, overtimeStart: 20 } });
    expect(await api({ action: 'getPixelHours' })).toMatchObject({ config: { enabled: false, dayStart: 8, overtimeStart: 20 } });
    expect(await api({ action: 'savePixelHours', enabled: true, dayStart: 20, lunchStart: 3, lunchEnd: 2, workEnd: 1, overtimeStart: 0 }, admin)).toMatchObject({ config: { enabled: true, dayStart: 9, lunchStart: 12, workEnd: 19 } });
    const outsider = await seedSession('anna.hsu@emctaipei.com', 'Anna');
    expect(await api({ action: 'savePixelHours', enabled: false }, outsider)).toMatchObject({ ok: false });
    expect(await api({ action: 'savePixelHours', enabled: false })).toMatchObject({ ok: false });
  });
});

describe('全員上班與時間規則', () => {
  it('treats a Saturday as a workday during the all-work window', () => {
    const saturday = Date.parse('2026-10-17T10:00:00+08:00');
    setPixelAllWorkUntil(0);
    expect(pixelOfficeIsWorkday(saturday)).toBe(false);
    setPixelAllWorkUntil(saturday + 3600000);
    expect(pixelOfficeIsWorkday(saturday)).toBe(true);
    expect(pixelOfficeIsWorkday(saturday + 7200000)).toBe(false);
    setPixelAllWorkUntil(0);
  });
});

describe('全員上班', () => {
  it('sets everyone to working, admin only', async () => {
    const admin = await login();
    await api({ action: 'savePixelHours', enabled: false }, admin);
    const res = await api({ action: 'pixelOfficeAllWork' }, admin) as { ok: boolean; changed: string[] };
    expect(res.ok).toBe(true);
    expect(res.changed).toEqual(expect.arrayContaining(['Machi', 'Anna']));
    const state = await api({ action: 'pixelOfficeState', since: 0 }) as { people?: Record<string, { status?: string }> };
    expect(JSON.stringify(state)).toContain('present');
    expect(JSON.stringify(state)).not.toContain('"overtime"');// 全員上班是正常在座，不是加班
    expect((state as { hours?: { force?: string } }).hours?.force).toBe('work');// 前端靠這個把整個畫面當成上班時段
    // 同一個按鈕再按一次＝全員下班；之後可以再切回來
    const off = await api({ action: 'pixelOfficeAllWork', mode: 'off' }, admin) as { ok: boolean; changed: string[] };
    expect(off.ok).toBe(true);
    const offState = await api({ action: 'pixelOfficeState', since: 0 }) as { hours?: { force?: string } };
    expect(offState.hours?.force).toBe('off');
    expect(JSON.stringify(offState)).toContain('"offwork"');
    expect(await api({ action: 'getPixelHours' }, admin)).toMatchObject({ force: 'off' });
    await api({ action: 'pixelOfficeAllWork', mode: 'work' }, admin);
    const outsider = await seedSession('anna.hsu@emctaipei.com', 'Anna');
    expect(await api({ action: 'pixelOfficeAllWork' }, outsider)).toMatchObject({ ok: false });
  });
});

describe('元宇宙場景切換', () => {
  type State = { scene?: string; sceneMode?: string; xmas?: boolean; version?: number };
  const read = (since = 0) => api({ action: 'pixelOfficeState', since }) as Promise<State>;
  it('follows the calendar until an admin picks a scene, and every state poll carries it', async () => {
    const before = await read();
    expect(before.sceneMode).toBe('auto');
    expect(before.scene).toBe(plazaSceneAt('auto', Date.now()));
    const admin = await login();
    expect(await api({ action: 'pixelOfficeScene', mode: 'nye' }, admin)).toMatchObject({ ok: true, scene: 'nye' });
    const after = await read(before.version);
    expect(after).toMatchObject({ scene: 'nye', xmas: false });
    expect(await read(after.version)).toMatchObject({ scene: 'nye' });
    const outsider = await seedSession('anna.hsu@emctaipei.com', 'Anna');
    expect(await api({ action: 'pixelOfficeScene', mode: 'none' }, outsider)).toMatchObject({ ok: false });
    expect(await api({ action: 'pixelOfficeScene', mode: 'party' }, admin)).toMatchObject({ ok: false });
    // 舊版頁面的聖誕開關仍可用
    await api({ action: 'pixelOfficeXmas', on: true }, admin);
    expect(await read()).toMatchObject({ scene: 'xmas', xmas: true });
    expect(await api({ action: 'pixelOfficeXmas' }, admin)).toMatchObject({ ok: false });
    await api({ action: 'pixelOfficeXmas', on: false }, admin);
    expect(await read()).toMatchObject({ sceneMode: 'auto', xmas: false });
  });
  it('switches to the New Year scene from 12/30 to 1/8, Taipei time', () => {
    const at = (iso: string) => plazaSceneAt('auto', Date.parse(iso + '+08:00'));
    expect(at('2026-12-29T23:59:59')).toBe('none');
    expect(at('2026-12-30T00:00:00')).toBe('nye');
    expect(at('2027-01-08T23:59:59')).toBe('nye');
    expect(at('2027-01-09T00:00:00')).toBe('none');
    expect(plazaSceneAt('none', Date.parse('2027-01-01T00:00:00+08:00'))).toBe('none');
  });
  it('switches to the Lunar New Year scene from 1/25 to 2/19, Taipei time', () => {
    const at = (iso: string) => plazaSceneAt('auto', Date.parse(iso + '+08:00'));
    expect(at('2027-01-24T23:59:59')).toBe('none');
    expect(at('2027-01-25T00:00:00')).toBe('cny');
    expect(at('2027-02-19T23:59:59')).toBe('cny');
    expect(at('2027-02-20T00:00:00')).toBe('none');
  });
  it('accepts party headwear and balloon seats only', async () => {
    const machi = await login();
    expect(await api({ action: 'pixelOfficeUpdate', name: 'Machi', patch: { nhat: 'glasses', ride: 25 } }, machi)).toMatchObject({ ok: true, person: { nhat: 'glasses', ride: 25 } });
    expect(await api({ action: 'pixelOfficeUpdate', name: 'Machi', patch: { nhat: 'horns', ride: 42 } }, machi)).toMatchObject({ ok: true, person: { nhat: 'horns', ride: 42 } });
    expect(await api({ action: 'pixelOfficeUpdate', name: 'Machi', patch: { nhat: 'wig' } }, machi)).toMatchObject({ ok: false });
    expect(await api({ action: 'pixelOfficeUpdate', name: 'Machi', patch: { ride: 64 } }, machi)).toMatchObject({ ok: false });
    await api({ action: 'pixelOfficeUpdate', name: 'Machi', patch: { ride: -1 } }, machi);
  });
});

describe('頭頭是道每週排名', () => {
  it('anyone can read; saving needs a login, keeps one best per person and validates scores', async () => {
    expect(await api({ action: 'headsRank' })).toMatchObject({ ok: true, ranks: [] });
    expect(await api({ action: 'headsRank', op: 'save', score: 1000, main: 'Machi' })).toMatchObject({ ok: false });
    const admin = await login();
    await api({ action: 'headsRank', op: 'save', score: 5000, main: 'Machi', token: admin });
    const r = await api({ action: 'headsRank', op: 'save', score: 3000, main: 'Anna', token: admin }) as { ranks: Array<{ score: number; main: string; rank: number }> };
    expect(r.ranks).toHaveLength(1);
    expect(r.ranks[0]).toMatchObject({ rank: 1, score: 5000, main: 'Machi' });
    expect(await api({ action: 'headsRank', op: 'save', score: 9_999_999, token: admin })).toMatchObject({ ok: false });
  });
});

describe('頭頭是道雲端存檔', () => {
  it('needs a login and merges progress from two devices without losing anything', async () => {
    expect(await api({ action: 'headsSave', op: 'sync', save: {} })).toMatchObject({ ok: false });
    const admin = await login();
    await api({ action: 'headsSave', op: 'sync', token: admin, save: { owned: { Machi: { lv: 3, exp: 10, skill: 1 }, Anna: { lv: 1, exp: 0, skill: 2 } }, main: 'Machi', starter: 2, best: 900, stats: { games: 4 }, at: 100 } });
    const r = await api({ action: 'headsSave', op: 'sync', token: admin, save: { owned: { Machi: { lv: 1, exp: 0, skill: 3 }, 北泡泡: { lv: 1, exp: 0, skill: 1 } }, main: '北泡泡', starter: 5, best: 300, stats: { games: 1 }, at: 200 } }) as { save: { owned: Record<string, { lv: number; skill: number }>; starter: number; best: number; main: string; stats: { games: number } } };
    expect(Object.keys(r.save.owned).sort()).toEqual(['Anna', 'Machi', '北泡泡'].sort());
    expect(r.save.owned.Machi).toMatchObject({ lv: 3, skill: 3 });
    expect(r.save).toMatchObject({ starter: 2, best: 900, main: '北泡泡' });
    expect(r.save.stats.games).toBe(4);
    expect(await api({ action: 'headsSave', op: 'get', token: admin })).toMatchObject({ ok: true, save: { best: 900 } });
    await api({ action: 'headsSave', op: 'sync', token: admin, save: { daily: { day: '2026-12-18', prog: { games: 2 }, claimed: ['games'] }, tix: { got: 1, used: 0 } } });
    const d = await api({ action: 'headsSave', op: 'sync', token: admin, save: { daily: { day: '2026-12-18', prog: { games: 1, clear: 50 }, claimed: [] }, tix: { got: 1, used: 1 } } }) as { save: { daily: { prog: Record<string, number>; claimed: string[] }; tix: { got: number; used: number } } };
    expect(d.save.daily.prog).toMatchObject({ games: 2, clear: 50 });
    expect(d.save.daily.claimed).toEqual(['games']);
    expect(d.save.tix).toEqual({ got: 1, used: 1 });
    await api({ action: 'headsSave', op: 'sync', token: admin, save: { stages: { 1: 3, 2: 1, 151: 3 } } });
    const sg = await api({ action: 'headsSave', op: 'sync', token: admin, save: { stages: { 1: 1, 2: 2, 3: 9 } } }) as { save: { stages: Record<string, number> } };
    expect(sg.save.stages).toEqual({ 1: 3, 2: 2, 3: 3 });   // 關卡進度只增不減、不認得的關卡丟掉、難度最多到地獄
    await api({ action: 'headsSave', op: 'sync', token: admin, save: { stats: { topCombo: 21, topSkills: 5 } } });
    await api({ action: 'headsSave', op: 'sync', token: admin, save: { stats: { topCombo: 9, topSkills: 6, topFevers: 2 }, met: { 新人甲: 1 } } });
    expect((await api({ action: 'headsSave', op: 'sync', token: admin, save: { met: { 新人乙: 5 } } }) as { save: { met: Record<string, number> } }).save.met).toEqual({ 新人甲: 1, 新人乙: 1 });
    const rk = await api({ action: 'headsRank', op: 'save', score: 700, main: 'Machi', token: admin }) as { ranks: Array<{ name: string }> };
    const who = rk.ranks[0].name;
    const p = await api({ action: 'headsRank', op: 'profile', name: who }) as { ok: boolean; profile: Record<string, unknown> & { stats: Record<string, number> } };
    expect(p.ok).toBe(true);
    expect(p.profile).toMatchObject({ name: who, cloud: true, owned: 3, best: 900, bestRank: 1, weekScore: 700, weekRank: 1, main: '北泡泡' });
    expect(p.profile.stats.games).toBe(4);
    expect(p.profile.stats).toMatchObject({ topCombo: 21, topSkills: 6, topFevers: 2 });   // 單局最高：只留最大值
    expect(p.profile).not.toHaveProperty('tix');
    // 離職同仁（預設邱品豪）：雲端存檔留著、補券紀錄只增不減，但個人數據的主角與收集數不算他
    const gone = await api({ action: 'headsSave', op: 'sync', token: admin, save: { owned: { 邱品豪: { lv: 2, exp: 0, skill: 3 } }, main: '邱品豪', at: 300, comp: { 邱品豪: 3 }, tix: { got: 4, used: 1 } } }) as { left: string[]; save: { owned: Record<string, unknown>; comp: Record<string, number> } };
    expect(gone.left).toEqual(['邱品豪']);
    expect(gone.save.owned).toHaveProperty('邱品豪');
    const again = await api({ action: 'headsSave', op: 'sync', token: admin, save: {} }) as { save: { comp: Record<string, number> } };
    expect(again.save.comp).toEqual({ 邱品豪: 3 });
    expect(((await api({ action: 'headsRank', op: 'profile', name: who })) as { profile: { owned: number; main: string } }).profile).toMatchObject({ owned: 3, main: 'Machi' });
    expect(await api({ action: 'headsRank', op: 'profile', name: '沒這個人' })).toMatchObject({ ok: true, profile: { cloud: false, weekRank: 0, best: 0 } });
    // 寵物夥伴：親密度只增不減、帶哪一隻跟著比較新的存檔、不認得的名字丟掉
    await api({ action: 'headsSave', op: 'sync', token: admin, save: { pal: '腸汪', bond: { 腸汪: 9, 亂寫: 5 }, at: 9e14 } });
    const pet = await api({ action: 'headsSave', op: 'sync', token: admin, save: { pal: 'none', bond: { 腸汪: 3, 北泡泡: 2 }, at: 1 } }) as { save: { pal: string; bond: Record<string, number> } };
    expect(pet.save.pal).toBe('腸汪'); expect(pet.save.bond).toEqual({ 腸汪: 9, 北泡泡: 2 });
    // 闖關模式另外一個榜，不會混進經典榜
    const sr = await api({ action: 'headsRank', op: 'save', mode: 'stage', score: 4200, main: 'Machi', token: admin }) as { ranks: Array<{ score: number }> };
    expect(sr.ranks.map(r => r.score)).toEqual([4200]);
    expect(((await api({ action: 'headsRank' })) as { ranks: Array<{ score: number }> }).ranks.map(r => r.score)).toEqual([700]);
    await api({ action: 'headsSave', op: 'sync', token: admin, save: { sbest: 4200 } });
    const sp = await api({ action: 'headsRank', op: 'profile', name: who }) as { profile: { weekScore: number; stage: { best: number; weekScore: number; weekRank: number; cleared: number[] } } };
    expect(sp.profile.weekScore).toBe(700);
    expect(sp.profile.stage).toMatchObject({ best: 4200, weekScore: 4200, weekRank: 1, cleared: [3, 3, 2] });   // 前面存了 { 1: 3, 2: 2, 3: 3 }
  });
});

describe('出氣擂台排行榜', () => {
  it('shows anonymous scores as 未登入使用者, keeps one best per signed-in user and mode, and validates scores', async () => {
    expect(await api({ action: 'ventArenaRanking' })).toMatchObject({ ok: true, items: [] });
    const anon = await api({ action: 'ventArenaScore', score: 120, mode: 'timed', kos: 1, roundId: 'r1' }) as { items: Array<{ name: string; score: number }> };
    expect(anon.items[0]).toMatchObject({ name: '未登入使用者', score: 120 });
    const admin = await login();
    await api({ action: 'ventArenaScore', score: 300, mode: 'timed', kos: 2, roundId: 'r2', token: admin });
    const again = await api({ action: 'ventArenaScore', score: 200, mode: 'timed', kos: 1, roundId: 'r3', token: admin }) as { items: Array<{ name: string; score: number; mode: string }> };
    const mine = again.items.filter(item => item.name !== '未登入使用者' && item.mode === 'timed');
    expect(mine).toHaveLength(1);
    expect(mine[0].score).toBe(300);
    expect(again.items[0].score).toBe(300);
    expect(await api({ action: 'ventArenaScore', score: 0, mode: 'free' })).toMatchObject({ ok: false });
    expect(await api({ action: 'ventArenaScore', score: 999999, mode: 'free' })).toMatchObject({ ok: false });
  });

  it('ventArenaTop3 gives the top three by range (today / week / all history)', async () => {
    const admin = await login();
    await api({ action: 'ventArenaScore', score: 500, mode: 'timed', kos: 1, roundId: 'a1', token: admin });
    await api({ action: 'ventArenaScore', score: 400, mode: 'free', kos: 1, roundId: 'a2' });
    await api({ action: 'ventArenaScore', score: 300, mode: 'free', kos: 1, roundId: 'a3' });
    await api({ action: 'ventArenaScore', score: 200, mode: 'free', kos: 1, roundId: 'a4' });
    for (const range of ['today', 'week', 'all']) {
      const top = await api({ action: 'ventArenaTop3', range }) as { ok: boolean; range: string; entries: Array<{ rank: number; name: string; score: number; account: boolean }> };
      expect(top.ok).toBe(true);
      expect(top.range).toBe(range);
      expect(top.entries.map(e => e.score)).toEqual([500, 400, 300]);
      expect(top.entries[0].account).toBe(true);
      expect(top.entries[1]).toMatchObject({ name: '未登入使用者', account: false });
    }
  });
});

describe('年貨大街整點紅包雨', () => {
  it('anyone can read the board; starting and saving need a login, and a run cannot be cashed in early', async () => {
    expect(await api({ action: 'newyearRain' })).toMatchObject({ ok: true, me: '', rows: [] });
    expect(await api({ action: 'newyearRain', op: 'start' })).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });
    expect(await api({ action: 'newyearRain', op: 'save', runId: 'x', score: 3000 })).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });
    const token = await login();
    const run = await api({ action: 'newyearRain', op: 'start', token }) as { runId: string };
    expect(run).toMatchObject({ ok: true });
    const body = { action: 'newyearRain', op: 'save', runId: run.runId, score: 3000, stack: 12, combo: 20, saved: 60, token };
    expect(await api(body)).toMatchObject({ ok: false, error: '這場還沒打完' });
    expect(await api({ ...body, runId: 'made-up' })).toMatchObject({ ok: false });
    expect(await api({ action: 'gameGold', token })).toMatchObject({ balance: 0 });
    expect(await api({ action: 'newyearRain', token })).toMatchObject({ ok: true, rows: [] });
  });

  it('takes every player\'s damage off one shared beast', async () => {
    expect(await api({ action: 'newyearBeast' })).toMatchObject({ ok: true, rows: [], beast: { left: 2_000_000, people: 0 }, due: 0 });
    expect(await api({ action: 'newyearBeast', op: 'claim' })).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });
    const token = await login();
    const run = await api({ action: 'newyearBeast', op: 'start', token }) as { runId: string };
    await runInDurableObject(env.DATABASE_COORDINATOR.getByName('primary'), async (_instance, state) => {
      const all = await state.storage.list<Array<{ id: string; at: number; noon: boolean }>>({ prefix: 'newyearBeast:runs:' });
      for (const [key, runs] of all) await state.storage.put(key, runs.map(r => ({ ...r, at: r.at - 62_000 })));
      await state.storage.put('newyearBeast:board', { Anna: { best: 5000, combo: 9, lions: 1, plays: 1, lastAt: 1, lastRun: 'x', week: '', weekBest: 0, season: Date.now() >= Date.parse('2027-01-25T00:00:00+08:00') ? 'main' : 'trial', total: 5000, claimed: 0 } });
    });
    const body = { action: 'newyearBeast', op: 'save', runId: run.runId, score: 6000, combo: 40, lions: 2, token };
    expect(await api(body)).toMatchObject({ ok: true, record: true, beast: { left: 1_989_000, people: 2, down: false }, gold: { awarded: 300 } });
    expect(await api(body)).toMatchObject({ ok: true, beast: { left: 1_989_000 }, gold: { awarded: 0 } });
    expect(await api({ action: 'newyearBeast', op: 'claim', token })).toMatchObject({ ok: false });
  });

  it('keeps the sheep tower on its own board with its own run ids', async () => {
    expect(await api({ action: 'newyearSheep' })).toMatchObject({ ok: true, rows: [] });
    expect(await api({ action: 'newyearSheep', op: 'start' })).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });
    const token = await login();
    const run = await api({ action: 'newyearSheep', op: 'start', token }) as { runId: string };
    await runInDurableObject(env.DATABASE_COORDINATOR.getByName('primary'), async (_instance, state) => {
      const all = await state.storage.list<Array<{ id: string; at: number; noon: boolean }>>({ prefix: 'newyearSheep:runs:' });
      for (const [key, runs] of all) await state.storage.put(key, runs.map(r => ({ ...r, at: r.at - 50_000 })));
    });
    const body = { action: 'newyearSheep', op: 'save', runId: run.runId, score: 31, perfect: 8, combo: 4, token };
    expect(await api({ ...body, action: 'newyearRain' })).toMatchObject({ ok: false });
    expect(await api(body)).toMatchObject({ ok: true, record: true, gold: { awarded: 217, balance: 217 }, rows: [{ best: 31, week: 31, plays: 1 }] });
    expect(await api(body)).toMatchObject({ ok: true, gold: { awarded: 0 }, rows: [{ plays: 1 }] });
    expect(await api({ action: 'newyearRain' })).toMatchObject({ rows: [] });
  });

  it('records a finished run once and pays game gold once even when resent', async () => {
    const token = await login();
    const run = await api({ action: 'newyearRain', op: 'start', token }) as { runId: string };
    const stub = env.DATABASE_COORDINATOR.getByName('primary');
    await runInDurableObject(stub, async (_instance, state) => {
      const all = await state.storage.list<Array<{ id: string; at: number; noon: boolean }>>({ prefix: 'newyearRain:runs:' });
      for (const [key, runs] of all) await state.storage.put(key, runs.map(r => ({ ...r, at: r.at - 62_000 })));
    });
    const body = { action: 'newyearRain', op: 'save', runId: run.runId, score: 3000, stack: 12, combo: 20, saved: 60, token };
    const first = await api(body) as { me: string; rows: Array<Record<string, unknown>> };
    expect(first).toMatchObject({ ok: true, record: true, gold: { awarded: 150, balance: 150 } });
    expect(first.rows).toHaveLength(1);
    expect(first.rows[0]).toMatchObject({ name: first.me, best: 3000, week: 3000, stack: 12, plays: 1 });
    expect(await api(body)).toMatchObject({ ok: true, gold: { awarded: 0, balance: 150 }, rows: [{ plays: 1 }] });
  });
});

describe('辦公室丟鼠大賽戰績榜', () => {
  it('records signed-in matches once, rejects anonymous or impossible results', async () => {
    const match = { action: 'mouseTossRank', op: 'save', matchId: 'm1', win: true, diff: 1, seconds: 42, throws: 20, hits: 9, incoming: 15, taken: 4, caught: 1 };
    expect(await api({ action: 'mouseTossRank' })).toMatchObject({ ok: true, me: '', rows: [] });
    expect(await api(match)).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });
    const token = await login();
    expect(await api({ ...match, hits: 21, token })).toMatchObject({ ok: false });
    expect(await api({ ...match, token })).toMatchObject({ ok: true });
    const again = await api({ ...match, token }) as { rows: Array<Record<string, unknown>>; me: string };
    expect(again.rows).toHaveLength(1);
    expect(again.rows[0]).toMatchObject({ name: again.me, games: 1, wins: 1, hits: 9, fastest: 42, bestStreak: 1 });
    expect(again.rows[0]).not.toHaveProperty('lastMatch');
    expect(await api({ ...match, matchId: 'm2', token })).toMatchObject({ ok: false });
  });
});

describe('辦公室丟鼠大賽道具商店與連線戰績', () => {
  it('buys with game gold, spends one per use and never charges a request twice', async () => {
    expect(await api({ action: 'mouseTossShop' })).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });
    const token = await login();
    const shop = (body: Record<string, unknown>) => api({ action: 'mouseTossShop', token, ...body });
    expect(await shop({ op: 'buy', item: 'snack', qty: 1, requestId: 'r0' })).toMatchObject({ ok: false, error: '遊戲幣不夠', balance: 0 });
    await api({ action: 'gameGold', op: 'sync', game: 'merge', batch: 'zzzzzz1', earn: 0, spend: 0, first: 1000, token });
    expect(await shop({ op: 'buy', item: 'snack', qty: 3, requestId: 'r1' })).toMatchObject({ ok: true, balance: 550, stock: { snack: 3 }, load: ['snack'] });
    expect(await shop({ op: 'buy', item: 'snack', qty: 3, requestId: 'r1' })).toMatchObject({ ok: true, balance: 550, stock: { snack: 3 } });
    expect(await shop({ op: 'buy', item: 'nope', qty: 1, requestId: 'r2' })).toMatchObject({ ok: false });
    expect(await shop({ op: 'use', item: 'snack', useId: 'u1' })).toMatchObject({ ok: true, stock: { snack: 2 } });
    expect(await shop({ op: 'use', item: 'snack', useId: 'u1' })).toMatchObject({ ok: true, stock: { snack: 2 } });
    expect(await shop({ op: 'use', item: 'shield', useId: 'u2' })).toMatchObject({ ok: false });
    expect(await shop({ op: 'equip', load: ['snack', 'shield', 'homing', 'triple'] })).toMatchObject({ ok: false });
    expect(await shop({ op: 'equip', load: ['shield'] })).toMatchObject({ ok: true, load: ['shield'] });
    expect(await shop({ op: 'status' })).toMatchObject({ ok: true, balance: 550, stock: { snack: 2 }, prices: { snack: 150 } });
  });
  it('counts online matches separately and keeps 最快下班 for computer matches', async () => {
    const token = await login();
    const save = await api({ action: 'mouseTossRank', op: 'save', online: true, matchId: 'n1', win: true, diff: 1, seconds: 30, throws: 10, hits: 5, incoming: 8, taken: 2, caught: 0, token });
    expect(save).toMatchObject({ ok: true, gold: { awarded: 300 } });
    expect((save as { rows: unknown[] }).rows[0]).toMatchObject({ games: 1, pvp: 1, pvpWins: 1, fastest: 0 });
  });
});

describe('遊戲幣', () => {
  it('needs a login, pays duel/soccer once per match, and shares one wallet with 丟鼠大賽 and 出氣擂台', async () => {
    expect(await api({ action: 'gameGold' })).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });
    const token = await login();
    expect(await api({ action: 'gameGold', token })).toMatchObject({ ok: true, balance: 0, today: 0, cap: 5000 });
    const claim = { action: 'gameGold', op: 'claim', game: 'duel', matchId: 'd1', win: true, token };
    expect(await api(claim)).toMatchObject({ ok: true, awarded: 300, balance: 300 });
    expect(await api(claim)).toMatchObject({ ok: true, awarded: 0, balance: 300 });
    expect(await api({ ...claim, matchId: 'd2' })).toMatchObject({ ok: false });
    expect(await api({ ...claim, game: 'soccer', win: false })).toMatchObject({ ok: true, awarded: 80, balance: 380 });
    expect(await api({ ...claim, game: 'toss', matchId: 'x' })).toMatchObject({ ok: false });
    expect(await api({ action: 'mouseTossRank', op: 'save', matchId: 'g1', win: true, diff: 2, seconds: 40, throws: 20, hits: 9, incoming: 15, taken: 4, caught: 0, token })).toMatchObject({ ok: true, gold: { awarded: 450, balance: 830 } });
    expect(await api({ action: 'ventArenaScore', score: 2000, mode: 'free', kos: 1, roundId: 'v1', token })).toMatchObject({ gold: { awarded: 100, balance: 930 } });
    expect(await api({ action: 'ventArenaScore', score: 4000, mode: 'free', kos: 2, roundId: 'v1', token })).toMatchObject({ gold: { awarded: 100, balance: 1030 } });
  });

  it('pays a signed-in expedition clear through the minigame route, and nothing for anonymous runs', async () => {
    const token = await login();
    const clear = async (body: Record<string, unknown>) => await (await SELF.fetch('https://worker.test/minigames/exp', { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'text/plain' }, body: JSON.stringify(body) })).json() as Record<string, unknown>;
    expect(await clear({ score: 9000, secs: 90 })).not.toHaveProperty('gold');
    expect(await clear({ score: 9000, secs: 90, token })).toMatchObject({ ok: true, gold: { awarded: 500, balance: 500 } });
    expect(await clear({ score: 9000, secs: 90, token })).toMatchObject({ gold: { awarded: 0, balance: 500 } });
  });

  it('merges 翻身記 and 賽車 balances into the wallet without paying a batch twice', async () => {
    const token = await login();
    const sync = (game: string, batch: string, earn: number, spend: number, first = 0) => api({ action: 'gameGold', op: 'sync', game, batch, earn, spend, first, token });
    expect(await api({ action: 'gameGold', op: 'sync', game: 'merge', batch: 'aaaaaa1', earn: 0, spend: 0, first: 9 })).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });
    expect(await sync('merge', 'aaaaaa1', 0, 0, 8000)).toMatchObject({ ok: true, balance: 8000, today: 0 });
    expect(await sync('merge', 'aaaaaa1', 0, 0, 8000)).toMatchObject({ balance: 8000 });
    expect(await sync('merge', 'aaaaaa2', 12000, 500, 99999)).toMatchObject({ balance: 19500, today: 0 });
    expect(await sync('merge', 'aaaaaa2', 12000, 500)).toMatchObject({ balance: 19500, awarded: 0 });
    expect(await sync('merge', 'aaaaaa2', 12300, 500)).toMatchObject({ balance: 19800, awarded: 300 });
    expect(await sync('kart', 'bbbbbb1', 0, 0, 700)).toMatchObject({ balance: 20500 });
    expect(await sync('kart', 'bbbbbb2', 6000, 0)).toMatchObject({ balance: 25500, awarded: 5000, capped: true, today: 5000 });
    expect(await sync('kart', 'bbbbbb2', 6000, 0)).toMatchObject({ balance: 25500, awarded: 0 });
    expect(await sync('kart', 'bbbbbb3', 0, 99999)).toMatchObject({ balance: 0 });
    expect(await sync('fps', 'cccccc1', 1, 0)).toMatchObject({ ok: false });
    expect(await sync('chair', 'dddddd1', 0, 0, 300)).toMatchObject({ ok: true, balance: 300 });
    expect(await sync('chair', 'dddddd2', 900, 100)).toMatchObject({ balance: 200, awarded: 0, capped: true, today: 5000 });
    expect(await sync('chair', 'dddddd2', 900, 100)).toMatchObject({ balance: 200, awarded: 0 });
  });

  it('stops at the daily cap', () => {
    const now = Date.now(), wallet = readWallet(undefined, now);
    for (let i = 0; i < 20; i += 1) grantGold(wallet, 'duel', 300, 'r' + i, now);
    expect(wallet).toMatchObject({ balance: 5000, today: 5000 });
    expect(goldFor('hoops', { score: 99 })).toBe(0);
    expect(goldFor('hoops', { score: 9000 })).toBe(400);
    expect(readWallet(wallet, now + 86_400_000).today).toBe(0);
  });
});

describe('pixel office status diagnostic', () => {
  it('is admin only and includes the heartbeat details (last seen, online flag, rule status)', async () => {
    const token = await login();
    expect(await api({ action: 'pixelOfficeDiagnose' })).toMatchObject({ ok: false });
    await api({ action: 'pixelOfficeHeartbeat', name: 'Noise', serviceKey: 'test-nas-key', idleSeconds: 3 });
    const diag = await api({ action: 'pixelOfficeDiagnose' }, token) as { ok: boolean; offlineAfterSeconds?: number; people?: Array<{ name: string; heartbeat: { online: boolean; agoSeconds: number } | null; ruleStatus: string }> };
    expect(diag.ok).toBe(true);
    expect(diag.offlineAfterSeconds).toBe(300);
    const noise = diag.people?.find(person => person.name === 'Noise');
    if (noise?.heartbeat) { expect(noise.heartbeat.online).toBe(true); expect(typeof noise.ruleStatus).toBe('string'); }
  });
});

describe('會議室（行事曆會議 → 人物入座會議室）', () => {
  it('counts a transparent (free) event as a meeting when it books a meeting room, but not otherwise', () => {
    const base = { status: 'confirmed', eventType: 'default', start: { dateTime: '2026-10-26T10:00:00+08:00' }, end: { dateTime: '2026-10-26T11:00:00+08:00' } };
    expect(pixelOfficeCalendarEventState({ ...base, summary: '週會', transparency: 'transparent', attendees: [{ email: 'meetingroomb.emc@gmail.com', responseStatus: 'accepted' }] }, 'anna@emctaipei.com', 'Anna')).toBe('meeting');
    expect(pixelOfficeCalendarEventState({ ...base, summary: '專注時間', transparency: 'transparent' }, 'anna@emctaipei.com', 'Anna')).toBe('');
  });
  it('reads the room letter from location, then title, then description, and ignores everything else', () => {
    expect(pixelOfficeMeetingRoomOf({ location: '會議室 B', summary: '週會' })).toBe('B');
    expect(pixelOfficeMeetingRoomOf({ location: '', summary: 'A會議室 設計週會' })).toBe('A');
    expect(pixelOfficeMeetingRoomOf({ summary: '提案討論（會議室d）' })).toBe('D');
    expect(pixelOfficeMeetingRoomOf({ summary: '客戶 Meeting Room C 對稿' })).toBe('C');
    expect(pixelOfficeMeetingRoomOf({ summary: '週會', description: '地點：會議室 A，請準時' })).toBe('A');
    expect(pixelOfficeMeetingRoomOf({ summary: 'ABC 提案', location: 'Google Meet' })).toBe('');
    expect(pixelOfficeMeetingRoomOf({ summary: '會議室 I' })).toBe('');
    expect(pixelOfficeMeetingRoomOf({ summary: '提案', attendees: [{ email: 'meetingroomh.emc@gmail.com', responseStatus: 'accepted' }] })).toBe('H');
    expect(pixelOfficeMeetingRoomOf({ summary: '週會', location: '四樓 會議室 G' })).toBe('G');
    expect(pixelOfficeMeetingRoomOf({ summary: '私人開會', attendees: [{ email: 'chen@example.com', self: true }, { email: 'meetingrooma.emc@gmail.com', responseStatus: 'accepted' }] })).toBe('A');
    expect(pixelOfficeMeetingRoomOf({ summary: '開會', attendees: [{ email: 'MeetingRoomD.emc@gmail.com', responseStatus: 'needsAction' }] })).toBe('D');
    expect(pixelOfficeMeetingRoomOf({ summary: '開會', attendees: [{ email: 'meetingroomb.emc@gmail.com', responseStatus: 'declined' }] })).toBe('');
    expect(pixelOfficeMeetingRoomOf({ summary: '週會', location: '凱曜 會議室（A）' })).toBe('A');
    expect(pixelOfficeMeetingRoomOf({ summary: '提案', location: 'A-會議室' })).toBe('A');
    expect(pixelOfficeMeetingRoomOf({ summary: '會議', attendees: [{ resource: true, displayName: '台北-會議室 C' }] })).toBe('C');
    expect(pixelOfficeMeetingRoomOf({ summary: '會議', attendees: [{ resource: false, displayName: 'Anna A' }] })).toBe('');
  });
});

describe('assistant actions', () => {
  it('rejects the three assistant actions without a session', async () => {
    for (const action of ['assistantToday', 'assistantChat', 'assistantFeedback']) {
      expect(await api({ action, message: 'hi', logId: 'x', helpful: true })).toMatchObject({ ok: false, error: '請先登入後再執行此操作' });
    }
  });

  it('serves the hover ticker only to logged-in users, from a cached news fetch', async () => {
    expect(await api({ action: 'assistantTicker' })).toMatchObject({ ok: false });
    const token = await seedSession('machi.chen@emctaipei.com', 'Machi');
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      if (String(input).includes('raw.githubusercontent.com')) return new Response('## 2026-11-19 【同仁】專案頁新增匯出' + String.fromCharCode(10) + '- 內容');
      if (String(input).includes('api.github.com')) return Response.json([]);
      if (String(input).startsWith('https://news.google.com/')) return new Response('<rss><channel><item><title>品牌設計新作 - 誌</title><link>https://news.example/x</link><source url="x">誌</source></item></channel></rss>');
      throw new Error('unexpected fetch ' + String(input));
    });
    const result = await api({ action: 'assistantTicker' }, token) as { ok: boolean; items: Array<{ title: string }>; tips: string[] };
    expect(result.ok).toBe(true);
    expect(result.items[0].title).toBe('品牌設計新作');
    expect(result.tips.length).toBeGreaterThan(3);
    expect((result as unknown as { updates: string[] }).updates).toEqual(['2026-11-19 專案頁新增匯出']);
  });

  it('only lets managers teach, list, delete and trial the assistant', async () => {
    for (const action of ['assistantNotes', 'assistantNoteSave', 'assistantNoteDelete', 'assistantTrial']) {
      expect(await api({ action, title: 't', body: 'b', id: 'x', message: 'hi' })).toMatchObject({ ok: false });
    }
    const other = await seedSession('test.user@emctaipei.com', '測試使用者');
    expect(await api({ action: 'assistantNoteSave', title: 't', body: 'b' }, other)).toMatchObject({ ok: false });
    expect(await api({ action: 'assistantNotes' }, other)).toMatchObject({ ok: false });
    const manager = await seedSession('machi.chen@emctaipei.com', 'Machi');
    const saved = await api({ action: 'assistantNoteSave', title: '怎麼申請換座位？', body: '到角色頁', keywords: '座位' }, manager) as { ok: boolean; note: { id: string; createdBy: string } };
    expect(saved).toMatchObject({ ok: true, note: { createdBy: 'Machi' } });
    expect(await api({ action: 'assistantNotes' }, manager)).toMatchObject({ ok: true, notes: [{ title: '怎麼申請換座位？' }] });
    expect(await api({ action: 'assistantTrial', message: '怎麼換座位' }, manager)).toMatchObject({ ok: true, skipped: true });
    expect(await api({ action: 'assistantNoteDelete', id: saved.note.id }, manager)).toMatchObject({ ok: true });
    expect(await api({ action: 'assistantNotes' }, manager)).toMatchObject({ ok: true, notes: [] });
  });

  it('only lets managers read and update the unanswered-question list', async () => {
    expect(await api({ action: 'assistantGaps' })).toMatchObject({ ok: false });
    const other = await seedSession('test.user@emctaipei.com', '測試使用者');
    expect(await api({ action: 'assistantGaps' }, other)).toMatchObject({ ok: false });
    expect(await api({ action: 'assistantGapUpdate', id: 'x', status: 'done' }, other)).toMatchObject({ ok: false });
    const manager = await seedSession('machi.chen@emctaipei.com', 'Machi');
    expect(await api({ action: 'assistantGaps' }, manager)).toMatchObject({ ok: true, gaps: [], open: 0 });
  });

  it('only lets managers read the full question log', async () => {
    expect(await api({ action: 'assistantLogs' })).toMatchObject({ ok: false });
    const other = await seedSession('test.user@emctaipei.com', '測試使用者');
    expect(await api({ action: 'assistantLogs' }, other)).toMatchObject({ ok: false });
    const manager = await seedSession('machi.chen@emctaipei.com', 'Machi');
    expect(await api({ action: 'assistantLogs', days: 3 }, manager)).toMatchObject({ ok: true, entries: expect.any(Array) });
  });

  it('only lets managers read the usage report', async () => {
    expect(await api({ action: 'assistantUsage' })).toMatchObject({ ok: false });
    const manager = await seedSession('machi.chen@emctaipei.com', 'Machi');
    expect(await api({ action: 'assistantUsage', days: 3 }, manager)).toMatchObject({ ok: true, days: expect.any(Array) });
    const other = await seedSession('test.user@emctaipei.com', '測試使用者');
    expect(await api({ action: 'assistantUsage' }, other)).toMatchObject({ ok: false });
  });

  it('answers 還在準備中 when ANTHROPIC_API_KEY is not set, and does not write the JSON snapshot', async () => {
    const token = await seedSession('machi.chen@emctaipei.com', 'Machi');
    expect(await api({ action: 'assistantToday' }, token)).toMatchObject({ ok: true, quota: { tired: false } });
    expect(await api({ action: 'assistantChat', message: '這個月接了幾案' }, token)).toMatchObject({ ok: true, skipped: true });
    expect(await api({ action: 'ping' }, token)).toMatchObject({ revision: 7 });
  });
});

describe('protected reads', () => {
  it('requires a valid session for reads and reports while keeping NAS reads anonymous', async () => {
    const actions = ['publicDatabase', 'list', 'recent', 'statsData', 'listCustomers', 'listDesignerProfiles', 'listIssueReports', 'listReels', 'pixelOfficeDesigners', 'reportIssue'];
    for (const action of actions) expect(await api({ action })).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED', error: '請先登入後再讀取資料' });
    const token = await login();
    for (const action of actions.filter(a => a !== 'reportIssue')) expect(await api({ action }, token)).toMatchObject({ ok: true });
    for (const action of ['bundle', 'listModificationRecords']) {
      expect(await api({ action })).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });
      expect(await api({ action, serviceKey: 'wrong' })).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });
      expect(await api({ action }, token)).toMatchObject({ ok: true });
      expect(await api({ action, serviceKey: 'test-nas-watcher-key' })).toMatchObject({ ok: true });
      expect(await api({ action, apiKey: 'test-nas-watcher-key' })).toMatchObject({ ok: true });
    }
  }, 20000); // 這項要連續呼叫很多次，整套一起跑時會超過預設的 5 秒
  it('accepts a logged-in issue report', async () => {
    const token = await login();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ content: { sha: 'file' }, commit: { sha: 'commit' } }));
    expect(await api({ action: 'reportIssue', report: { content: '測試問題' } }, token)).toMatchObject({ ok: true });
  });
  it('uses the existing sha when updating the write check', async () => {
    const admin = await login(); let content = '', calls = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      calls++;
      if (calls === 1) return Response.json({ private: true });
      if (calls === 2) return Response.json({ sha: 'old-sha' });
      if (init?.method === 'PUT') { const body = JSON.parse(String(init.body)); expect(body.sha).toBe('old-sha'); content = body.content; return Response.json({}); }
      return Response.json({ content });
    });
    expect(await api({ action: 'dataRepoWriteCheck' }, admin)).toMatchObject({ ok: true });
  });
  it('checks data repo permissions and refuses public repos before writing', async () => {
    const mock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ private: false }));
    expect(await api({ action: 'dataRepoWriteCheck' })).toMatchObject({ ok: false });
    const other = await seedSession('test.user@emctaipei.com');
    expect(await api({ action: 'dataRepoWriteCheck' }, other)).toMatchObject({ ok: false });
    expect(mock).not.toHaveBeenCalled();
    const admin = await login();
    expect(await api({ action: 'dataRepoWriteCheck' }, admin)).toMatchObject({ ok: false, private: false });
    expect(mock).toHaveBeenCalledTimes(1);
  });
  it('writes and reads back the private data repository check', async () => {
    const admin = await login();
    let content = '';
    const mock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      if (mock.mock.calls.length === 1) return Response.json({ private: true });
      if (mock.mock.calls.length === 2) return new Response('', { status: 404 });
      if (init?.method === 'PUT') { const body = JSON.parse(String(init.body)); expect(body.branch).toBeUndefined(); content = body.content; return Response.json({}); }
      return Response.json({ content });
    });
    const result = await api({ action: 'dataRepoWriteCheck' }, admin);
    expect(result).toMatchObject({ ok: true, repo: 'EMCtaipeiART/emc-design-data', private: true, checkedAt: expect.any(String) });
    expect(JSON.parse(atob(content))).toEqual({ checkedAt: result.checkedAt });
    expect(mock).toHaveBeenCalledTimes(4);
  });

  it('restricts historical database reads to administrators and strips internal', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      expect(String(input)).toContain('/contents/backend/data/db.json?ref=abcdef123');
      expect(new Headers(init?.headers).get('Accept')).toBe('application/vnd.github.raw+json');
      expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer test-github-token');
      return Response.json({ revision: 3, tables: { database: { rows: [] } }, internal: { secret: 'hidden' } });
    });
    expect(await api({ action: 'adminDatabaseAtCommit', commitSha: 'abcdef123' })).toMatchObject({ ok: false });
    const other = await seedSession('test.user@emctaipei.com');
    expect(await api({ action: 'adminDatabaseAtCommit', commitSha: 'abcdef123' }, other)).toMatchObject({ ok: false });
    const admin = await login();
    for (const commitSha of ['', 'abcdef', 'g'.repeat(7), 'a'.repeat(41), 'abcdef0/../x']) {
      expect(await api({ action: 'adminDatabaseAtCommit', commitSha }, admin)).toMatchObject({ ok: false });
    }
    expect(fetchMock).not.toHaveBeenCalled();
    const result = await api({ action: 'adminDatabaseAtCommit', commitSha: 'abcdef123' }, admin);
    expect(result).toMatchObject({ ok: true, database: { revision: 3, tables: { database: { rows: [] } } } });
    expect(result.database).not.toHaveProperty('internal');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it('shares collaboration stats through a revocable link limited to one client', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({
      rows: [
        { '案件編號': 'A1', '客戶別': '甲客戶', '開始日期': '2099/01/01', '專案負責人': '王 <a@b.com>', '其他說明': '內部備註' },
        { '案件編號': 'B1', '客戶別': '乙客戶', '開始日期': '2099/01/01' }
      ],
      dashboardData: { modifications: [{ '案件編號': 'B1', '圖片連結': '[{"url":"https://x/1"}]' }] }
    }));
    const other = await seedSession('test.user@emctaipei.com');
    expect(await api({ action: 'createCollabShare', client: '甲客戶', days: 7 }, other)).toMatchObject({ ok: false });
    expect(await api({ action: 'collabShareData', share: 'nope' })).toMatchObject({ ok: false });
    const admin = await login();
    const created = await api({ action: 'createCollabShare', clients: ['甲客戶', '丙客戶'], days: 7 }, admin);
    expect(created).toMatchObject({ ok: true, token: expect.any(String) });
    const view = await api({ action: 'collabShareData', share: created.token });
    expect(view.ok).toBe(true);
    const body = JSON.stringify(view);
    expect(body).toContain('A1');
    for (const secret of ['B1', '乙客戶', '內部備註', 'a@b.com', 'https://x/1']) expect(body).not.toContain(secret);
    const share = created.share as { id: string };
    expect(await api({ action: 'revokeCollabShare', id: share.id }, admin)).toMatchObject({ ok: true });
    expect(await api({ action: 'collabShareData', share: created.token })).toMatchObject({ ok: false });
  });
  it('rejects anonymous, expired and disabled sessions', async () => {
    const token = await seedSession('test.user@emctaipei.com');
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    for (const action of ['sessionDatabase', 'sessionDataFile']) expect(await api({ action })).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED', error: '請先登入後再讀取資料' });
    await runInDurableObject(stub, async (_, state) => { state.storage.sql.exec('UPDATE sessions SET expires_at = 1'); });
    for (const action of ['sessionDatabase', 'sessionDataFile', 'bundle', 'listModificationRecords']) expect(await api({ action }, token)).toMatchObject({ ok: false, reason: 'TOKEN_EXPIRED' });
    const valid = await seedSession('test.user@emctaipei.com');
    await runInDurableObject(stub, async (_, state) => {
      const db = JSON.parse(state.storage.sql.exec<{json: string}>('SELECT json FROM database_state WHERE id = ?', 'primary').one().json);
      db.tables['帳號權限'].rows.push({ '帳號': 'test.user@emctaipei.com', '狀態': '停用' });
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(db), 'primary');
    });
    for (const action of ['sessionDatabase', 'sessionDataFile', 'bundle', 'listModificationRecords', 'publicDatabase', 'list', 'recent', 'statsData', 'listCustomers', 'listDesignerProfiles', 'listIssueReports', 'listReels', 'pixelOfficeDesigners', 'reportIssue']) expect(await api({ action }, valid)).toMatchObject({ ok: false, reason: 'ACCOUNT_DISABLED' });
  });
  it('returns the public shape without internal and supports since', async () => {
    const token = await login();
    const result = await api({ action: 'sessionDatabase' }, token);
    expect(result).toEqual({ ...await api({ action: 'publicDatabase' }, token), action: 'sessionDatabase' });
    expect(result.database).not.toHaveProperty('internal');
    expect(await api({ action: 'sessionDatabase', since: 7 }, token)).toEqual({ ok: true, action: 'sessionDatabase', revision: 7, unchanged: true });
  });
  it('restricts files, reads raw content and caches it', async () => {
    const token = await seedSession('test.user@emctaipei.com');
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      expect(String(input)).toContain('/contents/data/');
      expect(new Headers(init?.headers).get('Accept')).toBe('application/vnd.github.raw+json');
      expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer test-github-token');
      return new Response(JSON.stringify({ value: 'x'.repeat(1024 * 1024 + 1) }));
    });
    for (const file of ['database_archive', 'designer_levels', 'works/2026']) {
      expect(await api({ action: 'sessionDataFile', file }, token)).toMatchObject({ ok: true, file });
      expect(await api({ action: 'sessionDataFile', file }, token)).toMatchObject({ ok: true, file });
    }
    for (const file of ['../db', 'works/../2026', 'works\\2026', '/database_archive', 'works/2026.json', 'works/２０２６', 'designer_levels/']) expect(await api({ action: 'sessionDataFile', file }, token)).toMatchObject({ ok: false });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    fetchMock.mockRejectedValueOnce(new Error('secret internal URL'));
    const failure = await api({ action: 'sessionDataFile', file: 'works/2027' }, token);
    expect(failure).toMatchObject({ ok: false, error: '資料檔讀取失敗' });
    expect(JSON.stringify(failure)).not.toContain('secret internal URL');
  });
  it('requires the NAS key and filters every table and field', async () => {
    expect(await api({ action: 'nasDatabase', serviceKey: 'wrong' })).toMatchObject({ ok: false });
    const stub = env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;
    await runInDurableObject(stub, async (_, state) => {
      const db = JSON.parse(state.storage.sql.exec<{json: string}>('SELECT json FROM database_state WHERE id = ?', 'primary').one().json);
      db.tables.database.rows[0]['秘密'] = 'hidden';
      db.tables['修改統計表'].rows.push({ '案件編號': '1', '修改次數': 2, '圖片連結': '[]', '秘密': 'hidden' });
      db.tables['客戶別'].rows.push({ '客戶別': 'test', 'NAS資料夾': '[]', '秘密': 'hidden' });
      state.storage.sql.exec('UPDATE database_state SET json = ? WHERE id = ?', JSON.stringify(db), 'primary');
    });
    const result = await api({ action: 'nasDatabase', serviceKey: 'test-nas-watcher-key' });
    expect(result).toMatchObject({ ok: true, revision: 7 });
    const db = result.database as { tables: Record<string, { rows: Record<string, unknown>[] }> };
    const allowed: Record<string, string[]> = { database: ['案件編號','狀態','設計負責人','客戶別','開始日期','專案名稱','項目細節','設計圖資料夾清單','設計圖資料夾連結','設計圖檔名關鍵字'], '修改統計表': ['案件編號','修改次數','待修改圖片','圖片連結','圖片更新時間','建立日期'], '客戶別': ['客戶別','NAS資料夾'] };
    expect(Object.keys(db.tables).sort()).toEqual(Object.keys(allowed).sort());
    for (const [name, table] of Object.entries(db.tables)) for (const row of table.rows) expect(Object.keys(row).every(key => allowed[name].includes(key))).toBe(true);
    expect(db.tables['修改統計表'].rows[0]).toMatchObject({ '案件編號': '1', '圖片連結': '[]' });
  });

  it('福利品：兌換制上架後列表仍是兌換制（不會變成競標）', async () => {
    const boss = await seedSession('boss.auction@emctaipei.test', 'Boss');
    await seedAccountPermission('boss.auction@emctaipei.test', '管理者', ['database.manage']);
    const saved = await api({ action: 'auctionAdminSave', mode: 'redeem', title: '咖啡券', stock: 5, cost: 0, publish: true, confirmed: true }, boss);
    expect(saved).toMatchObject({ ok: true, status: 'live' });
    const list = await api({ action: 'auctionAdminList' }, boss) as { items: Array<Record<string, unknown>> };
    expect(list.items.find(i => i.title === '咖啡券')).toMatchObject({ mode: 'redeem', stock: 5, status: 'live', phase: 'open' });
  });

  it('福利品：沒登入也能瀏覽列表，但不能出價', async () => {
    const guest = await api({ action: 'auctionList' }) as { ok: boolean; guest?: boolean; items: unknown[] };
    expect(guest).toMatchObject({ ok: true, guest: true });
    expect(await api({ action: 'auctionBid', itemId: 'x' })).toMatchObject({ ok: false });
  });

  it('福利品：密碼組只能用在福利品，管理者組可進後台、一般組不行', async () => {
    const boss = await seedSession('boss.pass@emctaipei.test', 'Boss');
    await seedAccountPermission('boss.pass@emctaipei.test', '管理者', ['database.manage']);
    expect(await api({ action: 'auctionPassSave', name: '展示管理', level: 'admin', password: 'demo-admin-1' }, boss)).toMatchObject({ ok: true });
    expect(await api({ action: 'auctionPassSave', name: '展示同仁', level: 'user', password: 'demo-user-1' }, boss)).toMatchObject({ ok: true });
    expect(await api({ action: 'auctionPassLogin', password: 'wrong-pass' })).toMatchObject({ ok: false });
    const adm = await api({ action: 'auctionPassLogin', password: 'demo-admin-1' }) as { ok: boolean; token: string };
    expect(adm.ok).toBe(true);
    expect(await api({ action: 'auctionAdminList' }, adm.token)).toMatchObject({ ok: true });
    const usr = await api({ action: 'auctionPassLogin', password: 'demo-user-1' }) as { token: string };
    expect(await api({ action: 'auctionAdminList' }, usr.token)).toMatchObject({ ok: false });
    expect(await api({ action: 'auctionList' }, usr.token)).toMatchObject({ ok: true });
    expect(await api({ action: 'sessionDatabase' }, adm.token)).toMatchObject({ ok: false });   // 不能拿去讀主站資料
  });
});

describe('ERP 串接', () => {
  const base = {
    case_no: '27010001', updated_at: '2027-01-05T02:30:00.000Z', client: '新品牌', project_name: 'ERP 案',
    owner: { name: '王小明', email: 'pm@example.com' }, design_type: null, stage: '新製', quantity: 3,
    start_date: '2027-01-05', end_date: '2027-01-12', due_time: '15:00', new_project: false, designer_email: 'designer@emctaipei.com',
    platforms: ['Line'], erp_project: 'P2027-001-新品上市', refs: { brief: { note: '簡報', url: '' } }, note: '', cancelled: false, cancel_reason: '', mail_message_id: null
  };
  const send = async (cases: unknown[], key = 'test-erp-api-key') => {
    const response = await SELF.fetch('https://worker.test/api/erp/cases', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ cases }) });
    return { status: response.status, body: await response.json() as { results?: Array<Record<string, any>> } };
  };
  const stub = () => env.DATABASE_COORDINATOR.getByName('primary') as DurableObjectStub<DatabaseCoordinator>;

  beforeEach(async () => {
    await runInDurableObject(stub(), async (_instance, state) => {
      const row = state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state').one();
      const database = JSON.parse(row.json) as DatabaseSnapshot;
      database.tables['設定'].rows.push({ '名字': 'Anna', '組別': '平面', '帳號': 'designer@emctaipei.com', '新專案輪值': '1', '設計師顯示': 'v' });
      database.tables['設定'].rows.push({ '名字': 'Leona', '組別': '平面', '帳號': 'leona@emctaipei.com', '新專案輪值': '2', '設計師顯示': 'v' });
      database.tables['加權計分標準'].rows.push({ '設計種類': '平面', '階段': '新製', '項目細節': '貼文', '權重': '1' });
      state.storage.sql.exec('UPDATE database_state SET json = ?', JSON.stringify(database));
    });
    vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
      const url = String(input);
      if (url === 'https://erp.test/hook') return new Response('');
      if (url.endsWith('/contents/backend/data/db.json')) return Response.json({ content: { sha: `erp-${crypto.randomUUID()}` }, commit: { sha: 'erp-commit' } });
      throw new Error(`unexpected fetch: ${url}`);
    });
  });

  it('整批匯入的舊案件：啟用時不補送，之後有變動才通知', async () => {
    const setStatus = (status: string) => runInDurableObject(stub(), async (_instance, state) => {
      const database = JSON.parse(state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state').one().json) as DatabaseSnapshot;
      const rows = database.tables.database.rows;
      const row = rows.find(item => item['案件編號'] === '26120001');
      if (row) row['狀態'] = status; else rows.push({ '案件編號': '26120001', '狀態': status });
      state.storage.sql.exec('UPDATE database_state SET json = ?', JSON.stringify(database));
    });
    const sync = () => runInDurableObject(stub(), instance => instance.runErpSync());
    await setStatus('過稿中');
    expect((await sync()).sent).toBe(0);
    await setStatus('已完成');
    expect((await sync()).sent).toBe(1);
    expect((await sync()).sent).toBe(0);
  });

  it('金鑰錯誤回 401，空陣列回 400', async () => {
    expect((await send([base], 'wrong')).status).toBe(401);
    expect((await send([])).status).toBe(400);
  });

  it('建立、重送、更新、舊資料忽略、取消；單筆錯誤不影響其他筆', async () => {
    const first = await send([base, { ...base, case_no: '27010002', stage: '新制' }]);
    expect(first.body.results).toMatchObject([
      { case_no: '27010001', status: 'created', designer: { name: 'Anna', email: 'designer@emctaipei.com' } },
      { case_no: '27010002', status: 'error', error: { code: 'INVALID_STAGE' } }
    ]);
    expect((await send([base])).body.results).toMatchObject([{ status: 'updated' }]);
    expect((await send([{ ...base, updated_at: '2027-01-01T00:00:00.000Z', project_name: '舊的' }])).body.results).toMatchObject([{ status: 'ignored' }]);
    await send([{ ...base, updated_at: '2027-01-06T00:00:00.000Z', designer_email: 'leona@emctaipei.com', cancelled: true, mail_message_id: '<a@mail.gmail.com>' }]);
    await send([{ ...base, updated_at: '2027-01-07T00:00:00.000Z' }]);
    await runInDurableObject(stub(), async (_instance, state) => {
      const database = JSON.parse(state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state').one().json) as DatabaseSnapshot;
      const rows = database.tables.database.rows.filter(row => row['案件編號'] === '27010001');
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ '專案名稱': 'ERP 案', '設計負責人': 'Anna', '狀態': '暫停中', 'ERP信件代碼': '<a@mail.gmail.com>', '專案編號-名稱': 'P2027-001-新品上市', '使用平台': 'Line', '設計種類': '平面' });
      expect(database.tables['客戶別'].rows.some(row => row['客戶別'] === '新品牌')).toBe(true);
    });
  });

  it('新專案指定設計師會移到輪值最後，查詢看得到順序', async () => {
    const project = { ...base, new_project: true, design_type: '平面', designer_email: 'leona@emctaipei.com' };
    expect((await send([project])).body.results).toMatchObject([{ status: 'created', designer: { name: 'Leona' } }]);
    await send([project]);
    const response = await SELF.fetch('https://worker.test/api/erp/rotation', { headers: { Authorization: 'Bearer test-erp-api-key' } });
    expect(await response.json()).toMatchObject({ rotation: { '平面': { next: { name: 'Anna' }, order: [{ name: 'Anna' }, { name: 'Leona' }] } } });
    expect((await send([{ ...project, case_no: '27010002', design_type: '影音' }])).body.results).toMatchObject([{ status: 'error' }]);
  });

  it('沒有公司信箱的帳號不進 ERP 輪值', async () => {
    await runInDurableObject(stub(), async (_instance, state) => {
      const database = JSON.parse(state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state').one().json) as DatabaseSnapshot;
      database.tables['設定'].rows.push({ '名字': '測試組帳號', '組別': '平面', '帳號': 'local:abc', '新專案輪值': '0', '設計師顯示': 'v' });
      state.storage.sql.exec('UPDATE database_state SET json = ?', JSON.stringify(database));
    });
    const project = { ...base, new_project: true, design_type: '平面', designer_email: null };
    expect((await send([project])).body.results).toMatchObject([{ status: 'created', designer: { name: 'Anna' } }]);
    expect((await send([{ ...project, case_no: '27010002' }])).body.results).toMatchObject([{ designer: { name: 'Leona' } }]);
  });

  it('加權分數變動也會通知，包含已完成的案件', async () => {
    await send([base]);
    const setRow = (patch: Record<string, string>) => runInDurableObject(stub(), async (_instance, state) => {
      const database = JSON.parse(state.storage.sql.exec<{ json: string }>('SELECT json FROM database_state').one().json) as DatabaseSnapshot;
      Object.assign(database.tables.database.rows.find(row => row['案件編號'] === '27010001')!, patch);
      state.storage.sql.exec('UPDATE database_state SET json = ?', JSON.stringify(database));
    });
    const sync = () => runInDurableObject(stub(), instance => instance.runErpSync());
    await setRow({ '狀態': '已完成', '加權': '3' });
    expect(await sync()).toMatchObject({ sent: 1 });
    await setRow({ '加權': '5' });
    expect(await sync()).toMatchObject({ sent: 1 });
    await setRow({ '設計負責人': 'Leona' });
    expect(await sync()).toMatchObject({ sent: 1 });
    expect(await sync()).toMatchObject({ sent: 0 });
  });

  it('狀態有變動才通知 ERP，且只通知一次', async () => {
    await send([base]);
    const sync = () => runInDurableObject(stub(), instance => instance.runErpSync());
    expect(await sync()).toMatchObject({ sent: 0, failed: 0 });
    await send([{ ...base, updated_at: '2027-01-06T00:00:00.000Z', cancelled: true }]);
    expect(await sync()).toMatchObject({ sent: 1, failed: 0 });
    expect(await sync()).toMatchObject({ sent: 0, failed: 0 });
  });

  it('原有案件的編號不能被覆蓋', async () => {
    expect((await send([{ ...base, case_no: '26080001' }])).body.results).toMatchObject([{ status: 'error', error: { code: 'INVALID_FIELD' } }]);
  });

  it('新專案同一批指定同一位設計師，重送不再前進輪值', async () => {
    const project = { ...base, new_project: true, design_type: '平面', designer_email: null };
    const batch = [project, { ...project, case_no: '27010002' }];
    const names = async (cases: unknown[]) => (await send(cases)).body.results!.map(item => item.designer.name);
    expect(await names(batch)).toEqual(['Anna', 'Anna']);
    expect(await names(batch)).toEqual(['Anna', 'Anna']);
    expect(await names([{ ...project, case_no: '27010003' }])).toEqual(['Leona']);
  });
});
