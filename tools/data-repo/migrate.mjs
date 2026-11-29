import { createHash } from 'node:crypto';
import { copyFile, lstat, mkdir, readdir, readFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export async function migrate(source, destination) {
  source = resolve(source); destination = resolve(destination);
  const rel = relative(source, destination);
  if (!rel || (!rel.startsWith('..' + sep) && rel !== '..' && !isAbsolute(rel))) throw new Error('Destination must be outside the source tree');
  async function copy(src, dst) {
    const stat = await lstat(src);
    if (stat.isSymbolicLink()) throw new Error(`Symbolic link is not supported: ${src}`);
    if (stat.isDirectory()) {
      await mkdir(dst, { recursive: true });
      for (const name of await readdir(src)) await copy(resolve(src, name), resolve(dst, name));
    } else if (stat.isFile()) {
      await mkdir(dirname(dst), { recursive: true });
      await copyFile(src, dst, fsConstants.COPYFILE_EXCL);
      const hash = b => createHash('sha256').update(b).digest('hex');
      if (hash(await readFile(src)) !== hash(await readFile(dst))) throw new Error(`SHA-256 mismatch: ${src}`);
    } else throw new Error(`Unsupported file: ${src}`);
  }
  for (const name of ['backend/data', 'data']) await copy(resolve(source, name), resolve(destination, name));
}
import { constants as fsConstants } from 'node:fs';
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3) throw new Error('Usage: node tools/data-repo/migrate.mjs <destination>');
  await migrate(resolve(dirname(fileURLToPath(import.meta.url)), '../..'), process.argv[2]);
  console.log('Copied and verified SHA-256.');
}
