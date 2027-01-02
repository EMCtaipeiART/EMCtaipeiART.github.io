// 從程式產生 heads/CHARACTERS.md（26 個角色的完整資料）。改過角色、招式、數值或圖檔後重跑：node heads/tools/char-doc.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const L = await import(path.join(DIR, 'logic.js'));
const read = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const src = Object.fromEntries(['logic.js', 'game.js', 'acts.js', 'main.js', 'chars.js'].map(f => [f, read(f).split('\n')]));
const at = (file, test) => { const i = src[file].findIndex(l => test.test(l)); return i < 0 ? '' : `[${file}:${i + 1}](${file}#L${i + 1})`; };
const has = f => fs.existsSync(path.join(DIR, f));
const file = f => (has(f) ? `[${f.replace(/^\.\.\//, '')}](${encodeURI(f)})` : '無');
const table = name => { const s = src['main.js'].join('\n'), i = s.indexOf(`const ${name} = {`); return new Function(`return ${s.slice(s.indexOf('{', i), s.indexOf('};', i) + 1)}`)(); };
const CUT = table('CUT'), FRONT = table('FRONT');
const acts = Object.fromEntries([...src['acts.js'].find(l => l.startsWith('export const ACTS')).split('= {')[1].matchAll(/(\w+): (\w+)/g)].map(m => [m[1], m[2]]));

const entry = (c, n) => {
  const s = c.skill, pal = L.PALS[c.id], cut = CUT[c.id];
  const lv = [1, 6, 10].map(v => `| Lv${v} | ${L.skillText(c.id, v)} | ${L.gaugeOf(c.id, v)} | \`${JSON.stringify(L.skillVal(c.id, v), (k, x) => (typeof x === 'number' ? Math.round(x * 1000) / 1000 : x))}\` |`);
  const impl = [acts[s.kind] ? `操作與動畫 ${at('acts.js', new RegExp(`^class ${acts[s.kind]}\\b`))}（class ${acts[s.kind]}）` : '', at('game.js', new RegExp(`case '${s.kind}'`)) && `結算 ${at('game.js', new RegExp(`case '${s.kind}'`))}`].filter(Boolean).join('、');
  return [
    `## ${n}. ${c.id}`, '',
    `- 分組：${c.group}　代表色：\`${c.color}\`${L.isGone(c.id) ? '　**已下架（離職名單預設值）**' : ''}`,
    `- 招式：**${s.name}**（${s.type}，kind＝\`${s.kind}\`）`,
    `- 資料定義：${at('logic.js', new RegExp(`id: '${c.id}'`))}`,
    `- 程式：${impl || '在 game.js 搜尋 kind 名稱'}`,
    cut ? `- 開場特寫參數（main.js 的 \`CUT\`／\`FRONT\`）：主色 \`${cut[0]}\`、副色 \`${cut[1]}\`、進場 \`${cut[2]}\`、底紋 \`${cut[3]}\`、粒子 \`${cut[4]}\`、前景起點 ${FRONT[c.id] ?? .72}` : '',
    `- 圖檔：玩偶大頭 ${file(`plush/${c.id}.webp`)}、開場逐格特效 ${file(`fx/cut/${c.id}.webp`)}、人物頭像 ${file(`who/${c.id}.webp`)}、元宇宙造型圖集 ${file(c.img || `../pixel-plaza/sprites-hd/${c.id}.webp`)}`,
    pal ? `- 寵物夥伴（第 ${pal.no} 號，${at('logic.js', new RegExp(`^  ${c.id}: \\{ no:`))}、行為在 [pal.js](pal.js)）：定位「${pal.role}」、動作「${pal.act}」、剋 ${pal.vs.map(v => `\`${v}\``).join(' ')}；基本：${pal.text[0]}；Lv3：${pal.text[1]}。頭像 ${file(`ui/pal-${pal.no}.webp`)}，動作圖 ${file('fx/pals.webp')}` : '',
    '', '| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |', '| --- | --- | --- | --- |', ...lv, ''
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');
};

const ghost = [
  `## ${L.CHARS.length + 1}. ${L.GHOST}`, '',
  '- 不是可以抽到或當主角的角色：盤面上人數不夠時拿來補位的頭，也是沒有圖時的預設頭像。沒有招式與數值。',
  `- 定義：${at('logic.js', /export const GHOST/)}；用法：${at('chars.js', /const f = faces\[t\] \|\|/)}（透明人、透明人2…用同一張圖、不同外框色）`,
  `- 圖檔：玩偶大頭 ${file(`plush/${L.GHOST}.webp`)}、人物頭像 ${file(`who/${L.GHOST}.webp`)}、元宇宙造型圖集 ${file(`../pixel-plaza/sprites-hd/${L.GHOST}.webp`)}`, ''
].join('\n');

