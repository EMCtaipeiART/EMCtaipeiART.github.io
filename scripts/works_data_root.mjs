// 作品索引腳本共用：案件資料在私有儲存庫 emc-design-data 的本機複本，不讀也不寫公開儲存庫的 data/。
// 指定方式：--data <路徑> 或環境變數 DATA_ROOT。沒指定就停下來，避免拿到切換前的舊資料。
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const codeRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOW_TO = [
  '先取得私有資料儲存庫（放在本專案資料夾外面），已有的話先 git pull：',
  '  gh repo clone EMCtaipeiART/emc-design-data ~/emc-design-data',
  '再加上 --data ~/emc-design-data（或設定環境變數 DATA_ROOT）。'
].join('\n');

export async function worksDataRoot(args = process.argv.slice(2), env = process.env) {
  const i = args.indexOf('--data');
  const value = i >= 0 ? args[i + 1] : env.DATA_ROOT;
  if (!value || value.startsWith('--')) throw new Error(`沒有指定私有資料儲存庫的位置。\n${HOW_TO}`);
  const root = await fs.realpath(path.resolve(value)).catch(() => { throw new Error(`找不到資料夾：${value}\n${HOW_TO}`); });
  const relative = path.relative(await fs.realpath(codeRoot), root);
  if (!relative || (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative))) {
    throw new Error(`資料位置不能在公開的程式儲存庫裡面：${root}\n${HOW_TO}`);
  }
  await fs.access(path.join(root, 'data', 'database_archive.json')).catch(() => { throw new Error(`${root} 裡沒有 data/database_archive.json。\n${HOW_TO}`); });
  return root;
}
