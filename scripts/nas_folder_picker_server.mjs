#!/usr/bin/env node
/**
 * NAS 資料夾選擇器伺服器
 *
 * 用途：常駐在一台連得到公司內網 NAS 的機器上（例如跑
 * nas_design_image_watcher.mjs 的同一台 Mac），提供一個網頁＋API，
 * 讓設計師在前台「過稿中」彈出視窗時可以用滑鼠瀏覽 NAS 資料夾樹狀結構、
 * 點選要追蹤的資料夾，取代手動輸入/貼上路徑。
 *
 * 選好資料夾、按下「選擇這個資料夾並備份」的當下，這支伺服器會立即用
 * nas_design_image_lib.mjs（跟 nas_design_image_watcher.mjs 共用的同一份
 * 掃描/壓縮/上傳邏輯）跑一次「馬上備份」：把資料夾裡目前已經存在的圖片/
 * 影片直接上傳一次，不用等背景監控程式下一輪輪詢（5-10 分鐘）才處理。
 * 之後案件維持過稿中期間，同一個資料夾如果又有新圖，就交給背景監控程式
 * 接手追蹤——兩支程式讀寫同一份狀態快取（sync-state.json），判斷「這個
 * 檔案處理過了沒」的邏輯完全一致，且都會搶同一把鎖（見
 * nas_design_image_lib.mjs 的 acquireLock），確保「使用者按下立即備份」
 * 跟「排程剛好也在跑同一個案件」不會同時各自上傳一次同樣的圖片。
 *
 * 另外還會依案件的「客戶別」猜一個預設瀏覽路徑（見 config.defaultBrowseRoot
 * ／resolveDefaultBrowsePath），開啟選擇器時直接跳到「執行中/<客戶別>」
 * 這一層，不用每次都從根目錄逐層點過去；猜不到或資料夾不存在時會 fallback
 * 到上一層，並保留完整的麵包屑，使用者仍然可以點回任何上層資料夾。
 *
 * 為什麼不是「網站直接呼叫這支 API」：
 *   正式站是 https://emctaipeiart.github.io，這支伺服器只在辦公室內網、
 *   沒有 HTTPS 憑證，瀏覽器的 Mixed Content 規則會直接擋掉「HTTPS 頁面
 *   用 fetch/XHR 呼叫 HTTP 網址」，內網 IP 也不例外，無法繞過。
 *   因此前台改成用 window.open() 開一個新分頁導到這支伺服器提供的網頁
 *   （屬於「導覽」，不受 Mixed Content 限制），使用者在這個新分頁裡選好
 *   資料夾後，用 postMessage 把選到的路徑丟回原本的分頁，由前台既有的
 *   updateCaseRow() 寫回案件資料庫，這支伺服器本身完全不需要知道任何
 *   案件資料庫的寫入邏輯或登入 token。
 *
 * 安全性說明：
 *   這支伺服器只做「列出 NAS 資料夾名稱」與「備份選定資料夾裡的圖片」這
 *   兩件事，不會把檔案內容回傳給瀏覽器。pickerToken 是一道輕量防護，擋掉
 *   同一個辦公室網路上隨手戳這支 API 的人；因為前台網頁本身是公開的
 *   GitHub Pages 網站，這個 token 會直接寫在 index.html 的原始碼裡，任何
 *   人都看得到——它擋不住看得到原始碼的人，真正的防線是「這支伺服器本來
 *   就連不到辦公室外」。不要把這個 token 當成真的機密。
 *
 * 執行環境限制：跟 nas_design_image_watcher.mjs 一樣，只能在連得到 NAS
 * 掛載點的機器上執行；「立即備份」用到的影片截圖／圖片壓縮一樣依賴 macOS
 * 內建的 qlmanage／sips，所以整支伺服器實質上也只能在 macOS 上執行「備份」
 * 這個功能（純瀏覽資料夾清單本身是跨平台的純 Node.js，不依賴這兩個指令）。
 *
 * 執行：
 *   node scripts/nas_folder_picker_server.mjs
 *   node scripts/nas_folder_picker_server.mjs --config 其他設定檔路徑.json
 *
 * 建議用 launchd 常駐執行（設計師隨時可能標記過稿中），見 README。
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as lib from './nas_design_image_lib.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PICKER_PORT = 8877;
const MAX_BODY_BYTES = 1024 * 1024; // 這支端點只收 { caseId, path }，1MB 綽綽有餘，避免被灌爆記憶體
const SERVER_STARTED_AT = Date.now(); // 每次行程啟動（含 launchd 重啟）都會重新賦值，前台狀態頁靠這個算「已執行多久」

function parseArgs(argv) {
  const args = { config: path.join(__dirname, 'nas_design_image_watcher.config.json') };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--config' && argv[i + 1]) {
      args.config = path.resolve(argv[i + 1]);
      i += 1;
    }
  }
  return args;
}

// 設計師自己電腦上的選擇器如果不是用 NAS 上的金鑰檔安裝（或裝到舊版），會自己產生一把 token，
// 跟前台寫死的那把對不起來。訊息直接告訴他們怎麼修，不用回頭問管理者。
const TOKEN_ERROR_MESSAGE = '缺少或錯誤的 token。如果這是你自己電腦上的選擇器，請重跑 NAS 上「設計管理／NAS自動備份安裝／安裝NAS自動備份.command」更新金鑰後再試一次。';

async function loadOrCreatePickerToken(secretsPath) {
  const secrets = (await lib.loadJsonFile(secretsPath, {})) || {};
  if (secrets.pickerToken) return secrets.pickerToken;
  const token = crypto.randomBytes(24).toString('hex');
  const next = { ...secrets, pickerToken: token };
  await fs.writeFile(secretsPath, JSON.stringify(next, null, 2), 'utf8');
  console.log(`[初次執行] 已產生 pickerToken 並存進 ${secretsPath}：${token}`);
  console.log('請把這個值填進 index.html 的 nasFolderPickerToken 常數（見 README）。');
  return token;
}

/**
 * 把使用者瀏覽的相對路徑（例如 "專案企劃部/執行中/Epson"）安全地接到
 * mountRoot 底下，並確認算出來的絕對路徑真的還在 mountRoot 範圍內，
 * 擋掉 "../../etc" 這類跳出掛載點的路徑穿越攻擊。
 */
function resolveSafeDir(mountRoot, relPath) {
  const cleanedSegments = String(relPath || '')
    .split(/[\\/]+/)
    .filter(segment => segment && segment !== '.' && segment !== '..');
  const resolved = path.join(mountRoot, ...cleanedSegments);
  const normalizedRoot = path.resolve(mountRoot);
  const normalizedResolved = path.resolve(resolved);
  if (normalizedResolved !== normalizedRoot && !normalizedResolved.startsWith(normalizedRoot + path.sep)) {
    throw new Error('路徑超出允許的掛載範圍');
  }
  return { absPath: normalizedResolved, relPath: cleanedSegments.join('/') };
}

async function listSubfolders(absPath) {
  let entries;
  try {
    entries = await fs.readdir(absPath, { withFileTypes: true });
  } catch (error) {
    throw new Error(`無法讀取資料夾：${error.code || error.message}`);
  }
  return entries
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.'))
    .map(entry => entry.name)
    .sort((a, b) => a.localeCompare(b, 'zh-Hant'));
}

