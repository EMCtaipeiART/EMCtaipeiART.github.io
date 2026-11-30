import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { worksDataRoot } from '../../scripts/works_data_root.mjs';

test('works scripts require a data repository outside the code repository', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'works-data-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await assert.rejects(worksDataRoot([], {}), /沒有指定/);
  await assert.rejects(worksDataRoot(['--data'], {}), /沒有指定/);
  await assert.rejects(worksDataRoot(['--data', fileURLToPath(new URL('../..', import.meta.url))], {}), /公開的程式儲存庫/);
  await assert.rejects(worksDataRoot(['--data', dir], {}), /database_archive/);
  await mkdir(join(dir, 'data'));
  await writeFile(join(dir, 'data', 'database_archive.json'), '{"rows":[]}');
  assert.equal(await worksDataRoot(['--data', dir], {}), await realpath(dir));
  assert.equal(await worksDataRoot([], { DATA_ROOT: dir }), await realpath(dir));
});
