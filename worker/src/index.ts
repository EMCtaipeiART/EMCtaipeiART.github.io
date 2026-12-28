import type { ApiPayload, ApiResult, RequestContext } from './types';
import { DatabaseCoordinator, isQuietHours } from './database-coordinator';
import { DuelRoom } from './duel-room';
import { PIXEL_RELAY_NAME, PixelRelay } from './pixel-relay';
import { HideSeekRoom } from './hide-room';
import { MinigameBoard } from './minigame-board';
import { goldFor } from './game-gold';
import { text } from './model';

export { DatabaseCoordinator, DuelRoom, HideSeekRoom, MinigameBoard, PixelRelay };

// 前端 Gmail 編輯器允許最多 18 MiB 原始圖片；轉成 Base64 放進 JSON 後會膨脹到約 24 MiB。
// 舊的 2 MiB 上限會讓一張普通的貼上截圖還沒進入 sendCaseMail 就被拒絕。
// 28 MiB 可容納既有 18 MiB 圖片上限的 Base64，並預留主旨、內文、簽名檔與 JSON 開銷。
const MAX_REQUEST_BYTES = 28 * 1024 * 1024;

function allowedOrigins(env: Env): Set<string> {
  return new Set(env.ALLOWED_ORIGINS.split(',').map(value => value.trim()).filter(Boolean));
}

function corsHeaders(request: Request, env: Env): Headers {
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY'
  });
  const origin = text(request.headers.get('Origin'));
  if (origin && allowedOrigins(env).has(origin)) headers.set('Access-Control-Allow-Origin', origin);
  headers.set('Vary', 'Origin');
  return headers;
}

function jsonResponse(request: Request, env: Env, body: ApiResult | Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(request, env) });
}

async function readBody(request: Request): Promise<ApiPayload> {
  const declared = Number(request.headers.get('Content-Length')) || 0;
  if (declared > MAX_REQUEST_BYTES) throw new Error('請求內容過大');
  if (!request.body) return {};
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_REQUEST_BYTES) {
      await reader.cancel();
      throw new Error('請求內容過大');
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  const raw = new TextDecoder().decode(bytes).trim();
  if (!raw) return {};
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid');
    return value as ApiPayload;
  } catch { throw new Error('JSON 格式錯誤'); }
}

function contextFor(request: Request): RequestContext {
  const url = new URL(request.url);
  return {
    baseUrl: `${url.protocol}//${url.host}`,
    origin: text(request.headers.get('Origin')),
    ip: text(request.headers.get('CF-Connecting-IP')) || 'unknown',
    userAgent: text(request.headers.get('User-Agent'))
  };
}

function tokenFrom(request: Request): string {
  return text(request.headers.get('Authorization')).replace(/^Bearer\s+/i, '');
}

function queryPayload(url: URL): ApiPayload {
  return Object.fromEntries(url.searchParams.entries());
}

async function dispatchAction(request: Request, env: Env, action: string, payload: ApiPayload): Promise<ApiResult> {
  const token = tokenFrom(request);
  // 不重複點擊：訪客指紋＝IP＋瀏覽器；只在計點擊時帶給後端，由後端加鹽雜湊後存（不存原文）。
  if (action === 'resolveShortLink') {
    if (payload.count) payload.visitor = `${text(request.headers.get('CF-Connecting-IP'))}|${text(request.headers.get('User-Agent'))}`;
    else delete payload.visitor;
  }
  if (token && !payload.editorToken && !payload.token) payload.editorToken = token;
  const stub = env.DATABASE_COORDINATOR.getByName('primary', { locationHint: 'apac' }) as DurableObjectStub<DatabaseCoordinator>;
  return stub.handle(action, payload, contextFor(request));
}

// 路徑上的短碼（可能是百分比編碼的中文）：單一段、英文數字中文，2～32 個字；不是就回空字串。
function shortCodeFromPath(pathname: string): string {
  const raw = pathname.replace(/^\/+|\/+$/g, '');
  if (!raw || raw.includes('/')) return '';
  let decoded: string;
  try { decoded = decodeURIComponent(raw).normalize('NFC'); } catch { return ''; }
  return /^[A-Za-z0-9\p{Script=Han}]{2,32}$/u.test(decoded) ? decoded : '';
}