async function dirExists(absPath) {
  try {
    const stat = await fs.stat(absPath);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

/**
 * 依案件的「客戶別」猜一個預設瀏覽路徑：從 config.defaultBrowseRoot（例如
 * "專案企劃部/執行中"）底下找同名（去頭尾空白、忽略英文大小寫）的子資料
 * 夾。三種結果：
 *   - matched=true：找到對應客戶資料夾，直接開到那一層
 *   - matched=false 但 baseOk=true：defaultBrowseRoot 存在，但沒有對到的
 *     客戶資料夾（案件沒填客戶別、或資料夾名稱兜不起來），開到 defaultBrowseRoot
 *   - baseOk=false：defaultBrowseRoot 本身不存在或沒設定，開到根目錄
 * 不管哪一種，回傳的都只是「初始瀏覽位置」，使用者仍然可以透過麵包屑點回
 * 任何上層資料夾，不會被鎖死在猜測結果裡。
 */
async function resolveDefaultBrowsePath(mountRoot, defaultBrowseRoot, client, aliases = {}) {
  const trimmedRoot = String(defaultBrowseRoot || '').trim();
  if (!trimmedRoot) return { relPath: '', matched: false, baseOk: false, note: '' };

  let baseDir;
  try {
    baseDir = resolveSafeDir(mountRoot, trimmedRoot);
  } catch {
    return { relPath: '', matched: false, baseOk: false, note: '設定的預設瀏覽路徑不合法，已開啟根目錄' };
  }
  if (!(await dirExists(baseDir.absPath))) {
    return { relPath: '', matched: false, baseOk: false, note: `找不到預設瀏覽路徑「${baseDir.relPath}」，已開啟根目錄` };
  }

  const trimmedClient = String(client || '').trim();
  if (!trimmedClient) {
    return { relPath: baseDir.relPath, matched: false, baseOk: true, note: '此案件尚未填客戶別，已開啟到上一層資料夾' };
  }

  let siblings;
  try {
    siblings = await listSubfolders(baseDir.absPath);
  } catch {
    return { relPath: baseDir.relPath, matched: false, baseOk: true, note: '讀取預設瀏覽路徑失敗，已開啟到上一層資料夾' };
  }
  const found = lib.resolveClientFolderName(siblings, trimmedClient, aliases);
  if (found.source === 'none-by-alias') {
    return { relPath: baseDir.relPath, matched: false, baseOk: true, note: `「${trimmedClient}」沒有固定的 NAS 資料夾，已開啟到上一層` };
  }
  const loose = found.folder;
  if (loose) {
    const matchedRel = baseDir.relPath ? `${baseDir.relPath}/${loose}` : loose;
    return { relPath: matchedRel, matched: true, baseOk: true, note: found.source === 'alias' ? `已依客戶對照開啟到「${loose}」資料夾` : `已自動開啟到「${loose}」資料夾` };
  }
  return { relPath: baseDir.relPath, matched: false, baseOk: true, note: `找不到「${trimmedClient}」對應的資料夾，已開啟到上一層` };
}

/**
 * 先看後台「客戶別」設定的 NAS 資料夾（可依專案名稱分子品牌）；指到的資料夾存在就直接開到那裡，
 * 沒設定或資料夾不存在，才退回原本「依客戶別名稱／對照猜」的做法。
 */
async function guessBrowsePath(mountRoot, config, dbData, meta) {
  const configured = lib.resolveCustomerNasFolder(dbData, meta?.client, meta?.project, meta?.details);
  if (configured) {
    try {
      const dir = resolveSafeDir(mountRoot, path.relative(mountRoot, lib.resolveCaseFolderPath(mountRoot, configured)));
      if (await dirExists(dir.absPath)) return { relPath: dir.relPath, matched: true, note: `已依「${meta.client}」的客戶設定開啟到指定資料夾` };
    } catch { /* 路徑不合法就退回原本的猜法 */ }
  }
  return resolveDefaultBrowsePath(mountRoot, config.defaultBrowseRoot, meta?.client || '', config.clientFolderAliases);
}

/**
 * 檔案清單用的小縮圖（macOS 內建 sips／qlmanage，跟爬蟲做預覽圖同一套工具）。
 * 以「路徑＋修改時間＋大小」當快取鍵存在系統暫存資料夾，同一個檔案只做一次；失敗回 null（頁面改顯示文字佔位）。
 */
async function makeThumbnail(absFile, kind) {
  const stat = await fs.stat(absFile);
  const key = crypto.createHash('md5').update(absFile + '|' + stat.mtimeMs + '|' + stat.size).digest('hex');
  const dir = path.join(os.tmpdir(), 'machi-picker-thumbs');
  await fs.mkdir(dir, { recursive: true });
  const out = path.join(dir, key + '.jpg');
  try {
    return await fs.readFile(out);
  } catch {
    // 還沒做過，往下產生
  }
  if (kind === 'video') {
    const tmp = path.join(dir, key + '-ql');
    await fs.mkdir(tmp, { recursive: true });
    spawnSync('qlmanage', ['-t', '-s', '240', '-o', tmp, absFile], { timeout: 20000 });
    const made = (await fs.readdir(tmp)).find(name => name.endsWith('.png'));
    if (!made) return null;
    const result = spawnSync('sips', ['-Z', '240', '-s', 'format', 'jpeg', path.join(tmp, made), '--out', out], { timeout: 15000 });
    await fs.rm(tmp, { recursive: true, force: true });
    if (result.status !== 0) return null;
  } else {
    const result = spawnSync('sips', ['-Z', '240', '-s', 'format', 'jpeg', '-s', 'formatOptions', '60', absFile, '--out', out], { timeout: 15000 });
    if (result.status !== 0) return null;
  }
  try {
    return await fs.readFile(out);
  } catch {
    return null;
  }
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('請求內容過大'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
      } catch {
        reject(new Error('請求內容不是合法的 JSON'));
      }
    });
    req.on('error', reject);
  });
}

/**
 * 使用者選定資料夾後的「立即備份」：跟 nas_design_image_watcher.mjs 的
 * main() 迴圈裡對單一案件做的事情完全一樣（掃描→算輪次→上傳），只是這裡
 * 只處理這一個案件、立刻執行一次，不等排程輪詢。就算案件不存在於資料庫、
 * 或上傳失敗，也不丟例外中斷——路徑本身是否有效已經在呼叫端驗證過，「登
 * 記路徑」跟「這次順便備份成不成功」是兩件事，備份失敗不該讓路徑登記跟著
 * 失敗（背景監控程式下一輪還會再試）。
 *
 * 讀寫 sync-state.json 這一段（loadState→scanProject→saveState→
 * uploadPendingRound→saveState）跟 nas_design_image_watcher.mjs 的排程
 * 掃描搶的是同一份狀態、同一把鎖（lib.acquireLockWithWait，鎖檔案路徑由
 * 同一個 stateFile 算出來）——2026-08-20 案件 26080103 曾經在使用者按下
 * 「立即備份」的同時，剛好排程也在跑同一個案件，兩邊各自讀到「還沒歸類」
 * 的舊狀態、各自上傳了一次同樣的圖片（見 nas_design_image_lib.mjs 開頭
 * acquireLock 的說明）。這裡用「等待幾秒重試」而不是像排程那樣「搶不到就
 * 直接跳過」，因為排程每分鐘只會佔用鎖幾秒到數十秒，使用者體感等一下比
 * 起無聲失敗、要等下一輪排程才補上更好；真的等到逾時仍搶不到鎖，就跟其
 * 他「這次沒有真的備份成功」的情況一樣優雅降級（不擋路徑登記本身）。
 *
 * 一個案件現在可以對應多個 NAS 資料夾（見 /api/confirm 的迴圈呼叫端）——
 * 這支函式本身仍然只處理「一個」資料夾，folderIndex 是這個資料夾在案件
 * 的資料夾清單裡排第幾個（從 0 開始），用來算出這個資料夾自己專屬、不會
 * 跟同一案件其他資料夾互相覆蓋的狀態快取 key（見 lib.folderStateKey）；
 * 呼叫端一次只處理一個資料夾就呼叫一次這支函式，不會合併成一次呼叫塞多
 * 個路徑，個別資料夾失敗也只會影響它自己這一筆結果。
 */
async function backupSelectedFolder({ config, configDir, mountRoot, relPath, caseId, keyword, folderIndex = 0, onPreviews = null, onlyFiles = null }) {
  const secrets = await lib.loadSecrets(lib.resolvePath(configDir, config.secretsFile));
  const dbData = await lib.fetchDatabaseWithCase(config, caseId, { secrets });
  const meta = lib.findCaseMeta(dbData, caseId);
  if (!meta) {
    return { attempted: false, uploadedCount: 0, message: '資料庫查不到這個案件編號，僅登記路徑，未嘗試備份' };
  }

  const stateFile = lib.resolvePath(configDir, config.stateFile);
  const previewDir = lib.resolvePath(configDir, config.previewDir);
  const lockFile = `${stateFile}.lock`;
  const warnings = [];

  // 等到 90 秒才放棄：監控程式改成「每個資料夾用完就放開狀態鎖」之後，實測平均只要等約 1 秒，
  // 最久的一次是 38 秒（剛好卡在某個正在上傳大批圖片的資料夾），留一點餘裕就幾乎不會再失敗。
  await lib.markLockWaiting(lockFile);
  const gotLock = await lib.acquireLockWithWait(lockFile, { timeoutMs: 90000, pollIntervalMs: 250 });
  await lib.clearLockWaiting(lockFile);
  if (!gotLock) {
    return {
      attempted: false,
      uploadedCount: 0,
      message: '背景監控程式目前正在同步資料，這次先跳過立即備份（不影響路徑登記），下一輪排程會自動補上'
    };
  }

  try {
    const state = await lib.loadState(stateFile);
    const stateKey = lib.folderStateKey(caseId, folderIndex);
    // keyword 優先用這次請求帶來的值（使用者在選擇器畫面當下填的，這時候通常還沒寫回資料
    // 庫——前端要等這支立即備份完成、拿到路徑＋關鍵字之後才會一起 updateCaseRow()），沒帶
    // 才退回讀資料庫既有值（例如重新設定既有資料夾，關鍵字欄位留白代表沿用原本設定）；
    // 既有值取這個資料夾在資料庫既有清單裡對應位置的那一組關鍵字，不是固定用第一組。
    const effectiveKeyword = keyword != null ? String(keyword).trim() : (meta.folders[folderIndex]?.keyword || '');
    const project = { caseId: stateKey, rawFolderPath: relPath, keyword: effectiveKeyword, designer: meta.designer, client: meta.client || '未分類客戶', start: meta.start };
    if (Array.isArray(onlyFiles)) project.only = onlyFiles;

    const scanResult = await lib.scanProject(project, config, state, previewDir, warnings);
    if (scanResult.error) {
      return { attempted: true, uploadedCount: 0, message: scanResult.error, warnings };
    }
    if (scanResult.skippedByKeywordCount) {
      warnings.push(`已依關鍵字「${effectiveKeyword}」略過 ${scanResult.skippedByKeywordCount} 個檔名不符的檔案（可能是其他案件或參考素材）`);
    }
    state[stateKey] = scanResult.nextState;
    await lib.saveState(stateFile, state); // 掃描結果（有沒有變動、預覽圖）先落地，就算後面上傳失敗也不會遺失這次掃描

    if (!lib.uploadEnabled(config, secrets)) {
      return { attempted: true, uploadedCount: 0, message: '尚未設定自動上傳（appsScriptUploadUrl／serviceKey），僅登記路徑並產生本機預覽圖', warnings };
    }

    try {
      // 這一輪要歸到哪個修改次數，必須用「即將上傳的當下」最新的資料庫狀態判斷，不能沿用
      // 函式一開始（等鎖、掃描資料夾、壓縮圖片之前）就抓的那份 dbData——這段等待＋掃描過程
      // 可能耗時數秒到數十秒，如果 PM 剛好在這段期間新增了修改需求，沿用舊快照會讓這次抓到
      // 的圖片被錯誤歸到舊的（甚至已確認過的）那一輪，而不是剛建立的新一輪；這正是
      // nas_design_image_watcher.mjs 的排程掃描迴圈已經修過的同一種輪次判斷競態
      // （見 uploadPendingRound 呼叫端的既有註解），這裡（立即備份）之前漏掉了同一步。
      const latestDbData = await lib.fetchDatabaseWithCase(config, caseId, { secrets: await lib.loadSecrets(lib.resolvePath(configDir, config.secretsFile)) });
      const upload = await lib.uploadPendingRound({
        config, secrets, dbData: latestDbData, caseId, // 這裡一律用真正的案件編號，不是 stateKey——寫回資料庫、比對修改統計表都要用真實案件編號，只有本機狀態快取才需要用 stateKey 隔開不同資料夾
        designer: project.designer, client: project.client, start: project.start,
        pendingPreviews: scanResult.pendingPreviews,
        stateFiles: state[stateKey].files,
        roundState: state[stateKey],
        persistState: () => lib.saveState(stateFile, state),
        onEligible: onPreviews,
        refresh: true
      });
      await lib.saveState(stateFile, state); // 上傳成功後把 assignedRound 補回去，避免背景監控程式重複上傳同一批
      if (!upload.uploadedCount) {
        return { attempted: true, uploadedCount: 0, message: upload.message || '沒有偵測到可上傳的圖片/影片', warnings };
      }
      // uploadedFiles 讓瀏覽器端知道這個資料夾這次實際上傳了哪些檔名——多選資料夾時，
      // 「設計師回覆信」要靠這份對照才能替每個檔案（尤其是要附完整路徑的影片）指出正確的來源資料夾。
      return { attempted: true, uploadedCount: upload.uploadedCount, uploadedFiles: upload.uploadedFiles || [], round: upload.round, warnings };
    } catch (error) {
      warnings.push(`立即備份失敗：${error.message}`);
      return { attempted: true, uploadedCount: 0, message: `立即備份失敗：${error.message}`, warnings };
    }
  } finally {
    await lib.releaseLock(lockFile);
  }
}

