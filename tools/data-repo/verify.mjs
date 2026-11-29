import { createHash } from 'node:crypto';
import { lstat, readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Compare only the two data trees. Never follow links or modify either tree.
export async function verify(source, destination) {
  async function inventory(root) {
    const files = new Map();
    async function visit(relative) {
      const path = join(root, relative);
      const stat = await lstat(path);
      if (stat.isSymbolicLink()) throw new Error(`Symbolic link is not supported: ${path}`);
      if (stat.isDirectory()) {
        for (const name of (await readdir(path)).sort()) await visit(`${relative}/${name}`);
      } else if (stat.isFile()) {
        files.set(relative, createHash('sha256').update(await readFile(path)).digest('hex'));
      } else throw new Error(`Unsupported file: ${path}`);
    }
    for (const name of ['backend/data', 'data']) await visit(name);
    const db = JSON.parse(await readFile(join(root, 'backend/data/db.json'), 'utf8'));
    if (!Object.hasOwn(db, 'revision')) throw new Error(`Missing database revision: ${root}`);
    return { files, revision: db.revision };
  }
  const [left, right] = await Promise.all([inventory(resolve(source)), inventory(resolve(destination))]);
  const differences = [];
  for (const name of [...new Set([...left.files.keys(), ...right.files.keys()])].sort()) {
    if (!left.files.has(name)) differences.push(`Only destination: ${name}`);
    else if (!right.files.has(name)) differences.push(`Only source: ${name}`);
    else if (left.files.get(name) !== right.files.get(name)) differences.push(`SHA-256 mismatch: ${name}`);
  }
  if (JSON.stringify(left.revision) !== JSON.stringify(right.revision)) differences.push('Database revision mismatch');
  return { ok: differences.length === 0, differences, sourceRevision: left.revision, destinationRevision: right.revision, fileCount: left.files.size };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 4) throw new Error('Usage: node tools/data-repo/verify.mjs <source> <destination>');
  const result = await verify(process.argv[2], process.argv[3]);
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}
