import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveCaseFolderPath, resolveCaseFolders } from '../../scripts/nas_design_image_lib.mjs';

test('folder names with trailing spaces are still found after the stored path is trimmed', async t => {
  const root = await mkdtemp(join(tmpdir(), 'nas-spaces-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'client ', 'case (a) '), { recursive: true });
  const [folder] = resolveCaseFolders({ '設計圖資料夾連結': 'client /case (a) ' });
  assert.equal(resolveCaseFolderPath(root, folder.path), join(root, 'client ', 'case (a) '));
  assert.equal(resolveCaseFolderPath(root, 'client/case (a)'), join(root, 'client ', 'case (a) '));
  assert.equal(resolveCaseFolderPath(root, 'client/missing'), join(root, 'client', 'missing'));
  await mkdir(join(root, 'twin ')); await mkdir(join(root, ' twin'));
  assert.equal(resolveCaseFolderPath(root, 'twin'), join(root, 'twin'));
});