function requestToken(url) {
  return url.searchParams.get('token') || '';
}

const PICKER_PAGE = `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>選擇 NAS 資料夾</title>
<style>
  :root{color-scheme:light}
  body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"PingFang TC","Microsoft JhengHei",sans-serif;background:#f4f7f5;color:#17251d}
  header{padding:16px 20px;background:#0f6b3c;color:#fff}
  header h1{margin:0;font-size:16px}
  header p{margin:4px 0 0;font-size:12.5px;opacity:.85}
  main{padding:16px 20px;max-width:640px;margin:0 auto}
  .hint{margin:0 0 12px;font-size:12.5px;color:#0f6b3c;background:#e7f5ec;border-radius:8px;padding:8px 10px}
  .breadcrumb{display:flex;flex-wrap:wrap;gap:4px;font-size:13px;margin-bottom:12px;color:#43524b}
  .breadcrumb button{border:0;background:transparent;color:#0f6b3c;font-weight:700;cursor:pointer;padding:2px 4px;font-size:13px}
  .breadcrumb span{color:#9aa5a0}
  .folder-list{list-style:none;margin:0;padding:0;border:1px solid #dbe4de;border-radius:12px;overflow:hidden;background:#fff}
  .folder-list li+li{border-top:1px solid #eef2ef}
  .folder-list button{width:100%;text-align:left;border:0;background:none;padding:12px 14px;font-size:14px;cursor:pointer;display:flex;align-items:center;gap:8px;color:#17251d}
  .folder-list button:hover{background:#f0f9f4}
  .folder-list .empty{padding:16px;color:#8a948e;font-size:13px}
  .actions{display:flex;gap:8px;margin-top:16px}
  .actions button{flex:1;min-height:44px;border-radius:10px;border:1px solid #dbe4de;font-size:14px;font-weight:700;cursor:pointer}
  .btn-add{background:#fff;color:#0f6b3c;border-color:#0f6b3c}
  .btn-add[disabled]{opacity:.6;cursor:default}
  .btn-confirm{background:#0f6b3c;color:#fff;border-color:#0f6b3c}
  .btn-confirm[disabled]{opacity:.6;cursor:default}
  .btn-cancel{background:#fff;color:#43524b}
  .btn-cancel[disabled]{opacity:.6;cursor:default}
  .status{margin-top:10px;font-size:13px;color:#b91c1c;min-height:18px}
  .status.ok{color:#0f6b3c}
  .current{margin:0 0 12px;font-size:13px;color:#43524b;word-break:break-all}
  .current b{color:#17251d}
  .error-prompt{padding:28px 20px;max-width:440px;margin:0 auto;font-family:-apple-system,BlinkMacSystemFont,"PingFang TC","Microsoft JhengHei",sans-serif;text-align:center}
  .error-prompt .icon{font-size:30px;margin-bottom:6px}
  .error-prompt h2{margin:0 0 8px;font-size:16px;color:#b91c1c}
  .error-prompt p{margin:0 0 16px;font-size:13px;color:#43524b;word-break:break-all;line-height:1.5}
  .error-prompt .prompt-actions{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
  .error-prompt .prompt-actions button{min-height:40px;padding:0 14px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer}
  .error-prompt .btn-retry{border:1px solid #dbe4de;background:#fff;color:#17251d}
  .error-prompt .btn-register-anyway{border:1px solid #0f6b3c;background:#0f6b3c;color:#fff}
  .error-prompt .btn-cancel-prompt{border:1px solid #dbe4de;background:#fff;color:#43524b}
  .error-prompt .path-caption{margin:14px 0 0;font-size:11.5px;color:#8a948e;word-break:break-all}
  .keyword-field{margin:0 0 14px;padding:10px 12px;border:1px solid #dbe4de;border-radius:10px;background:#fff}
  .keyword-field label{display:block;font-size:12.5px;font-weight:700;color:#17251d;margin-bottom:4px}
  .keyword-field input{width:100%;box-sizing:border-box;border:1px solid #cfd9d2;border-radius:8px;padding:9px 10px;font-size:14px;font-family:inherit}
  .keyword-field input:focus{outline:2px solid #0f6b3c;outline-offset:1px}
  .keyword-field .note{margin:6px 0 0;font-size:11.5px;color:#6b756f;line-height:1.5}
  .keyword-field .note.warn{color:#b45309}
  .selected-folders{margin:0 0 14px;padding:10px 12px;border:1px solid #bcdfcb;border-radius:10px;background:#f2faf5}
  .selected-folders-title{margin:0 0 8px;font-size:12.5px;font-weight:700;color:#0f6b3c}
  .selected-folder-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
  .selected-folder-item{display:flex;align-items:center;gap:8px;padding:8px;border:1px solid #dbe4de;border-radius:8px;background:#fff}
  .selected-folder-path{flex:1 1 auto;min-width:0;font-size:12.5px;color:#17251d;word-break:break-all}
  .selected-folder-keyword{flex:0 0 150px;box-sizing:border-box;border:1px solid #cfd9d2;border-radius:6px;padding:6px 8px;font-size:12.5px;font-family:inherit}
  .selected-folder-keyword:focus{outline:2px solid #0f6b3c;outline-offset:1px}
  .selected-folder-remove{flex:0 0 auto;border:1px solid #f3c2c2;background:#fdf1f1;color:#b91c1c;border-radius:6px;padding:6px 10px;font-size:12px;font-weight:700;cursor:pointer}
</style>
</head>
<body>
<header>
  <h1>選擇 NAS 資料夾</h1>
  <p id="caseLabel"></p>
</header>
<main>
  <p class="hint" id="defaultHint" hidden></p>
  <div class="selected-folders" id="selectedFolders" hidden>
    <p class="selected-folders-title">已選資料夾（<span id="selectedFolderCount">0</span> 個，各自可填不同關鍵字）</p>
    <ul class="selected-folder-list" id="selectedFolderList"></ul>
  </div>
  <div class="keyword-field">
    <label for="keywordInput">設計圖檔名關鍵字（強烈建議填寫）</label>
    <input type="text" id="keywordInput" placeholder="例如產品代號 DJI_360II，或專案名稱片段">
    <p class="note" id="keywordNote">掃描只認這個資料夾本身的檔案，不會進去任何子資料夾（例如 Links 等參考素材）；如果這個資料夾同時放了其他案件的檔案（例如同一個月份共用資料夾），只有檔名包含這個關鍵字的圖片/影片會被視為本案件的設計圖，其餘一律不會被抓取；一修、二修也會沿用同一個關鍵字判斷。如果這個案件的圖片分散在好幾個不同資料夾，可以先按「加入這個資料夾」把目前這個路徑（連同上面填的關鍵字）先收進清單，再繼續瀏覽下一個路徑；只選一個資料夾的話，不用按加入，直接按「選擇這個資料夾並備份」即可。</p>
  </div>
  <p class="current">目前瀏覽：<b id="currentPath">（根目錄）</b></p>
  <div class="breadcrumb" id="breadcrumb"></div>
  <ul class="folder-list" id="folderList"></ul>
  <div class="actions">
    <button type="button" class="btn-cancel" id="cancelBtn">取消</button>
    <button type="button" class="btn-add" id="addFolderBtn">加入這個資料夾</button>
    <button type="button" class="btn-confirm" id="confirmBtn">選擇這個資料夾並備份</button>
  </div>
  <p class="status" id="status"></p>
</main>
<script>
(function(){
  const params = new URLSearchParams(location.search);
  const caseId = params.get('caseId') || '';
  const token = params.get('token') || '';
  const nonce = params.get('nonce') || '';
  const origin = params.get('origin') || '';
  // 一開啟就先回報「我準備好了」。主頁會先嘗試開設計師自己這台的選擇器，沒有在 2.5 秒內收到這則
  // 訊息就自動改開管理者那台（見 index.html 的 openNasFolderPickerPopupWindow）；沒有這一聲，
  // 主頁沒辦法分辨「這台沒有跑選擇器」和「這台正在載入」。
  try {
    if (window.opener) {
      window.opener.postMessage({ type: 'machi-nas-folder-picker-ready', caseId, nonce, host: location.origin }, origin || '*');
    }
  } catch (error) {
    console.warn('無法回報選擇器已就緒', error);
  }
  // mode=insert：只是要挑一個資料夾路徑插進信件內容裡（例如 Gmail 撰寫/回信），
  // 不需要關鍵字、也不會觸發任何備份／上傳，選好資料夾直接把路徑丟回去、關閉視窗；
  // mode=reuse：由主頁傳入案件既有路徑與關鍵字，頁面載入後直接執行備份，不再要求使用者重選；
  // mode=track：只「記錄」案件的 NAS 路徑與關鍵字供之後追蹤修改（圖片是用電腦上傳／拖曳放進信件的），
  // 一樣可以填關鍵字、加入多個資料夾，但不呼叫 /api/confirm、不立即備份，選好就把路徑丟回去；
  // 預設（mode 不帶或 'case'）維持既有的「設定案件 NAS 來源資料夾＋立即備份」行為不變。
  const requestedMode = params.get('mode');
  const mode = requestedMode === 'insert' ? 'insert' : (requestedMode === 'reuse' ? 'reuse' : (requestedMode === 'track' ? 'track' : 'case'));
  document.getElementById('caseLabel').textContent = caseId ? ('案件編號：' + caseId) : '';
  if(mode === 'insert'){
    const keywordField = document.querySelector('.keyword-field');
    if(keywordField) keywordField.hidden = true;
    const confirmBtn0 = document.getElementById('confirmBtn');
    if(confirmBtn0) confirmBtn0.textContent = '選擇這個資料夾';
  }
  // 複選多個資料夾（各自關鍵字）只在預設的 'case' 模式才有意義：'insert' 純粹選一個路徑
  // 插進信件內容，'reuse' 是沿用主頁面傳入的既有單一路徑直接自動送出，都不需要這個 UI。
  if(mode === 'track'){
    const confirmBtnT = document.getElementById('confirmBtn');
    if(confirmBtnT) confirmBtnT.textContent = '記錄這個資料夾（之後自動追蹤）';
  }
  if(mode !== 'case' && mode !== 'track'){
    const addBtn0 = document.getElementById('addFolderBtn');
    if(addBtn0) addBtn0.hidden = true;
  }
  let relPath = '';
  // showErrorPrompt() 會把 document.body 整個換成錯誤畫面，keywordInput 這個元素會
  // 跟著消失；「重試」按鈕重新呼叫 doConfirm() 時讀不到 DOM 裡的值，改用這個變數記住
  // 使用者最後一次輸入/確認過的關鍵字，讓重試不會遺失剛剛填的內容。
  let lastKeywordValue = '';
  // 使用者用「加入這個資料夾」陸續收集的多筆 {path,keyword}——只在 'case' 模式使用；
  // 是空陣列時代表使用者還沒用過這個流程，維持既有「只選一個資料夾」的單選用法不變。
  let selectedFolders = [];

  function escapeHtml(text){
    return String(text).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }

  function setStatus(text, ok){
    const status = document.getElementById('status');
    status.textContent = text || '';
    status.classList.toggle('ok', Boolean(ok));
  }

  function updateConfirmButtonLabel(){
    const btn = document.getElementById('confirmBtn');
    if(!btn) return;
    btn.textContent = selectedFolders.length ? ('確認送出（共 ' + selectedFolders.length + ' 個資料夾）') : '選擇這個資料夾並備份';
  }

  function renderSelectedFolders(){
    const container = document.getElementById('selectedFolders');
    const list = document.getElementById('selectedFolderList');
    const count = document.getElementById('selectedFolderCount');
    if(!container || !list || !count) return;
    container.hidden = selectedFolders.length === 0;
    count.textContent = String(selectedFolders.length);
    list.innerHTML = selectedFolders.map((item, index) => (
      '<li class="selected-folder-item">'
      + '<div class="selected-folder-path">' + escapeHtml(item.path || '（根目錄）') + '</div>'
      + '<input type="text" class="selected-folder-keyword" data-index="' + index + '" placeholder="這個資料夾的關鍵字（可留白）" value="' + escapeHtml(item.keyword || '') + '">'
      + '<button type="button" class="selected-folder-remove" data-index="' + index + '">移除</button>'
      + '</li>'
    )).join('');
    list.querySelectorAll('.selected-folder-keyword').forEach(input => {
      input.addEventListener('input', () => {
        const item = selectedFolders[Number(input.dataset.index)];
        if(item) item.keyword = input.value;
      });
    });
    list.querySelectorAll('.selected-folder-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedFolders.splice(Number(btn.dataset.index), 1);
        renderSelectedFolders();
      });
    });
    updateConfirmButtonLabel();
  }

  async function loadDir(nextRelPath){
    setStatus('');
    try{
      const res = await fetch('/api/list?path=' + encodeURIComponent(nextRelPath) + '&token=' + encodeURIComponent(token));
      const data = await res.json();
      if(!res.ok || !data.success) throw new Error(data.message || ('HTTP ' + res.status));
      relPath = data.relPath || '';
      document.getElementById('currentPath').textContent = relPath || '（根目錄）';
      renderBreadcrumb(relPath);
      renderFolders(data.folders || []);
    }catch(error){
      setStatus('讀取資料夾失敗：' + error.message);
    }
  }

  function renderBreadcrumb(currentRelPath){
    const el = document.getElementById('breadcrumb');
    const segments = currentRelPath ? currentRelPath.split('/') : [];
    let html = '<button type="button" data-path="">根目錄</button>';
    let acc = '';
    segments.forEach(seg => {
      acc = acc ? (acc + '/' + seg) : seg;
      html += '<span>/</span><button type="button" data-path="' + escapeHtml(acc) + '">' + escapeHtml(seg) + '</button>';
    });
    el.innerHTML = html;
    el.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => loadDir(btn.dataset.path)));
  }

  function renderFolders(folders){
    const el = document.getElementById('folderList');
    if(!folders.length){
      el.innerHTML = '<li class="empty">這個資料夾底下沒有子資料夾</li>';
      return;
    }
    el.innerHTML = folders.map(name => '<li><button type="button" data-name="' + escapeHtml(name) + '">📁 ' + escapeHtml(name) + '</button></li>').join('');
    el.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      const next = relPath ? (relPath + '/' + btn.dataset.name) : btn.dataset.name;
      loadDir(next);
    }));
  }

  function showErrorPrompt(errorMessage){
    document.body.innerHTML = '<main class="error-prompt">'
      + '<div class="icon" aria-hidden="true">⚠️</div>'
      + '<h2>備份時發生問題</h2>'
      + '<p>' + escapeHtml(errorMessage) + '</p>'
      + '<div class="prompt-actions">'
      + '<button type="button" class="btn-retry" id="retryConfirmBtn">重試</button>'
      + '<button type="button" class="btn-register-anyway" id="registerAnywayBtn">仍然登記路徑</button>'
      + '<button type="button" class="btn-cancel-prompt" id="cancelPromptBtn">取消</button>'
      + '</div>'
      + '<p class="path-caption">資料夾：' + escapeHtml(relPath || '（根目錄）') + '</p>'
      + '</main>';
    document.getElementById('retryConfirmBtn').addEventListener('click', doConfirm);
    document.getElementById('registerAnywayBtn').addEventListener('click', () => {
      if(window.opener){
        window.opener.postMessage({ type: 'machi-nas-folder-selected', caseId, nonce, path: relPath, keyword: lastKeywordValue }, origin || '*');
      }
      window.close();
    });
    document.getElementById('cancelPromptBtn').addEventListener('click', () => window.close());
  }

  function hideBehindOpener(){
    // 備份請求在背景繼續進行，不需要使用者一直盯著這個視窗看。單靠「把焦點
    // 還給主頁面分頁」（window.opener.focus()）讓瀏覽器自然把這個視窗蓋到
    // 後面，在部分瀏覽器/視窗管理員下並不可靠——會停留在原本位置直到備份
    // 完成才收合，跟這裡要的「點下去立刻看不到」不符。改成把視窗縮小並搬到
    // 螢幕可視範圍以外（不是像更早版本那樣搬到螢幕角落，那樣仍留在畫面上
    // 看得到一小塊殘影），確保不管視窗管理員怎麼處理 focus，畫面上都不會
    // 再看到這個視窗；同時仍呼叫 opener.focus() 當作額外的保險。這個視窗
    // 本身沒有真的關閉，fetch 請求繼續正常進行，真正的進度改由主頁面右下
    // 角的小提示卡片顯示。只有真的發生問題時才會把這個視窗重新叫回螢幕內
    // 顯示錯誤提示。如果 opener 已經不在了（例如使用者關掉了主頁面分頁）
    // 視窗仍會被搬出畫面，只是少了 focus() 這道保險。
    try{ window.resizeTo(1,1); }catch(error){}
    try{ window.moveTo(-32000,-32000); }catch(error){}
    try{ if(window.opener && !window.opener.closed) window.opener.focus(); }catch(error){}
  }

  function restoreWindowForPrompt(){
    if(window.__hideTimer) clearInterval(window.__hideTimer);
    const width=520,height=640,left=Math.max(0,Math.round((screen.width-width)/2)),top=Math.max(0,Math.round((screen.height-height)/2));
    try{ window.resizeTo(width,height); }catch(error){}
    try{ window.moveTo(left,top); }catch(error){}
    try{ window.focus(); }catch(error){}
  }

  // 備份前先列出「準備備份的檔案」讓設計師勾選：已備份過且沒改過的舊檔預設不勾，避免每一輪把舊圖抓回來。
  // 沒有任何需要確認的檔案（全是建議勾選的新檔）且是沿用路徑的背景模式時，直接略過這個畫面照原本流程備份。
  // 取清單失敗（舊版伺服器、網路問題）就退回原本「全部備份」的行為。回傳 null＝使用者取消。
  async function reviewFiles(folders){
    let data;
    try{
      const res = await fetch('/api/preview-files', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ caseId, token, folders: folders.map(item => ({ path: item.path, keyword: item.keyword })) }) });
      data = await res.json();
      if(!res.ok || !data.success) return folders;
    }catch(error){ return folders; }
    const groups = Array.isArray(data.folders) ? data.folders : [];
    const total = groups.reduce((n, g) => n + (g.files || []).length, 0);
    const ambiguous = groups.some(g => (g.files || []).some(f => !f.suggest));
    if(!total) return folders;
    if(mode === 'reuse' && !ambiguous) return folders;
    restoreWindowForPrompt();
    return await new Promise(resolve => {
      const overlay = document.createElement('div');
      overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#fff;overflow:auto;padding:16px;font-family:-apple-system,sans-serif;font-size:14px;color:#17211d';
      const title = document.createElement('h2');
      title.textContent = '選擇要備份的檔案';
      title.style.cssText = 'margin:0 0 4px;font-size:18px';
      const hint = document.createElement('p');
      hint.textContent = '已預先勾選「還沒備份過」或「備份後有更新」的檔案；已備份且沒改過的舊檔不勾。沒勾的檔案之後也不會被自動抓進這個案件。';
      hint.style.cssText = 'margin:0 0 12px;color:#6b7772;font-size:13px';
      overlay.appendChild(title);
      overlay.appendChild(hint);
      const boxes = [];
      groups.forEach((g, gi) => {
        const head = document.createElement('div');
        head.textContent = (g.path || '（根目錄）') + (g.keyword ? '　關鍵字：' + g.keyword : '');
        head.style.cssText = 'font-weight:800;margin:10px 0 6px;word-break:break-all';
        overlay.appendChild(head);
        (g.files || []).forEach(f => {
          const row = document.createElement('label');
          row.style.cssText = 'display:flex;gap:10px;align-items:center;padding:7px 8px;border:1px solid #e3e9e5;border-radius:10px;margin-bottom:6px;cursor:pointer';
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = Boolean(f.suggest);
          cb.style.cssText = 'margin-top:3px;width:16px;height:16px';
          boxes.push({ cb, gi, name: f.name });
          const thumb = document.createElement('div');
          thumb.style.cssText = 'flex:0 0 64px;width:64px;height:64px;border-radius:8px;background:#f1f4f2;border:1px solid #e3e9e5;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:11px;color:#6b7772';
          const img = document.createElement('img');
          img.loading = 'lazy';
          img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block';
          img.addEventListener('error', () => { img.remove(); thumb.textContent = f.kind === 'video' ? '影片' : '無預覽'; });
          img.src = '/api/thumb?token=' + encodeURIComponent(token) + '&path=' + encodeURIComponent(g.path || '') + '&name=' + encodeURIComponent(f.name);
          thumb.appendChild(img);
          const info = document.createElement('div');
          const nm = document.createElement('div');
          nm.textContent = f.name;
          nm.style.cssText = 'word-break:break-all;font-weight:700';
          const meta = document.createElement('div');
          meta.textContent = new Date(f.mtimeMs).toLocaleString('zh-TW', { hour12: false }) + '　' + f.reason;
          meta.style.cssText = 'font-size:12px;color:' + (f.suggest ? '#0f7f27' : '#6b7772');
          info.appendChild(nm);
          info.appendChild(meta);
          row.appendChild(cb);
          row.appendChild(thumb);
          row.appendChild(info);
          overlay.appendChild(row);
        });
      });
      const bar = document.createElement('div');
      bar.style.cssText = 'position:sticky;bottom:0;background:#fff;padding:10px 0;display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid #e3e9e5;margin-top:10px';
      const mk = (label, primary) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.style.cssText = 'padding:9px 14px;border-radius:10px;border:1px solid ' + (primary ? '#159e31' : '#c9d3ce') + ';background:' + (primary ? '#159e31' : '#fff') + ';color:' + (primary ? '#fff' : '#17211d') + ';font-weight:800;cursor:pointer'; return b; };
      const okBtn = mk('', true), allBtn = mk('全選', false), noneBtn = mk('全不選', false), cancelBtn = mk('取消', false);
      const refreshLabel = () => { okBtn.textContent = '備份勾選的 ' + boxes.filter(x => x.cb.checked).length + ' 個檔案'; };
      boxes.forEach(x => x.cb.addEventListener('change', refreshLabel));
      allBtn.addEventListener('click', () => { boxes.forEach(x => { x.cb.checked = true; }); refreshLabel(); });
      noneBtn.addEventListener('click', () => { boxes.forEach(x => { x.cb.checked = false; }); refreshLabel(); });
      cancelBtn.addEventListener('click', () => { overlay.remove(); resolve(null); });
      okBtn.addEventListener('click', () => {
        const baseOf = name => { const dot = name.lastIndexOf('.'); return (dot > 0 ? name.slice(0, dot) : name).toLowerCase(); };
        const out = folders.map((item, gi) => {
          const mine = boxes.filter(x => x.gi === gi);
          return { path: item.path, keyword: item.keyword, onlyFiles: mine.filter(x => x.cb.checked).map(x => x.name), skipNames: mine.filter(x => !x.cb.checked).map(x => baseOf(x.name)) };
        });
        overlay.remove();
        resolve(out);
      });
      refreshLabel();
      bar.appendChild(okBtn);
      bar.appendChild(allBtn);
      bar.appendChild(noneBtn);
      bar.appendChild(cancelBtn);
      overlay.appendChild(bar);
      document.body.appendChild(overlay);
    });
  }

  async function doConfirm(){
    if(mode === 'insert'){
      // 純選路徑模式：不問關鍵字、不呼叫 /api/confirm、不觸發任何備份或上傳，
      // 選好資料夾就直接把路徑丟回開啟這個視窗的分頁並關閉。
      if(window.opener){
        window.opener.postMessage({ type: 'machi-nas-folder-selected', caseId, nonce, path: relPath, mode: 'insert' }, origin || '*');
      }
      window.close();
      return;
    }
    const keywordInput = document.getElementById('keywordInput');
    const currentKeyword = keywordInput ? (keywordInput.value || '').trim() : lastKeywordValue;
    lastKeywordValue = currentKeyword;

    // 組出這次真正要送出的資料夾清單：已經用「加入這個資料夾」收進清單的優先；清單是空的
    // 話，把目前瀏覽到的這個資料夾當成唯一一筆——維持「只選一個資料夾」的既有單選用法完全
    // 不變，不強迫使用者一定要先按「加入這個資料夾」。目前瀏覽器裡正在看、但還沒按過「加入
    // 這個資料夾」的路徑，不會在清單非空時被自動一併含入。
    let foldersToSubmit = selectedFolders.length
      ? selectedFolders.map(item => ({ path: item.path, keyword: (item.keyword || '').trim() }))
      : [{ path: relPath, keyword: currentKeyword }];

    if(mode !== 'reuse'){
      // 針對清單裡「留白關鍵字」的項目個別警告，不是整批擋下——例如 3 筆有 1 筆留白，只
      // 提醒那 1 筆，其餘已經填好關鍵字的照樣送出；有些案件真的有專屬資料夾、不需要關鍵字
      // 也沒問題，留白只是額外確認，不是直接擋掉。
      const blankOnes = foldersToSubmit.filter(item => !item.keyword);
      if(blankOnes.length){
        const list = blankOnes.map(item => '「' + (item.path || '（根目錄）') + '」').join('、');
        const proceed = confirm('以下資料夾尚未填寫「設計圖檔名關鍵字」：\\n' + list + '\\n\\n如果這些資料夾同時放了其他案件的檔案，之後可能會誤抓進不相關的圖片。\\n\\n確定要繼續送出嗎？');
        if(!proceed) return;
      }
    }

    if(mode === 'track'){
      if(!foldersToSubmit.some(item => item.path)){ setStatus('請先點進要追蹤的資料夾，再按「記錄」', true); return; }
      // 只記錄、不備份：不顯示「背景備份中」、不呼叫 /api/confirm，直接把路徑清單丟回主頁面並關閉。
      if(window.opener){
        window.opener.postMessage({ type: 'machi-nas-folder-selected', caseId, nonce, trackOnly: true, folders: foldersToSubmit.map(item => ({ path: item.path, keyword: item.keyword, ok: true })), summary: '已記錄 NAS 路徑' }, origin || '*');
      }
      window.close();
      return;
    }

    const reviewed = await reviewFiles(foldersToSubmit);
    if(reviewed === null){
      if(mode === 'reuse' && window.opener){
        window.opener.postMessage({ type: 'machi-nas-folder-selected', caseId, nonce, folders: foldersToSubmit.map(item => ({ path: item.path, keyword: item.keyword, ok: false })), error: '已取消備份' }, origin || '*');
        window.close();
      }
      return;
    }
    foldersToSubmit = reviewed;
    // 點選當下立刻通知主頁面（讓它顯示右下角小提示卡片）並把焦點還給主頁
    // 面分頁，讓這個視窗自然被蓋到後面，不在這個視窗裡顯示大轉圈畫面。path
    // 維持只放第一筆（給還在讀舊格式的呼叫端相容用），paths 是完整清單——
    // 「設計師回覆信」在這一刻（備份還沒真的完成）就會先把信件編輯器打開、
    // 把 NAS 路徑文字寫進去，如果這裡只送第一筆，之後備份完成的
    // machi-nas-folder-selected 訊息因為編輯器已經開著而不會重建範本，第二筆
    // 以後的路徑就永遠不會出現在信裡，所以這裡一定要送完整清單，不能只挑一筆。
    if(window.opener){
      window.opener.postMessage({ type: 'machi-nas-folder-backup-started', caseId, nonce, path: foldersToSubmit[0].path, paths: foldersToSubmit.map(item => item.path) }, origin || '*');
    }
    document.getElementById('confirmBtn').disabled = true;
    document.getElementById('cancelBtn').disabled = true;
    const addBtn = document.getElementById('addFolderBtn');
    if(addBtn) addBtn.disabled = true;
    setStatus('背景備份中，可以忽略這個視窗...', true);
    hideBehindOpener();
    let result = null;
    // 備份最慢的是存進 Google Drive；小檔掃完就有了，所以一邊等備份、一邊向伺服器要「已經壓好、即將上傳」
    // 的預覽圖，轉交給主頁面的信件編輯器先顯示。取不到（舊版伺服器、網路問題）就靜靜略過，不影響備份。
    const previewJobId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now() + '-' + Math.random().toString(36).slice(2));
    let previewCursor = 0;
    let previewPollingStopped = false;
    async function pollPreviewsOnce(){
      try{
        const res = await fetch('/api/confirm-previews?jobId=' + encodeURIComponent(previewJobId) + '&since=' + previewCursor + '&token=' + encodeURIComponent(token));
        const data = await res.json();
        if(!res.ok || !data.success) return;
        previewCursor = Number(data.next) || previewCursor;
        if(Array.isArray(data.items) && data.items.length && window.opener){
          window.opener.postMessage({ type: 'machi-nas-folder-previews', caseId, nonce, items: data.items }, origin || '*');
        }
      }catch(error){}
    }
    (async function previewLoop(){
      while(!previewPollingStopped){
        await pollPreviewsOnce();
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    })();
    try{
      const res = await fetch('/api/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId, token, folders: foldersToSubmit, previewJobId })
      });
      const data = await res.json();
      if(!res.ok || !data.success) throw new Error(data.message || ('HTTP ' + res.status));
      result = data;
    }catch(error){
      previewPollingStopped = true;
      if(mode === 'reuse' && window.opener){
        // 沿用路徑是背景作業：失敗不彈視窗，回報給主頁面用提示顯示後直接關閉
        window.opener.postMessage({ type: 'machi-nas-folder-selected', caseId, nonce, folders: foldersToSubmit.map(item => ({ path: item.path, keyword: item.keyword, ok: false })), error: error.message }, origin || '*');
        window.close();
        return;
      }
      restoreWindowForPrompt();
      showErrorPrompt(error.message);
      return;
    }

    previewPollingStopped = true;
    await pollPreviewsOnce(); // 收尾再要一次，確保最後一批也送到
    const results = Array.isArray(result.results) ? result.results : [];
    const successResults = results.filter(item => item.ok !== false);
    const failedResults = results.filter(item => item.ok === false);
    const totalUploaded = successResults.reduce((sum, item) => sum + ((item.backup && item.backup.uploadedCount) || 0), 0);
    let summary;
    if(results.length <= 1){
      const backup = (successResults[0] && successResults[0].backup) || {};
      summary = backup.uploadedCount
        ? ('已立即備份 ' + backup.uploadedCount + ' 張圖片（第 ' + backup.round + ' 輪）')
        : ('資料夾已登記' + (backup.message ? '，' + backup.message : ''));
    }else{
      summary = '已設定 ' + successResults.length + ' 個 NAS 來源資料夾'
        + (totalUploaded ? '，立即備份共 ' + totalUploaded + ' 張圖片' : '')
        + (failedResults.length ? '（' + failedResults.length + ' 個備份失敗，已略過）' : '');
    }
    if(window.opener){
      window.opener.postMessage({ type: 'machi-nas-folder-selected', caseId, nonce, folders: results, summary }, origin || '*');
    }
    window.close();
  }

  document.getElementById('cancelBtn').addEventListener('click', () => window.close());
  document.getElementById('confirmBtn').addEventListener('click', doConfirm);
  const addFolderBtnEl = document.getElementById('addFolderBtn');
  if(addFolderBtnEl){
    addFolderBtnEl.addEventListener('click', () => {
      // 加入清單後畫面維持在原地可以繼續瀏覽（不清空麵包屑／不關閉視窗），使用者才能連續
      // 選好幾個不同路徑的資料夾；關鍵字輸入框清空，避免下一個資料夾不小心沿用到上一個
      // 資料夾的關鍵字。
      const keywordInput = document.getElementById('keywordInput');
      const keyword = keywordInput ? (keywordInput.value || '').trim() : '';
      // 「路徑＋關鍵字」都相同才算重複（重複加入只會讓同一組被掃描/上傳兩次，產生重複圖片）。
      // 同一個資料夾搭配不同關鍵字是正常用法（例如同一資料夾裡 A_ 開頭、B_ 開頭的檔案各歸一組），
      // 所以必須各自獨立加入，不能把第一組的關鍵字覆蓋掉——否則永遠只能留下最後一組。
      const sameKey = value => String(value || '').trim().toLocaleLowerCase();
      const existing = selectedFolders.find(item => item.path === relPath && sameKey(item.keyword) === sameKey(keyword));
      if(existing){
        if(keywordInput) keywordInput.value = '';
        renderSelectedFolders();
        setStatus('「' + (relPath || '（根目錄）') + '」搭配關鍵字「' + keyword + '」已經在清單裡了，沒有重複加入', true);
        return;
      }
      selectedFolders.push({ path: relPath, keyword });
      if(keywordInput) keywordInput.value = '';
      renderSelectedFolders();
      setStatus('已加入「' + (relPath || '（根目錄）') + '」' + (keyword ? '（關鍵字：' + keyword + '）' : '') + '，可以繼續加入其他資料夾，或同一資料夾再搭配另一組關鍵字', true);
    });
  }

  (async function init(){
    if(mode === 'reuse'){
      // 沿用路徑是背景作業：一開起來就收到畫面外／縮到最小，並重複幾次（部分瀏覽器第一次呼叫會被忽略）。
      hideBehindOpener();
      let hideTries = 0;
      window.__hideTimer = setInterval(() => { hideBehindOpener(); if(++hideTries >= 10) clearInterval(window.__hideTimer); }, 300);
      // 主頁面帶 folders（JSON 陣列 [{path,keyword}]）時沿用案件目前「全部」的來源資料夾，每個各自
      // 帶自己的關鍵字——案件設定了兩個資料夾時，以前只會沿用第一組、第二組的關鍵字完全用不到，而且
      // 備份完回寫還會把案件的多資料夾設定覆蓋成只剩那一組。沒有帶 folders（舊版主頁面）就退回原本
      // 的單一 path／keyword 行為。
      let reuseFolders = [];
      try{
        const parsed = JSON.parse(params.get('folders') || '[]');
        if(Array.isArray(parsed)){
          reuseFolders = parsed
            .map(item => ({ path: String(item && item.path || '').trim(), keyword: String(item && item.keyword || '').trim() }))
            .filter(item => item.path);
        }
      }catch{ reuseFolders = []; }
      if(!reuseFolders.length){
        const singlePath = (params.get('path') || '').trim();
        if(singlePath) reuseFolders = [{ path: singlePath, keyword: params.get('keyword') || '' }];
      }
      relPath = reuseFolders.length ? reuseFolders[0].path : '';
      lastKeywordValue = reuseFolders.length ? reuseFolders[0].keyword : '';
      const keywordInput = document.getElementById('keywordInput');
      if(keywordInput) keywordInput.value = lastKeywordValue;
      document.querySelector('header h1').textContent = '沿用上次 NAS 路徑';
      document.getElementById('currentPath').textContent = reuseFolders.length
        ? (reuseFolders.length > 1 ? reuseFolders.map(item => item.path).join('、') : relPath)
        : '（未設定）';
      if(!reuseFolders.length){
        setStatus('找不到可沿用的 NAS 路徑，請關閉視窗後重新選擇資料夾');
        return;
      }
      // 兩個以上才放進 selectedFolders（doConfirm 會整份送出）；只有一個時維持原本走 relPath 的路徑，
      // 送出的內容完全一樣，但不動到既有單一資料夾案件的行為。
      if(reuseFolders.length > 1){
        selectedFolders = reuseFolders.map(item => ({ path: item.path, keyword: item.keyword }));
        renderSelectedFolders();
      }
      await doConfirm();
      return;
    }
    let initialPath = '';
    try{
      const res = await fetch('/api/default-path?caseId=' + encodeURIComponent(caseId) + '&token=' + encodeURIComponent(token));
      const data = await res.json();
      if(res.ok && data.success){
        initialPath = data.relPath || '';
        if(data.note){
          const hint = document.getElementById('defaultHint');
          hint.textContent = data.note;
          hint.hidden = false;
        }
        if(data.keyword){
          document.getElementById('keywordInput').value = data.keyword;
          lastKeywordValue = data.keyword;
        }
      }
    }catch{ /* 猜預設路徑失敗就從根目錄開始，不影響手動瀏覽 */ }
    // mode=track＋names：主頁把「電腦上傳／拖曳」的檔名與大小帶來，這裡去 NAS 找含有這些檔名的資料夾，
    // 找到就直接停在那個資料夾並預填猜到的關鍵字；auto=1 且全部檔名都在同一個資料夾、關鍵字也猜得出來時，
    // 不需要使用者做任何事，直接記錄並關閉。
    let autoRecord = false;
    if(mode === 'track' && params.get('names')){
      try{
        const res = await fetch('/api/locate?caseId=' + encodeURIComponent(caseId) + '&token=' + encodeURIComponent(token) + '&names=' + encodeURIComponent(params.get('names')));
        const data = await res.json();
        const best = res.ok && data.success && data.folders && data.folders[0];
        if(best){
          initialPath = best.path;
          const hint = document.getElementById('defaultHint');
          hint.textContent = '已依你選的圖片找到這個資料夾（' + best.count + ' 個同名檔案）' + (data.keyword ? '，關鍵字已自動填入，確認後按「記錄」即可' : '，請補上檔名關鍵字後按「記錄」');
          hint.hidden = false;
          if(data.keyword){
            document.getElementById('keywordInput').value = data.keyword;
            lastKeywordValue = data.keyword;
          }
          autoRecord = params.get('auto') === '1' && best.count === data.total && Boolean(data.keyword);
        }
      }catch{ /* 找不到就維持手動選資料夾 */ }
    }
    await loadDir(initialPath);
    if(autoRecord) await doConfirm();
  })();
})();
</script>
</body>
</html>`;