async function handleApi(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  if (path === '/api/erp/rotation') {
    if (request.method !== 'GET') return jsonResponse(request, env, { error: 'Method Not Allowed' }, 405);
    const coordinator = env.DATABASE_COORDINATOR.getByName('primary', { locationHint: 'apac' }) as DurableObjectStub<DatabaseCoordinator>;
    const result = await coordinator.erpRotation(tokenFrom(request)) as unknown as { status: number; body: Record<string, unknown> };
    return jsonResponse(request, env, result.body, result.status);
  }
  // ERP 串接：伺服器對伺服器，用專用金鑰，並照規格回 400／401／5xx。
  if (path === '/api/erp/cases') {
    if (request.method !== 'POST') return jsonResponse(request, env, { error: 'Method Not Allowed' }, 405);
    let cases: ApiPayload;
    try { cases = await readBody(request); } catch (error) { return jsonResponse(request, env, { error: error instanceof Error ? error.message : 'JSON 格式錯誤' }, 400); }
    const coordinator = env.DATABASE_COORDINATOR.getByName('primary', { locationHint: 'apac' }) as DurableObjectStub<DatabaseCoordinator>;
    try {
      const result = await coordinator.erpCases(tokenFrom(request), cases) as unknown as { status: number; body: Record<string, unknown> };
      return jsonResponse(request, env, result.body, result.status);
    } catch (error) {
      console.error(JSON.stringify({ event: 'erp-cases-error', message: error instanceof Error ? error.message : String(error) }));
      return jsonResponse(request, env, { error: '系統暫時無法寫入，請稍後重送' }, 500);
    }
  }
  const query = queryPayload(url);
  const body = request.method === 'POST' || request.method === 'PATCH' || request.method === 'DELETE' ? await readBody(request) : {};
  const payload = { ...query, ...body };

  // 短網址專用網域：根網址導回主站；找不到的短碼顯示簡單文字頁（不是 JSON）。
  const onShortHost = url.hostname === 'go.emc-art.com';
  if (onShortHost && request.method === 'GET' && path === '/') return new Response(null, { status: 302, headers: { Location: 'https://emc-art.com/', 'Cache-Control': 'no-store' } });

  if (path === '/api' || path === '/') {
    const action = text(payload.action || 'ping');
    return jsonResponse(request, env, await dispatchAction(request, env, action, payload));
  }

  if (path === '/api/tables') {
    if (request.method !== 'GET') return jsonResponse(request, env, { ok: false, error: 'Method Not Allowed' }, 405);
    return jsonResponse(request, env, await dispatchAction(request, env, 'adminTables', payload));
  }

  const tableMatch = path.match(/^\/api\/table\/([^/]+)(?:\/([^/]+))?$/);
  if (tableMatch) {
    const table = decodeURIComponent(tableMatch[1]);
    const key = tableMatch[2] ? decodeURIComponent(tableMatch[2]) : '';
    if (request.method === 'GET') return jsonResponse(request, env, await dispatchAction(request, env, 'adminTableRows', { ...payload, table }));
    if (request.method === 'POST') return jsonResponse(request, env, await dispatchAction(request, env, 'adminTableInsert', { ...payload, table, row: payload.row || payload }));
    if (request.method === 'PATCH') return jsonResponse(request, env, await dispatchAction(request, env, 'adminTableUpdate', { ...payload, table, key, row: payload.row || payload }));
    if (request.method === 'DELETE') return jsonResponse(request, env, await dispatchAction(request, env, 'adminTableDelete', { ...payload, table, key }));
  }

  // 限時動態的圖片：後台 REELS 卡片與前台都用這個網址直接顯示。過期或下架的動態回 404。
  const storyMatch = path.match(/^\/pixel-story\/([0-9a-f-]{36})$/);
  if (request.method === 'GET' && storyMatch) {
    const result = await dispatchAction(request, env, 'pixelOfficeStoryImage', { id: storyMatch[1] });
    if (!result.ok || !text(result.base64)) return jsonResponse(request, env, { ok: false, error: 'Not Found' }, 404);
    const binary = atob(text(result.base64));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    const headers: Record<string, string> = {
      'Content-Type': text(result.mime) || 'application/octet-stream', 'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=3600', 'Cross-Origin-Resource-Policy': 'cross-origin'
    };
    // Safari 播影片一定要有 Range（分段）回應，否則不會播。
    const range = /^bytes=(\d*)-(\d*)$/.exec(text(request.headers.get('Range')));
    if (range && (range[1] || range[2])) {
      const start = range[1] ? Number(range[1]) : Math.max(0, bytes.length - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(Number(range[2]), bytes.length - 1) : bytes.length - 1;
      if (start >= bytes.length || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${bytes.length}` } });
      return new Response(bytes.slice(start, end + 1), { status: 206, headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${bytes.length}` } });
    }
    return new Response(bytes, { headers });
  }

  // 首頁頭像框的快照（關閉元宇宙時存的）：網址帶版本號，瀏覽器可以長期快取
  const avatarMatch = path.match(/^\/avatar\/([^/]{1,60})$/);   // 設計師是英文名，企劃／專案同仁是中文名（網址編碼過）
  if (request.method === 'GET' && avatarMatch) {
    const result = await dispatchAction(request, env, 'pixelOfficeAvatarGet', { name: (() => { try { return decodeURIComponent(avatarMatch[1]); } catch { return avatarMatch[1]; } })() });
    if (!result.ok || !text(result.png)) return new Response('Not Found', { status: 404 });
    const binary = atob(text(result.png)), bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Response(bytes, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable', 'Access-Control-Allow-Origin': '*' } });
  }

  const shortCode = shortCodeFromPath(path);
  if (request.method === 'GET' && shortCode) {
    const result = await dispatchAction(request, env, 'resolveShortLink', { code: shortCode, count: true });
    if (!result.ok || !text(result.url)) {
      if (onShortHost) return new Response('找不到這個短網址', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
      return jsonResponse(request, env, result, 404);
    }
    // 每次都要打到這裡才算得到點擊數，所以不能讓瀏覽器或 CDN 快取這個 302。
    return new Response(null, { status: 302, headers: { Location: text(result.url), 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
  }

  const supplementMatch = path.match(/^\/([a-d])\/(\d{8})$/i);
  if (request.method === 'GET' && supplementMatch) {
    const result = await dispatchAction(request, env, 'resolveSupplementLink', { slot: supplementMatch[1], id: supplementMatch[2] });
    if (!result.ok || !text(result.url)) return jsonResponse(request, env, result, 404);
    return Response.redirect(text(result.url), 302);
  }

  return jsonResponse(request, env, { ok: false, error: 'Not Found' }, 404);
}

// 主站網域 emc-art.com 也掛在這個 Worker 前面：單一段、英數字的路徑如果是已建立的短碼就直接 302 並計點擊；
// 其他所有請求（頁面、資產、API）原封不動轉給 GitHub Pages。任何錯誤都放行到主站，不能因為短網址壞掉而讓主站打不開。
const SITE_HOSTS = new Set(['emc-art.com', 'www.emc-art.com']);
async function handleSiteHost(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const code = (request.method === 'GET' || request.method === 'HEAD') ? shortCodeFromPath(url.pathname) : '';
  if (code) {
    try {
      const result = await dispatchAction(request, env, 'resolveShortLink', { code, count: request.method === 'GET' });
      if (result.ok && text(result.url)) return new Response(null, { status: 302, headers: { Location: text(result.url), 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
    } catch (error) {
      console.error(JSON.stringify({ event: 'short-host-error', message: error instanceof Error ? error.message : String(error) }));
    }
  }
  return fetch(request);
}

type BoardReply = { status: number; body: Record<string, unknown> };
/** 成績收下之後發遊戲幣；發幣失敗不影響成績本身。 */
async function withGameGold(env: Env, body: Record<string, unknown>, holder: string, game: string, score: number, ref: string): Promise<Record<string, unknown>> {
  try {
    const coord = env.DATABASE_COORDINATOR.getByName('primary', { locationHint: 'apac' }) as DurableObjectStub<DatabaseCoordinator>;
    return { ...body, gold: await coord.gameGoldGrant(holder, game, goldFor(game, { score }), `${game}:${ref}`) };
  } catch (error) {
    console.error(JSON.stringify({ event: 'game-gold-error', message: error instanceof Error ? error.message : String(error) }));
    return body;
  }
}

// 小遊戲排行榜：開票／提交／查榜。內容很小，限制 16 KB；所有判斷都在 MinigameBoard 裡。
const MINIGAME_MAX_BODY = 16 * 1024;
async function handleMinigames(request: Request, env: Env): Promise<Response> {
  const path = new URL(request.url).pathname;
  const stubOf = (g: unknown) => env.MINIGAME_BOARD.getByName(g === 'deadline2' ? 'dl2' : 'primary', { locationHint: 'apac' }) as DurableObjectStub<MinigameBoard>;   // 新題庫用獨立實例（既有 primary 部署後不會重啟）
  const stub = stubOf('');
  const send = (r: { status: number; body: Record<string, unknown> }) => jsonResponse(request, env, r.body, r.status);
  try {
    if (path === '/minigames/board') {
      if (request.method !== 'GET') return jsonResponse(request, env, { ok: false, error: 'method' }, 405);
      const q = new URL(request.url).searchParams;
      return send(await stubOf(q.get('game')).board({ game: q.get('game'), range: q.get('range') }));
    }
    if (path === '/minigames/exp' && request.method === 'GET') return send(await (env.MINIGAME_BOARD.getByName('expedition', { locationHint: 'apac' }) as DurableObjectStub<MinigameBoard>).expGet());
    if (path === '/minigames/fps' && request.method === 'GET') return send(await (env.MINIGAME_BOARD.getByName('fps', { locationHint: 'apac' }) as DurableObjectStub<MinigameBoard>).fpsGet({ range: new URL(request.url).searchParams.get('range') }));
    if (path === '/minigames/kartsave' && request.method === 'GET') return send(await (env.MINIGAME_BOARD.getByName('fps', { locationHint: 'apac' }) as DurableObjectStub<MinigameBoard>).kartSaveTop());
    if (path === '/minigames/chairroom' && request.method === 'GET') return send(await (env.MINIGAME_BOARD.getByName('fps', { locationHint: 'apac' }) as DurableObjectStub<MinigameBoard>).chairRoom({}));
    if (path === '/minigames/chairsave' && request.method === 'GET') return send(await (env.MINIGAME_BOARD.getByName('fps', { locationHint: 'apac' }) as DurableObjectStub<MinigameBoard>).chairTop());
    if (path === '/minigames/fpssave' && request.method === 'GET') return send(await (env.MINIGAME_BOARD.getByName('fps', { locationHint: 'apac' }) as DurableObjectStub<MinigameBoard>).fpsSaveTop());
    if (path === '/minigames/top3') {
      if (request.method !== 'GET') return jsonResponse(request, env, { ok: false, error: 'method' }, 405);
      return send(await stub.top3({ range: new URL(request.url).searchParams.get('range') }));
    }
    if (path === '/minigames/fridge' && request.method === 'GET') { const q = new URL(request.url).searchParams; return send(await stub.fridge({ floor: q.get('floor'), since: q.get('since') })); }
    if ((path === '/minigames/exp' || path === '/minigames/fps' || path === '/minigames/fpssave' || path === '/minigames/kartsave' || path === '/minigames/chairsave' || path === '/minigames/chairroom') && request.method !== 'POST') return jsonResponse(request, env, { ok: false, error: 'method' }, 405);
    if (path !== '/minigames/play' && path !== '/minigames/exp' && path !== '/minigames/fps' && path !== '/minigames/fpssave' && path !== '/minigames/kartsave' && path !== '/minigames/chairsave' && path !== '/minigames/chairroom' && path !== '/minigames/run' && path !== '/minigames/fridge' && path !== '/minigames/submit') return jsonResponse(request, env, { ok: false, error: 'not-found' }, 404);
    if (request.method !== 'POST') return jsonResponse(request, env, { ok: false, error: 'method' }, 405);
    if ((Number(request.headers.get('Content-Length')) || 0) > MINIGAME_MAX_BODY) return jsonResponse(request, env, { ok: false, error: 'too-large' }, 413);
    const raw = await request.text();
    if (raw.length > MINIGAME_MAX_BODY) return jsonResponse(request, env, { ok: false, error: 'too-large' }, 413);
    let body: Record<string, unknown>;
    try { const v = JSON.parse(raw); if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('shape'); body = v; }
    catch { return jsonResponse(request, env, { ok: false, error: 'bad-json' }, 400); }
    if (path === '/minigames/play') {
      // 遊玩紀錄：名字只認伺服器驗證過的登入帳號，其餘一律記為訪客
      let account = '';
      if (typeof body.token === 'string' && body.token) {
        const coord = env.DATABASE_COORDINATOR.getByName('primary', { locationHint: 'apac' }) as DurableObjectStub<DatabaseCoordinator>;
        account = await coord.minigameViewer(body.token);
      }
      return send(await (env.MINIGAME_BOARD.getByName('playlog', { locationHint: 'apac' }) as DurableObjectStub<MinigameBoard>).playBeat({ beat: { sid: body.sid, game: body.game, device: body.device, secs: body.secs, touch: body.touch }, account, ip: request.headers.get('CF-Connecting-IP') || 'unknown' }));
    }
    if (path === '/minigames/fridge') return send(await stub.fridgeAct({ action: body.action, slot: body.slot, nick: body.nick, floor: body.floor }));
    if (path === '/minigames/fps') {
      // 辦公室槍戰：帶登入 token 才算（由主站驗證出帳號）；沒登入的不記錄，只回榜單
      let account = '';
      if (typeof body.token === 'string' && body.token) {
        const coord = env.DATABASE_COORDINATOR.getByName('primary', { locationHint: 'apac' }) as DurableObjectStub<DatabaseCoordinator>;
        account = await coord.minigameViewer(body.token);
      }
      return send(await (env.MINIGAME_BOARD.getByName('fps', { locationHint: 'apac' }) as DurableObjectStub<MinigameBoard>).fpsSubmit({ nick: account, win: body.win, dmg: body.dmg, kills: body.kills, hero: body.hero, mode: body.mode, diff: body.diff, secs: body.secs, ip: request.headers.get('CF-Connecting-IP') || 'unknown' }));
    }
    if (path === '/minigames/kartsave') {
      let account = '';
      if (typeof body.token === 'string' && body.token) {
        const coord = env.DATABASE_COORDINATOR.getByName('primary', { locationHint: 'apac' }) as DurableObjectStub<DatabaseCoordinator>;
        account = await coord.minigameViewer(body.token);
      }
      return send(await (env.MINIGAME_BOARD.getByName('fps', { locationHint: 'apac' }) as DurableObjectStub<MinigameBoard>).kartSaveSync({ account, save: body.save }));
    }
    if (path === '/minigames/chairroom') {
      // 椅戰到底公開房間：房主名字一律用登入帳號（沒登入顯示「訪客」），不信任前端送的名字
      let host = '';
      if (typeof body.token === 'string' && body.token) {
        const coord = env.DATABASE_COORDINATOR.getByName('primary', { locationHint: 'apac' }) as DurableObjectStub<DatabaseCoordinator>;
        host = await coord.minigameViewer(body.token);
      }
      return send(await (env.MINIGAME_BOARD.getByName('fps', { locationHint: 'apac' }) as DurableObjectStub<MinigameBoard>).chairRoom({ op: body.op, room: body.room, key: body.key, n: body.n, ot: body.ot, state: body.state, host }));
    }
    if (path === '/minigames/chairsave') {
      // 椅戰到底：大廳戰績與線上名單。只有驗證出登入帳號才寫入；沒登入只回公開排行
      let account = '';
      if (typeof body.token === 'string' && body.token) {
        const coord = env.DATABASE_COORDINATOR.getByName('primary', { locationHint: 'apac' }) as DurableObjectStub<DatabaseCoordinator>;
        account = await coord.minigameViewer(body.token);
      }
      return send(await (env.MINIGAME_BOARD.getByName('fps', { locationHint: 'apac' }) as DurableObjectStub<MinigameBoard>).chairSync({ account, prof: body.prof, run: body.run, state: body.state, save: body.save }));
    }
    if (path === '/minigames/fpssave') {
      // 辦公室槍戰（打怪版）的帳號紀錄：只有驗證出登入帳號才讀寫
      let account = '';
      if (typeof body.token === 'string' && body.token) {
        const coord = env.DATABASE_COORDINATOR.getByName('primary', { locationHint: 'apac' }) as DurableObjectStub<DatabaseCoordinator>;
        account = await coord.minigameViewer(body.token);
      }
      return send(await (env.MINIGAME_BOARD.getByName('fps', { locationHint: 'apac' }) as DurableObjectStub<MinigameBoard>).fpsSaveSync({ account, save: body.save, room: body.room, bye: body.bye, lobby: body.lobby }));
    }
    if (path === '/minigames/exp') {
      // 帶登入 token 就由主站驗證出帳號；驗不到（沒登入／過期）一律記為「未登入」
      let account = '';
      if (typeof body.token === 'string' && body.token) {
        const coord = env.DATABASE_COORDINATOR.getByName('primary', { locationHint: 'apac' }) as DurableObjectStub<DatabaseCoordinator>;
        account = await coord.minigameViewer(body.token);
      }
      const result = await (env.MINIGAME_BOARD.getByName('expedition', { locationHint: 'apac' }) as DurableObjectStub<MinigameBoard>).expSubmit({ nick: account || '未登入', score: body.score, secs: body.secs, ip: request.headers.get('CF-Connecting-IP') || 'unknown' }) as unknown as BoardReply;
      if (!account || result.status !== 200) return send(result);
      // 遠征隊沒有場次編號：同一組分數與時間一天內只發一次
      return send({ status: 200, body: await withGameGold(env, result.body, account, 'exp', Math.floor(Number(body.score)), `${new Date().toISOString().slice(0, 10)}:${Math.floor(Number(body.score))}:${Math.floor(Number(body.secs))}`) });
    }
    if (path === '/minigames/run') {
      // 有帶登入 token：由主站資料庫驗證出帳號本人的名字，排行榜以帳號為準（跨裝置同一人）
      let account = '';
      if (typeof body.token === 'string' && body.token) {
        const coord = env.DATABASE_COORDINATOR.getByName('primary', { locationHint: 'apac' }) as DurableObjectStub<DatabaseCoordinator>;
        account = await coord.minigameViewer(body.token);
      }
      return send(await stubOf(body.game).startRun({ game: body.game, device: body.device, nick: body.nick, account, ip: request.headers.get('CF-Connecting-IP') || 'unknown' }));
    }
    const result = await stubOf(body.game).submit({ runId: body.runId, device: body.device, log: body.log }) as unknown as BoardReply;
    const { goldFor: owed, ...reply } = result.body as Record<string, unknown> & { goldFor?: { holder: string; game: string; ref: string } };
    return send({ status: result.status, body: owed ? await withGameGold(env, reply, owed.holder, owed.game, Number(reply.score), owed.ref) : reply });
  } catch (error) {
    console.error(JSON.stringify({ event: 'minigames-error', message: error instanceof Error ? error.message : String(error) }));
    return jsonResponse(request, env, { ok: false, error: 'server-error' }, 500);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (SITE_HOSTS.has(new URL(request.url).hostname)) return handleSiteHost(request, env);
    const origin = text(request.headers.get('Origin'));
    if (origin && !allowedOrigins(env).has(origin)) return jsonResponse(request, env, { ok: false, error: '不允許的網站來源' }, 403);
    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket' && new URL(request.url).pathname === '/ws') {
      const stub = env.DATABASE_COORDINATOR.getByName('primary', { locationHint: 'apac' }) as DurableObjectStub<DatabaseCoordinator>;
      return stub.fetch(request);
    }
    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket' && new URL(request.url).pathname === '/relay') {
      return env.PIXEL_RELAY.getByName(PIXEL_RELAY_NAME, { locationHint: 'wnam' }).fetch(request);
    }
    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket' && new URL(request.url).pathname === '/duel') {
      const room = text(new URL(request.url).searchParams.get('room')).toUpperCase();
      if (!/^[A-Z0-9]{6}$/.test(room)) return new Response('Bad room', { status: 400 });
      return env.DUEL_ROOM.getByName(room, { locationHint: 'apac' }).fetch(request);
    }
    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket' && new URL(request.url).pathname === '/hideseek') {
      const room = text(new URL(request.url).searchParams.get('room')).toUpperCase();
      if (!/^[A-Z0-9]{6}$/.test(room)) return new Response('Bad room', { status: 400 });
      return env.HIDESEEK_ROOM.getByName(room, { locationHint: 'apac' }).fetch(request);
    }
    if (request.method === 'OPTIONS') {
      const headers = corsHeaders(request, env);
      headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
      // 每一次帶 Content-Type: application/json 的呼叫前面都會先跑一輪 preflight。從台北到這個
      // Worker 的入口（聖荷西）一來回就要 140 ms 上下，600 秒的快取等於使用者每用十分鐘就重付一次。
      // 7200 是 Chrome 的上限，設更大也只會被砍到 7200。
      headers.set('Access-Control-Max-Age', '7200');
      headers.delete('Content-Type');
      return new Response(null, { status: 204, headers });
    }
    if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(request.method)) return jsonResponse(request, env, { ok: false, error: 'Method Not Allowed' }, 405);
    if (new URL(request.url).pathname.startsWith('/minigames/')) return handleMinigames(request, env);
    if (request.method === 'GET' && new URL(request.url).pathname === '/api/auction-image') {
      const stub = env.DATABASE_COORDINATOR.getByName('primary', { locationHint: 'apac' }) as DurableObjectStub<DatabaseCoordinator>;
      const image = await stub.auctionImageGet(text(new URL(request.url).searchParams.get('id')));
      if (!image) return new Response('Not found', { status: 404 });
      return new Response(image.data, { headers: { 'Content-Type': image.mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
    }
    try { return await handleApi(request, env); }
    catch (error) {
      console.error(JSON.stringify({ event: 'request-error', message: error instanceof Error ? error.message : String(error) }));
      return jsonResponse(request, env, { ok: false, error: error instanceof Error ? error.message : String(error) }, 200);
    }
  },
  // Cron Trigger（cloudflare.config.ts 的 triggers.scheduled，每分鐘一次）——寄信/回信「指定排程時間」功能的實際
  // 寄出入口，不經過一般的 fetch()/handleApi() 那條路（背景排程沒有使用者 session、也不是一次 HTTP 請求），
  // 直接呼叫 DatabaseCoordinator 這個具名 Durable Object 上公開的 runScheduledDispatch()。
  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    const stub = env.DATABASE_COORDINATOR.getByName('primary', { locationHint: 'apac' }) as DurableObjectStub<DatabaseCoordinator>;
    try {
      const result = await stub.runScheduledDispatch();
      console.log(JSON.stringify({ event: 'scheduled-mail-dispatch', ...result }));
    } catch (error) {
      console.error(JSON.stringify({ event: 'scheduled-mail-dispatch-error', message: error instanceof Error ? error.message : String(error) }));
    }
    // ERP 串接：補綁信件串、把狀態變更通知 ERP（沒設定 ERP_API_KEY 時什麼都不做）。
    try { const erp = await stub.runErpSync(); if (erp.bound || erp.sent || erp.failed) console.log(JSON.stringify({ event: 'erp-sync', ...erp })); } catch (error) {
      console.error(JSON.stringify({ event: 'erp-sync-error', message: error instanceof Error ? error.message : String(error) }));
    }
    // 福利品競標：到時間自動結標（得標者產生兌換碼並寄信）。
    try { const auction = await stub.runAuctionSweep(); if (auction.ended) console.log(JSON.stringify({ event: 'auction-sweep', ...auction })); } catch (error) {
      console.error(JSON.stringify({ event: 'auction-sweep-error', message: error instanceof Error ? error.message : String(error) }));
    }
    // 福利品每月發幣（預設關閉，開啟後每月一次）。
    try { const w = await stub.runWelfareMonthlyGrant(); if (w.granted) console.log(JSON.stringify({ event: 'welfare-grant', ...w })); } catch (error) {
      console.error(JSON.stringify({ event: 'welfare-grant-error', message: error instanceof Error ? error.message : String(error) }));
    }
    // 小幫手紀錄保留 180 天：每天只清理一次（DO 內自己記日期）。
    try { await stub.runAssistantCleanup(); } catch (error) {
      console.error(JSON.stringify({ event: 'assistant-cleanup-error', message: error instanceof Error ? error.message : String(error) }));
    }
    // 資料遷移：「已取消」狀態已併入「暫停中」，把殘留的案件改掉（沒有殘留時什麼都不做）。
    try {
      const migration = await stub.runStatusMigration();
      if ((migration as { migrated?: number }).migrated) console.log(JSON.stringify({ event: 'status-migration', result: migration }));
    } catch (error) {
      console.error(JSON.stringify({ event: 'status-migration-error', message: error instanceof Error ? error.message : String(error) }));
    }
    // 操作紀錄：佇列批次寫入 GitHub（audit-log.json）。失敗只記 log，下一分鐘再試。
    try {
      const audit = await stub.runAuditFlush();
      if (audit.written) console.log(JSON.stringify({ event: 'audit-log-flush', ...audit }));
    } catch (error) {
      console.error(JSON.stringify({ event: 'audit-log-flush-error', message: error instanceof Error ? error.message : String(error) }));
    }
    // 每週加密備份 Durable Object 內的資料（記事本、專案分配、值日替換）到 GitHub。沒設定 NOTEBOOK_KEY 或未到期時什麼都不做。
    try {
      const backup = await stub.runBackup();
      if (backup.status === 'written') console.log(JSON.stringify({ event: 'do-backup', ...backup }));
    } catch (error) {
      console.error(JSON.stringify({ event: 'do-backup-error', message: error instanceof Error ? error.message : String(error) }));
    }
    // 限時動態：到期或被移除的內容先備份到 Google Drive，成功才從資料庫清掉。
    try {
      const backup = await stub.runPixelOfficeStoryBackup();
      if ((backup as { due?: number }).due) console.log(JSON.stringify({ event: 'pixel-office-story-backup', result: backup }));
    } catch (error) {
      console.error(JSON.stringify({ event: 'pixel-office-story-backup-error', message: error instanceof Error ? error.message : String(error) }));
    }
    // 像素辦公室：行事曆上有會議的人自動顯示「會議」。失敗只記 log，不影響寄信排程。
    try {
      const calendar = await stub.runPixelOfficeCalendarSync();
      console.log(JSON.stringify({ event: 'pixel-office-calendar-sync', result: calendar }));
    } catch (error) {
      console.error(JSON.stringify({ event: 'pixel-office-calendar-sync-error', message: error instanceof Error ? error.message : String(error) }));
    }
    // 平台幣：完成案件的積分記入帳本（每 10 分鐘一次，已記過的不會重複）。
    if (new Date().getUTCMinutes() % 10 === 0) {
      try {
        const earn = await stub.runCoinEarnSync();
        if ((earn as { added?: number }).added) console.log(JSON.stringify({ event: 'coin-earn-sync', result: earn }));
      } catch (error) {
        console.error(JSON.stringify({ event: 'coin-earn-sync-error', message: error instanceof Error ? error.message : String(error) }));
      }
    }
    // 值日生：每月 1 號自動替值日生預約會議室 H 並建立兩場雙週會（需要值日生已連接 Google 且授權行事曆寫入）。
    try {
      const duty = await stub.runDutyBooking();
      if (duty.attempted) console.log(JSON.stringify({ event: 'duty-booking', ...duty }));
    } catch (error) {
      console.error(JSON.stringify({ event: 'duty-booking-error', message: error instanceof Error ? error.message : String(error) }));
    }
    // 即時推送：上面這些背景變動（行事曆切換、限時動態到期…）有結果就通知前台。
    // 夜間（台北 20:00～08:00）每 5 分鐘才比對一次，降低每日讀取量。
    if (isQuietHours(Date.now()) && new Date().getUTCMinutes() % 5 !== 0) return;
    try { await stub.runPixelPush(); } catch (error) {
      console.error(JSON.stringify({ event: 'pixel-office-push-error', message: error instanceof Error ? error.message : String(error) }));
    }
  }
} satisfies ExportedHandler<Env>;
