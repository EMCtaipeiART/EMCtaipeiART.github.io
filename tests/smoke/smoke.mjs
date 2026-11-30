/**
 * 瀏覽器煙霧測試：用真的 Chrome 開首頁，模擬登入，逐一打開主要頁面，
 * 任何一頁出現程式錯誤（頁面例外、console error）或畫面是空的就判定失敗。
 * 後端 API 一律用假資料回應，不會碰到正式資料庫；案件資料由模擬後端提供。
 *
 * 執行：npm run smoke（需要本機有 Chrome；可用 CHROME_PATH 指定）
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };

function findChrome() {
  const list = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  const found = list.find(p => p && fs.existsSync(p));
  if (!found) throw new Error('找不到 Chrome，請設定環境變數 CHROME_PATH');
  return found;
}

const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
  const file = path.join(root, rel);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const fixture = JSON.parse(fs.readFileSync(path.join(root, 'tests/fixtures/database.json'), 'utf8'));
const calls = [];
const apiReply = (body) => {
  let action = '', payload = {};
  try { payload = JSON.parse(body || '{}'); action = payload.action || ''; } catch { /* ignore */ }
  calls.push(payload);
  if (!['login', 'verifyToken'].includes(action) && payload.editorToken !== 'smoke-token') return { ok: false, reason: 'TOKEN_EXPIRED' };
  const ok = (extra = {}) => {
    if (action === 'login') extra.settings.department = '\u8a2d\u8a08\u90e8';
    if (action === 'verifyToken') extra.access.capabilities.push('request.status');
    return { ok: true, action, ...extra };
  };
  switch (action) {
    case 'login': return ok({ token: 'smoke-token', user: 'Machi', account: 'machi.chen@emctaipei.com', settings: { group: '管理者' } });
    case 'verifyToken': return ok({ account: 'machi.chen@emctaipei.com', access: { role: '管理者', status: '啟用', pages: ['request','dashboard','archive','database_admin','media_admin','avatar_upload'], capabilities: [] } });
    case 'sessionDatabase': return payload.since ? ok({ unchanged: true }) : ok({ database: fixture });
    case 'sessionDataFile': return ok({ data: payload.file === 'designer_levels' ? { scores: {} } : payload.file.startsWith('works/') ? { works: [] } : { rows: [] } });
    case 'getAssignments': return ok({ items: [
      { id: 'a1', designer: 'Machi', client: 'DJI', team: 'Odin/Allen', monthly: '社群 ｜ 4-6 篇起/月', note: '', sort: 10 },
      { id: 'a2', designer: 'Anna', client: 'Epson', team: '', monthly: '', note: '', sort: 20 }
    ] });
    case 'getNotebook': return ok({ items: [{ id: 'n1', category: '測試', section: '', title: '測試卡片', fields: [{ label: '帳號', value: 'x', secret: false }, { label: '密碼', value: 'p', secret: true }], sort: 10, updatedAt: 0, updatedBy: '' }], categoryOrder: [] });
    case 'designCalendar': return ok({ events: [], leaves: [], holidays: [] });
    case 'getDutyOverrides': return ok({ overrides: {} });
    default: return ok();
  }
};

