import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(new URL('../../site.js', import.meta.url), 'utf8');
const fn = name => source.match(new RegExp(`    function ${name}\\([^\\n]*\\{[\\s\\S]*?\\n    \\}`))[0];
const revisionDue = mods => new Function('mods', `
  const state={mods:new Map([['A',mods]])},parseDay=v=>{const t=Date.parse(String(v||'').replace(/\\//g,'-'));return Number.isNaN(t)?NaN:t};
  ${fn('revisionDue')}
  return status=>revisionDue({'案件編號':'A','狀態':status});
`)(mods);
const mod = (n, date, done = '') => ({ '修改次數': String(n), '修改日期': date, '確認修正日': done });

test('修改預計收到日：取最新未確認的一輪；已確認但仍修改中沿用最新一輪；已完成不顯示', () => {
  assert.equal(revisionDue([mod(1, '2026/12/01', 'x'), mod(2, '2026/12/09')])('修改中').round, 2);
  const confirmed = revisionDue([mod(1, '2026/12/01', 'x'), mod(2, '2026/12/09', 'x')]);
  assert.equal(confirmed('修改中').round, 2);
  assert.equal(confirmed('過稿中'), null);
  assert.equal(revisionDue([mod(1, '2026/12/09')])('已完成'), null);
  assert.equal(revisionDue([mod(0, '2026/12/09')])('修改中'), null);
});