const ADMIN_PAGE = `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>NAS 資料夾選擇器狀態</title>
<style>
  :root{color-scheme:light}
  body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"PingFang TC","Microsoft JhengHei",sans-serif;background:#f4f7f5;color:#17251d}
  header{padding:16px 20px;background:#0f6b3c;color:#fff}
  header h1{margin:0;font-size:16px}
  header p{margin:4px 0 0;font-size:12.5px;opacity:.85}
  main{padding:16px 20px;max-width:480px;margin:0 auto}
  .status-card{background:#fff;border:1px solid #dbe4de;border-radius:12px;padding:14px 16px;margin-bottom:16px}
  .status-head{display:flex;align-items:center;gap:8px;margin-bottom:10px}
  .status-dot{width:10px;height:10px;border-radius:50%;background:#b91c1c;flex:0 0 auto}
  .status-dot.ok{background:#0f6b3c}
  .status-dot.pending{background:#c98a12;animation:pulse 1s infinite}
  @keyframes pulse{0%,100%{opacity:1}50%{opacity:.35}}
  .status-title{font-size:14px;font-weight:700}
  .kv{list-style:none;margin:0;padding:0;font-size:13px}
  .kv li{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-top:1px solid #eef2ef}
  .kv li:first-child{border-top:0}
  .kv .k{color:#6b756f}
  .kv .v{color:#17251d;text-align:right;word-break:break-all}
  .kv .v.warn{color:#b91c1c;font-weight:700}
  .kv .v.good{color:#0f6b3c;font-weight:700}
  .actions{display:flex;gap:10px}
  .actions button{flex:1;min-height:44px;border-radius:10px;border:1px solid #dbe4de;font-size:14px;font-weight:700;cursor:pointer;background:#fff;color:#17251d}
  .btn-restart{background:#0f6b3c;color:#fff;border-color:#0f6b3c}
  .btn-restart[disabled]{opacity:.6;cursor:default}
  .btn-refresh[disabled]{opacity:.6;cursor:default}
  .msg{margin:10px 0 0;font-size:13px;color:#b91c1c;min-height:18px}
  .msg.ok{color:#0f6b3c}
</style>
</head>
<body>
<header>
  <h1>NAS 資料夾選擇器狀態</h1>
  <p>本機服務（nas_folder_picker_server.mjs）即時狀態</p>
</header>
<main>
  <div class="status-card">
    <div class="status-head">
      <span class="status-dot" id="statusDot"></span>
      <span class="status-title" id="statusTitle">讀取中...</span>
    </div>
    <ul class="kv" id="statusList"></ul>
  </div>
  <div class="actions">
    <button type="button" class="btn-refresh" id="refreshBtn">重新整理狀態</button>
    <button type="button" class="btn-restart" id="restartBtn">重新啟動服務</button>
  </div>
  <p class="msg" id="msg"></p>
</main>
<script>
(function(){
  const params = new URLSearchParams(location.search);
  const token = params.get('token') || '';
  let lastPid = null;
  let pollTimer = 0;

  function setMsg(text, ok){
    const el = document.getElementById('msg');
    el.textContent = text || '';
    el.classList.toggle('ok', Boolean(ok));
  }

  function formatDateTime(ms){
    if(!ms) return '—';
    try{
      return new Date(ms).toLocaleString('zh-TW', { hour12:false, timeZone:'Asia/Taipei' });
    }catch{ return new Date(ms).toISOString(); }
  }

  function formatDuration(seconds){
    seconds = Math.max(0, Math.floor(seconds));
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    const parts = [];
    if(h) parts.push(h + ' 小時');
    if(m || h) parts.push(m + ' 分');
    parts.push(s + ' 秒');
    return parts.join(' ');
  }

  function row(label, value, cls){
    return '<li><span class="k">' + label + '</span><span class="v' + (cls ? ' ' + cls : '') + '">' + value + '</span></li>';
  }

  function renderStatus(data){
    document.getElementById('statusDot').className = 'status-dot ok';
    document.getElementById('statusTitle').textContent = '運作中';
    const list = [
      row('目前 PID', data.pid),
      row('啟動時間', formatDateTime(data.startedAt)),
      row('已執行時間', formatDuration(data.uptimeSeconds)),
      row('監聽埠', data.port),
      row('Node 版本', data.nodeVersion),
      row('掛載根目錄', data.mountRoot),
      row('掛載狀態', data.mountRootExists ? '可讀取' : '讀取失敗（請確認 NAS 是否已掛載）', data.mountRootExists ? 'good' : 'warn')
    ];
    document.getElementById('statusList').innerHTML = list.join('');
    lastPid = data.pid;
  }

  function renderOffline(){
    document.getElementById('statusDot').className = 'status-dot';
    document.getElementById('statusTitle').textContent = '目前連不上服務';
    document.getElementById('statusList').innerHTML = row('狀態', '服務可能沒開機、還沒啟動，或正在重新啟動中', 'warn');
  }

  async function loadStatus(){
    try{
      const res = await fetch('/api/status?token=' + encodeURIComponent(token), { cache: 'no-store' });
      const data = await res.json();
      if(!res.ok || !data.success) throw new Error(data.message || ('HTTP ' + res.status));
      renderStatus(data);
      return data;
    }catch(error){
      renderOffline();
      throw error;
    }
  }

  document.getElementById('refreshBtn').addEventListener('click', () => {
    setMsg('');
    loadStatus().catch(() => setMsg('讀取狀態失敗，請確認服務是否還在執行', false));
  });

  document.getElementById('restartBtn').addEventListener('click', async () => {
    if(!confirm('確定要重新啟動 NAS 資料夾選擇器服務嗎？\\n重啟期間（約 1-2 秒）服務會短暫離線，正在選擇資料夾的其他人可能需要重新整理分頁。')) return;
    const restartBtn = document.getElementById('restartBtn');
    const refreshBtn = document.getElementById('refreshBtn');
    restartBtn.disabled = true;
    refreshBtn.disabled = true;
    document.getElementById('statusDot').className = 'status-dot pending';
    document.getElementById('statusTitle').textContent = '重新啟動中...';
    setMsg('已送出重新啟動指令，正在等待服務恢復...', true);
    const pidBeforeRestart = lastPid;
    try{
      const res = await fetch('/api/restart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      });
      const data = await res.json();
      if(!res.ok || !data.success) throw new Error(data.message || ('HTTP ' + res.status));
    }catch(error){
      setMsg('送出重新啟動指令失敗：' + error.message, false);
      restartBtn.disabled = false;
      refreshBtn.disabled = false;
      return;
    }
    let attempts = 0;
    if(pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(async () => {
      attempts += 1;
      try{
        const data = await loadStatus();
        if(data.pid !== pidBeforeRestart || pidBeforeRestart == null){
          clearInterval(pollTimer);
          pollTimer = 0;
          restartBtn.disabled = false;
          refreshBtn.disabled = false;
          setMsg('已重新啟動完成，新的 PID：' + data.pid, true);
        }
      }catch{
        // 服務重啟中，連不上是預期現象，繼續等待下一次輪詢
      }
      if(attempts >= 20 && pollTimer){
        clearInterval(pollTimer);
        pollTimer = 0;
        restartBtn.disabled = false;
        refreshBtn.disabled = false;
        setMsg('等待逾時（20 秒），服務可能沒有正常恢復，請確認 launchd 是否運作正常，或聯絡管理者用終端機執行 launchctl kickstart -k', false);
      }
    }, 1000);
  });

  loadStatus().catch(() => setMsg('讀取狀態失敗，請確認服務是否還在執行', false));
})();
</script>
</body>
</html>`;

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const config = await lib.loadConfig(args.config);
  const configDir = path.dirname(args.config);
  // 掛載路徑不能只相信設定檔：NAS 可能還沒連線、開機後尚未掛載，或被 macOS 掛成「設計部-1」。
  // 每次請求前重新確認一次；真的沒掛載就請 Finder 連線並回傳看得懂的訊息，而不是丟出 ENOENT。
  let mountRoot = config.mountRoot;
  const ensureMountRoot = async () => {
    const resolved = await lib.resolveMountRoot(config);
    if (resolved) {
      mountRoot = resolved;
      return resolved;
    }
    lib.requestMount(config);
    return '';
  };
  const mountMissingMessage = `NAS 尚未掛載（找不到「${config.expectedVolumeName || '設計部'}」）。${lib.autoMountEnabled(config) ? '已嘗試自動連線，請等幾秒後重新整理這個視窗；若跳出帳號密碼視窗，輸入一次並勾選「記住這個密碼」即可。' : '這台電腦設定為手動連線，請先在 Finder 連上 NAS 後，再重新整理這個視窗。'}`;
  const secretsPath = lib.resolvePath(configDir, config.secretsFile);
  const pickerToken = await loadOrCreatePickerToken(secretsPath);
  const port = Number(config.pickerPort) || DEFAULT_PICKER_PORT;

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    console.log(`${new Date().toISOString()} ${req.method} ${url.pathname}`);

    if (url.pathname === '/picker' || url.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(PICKER_PAGE);
      return;
    }

    if (url.pathname === '/admin') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(ADMIN_PAGE);
      return;
    }

    if (url.pathname === '/api/status') {
      if (requestToken(url) !== pickerToken) {
        sendJson(res, 401, { success: false, message: TOKEN_ERROR_MESSAGE });
        return;
      }
      const mountRootExists = Boolean(await ensureMountRoot());
      sendJson(res, 200, {
        success: true,
        pid: process.pid,
        startedAt: SERVER_STARTED_AT,
        uptimeSeconds: Math.floor((Date.now() - SERVER_STARTED_AT) / 1000),
        nodeVersion: process.version,
        port,
        mountRoot,
        mountRootExists
      });
      return;
    }

    if (url.pathname === '/api/restart' && req.method === 'POST') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (error) {
        sendJson(res, 400, { success: false, message: error.message });
        return;
      }
      if (String(body.token || '') !== pickerToken) {
        sendJson(res, 401, { success: false, message: TOKEN_ERROR_MESSAGE });
        return;
      }
      sendJson(res, 200, { success: true, message: '重啟指令已送出' });
      console.log(`${new Date().toISOString()} 收到前台重啟指令，準備結束目前行程（依賴 launchd KeepAlive 自動重新啟動）...`);
      // 留一點時間讓上面的回應確實寫出去，再結束行程；如果不是透過 launchd
      // （KeepAlive）常駐執行，行程結束後不會自動重啟，需要使用者自己手動
      // 重新執行這支程式。
      setTimeout(() => process.exit(0), 300);
      return;
    }

    if (url.pathname === '/api/list') {
      if (requestToken(url) !== pickerToken) {
        sendJson(res, 401, { success: false, message: TOKEN_ERROR_MESSAGE });
        return;
      }
      if (!(await ensureMountRoot())) {
        sendJson(res, 400, { success: false, message: mountMissingMessage });
        return;
      }
      try {
        const { absPath, relPath } = resolveSafeDir(mountRoot, url.searchParams.get('path') || '');
        const folders = await listSubfolders(absPath);
        sendJson(res, 200, { success: true, relPath, folders });
      } catch (error) {
        sendJson(res, 400, { success: false, message: error.message });
      }
      return;
    }

    if (url.pathname === '/api/default-path') {
      if (requestToken(url) !== pickerToken) {
        sendJson(res, 401, { success: false, message: TOKEN_ERROR_MESSAGE });
        return;
      }
      if (!(await ensureMountRoot())) {
        sendJson(res, 400, { success: false, message: mountMissingMessage });
        return;
      }
      try {
        const caseId = url.searchParams.get('caseId') || '';
        let client = '';
        let existingKeyword = '';
        let guessDb = null;
        let guessMeta = null;
        if (caseId) {
          try {
            const dbData = await lib.fetchDatabaseWithCase(config, caseId, { secrets: await lib.loadSecrets(lib.resolvePath(configDir, config.secretsFile)) });
            const meta = lib.findCaseMeta(dbData, caseId);
            guessDb = dbData; guessMeta = meta;
            client = meta?.client || '';
            existingKeyword = meta?.keyword || ''; // 重新開啟選擇器（換資料夾/補填關鍵字）時，先帶出這個案件目前已經存的關鍵字，讓輸入框不是空的
          } catch {
            // 讀不到案件資料庫也不影響瀏覽，只是猜不出預設路徑/既有關鍵字，從 defaultBrowseRoot 或根目錄開始
          }
        }
        const guess = await guessBrowsePath(mountRoot, config, guessDb, guessMeta || { client });
        sendJson(res, 200, { success: true, relPath: guess.relPath, matched: guess.matched, note: guess.note, keyword: existingKeyword });
      } catch (error) {
        sendJson(res, 200, { success: true, relPath: '', matched: false, note: '', keyword: '' });
      }
      return;
    }

    if (url.pathname === '/api/confirm' && req.method === 'POST') {
      if (!(await ensureMountRoot())) {
        sendJson(res, 400, { success: false, message: mountMissingMessage });
        return;
      }
      let body;
      try {
        body = await readJsonBody(req);
      } catch (error) {
        sendJson(res, 400, { success: false, message: error.message });
        return;
      }
      if (String(body.token || '') !== pickerToken) {
        sendJson(res, 401, { success: false, message: TOKEN_ERROR_MESSAGE });
        return;
      }
      const caseId = String(body.caseId || '').trim();
      if (!caseId) {
        sendJson(res, 400, { success: false, message: '缺少案件編號' });
        return;
      }
      // 前端一律送 folders 陣列（就算只有 1 筆也包成陣列）——不再接受舊版的單一
      // path/keyword 頂層欄位，這是前後端同一次改動、一起部署，不需要過渡期相容。
      const rawFolders = Array.isArray(body.folders) ? body.folders : [];
      if (!rawFolders.length) {
        sendJson(res, 400, { success: false, message: '缺少資料夾清單' });
        return;
      }
      // 每個資料夾各自獨立驗證路徑、獨立呼叫 backupSelectedFolder()——不合併成一次呼叫塞
      // 多個 path，單一資料夾驗證失敗或備份失敗都只會標記這一筆，不會讓整批請求跟著失敗，
      // 其餘資料夾仍會照常繼續處理。
      const previewJobId = lib.normalizePreviewJobId(body.previewJobId);
      const previewJob = previewJobId ? lib.createPreviewJob(previewJobId) : null;
      const results = [];
      try {
      for (let index = 0; index < rawFolders.length; index += 1) {
        const folder = rawFolders[index] || {};
        const rawPath = String(folder.path || '');
        const keyword = typeof folder.keyword === 'string' ? folder.keyword : undefined;
        let safe;
        try {
          safe = resolveSafeDir(mountRoot, rawPath);
        } catch (error) {
          results.push({ path: rawPath, keyword: keyword || '', ok: false, error: error.message });
          continue;
        }
        if (!(await dirExists(safe.absPath))) {
          results.push({ path: safe.relPath, keyword: keyword || '', ok: false, error: '選擇的資料夾不存在，請重新整理後再選一次' });
          continue;
        }
        try {
          const backup = await backupSelectedFolder({
            config, configDir, mountRoot, relPath: safe.relPath, caseId, keyword, folderIndex: index,
            onlyFiles: Array.isArray(folder.onlyFiles) ? folder.onlyFiles.map(String) : null,
            onPreviews: previewJob ? previews => lib.addPreviewsToJob(previewJob, previews, safe.relPath) : null
          });
          results.push({ path: safe.relPath, keyword: keyword || '', ok: true, backup, skip: Array.isArray(folder.skipNames) ? folder.skipNames.map(String) : [] });
        } catch (error) {
          // 就算立即備份這段整個爆炸（例如讀資料庫失敗），路徑本身已經驗證過存在，
          // 這一筆仍然標記 ok:true 讓路徑正常登記，只是 backup 標記為沒有嘗試成功；
          // 不影響其他資料夾各自的結果。
          results.push({ path: safe.relPath, keyword: keyword || '', ok: true, backup: { attempted: false, uploadedCount: 0, message: `立即備份時發生未預期錯誤：${error.message}` } });
        }
      }
      } finally {
        if (previewJob) previewJob.finished = true;
      }
      sendJson(res, 200, { success: true, results });
      return;
    }

    if (url.pathname === '/api/locate') {
      if (requestToken(url) !== pickerToken) {
        sendJson(res, 401, { success: false, message: TOKEN_ERROR_MESSAGE });
        return;
      }
      if (!(await ensureMountRoot())) {
        sendJson(res, 400, { success: false, message: mountMissingMessage });
        return;
      }
      try {
        let files = [];
        try { files = JSON.parse(url.searchParams.get('names') || '[]'); } catch { files = []; }
        files = (Array.isArray(files) ? files : []).slice(0, 60).map(item => ({ name: String(item?.name || ''), size: Number(item?.size) || 0 })).filter(item => item.name);
        let guessDb = null;
        let guessMeta = null;
        const caseId = url.searchParams.get('caseId') || '';
        if (caseId) {
          try { guessDb = await lib.fetchDatabaseWithCase(config, caseId, { secrets: await lib.loadSecrets(lib.resolvePath(configDir, config.secretsFile)) }); guessMeta = lib.findCaseMeta(guessDb, caseId); } catch { /* 查不到客戶就從預設根目錄找 */ }
        }
        const guess = await guessBrowsePath(mountRoot, config, guessDb, guessMeta);
        const hits = await lib.locateFolderByFiles(mountRoot, guess.relPath, files, { ignore: config.ignoreFolderNames });
        const best = hits[0];
        sendJson(res, 200, {
          success: true, total: files.length,
          folders: hits.slice(0, 5).map(hit => ({ path: hit.relPath, count: hit.count, sizeMatches: hit.sizeMatches })),
          keyword: best ? lib.suggestKeywordFromNames(best.matched) : ''
        });
      } catch (error) {
        sendJson(res, 200, { success: true, total: 0, folders: [], keyword: '' });
      }
      return;
    }

    if (url.pathname === '/api/thumb') {
      if (requestToken(url) !== pickerToken) {
        sendJson(res, 401, { success: false, message: TOKEN_ERROR_MESSAGE });
        return;
      }
      try {
        const safe = resolveSafeDir(mountRoot, url.searchParams.get('path') || '');
        const name = path.basename(String(url.searchParams.get('name') || ''));
        const kind = lib.classify(name, config);
        if (!name || !kind) throw new Error('不是圖片或影片');
        const data = await makeThumbnail(path.join(safe.absPath, name), kind);
        if (!data) throw new Error('無法產生縮圖');
        res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': data.length, 'Cache-Control': 'private, max-age=3600' });
        res.end(data);
      } catch (error) {
        sendJson(res, 404, { success: false, message: error.message });
      }
      return;
    }

    if (url.pathname === '/api/preview-files' && req.method === 'POST') {
      if (!(await ensureMountRoot())) {
        sendJson(res, 400, { success: false, message: mountMissingMessage });
        return;
      }
      let body;
      try { body = await readJsonBody(req); } catch (error) { sendJson(res, 400, { success: false, message: error.message }); return; }
      if (String(body.token || '') !== pickerToken) { sendJson(res, 401, { success: false, message: TOKEN_ERROR_MESSAGE }); return; }
      const caseId = String(body.caseId || '').trim();
      const rawFolders = Array.isArray(body.folders) ? body.folders : [];
      if (!caseId || !rawFolders.length) { sendJson(res, 400, { success: false, message: '缺少案件編號或資料夾清單' }); return; }
      try {
        const dbData = await lib.fetchDatabaseWithCase(config, caseId, { secrets: await lib.loadSecrets(lib.resolvePath(configDir, config.secretsFile)) });
        const folders = [];
        for (const folder of rawFolders) {
          const keyword = typeof folder.keyword === 'string' ? folder.keyword : '';
          const safe = resolveSafeDir(mountRoot, String(folder.path || ''));
          const files = await lib.listCandidateFiles({ config, folderPath: safe.absPath, keyword, dbData, caseId });
          folders.push({ path: safe.relPath, keyword, files });
        }
        sendJson(res, 200, { success: true, folders });
      } catch (error) {
        sendJson(res, 500, { success: false, message: error.message });
      }
      return;
    }

    if (url.pathname === '/api/confirm-previews') {
      if (requestToken(url) !== pickerToken) {
        sendJson(res, 401, { success: false, message: TOKEN_ERROR_MESSAGE });
        return;
      }
      const jobId = lib.normalizePreviewJobId(url.searchParams.get('jobId'));
      const snapshot = jobId ? lib.readPreviewJob(jobId, url.searchParams.get('since')) : null;
      // 還沒建立的工作（確認請求還沒送到）不算錯誤，回空清單讓頁面繼續等。
      sendJson(res, 200, snapshot ? { success: true, ...snapshot } : { success: true, items: [], next: 0, finished: false });
      return;
    }

    sendJson(res, 404, { success: false, message: '找不到這個路徑' });
  });

  server.listen(port, () => {
    console.log('=== NAS 資料夾選擇器伺服器 ===');
    console.log(`掛載根目錄：${mountRoot}`);
    console.log(`監聽埠號：${port}（辦公室內網其他機器可用這台的區網 IP + 這個埠號連線）`);
    console.log(`本機測試網址：http://localhost:${port}/picker?caseId=TEST&token=${pickerToken}`);
    console.log('按 Ctrl+C 結束。');
  });
}

main().catch(error => {
  console.error('啟動失敗：', error);
  process.exitCode = 1;
});
