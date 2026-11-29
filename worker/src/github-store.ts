import { stringifyDatabaseForStorage } from '../../backend/schema.mjs';
import { normalizeSnapshot, text } from './model';
import { AUDIT_FILE, AUDIT_MAX_ROWS, type AuditEntry } from './audit';
import type { DatabaseSnapshot, GitHubCommitResult, StoredSnapshot } from './types';

const GITHUB_API_VERSION = '2022-11-28';

function databaseApiUrl(env: Env): string {
  const owner = encodeURIComponent(env.GITHUB_OWNER);
  const repo = encodeURIComponent(env.GITHUB_REPO);
  const path = env.GITHUB_DATABASE_PATH.split('/').map(encodeURIComponent).join('/');
  return `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;
}

function githubHeaders(env: Env, accept = 'application/vnd.github+json'): Headers {
  const headers = new Headers({
    Accept: accept,
    'X-GitHub-Api-Version': GITHUB_API_VERSION,
    'User-Agent': 'machi-design-api-worker'
  });
  if (text(env.GITHUB_TOKEN)) headers.set('Authorization', `Bearer ${env.GITHUB_TOKEN}`);
  return headers;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

function base64ToUtf8(value: string): string {
  const binary = atob(value.replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new TextDecoder().decode(bytes);
}

function encodedDatabase(database: DatabaseSnapshot): string {
  const json = stringifyDatabaseForStorage(database);
  return bytesToBase64(new TextEncoder().encode(json));
}

async function githubError(response: Response, label: string): Promise<Error> {
  const data = await response.json().catch(() => ({})) as Record<string, unknown>;
  const message = text(data.message) || `HTTP ${response.status}`;
  const error = new Error(`${label}失敗：${message}`);
  Object.assign(error, { status: response.status, github: data });
  return error;
}

export async function loadGitHubDatabaseAtCommit(env: Env, commitSha: string): Promise<Record<string, unknown>> {
  if (!/^[0-9a-fA-F]{7,40}$/.test(commitSha)) throw new Error('Invalid commitSha');
  if (!text(env.GITHUB_TOKEN)) throw new Error('GITHUB_TOKEN is required');
  const url = new URL(databaseApiUrl(env));
  url.searchParams.set('ref', commitSha);
  const response = await fetch(url, { method: 'GET', headers: githubHeaders(env, 'application/vnd.github.raw+json'), redirect: 'follow' });
  if (!response.ok) throw await githubError(response, 'Read GitHub JSON');
  const data = await response.json() as Record<string, unknown>;
  if (!data || typeof data !== 'object' || Array.isArray(data) || !data.tables || typeof data.tables !== 'object') throw new Error('Invalid GitHub JSON');
  const { internal: _internal, ...database } = data;
  return database;
}

export async function loadGitHubDatabase(env: Env): Promise<StoredSnapshot> {
  const url = new URL(databaseApiUrl(env));
  url.searchParams.set('ref', env.GITHUB_BRANCH);
  const response = await fetch(url, {
    method: 'GET',
    headers: githubHeaders(env),
    redirect: 'follow'
  });
  if (!response.ok) throw await githubError(response, '讀取 GitHub JSON');
  const data = await response.json() as Record<string, unknown>;
  const sha = text(data.sha);
  if (text(data.type) !== 'file' || !sha) throw new Error('GitHub JSON 回傳格式不正確');
  let json = '';
  if (text(data.content)) {
    json = base64ToUtf8(text(data.content));
  } else {
    const rawResponse = await fetch(url, {
      method: 'GET',
      headers: githubHeaders(env, 'application/vnd.github.raw+json'),
      redirect: 'follow'
    });
    if (!rawResponse.ok) throw await githubError(rawResponse, '讀取 GitHub JSON 內容');
    json = await rawResponse.text();
  }
  let parsed: unknown;
  try { parsed = JSON.parse(json); } catch { throw new Error('GitHub JSON 內容無法解析'); }
  return { database: normalizeSnapshot(parsed), sha };
}

export async function commitGitHubDatabase(
  env: Env,
  database: DatabaseSnapshot,
  sha: string,
  message: string
): Promise<GitHubCommitResult> {
  if (!text(env.GITHUB_TOKEN)) throw new Error('Cloudflare Worker 尚未設定 GITHUB_TOKEN Secret');
  const response = await fetch(databaseApiUrl(env), {
    method: 'PUT',
    headers: new Headers({ ...Object.fromEntries(githubHeaders(env)), 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      message: text(message) || 'data: update via Cloudflare Worker',
      content: encodedDatabase(database),
      sha,
      branch: env.GITHUB_BRANCH,
      committer: { name: 'Machi Design API', email: 'machi.chen@emctaipei.com' }
    })
  });
  if (!response.ok) throw await githubError(response, '寫入 GitHub JSON');
  const data = await response.json() as Record<string, unknown>;
  const content = data.content as Record<string, unknown> | undefined;
  const commit = data.commit as Record<string, unknown> | undefined;
  const nextSha = text(content?.sha);
  if (!nextSha) throw new Error('GitHub 寫入成功但未回傳檔案 SHA');
  return { database, sha: nextSha, commitSha: text(commit?.sha) };
}

function auditApiUrl(env: Env): string {
  const parts = env.GITHUB_DATABASE_PATH.split('/');
  parts[parts.length - 1] = AUDIT_FILE;
  return `https://api.github.com/repos/${encodeURIComponent(env.GITHUB_OWNER)}/${encodeURIComponent(env.GITHUB_REPO)}/contents/${parts.map(encodeURIComponent).join('/')}`;
}

