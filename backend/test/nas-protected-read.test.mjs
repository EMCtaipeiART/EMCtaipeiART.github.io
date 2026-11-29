import test from 'node:test';
import assert from 'node:assert/strict';
import * as lib from '../../scripts/nas_design_image_lib.mjs';

const config = { dbJsonUrl: 'https://pages.test/db.json', workerApiUrl: 'https://worker.test/' };
const id = '26090136';
const row = { '案件編號': id, '狀態': '過稿中' };
const record = { '案件編號': id, '修改次數': 2, '圖片連結': '[]' };
const database = { schemaVersion: 1, revision: 3, updatedAt: '2026-11-29', tables: { database: { rows: [row] }, '修改統計表': { rows: [record] }, '客戶別': { rows: [] } } };
const ok = data => ({ ok: true, json: async () => data });

test('受保護讀取共用 20 秒快取，必要時強制更新', async () => {
  let calls = 0;
  const fetchImpl = async (url, init) => {
    calls++;
    assert.equal(url, config.workerApiUrl);
    assert.deepEqual(JSON.parse(init.body), { action: 'nasDatabase', serviceKey: 'key' });
    return ok({ ok: true, revision: 3, database });
  };
  const opts = { secrets: { serviceKey: 'key' }, fetchImpl };
  const [a, b] = await Promise.all([lib.fetchDatabaseWithCase(config, id, opts), lib.fetchDatabaseWithCase(config, '26090137', opts)]);
  assert.deepEqual(a, database);
  assert.deepEqual(b, database);
  assert.deepEqual(await lib.fetchWorkerModificationRecords(config, id, opts), [record]);
  assert.equal(calls, 1);
  await lib.fetchDatabaseWithCase(config, id, { ...opts, force: true });
  assert.equal(calls, 2);
  const realNow = Date.now;
  try {
    const now = realNow();
    Date.now = () => now + 20_001;
    await lib.fetchDatabaseWithCase(config, id, opts);
    assert.equal(calls, 3);
  } finally { Date.now = realNow; }
});

test('失敗與無金鑰退回舊讀取，警告只出現一次且不含金鑰', async () => {
  const warnings = [];
  const original = console.warn;
  console.warn = message => warnings.push(message);
  const actions = [];
  let failure = 'network';
  const fetchImpl = async (url, init = {}) => {
    const action = init.body && JSON.parse(init.body).action;
    actions.push(action || 'pages');
    if (action === 'nasDatabase') {
      if (failure === 'network') throw new Error('secret-value');
      if (failure === 'http') return { ok: false };
      if (failure === 'not-ok') return ok({ ok: false });
      return ok({ ok: true, revision: 3, database: {} });
    }
    if (action === 'listModificationRecords') return ok({ ok: true, rows: [record] });
    return ok({ tables: { database: { rows: [row] }, '修改統計表': { rows: [] } } });
  };
  try {
    for (failure of ['network', 'http', 'not-ok', 'format']) {
      const data = await lib.fetchDatabaseWithCase(config, id, { secrets: { serviceKey: 'secret-value' }, fetchImpl });
      assert.deepEqual(data.tables['修改統計表'].rows, [record]);
    }
    actions.length = 0;
    await lib.fetchDatabaseWithCase(config, id, { fetchImpl });
    assert.deepEqual(actions.sort(), ['listModificationRecords', 'pages']);
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /退回/);
    assert.ok(!warnings[0].includes('secret-value'));
  } finally { console.warn = original; }
});
