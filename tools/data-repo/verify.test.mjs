import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verify } from './verify.mjs';

test('compares names, hashes and database revisions', async () => {
  const root = await mkdtemp(join(tmpdir(), 'verify-data-'));
  try {
    const a = join(root, 'a'), b = join(root, 'b');
    for (const dir of [a, b]) {
      await mkdir(join(dir, 'backend/data'), { recursive: true });
      await mkdir(join(dir, 'data'), { recursive: true });
      await writeFile(join(dir, 'backend/data/db.json'), '{"revision":1}');
      await writeFile(join(dir, 'data/file.json'), 'same');
    }
    assert.equal((await verify(a, b)).ok, true);
    await writeFile(join(b, 'backend/data/db.json'), '{"revision":2}');
    await writeFile(join(b, 'data/extra.json'), 'extra');
    const result = await verify(a, b);
    assert.equal(result.ok, false);
    assert.ok(result.differences.includes('Database revision mismatch'));
    assert.ok(result.differences.includes('SHA-256 mismatch: backend/data/db.json'));
    assert.ok(result.differences.includes('Only destination: data/extra.json'));
    await rm(join(b, 'data/file.json'));
    assert.ok((await verify(a, b)).differences.includes('Only source: data/file.json'));
  } finally { await rm(root, { recursive: true, force: true }); }
});