// GitHub 的 runner 偶爾會讓 Chrome 起不來（2026-10-27 04:08 那次：等不到 WS endpoint，30 秒逾時），那跟網站本身無關。
// 所以啟動給長一點的逾時、多帶幾個適合容器的參數，失敗就重試最多 3 次，真的起不來才算失敗。
async function launchBrowser() {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      return await puppeteer.launch({
        executablePath: findChrome(), headless: true, timeout: 90000,
        args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-setuid-sandbox', '--no-first-run', '--no-default-browser-check']
      });
    } catch (error) {
      lastError = error;
      console.warn(`Chrome 啟動失敗（第 ${attempt} 次）：${error.message}`);
      await new Promise(resolve => setTimeout(resolve, 3000 * attempt));
    }
  }
  throw lastError;
}
const browser = await launchBrowser();
const failures = [];
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
let current = '開啟首頁';
page.on('pageerror', err => failures.push(`[${current}] 頁面例外：${err.message}`));
page.on('console', msg => {
  if (msg.type() !== 'error') return;
  const text = msg.text();
  if (/Failed to load resource|net::ERR|favicon|WebSocket connection/i.test(text)) return;
  failures.push(`[${current}] console.error：${text.slice(0, 200)}`);
});
await page.evaluateOnNewDocument(() => { delete window.WebSocket; });
await page.setRequestInterception(true);
page.on('request', req => {
  const url = req.url();
  if (url.startsWith(base)) { if (/\/(?:backend\/data\/db|data\/.*)\.json(?:\?|$)/.test(url)) { failures.push('[資料] 頁面讀取靜態 JSON：' + url); req.abort(); } else req.continue(); return; }
  if (/machi-design-api\.machi-chen\.workers\.dev/.test(url)) {
    if (req.method() === 'OPTIONS') { req.respond({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' } }); return; }
    req.respond({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(apiReply(req.postData())) });
    return;
  }
  req.respond({ status: 200, contentType: /\.css|fonts\.googleapis/.test(url) ? 'text/css' : 'text/plain', headers: { 'Access-Control-Allow-Origin': '*' }, body: '' });
});
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const checks = [
  { name: '首頁', selector: null, expect: '最新' },
  { name: '專案', selector: '[data-nav="projects"]', expect: '' },
  { name: '行事曆', selector: '[data-ext="calendar"]', expect: '行事曆' },
  { name: '專案分配', selector: '[data-ext="assign"]', expect: '專案分配' },
  { name: '記事本', selector: '[data-ext="notes"]', expect: '記事本' },
  { name: '作品牆', selector: '[data-ext="wall"]', expect: '作品牆' },
  { name: '回到首頁', selector: '[data-nav="board"]', expect: '' }
];

try {
  await page.goto(`${base}/index.html`, { waitUntil: 'domcontentloaded' });
  await sleep(2000);
  const guest = await page.evaluate(() => ({ text: document.querySelector('#stage')?.innerText || '', team: document.querySelector('#team')?.innerText || '', splash: Boolean(document.querySelector('#emcSplash')) }));
  if (!guest.text.includes('請先登入才能查看') || guest.team || guest.splash || calls.length) failures.push('[未登入] 畫面、載入動畫或資料請求不符合預期：' + JSON.stringify({ guest, calls }));
  await page.click('[data-lp="toggle"]');
  await page.type('#pwForm input', 'test');
  await page.click('#pwForm button');
  await sleep(2500);
  if (!calls.some(c => c.action === 'sessionDatabase' && c.editorToken === 'smoke-token')) failures.push('[登入] 沒有使用 token 讀取資料庫');
  for (const check of checks) {
    current = check.name;
    if (check.selector) {
      const clicked = await page.evaluate(sel => { const el = document.querySelector(sel); if (!el) return false; el.click(); return true; }, check.selector);
      if (!clicked) { failures.push(`[${check.name}] 找不到入口按鈕 ${check.selector}`); continue; }
      await sleep(1800);
    }
    const info = await page.evaluate(() => ({ stage: (document.getElementById('stage') || {}).innerText || '', len: (document.getElementById('stage') || {}).innerHTML?.length || 0, team: document.getElementById('team')?.children.length || 0 }));
    if (check.name === '首頁' && info.team < 1) failures.push('[首頁] 設計師頭像沒有顯示');
    if (check.name === '首頁') {
      const hero = await page.evaluate(async () => {
        const btn = document.getElementById('heroEdit'); if (!btn || getComputedStyle(btn).display === 'none') return { error: '管理者看不到「編輯背景」按鈕' };
        const before = document.documentElement.style.getPropertyValue('--hero-b') + '|' + (document.documentElement.getAttribute('data-hero-fest') || '');
        btn.click(); await new Promise(r => setTimeout(r, 300));
        const modal = document.getElementById('heroModal'); if (!modal) return { error: '編輯背景視窗沒有打開' };
        const hasAuto = Boolean(modal.querySelector('input[name=hbMode]'));
        const manual = modal.querySelector('input[name=hbMode][value=manual]'); manual.checked = true; manual.dispatchEvent(new Event('change', { bubbles: true }));
        modal.querySelector('.hb-chip[data-fest="xmas"]').click();
        const manualPreview = document.documentElement.getAttribute('data-hero-fest');
        modal.querySelector('[data-hb-act="cancel"]').click();
        const after = document.documentElement.style.getPropertyValue('--hero-b') + '|' + (document.documentElement.getAttribute('data-hero-fest') || '');
        return { hasAuto, manualPreview, same: before === after, closed: !document.getElementById('heroModal') };
      });
      if (hero.error) failures.push('[首頁] ' + hero.error);
      else if (!hero.hasAuto || hero.manualPreview !== 'xmas' || !hero.same || !hero.closed) failures.push('[首頁] 編輯背景的開啟／取消不正常：' + JSON.stringify(hero));
    }
    if (check.expect && check.name !== '首頁' && !info.stage.includes(check.expect)) failures.push(`[${check.name}] 畫面沒有出現「${check.expect}」`);
    if (info.len < 200 && check.name !== '首頁') failures.push(`[${check.name}] 畫面是空的`);
  }
  current = '登出';
  await page.evaluate(() => document.querySelector('[data-login="toggle"]').click());
  await sleep(300);
  await page.evaluate(() => { const button = document.querySelector('[data-login="logout"]'); if (!button) throw new Error('找不到登出按鈕：' + document.querySelector('#railLogin')?.innerText); button.click(); });
  await sleep(500);
  const loggedOut = await page.evaluate(() => ({ text: document.querySelector('#stage')?.innerText || '', team: document.querySelector('#team')?.innerText || '', rows: window.__v5.rows.length, token: localStorage.getItem('designRequestEditorToken'), cache: localStorage.getItem('v5Levels') }));
  if (!loggedOut.text.includes('請先登入才能查看') || loggedOut.team || loggedOut.rows || loggedOut.token || loggedOut.cache) failures.push('[登出] 資料未清除：' + JSON.stringify(loggedOut));
} catch (error) {
  failures.push(`[${current}] 測試執行失敗：${error.message}`);
}

await browser.close();
server.close();
if (failures.length) {
  console.error(`煙霧測試失敗（${failures.length}）：\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log(`煙霧測試通過：${checks.map(c => c.name).join('、')}`);