const head = `# 頭頭是道：${L.CHARS.length + 1} 個角色完整資料

這份檔案由 \`node heads/tools/char-doc.mjs\` 從程式產生，**不要直接改這裡**：改下面指到的程式或圖檔，再重跑一次。
遊戲：https://emc-art.com/heads/　整體說明見 [README.md](README.md)，招式設計原意見 [SKILLS-V2.md](SKILLS-V2.md)（舊企劃，實際以程式為準）。

## 修改前必讀
- 數值與招式文字在 [logic.js](logic.js) 的 \`CHARS\`；Lv1→Lv10 的成長用 \`L／Li／G\` 三個函式（檔案開頭有說明）。
- 招式操作與動畫在 [acts.js](acts.js)（\`ACTS\` 對照 kind → class），盤面效果在 [game.js](game.js)。
- 改完跑 \`node heads/test.mjs\`（含技能平衡模擬）；地獄難度的血量以真人結算畫面為準，不要只看模擬。
- 改了 js／css／圖檔要把引用處的 \`?v=\` 版本號加一（同一個模組各處版本要一致），否則手機會讀到舊檔。
- 介面風格：按鈕與面板是立體胖圓、深綠／淺綠、主按鈕黃色；零件用生圖，不要用 CSS 硬畫，不要緞帶與彩帶罐頭特效。
- 修改後在根目錄 \`MAINTENANCE_LOG.md\` 檔尾記一段；不要發公告、標題不加【同仁】。
- 生圖、配樂會花點數，先取得使用者同意。

## 角色索引
| # | 角色 | 分組 | 招式 | 類型 |
| --- | --- | --- | --- | --- |
${L.CHARS.map((c, i) => `| ${i + 1} | ${c.id} | ${c.group} | ${c.skill.name} | ${c.skill.type} |`).join('\n')}
| ${L.CHARS.length + 1} | ${L.GHOST} | 補位 | — | — |

## 共用規則
- 清單以外、自己做好角色的新同事會自動加入（${at('logic.js', /export function addPeople/)}），招式從五種入門招式依名字固定分配：${L.NEW_SKILLS.map(s => `${s.name}（${s.type}）`).join('、')}。
- 技能最高 Lv${L.SKILL_MAX}、角色等級最高 Lv${L.LEVEL_MAX}；寵物親密度門檻 ${L.BOND.join('／')}。
- 合體技依主角招式類型加成：${Object.entries(L.DUO_TEXT).map(([k, v]) => `${k}＝${v}`).join('、')}。
- 離職下架名單來自元宇宙管理者工具，程式裡的預設值只是連不上時用。
`;

const out = [head, ...L.CHARS.map((c, i) => entry(c, i + 1)), ghost].join('\n');
fs.writeFileSync(path.join(DIR, 'CHARACTERS.md'), out);
console.log('角色', L.CHARS.length + 1, '行數', out.split('\n').length, '缺檔', (out.match(/ 無(?=[、，\n])/g) || []).length);
