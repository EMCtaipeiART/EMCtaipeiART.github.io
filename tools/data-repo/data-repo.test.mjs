import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { migrate } from './migrate.mjs';
test('Pages template removes data and does not commit or push', async () => {
 const workflow = await readFile(new URL('./site-pages.yml', import.meta.url), 'utf8');
 assert.doesNotMatch(workflow, /\bgit\s+(?:commit|push)\b/i);
 assert.match(workflow, /rm\s+-rf\s+backend\/data\s+data\s+backups/);
 assert.ok(workflow.indexOf('rm -rf backend/data data backups') < workflow.indexOf('actions/upload-pages-artifact'));
 assert.match(workflow, /actions\/deploy-pages@v5/g);
});
test('copies and verifies data without overwriting', async () => {
 const root = await mkdtemp(join(tmpdir(), 'data-migration-'));
 try {
  const src = join(root, 'source'), dst = join(root, 'destination');
  await mkdir(join(src, 'backend/data'), { recursive: true }); await mkdir(join(src, 'data'), { recursive: true });
  await writeFile(join(src, 'backend/data/db.json'), 'database'); await writeFile(join(src, 'data/archive.json'), 'archive');
  await migrate(src, dst);
  assert.equal(await readFile(join(dst, 'backend/data/db.json'), 'utf8'), 'database');
  assert.equal(await readFile(join(dst, 'data/archive.json'), 'utf8'), 'archive');
  await assert.rejects(migrate(src, dst)); await assert.rejects(migrate(src, join(src, 'nested')));
 } finally { await rm(root, { recursive: true, force: true }); }
});
test('DATA_ROOT redirects all three scripts', async () => {
 const root = await mkdtemp(join(tmpdir(), 'data-root-'));
 try {
  await mkdir(join(root, 'backend/data'), { recursive: true }); await mkdir(join(root, 'data'), { recursive: true });
  const schema = await import('../../backend/schema.mjs');
  await writeFile(join(root, 'backend/data/db.json'), JSON.stringify(schema.emptyDatabase()));
  await writeFile(join(root, 'data/database_archive.json'), JSON.stringify({ rows: [], columns: [] }));
  for (const script of ['recalculate_database_weights.mjs', 'archive_old_cases.mjs', 'generate_database_archive_snapshot.mjs']) {
   const result = spawnSync(process.execPath, [resolve('scripts', script)], { env: { ...process.env, DATA_ROOT: root }, encoding: 'utf8' });
   assert.equal(result.status, 0, result.stderr);
  }
  assert.ok(JSON.parse(await readFile(join(root, 'data/database_archive.json'), 'utf8')).rows);
 } finally { await rm(root, { recursive: true, force: true }); }
});