/** 讀取操作紀錄檔（還不存在就回空陣列） */
export async function loadAuditFile(env: Env): Promise<{ rows: AuditEntry[]; sha: string }> {
  const url = new URL(auditApiUrl(env));
  url.searchParams.set('ref', env.GITHUB_BRANCH);
  const response = await fetch(url, { method: 'GET', headers: githubHeaders(env, 'application/vnd.github.raw+json'), redirect: 'follow' });
  if (response.status === 404) return { rows: [], sha: '' };
  if (!response.ok) throw await githubError(response, '讀取操作紀錄');
  const json = await response.text();
  const meta = await fetch(url, { method: 'GET', headers: githubHeaders(env), redirect: 'follow' });
  const sha = meta.ok ? text(((await meta.json()) as Record<string, unknown>).sha) : '';
  let parsed: unknown = {};
  try { parsed = JSON.parse(json); } catch { /* 損毀就當空的，下面會重寫 */ }
  const rows = Array.isArray((parsed as { rows?: unknown }).rows) ? (parsed as { rows: AuditEntry[] }).rows : [];
  return { rows, sha };
}

/** 把一批紀錄接在操作紀錄檔後面（只留最近 AUDIT_MAX_ROWS 筆），回傳寫入後的筆數 */
export async function appendAuditFile(env: Env, entries: AuditEntry[]): Promise<number> {
  if (!entries.length) return 0;
  if (!text(env.GITHUB_TOKEN)) throw new Error('Cloudflare Worker 尚未設定 GITHUB_TOKEN Secret');
  const current = await loadAuditFile(env);
  const rows = current.rows.concat(entries).slice(-AUDIT_MAX_ROWS);
  const json = JSON.stringify({ schemaVersion: 1, updatedAt: new Date().toISOString(), rows });
  const body: Record<string, unknown> = {
    message: `data: audit log +${entries.length}`,
    content: bytesToBase64(new TextEncoder().encode(json)),
    branch: env.GITHUB_BRANCH,
    committer: { name: 'Machi Design API', email: 'machi.chen@emctaipei.com' }
  };
  if (current.sha) body.sha = current.sha;
  const response = await fetch(auditApiUrl(env), {
    method: 'PUT',
    headers: new Headers({ ...Object.fromEntries(githubHeaders(env)), 'Content-Type': 'application/json' }),
    body: JSON.stringify(body)
  });
  if (!response.ok) throw await githubError(response, '寫入操作紀錄');
  return rows.length;
}

/** 備份檔（加密後的 Durable Object 資料）與資料庫放在同一個資料夾 */
export const BACKUP_FILE = 'do-backup.enc.json';
function backupApiUrl(env: Env): string {
  const parts = env.GITHUB_DATABASE_PATH.split('/');
  parts[parts.length - 1] = BACKUP_FILE;
  return `https://api.github.com/repos/${encodeURIComponent(env.GITHUB_OWNER)}/${encodeURIComponent(env.GITHUB_REPO)}/contents/${parts.map(encodeURIComponent).join('/')}`;
}

export async function loadBackupFile(env: Env): Promise<{ content: string; sha: string }> {
  const url = new URL(backupApiUrl(env));
  url.searchParams.set('ref', env.GITHUB_BRANCH);
  const meta = await fetch(url, { method: 'GET', headers: githubHeaders(env), redirect: 'follow' });
  if (meta.status === 404) return { content: '', sha: '' };
  if (!meta.ok) throw await githubError(meta, '讀取備份檔');
  const sha = text(((await meta.json()) as Record<string, unknown>).sha);
  const raw = await fetch(url, { method: 'GET', headers: githubHeaders(env, 'application/vnd.github.raw+json'), redirect: 'follow' });
  if (!raw.ok) throw await githubError(raw, '讀取備份檔');
  return { content: await raw.text(), sha };
}

export async function saveBackupFile(env: Env, content: string): Promise<void> {
  if (!text(env.GITHUB_TOKEN)) throw new Error('Cloudflare Worker 尚未設定 GITHUB_TOKEN Secret');
  const current = await loadBackupFile(env);
  const body: Record<string, unknown> = {
    message: 'data: encrypted backup',
    content: bytesToBase64(new TextEncoder().encode(content)),
    branch: env.GITHUB_BRANCH,
    committer: { name: 'Machi Design API', email: 'machi.chen@emctaipei.com' }
  };
  if (current.sha) body.sha = current.sha;
  const response = await fetch(backupApiUrl(env), {
    method: 'PUT',
    headers: new Headers({ ...Object.fromEntries(githubHeaders(env)), 'Content-Type': 'application/json' }),
    body: JSON.stringify(body)
  });
  if (!response.ok) throw await githubError(response, '寫入備份檔');
}

/** 只供已驗證的資料檔讀取使用；呼叫端必須先驗證白名單。 */
export async function loadGitHubDataFile(env: Env, file: string, fetchImpl: typeof fetch = fetch): Promise<unknown> {
  if (!text(env.GITHUB_TOKEN)) throw new Error('尚未設定資料讀取憑證');
  const path = `data/${file}.json`.split('/').map(encodeURIComponent).join('/');
  const url = new URL(`https://api.github.com/repos/${encodeURIComponent(env.GITHUB_OWNER)}/${encodeURIComponent(env.GITHUB_REPO)}/contents/${path}`);
  url.searchParams.set('ref', env.GITHUB_BRANCH);
  let response: Response;
  try { response = await fetchImpl(url, { method: 'GET', headers: githubHeaders(env, 'application/vnd.github.raw+json'), redirect: 'follow' }); }
  catch { throw new Error('資料檔讀取失敗'); }
  if (!response.ok) throw new Error(`資料檔讀取失敗（HTTP ${response.status}）`);
  try { return JSON.parse(await response.text()); } catch { throw new Error('資料檔 JSON 格式錯誤'); }
}
