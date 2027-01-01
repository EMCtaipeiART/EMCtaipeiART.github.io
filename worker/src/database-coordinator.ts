import { cleanHeadsSave, mergeHeadsSave, type HeadsSave } from './heads-save';
import { lobbyList, lobbyWait, type LobbyEntry } from './heads-lobby';
import { challengesFor, createChallenge, prune as pruneChallenges, replyChallenge, type HeadsChallenge } from './heads-challenge';
import { safeDesk, seatOf, padOf } from '../../office-merge/desk-items.js';
import { badges, safeLayout } from '../../office-merge/gallery.js';
import { codeGithubSource } from './code-github-source';
import { COLLAB_SHARE_PREFIX, collabShareData, type CollabShare } from './collab-share';
import { pixelFrame, sessionMatchesName, type PixelGate } from './pixel-ws';
import { DurableObject } from 'cloudflare:workers';
import { getNewsTicker } from './assistant-news';
import { getChangeLog } from './assistant-changes';
import { FEATURE_TIPS } from './assistant-knowledge';
import { ROLE_TIPS, roleOf } from './assistant-role';
import { assistantChat, assistantToday, assistantLogsReport, assistantUsageReport, cleanupAssistantStorage, deleteNote, listGaps, listNotes, saveNote, updateGap, recordFeedback } from './assistant';
import { DEFAULT_CUSTOMER_CC_EMAILS, latestSystemAnnouncement, publicSystemAnnouncement, systemAnnouncementReadRecords, TABLE_SCHEMAS } from '../../backend/schema.mjs';
import { normalizeDesignType, splitDetailValues } from '../../backend/weighting.mjs';
import {
  VERSION, ACCESS_CAPABILITIES, ACCESS_PAGES, ACCESS_ROLE_TEMPLATES, ISSUE_STATUSES, SUPPLEMENT_SLOTS,
  SHORTCUT_ADMIN_ACCOUNT, SHORTCUT_TESTER_ACCOUNT,
  accessList, accessProfile, activeReel, canonicalAccount, findReelIndex, newCustomerDefaults,
  generateShortCode, normalizeShortCode, normalizeShortVisibility, shortUtm, withUtm, hasCapability, hasRowCapability, isHttpUrl, issueRow, monthFromDate, nextCaseId, normalizeSnapshot, pruneIdempotency,
  nowTaipei, parseComments, publicReel, recalculateDatabaseModificationCounts, recalculateDatabaseWeights, reelFileId, requireCapability,
  designerRowsForGroup, isDesignerSettingsRow, isManager, matchesCustomerEditRule,
  rowYear, settingsResponse, settingsRow, splitNames, syncSupplementLinks, tableNames,
  text, toApiRow, toSheetRow, unique, updateSettingsRow, weightRules,
  normalizeSignaturePresetsValue, normalizeSignaturePresetDefaultValue, normalizeNicknameMapValue, normalizeDepartmentName, normalizeSettingsDepartments, normalizeCaseStatuses,
  isAllowedLoginAccount,
} from './model';
import { commitGitHubDatabase, loadGitHubDatabase, loadGitHubDatabaseAtCommit, loadGitHubDataFile, appendAuditFile, loadAuditFile, loadBackupFile, saveBackupFile } from './github-store';
import { auditActor, diffAudit, maskRecipients, type AuditEntry } from './audit';
import { POINT_PRICE, openNextRound, assertNotBlocked, getAuctionUser, grantItem, setAuctionUser, taipeiMonthKey, userLimit, saveAuctionImage, AUCTION_DEFAULTS, auctionGetItem, monthlyUsed, redeemNow, ensureAuctionV2, cancelAuction, cancelOrder, cleanAuctionInput, endAuctionNow, ensureAuctionTables, extendOrder, placeBid, publicItem, publicOrder, redeemOrder, resendOrderMail, sweepAuctions, type AuctionCtx, type AuctionItem, type AuctionOrder } from './auction';
import { DUTY_ATTENDEES, DUTY_ERIC_EMAIL, DUTY_ROOM_EMAIL, dutyEventBody, dutyMeetings, dutyMonthKey, dutyOf, isDutyName, type DutyMeeting, type DutyOverrides } from './duty';
import { RICH_OPS, richAct, richKey, richNew, richView, type RichDone, type RichState } from './newyear-rich';
import { FIELD_KEY, FOLK_KEY, herdArea, herdBuy, herdCount, herdFade, herdFolkFor, herdGreet, herdPost, herdKey, herdMark, herdNew, herdPass, herdRegions, herdRide, herdSettle, herdSync, herdTrail, GRAND_KEY, ISLE_KEY, LAND_PREFIX, landKey, WAR_KEY, type Herd, type HerdFolk, type HerdGrand, type HerdIsle, type HerdLand } from './newyear-herd';
import { guardOf, settle as warSettle, view as warView, warAct, type WarState } from '../../newyear/herd-war.js';
import { arrive, type Box, boxKey, happen, say as herdSay, seen as herdSeen, type Thread, threadKey, whisper, WIRE_KEY, wireFor, wireOf } from './newyear-herd-talk';
import { goHome } from '../../newyear/herd-rules.js';
import { syncGold, goldFor, goldResult, goldWalletKey, grantGold, readWallet, type GameGoldResult, type GameGoldWallet } from './game-gold';
import { addMouseTossMatch, buyTossItem, equipTossItems, MOUSE_TOSS_KEY, mouseTossRows, readBag, tossBagKey, TOSS_LOAD_MAX, TOSS_PRICES, useTossItem, type MouseTossBoard, type TossBag } from './mouse-toss';
import { closeRain, isNoonRain, openRain, RAIN_BOARD_KEY, rainRows, rainRunsKey, type RainBoard, type RainRun } from './newyear-rain';
import { type BeastBoard, beastDue } from './newyear-beast';
import { NEWYEAR_GAMES, type NewyearBoard } from './newyear-games';
import { streetBeat, type StreetSpot } from './newyear-street';
import { taipeiSky } from './newyear-weather';
import { importBoxKey, isSealed, openText, sealText } from './secure-box';
import { assignCsvUrl, seedAssignments, type Assignment } from './assignments';
import { NOTEBOOK_SEED_TABS, notebookCsvUrl, parseCsv, seedFromGrids, trimGrid, type NotebookField, type NotebookItem } from './notebook';
import { applyNamingOp, namingView, normalizeNaming, type CatNaming } from './cat-naming';
import { femasOnLeave, parseFemasIcal, parseFemasNameMap, type FemasLeave } from './femas-leave';
import type {
  ApiPayload, ApiResult, DatabaseSnapshot, RequestContext, Row, SessionRecord, StoredSnapshot
} from './types';

const STATE_KEY = 'primary';
const NAS_DATABASE_FIELDS: Record<string, readonly string[]> = {
  database: ['案件編號', '狀態', '設計負責人', '客戶別', '開始日期', '專案名稱', '項目細節', '設計圖資料夾清單', '設計圖資料夾連結', '設計圖檔名關鍵字'],
  '修改統計表': ['案件編號', '修改次數', '待修改圖片', '圖片連結', '圖片更新時間', '建立日期'],
  '客戶別': ['客戶別', 'NAS資料夾']
};
import { COIN_KIND_LABEL, COIN_SPEND_PER_GENERATION, COIN_SPEND_PER_REGENERATION, COIN_START_DATE, coinHash, coinsToTenths, endedOnOrAfterStart, safeEqual, COIN_TENTHS, tenthsToCoins, verifyCoinChain, type CoinEntry, type CoinKind } from './coins';
const PIXEL_OFFICE_NAMES = ['Leona', 'Amber', 'Noise', 'Anna', 'Machi'];
/** 合成遊戲「辦公室翻身記」闖關榜可上榜的人物（與 office-merge/logic.js 的 PEOPLE 一致）。 */
const OFFICE_MERGE_NAMES = ['Amber', 'Anna', 'Leona', 'Machi', 'Noise', '余采馨', '吳冠賢', '廖秦葦', '李明庭', '鄭筱舢', '黎子瑄', '王藍庭', '陳雅筠', '謝榕', '傅思凱', '古晟如', '周鈴真', '朱祖翎', '王穗紜', '邱品豪'];
const OFFICE_MERGE_ENERGY_PRICE = 15;        // 平台幣
const OFFICE_MERGE_ENERGY_AMOUNT = 100;      // 換到的能量
const OFFICE_MERGE_COOL_PRICE = 5;           // 平台幣：解除一台產生器的冷卻
const OFFICE_MERGE_TICKET_MS = 7 * 86_400_000;   // 冷卻券保存 7 天
const OFFICE_MERGE_TICKET_MINUTES = 30;          // 一張券消除的冷卻時間
const OFFICE_MERGE_TICKET_CAP = 200;             // 一個人最多同時持有幾張（防塞爆儲存）
const OFFICE_MERGE_SAVE_LIMIT = 40_000;         // 一份存檔最多幾個字（正常約 4,000）
// 元宇宙場景：自動模式依日期換（起訖含頭不含尾，台北時間）
export const PLAZA_SCENE_MODES = ['auto', 'none', 'xmas', 'nye', 'cny'];
const PLAZA_SCENE_DATES: [string, number, number][] = [
  ['nye', Date.parse('2026-12-30T00:00:00+08:00'), Date.parse('2027-01-09T00:00:00+08:00')],
  ['cny', Date.parse('2027-01-25T00:00:00+08:00'), Date.parse('2027-02-20T00:00:00+08:00')]
];
export const plazaSceneAt = (mode: string, now: number): string => mode !== 'auto' ? mode : PLAZA_SCENE_DATES.find(([, from, to]) => now >= from && now < to)?.[0] || 'none';
const NY_START = Date.parse('2027-01-01T00:00:00+08:00'), NY_FIRST_UNTIL = Date.parse('2027-01-02T00:00:00+08:00');   // 「2027 第一人」只在元旦當天
const OFFICE_MERGE_FUN_ENERGY: Record<string, number> = { 'd:': 1, 'p:': 2 };   // 元宇宙：撿地上道具、清大便回饋的能量
const OFFICE_MERGE_PICKUPS_PER_DAY = 300;
const FUN_DROP_COIN_ODDS = 500;             // 撿地上驚喜道具中平台幣的機率 1/N（2026-12-07 Machi 要求從 1/100 調降為 1/500）    // 撿道具＋清大便回饋能量的每日上限（防灌點）
const PIXEL_OFFICE_STAFF_EMPTY_SEATS: number[] = [12, 15];   // 要固定空著的座位（2026-10-16 曾指定 3 號空著，後來改成鄭筱舢坐 3 號，現在六個座位都可用）
const PIXEL_OFFICE_STAFF_SEATS = 18;   // 企劃部、專案部同仁的座位（設計部六張桌子右側再六張，完成「建立你的角色」的人依序入座）
const PIXEL_OFFICE_MAX_X = 2305, PIXEL_OFFICE_MAX_Y = 2400, PIXEL_OFFICE_MIN_Y = -1900;   // 往上複製的兩組桌子在畫面上方，邏輯 y 是負的
// 座位（場景座標）：班長處罰時把人放回自己的座位。設計部五位 + 企劃／專案同仁六席（座位 0–2 上排、3–5 下排）。
const PIXEL_OFFICE_DESIGNER_SEATS: Record<string, [number, number]> = { Leona: [548, 355], Amber: [768, 355], Noise: [988, 355], Anna: [768, 695], Machi: [988, 695] };
const PIXEL_OFFICE_STAFF_SEAT_POS: Array<[number, number]> = Array.from({ length: 18 }, (_, seat) => {   // 座位 0–5 原本那組，6–11、12–17 往上複製的兩組（每組 y 差 604）
  const base: Array<[number, number]> = [[1318, 355], [1538, 355], [1758, 355], [1318, 695], [1538, 695], [1758, 695]];
  const [x, y] = base[seat % 6];
  return [seat === 6 || seat === 9 ? x - 55 : x, y - Math.floor(seat / 6) * 604];   // 座位 6、9（中排最左一行）搬到兩個桌子群中間，x 少 55
});
// 出勤狀態。'overtime'（加班）與其他離席狀態不同：人還在座位上工作，只是過了下班時間。
const PIXEL_OFFICE_STATUSES = ['present', 'overtime', 'lunch', 'offwork', 'toilet', 'meeting', 'leave', 'abroad', 'out'];
// 電腦開著時由時間決定、不需要手動點的狀態。其餘（會議／出國／公出）電腦判斷不出來，一律尊重手動指定。
/** 手動改狀態後，電腦的自動判斷暫停多久：之後沒再改就恢復自動（使用者 2026-11-02 要求；假日手動在座、閒置兩小時後回到下班）。 */
const PIXEL_OFFICE_MANUAL_HOLD_MS = 2 * 3_600_000;
const PIXEL_OFFICE_AUTO_STATUSES = ['present', 'overtime', 'lunch', 'toilet', 'offwork'];
// 設計師電腦上的 NAS 爬蟲每分鐘會回報一次「電腦開著」（pixelOfficeHeartbeat）。超過這麼久沒收到，
// 就當作電腦關機（或睡眠），把「在座／加班／用餐／廁所」改成下班。5 分鐘 = 容許漏報 4 次，避免網路小卡頓就誤判。
const PIXEL_OFFICE_OFFLINE_MS = 5 * 60 * 1000;
const PIXEL_OFFICE_STAFF_MANUAL_HOLD_MS = 5 * 60 * 1000;   // 企劃部／專案部手動狀態維持幾分鐘
/** 平台幣、個人形象、座位開放給全體同仁（2026-11-29）；設計部走 PIXEL_OFFICE_NAMES 那一套，測試員不開帳戶（生成免扣點）。 */
function isStaffDepartment(value: unknown): boolean {
  const department = normalizeDepartmentName(value);
  return Boolean(department) && department !== '設計部' && department !== '測試員';
}
/** 企劃部／專案部同仁（沒有電腦心跳）依時間規則該有的狀態：午休用餐、上班時段在座、其餘下班。 */
export function pixelOfficeStaffStatus(nowMs: number): 'present' | 'lunch' | 'offwork' {
  const f = pixelForceNow(nowMs);
  if (f === 'work') return 'present';
  if (f === 'off' || !pixelOfficeIsWorkday(nowMs)) return 'offwork';
  const { hour } = taipeiClock(nowMs);
  if (hour >= pixelHours.dayStart && hour < pixelHours.workEnd) return hour >= pixelHours.lunchStart && hour < pixelHours.lunchEnd ? 'lunch' : 'present';
  return 'offwork';
}
// 人離席之後電腦常常跟著睡著、心跳就停了：離席（廁所）狀態在最後一次心跳後這段時間內不當成下班。
const PIXEL_OFFICE_AWAY_GRACE_MS = 60 * 60 * 1000;
// 這個鐘點之後沒心跳就當作下班（睡著與關機從心跳分不出來，下班時段寧可判下班，免得關機的人掛著廁所）。

// 台北時間 19:00 之後（含隔天凌晨 6 點前）電腦還開著就算加班。


// 電腦開著但鍵鼠閒置這麼久就當作人離開座位了：午休時段顯示用餐，其他時段顯示廁所。
const PIXEL_OFFICE_AWAY_IDLE_SECONDS = 5 * 60;
// 反過來的判定：人明明就在電腦前敲鍵盤，卻還掛著公出／會議／用餐，就把狀態收回成在座。
// 要「連續」這麼久都在動才收回——開會開到一半回座位拿個東西、敲一下鍵盤就跳回在座的話，畫面會一直閃。
// 心跳每分鐘一次，3 分鐘 = 連續 3 次都在動。
const PIXEL_OFFICE_RETURN_ACTIVE_MS = 3 * 60 * 1000;
// 會被這個判定收回的狀態。出國與休假不收：那兩個期間本來就可能開電腦處理一點事，收回去只會擾民。
// 廁所不必列，它本來就會隨閒置時間自己回到在座。
const PIXEL_OFFICE_RETURN_STATUSES = ['out', 'meeting', 'lunch'];
// 等級稱號。級距固定在 Lv.1／10／20／30／40／50（跟 levelFromScore 的門檻一致），只有文字可以改。
// 平面組與影音組各一套：同樣的等級，兩組看到的稱號不一樣。誰算影音組見 PIXEL_OFFICE_VIDEO_MEMBERS。
const PIXEL_OFFICE_LEVEL_STEPS = [1, 10, 20, 30, 40, 50];
const PIXEL_OFFICE_LEVEL_GROUPS = ['graphic', 'video'];
// 依歷史案件的「設計種類」分的：Noise 的案件幾乎全是影片／影音／拍攝／動畫，其餘四位都是平面為大宗。
const PIXEL_OFFICE_VIDEO_MEMBERS = ['Noise'];
const PIXEL_OFFICE_DEFAULT_LEVEL_TITLES: Record<string, string[]> = {
  graphic: ['改稿見習生', '對齊強迫症', '客戶翻譯機', '一稿過傳說', '打回重做剋星', 'final_真的最終版'],
  video: ['時間軸迷途者', '轉場收集家', '渲染等待者', '一剪入魂', '爆款製造機', '導演剪輯版之神']
};
const PIXEL_OFFICE_LEVEL_TITLE_MAX = 12;

/** 把一套稱號洗乾淨：長度固定六個、每個去頭尾空白並截斷，空的就用預設值補。 */
export function pixelOfficeLevelTitles(stored: unknown): Record<string, string[]> {
  const source = (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>;
  const result: Record<string, string[]> = {};
  for (const group of PIXEL_OFFICE_LEVEL_GROUPS) {
    const fallback = PIXEL_OFFICE_DEFAULT_LEVEL_TITLES[group];
    const list = Array.isArray(source[group]) ? source[group] as unknown[] : [];
    result[group] = fallback.map((preset, index) => {
      const value = text(list[index]).slice(0, PIXEL_OFFICE_LEVEL_TITLE_MAX).trim();
      return value || preset;
    });
  }
  return result;
}

/** 上下班時段設定（後台管理者與 Machi 可改，存在 DO 的 pixelHours）。enabled=false 就完全不套用時間規則：
 * 假日不強制下班、晚上不算加班、沒心跳也不自動下班——方便測試手動狀態。數字都是台北時間的整點。 */
export interface PixelHours { enabled: boolean; dayStart: number; lunchStart: number; lunchEnd: number; workEnd: number; overtimeStart: number; meetingRooms: boolean }
/** 加班（及加班遮罩）固定是 19:00 到隔天 06:00（使用者 2026-10-20 指定），不隨「上班開始」設定移動。 */
export const PIXEL_OVERTIME_END_HOUR = 6;
async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}
export const PIXEL_HOURS_DEFAULT: PixelHours = { enabled: true, dayStart: 9, lunchStart: 12, lunchEnd: 14, workEnd: 19, overtimeStart: 19, meetingRooms: true };
let pixelHours: PixelHours = { ...PIXEL_HOURS_DEFAULT };
/** 「全員上班」之後到台北時間當天結束為止，時間規則（假日、下班、沒心跳自動下班）暫時不套用，不然按完馬上又被改回下班。 */
let pixelAllWorkUntil = 0;
export function setPixelAllWorkUntil(until: unknown): void { pixelAllWorkUntil = Number(until) || 0; }
/** 全員上班／全員下班（一個按鈕來回切換）：'work' 全員上班、'off' 全員下班；開著的期間時間規則暫停。 */
let pixelForceMode: 'work' | 'off' = 'work';
export function setPixelForceMode(mode: unknown): void { pixelForceMode = mode === 'off' ? 'off' : 'work'; }
function pixelForceNow(nowMs: number): '' | 'work' | 'off' { return nowMs < pixelAllWorkUntil ? pixelForceMode : ''; }
export function setPixelHours(config: Partial<PixelHours> | null | undefined): void { pixelHours = cleanPixelHours(config); }
export function cleanPixelHours(config: Partial<PixelHours> | null | undefined): PixelHours {
  const hour = (value: unknown, fallback: number): number => { const n = Math.floor(Number(value)); return Number.isFinite(n) && n >= 0 && n <= 23 ? n : fallback; };
  const c = config || {};
  const next: PixelHours = {
    enabled: c.enabled !== false,
    dayStart: hour(c.dayStart, PIXEL_HOURS_DEFAULT.dayStart), lunchStart: hour(c.lunchStart, PIXEL_HOURS_DEFAULT.lunchStart),
    lunchEnd: hour(c.lunchEnd, PIXEL_HOURS_DEFAULT.lunchEnd), workEnd: hour(c.workEnd, PIXEL_HOURS_DEFAULT.workEnd), overtimeStart: hour(c.overtimeStart, PIXEL_HOURS_DEFAULT.overtimeStart),
    meetingRooms: c.meetingRooms !== false
  };
  // 順序要合理：上班 < 午休開始 < 午休結束 ≤ 下班 ≤ 加班開始；亂填就整組回預設，避免狀態判斷錯亂
  if (!(next.dayStart < next.lunchStart && next.lunchStart < next.lunchEnd && next.lunchEnd <= next.workEnd && next.workEnd <= next.overtimeStart)) return { ...PIXEL_HOURS_DEFAULT, enabled: next.enabled, meetingRooms: next.meetingRooms };
  return next;
}
// 台灣的國定假日與補假（台北時間 YYYYMMDD）。週六日不用列，程式自己判斷。
// 每年行政院公布新行事曆之後要補一年上去，來源：
// https://cdn.jsdelivr.net/gh/ruyut/TaiwanCalendar/data/<西元年>.json（取 isHoliday 為 true 且 description 不是空字串的日期）。
// 沒收錄到的年份不會出錯，只是那一年的國定假日要自己點「下班」，週末照樣自動判斷。
const PIXEL_OFFICE_HOLIDAYS: Record<string, string[]> = {
  '2026': ['20260101', '20260216', '20260217', '20260218', '20260219', '20260220', '20260227', '20260228',
    '20260403', '20260404', '20260405', '20260406', '20260501', '20260619', '20260925', '20260928',
    '20261009', '20261010', '20261025', '20261026', '20261225'],
  '2027': ['20270101', '20270204', '20270205', '20270206', '20270207', '20270208', '20270209', '20270210',
    '20270228', '20270301', '20270404', '20270405', '20270406', '20270430', '20270501', '20270609',
    '20270915', '20270928', '20271010', '20271011', '20271025', '20271224', '20271225', '20271231']
};

/** 這個時間點在台北是幾號、星期幾、幾點。 */
function taipeiClock(nowMs: number): { date: string; weekday: number; hour: number } {
  const t = new Date(nowMs + 8 * 60 * 60 * 1000);
  const date = `${t.getUTCFullYear()}${String(t.getUTCMonth() + 1).padStart(2, '0')}${String(t.getUTCDate()).padStart(2, '0')}`;
  return { date, weekday: t.getUTCDay(), hour: t.getUTCHours() };
}

/** 台北時間的這一天要不要上班：週六日與國定假日都不用。 */
export function pixelOfficeIsWorkday(nowMs: number): boolean {
  if (pixelForceNow(nowMs) === 'off') return false;
  if (!pixelHours.enabled || pixelForceNow(nowMs) === 'work') return true;
  const { date, weekday } = taipeiClock(nowMs);
  if (weekday === 0 || weekday === 6) return false;
  return !(PIXEL_OFFICE_HOLIDAYS[date.slice(0, 4)] || []).includes(date);
}

/** 連續上線天數用的日曆：只看週末與國定假日（不受「全員上班／下班」與上下班設定開關影響），回傳今天是否上班日、上一個上班日。 */
export function pixelOfficeStreakCalendar(nowMs: number): { today: string; workday: boolean; prev: string } {
  const isWork = (ms: number) => { const { date, weekday } = taipeiClock(ms); return weekday !== 0 && weekday !== 6 && !(PIXEL_OFFICE_HOLIDAYS[date.slice(0, 4)] || []).includes(date); };
  let back = nowMs - 86400000;
  for (let i = 0; i < 30 && !isWork(back); i++) back -= 86400000;
  const dashed = (ms: number) => taipeiClock(ms).date.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');   // 前端記的是 YYYY-MM-DD
  return { today: dashed(nowMs), workday: isWork(nowMs), prev: dashed(back) };
}

/** 連續上線天數：以伺服器（帳號）為準，同一個上班日不論幾台裝置、上線幾次都只加一天。
 *  瀏覽器回報的天數不再採用（2026-12-07 起）：舊做法取「本機與伺服器較大者」，裝置先收到伺服器天數、再自己 +1，會把天數越疊越多。
 *  streakAt 一律存 YYYYMMDD（舊資料可能是 YYYY-MM-DD，比較前先去掉橫線）。 */
export function pixelOfficeMergeStreak(state: Record<string, unknown>, _reported: number, nowMs: number): { streak: number; streakAt: string; bestStreak: number } {
  const cal = pixelOfficeStreakCalendar(nowMs), today = taipeiClock(nowMs).date;
  const at = String(state.streakAt || '').replace(/-/g, ''), stored = Number(state.streak) || 0;
  const alive = at !== '' && at >= cal.prev.replace(/-/g, '');
  const streak = !alive ? (cal.workday ? 1 : 0) : at === today || !cal.workday ? stored : stored + 1;
  return { streak, streakAt: cal.workday || !alive ? today : at, bestStreak: Math.max(streak, Number(state.bestStreak) || 0) };
}

const PIXEL_SNACK_SINCE = '2026-12-01';   // 零食排行榜從這天起算（冰箱 fridge_stats 的 day 是 YYYY-MM-DD）

/** 把零食次數、單日最多、衝廁所次數換成冰箱的伺服器紀錄；0 就不寫。 */
function pixelSnackFromServer(extra: { snack?: number; snackMax?: number; rush?: number }, real: { took: number; max: number; rush: number }): void {
  for (const [key, n] of [['snack', real.took], ['snackMax', real.max], ['rush', real.rush]] as const) { if (n > 0) extra[key] = n; else delete extra[key]; }
}

/** 元宇宙等級：500 級以前撿 5 次升 1 級，之後難度等比加倍（[到幾級為止, 每級要撿幾次]）。
 *  KEEP＝改制時已超過 500 級的人，改制前撿的照舊算（前端 lvCalc 要一致）。 */
const PIXEL_LEVEL_KEEP: Record<string, number> = { '廖秦葦': 2995 };
const PIXEL_LEVEL_STEPS: Array<[number, number]> = [[800, 10], [1100, 20], [1500, 40], [Infinity, 80]];
export function pixelLevelOf(name: string, total: number): number {
  const keep = PIXEL_LEVEL_KEEP[name] || 2495;
  if (total < keep) return 1 + Math.floor(total / 5);
  let lv = 1 + Math.floor(keep / 5), left = total - keep;
  for (const [to, cost] of PIXEL_LEVEL_STEPS) {
    if (lv >= to) continue;
    const up = Math.min(to - lv, Math.floor(left / cost)); lv += up; left -= up * cost;
    if (lv < to) break;
  }
  return lv;
}
/** 寵物感情會下降：超過 1 個上班日沒照顧，之後每個上班日扣 perDay（週末不算）。沒有紀錄時間的舊資料從 PIXEL_PET_DECAY_FROM 起算。 */
const PIXEL_PET_DECAY_FROM = Date.parse('2026-12-11T00:00:00+08:00');
const PIXEL_PET_TRUST_DECAY = 3;
const PIXEL_PET_BELONG_DECAY = 4;
/** 寵物叼禮物：信任度到「熟悉」才有，每人每隻每天一次。四隻都養熟＝一天最多 20 次撿拾、40 能量。 */
const PIXEL_PET_GIFT = { trust: 25, found: 5, energy: 10 };
/** 爭寵：有人的信任度上升時，其他同事對同一隻寵物各少 1，每人每隻每天最多少 3。 */
const PIXEL_PET_JEALOUS_CAP = 3;
const PIXEL_PET_BATH_MS = 6 * 86_400_000;   // 洗澡一週一次
/** 寵物打扮商店：品項 → 部位與價格（平台幣）。道具歸購買的人（紀錄就是帳本）。前端 PET_WEAR、PET_COLORS 要一致。 */
const PIXEL_PET_COLORS = ['red', 'pink', 'orange', 'gold', 'green', 'blue', 'purple', 'white', 'black'];
const PIXEL_PET_WEAR: Record<string, { slot: 'head' | 'neck'; price: number; name: string }> = {
  scarf: { slot: 'neck', price: 10, name: '紅領巾' }, bell: { slot: 'neck', price: 15, name: '金鈴鐺項圈' },
  bow: { slot: 'head', price: 10, name: '蝴蝶結' }, party: { slot: 'head', price: 15, name: '派對帽' }, crown: { slot: 'head', price: 40, name: '小皇冠' }
};
export function pixelPetDecay(value: number, lastAt: number, now: number, perDay: number): number {
  const dayOf = (ms: number) => Math.floor((ms + 8 * 3_600_000) / 86_400_000);
  const from = dayOf(Math.max(lastAt || 0, PIXEL_PET_DECAY_FROM)), to = dayOf(now);
  let idle = 0;
  for (let d = from + 1; d <= Math.min(to, from + 400); d++) { const dow = (d + 4) % 7; if (dow !== 0 && dow !== 6) idle++; }
  return Math.max(0, value - Math.max(0, idle - 1) * perDay);
}
/** 寵物的便便、洗澡、打扮、日記紀錄（回給前端的部分）。 */
function pixelPetExtra(o: Record<string, unknown>) {
  const wear = (o.wear || {}) as Record<string, unknown>;
  return {
    poopAt: Math.floor(Number(o.poopAt) || 0), bathAt: Math.floor(Number(o.bathAt) || 0),
    wear: { head: String(wear.head || ''), neck: String(wear.neck || ''), headColor: String(wear.headColor || ''), neckColor: String(wear.neckColor || ''), headBy: String(wear.headBy || ''), neckBy: String(wear.neckBy || '') },
    log: o.log || null, prevLog: o.prevLog || null
  };
}
const PIXEL_LEVEL_STEP = 10;         // 每升幾級算一個里程碑
const PIXEL_LEVEL_COINS = 5;         // 每個里程碑發幾點平台幣
const PIXEL_LEVEL_DAILY_CAP = 100;   // 每天最多認列幾次撿拾（＝20 級）

/** 台北時間本週一的日期（排行榜「本週」用）。 */
export function pixelWeekStart(nowMs: number): string {
  return taipeiClock(nowMs - ((taipeiClock(nowMs).weekday + 6) % 7) * 86400000).date;
}

/**
 * 電腦開著時這個時間點應該顯示的狀態。
 * 週六日與國定假日：電腦離線是下班；電腦開著、人在電腦前就是加班（2026-11-08 起，設計部假日開電腦要算加班），
 * 閒置超過門檻才算下班。平日只要鍵鼠閒置超過門檻就是人離開座位了——中午
 * 12～14 點顯示用餐，其他時段顯示廁所（含晚上的加班時段：閒置著就不算還在工作）。人在電腦前的話，
 * 晚上七點之後是加班，其餘是在座。idleSeconds 沒帶（爬蟲版本較舊、或作業系統查不到閒置時間）就
 * 永遠當作人在電腦前，不會判成離席。
 */
export function pixelOfficeWorkStatus(nowMs: number, idleSeconds?: number): 'present' | 'overtime' | 'lunch' | 'toilet' | 'offwork' {
  if (!pixelOfficeIsWorkday(nowMs)) {
    const idleH = Number(idleSeconds);
    if (pixelForceNow(nowMs) === 'off' || (Number.isFinite(idleH) && idleH >= PIXEL_OFFICE_AWAY_IDLE_SECONDS)) return 'offwork';
    return pixelForceNow(nowMs) === 'work' ? 'present' : pixelHours.enabled ? 'overtime' : 'present';
  }
  const { hour } = taipeiClock(nowMs);
  const idle = Number(idleSeconds);
  if (Number.isFinite(idle) && idle >= PIXEL_OFFICE_AWAY_IDLE_SECONDS) {
    return hour >= pixelHours.lunchStart && hour < pixelHours.lunchEnd ? 'lunch' : 'toilet';
  }
  if (pixelForceNow(nowMs) === 'work') return 'present';// 全員上班期間：電腦開著也算正常在座，不套加班
  if (pixelHours.enabled && (hour >= pixelHours.overtimeStart || hour < PIXEL_OVERTIME_END_HOUR)) return 'overtime';
  return 'present';
}

/** 電腦離線（關機／睡眠）時該顯示什麼。
 * 平常是下班；中午 12–14 點是用餐——那個時段電腦睡著幾乎都是去吃飯了，掛「下班」會讓人以為他
 * 今天不來了（使用者 2026-09-30 中午看到 Leona 與 Machi 掛著下班）。
 * 只有「今天開過電腦」的人才會變用餐：整天沒開機的人維持下班，否則一到 12:00 全隊都會一起
 * 變成用餐中。假日不套用，那幾天整天都是下班。
 */
export function pixelOfficeOfflineStatus(nowMs: number, lastSeenMs = 0): 'offwork' | 'lunch' | 'toilet' {
  if (!pixelOfficeIsWorkday(nowMs)) return 'offwork';
  const now = taipeiClock(nowMs);
  const seen = Number(lastSeenMs);
  const seenToday = seen > 0 && taipeiClock(seen).date === now.date;
  if (now.hour >= pixelHours.lunchStart && now.hour < pixelHours.lunchEnd) return seenToday ? 'lunch' : 'offwork';
  // 白天（加班時段之前）今天開過電腦、只是剛睡著或待機不到一小時：當作暫時離開座位（廁所），不是下班。
  // 下班＝很久沒有心跳（超過一小時，或已經是晚上、或今天根本沒開過電腦）。
  if (seenToday && now.hour >= pixelHours.dayStart && now.hour < pixelHours.workEnd && nowMs - seen <= PIXEL_OFFICE_AWAY_GRACE_MS) return 'toilet';
  return 'offwork';
}

/** 這次心跳代表「人就在電腦前」嗎。沒帶 idleSeconds 的舊版爬蟲只證明電腦開著，不算——開著電腦去開會是常態。 */
export function pixelOfficeAtDesk(idleSeconds?: unknown): boolean {
  const idle = Number(idleSeconds);
  return Number.isFinite(idle) && idle < PIXEL_OFFICE_AWAY_IDLE_SECONDS;
}

/** 已經連續在電腦前夠久，可以把公出／會議／用餐收回成在座了嗎。
 * activeSince 由心跳維護：偵測到人在動就記下起點，一閒置就清掉；電腦離線期間的舊起點不算數。 */
export function pixelOfficeBackAtDesk(state: { activeSince?: unknown }, lastSeenMs: number, nowMs: number): boolean {
  if (!(nowMs - Number(lastSeenMs) <= PIXEL_OFFICE_OFFLINE_MS)) return false;
  const since = Number(state.activeSince);
  return Number.isFinite(since) && since > 0 && nowMs - since >= PIXEL_OFFICE_RETURN_ACTIVE_MS;
}
// 行事曆自動狀態：只用這一個帳號的 Google 授權去查（其他四位不必重新連接）。Workspace 網域內通常
// 看得到彼此的忙碌時段；若同事另有分享事件詳細資料，還能用事件類型／標題分辨「會議」與「休假」。
const PIXEL_OFFICE_CALENDAR_ACCOUNT = 'machi.chen@emctaipei.com';
/** 會議室 A～D 的行事曆信箱（使用者 2026-10-25 指定）。 */
const PIXEL_OFFICE_ROOM_CALENDARS: Record<string, string> = { A: 'meetingrooma.emc@gmail.com', B: 'meetingroomb.emc@gmail.com', C: 'meetingroomc.emc@gmail.com', D: 'meetingroomd.emc@gmail.com', F: 'meetingroomf.emc@gmail.com', G: 'meetingroomg.emc@gmail.com', H: 'meetingroomh.emc@gmail.com' };
const PIXEL_OFFICE_CALENDARS: Record<string, string> = {
  Machi: 'machi.chen@emctaipei.com',
  Anna: 'anna.hsu@emctaipei.com',
  Amber: 'amber.tian@emctaipei.com',
  Leona: 'leona.chen@emctaipei.com',
  Noise: 'noise.zhong@emctaipei.com'
};
// freeBusy 分不出「會議」與「整天的特休」——兩者都只是一段忙碌。超過這麼長的忙碌一律不當成會議，
// 免得請假的人整天掛著「會議中」。一般會議不會連續超過四小時。
const PIXEL_OFFICE_CALENDAR_MAX_MEETING_MS = 4 * 60 * 60 * 1000;
// Google 原生「不在辦公室」事件最可靠；一般事件則只在標題含這些明確字樣時視為休假。標題只在記憶體
// 中判斷，不寫入 Durable Object、log 或前端，避免把行事曆內容帶進設計系統。
const PIXEL_OFFICE_LEAVE_KEYWORDS = /(?:休假|請假|特休|年假|補休|病假|事假|婚假|產假|陪產|喪假|公假|生理假|家庭照顧假|vacation|\bpto\b|annual\s+leave|sick\s+leave|personal\s+leave|day\s+off|out\s+of\s+office|\booo\b)/i;
// 動作（人物小動畫）：id → 可以使用的人。畫面那邊（app.js 的 WARDROBE_ACTIONS）要一致。
// 零食吃太多的反應（第 5／10／15／20／25／30 個）：持續時間由後端決定，前端只送是哪一種
const PIXEL_BINGE_MS: Record<string, number> = { burp: 6_000, fat: 600_000, slow: 600_000, toilet: 300_000, coma: 30_000, ball: 180_000 };
const PIXEL_OFFICE_ACTIONS: Record<string, string[]> = { dodge: ['Machi'], bear: ['Machi'], kick: ['Machi'] };
// 只在這個時段查行事曆，其餘時間不必浪費 API 配額（台北時間）。
const PIXEL_OFFICE_CALENDAR_START_HOUR = 8;
const PIXEL_OFFICE_CALENDAR_END_HOUR = 22;
// 這次授權有沒有拿到查行事曆的權限。舊的連線（在加上這個 scope 之前授權的）沒有，要重新連接一次。
function gmailScopesAllowCalendar(scopes: unknown): boolean {
  const list = text(scopes).split(/\s+/).filter(Boolean);
  return list.some(scope => scope === 'https://www.googleapis.com/auth/calendar.freebusy'
    || scope === 'https://www.googleapis.com/auth/calendar.readonly'
    || scope === 'https://www.googleapis.com/auth/calendar');
}

/** 能讀事件內容才有辦法可靠分辨會議與休假；calendar.freebusy 本身只能看見忙碌區段。 */
/** 建立／修改行事曆活動需要寫入權限（calendar.events 或 calendar）；唯讀的 events.readonly 不夠 */
function gmailScopesAllowCalendarWrite(scopes: unknown): boolean {
  const list = text(scopes).split(/\s+/).filter(Boolean);
  return list.some(scope => scope === 'https://www.googleapis.com/auth/calendar.events' || scope === 'https://www.googleapis.com/auth/calendar');
}

interface DutyResult { title: string; date: string; status: 'created' | 'exists' | 'failed'; link?: string; note?: string }
interface DutyState { status: 'done' | 'failed' | 'needs-auth'; message: string; who: string; month: string; results: DutyResult[]; at: number; attempts: number }

function gmailScopesAllowCalendarDetails(scopes: unknown): boolean {
  const list = text(scopes).split(/\s+/).filter(Boolean);
  return list.some(scope => scope === 'https://www.googleapis.com/auth/calendar.events.readonly'
    || scope === 'https://www.googleapis.com/auth/calendar.events'
    || scope === 'https://www.googleapis.com/auth/calendar.readonly'
    || scope === 'https://www.googleapis.com/auth/calendar');
}

type PixelOfficeCalendarState = '' | 'meeting' | 'leave' | 'out';
/** 行事曆標題寫了公出／外出／外勤／外訪／拜訪／外拍：顯示成「公出」（優先序：休假 > 公出 > 會議；整天或超過 4 小時也算）。 */
const PIXEL_OFFICE_OUT_KEYWORDS = /公出|外出|外勤|外訪|拜訪|外拍/;

/** freeBusy 的忙碌區段裡，有沒有「現在這一刻正在進行、而且整段不超過 4 小時」的——整天的請假／出差不算會議。 */
export function pixelOfficeBusyMeetingNow(busy: Row[], nowMs: number): boolean {
  return busy.some(span => {
    const start = Date.parse(text(span.start)), end = Date.parse(text(span.end));
    if (!Number.isFinite(start) || !Number.isFinite(end)) return false;
    if (!(start <= nowMs + 60_000 && end > nowMs)) return false;
    return end - start <= PIXEL_OFFICE_CALENDAR_MAX_MEETING_MS;
  });
}

/** 單一 Google Calendar event → 最新動態狀態。事件查詢本身已限制在「現在這一分鐘有重疊」。 */
export function pixelOfficeCalendarEventState(event: Row, calendarEmail = '', calendarName = ''): PixelOfficeCalendarState {
  if (text(event.status) === 'cancelled') return '';
  const attendees = Array.isArray(event.attendees) ? event.attendees as Row[] : [];
  if (attendees.some(attendee => attendee.self === true && text(attendee.responseStatus) === 'declined')) return '';
  const eventType = text(event.eventType) || 'default';
  if (eventType === 'outOfOffice') return 'leave';
  const summary = text(event.summary);
  if (PIXEL_OFFICE_LEAVE_KEYWORDS.test(summary)) {
    const organizer = event.organizer && typeof event.organizer === 'object' ? event.organizer as Row : {};
    const organizerEmail = text(organizer.email).toLowerCase();
    const ownerEmail = calendarEmail.trim().toLowerCase();
    const ownerAliases = [calendarName.trim(), ownerEmail.split('@')[0] || ''].filter(Boolean);
    const namesOwner = ownerAliases.some(alias => summary.toLowerCase().includes(alias.toLowerCase()));
    // 休假常被設成「空閒」並分享給整組。只有活動建立者本人，或標題明確點名這份
    // 行事曆的主人，才算該人休假；否則共享的「Leona休假」會讓全組都顯示休假。
    if (!ownerEmail || organizerEmail === ownerEmail || namesOwner) return 'leave';
    // 別人建立、標題是請假、也沒點名這個人：只是被 tag 的休假通知，既不是他的休假、也不是會議。
    // 不能再往下當一般事件算——半天假、外出被 tag 給大家，會讓全組同時顯示「會議中」。
    return '';
  }
  // 公出通常是專案／同事建立、再邀請設計師（例如「(公出)Anker旗艦店_開幕拍攝」），所以不要求建立者是本人：
  // 這筆活動出現在本人的行事曆上、而且本人沒拒絕（上面已排除），就算他公出（跟休假通知不同，沒有「被 tag 的假單通知」問題）。
  if (PIXEL_OFFICE_OUT_KEYWORDS.test(summary)) return 'out';
  // 訂了會議室（受邀者有 meetingroom{a-d}.emc@gmail.com 或文字寫了會議室）的活動一定是實體會議：
  // 就算被設成「空閒／透明」也算（行事曆頁顯示的就是這些活動），照一般會議的長度規則往下判斷。
  const bookedRoom = pixelOfficeMeetingRoomOf(event) !== '';
  // 透明事件不是會議；但休假常刻意設成透明，必須先完成上面的休假辨識再排除。
  if (!bookedRoom && text(event.transparency) === 'transparent') return '';
  // 專注時間、工作地點、生日等不是會議；一般事件與 Gmail 自動建立的行程才進一步看長度。
  if (!['default', 'fromGmail'].includes(eventType)) return '';
  const startRow = event.start && typeof event.start === 'object' ? event.start as Row : {};
  const endRow = event.end && typeof event.end === 'object' ? event.end as Row : {};
  const start = Date.parse(text(startRow.dateTime || startRow.date));
  const end = Date.parse(text(endRow.dateTime || endRow.date));
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return '';
  return end - start <= PIXEL_OFFICE_CALENDAR_MAX_MEETING_MS ? 'meeting' : '';
}

/** 會議活動寫的是哪一間會議室（A～H；五樓 A～D、四樓 F～H）：依序看地點、標題、說明（只取前 300 字）。只回傳字母，不留存任何活動內容。 */
export function pixelOfficeMeetingRoomOf(event: Row): string {
  // 「會議室 A」「會議室-A」「會議室（A）」「A會議室」「A 室」「Meeting Room B」「Room-C」；行事曆預約的會議室資源（attendees 裡 resource=true）也算
  const sep = '[\\s:：\\-－_()（）【】\\[\\]]*';
  const pattern = new RegExp('(?:會議室|會議廳|meeting' + sep + 'room|conference' + sep + 'room|room)' + sep + '([A-Ha-h])(?![A-Za-z])|(?<![A-Za-z])([A-Ha-h])' + sep + '(?:會議室|會議廳|室|廳)', 'i');
  // 受邀者信箱 meetingroom{a-d}.emc@gmail.com 就是會議室 A～D（使用者 2026-10-25 指定）；對方拒絕的不算
  for (const item of Array.isArray(event.attendees) ? event.attendees as Row[] : []) {
    const match = text(item.email).toLowerCase().match(/^meetingroom([a-h])\.emc@gmail\.com$/);
    if (match && text(item.responseStatus) !== 'declined') return match[1].toUpperCase();
  }
  const resources = (Array.isArray(event.attendees) ? event.attendees as Row[] : []).filter(item => item.resource === true).map(item => text(item.displayName));
  for (const part of [...resources, text(event.location), text(event.summary), text(event.description).slice(0, 300)]) {
    const match = part.match(pattern);
    const letter = match ? (match[1] || match[2] || '') : '';
    if (letter) return letter.toUpperCase();
  }
  return '';
}

/** 現在進行中的會議最晚幾點結束（毫秒）；查不到回 0。 */
function pixelOfficeCalendarEventsEnd(events: unknown, calendarEmail = '', calendarName = ''): number {
  let end = 0;
  for (const event of Array.isArray(events) ? events as Row[] : []) {
    if (pixelOfficeCalendarEventState(event, calendarEmail, calendarName) !== 'meeting') continue;
    const row = event.end && typeof event.end === 'object' ? event.end as Row : {};
    end = Math.max(end, Date.parse(text(row.dateTime || row.date)) || 0);
  }
  return end;
}

function pixelOfficeCalendarEventsRoom(events: unknown, calendarEmail = '', calendarName = ''): string {
  for (const event of Array.isArray(events) ? events as Row[] : []) {
    if (pixelOfficeCalendarEventState(event, calendarEmail, calendarName) !== 'meeting') continue;
    const room = pixelOfficeMeetingRoomOf(event);
    if (room) return room;
  }
  return '';
}

function pixelOfficeCalendarEventsState(events: unknown, calendarEmail = '', calendarName = ''): PixelOfficeCalendarState {
  let state: PixelOfficeCalendarState = '';
  for (const event of Array.isArray(events) ? events as Row[] : []) {
    const next = pixelOfficeCalendarEventState(event, calendarEmail, calendarName);
    if (next === 'leave') return 'leave';
    if (next === 'out') state = 'out';
    else if (next === 'meeting' && state !== 'out') state = 'meeting';
  }
  return state;
}

// 前端會把照片縮到最長邊 1200 px 的 JPEG（品質 0.8），通常 100～400 KB；base64 再大約 1.37 倍。
const PIXEL_OFFICE_PHOTO_MAX_CHARS = 900_000;
// 限時動態：貼出後 24 小時自動下架。圖片放在 Durable Object 的 SQL，過期後把圖片清掉、只留互動紀錄。
const PIXEL_STORY_TTL_MS = 24 * 60 * 60 * 1000;
const PIXEL_STORY_MAX_ACTIVE = 5;
const PIXEL_STORY_MAX_COMMENTS = 60;
const PIXEL_STORY_COMMENT_MAX_CHARS = 100;
// 寫進 reels 資料表（後台「設計列表」的 REELS 卡片）的圖片連結。要用完整網址，後台頁面在別的網域。
// GIF 與影片（手機拍的短片）：太大的字串放不進 SQL 的單列（2 MB 上限），所以切成一段一段存。
// 上限是 base64 字元數（約 10.5 MB 原檔）；影片由前端先縮小、限制長度。
const PIXEL_STORY_MEDIA_MAX_CHARS = 14_000_000;
const PIXEL_STORY_CHUNK_CHARS = 700_000; // 必須是 4 的倍數，每段才能各自解碼
// 過期（或被移除）的內容先備份到 Google Drive 才會清掉。備份服務沒設定或一直失敗時，最多保留這麼久再清，
// 不讓內容在資料庫裡無限增長。
const PIXEL_STORY_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const PIXEL_STORY_BACKUP_RETRY_MS = 5 * 60 * 1000;
const PIXEL_STORY_IMAGE_BASE = 'https://machi-design-api.machi-chen.workers.dev/pixel-story/';
// 同一份修改需求（內容完全相同）在這段時間內重複寫入，視為同一封信被送出兩次，不新增一輪。
const MODIFICATION_DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

/** 修改統計表「建立日期」（台北時間 YYYY/MM/DD HH:mm:ss）→ 毫秒；格式不符回傳 NaN。 */
export function taipeiStampToMs(value: string): number {
  const match = /^(\d{4})[/-](\d{2})[/-](\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/.exec(value.trim());
  return match ? Date.parse(`${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}+08:00`) : Number.NaN;
}
const MAX_LOGIN_ATTEMPTS = 12;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;
// Cloudflare Workers caps Web Crypto PBKDF2 at 100,000 iterations.
const LOCAL_PASSWORD_ITERATIONS = 100_000;
const LOCAL_PASSWORD_PREFIX = 'pbkdf2-sha256';
/** 帳號設定勾了「隱藏人物」的人（測試人員）：不出現在元宇宙、填單與寄件名單。 */
/** 權限總覽額外列出的新功能（唯讀、依實際規則推算）。key 要和 listPermissionOverview 的 features 對應。 */
const PERMISSION_FEATURE_LIST: Array<{ key: string; label: string; group: string }> = [
  { key: 'calendar', label: '設計部行事曆', group: '設計部工具' }, { key: 'notes', label: '記事本', group: '設計部工具' }, { key: 'assign', label: '專案分配', group: '設計部工具' }, { key: 'owner', label: '案件進度', group: '設計部工具' }, { key: 'wall', label: '作品牆', group: '設計部工具' }, { key: 'links', label: '短網址', group: '設計部工具' },
  { key: 'plaza', label: '元宇宙', group: '元宇宙與遊戲' }, { key: 'games', label: '小遊戲', group: '元宇宙與遊戲' }, { key: 'outfit', label: '角色與平台幣', group: '元宇宙與遊戲' }, { key: 'lunch', label: '午餐地圖', group: '元宇宙與遊戲' },
  { key: 'assistant', label: '小幫手', group: '小幫手' }, { key: 'assistant_teach', label: '教小幫手', group: '小幫手' },
  { key: 'designer_list', label: '設計列表設定', group: '後台細項' }, { key: 'audit', label: '操作紀錄', group: '後台細項' }, { key: 'perm_overview', label: '權限總覽', group: '後台細項' }, { key: 'backup', label: '備份與還原', group: '後台細項' }
];
const hiddenPeopleNames = (database: DatabaseSnapshot): string[] => (database.tables['設定']?.rows || []).filter(row => /^(x|v|true|1|隱藏)$/i.test(text(row['隱藏人物']))).flatMap(row => [text(row['名字']), text(row['顯示名'])]).filter(Boolean);
const ADMIN_TABLE_ORDER = ['database', '系統公告欄', '加權計分標準', '短連結', '補充資料連結', '修改統計表', '設定', '角色權限範本', '客戶別', '帳號權限', '組織選項', 'reels', 'bug_report'];

type MutatorResult = { result: ApiResult; changed?: boolean; changedTables?: string[] };
type GmailTokenRow = { account: string; refresh_token: string; access_token: string | null; access_token_expires_at: number | null; gmail_address: string | null; scopes: string | null };

/** Google 在換取／更新 token 時會回傳這次授權實際拿到的 scope 清單。存下來的用途只有一個：在使用者按下
 * 「指定排程時間」之前就先知道這個帳號能不能建立 Gmail 草稿（drafts.* 需要 gmail.compose，比早期只要的
 * gmail.send 更廣），才能主動提示「請重新連接 Gmail 更新授權」，而不是等排程完才發現草稿沒建起來。
 * 舊資料的 scopes 是 NULL（欄位是後來才加的）——那些帳號本來就是在加上 gmail.compose 之前授權的，
 * 一律當成「沒有草稿權限」處理，剛好是正確答案。 */
function gmailScopesAllowDraft(scopes: unknown): boolean {
  const list = text(scopes).split(/\s+/).filter(Boolean);
  return list.some(scope => scope === 'https://mail.google.com/'
    || scope === 'https://www.googleapis.com/auth/gmail.compose'
    || scope === 'https://www.googleapis.com/auth/gmail.modify');
}
type ScheduledMailRow = {
  id: string; case_id: string; case_ids: string | null; kind: 'send' | 'reply'; owner_account: string; requested_by: string;
  to_address: string; cc_address: string; subject: string; body_html: string; signature_html: string;
  inline_images: string; attachments: string; scheduled_at: number; status: 'pending' | 'sending' | 'sent' | 'failed' | 'canceled';
  error_message: string | null; draft_id: string | null; created_at: string; updated_at: string;
};

/** 一筆排程實際涵蓋的所有案件編號。單筆案件的排程只有 case_id；「合併信件」的排程一封信同時代表好幾筆
 * 案件，額外把完整清單存在 case_ids（JSON 陣列）裡。舊資料的 case_ids 是空陣列（見 migration 6 的預設值），
 * 一律退回只有 case_id 一筆，行為跟這個欄位加進來之前完全一樣。 */
function scheduledMailCaseIds(item: { case_id: string; case_ids?: string | null }): string[] {
  let parsed: unknown = [];
  try { parsed = JSON.parse(text(item.case_ids) || '[]'); } catch { parsed = []; }
  const extra = Array.isArray(parsed) ? parsed.map(text).filter(Boolean) : [];
  return [...new Set([text(item.case_id), ...extra].filter(Boolean))];
}

function cloneDatabase(database: DatabaseSnapshot): DatabaseSnapshot {
  return structuredClone(database);
}

function asRow(value: unknown): Row {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {};
}

function asRows(value: unknown): Row[] {
  return Array.isArray(value) ? value.filter(item => item && typeof item === 'object' && !Array.isArray(item)) as Row[] : [];
}

/**
 * 刪除案件時，一併清掉「只屬於這個案件」的附屬資料列。
 *
 * 案件編號是每個月從現有 database 資料列的最大號碼＋1 算出來的（見 nextCaseId），所以刪掉當月
 * 最新的案件之後，下一筆新案件會拿到**完全相同的案件編號**。附屬資料如果留著，新案件一開就會
 * 直接繼承舊案件的修改紀錄與設計圖，補充資料連結也會被 syncSupplementLinks() 回填成舊案件的網址
 * ——這正是使用者回報的「刪掉案件後修改內容還在，下次新增專案讀取錯亂」。
 */
/**
 * 「加權設定」的階段／項目細節維護。
 *
 * 計分是用「設計種類＋階段＋項目細節」三個欄位的字串完全比對（見 backend/weighting.mjs 的
 * calculateWeight），而且只要動到「加權計分標準」任何一列，recalculateDatabaseWeights() 就會把整張
 * database 表的加權重算一次。所以單純把規則改名，舊案件裡存的仍然是舊名稱、對不上規則，分數會直接
 * 歸零（歷史資料庫的快照也會跟著被重算覆蓋）。renameCases 就是為了這件事：改名時把既有案件資料裡的
 * 舊名稱一起換成新名稱，分數才會原封不動。
 */
function weightScopeRuleRows(draft: DatabaseSnapshot, type: string, stage: string, detail: string): Row[] {
  return draft.tables['加權計分標準'].rows.filter(row => text(row['設計種類']) === type
    && text(row['階段']) === stage
    && (!detail || text(row['項目細節']) === detail));
}

function caseRowMatchesType(row: Row, type: string): boolean {
  const rowType = text(row['設計種類'] ?? row['設計類型'] ?? row['設計總類']);
  return rowType === type || normalizeDesignType(rowType) === normalizeDesignType(type);
}

/** 把既有案件資料裡的階段／項目細節名稱換成新名稱，回傳實際改動的案件筆數。 */
function renameWeightScopeInCases(draft: DatabaseSnapshot, type: string, stage: string, detail: string, newStage: string, newDetail: string): number {
  let changed = 0;
  for (const row of draft.tables.database.rows) {
    if (!caseRowMatchesType(row, type) || text(row['階段']) !== stage) continue;
    let touched = false;
    if (detail) {
      // 項目細節是可複選的多值欄位（實際資料一律用 ", " 分隔），只換掉相符的那一個項目，
      // 其餘項目與順序都保持原樣。
      const values = splitDetailValues(row['項目細節']);
      if (!values.includes(detail)) continue;
      if (newDetail && newDetail !== detail) {
        row['項目細節'] = values.map(item => (item === detail ? newDetail : item)).join(', ');
        touched = true;
      }
    }
    if (newStage && newStage !== stage) { row['階段'] = newStage; touched = true; }
    if (touched) changed += 1;
  }
  return changed;
}

/** 這個階段／項目細節目前有幾筆案件正在使用——刪除前要據實告訴使用者影響範圍。 */
function countCasesUsingWeightScope(database: DatabaseSnapshot, type: string, stage: string, detail: string): number {
  return database.tables.database.rows.filter(row => caseRowMatchesType(row, type)
    && text(row['階段']) === stage
    && (!detail || splitDetailValues(row['項目細節']).includes(detail))).length;
}

function removeCaseDependentRows(draft: DatabaseSnapshot, caseId: string): { modificationRows: number; supplementRows: number } {
  const modifications = draft.tables['修改統計表'];
  const beforeModifications = modifications.rows.length;
  modifications.rows = modifications.rows.filter(row => text(row['案件編號']) !== caseId);
  const supplements = draft.tables['補充資料連結'];
  const beforeSupplements = supplements.rows.length;
  supplements.rows = supplements.rows.filter(row => text(row['案件編號']) !== caseId);
  return {
    modificationRows: beforeModifications - modifications.rows.length,
    supplementRows: beforeSupplements - supplements.rows.length
  };
}

function normalizedTableRow(headers: string[], value: unknown): Row {
  const source = asRow(value);
  return Object.fromEntries(headers.map(header => [header, text(source[header])])) as Row;
}

function rowsDiffer(headers: string[], left: Row, right: Row): boolean {
  return headers.some(header => text(left[header]) !== text(right[header]));
}

function normalizedAccessList(value: unknown, allowed: string[]): string[] {
  let values: unknown[] = [];
  if (Array.isArray(value)) values = value;
  else {
    const raw = text(value);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        values = Array.isArray(parsed) ? parsed : [];
      } catch { values = raw.split(/[\n,，、|｜]/); }
    }
  }
  return unique(values.map(text).filter(item => allowed.includes(item)));
}

function normalizedSkillMappings(value: unknown): Array<{ name: string; type: string; stage: string }> {
  const rows = Array.isArray(value) ? value : (() => { try { const parsed = JSON.parse(text(value)); return Array.isArray(parsed) ? parsed : []; } catch { return []; } })();
  const seen = new Set<string>();
  return rows.map(asRow).map(row => ({
    name: text(row.name || row['技能']), type: text(row.type || row['設計種類']) || '平面', stage: text(row.stage || row['階段']) || '後製'
  })).filter(row => row.name && !seen.has(row.name) && (seen.add(row.name), true)).slice(0, 30);
}

function normalizedReplyTemplates(value: unknown): Record<string, string> {
  let source = value;
  if (typeof source === 'string') { try { source = JSON.parse(source); } catch { source = {}; } }
  const entries: Array<[string, string]> = Array.isArray(source)
    ? source.map(item => {
      const row = asRow(item);
      return [text(row.detail || row['項目細節']), text(row.content || row.text || row['回信內容'])];
    })
    : (source && typeof source === 'object'
      ? Object.entries(source as Record<string, unknown>).map(([detail, content]) => [text(detail), text(content)])
      : []);
  return Object.fromEntries(entries.filter(([detail, content]) => detail && content && detail.length <= 80 && content.length <= 10000).slice(0, 80));
}
function normalizedReplyTemplateDefault(value: unknown, templates: Record<string, string>): string {
  const requested = text(value), keys = Object.keys(templates || {});
  return keys.includes(requested) ? requested : (keys[0] || '');
}

function sessionToken(payload: ApiPayload): string {
  return text(payload.editorToken || payload.token);
}
function commitMessage(action: string, session: SessionRecord | null): string {
  const actor = text(session?.user || session?.account || 'anonymous');
  return `data: ${action} via Cloudflare Worker (${actor})`;
}

interface AuctionPassGroup { id: string; name: string; level: 'admin' | 'user'; salt: string; hash: string; ver: number; updatedAt: number }

async function sha256Base64Url(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  const bytes = new Uint8Array(digest);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `${crypto.randomUUID()}.${btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')}`;
}

async function secureEqual(actual: string, expected: string): Promise<boolean> {
  const [left, right] = await Promise.all([
    crypto.subtle.digest('SHA-256', new TextEncoder().encode(actual)),
    crypto.subtle.digest('SHA-256', new TextEncoder().encode(expected))
  ]);
  const subtle = crypto.subtle as SubtleCrypto & {
    timingSafeEqual(a: ArrayBuffer | ArrayBufferView, b: ArrayBuffer | ArrayBufferView): boolean;
  };
  return subtle.timingSafeEqual(left, right);
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  const binary = atob(padded);
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

async function deriveLocalPassword(password: string, salt: Uint8Array<ArrayBuffer>, iterations = LOCAL_PASSWORD_ITERATIONS): Promise<Uint8Array<ArrayBuffer>> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

async function hashLocalPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const derived = await deriveLocalPassword(password, salt);
  return `${LOCAL_PASSWORD_PREFIX}$${LOCAL_PASSWORD_ITERATIONS}$${bytesToBase64Url(salt)}$${bytesToBase64Url(derived)}`;
}

async function verifyLocalPassword(password: string, encoded: unknown): Promise<boolean> {
  const [prefix, iterationText, saltText, expectedText, ...extra] = text(encoded).split('$');
  const iterations = Number(iterationText);
  if (prefix !== LOCAL_PASSWORD_PREFIX || extra.length || !Number.isInteger(iterations) || iterations < 100_000 || iterations > 1_000_000 || !saltText || !expectedText) return false;
  try {
    const expected = base64UrlToBytes(expectedText);
    const actual = await deriveLocalPassword(password, base64UrlToBytes(saltText), iterations);
    if (actual.byteLength !== expected.byteLength) return false;
    const subtle = crypto.subtle as SubtleCrypto & {
      timingSafeEqual(a: ArrayBuffer | ArrayBufferView, b: ArrayBuffer | ArrayBufferView): boolean;
    };
    return subtle.timingSafeEqual(actual, expected);
  } catch { return false; }
}

function isReservedShortcutPassword(password: string): boolean {
  return password === 'test' || /^\d{4}$/.test(password);
}

function parseCommentList(value: unknown): Row[] {
  return parseComments(value).map(item => ({ ...item }));
}

type CaseDesignImage = { fileName: string; url: string; unsent?: true; unsentAt?: string };
const UNSENT_IMAGE_TTL_MS = 14 * 24 * 60 * 60 * 1000;

function parseCaseDesignImages_(row: Row): CaseDesignImage[] {
  try {
    const parsed = JSON.parse(text(row['圖片連結']) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(item => (item && typeof item === 'object' && !Array.isArray(item))
        ? { fileName: text((item as Row).fileName), url: text((item as Row).url), ...((item as Row).unsent ? { unsent: true as const, ...(text((item as Row).unsentAt) ? { unsentAt: text((item as Row).unsentAt) } : {}) } : {}) }
        : { fileName: '', url: text(item) })
      .filter(item => isHttpUrl(item.url));
  } catch { return []; }
}

/** 分段編碼，避免一次產生整串「二進位字串」＋ btoa 結果＋多次 replace 的複本（Durable Object 只有 128 MB 記憶體，
 * 帶大附件寄信時曾因此爆掉）。純 ASCII 字串（MIME 本體全是 base64／標頭）可直接分段；含非 ASCII 才走 UTF-8 位元組。 */
function utf8ToBase64Url(value: string): string {
  // eslint-disable-next-line no-control-regex
  if (!/[^\x00-\x7f]/.test(value)) {
    const parts: string[] = [];
    const step = 3 * 16384;
    for (let at = 0; at < value.length; at += step) parts.push(btoa(value.slice(at, at + step)));
    return parts.join('').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }
  return bytesToBase64Url(new TextEncoder().encode(value));
}

/** RFC 2047 encoded-word，避免中文主旨在信件標頭裡變成亂碼。 */
function encodeMimeHeaderText(value: string): string {
  return `=?UTF-8?B?${btoa(String.fromCharCode(...new TextEncoder().encode(value)))}?=`;
}

/** 把單一個「顯示名 <email>」或純 email 字串，依 RFC 2047 把顯示名編碼——沒有這一步，中文顯示名會以未宣告編碼的原始 UTF-8 位元組寫進標頭，部分郵件用戶端（含 Gmail 本身）會顯示成亂碼。 */
function encodeMimeAddress(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^"?([^"<]*?)"?\s*<([^<>]+)>$/);
  if (!match) return trimmed;
  const name = match[1].trim();
  const email = match[2].trim();
  if (!name) return `<${email}>`;
  if (/^[\x20-\x7e]*$/.test(name)) return /[",]/.test(name) ? `"${name.replace(/"/g, '\\"')}" <${email}>` : `${name} <${email}>`;
  return `${encodeMimeHeaderText(name)} <${email}>`;
}

function mimeAddressList(value: string): string {
  return value.split(',').map(part => part.trim()).filter(Boolean).map(encodeMimeAddress).join(', ');
}

/** 把 HTML 內容轉成陽春的純文字版本，當 multipart/alternative 的 text/plain 備援分支——Workers 執行環境沒有 DOM，用正規表達式手動處理，不追求完美還原格式，只求可讀。 */
function htmlToPlainText(html: string): string {
  return html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function base64Encode(value: string): string {
  const bytes = new TextEncoder().encode(value);
  const parts: string[] = [];
  for (let at = 0; at < bytes.length; at += 3 * 4096) parts.push(btoa(String.fromCharCode.apply(null, bytes.subarray(at, at + 3 * 4096) as unknown as number[])));
  return parts.join('').replace(/(.{76})/g, '$1\n');
}

/** 呼叫端傳進來的 base64 都已去掉空白；分段切行比整串 regex 省記憶體。 */
function wrapMimeBase64(value: string): string {
  const clean = /\s/.test(value) ? value.replace(/\s+/g, '') : value;
  const lines: string[] = [];
  for (let at = 0; at < clean.length; at += 76) lines.push(clean.slice(at, at + 76));
  return lines.join('\r\n');
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** payload 沒有帶 bodyHtml（例如舊呼叫端還在傳純文字）時的備援：把純文字逃脫後轉成等效的 HTML 段落。 */
function resolveBodyHtml(payload: ApiPayload): string {
  const bodyHtml = text(payload.bodyHtml);
  if (bodyHtml) return bodyHtml;
  return escapeHtml(text(payload.bodyText)).replace(/\n/g, '<br>');
}

type GmailInlineImage = { contentId: string; fileName: string; mimeType: string; base64: string; bytes: number };
const GMAIL_INLINE_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const GMAIL_INLINE_IMAGE_MAX_COUNT = 30;
const GMAIL_INLINE_IMAGE_MAX_BYTES = 8 * 1024 * 1024;
const GMAIL_INLINE_IMAGE_MAX_TOTAL_BYTES = 18 * 1024 * 1024;
/** 瀏覽信件串時，每封信最多回抓幾張內嵌圖片的縮圖、整條信件串最多回抓幾張——只是控制 Worker 對 Gmail API
 * 額外呼叫次數與回應大小的上限，不是安全性邊界；超過上限的圖片不會顯示縮圖，但文字內容仍然完整顯示。 */
const GMAIL_THREAD_IMAGE_LIMIT_PER_MESSAGE = 6;
const GMAIL_THREAD_IMAGE_LIMIT_TOTAL = 24;
/** 縮圖合計上限（解碼後大小）：Durable Object 只有 128 MB 記憶體、RPC 回應上限 32 MB，圖片太多太大時整個讀信會失敗。 */
const GMAIL_THREAD_IMAGE_MAX_TOTAL_BYTES = 15 * 1024 * 1024;

function resolveGmailInlineImages(payload: ApiPayload): GmailInlineImage[] {
  const values = Array.isArray(payload.inlineImages) ? payload.inlineImages : [];
  if (values.length > GMAIL_INLINE_IMAGE_MAX_COUNT) throw new Error(`每封信最多可放 ${GMAIL_INLINE_IMAGE_MAX_COUNT} 張照片`);
  let totalBytes = 0;
  return values.map((value, index) => {
    const row = asRow(value);
    const mimeType = text(row.mimeType).toLowerCase();
    const rawBase64 = text(row.base64).replace(/^data:[^;,]+;base64,/i, '').replace(/\s+/g, '');
    const contentId = text(row.contentId);
    if (!GMAIL_INLINE_IMAGE_TYPES.has(mimeType)) throw new Error('信件照片僅支援 JPG、PNG、WebP 或 GIF');
    if (!/^[A-Za-z0-9._@-]{1,160}$/.test(contentId)) throw new Error('信件照片識別碼格式錯誤');
    if (!rawBase64 || !/^[A-Za-z0-9+/]*={0,2}$/.test(rawBase64)) throw new Error('信件照片內容格式錯誤');
    const padding = rawBase64.endsWith('==') ? 2 : rawBase64.endsWith('=') ? 1 : 0;
    const bytes = Math.max(0, Math.floor(rawBase64.length * 3 / 4) - padding);
    if (bytes > GMAIL_INLINE_IMAGE_MAX_BYTES) throw new Error('單張信件照片不可超過 8 MB');
    totalBytes += bytes;
    if (totalBytes > GMAIL_INLINE_IMAGE_MAX_TOTAL_BYTES) throw new Error('信件內嵌照片總量不可超過 18 MB');
    const extension = mimeType === 'image/jpeg' ? 'jpg' : mimeType.slice('image/'.length);
    return { contentId, fileName: `inline-${index + 1}.${extension}`, mimeType, base64: rawBase64, bytes };
  });
}

/** 附加檔案（跟內嵌圖片是兩件不同的事——內嵌圖片一定是 jpg/png/webp/gif、透過 cid: 參照顯示在信件
 * 本文裡；附加檔案可以是任意檔案類型，不會出現在本文中，收件端看到的是獨立的附件清單，比照一般
 * 郵件用戶端「附加檔案」的既有體驗）。**15 MB 這兩個上限（單檔／整封信合計）刻意訂得比 Gmail 本身
 * 25 MB 的建議上限更保守**——因為這裡收到的是先經過 base64 編碼、包在同一個 JSON 請求裡的內容，
 * base64 本身會讓資料膨脹成原始大小的約 4/3 倍，而整個請求（見 index.ts 的 MAX_REQUEST_BYTES=28MB）
 * 本身就有上限；15 MB 解碼後的附件約需要 20 MB 的 base64 文字，加上內文/標頭等其餘 JSON 欄位仍留有
 * 餘裕、不會頂到 28MB 的天花板。跟內嵌圖片各自 8 MB／18 MB 的既有上限是獨立分開計算，不會疊加成一個
 * 更嚴格的合計，這是刻意的簡化（兩種檔案的使用情境不同，沒有強制要求兩者合計也要落在某個更小的範圍
 * 內；如果使用者同時塞爆內嵌圖片與附件兩種上限，最終還是會被 MAX_REQUEST_BYTES 這道更前面的關卡擋下，
 * 只是錯誤訊息會是籠統的「請求內容過大」而不是這裡精確的檔名/大小提示）。 */
type GmailAttachment = { fileName: string; mimeType: string; base64: string; bytes: number };
const GMAIL_ATTACHMENT_MAX_COUNT = 10;
const GMAIL_ATTACHMENT_MAX_BYTES = 15 * 1024 * 1024;
const GMAIL_ATTACHMENT_MAX_TOTAL_BYTES = 15 * 1024 * 1024;

function resolveGmailAttachments(payload: ApiPayload): GmailAttachment[] {
  const values = Array.isArray(payload.attachments) ? payload.attachments : [];
  if (values.length > GMAIL_ATTACHMENT_MAX_COUNT) throw new Error(`每封信最多可附加 ${GMAIL_ATTACHMENT_MAX_COUNT} 個檔案`);
  let totalBytes = 0;
  return values.map(value => {
    const row = asRow(value);
    const fileName = text(row.fileName).slice(0, 200) || '附件';
    const mimeType = text(row.mimeType).toLowerCase() || 'application/octet-stream';
    const rawBase64 = text(row.base64).replace(/^data:[^;,]+;base64,/i, '').replace(/\s+/g, '');
    if (!rawBase64 || !/^[A-Za-z0-9+/]*={0,2}$/.test(rawBase64)) throw new Error(`${fileName} 附件內容格式錯誤`);
    const padding = rawBase64.endsWith('==') ? 2 : rawBase64.endsWith('=') ? 1 : 0;
    const bytes = Math.max(0, Math.floor(rawBase64.length * 3 / 4) - padding);
    if (bytes > GMAIL_ATTACHMENT_MAX_BYTES) throw new Error(`${fileName} 超過 15 MB，請改用雲端連結分享`);
    totalBytes += bytes;
    if (totalBytes > GMAIL_ATTACHMENT_MAX_TOTAL_BYTES) throw new Error('信件附加檔案總量不可超過 15 MB');
    return { fileName, mimeType, base64: rawBase64, bytes };
  });
}

/** 附件檔名是使用者電腦上檔案原本的名字，屬於不受信任輸入（跟既有內嵌圖片固定用伺服器產生的檔名
 * inline-N.ext 不同），要安全地寫進 MIME 標頭參數值：先去掉 CR/LF／雙引號（防止標頭注入、或提早跳出
 * quoted-string 讓後面的文字被誤判成額外的標頭參數），純 ASCII 檔名直接當 filename="..." 使用；含中文
 * 等非 ASCII 字元時（這個系統的實際使用情境很常見），改用 RFC 2231 star 參數（filename*=UTF-8''
 * <percent-encoded>，現代郵件用戶端含 Gmail 本身都支援），並保留一份把非 ASCII 字元替換成底線的 ASCII
 * 版本當 filename="..." 保底，不支援 RFC 2231 的極少數舊用戶端至少還看得到一個檔名可用，不會完全沒有。 */
function mimeAttachmentFilenameParams(fileName: string): string {
  const cleaned = (fileName || '').replace(/[\r\n"]/g, '').trim() || 'attachment';
  if (/^[\x20-\x7e]*$/.test(cleaned)) return `filename="${cleaned}"`;
  const asciiFallback = cleaned.replace(/[^\x20-\x7e]/g, '_') || 'attachment';
  const encoded = encodeURIComponent(cleaned).replace(/[!'()*]/g, char => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
  return `filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

function gmailBodyWithSignature(bodyHtml: string, signatureHtml = ''): string {
  if (!signatureHtml.trim()) return bodyHtml;
  return `${bodyHtml}<br><br><div>${signatureHtml}</div>`;
}

function gmailPlainBodyWithSignature(bodyHtml: string, signatureHtml = ''): string {
  const bodyText = htmlToPlainText(bodyHtml);
  const signatureText = htmlToPlainText(signatureHtml);
  return signatureText ? `${bodyText}\n\n${signatureText}`.trim() : bodyText;
}

/** 組出寄送用的 RFC822 MIME 信件：一般信件為 multipart/alternative，含照片時改用 multipart/related 包住
 * 內嵌 CID 圖片；含附加檔案時（不論有沒有內嵌圖片），最外層再包一層 multipart/mixed——這是真正的信件用
 * 戶端（Gmail／Outlook 等）處理附件的標準巢狀方式：「內文本身」（不管是純 alternative 還是 related）整個
 * 當成 mixed 底下的第一個 part，後面接著逐一附件 part。沒有附件時完全維持原本的結構與位元組輸出，不會
 * 因為這次擴充而多包一層不必要的 mixed。 */
function buildGmailRawMessage(options: { to: string; cc?: string; subject: string; bodyHtml: string; signatureHtml?: string; quotedHtml?: string; quotedText?: string; inlineImages?: GmailInlineImage[]; attachments?: GmailAttachment[]; threadHeaders?: { inReplyTo: string; references: string; subject: string } }): string {
  const headers: string[] = [];
  headers.push(`To: ${mimeAddressList(options.to)}`);
  if (options.cc && mimeAddressList(options.cc)) headers.push(`Cc: ${mimeAddressList(options.cc)}`);
  const subjectText = options.threadHeaders ? options.threadHeaders.subject : options.subject;
  headers.push(`Subject: ${encodeMimeHeaderText(subjectText)}`);
  if (options.threadHeaders) {
    headers.push(`In-Reply-To: ${options.threadHeaders.inReplyTo}`);
    headers.push(`References: ${options.threadHeaders.references}`);
  }
  headers.push('MIME-Version: 1.0');
  const boundary = `machi_alt_${crypto.randomUUID().replace(/-/g, '')}`;
  const relatedBoundary = `machi_related_${crypto.randomUUID().replace(/-/g, '')}`;
  const mixedBoundary = `machi_mixed_${crypto.randomUUID().replace(/-/g, '')}`;
  const images = options.inlineImages || [];
  const attachments = options.attachments || [];
  const fullHtml = `${gmailBodyWithSignature(options.bodyHtml, options.signatureHtml)}${options.quotedHtml ? `<br><br>${options.quotedHtml}` : ''}`;
  const fullPlainText = `${gmailPlainBodyWithSignature(options.bodyHtml, options.signatureHtml)}${options.quotedText ? `\n\n${options.quotedText}` : ''}`;
  const plainPart = [
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    base64Encode(fullPlainText)
  ].join('\r\n');
  const htmlPart = [
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    base64Encode(fullHtml)
  ].join('\r\n');
  const alternativeBody = `${plainPart}\r\n${htmlPart}\r\n--${boundary}--`;
  const relatedParts = images.map(image => [
    `--${relatedBoundary}`,
    `Content-Type: ${image.mimeType}; name="${image.fileName}"`,
    'Content-Transfer-Encoding: base64',
    `Content-ID: <${image.contentId}>`,
    `Content-Disposition: inline; filename="${image.fileName}"`,
    '',
    wrapMimeBase64(image.base64)
  ].join('\r\n')).join('\r\n');
  // 「內文本體」：沒有附件時，這就是整封信最外層的內容，直接用它自己的 Content-Type 當頂層標頭；
  // 有附件時，這整段會變成外層 multipart/mixed 底下的第一個 part（見下方 body 組裝）。
  const contentType = images.length ? `multipart/related; boundary="${relatedBoundary}"` : `multipart/alternative; boundary="${boundary}"`;
  const contentBody = images.length
    ? `--${relatedBoundary}\r\nContent-Type: multipart/alternative; boundary="${boundary}"\r\n\r\n${alternativeBody}\r\n${relatedParts}\r\n--${relatedBoundary}--`
    : alternativeBody;
  const attachmentParts = attachments.map(attachment => [
    `--${mixedBoundary}`,
    `Content-Type: ${attachment.mimeType}; ${mimeAttachmentFilenameParams(attachment.fileName)}`,
    'Content-Transfer-Encoding: base64',
    `Content-Disposition: attachment; ${mimeAttachmentFilenameParams(attachment.fileName)}`,
    '',
    wrapMimeBase64(attachment.base64)
  ].join('\r\n')).join('\r\n');
  headers.push(`Content-Type: ${attachments.length ? `multipart/mixed; boundary="${mixedBoundary}"` : contentType}`);
  const body = attachments.length
    ? `--${mixedBoundary}\r\nContent-Type: ${contentType}\r\n\r\n${contentBody}\r\n${attachmentParts}\r\n--${mixedBoundary}--`
    : contentBody;
  return utf8ToBase64Url(`${headers.join('\r\n')}\r\n\r\n${body}`);
}

type GmailMessagePart = {
  mimeType?: string;
  headers?: Array<{ name?: string; value?: string }>;
  body?: { data?: string; attachmentId?: string; size?: number };
  parts?: GmailMessagePart[];
};

/** 遞迴走訪 Gmail 訊息的 MIME parts，優先取 text/plain。 */
function extractPlainTextFromGmailPayload(payload: GmailMessagePart | undefined): string {
  if (!payload) return '';
  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    try { return new TextDecoder('utf-8').decode(base64UrlToBytes(payload.body.data)); } catch { return ''; }
  }
  for (const part of payload.parts || []) {
    const found = extractPlainTextFromGmailPayload(part);
    if (found) return found;
  }
  return '';
}

/** 只在 Worker 內部解碼原始 HTML，用於轉純文字及擷取結構化連結；原始 HTML 不會回傳前端。 */
function extractHtmlFromGmailPayload(payload: GmailMessagePart | undefined): string {
  if (!payload) return '';
  if (payload.mimeType === 'text/html' && payload.body?.data) {
    try { return new TextDecoder('utf-8').decode(base64UrlToBytes(payload.body.data)); } catch { return ''; }
  }
  for (const part of payload.parts || []) {
    const found = extractHtmlFromGmailPayload(part);
    if (found) return found;
  }
  return '';
}

/** 少數 HTML-only 信件沒有 text/plain；在 Worker 端轉成純文字，仍不把外部寄件人的原始 HTML 傳給前端。 */
function extractHtmlAsPlainTextFromGmailPayload(payload: GmailMessagePart | undefined): string {
  return htmlToPlainText(extractHtmlFromGmailPayload(payload));
}

/** 遞迴走訪 MIME parts，找出所有「圖片＋有 attachmentId」的 part（不管是不是嚴格的 inline 附件，
 * 只要是圖片一律當縮圖抓回來顯示——比起去解析 HTML 本文裡的 cid: 參照再一一比對，這樣抓得到的
 * 圖片集合更完整也更不容易遺漏，反正只是拿來當唯讀縮圖顯示，不是要精確還原原始排版）。 */
function collectGmailImageParts(payload: GmailMessagePart | undefined, out: GmailMessagePart[] = []): GmailMessagePart[] {
  if (!payload) return out;
  if (text(payload.mimeType).toLowerCase().startsWith('image/') && payload.body?.attachmentId) out.push(payload);
  for (const part of payload.parts || []) collectGmailImageParts(part, out);
  return out;
}

/** Gmail 附件 API 回傳的 data 是 base64url，data: URI 需要標準 base64——兩者差別只在 62/63 這兩個字元跟結尾補
 * 齊，直接字元替換＋補 padding 即可，不需要真的解碼成 bytes 再重新編碼一次。 */
function gmailAttachmentDataUrl(mimeType: string, base64UrlData: string): string {
  const standard = base64UrlData.replace(/-/g, '+').replace(/_/g, '/');
  const padded = standard + '='.repeat((4 - (standard.length % 4)) % 4);
  return `data:${mimeType || 'image/png'};base64,${padded}`;
}

/**
 * 修改內容裡的文字超連結（[{text,url}]，存成 JSON 字串）。只收 http(s) 網址、而且文字真的出現在修改內容裡，
 * 最多 30 筆；沒有就存空字串。前台顯示修改紀錄時用它把「調整需求」這類文字還原成連結。
 */
function modificationContentLinks(value: unknown, content: string): string {
  const seen = new Set<string>();
  const links = (Array.isArray(value) ? value : []).map(item => {
    const entry = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    return { text: text(entry.text).slice(0, 200), url: text(entry.url).slice(0, 2000) };
  }).filter(link => {
    if (!link.text || !isHttpUrl(link.url) || !content.includes(link.text)) return false;
    const key = `${link.text}\n${link.url}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 30);
  return links.length ? JSON.stringify(links) : '';
}

const isCustomerUnitRule = (rule: string): boolean => /^(?:department|group):.+$/i.test(rule);
const customerRuleTarget = (rule: string): string => text(rule.slice(rule.indexOf(':') + 1));

/** 從單一標頭值（可能是逗號分隔的多個「顯示名 <email>」或純 email）擷取出所有 email，一律轉小寫方便比對。 */
function extractEmailAddressesFromHeader(value: string): string[] {
  return (value.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || []).map(email => email.toLowerCase());
}

/** 跟 extractEmailAddressesFromHeader 類似，但保留每個地址原本的顯示名（沒有顯示名才只剩 email）——
 * 給需要把建議收件人／副本顯示給使用者看（而不是只拿來做 email 比對）的地方用，例如
 * computeReplySuggestion 組出的副本清單，這樣信件編輯器的聯絡人晶片才能顯示姓名而不是一長串信箱。 */
function extractAddressEntriesFromHeader(value: string): { email: string; full: string }[] {
  return value.split(',').map(part => part.trim()).filter(Boolean).map(part => {
    const match = part.match(/^"?([^"<]*?)"?\s*<([^<>]+)>$/);
    const email = (match ? match[2] : part).trim().toLowerCase();
    const name = match ? match[1].trim() : '';
    return { email, full: name ? `${name} <${email}>` : email };
  }).filter(entry => /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(entry.email));
}

/** 彙整整條信件串裡（不分哪一封信）出現過的所有收件人／寄件人／副本 email，用來判斷「這個系統帳號算不算
 * 這封信的相關人」——這是查看/回覆信件串真正的權限依據，取代原本「只有當初按下寄出的那個帳號」的嚴格比對。 */
function gmailThreadParticipantEmails(messages: unknown[]): Set<string> {
  const emails = new Set<string>();
  for (const message of messages) {
    const headers = (asRow(asRow(message).payload).headers) as Array<{ name?: string; value?: string }> | undefined;
    for (const name of ['From', 'To', 'Cc']) extractEmailAddressesFromHeader(gmailHeaderValue(headers, name)).forEach(email => emails.add(email));
  }
  return emails;
}

/** 這筆案件的「專案負責人」是不是登入者本人：負責人欄位可能是姓名、Email 或「姓名 <Email>」，跟前台的比對規則一致（姓名等於顯示名稱／帳號，或欄位裡的 Email 等於登入帳號）。 */
function caseOwnerMatchesSession(row: Row, session: SessionRecord, displayName = ''): boolean {
  const owner = text(row['專案負責人']).toLowerCase();
  if (!owner) return false;
  const account = canonicalAccount(session.account);
  const user = text(session.user).toLowerCase();
  const ownerEmail = (owner.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i) || [''])[0];
  const display = text(displayName).toLowerCase();
  return Boolean((user && owner === user) || (display && owner === display) || (account && owner === account) || (ownerEmail && account && ownerEmail === account));
}

/** 目前登入帳號本身的 email 是否出現在這條信件串的收件人/寄件人/副本裡——只有「信件內容本身相關的人」
 * 才看得到內容、也才能回信，不是只要有系統層級的發信權限就行，其他帳號完全看不到這個案件的通信內容。 */
function accountIsGmailThreadParticipant(account: unknown, messages: unknown[]): boolean {
  const email = canonicalAccount(account);
  if (!email || !email.includes('@')) return false;
  return gmailThreadParticipantEmails(messages).has(email);
}

/** 信件串就在這個帳號自己的信箱裡（綁定／寄出信件串的帳號本人）一律算相關人：用「串信」綁定的信件串，
 * 本人可能是密件副本或透過群組信箱收到，標頭 To／Cc 裡不會出現自己，以前會被當成「不是相關人」擋下回信。 */
function canAccessCaseMailThread(account: unknown, owner: unknown, messages: unknown[], isCaseDesigner = false): boolean {
  const email = canonicalAccount(account);
  return isCaseDesigner || Boolean(email) && email === canonicalAccount(owner) || accountIsGmailThreadParticipant(account, messages);
}

/** 案件的設計負責人本來就要能讀／回這條信件串，即使信件串的收件人/副本沒有列到他（2026-11-04：26100203 的
 * 設計負責人 Anna 不在原信收件人/副本裡，結果讀不到信件串、無法回信）。 */
function isCaseDesignerSession(row: Row, session: { user?: string; account?: string } | null): boolean {
  const designer = text(row['設計負責人']).toLowerCase();
  if (!designer || !session) return false;
  const user = text(session.user).toLowerCase();
  const local = canonicalAccount(session.account).split('@')[0].toLowerCase();
  return user === designer || user.startsWith(designer) || local === designer || local.split(/[._-]/)[0] === designer;
}

/**
 * Gmail 的 threads.get 會把草稿、垃圾桶與垃圾郵件也一起列進信件串。這個系統的「排程寄信」會在信件串裡建立
 * Gmail 草稿，使用者自己也常留有未寄出的回覆草稿；以前回信固定拿「最後一封」當回覆對象，最後一封剛好是
 * 草稿時：草稿常常沒有 Message-Id → 回信直接失敗；或 In-Reply-To 指向一封從沒寄出的信 → 回信接不進原本
 * 的信件串（2026-09-18 回報「串信有時候無法回信、有時候不在該封信件串裡」）。讀信、回信、排程回信一律
 * 只看真正寄出／收到的信。
 */
const GMAIL_UNDELIVERED_LABELS = new Set(['DRAFT', 'TRASH', 'SPAM']);
function deliveredThreadMessages(messages: unknown[]): Row[] {
  const all = (Array.isArray(messages) ? messages : []).map(asRow);
  const labelsOf = (message: Row) => Array.isArray(message.labelIds) ? message.labelIds.map(text) : [];
  const delivered = all.filter(message => !labelsOf(message).some(label => GMAIL_UNDELIVERED_LABELS.has(label)));
  if (delivered.length) return delivered;
  // 整串都被寄件帳號丟進垃圾桶／垃圾郵件時，寧可退回「除草稿外」的內容，也不要讓設計師讀不到信件串、無法回信
  // （2026-11-04：26100203 Anna 回信讀到「沒有信件」）。
  return all.filter(message => !labelsOf(message).includes('DRAFT'));
}
/**
 * 退信通知（寄件人 mailer-daemon／postmaster）會被 Gmail 收進同一條信件串，而且常常是最後一封。回信若拿它當
 * 回覆對象，收件人會變成 mailer-daemon@googlemail.com：系統顯示已寄出，但沒有人收到（2026-12-28：26120205
 * Anna 回信）。只寄給退信地址的信（先前誤寄的那封）同樣不能當回覆對象。讀信畫面仍保留退信通知，讓使用者看得到。
 */
const isBounceAddress = (email: string): boolean => /^(?:mailer-daemon|postmaster)@/i.test(email.trim());
function withoutBounceAddresses(value: string): string {
  const parts = value.split(',').map(part => part.trim()).filter(Boolean);
  return parts.filter(part => !extractEmailAddressesFromHeader(part).some(isBounceAddress)).join(', ');
}
function replyableThreadMessages(messages: Row[]): Row[] {
  const kept = messages.filter(message => {
    const headers = (asRow(message.payload).headers) as Array<{ name?: string; value?: string }> | undefined;
    if (extractEmailAddressesFromHeader(gmailHeaderValue(headers, 'From')).some(isBounceAddress)) return false;
    const recipients = extractEmailAddressesFromHeader(gmailHeaderValue(headers, 'To'));
    return !recipients.length || !recipients.every(isBounceAddress);
  });
  return kept.length ? kept : messages;
}
/** 回覆對象：最後一封帶有 Message-Id 的信。 */
function replyAnchorMessage(messages: unknown[]): Row | null {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = asRow(messages[index]);
    const headers = (asRow(message.payload).headers) as Array<{ name?: string; value?: string }> | undefined;
    if (gmailHeaderValue(headers, 'Message-Id')) return message;
  }
  return null;
}

/** 信件串只顯示來回內容：移除標準簽名分隔線以及常見行動裝置簽名。knownSignatureTextList 是「這個帳號目前
 * 存的所有簽名檔」（Gmail 帳號本身的簽名＋所有自訂命名簽名檔，見 getCaseMailThread），逐一嘗試比對移除——
 * 不能只認「目前設成預設的那一組」，因為歷史信件當初寄出時用的可能是後來已經被切換掉的另一組簽名檔。 */
function stripSignatureFromPlainText(value: string, knownSignatureTextList: string[] = []): string {
  let body = value.replace(/\r\n?/g, '\n');
  const separator = body.search(/(?:^|\n)--[ \t]*(?:\n|$)/);
  if (separator >= 0) body = body.slice(0, separator);
  for (const candidate of knownSignatureTextList) {
    const known = candidate.replace(/\r\n?/g, '\n').trim();
    if (known && body.trimEnd().endsWith(known)) { body = body.trimEnd().slice(0, -known.length); break; }
  }
  body = body.replace(/\n*(?:Sent from my (?:iPhone|iPad|Android)|Get Outlook for (?:iOS|Android)|從我的 iPhone 傳送|由我的 iPhone 送出)[\s\S]*$/i, '');
  return body.trim();
}

/** 每封信只保留該次新增的內容，移除 Gmail／Outlook 已內嵌的舊引用，避免重建完整 thread 時重複堆疊。 */
function stripQuotedHistoryFromPlainText(value: string): string {
  const lines = value.replace(/\r\n?/g, '\n').split('\n');
  let quoteStart = -1;
  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();
    if (/^>/.test(trimmed) || /^-{2,}\s*(?:Original Message|原始郵件)\s*-{2,}$/i.test(trimmed)) {
      quoteStart = index;
      break;
    }
    if (/(?:wrote:|寫道[:：])$/i.test(trimmed)) {
      quoteStart = index;
      for (let previous = index - 1; previous >= Math.max(0, index - 3); previous -= 1) {
        if (!lines[previous].trim()) break;
        quoteStart = previous;
        if (/^On\s/i.test(lines[previous].trim())) break;
      }
      break;
    }
    if (/^(?:From|寄件者|寄件人):\s*/i.test(trimmed)) {
      if (lines.slice(index, index + 6).some(nextLine => /^(?:Subject|主旨):\s*/i.test(nextLine.trim()))) {
        quoteStart = index;
        break;
      }
    }
  }
  return (quoteStart >= 0 ? lines.slice(0, quoteStart) : lines).join('\n').trim();
}

/** 原始 HTML 也只保留該封新增內容，簽名與引用串後方的標記一律截掉。knownSignatureHtmlList 同樣是「這個
 * 帳號目前存的所有簽名檔」全部拿來比對（見 stripSignatureFromPlainText 的說明），取其中最早出現的一個
 * 匹配位置當作截斷點——即使歷史信件用的是後來已經改掉的舊簽名檔，仍然能正確辨識並截掉。 */
function gmailMessageVisibleHtml(message: Row, knownSignatureHtmlList: string[] = []): string {
  const payload = message.payload as GmailMessagePart | undefined;
  const html = extractHtmlFromGmailPayload(payload);
  if (!html) return '';
  let visibleEnd = html.length;
  const hiddenMarker = html.match(/<(?:div|blockquote)\b[^>]*class\s*=\s*["'][^"']*\bgmail_(?:signature|quote)\b[^"']*["'][^>]*>|<blockquote\b[^>]*type\s*=\s*["']?cite["']?[^>]*>/i);
  if (hiddenMarker?.index !== undefined) visibleEnd = Math.min(visibleEnd, hiddenMarker.index);
  for (const candidate of knownSignatureHtmlList) {
    const known = candidate.trim();
    if (!known) continue;
    const knownSignatureIndex = html.lastIndexOf(known);
    if (knownSignatureIndex >= 0) visibleEnd = Math.min(visibleEnd, knownSignatureIndex);
  }
  return html.slice(0, visibleEnd);
}

function gmailMessagePlainBody(message: Row, knownSignatureTextList: string[] = [], knownSignatureHtmlList: string[] = []): string {
  const payload = message.payload as GmailMessagePart | undefined;
  const visibleHtml = gmailMessageVisibleHtml(message, knownSignatureHtmlList);
  const rawBody = extractPlainTextFromGmailPayload(payload) || htmlToPlainText(visibleHtml) || extractHtmlAsPlainTextFromGmailPayload(payload) || text(message.snippet);
  return stripSignatureFromPlainText(stripQuotedHistoryFromPlainText(rawBody), knownSignatureTextList);
}

type GmailMessageLink = { text: string; url: string };

/** 從已移除簽名與引用串的 HTML 擷取安全的 http(s) 連結，前端只收到文字＋網址，不收到原始 HTML。
 * 這支函式現在只給「HTML 抽取失敗、只能退回純文字顯示」這條備援路徑用——getCaseMailThread 正常情況下
 * 會直接把（一樣先截掉簽名/引用串的）原始 HTML 交給前端，由前端自己的 DOMParser 白名單過濾器安全渲染，
 * 連結會是渲染結果的一部分，不需要再另外抽取一份。 */
function gmailMessageLinks(message: Row, knownSignatureHtmlList: string[] = []): GmailMessageLink[] {
  const html = gmailMessageVisibleHtml(message, knownSignatureHtmlList);
  const links: GmailMessageLink[] = [];
  const anchorPattern = /<a\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorPattern.exec(html)) && links.length < 40) {
    const url = (match[1] || match[2] || '').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"').replace(/&#39;/gi, "'").trim();
    const label = htmlToPlainText(match[3]).trim();
    if (!label || url.length > 2048) continue;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') continue;
      links.push({ text: label.slice(0, 500), url: parsed.toString() });
    } catch { /* 無效或非絕對網址不提供給前端 */ }
  }
  return links;
}

/** 逐封重建完整 Gmail thread，無條件附上先前每一封的新增內容，同時避免已嵌套引用造成重複。這裡只服務「正要
 * 寄出這封回覆」的單一已知簽名檔，跟 getCaseMailThread 瀏覽信件串時要比對「帳號存的所有簽名檔」是不同情境，
 * 所以維持單一字串參數，內部包成一個元素的陣列去呼叫共用的 gmailMessagePlainBody。 */
function gmailThreadQuote(messages: unknown[], knownSignatureText = '', knownSignatureHtml = ''): { html: string; plainText: string } {
  const items = messages.map(asRow).map(message => {
    const payload = message.payload as GmailMessagePart | undefined;
    const from = gmailHeaderValue(payload?.headers, 'From');
    const date = formatGmailDateForDisplay(gmailHeaderValue(payload?.headers, 'Date'));
    const body = gmailMessagePlainBody(message, [knownSignatureText], [knownSignatureHtml]);
    if (!body) return null;
    const heading = [date, from].filter(Boolean).join('，');
    const intro = heading ? `${heading} 寫道：` : '先前信件：';
    return {
      // 用 Gmail 自己產生回信時的標記（gmail_attr 標題列＋ blockquote.gmail_quote）。Gmail 會把「跟前一封
      // 重複的內容」收合成「⋯」，看不到明確的引用邊界時它會用猜的，往前多吃一段——使用者回報的「簽名檔
      // 被收進⋯裡」就是這樣來的。標記跟 Gmail 一致時，它才會剛好從引用區塊開始收合。
      html: `<div dir="ltr" class="gmail_attr">${escapeHtml(intro)}<br></div><blockquote class="gmail_quote" style="margin:0px 0px 0px 0.8ex;border-left:1px solid rgb(204,204,204);padding-left:1ex">${escapeHtml(body).replace(/\n/g, '<br>')}</blockquote>`,
      plainText: `${intro}\n${body.split('\n').map(line => `> ${line}`).join('\n')}`
    };
  }).filter((item): item is { html: string; plainText: string } => Boolean(item));
  if (!items.length) return { html: '', plainText: '' };
  return {
    html: `<div class="gmail_quote">${items.map(item => item.html).join('')}</div>`,
    plainText: items.map(item => item.plainText).join('\n\n')
  };
}

function gmailHeaderValue(headers: Array<{ name?: string; value?: string }> | undefined, name: string): string {
  const match = (headers || []).find(header => text(header.name).toLowerCase() === name.toLowerCase());
  return text(match?.value);
}

/** 讀取整條 Gmail 信件串（format=full）——排程寄送在真正寄出的那一刻（而不是排程建立當下）重新讀一次，
 * 拿到最新的標頭組正確的 In-Reply-To/References，跟使用者立即回信時的行為完全一致。找不到/讀取失敗直接
 * 丟例外，讓呼叫端統一處理（排程寄送失敗、立即查看信件串等情境各自需要不同的錯誤呈現方式）。 */
async function fetchGmailThreadMessages(accessToken: string, threadId: string): Promise<Row[]> {
  const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/threads/${encodeURIComponent(threadId)}?format=full`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  const data = await response.json().catch(() => ({})) as Row;
  const messages = deliveredThreadMessages(Array.isArray(data.messages) ? data.messages : []);
  if (!response.ok || !messages.length) throw new Error(text((data.error as Row)?.message) || '找不到原始信件串，無法回覆');
  return replyableThreadMessages(messages);
}

/** 依整條信件串最後一封信的標頭，組出回覆用的 raw MIME 訊息（In-Reply-To/References/Re: 主旨＋標準引用區）——
 * 排程寄送（dispatchScheduledMailItem）跟立即回信（replyCaseMail）共用同一套組信邏輯，確保排程真正寄出時的
 * 信件格式跟使用者當下按「送出回覆」完全一致。一併回傳 lastMessageId，供呼叫端查詢寄件帳號自己信箱裡對應
 * 的 threadId（見 findOwnMailboxThreadId），不用另外重新解析一次標頭。 */
function buildGmailReplyRawVariants(threadMessages: unknown[], options: { to: string; cc: string; bodyHtml: string; signatureHtml: string; inlineImages: GmailInlineImage[]; attachments?: GmailAttachment[] }): { buildRaw: (subject: string) => string; lastSubject: string; candidateSubject: string; lastMessageId: string } {
  const lastMessage = replyAnchorMessage(threadMessages) || asRow(threadMessages[threadMessages.length - 1]);
  const headers = (asRow(lastMessage.payload).headers) as Array<{ name?: string; value?: string }> | undefined;
  const lastMessageId = gmailHeaderValue(headers, 'Message-Id');
  const lastReferences = gmailHeaderValue(headers, 'References');
  const lastSubject = gmailHeaderValue(headers, 'Subject');
  if (!lastMessageId) throw new Error('無法取得原始信件標頭，無法回覆');
  const quote = gmailThreadQuote(threadMessages, htmlToPlainText(options.signatureHtml), options.signatureHtml);
  const buildRaw = (subject: string) => buildGmailRawMessage({
    to: options.to, cc: options.cc, subject: lastSubject, bodyHtml: options.bodyHtml, signatureHtml: options.signatureHtml,
    quotedHtml: quote.html, quotedText: quote.plainText, inlineImages: options.inlineImages, attachments: options.attachments,
    threadHeaders: { inReplyTo: lastMessageId, references: [lastReferences, lastMessageId].filter(Boolean).join(' '), subject }
  });
  return { buildRaw, lastSubject, candidateSubject: /^re:/i.test(lastSubject) ? lastSubject : `Re: ${lastSubject}`, lastMessageId };
}

/** 跨帳號回信（寄件帳號≠討論串擁有帳號）時，原本討論串的 threadId 是「擁有帳號」信箱裡的 ID，Google 官方
 * 文件明確說明 threadId 只在同一個信箱內有效，直接傳給不同帳號的 messages.send 會被拒絕——過去的做法是
 * 乾脆完全不傳 threadId，改靠 Gmail 自己用 References/In-Reply-To/Subject 做隱含分組。實測發現這種隱含
 * 分組在「寄件帳號自己那份寄出副本」這一側並不可靠：收件人那邊是 Gmail 收信當下即時比對，準確度高；但
 * 寄件人自己這一側是事後才要把剛寄出的這封信「補」進已經存在的討論串，Gmail 常常沒有正確歸類，導致寄件者
 * 打開自己的 Gmail 看到的是一封孤立的「Re:」信、不是原本那條完整討論串，體感上像是「這封信憑空消失」，
 * 但實際上信件本身確實已經寄到、也確實留有副本，只是沒有跟正確的討論串分在一起。
 * 修法：因為寄件帳號本來就是這條討論串的收件人/副本之一（否則走不到能回信的權限檢查），它自己的信箱裡
 * 一定也有一份「正在回覆的那封信」的副本——用寄件帳號自己的 token 搜尋 `rfc822msgid:` 找到那封信在它
 * 自己信箱裡對應的 threadId（每個帳號各自的信箱對同一封信會分配到不同的 threadId），寄出時改用這個
 * 「寄件帳號自己視角」下的 threadId，Gmail 就能可靠地把這次的回覆正確歸進同一個討論串，寄件人自己在
 * Gmail 裡才看得到完整的來回內容，不只是收件人那邊看得到。找不到（理論上不該發生，防呆用）就退回原本
 * 不帶 threadId 的行為，不會因為這個查詢失敗就整個擋下回信。 */
async function findOwnMailboxThreadId(accessToken: string, referenceMessageId: string): Promise<string> {
  const bareMessageId = referenceMessageId.replace(/^<|>$/g, '');
  if (!bareMessageId) return '';
  try {
    const response = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=1&q=${encodeURIComponent(`rfc822msgid:${bareMessageId}`)}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (!response.ok) return '';
    const data = await response.json().catch(() => ({})) as Row;
    const messages = Array.isArray(data.messages) ? data.messages as Array<{ threadId?: string }> : [];
    return text(messages[0]?.threadId);
  } catch { return ''; }
}

/** 找寄件帳號自己信箱裡的同一條信件串。只查「最後一封」不夠：他可能沒收到那一封（退信、後來才被加進副本），
 * 但信箱裡有同一串更早的信。所以由新到舊逐封查，找到就用；都沒有就回傳空字串。最多查 10 封，避免太多對外呼叫。 */
async function findOwnMailboxThreadIdForThread(accessToken: string, threadMessages: unknown[]): Promise<string> {
  const headersOf = (message: unknown) => (asRow(asRow(message).payload).headers) as Array<{ name?: string; value?: string }> | undefined;
  const newestFirst = [...threadMessages].reverse();
  // References 記著更早的信，信件串裡已刪掉的那幾封也查得到。
  const ids = [
    ...newestFirst.map(message => gmailHeaderValue(headersOf(message), 'Message-Id')),
    ...newestFirst.flatMap(message => (gmailHeaderValue(headersOf(message), 'References').match(/<[^<>\s]+>/g) || []).reverse())
  ].filter(Boolean);
  for (const id of [...new Set(ids)].slice(0, 10)) {
    const threadId = await findOwnMailboxThreadId(accessToken, id);
    if (threadId) return threadId;
  }
  return '';
}

/** 呼叫 Gmail API 實際送出一封已經組好的 raw MIME 訊息；threadId 有帶就會接進同一條既有信件串，沒帶就是
 * 建立一條新的。回傳的 threadId 在「新建」情境下一定要有值（沒有代表 Gmail 端沒有正確建立信件串）。 */
async function postGmailMessage(accessToken: string, raw: string, threadId?: string): Promise<{ threadId: string; messageId: string }> {
  const sendResponse = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(threadId ? { raw, threadId } : { raw })
  });
  const sendData = await sendResponse.json().catch(() => ({})) as Row;
  if (!sendResponse.ok || (!threadId && !text(sendData.threadId))) {
    throw new Error(text((sendData.error as Row)?.message) || `Gmail 寄送失敗：${sendResponse.status}`);
  }
  return { threadId: text(sendData.threadId) || threadId || '', messageId: text(sendData.id) };
}

/** Gmail 對「threadId 存在、但這封信的 Subject/References 對不上那個討論串」會直接回錯，不會靜默忽略
 * threadId 改成新建一封——這代表 findOwnMailboxThreadId() 查到的 threadId 只要有一絲不準（例如極少見的
 * Gmail 搜尋索引延遲、或訊息剛好還沒被索引到），整封回信會直接寄送失敗，比「乾脆不帶 threadId」的舊行為
 * 還要更糟（舊行為必定寄得出去，只是寄件人那邊沒跟討論串分在一起）。這裡包一層：帶 threadId 送出失敗時，
 * 自動退回不帶 threadId 重試一次，確保「查到的 threadId 不準」這種情況，最差也只是退回舊行為，不會讓整
 * 個回信動作被這次新增的查詢卡住寄不出去。 */
async function postGmailMessageWithThreadFallback(accessToken: string, raw: string, threadId?: string): Promise<{ threadId: string; messageId: string }> {
  if (!threadId) return postGmailMessage(accessToken, raw);
  try {
    return await postGmailMessage(accessToken, raw, threadId);
  } catch {
    return postGmailMessage(accessToken, raw);
  }
}

/**
 * 「串接」既有信件串（原始往來完全發生在這個系統之外，例如 Outlook 或其他信箱寄來，主旨可能帶著中文
 * 「回覆：」等非英文前綴、甚至已經疊了好幾層）回信時，過去固定用「主旨已經是 Re: 開頭就照舊，否則加上
 * Re: 」這個推算出來的主旨送出——推算對「這個系統自己建立的信件串」（第一封信本來就是系統自己組的、
 * 後續固定只加一次 Re:）向來準確，但對外部信件串不一定準；Gmail 的 messages.send 指定 threadId 時，
 * 主旨如果被判定「不屬於這條討論串」會直接回錯，不會靜默忽略 threadId 改成新建。舊寫法（見上面
 * postGmailMessageWithThreadFallback）遇到這個錯誤會整個放棄 threadId，改寄一封完全脫離原本討論串的
 * 新信——寄件成功、畫面上完全看不出異常，只有事後去 Gmail 才會發現「回覆不見了」，變成一封孤立的
 * 「Re: xxx」（案件 26090052／26090053 的回報就是這個現象）。
 *
 * 修法：依序嘗試①推算出來的主旨、②信件串最後一封信「原封不動」的主旨（這個字串保證是 Gmail 自己認定
 * 屬於這條討論串的主旨，理論上一定能通過它自己的驗證，用來涵蓋原始主旨帶有非英文前綴、推算失準的情況）；
 * 兩者都被拒絕才真正放棄 threadId，並在回傳值標記 threaded:false，讓呼叫端可以明確告知使用者「可能沒有
 * 正確歸進原本的信件串」，不再悄悄假裝一切正常。threadId 從一開始就是空字串（例如跨帳號查不到對方信箱
 * 裡對應的 threadId）時，直接視為第一次嘗試就失敗，同樣標記 threaded:false，而不是誤判成功。
 */
async function sendThreadedGmailReply(
  accessToken: string, threadId: string, lastSubject: string, candidateSubject: string, buildRaw: (subject: string) => string
): Promise<{ threadId: string; messageId: string; threaded: boolean; threadNote?: string }> {
  let threadNote = '寄件人信箱裡找不到原信件串';
  if (threadId) {
    for (const subject of [...new Set([candidateSubject, lastSubject].filter(Boolean))]) {
      try {
        const result = await postGmailMessage(accessToken, buildRaw(subject), threadId);
        return { ...result, threaded: true };
      } catch (error) {
        // 換下一個主旨版本再試；都試完才真的放棄 threadId（見下方）
        threadNote = `Gmail 不接受接回信件串：${(error instanceof Error ? error.message : String(error)).slice(0, 80)}`;
      }
    }
  }
  const result = await postGmailMessage(accessToken, buildRaw(candidateSubject));
  return { ...result, threaded: false, threadNote };
}

/* ---------------------------------------------------------------------------------------------
 * Gmail 草稿（drafts）——「指定排程時間」寄信時，同一封信會同步建立一份 Gmail 草稿，讓使用者可以直接
 * 在自己的 Gmail 信箱裡修改內容，時間到了再由 Cron 以 drafts.send 把「草稿當下的內容」寄出去，而不是
 * 寄排程建立那一刻存下來的舊版本。
 *
 * 注意：drafts.* 需要 gmail.compose 權限，比原本只有的 gmail.send 更廣。已經連接過 Gmail 的帳號在重新
 * 授權之前，refresh token 不含這個 scope，drafts.create 會回 403。這裡一律讓錯誤往外拋，由呼叫端決定
 * 「草稿建不出來」要不要影響排程本身——排程寄信的正確性不依賴草稿存在（見 dispatchScheduledMailItem
 * 的退路），所以建立失敗只會提示使用者重新連接 Gmail，不會讓整筆排程失敗。
 * ------------------------------------------------------------------------------------------- */
const GMAIL_DRAFTS_ENDPOINT = 'https://gmail.googleapis.com/gmail/v1/users/me/drafts';

function gmailApiErrorMessage(status: number, data: Row, fallback: string): string {
  return text((data.error as Row)?.message) || `${fallback}：${status}`;
}

/** 取消排程／排程已不需要寄出時，順手把那份草稿從使用者信箱裡刪掉，不留下一封永遠不會寄出的殘留草稿。
 * 刪除失敗不影響取消本身（草稿只是附屬品），所以這裡吞掉例外。 */
async function deleteGmailDraft(accessToken: string, draftId: string): Promise<void> {
  try {
    await fetch(`${GMAIL_DRAFTS_ENDPOINT}/${encodeURIComponent(draftId)}`, {
      method: 'DELETE', headers: { Authorization: `Bearer ${accessToken}` }
    });
  } catch { /* 草稿刪不掉不算失敗 */ }
}

// 排程時間至少要在 60 秒之後（給每分鐘一次的 Cron Trigger 留緩衝，太接近「現在」的排程使用者體感上就等於
// 立即寄出，不如直接用「寄出」/「送出回覆」），最遠不能超過一年後（避免打字打錯年份，例如少打一位數字，
// 意外把信排到幾十年後才寄出；原生 <input type="datetime-local"> 本身沒有這層防呆，靠後端這裡把關）。
const SCHEDULED_MAIL_MIN_LEAD_MS = 60_000;
const SCHEDULED_MAIL_MAX_LEAD_MS = 365 * 24 * 60 * 60 * 1000;

/** 把前端送來的 scheduledAt（預期是帶明確時區偏移的 ISO 字串，例如 "2026-08-21T09:00:00+08:00"）換算成
 * epoch 毫秒；格式不合法、或不在合理的時間範圍內都回傳 null，交由呼叫端擋下。 */
function parseScheduledAt(value: unknown): number | null {
  const raw = text(value);
  if (!raw) return null;
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) return null;
  if (ms < Date.now() + SCHEDULED_MAIL_MIN_LEAD_MS) return null;
  if (ms > Date.now() + SCHEDULED_MAIL_MAX_LEAD_MS) return null;
  return ms;
}

/** Gmail 訊息標頭裡的 Date 是 RFC 2822 格式，時區依寄件當下的伺服器/用戶端設定而定（常常是 UTC 或跟台灣
 * 差 8 小時的其他時區）——直接把原始字串顯示給使用者看，會被誤判成台灣當地時間，實際上差了好幾小時。
 * 這裡一律轉成台北時區重新格式化，不管原始標頭是哪個時區都能正確顯示。解析失敗（格式異常）就原樣顯示，
 * 不讓一筆解析失敗的日期擋住整封信的內容。 */
function formatGmailDateForDisplay(rawDate: string): string {
  const parsed = new Date(rawDate);
  if (!rawDate || Number.isNaN(parsed.getTime())) return rawDate;
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(parsed).map(part => [part.type, part.value])) as Record<string, string>;
  return `${parts.year}/${parts.month}/${parts.day} ${parts.hour}:${parts.minute}`;
}

interface HeroConfig { auto: boolean; base: string; fixed: string; frame: boolean; updatedBy: string; updatedAt: string }

const designImageBaseNameOf = (name: unknown) => text(name).replace(/\.[^./\\]+$/, '').toLowerCase();

type NasFolderEntry = { path: string; keyword: string; pin?: string[]; skip?: string[]; pinOnly?: boolean };

function readNasFolders(row: Row): NasFolderEntry[] {
  const raw = text(row['設計圖資料夾清單']);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const list = parsed.map((item: Row) => {
          const entry: NasFolderEntry = { path: text(item?.path), keyword: text(item?.keyword) };
          if (Array.isArray(item?.pin) && item.pin.length) entry.pin = item.pin.map(designImageBaseNameOf).filter(Boolean);
          if (Array.isArray(item?.skip) && item.skip.length) entry.skip = item.skip.map(designImageBaseNameOf).filter(Boolean);
          if (item?.pinOnly === true) entry.pinOnly = true;
          return entry;
        }).filter(entry => entry.path);
        if (list.length) return list;
      }
    } catch { /* 壞掉就改讀單一欄位 */ }
  }
  const legacy = text(row['設計圖資料夾連結']);
  return legacy ? [{ path: legacy, keyword: text(row['設計圖檔名關鍵字']) }] : [];
}

/** 合併信件分類寫進後台：每個檔案只歸指定的案件追蹤——其他同信件串案件 skip、指定案件 pin（必要時補上同一批 NAS 資料夾）。回傳有改動的案件列。 */
function applyFileClassification(cases: Row[], assignments: Record<string, string>): Row[] {
  const byId = new Map(cases.map(row => [text(row['案件編號']), row]));
  const folderMap = new Map<string, NasFolderEntry[]>(cases.map(row => [text(row['案件編號']), readNasFolders(row)]));
  const allPaths = [...new Set([...folderMap.values()].flat().map(entry => entry.path))];
  if (!allPaths.length) return [];
  const merge = (a: string[] | undefined, add: string[]) => [...new Set([...(a || []), ...add])];
  const without = (a: string[] | undefined, remove: string[]) => (a || []).filter(name => !remove.includes(name));
  const setList = (list: string[] | undefined, entry: NasFolderEntry, key: 'pin' | 'skip') => { if (list && list.length) entry[key] = list; else delete entry[key]; };
  // 先讓每個案件都有同一批資料夾的項目（沒有的補成「只追蹤釘選檔名」），後面才能對每個案件各自記 skip／pin。
  for (const folders of folderMap.values()) {
    for (const path of allPaths) if (!folders.some(entry => entry.path === path)) folders.push({ path, keyword: '', pinOnly: true });
  }
  const touched = new Set<string>();
  for (const [fileName, assignee] of Object.entries(assignments)) {
    const name = designImageBaseNameOf(fileName);
    if (!name || !byId.has(assignee)) continue;
    for (const [id] of byId) {
      const folders = folderMap.get(id) as NasFolderEntry[];
      if (id === assignee) {
        for (const path of allPaths) if (!folders.some(entry => entry.path === path)) folders.push({ path, keyword: '', pinOnly: true });
        for (const entry of folders) {
          setList(without(entry.skip, [name]), entry, 'skip');
          if (entry.pinOnly || text(entry.keyword)) setList(merge(entry.pin, [name]), entry, 'pin');
        }
      } else {
        for (const entry of folders) {
          setList(merge(entry.skip, [name]), entry, 'skip');
          setList(without(entry.pin, [name]), entry, 'pin');
        }
      }
      touched.add(id);
    }
  }
  const changed: Row[] = [];
  for (const id of touched) {
    const row = byId.get(id) as Row;
    const folders = folderMap.get(id) as NasFolderEntry[];
    if (!folders.length) continue;
    row['設計圖資料夾清單'] = JSON.stringify(folders);
    if (!text(row['設計圖資料夾連結'])) { row['設計圖資料夾連結'] = folders[0].path; row['設計圖檔名關鍵字'] = folders[0].keyword; }
    changed.push(row);
  }
  return changed;
}

/** 跨案件搬移設計圖後，讓 NAS 追蹤跟著搬：來源排除這幾個檔名，目標釘選這幾個檔名。回傳有沒有改動。 */
function moveNasTracking(sourceCase: Row, targetCase: Row, fileNames: string[]): boolean {
  const names = [...new Set(fileNames.map(designImageBaseNameOf).filter(Boolean))];
  const sourceFolders = readNasFolders(sourceCase);
  if (!names.length || !sourceFolders.length) return false;
  const targetFolders = readNasFolders(targetCase);
  const merge = (a: string[] | undefined, add: string[]) => [...new Set([...(a || []), ...add])];
  const without = (a: string[] | undefined, remove: string[]) => (a || []).filter(name => !remove.includes(name));
  const setList = (list: string[] | undefined, entry: NasFolderEntry, key: 'pin' | 'skip') => {
    if (list && list.length) entry[key] = list; else delete entry[key];
  };
  for (const entry of sourceFolders) {
    setList(merge(entry.skip, names), entry, 'skip');
    setList(without(entry.pin, names), entry, 'pin');
  }
  for (const folder of sourceFolders) {
    let entry = targetFolders.find(item => item.path === folder.path);
    if (!entry) {
      entry = { path: folder.path, keyword: '', pinOnly: true };
      targetFolders.push(entry);
    }
    setList(without(entry.skip, names), entry, 'skip');
    // 這個資料夾本來就沒設關鍵字（整個資料夾都算目標案件）時不必釘選。
    if (entry.pinOnly || text(entry.keyword)) setList(merge(entry.pin, names), entry, 'pin');
  }
  sourceCase['設計圖資料夾清單'] = JSON.stringify(sourceFolders);
  targetCase['設計圖資料夾清單'] = JSON.stringify(targetFolders);
  if (!text(targetCase['設計圖資料夾連結'])) {
    targetCase['設計圖資料夾連結'] = targetFolders[0].path;
    targetCase['設計圖檔名關鍵字'] = targetFolders[0].keyword;
  }
  return true;
}

/** 台北時間 20:00～隔天 08:00。 */
export function isQuietHours(nowMs: number): boolean {
  const hour = new Date(nowMs + 8 * 3600_000).getUTCHours();
  return hour >= 20 || hour < 8;
}

export class DatabaseCoordinator extends DurableObject<Env> {
  private writeTail: Promise<void> = Promise.resolve();
  private dataFileCache = new Map<string, { data: unknown; expiresAt: number }>();
  private headsLobbyMap = new Map<string, LobbyEntry>();
  private newyearStreetMap = new Map<string, StreetSpot>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // 前台連著的 WebSocket 每 25 秒送 ping 保持連線：自動回 pong，不會把休眠中的物件叫醒。
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS notebook_items (
          id TEXT PRIMARY KEY,
          category TEXT NOT NULL,
          section TEXT NOT NULL DEFAULT '',
          title TEXT NOT NULL,
          fields TEXT NOT NULL DEFAULT '[]',
          sort INTEGER NOT NULL DEFAULT 0,
          updated_at INTEGER NOT NULL DEFAULT 0,
          updated_by TEXT NOT NULL DEFAULT ''
        );
      `);
      // 短網址點擊數：每點一次就寫一次，不能進 database.tables（否則每次點擊都會提交一次 GitHub JSON）。
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS short_link_clicks (
          code TEXT PRIMARY KEY,
          clicks INTEGER NOT NULL DEFAULT 0,
          last_at TEXT NOT NULL DEFAULT ''
        );
      `);
      // 不重複點擊：只存「加鹽雜湊後的訪客指紋」，不存 IP／UA 原文。
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS short_link_visitors (
          code TEXT NOT NULL,
          vhash TEXT NOT NULL,
          PRIMARY KEY (code, vhash)
        );
      `);
      this.ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS short_link_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);`);
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS _sql_schema_migrations (
          version INTEGER PRIMARY KEY,
          applied_at TEXT NOT NULL
        );
      `);
      const applied = new Set(this.ctx.storage.sql.exec<{ version: number }>(
        'SELECT version FROM _sql_schema_migrations'
      ).toArray().map(row => Number(row.version)));
      if (!applied.has(1)) {
        this.ctx.storage.transactionSync(() => {
          this.ctx.storage.sql.exec(`
            CREATE TABLE IF NOT EXISTS database_state (
              id TEXT PRIMARY KEY,
              json TEXT NOT NULL,
              github_sha TEXT NOT NULL,
              updated_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS sessions (
              token_hash TEXT PRIMARY KEY,
              payload TEXT NOT NULL,
              expires_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);
            CREATE TABLE IF NOT EXISTS login_attempts (
              identity_hash TEXT PRIMARY KEY,
              attempts INTEGER NOT NULL,
              window_started_at INTEGER NOT NULL
            );
          `);
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            1, new Date().toISOString()
          );
        });
      }
      if (!applied.has(2)) {
        this.ctx.storage.transactionSync(() => {
          this.ctx.storage.sql.exec(`
            CREATE TABLE IF NOT EXISTS local_password_accounts (
              account TEXT PRIMARY KEY,
              password_hash TEXT NOT NULL,
              updated_at TEXT NOT NULL
            );
          `);
          const snapshots = this.ctx.storage.sql.exec<{ json: string }>(
            'SELECT json FROM database_state WHERE id = ?', STATE_KEY
          ).toArray();
          if (snapshots.length) {
            try {
              const legacy = JSON.parse(snapshots[0].json) as DatabaseSnapshot;
              for (const row of legacy.tables?.['帳號權限']?.rows || []) {
                const account = canonicalAccount(row['帳號']);
                const passwordHash = text(row['密碼雜湊']);
                if (!account || !passwordHash) continue;
                this.ctx.storage.sql.exec(
                  'INSERT OR REPLACE INTO local_password_accounts(account, password_hash, updated_at) VALUES (?, ?, ?)',
                  account, passwordHash, new Date().toISOString()
                );
              }
            } catch { /* a malformed cached snapshot will be replaced by the next GitHub refresh */ }
          }
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            2, new Date().toISOString()
          );
        });
      }
      if (!applied.has(3)) {
        this.ctx.storage.transactionSync(() => {
          this.ctx.storage.sql.exec(`
            CREATE TABLE IF NOT EXISTS gmail_tokens (
              account TEXT PRIMARY KEY,
              refresh_token TEXT NOT NULL,
              access_token TEXT,
              access_token_expires_at INTEGER,
              gmail_address TEXT,
              connected_at TEXT NOT NULL,
              updated_at TEXT NOT NULL
            );
          `);
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            3, new Date().toISOString()
          );
        });
      }
      if (!applied.has(4)) {
        this.ctx.storage.transactionSync(() => {
          // 「指定排程時間」寄信/回信——刻意不進 database.tables（不會被 mutate() 提交進公開的 GitHub JSON），
          // 理由跟 gmail_tokens 一樣：這裡可能存著整封信的內文、簽名檔、最多 18MB 的內嵌照片 base64，
          // 完全不該進公開 repo 的 db.json，只留在這個 Durable Object 自己的 SQLite 儲存裡即可。
          this.ctx.storage.sql.exec(`
            CREATE TABLE IF NOT EXISTS scheduled_mail (
              id TEXT PRIMARY KEY,
              case_id TEXT NOT NULL,
              kind TEXT NOT NULL,
              owner_account TEXT NOT NULL,
              requested_by TEXT NOT NULL,
              to_address TEXT NOT NULL,
              cc_address TEXT NOT NULL,
              subject TEXT NOT NULL,
              body_html TEXT NOT NULL,
              signature_html TEXT NOT NULL,
              inline_images TEXT NOT NULL,
              scheduled_at INTEGER NOT NULL,
              status TEXT NOT NULL,
              error_message TEXT,
              created_at TEXT NOT NULL,
              updated_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS scheduled_mail_dispatch_idx ON scheduled_mail(status, scheduled_at);
            CREATE INDEX IF NOT EXISTS scheduled_mail_case_idx ON scheduled_mail(case_id);
          `);
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            4, new Date().toISOString()
          );
        });
      }
      if (!applied.has(5)) {
        this.ctx.storage.transactionSync(() => {
          // 「附加檔案」功能新增——跟 inline_images 同一種理由，附件內容（可能是任意檔案，最多 25MB）
          // 一樣只留在這個 Durable Object 自己的 SQLite 儲存裡，不會被 mutate() 提交進公開的 GitHub JSON。
          // NOT NULL DEFAULT '[]' 是 SQLite 允許的常數預設值，既有排程列補上這欄後直接是空陣列，讀取端
          // 不用另外判斷這個欄位可能是 NULL。
          this.ctx.storage.sql.exec(`ALTER TABLE scheduled_mail ADD COLUMN attachments TEXT NOT NULL DEFAULT '[]';`);
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            5, new Date().toISOString()
          );
        });
      }
      if (!applied.has(6)) {
        this.ctx.storage.transactionSync(() => {
          // case_ids：一封「合併信件」同時代表好幾筆案件（見 scheduledMailCaseIds）。舊資料維持 '[]'，
          // 讀取端會自動退回只用 case_id，行為不變。
          // draft_id：這封排程信在使用者 Gmail 信箱裡對應的草稿編號，讓使用者能在寄出前直接改內容。
          this.ctx.storage.sql.exec(`ALTER TABLE scheduled_mail ADD COLUMN case_ids TEXT NOT NULL DEFAULT '[]';`);
          this.ctx.storage.sql.exec(`ALTER TABLE scheduled_mail ADD COLUMN draft_id TEXT;`);
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            6, new Date().toISOString()
          );
        });
      }
      if (!applied.has(7)) {
        this.ctx.storage.transactionSync(() => {
          // 這次授權實際拿到的 scope 清單，用來事先判斷能不能建立 Gmail 草稿（見 gmailScopesAllowDraft）。
          // 既有資料是 NULL＝當成沒有草稿權限，那些帳號本來就是在加上 gmail.compose 之前授權的。
          this.ctx.storage.sql.exec(`ALTER TABLE gmail_tokens ADD COLUMN scopes TEXT;`);
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            7, new Date().toISOString()
          );
        });
      }
      if (!applied.has(8)) {
        this.ctx.storage.transactionSync(() => {
          // Pixel Office 小遊戲的共用畫面狀態（心情、對話、離席狀態、位置、分享照片）。跟案件資料無關，
          // 刻意不進 database.tables（不提交 GitHub、不觸發網站重新發布）。照片另外一欄，輪詢時只回傳版本號。
          this.ctx.storage.sql.exec(`
            CREATE TABLE IF NOT EXISTS pixel_office_people (
              name TEXT PRIMARY KEY,
              state TEXT NOT NULL,
              photo TEXT NOT NULL DEFAULT '',
              photo_version INTEGER NOT NULL DEFAULT 0,
              updated_at INTEGER NOT NULL
            );
          `);
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            8, new Date().toISOString()
          );
        });
      }
      if (!applied.has(9)) {
        this.ctx.storage.transactionSync(() => {
          // 設計師電腦最後一次回報「電腦開著」的時間（毫秒）。獨立一欄、不動 updated_at：每分鐘一次的心跳
          // 不能讓所有人的遊戲畫面每分鐘都重新下載一次狀態，只有狀態真的改變才會更新版本號。
          this.ctx.storage.sql.exec('ALTER TABLE pixel_office_people ADD COLUMN last_seen INTEGER NOT NULL DEFAULT 0');
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            9, new Date().toISOString()
          );
        });
      }
      if (!applied.has(10)) {
        this.ctx.storage.transactionSync(() => {
          // Pixel Office 的共用設定（目前只有等級稱號）。刻意用 SQL 而不是 storage.put：
          // pixelOfficeState 是同步函式，要能在同一次呼叫裡把稱號一起回給前端，順便讓稱號的
          // updated_at 併進版本號——改了稱號，所有開著的畫面下一次輪詢就會拿到新的。
          this.ctx.storage.sql.exec(`
            CREATE TABLE IF NOT EXISTS pixel_office_settings (
              key TEXT PRIMARY KEY,
              value TEXT NOT NULL,
              updated_at INTEGER NOT NULL
            );
          `);
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            10, new Date().toISOString()
          );
        });
      }
      if (!applied.has(11)) {
        this.ctx.storage.transactionSync(() => {
          // 限時動態（取代「想分享的照片」）。跟其他 Pixel Office 資料一樣放在 SQL、不進 database.tables；
          // 互動紀錄另外鏡射一份到 reels 資料表給後台看（見 pixelOfficeMirrorStory）。
          this.ctx.storage.sql.exec(`
            CREATE TABLE IF NOT EXISTS pixel_office_stories (
              id TEXT PRIMARY KEY,
              name TEXT NOT NULL,
              image TEXT NOT NULL DEFAULT '',
              created_at INTEGER NOT NULL,
              expires_at INTEGER NOT NULL,
              likes TEXT NOT NULL DEFAULT '[]',
              comments TEXT NOT NULL DEFAULT '[]',
              viewers TEXT NOT NULL DEFAULT '[]',
              hidden INTEGER NOT NULL DEFAULT 0,
              updated_at INTEGER NOT NULL
            );
          `);
          // 舊的「分享照片」原本沒有期限：升級時轉成限時動態（從現在起算 24 小時），不讓它們憑空消失。
          const now = Date.now();
          const legacy = this.ctx.storage.sql.exec<{ name: string; photo: string }>(
            "SELECT name, photo FROM pixel_office_people WHERE photo != ''"
          ).toArray();
          for (const row of legacy) {
            this.ctx.storage.sql.exec(
              'INSERT INTO pixel_office_stories(id, name, image, created_at, expires_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
              crypto.randomUUID(), row.name, row.photo, now, now + PIXEL_STORY_TTL_MS, now
            );
            this.ctx.storage.sql.exec(
              "UPDATE pixel_office_people SET photo = '', photo_version = 0, updated_at = ? WHERE name = ?", now, row.name
            );
          }
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            11, new Date().toISOString()
          );
        });
      }
      if (!applied.has(12)) {
        this.ctx.storage.transactionSync(() => {
          // 限時動態支援 GIF 與影片：記下檔案類型，大檔內容另外分段存放。
          this.ctx.storage.sql.exec("ALTER TABLE pixel_office_stories ADD COLUMN mime TEXT NOT NULL DEFAULT ''");
          this.ctx.storage.sql.exec(`
            CREATE TABLE IF NOT EXISTS pixel_office_story_chunks (
              story_id TEXT NOT NULL,
              seq INTEGER NOT NULL,
              data TEXT NOT NULL,
              PRIMARY KEY (story_id, seq)
            );
          `);
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            12, new Date().toISOString()
          );
        });
      }
      if (!applied.has(13)) {
        this.ctx.storage.transactionSync(() => {
          // 備份到 Google Drive 的狀態：備份成功才會清掉內容；嘗試時間用來控制重試間隔。
          this.ctx.storage.sql.exec("ALTER TABLE pixel_office_stories ADD COLUMN backup_url TEXT NOT NULL DEFAULT ''");
          this.ctx.storage.sql.exec('ALTER TABLE pixel_office_stories ADD COLUMN backed_up INTEGER NOT NULL DEFAULT 0');
          this.ctx.storage.sql.exec('ALTER TABLE pixel_office_stories ADD COLUMN backup_tried_at INTEGER NOT NULL DEFAULT 0');
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            13, new Date().toISOString()
          );
        });
      }
      if (!applied.has(14)) {
        this.ctx.storage.transactionSync(() => {
          // 平台幣帳本（2026-10-05）：只新增不修改；每筆帶上一筆的雜湊，事後被改動可以驗出來。
          this.ctx.storage.sql.exec(`
            CREATE TABLE IF NOT EXISTS coin_ledger (
              seq INTEGER PRIMARY KEY AUTOINCREMENT,
              id TEXT NOT NULL UNIQUE,
              at INTEGER NOT NULL,
              kind TEXT NOT NULL,
              holder TEXT NOT NULL,
              amount INTEGER NOT NULL,
              counterparty TEXT NOT NULL DEFAULT '',
              ref TEXT NOT NULL DEFAULT '',
              memo TEXT NOT NULL DEFAULT '',
              actor TEXT NOT NULL DEFAULT '',
              prev_hash TEXT NOT NULL,
              hash TEXT NOT NULL
            )
          `);
          this.ctx.storage.sql.exec("CREATE UNIQUE INDEX IF NOT EXISTS coin_ledger_kind_ref ON coin_ledger(kind, ref) WHERE ref != ''");
          this.ctx.storage.sql.exec('CREATE INDEX IF NOT EXISTS coin_ledger_holder ON coin_ledger(holder, seq)');
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            14, new Date().toISOString()
          );
        });
      }
      if (!applied.has(15)) {
        this.ctx.storage.transactionSync(() => {
          // 首頁頭像框的快照（2026-10-08）：使用者關閉元宇宙時，把「目前造型」的頭像存下來（每個造型各存一張，換回去不必重拍），
          // 首頁直接顯示快照，不必等隱藏的像素辦公室畫出來。current 記每個人現在用哪一張。
          this.ctx.storage.sql.exec(`
            CREATE TABLE IF NOT EXISTS pixel_office_avatars (
              name TEXT NOT NULL,
              look_key TEXT NOT NULL,
              png TEXT NOT NULL,
              updated_at INTEGER NOT NULL,
              PRIMARY KEY (name, look_key)
            )
          `);
          this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS pixel_office_avatar_current (name TEXT PRIMARY KEY, look_key TEXT NOT NULL, updated_at INTEGER NOT NULL)');
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            15, new Date().toISOString()
          );
        });
      }
      if (!applied.has(16)) {
        this.ctx.storage.transactionSync(() => {
          // 企劃／專案同仁「個人形象」重新開始（2026-10-15）：測試期留下的非設計師頭像快照一次清掉（設計師的快照不動）。
          const keep = PIXEL_OFFICE_NAMES.map(() => '?').join(',');
          this.ctx.storage.sql.exec(`DELETE FROM pixel_office_avatar_current WHERE name NOT IN (${keep})`, ...PIXEL_OFFICE_NAMES);
          this.ctx.storage.sql.exec(`DELETE FROM pixel_office_avatars WHERE name NOT IN (${keep})`, ...PIXEL_OFFICE_NAMES);
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            16, new Date().toISOString()
          );
        });
      }
      if (!applied.has(17)) {
        this.ctx.storage.transactionSync(() => {
          // 企劃／專案同仁的元宇宙座位（2026-10-15）：座位 0–2 上排由左到右、3–5 下排由左到右；一人一席，完成角色的順序入座。
          this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS pixel_office_staff (seat INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, account TEXT NOT NULL DEFAULT \'\', joined_at INTEGER NOT NULL)');
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            17, new Date().toISOString()
          );
        });
      }
      if (!applied.has(18)) {
        this.ctx.storage.transactionSync(() => {
          // 2026-10-15：Durable Objects 免費額度的 rows_read 逼近每日上限。pixelOfficeVersion() 每次呼叫都對這幾張表做
          // SELECT MAX(...)，沒有索引就是整張表掃一遍（動態表還包含 30 天內過期但保留備份的列），心跳、輪詢、每分鐘排程都會呼叫。
          // 加上索引後 MAX() 只讀一列，行為完全不變。
          for (const statement of [
            'CREATE INDEX IF NOT EXISTS idx_pixel_people_updated ON pixel_office_people(updated_at)',
            'CREATE INDEX IF NOT EXISTS idx_pixel_settings_updated ON pixel_office_settings(updated_at)',
            'CREATE INDEX IF NOT EXISTS idx_pixel_stories_updated ON pixel_office_stories(updated_at)',
            'CREATE INDEX IF NOT EXISTS idx_pixel_stories_expires ON pixel_office_stories(expires_at)',
            'CREATE INDEX IF NOT EXISTS idx_pixel_avatar_current_updated ON pixel_office_avatar_current(updated_at)',
            'CREATE INDEX IF NOT EXISTS idx_pixel_staff_joined ON pixel_office_staff(joined_at)'
          ]) this.ctx.storage.sql.exec(statement);
          this.ctx.storage.sql.exec(
            'INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)',
            18, new Date().toISOString()
          );
        });
      }
      if (!applied.has(19)) {
        this.ctx.storage.transactionSync(() => {
          // 2026-10-16：右側座位指定——1 廖秦葦、2 李明庭、3 無人、4 吳冠賢；其他人排到 5、6（最後才用 3）。
          // 還沒建立角色的人先保留座位（account 空白），之後完成角色時由 pixelOfficeAssignSeat 補上帳號。
          const sql = this.ctx.storage.sql;
          const rows = sql.exec<{ seat: number; name: string; account: string; joined_at: number }>('SELECT seat, name, account, joined_at FROM pixel_office_staff').toArray();
          const wanted: Array<[string, number]> = rows.length === 0 ? [] : [['廖秦葦', 0], ['李明庭', 1], ['吳冠賢', 3]];
          const next: Array<{ seat: number; name: string; account: string; joined_at: number }> = [];
          const used = new Set<number>(wanted.map(item => item[1]));
          const now = Date.now();
          for (const [name, seat] of wanted) {
            const old = rows.find(item => item.name === name);
            next.push({ seat, name, account: old ? old.account : '', joined_at: old ? old.joined_at : now });
          }
          const free = [4, 5, 2].filter(seat => !used.has(seat));
          for (const old of rows.filter(item => !wanted.some(([name]) => name === item.name)).sort((a, b) => a.joined_at - b.joined_at)) {
            const seat = free.shift();
            if (seat !== undefined) next.push({ seat, name: old.name, account: old.account, joined_at: old.joined_at });
          }
          if (rows.length > 0) sql.exec('DELETE FROM pixel_office_staff');
          for (const item of next) sql.exec('INSERT INTO pixel_office_staff (seat, name, account, joined_at) VALUES (?, ?, ?, ?)', item.seat, item.name, item.account, item.joined_at);
          // 換座位後把他們的位置回到新座位（罰坐中的人一併重置到新座位上）
          const stamp = Math.max(now, this.pixelOfficeVersion() + 1);
          for (const item of next) {
            const row = sql.exec<{ state: string }>('SELECT state FROM pixel_office_people WHERE name = ?', item.name).toArray()[0];
            if (!row) continue;
            let state: Row = {};
            try { state = JSON.parse(row.state) as Row; } catch { state = {}; }
            const pos = PIXEL_OFFICE_STAFF_SEAT_POS[item.seat];
            if (pos) { state.x = pos[0]; state.y = pos[1]; state.dir = 'down'; }
            sql.exec('UPDATE pixel_office_people SET state = ?, updated_at = ? WHERE name = ?', JSON.stringify(state), stamp, item.name);
          }
          sql.exec('INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)', 19, new Date().toISOString());
        });
      }
      if (!applied.has(20)) {
        this.ctx.storage.transactionSync(() => {
          // 2026-10-16：3 號座位（右上）要空著。遷移 19 之後有人完成角色時被排進去了，把他移到下一個空位（5、6 號）。
          const sql = this.ctx.storage.sql;
          const taken = new Set(sql.exec<{ seat: number }>('SELECT seat FROM pixel_office_staff').toArray().map(row => Number(row.seat)));
          for (const row of sql.exec<{ seat: number; name: string }>('SELECT seat, name FROM pixel_office_staff WHERE seat = 2').toArray()) {
            const target = [4, 5].find(seat => !taken.has(seat));
            if (target === undefined) continue;
            sql.exec('UPDATE pixel_office_staff SET seat = ? WHERE seat = ?', target, row.seat);
            const person = sql.exec<{ state: string }>('SELECT state FROM pixel_office_people WHERE name = ?', row.name).toArray()[0];
            if (person) {
              let state: Row = {};
              try { state = JSON.parse(person.state) as Row; } catch { state = {}; }
              const pos = PIXEL_OFFICE_STAFF_SEAT_POS[target];
              if (pos) { state.x = pos[0]; state.y = pos[1]; state.dir = 'down'; }
              sql.exec('UPDATE pixel_office_people SET state = ?, updated_at = ? WHERE name = ?', JSON.stringify(state), Math.max(Date.now(), this.pixelOfficeVersion() + 1), row.name);
            }
          }
          sql.exec('INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)', 20, new Date().toISOString());
        });
      }
      if (!applied.has(21)) {
        this.ctx.storage.transactionSync(() => {
          // 2026-10-16 座位定案：1 廖秦葦、2 李明庭、3 鄭筱舢、4 吳冠賢、5 余采馨、6 黎子瑄。
          // 余采馨、黎子瑄還在建立角色，先保留座位（joined_at = 0，不動版本號），完成後直接入座。
          const sql = this.ctx.storage.sql;
          const final: Array<[string, number, string]> = [['廖秦葦', 0, ''], ['李明庭', 1, ''], ['鄭筱舢', 2, ''], ['吳冠賢', 3, ''], ['余采馨', 4, 'cindy.yu@emctaipei.com'], ['黎子瑄', 5, 'hsuan.li@emctaipei.com']];
          const rows = sql.exec<{ seat: number; name: string; account: string; joined_at: number }>('SELECT seat, name, account, joined_at FROM pixel_office_staff').toArray();
          if (rows.length > 0) {
            const finalNames = final.map(item => item[0]);
            const next = final.map(([name, seat, account]) => {
              const old = rows.find(item => item.name === name);
              return { name, seat, account: old ? old.account : account, joined_at: old ? old.joined_at : 0 };
            });
            const leftover = rows.filter(item => !finalNames.includes(item.name));   // 名單之外已入座的人：沒有空位就不留（目前沒有這種人）
            sql.exec('DELETE FROM pixel_office_staff');
            for (const item of next) sql.exec('INSERT INTO pixel_office_staff (seat, name, account, joined_at) VALUES (?, ?, ?, ?)', item.seat, item.name, item.account, item.joined_at);
            void leftover;
            const stamp = Math.max(Date.now(), this.pixelOfficeVersion() + 1);
            for (const item of next) {
              const person = sql.exec<{ state: string }>('SELECT state FROM pixel_office_people WHERE name = ?', item.name).toArray()[0];
              if (!person) continue;
              let state: Row = {};
              try { state = JSON.parse(person.state) as Row; } catch { state = {}; }
              const pos = PIXEL_OFFICE_STAFF_SEAT_POS[item.seat];
              if (pos) { state.x = pos[0]; state.y = pos[1]; state.dir = 'down'; }
              sql.exec('UPDATE pixel_office_people SET state = ?, updated_at = ? WHERE name = ?', JSON.stringify(state), stamp, item.name);
            }
          }
          sql.exec('INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)', 21, new Date().toISOString());
        });
      }
      if (!applied.has(22)) {
        this.ctx.storage.transactionSync(() => {
          // 2026-10-16：兩組桌子的間隔縮成半張桌子寬，同仁桌整組左移 110，把已入座同仁的位置一起搬過去。
          const sql = this.ctx.storage.sql;
          const stamp = Math.max(Date.now(), this.pixelOfficeVersion() + 1);
          for (const item of sql.exec<{ seat: number; name: string }>('SELECT seat, name FROM pixel_office_staff').toArray()) {
            const person = sql.exec<{ state: string }>('SELECT state FROM pixel_office_people WHERE name = ?', item.name).toArray()[0];
            if (!person) continue;
            let state: Row = {};
            try { state = JSON.parse(person.state) as Row; } catch { state = {}; }
            if (typeof state.x === 'number' && state.x >= 1300) state.x = Number(state.x) - 110;
            sql.exec('UPDATE pixel_office_people SET state = ?, updated_at = ? WHERE name = ?', JSON.stringify(state), stamp, item.name);
          }
          sql.exec('INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)', 22, new Date().toISOString());
        });
      }
      if (!applied.has(23)) {
        this.ctx.storage.transactionSync(() => {
          // 2026-10-19：座位 6、9 的桌子搬到兩個桌子群中間（x 少 110），已入座的人一起搬。
          const sql = this.ctx.storage.sql;
          const stamp = Math.max(Date.now(), this.pixelOfficeVersion() + 1);
          for (const item of sql.exec<{ seat: number; name: string }>('SELECT seat, name FROM pixel_office_staff WHERE seat IN (6, 9)').toArray()) {
            const person = sql.exec<{ state: string }>('SELECT state FROM pixel_office_people WHERE name = ?', item.name).toArray()[0];
            if (!person) continue;
            let state: Row = {};
            try { state = JSON.parse(person.state) as Row; } catch { state = {}; }
            const pos = PIXEL_OFFICE_STAFF_SEAT_POS[item.seat];
            if (pos) { state.x = pos[0]; state.y = pos[1]; state.dir = 'down'; }
            sql.exec('UPDATE pixel_office_people SET state = ?, updated_at = ? WHERE name = ?', JSON.stringify(state), stamp, item.name);
          }
          sql.exec('INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)', 23, new Date().toISOString());
        });
      }
      if (!applied.has(24)) {
        this.ctx.storage.transactionSync(() => {
          // 2026-10-19（定案版面）：座位 6、9 的桌子只往左搬 55，已入座的人一起搬。
          const sql = this.ctx.storage.sql;
          const stamp = Math.max(Date.now(), this.pixelOfficeVersion() + 1);
          for (const item of sql.exec<{ seat: number; name: string }>('SELECT seat, name FROM pixel_office_staff WHERE seat IN (6, 9)').toArray()) {
            const person = sql.exec<{ state: string }>('SELECT state FROM pixel_office_people WHERE name = ?', item.name).toArray()[0];
            if (!person) continue;
            let state: Row = {};
            try { state = JSON.parse(person.state) as Row; } catch { state = {}; }
            const pos = PIXEL_OFFICE_STAFF_SEAT_POS[item.seat];
            if (pos) { state.x = pos[0]; state.y = pos[1]; state.dir = 'down'; }
            sql.exec('UPDATE pixel_office_people SET state = ?, updated_at = ? WHERE name = ?', JSON.stringify(state), stamp, item.name);
          }
          sql.exec('INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)', 24, new Date().toISOString());
        });
      }
      if (!applied.has(25)) {
        this.ctx.storage.transactionSync(() => {
          // 2026-10-22：管理者核對頭像快照時，同仁的造型圖還沒載好，存進了空白頭像（約 600 字的透明圖）。把空白的快照刪掉，
          // 「目前頭像」退回該人上一個正常的快照；沒有正常的就清掉，等下次正確更新。
          const sql = this.ctx.storage.sql;
          sql.exec('DELETE FROM pixel_office_avatars WHERE length(png) < 1500');
          const stamp = Math.max(Date.now(), this.pixelOfficeVersion() + 1);
          for (const row of sql.exec<{ name: string; look_key: string }>('SELECT name, look_key FROM pixel_office_avatar_current').toArray()) {
            if (sql.exec('SELECT 1 FROM pixel_office_avatars WHERE name = ? AND look_key = ?', row.name, row.look_key).toArray().length) continue;
            const prev = sql.exec<{ look_key: string }>('SELECT look_key FROM pixel_office_avatars WHERE name = ? ORDER BY updated_at DESC LIMIT 1', row.name).toArray()[0];
            if (prev) sql.exec('UPDATE pixel_office_avatar_current SET look_key = ?, updated_at = ? WHERE name = ?', prev.look_key, stamp, row.name);
            else sql.exec('DELETE FROM pixel_office_avatar_current WHERE name = ?', row.name);
            sql.exec('UPDATE pixel_office_people SET updated_at = ? WHERE name = ?', stamp, row.name);
          }
          sql.exec('INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)', 25, new Date().toISOString());
        });
      }
      if (!applied.has(26)) {
        this.ctx.storage.transactionSync(() => {
          // 2026-12-07：連續上線天數跨裝置重複累加的漏洞修好後，使用者指定把吳冠賢的連續上線天數改回 6 天（算到今天），其他人保持現狀。
          const sql = this.ctx.storage.sql, who = '吳冠賢';
          const row = sql.exec<{ state: string }>('SELECT state FROM pixel_office_people WHERE name = ?', who).toArray()[0];
          if (row) {
            let state: Record<string, unknown> = {};
            try { state = JSON.parse(row.state) as Record<string, unknown>; } catch { state = {}; }
            state.streak = 6; state.streakAt = taipeiClock(Date.now()).date;
            sql.exec('UPDATE pixel_office_people SET state = ?, updated_at = ? WHERE name = ?', JSON.stringify(state), Math.max(Date.now(), this.pixelOfficeVersion() + 1), who);
          }
          sql.exec('INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)', 26, new Date().toISOString());
        });
      }
      if (!applied.has(27)) {
        this.ctx.storage.transactionSync(() => {
          ensureAuctionTables(this.ctx.storage.sql);   // 2026-12-14 福利品競標
          this.ctx.storage.sql.exec('INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)', 27, new Date().toISOString());
        });
      }
      if (!applied.has(28)) {
        this.ctx.storage.transactionSync(() => {
          ensureAuctionV2(this.ctx.storage.sql);   // 福利品兌換制（每人每月 N 次）
          this.ctx.storage.sql.exec('INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)', 28, new Date().toISOString());
        });
      }
      if (!applied.has(32)) {
        this.ctx.storage.transactionSync(() => {
          ensureAuctionV2(this.ctx.storage.sql);   // 福利品：領取期限、輪次、上架確認、候補名次
          this.ctx.storage.sql.exec('INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)', 32, new Date().toISOString());
        });
      }
      if (!applied.has(31)) {
        this.ctx.storage.transactionSync(() => {
          ensureAuctionTables(this.ctx.storage.sql);   // 福利品：個別帳號額度與停權（auction_users）
          this.ctx.storage.sql.exec('INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)', 31, new Date().toISOString());
        });
      }
      if (!applied.has(30)) {
        this.ctx.storage.transactionSync(() => {
          ensureAuctionV2(this.ctx.storage.sql);   // 競標件數 qty
          this.ctx.storage.sql.exec('INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)', 30, new Date().toISOString());
        });
      }
      if (!applied.has(29)) {
        this.ctx.storage.transactionSync(() => {
          ensureAuctionTables(this.ctx.storage.sql);   // 福利品照片上傳（auction_images）
          this.ctx.storage.sql.exec('INSERT INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)', 29, new Date().toISOString());
        });
      }
    });
  }

  /* ---------------------------------------------------------------------------------------------
   * Pixel Office 共用畫面（2026-09-18）：不用登入、任何人都能改（使用者決定）。
   * - pixelOfficeState：回傳五位設計師的心情、對話、狀態、位置與照片版本號；帶 since（上次的 version）
   *   且沒有變動時只回 unchanged，讓每幾秒一次的輪詢幾乎不花流量。
   * - pixelOfficeUpdate：更新一位設計師的部分欄位（有帶的才改），逐欄驗證。
   * - pixelOfficePhoto：取某位設計師目前的照片（data URL），只有版本變了前端才會來拿。
   * ------------------------------------------------------------------------------------------- */
  private pixelOfficeStaff(): Array<{ seat: number; name: string; account: string }> {
    return this.ctx.storage.sql.exec<{ seat: number; name: string; account: string }>('SELECT seat, name, account FROM pixel_office_staff ORDER BY seat').toArray();
  }

  private pixelOfficeKnownName(name: string): boolean {
    return PIXEL_OFFICE_NAMES.includes(name) || this.pixelOfficeStaff().some(item => item.name === name);
  }

  /** 完成「建立你的角色」的企劃／專案同仁：一人一席、依序入座；座位滿了回傳 -1。已經有座位的人回傳原本的座位。 */
  private pixelOfficeAssignSeat(name: string, account: string): number {
    const sql = this.ctx.storage.sql;
    const taken = this.pixelOfficeStaff();
    const mine = taken.find(item => item.name === name);
    if (mine) {
      if (!mine.account && account) sql.exec('UPDATE pixel_office_staff SET account = ? WHERE seat = ?', account, mine.seat);
      return mine.seat;
    }
    for (let seat = 0; seat < PIXEL_OFFICE_STAFF_SEATS; seat += 1) {
      if (PIXEL_OFFICE_STAFF_EMPTY_SEATS.includes(seat) || taken.some(item => item.seat === seat)) continue;
      sql.exec('INSERT INTO pixel_office_staff (seat, name, account, joined_at) VALUES (?, ?, ?, ?)', seat, name, account, Date.now());
      return seat;
    }
    return -1;
  }

  /** 夜間減量時段（台北 20:00～隔天 08:00）：Durable Objects 免費額度每天 08:00（UTC 00:00）重置，這段時間降低背景讀取。 */
  private pixelVersionMemo: { v: number; at: number } | null = null;
  private pixelOfficeVersion(): number {
    const quiet = isQuietHours(Date.now());
    if (quiet && this.pixelVersionMemo && Date.now() - this.pixelVersionMemo.at < 120_000) return this.pixelVersionMemo.v;
    const v = this.pixelOfficeVersionFresh();
    this.pixelVersionMemo = { v, at: Date.now() };
    return v;
  }
  private pixelOfficeVersionFresh(): number {
    const row = this.ctx.storage.sql.exec<{ v: number | null }>('SELECT MAX(updated_at) AS v FROM pixel_office_people').toArray()[0];
    // 稱號也算進版本號，不然改了稱號要等到有人換狀態，別人的畫面才會跟著更新。
    const settings = this.ctx.storage.sql.exec<{ v: number | null }>('SELECT MAX(updated_at) AS v FROM pixel_office_settings').toArray()[0];
    const stories = this.ctx.storage.sql.exec<{ v: number | null; expired: number | null }>(
      'SELECT (SELECT MAX(updated_at) FROM pixel_office_stories) AS v, (SELECT MAX(expires_at) FROM pixel_office_stories WHERE expires_at <= ?) AS expired', Date.now()
    ).toArray()[0];
    // 動態到期也要換版本號：沒有人動作的時候，過期的動態才會在下一次輪詢從每個人的畫面消失。
    const staffJoined = this.ctx.storage.sql.exec<{ v: number | null }>('SELECT MAX(joined_at) AS v FROM pixel_office_staff').toArray()[0];
    const avatars = this.ctx.storage.sql.exec<{ v: number | null }>('SELECT MAX(updated_at) AS v FROM pixel_office_avatar_current').toArray()[0];   // 企劃／專案同仁的頭像快照更新也要換版本號
    return Math.max(Number(row?.v) || 0, Number(settings?.v) || 0, Number(stories?.v) || 0, Number(stories?.expired) || 0, Number(avatars?.v) || 0, Number(staffJoined?.v) || 0);
  }

  /** 目前這套等級稱號。沒存過、或存的內容有缺，都會用預設值補齊。 */
  private pixelOfficeStoredLevelTitles(): Record<string, string[]> {
    const row = this.ctx.storage.sql.exec<{ value: string }>(
      'SELECT value FROM pixel_office_settings WHERE key = ?', 'levelTitles'
    ).toArray()[0];
    let stored: unknown = null;
    try { stored = row ? JSON.parse(row.value) : null; } catch { stored = null; }
    return pixelOfficeLevelTitles(stored);
  }

  private pixelOfficeLevelTitlesResult(): ApiResult {
    return {
      ok: true, action: 'pixelOfficeLevelTitles',
      steps: PIXEL_OFFICE_LEVEL_STEPS,
      videoMembers: PIXEL_OFFICE_VIDEO_MEMBERS,
      titles: this.pixelOfficeStoredLevelTitles()
    };
  }

  /** 改等級稱號。跟心情／狀態一樣不用登入——這一頁本來就是誰打開誰都能改（使用者 2026-09-24 決定）。 */
  private pixelOfficeLevelTitlesUpdate(payload: ApiPayload): ApiResult {
    const incoming = payload.titles;
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) throw new Error('稱號格式錯誤');
    // 先跟現有的合併再洗，這樣只送一組（例如只改平面組）也不會把另一組洗回預設值。
    const merged = { ...this.pixelOfficeStoredLevelTitles(), ...(incoming as Record<string, unknown>) };
    const titles = pixelOfficeLevelTitles(merged);
    const version = Math.max(Date.now(), this.pixelOfficeVersion() + 1);
    this.ctx.storage.sql.exec(
      'INSERT INTO pixel_office_settings(key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at',
      'levelTitles', JSON.stringify(titles), version
    );
    return { ok: true, action: 'pixelOfficeLevelTitlesUpdate', version, titles };
  }

  /** 電腦關機／睡眠偵測：最後一次心跳超過 PIXEL_OFFICE_OFFLINE_MS 的人改成下班（中午改成用餐，見
   * pixelOfficeOfflineStatus）。
   * 放在每次讀取狀態時檢查（不需要排程）：遊戲每 3 秒輪詢一次，關機後幾分鐘內就會被任何一個打開遊戲的人觸發。
   * 「出國／公出」本來就常常沒開電腦，不動它。使用者在電腦離線之後才手動指定的狀態（例如用手機點在座）也尊重，不覆蓋。 */
  /** 全員上班：每個人（含還沒有資料列的）的狀態設成 在座／加班，來源記為手動；休假、出國的人跳過。 */
  private pixelOfficeAllWork(nowMs: number): { changed: string[]; skipped: string[] } {
    const changed: string[] = [], skipped: string[] = [];
    const hour = taipeiClock(nowMs).hour;
    // 全員上班＝回到「正常上班」的在座（不是加班），之後可以自由切換狀態；到今天 24:00 為止時間規則暫停
    const status = pixelForceMode === 'off' ? 'offwork' : 'present';
    const rows = this.ctx.storage.sql.exec<{ name: string; state: string }>('SELECT name, state FROM pixel_office_people').toArray();
    const version = Math.max(nowMs, this.pixelOfficeVersion() + 1);
    for (const name of Object.keys(PIXEL_OFFICE_CALENDARS)) {
      const row = rows.find(item => item.name === name);
      let state: Row = {};
      try { state = row ? JSON.parse(row.state) as Row : {}; } catch { state = {}; }
      const current = text(state.status);
      if (current === 'leave' || current === 'abroad') { skipped.push(name); continue; }
      state.status = status; state.statusSource = 'manual'; state.statusAt = nowMs;
      if (row) this.ctx.storage.sql.exec('UPDATE pixel_office_people SET state = ?, updated_at = ? WHERE name = ?', JSON.stringify(state), version, name);
      else this.ctx.storage.sql.exec('INSERT INTO pixel_office_people(name, state, photo, photo_version, updated_at) VALUES (?, ?, ?, ?, ?)', name, JSON.stringify(state), '', 0, version);
      changed.push(name);
    }
    this.pixelVersionMemo = null;
    return { changed, skipped };
  }

  private pixelOfficeApplyOffline(nowMs: number): void {
    if (!pixelHours.enabled || nowMs < pixelAllWorkUntil) return;// 規則關閉（測試用）或「全員上班」期間：不自動改成下班
    const rows = this.ctx.storage.sql.exec<{ name: string; state: string; last_seen: number }>(
      'SELECT name, state, last_seen FROM pixel_office_people'
    ).toArray();
    // 假日（週六日與國定假日）沒有心跳超過門檻就直接下班，從來沒有心跳的人也算；
    // 但手動改過的狀態先保留兩小時（2026-11-02 改：取代 10-11 的「連手動也一律下班」）。
    const holiday = !pixelOfficeIsWorkday(nowMs);
    // 企劃部／專案部同仁沒有電腦心跳：手動改的在座／加班／用餐／下班，五分鐘沒再改就回到時間規則（2026-11-05）。
    const staffNames = new Set(this.pixelOfficeStaff().map(item => item.name));
    for (const row of rows) {
      if (!staffNames.has(row.name)) continue;
      let st: Row = {};
      try { st = JSON.parse(row.state) as Row; } catch { st = {}; }
      const cur = text(st.status) || 'present';
      if (st.statusSource !== 'manual' || !['present', 'overtime', 'lunch', 'offwork'].includes(cur)) continue;
      if (nowMs - (Number(st.statusAt) || 0) < PIXEL_OFFICE_STAFF_MANUAL_HOLD_MS) continue;
      const want = pixelOfficeStaffStatus(nowMs);
      st.statusSource = 'auto'; st.statusAt = nowMs; st.status = want;
      const ver = Math.max(nowMs, this.pixelOfficeVersion() + 1);
      this.ctx.storage.sql.exec('UPDATE pixel_office_people SET state = ?, updated_at = ? WHERE name = ?', JSON.stringify(st), ver, row.name);
    }
    for (const row of rows) {
      if (staffNames.has(row.name)) continue;
      const lastSeen = Number(row.last_seen) || 0;
      if (lastSeen <= 0 && !holiday) continue;
      if (nowMs - lastSeen <= PIXEL_OFFICE_OFFLINE_MS) continue;
      let state: Row = {};
      try { state = JSON.parse(row.state) as Row; } catch { state = {}; }
      const status = text(state.status) || 'present';
      // 'offwork' 也要放行再判一次：中午電腦睡著的人會先在 12:00 前被判成下班，不讓它再被改的話
      // 整個午休都會卡在下班——這正是使用者回報的那個情況。
      if (!['present', 'overtime', 'lunch', 'toilet', 'offwork'].includes(status)) continue;
      const next = pixelOfficeOfflineStatus(nowMs, lastSeen);
      // 手動改過的狀態保留兩小時；但「電腦開著時手動改的」（statusAt 不晚於最後心跳），之後電腦離線超過門檻（5 分鐘）
      // 又該是下班，就直接回到下班（2026-11-05）。離線之後才手動指定的仍尊重兩小時。
      const manualWhileOnline = (Number(state.statusAt) || 0) <= lastSeen;
      if (state.statusSource === 'manual' && !(next === 'offwork' && manualWhileOnline) && nowMs - (Number(state.statusAt) || 0) < PIXEL_OFFICE_MANUAL_HOLD_MS) continue;
      if (status === next) continue;
      state.status = next;
      state.statusSource = 'auto';
      state.statusAt = nowMs;
      const version = Math.max(nowMs, this.pixelOfficeVersion() + 1);
      this.ctx.storage.sql.exec('UPDATE pixel_office_people SET state = ?, updated_at = ? WHERE name = ?', JSON.stringify(state), version, row.name);
    }
  }

  /** 設計師電腦上的 NAS 爬蟲每分鐘回報「這台電腦開著」。用爬蟲既有的服務金鑰驗證（跟上傳設計圖同一把）。
   * - 剛開機／剛醒來（上一次心跳已經超過離線門檻，或從來沒有過）：不管原本是什麼狀態，一律改成「在座」或「加班」。
   * - 持續開著：沒被手動指定過的在座／加班／用餐／下班會隨時間互相切換；手動指定的狀態維持到電腦下次關機，
 *   或是時間規則換到下一個時段為止（白天↔晚上↔假日）。 */
  /** 狀態來源診斷：每個人現在是什麼狀態、是誰（行事曆／人資假單／手動）設的、最近一次行事曆同步怎麼判斷。只有後台管理者讀得到，不含事件標題。 */
  private async pixelOfficeDiagnose(): Promise<ApiResult> {
    const nowMs = Date.now();
    const femas = await this.femasLeaveNow(nowMs);
    const cached = await this.ctx.storage.get<{ at: number; leaves: FemasLeave[] }>('femasLeaves');
    const last = ((await this.ctx.storage.get('pixelOfficeCalendarSync')) || null) as Row | null;
    const detected = ((last && last.detected) || {}) as Row;
    const rows = this.ctx.storage.sql.exec<{ name: string; state: string; last_seen: number }>('SELECT name, state, last_seen FROM pixel_office_people').toArray();
    const people = Object.keys(PIXEL_OFFICE_CALENDARS).map(name => {
      const row = rows.find(item => item.name === name);
      let state: Row = {};
      try { state = row ? JSON.parse(row.state) as Row : {}; } catch { state = {}; }
      const leaves = (cached?.leaves || []).filter(item => item.who === name && item.end > nowMs - 14 * 86_400_000 && item.start < nowMs + 45 * 86_400_000)
        .map(item => ({ start: new Date(item.start).toISOString(), end: new Date(item.end).toISOString(), activeNow: item.start <= nowMs && nowMs < item.end }));
      const seen = row ? Number(row.last_seen) || 0 : 0;
      return {
        name, status: text(state.status) || '', source: text(state.statusSource) || '', baseline: text(state.statusBaseline) || '',
        since: Number(state.statusAt) ? new Date(Number(state.statusAt)).toISOString() : '',
        calendarSays: text(detected[name]) || '', femasLeaveNow: femas.names.has(name), femasLeaves: leaves,
        heartbeat: seen ? { at: new Date(seen).toISOString(), online: nowMs - seen <= PIXEL_OFFICE_OFFLINE_MS, agoSeconds: Math.round((nowMs - seen) / 1000) } : null,
        // 心跳診斷（合併進來）：這次開機／醒來的時間、依規則現在應該顯示什麼
        activeSince: Number(state.activeSince) ? new Date(Number(state.activeSince)).toISOString() : '',
        ruleStatus: seen && nowMs - seen <= PIXEL_OFFICE_OFFLINE_MS ? pixelOfficeWorkStatus(nowMs) : pixelOfficeOfflineStatus(nowMs, seen)
      };
    });
    return {
      ok: true, action: 'pixelOfficeDiagnose', now: new Date(nowMs).toISOString(), people, workday: pixelOfficeIsWorkday(nowMs), offlineAfterSeconds: PIXEL_OFFICE_OFFLINE_MS / 1000,
      femas: { configured: femas.ok || femas.error !== 'not-configured', ok: femas.ok, events: femas.events, error: femas.error || '', cachedAt: cached ? new Date(cached.at).toISOString() : '' },
      lastSync: last ? { at: text(last.at), unreadable: last.unreadable || [], meeting: last.meeting || [], leave: last.leave || [], released: last.released || [], manualHeld: last.manualHeld || [], error: text(last.error) } : null
    };
  }

  /** 行事曆設定的「會議／休假」已經持續多久（不是行事曆設的就回 0） */
  private pixelOfficeCalendarStatusAge(name: string, nowMs: number): number {
    const row = this.ctx.storage.sql.exec<{ state: string }>('SELECT state FROM pixel_office_people WHERE name = ?', name).toArray()[0];
    if (!row) return 0;
    try {
      const state = JSON.parse(row.state) as Row;
      if (text(state.statusSource) !== 'calendar' || !['meeting', 'leave'].includes(text(state.status))) return 0;
      return Math.max(0, nowMs - (Number(state.statusAt) || nowMs));
    } catch { return 0; }
  }

  /** 行事曆同步：把某位設計師改成「會議／休假」，或事件結束後交還給電腦自動判斷。
   * 不碰使用者手動指定的狀態（使用者的選擇優先），也不碰後端還沒有資料的人。 */
  private pixelOfficeApplyCalendar(name: string, desired: PixelOfficeCalendarState, nowMs: number, room = '', endMs = 0): 'meeting' | 'leave' | 'out' | 'released' | 'unchanged' | 'manual' | 'at-desk' {
    const row = this.ctx.storage.sql.exec<{ state: string; last_seen: number }>(
      'SELECT state, last_seen FROM pixel_office_people WHERE name = ?', name
    ).toArray()[0];
    if (!row) return 'unchanged';
    let state: Row = {};
    try { state = JSON.parse(row.state) as Row; } catch { state = {}; }
    const status = text(state.status) || 'present';
    const source = text(state.statusSource);
    if (desired === 'meeting' && Number(state.deskReleasedEnd) > nowMs && (!endMs || endMs <= Number(state.deskReleasedEnd))) return 'at-desk';// 這場會議已因人回到電腦前而解除
    if (desired) {
      if (status === desired && source === 'calendar') {
        // 會議室換了（或剛查到）：只更新會議室，不動其他狀態
        if (text(state.meetingRoom) !== room) {
          if (room) state.meetingRoom = room; else delete state.meetingRoom;
          const version = Math.max(nowMs, this.pixelOfficeVersion() + 1);
          this.ctx.storage.sql.exec('UPDATE pixel_office_people SET state = ?, updated_at = ? WHERE name = ?', JSON.stringify(state), version, name);
        }
        return 'unchanged';
      }
      // 手動指定的狀態只有「電腦自己也判斷得出來」的那幾種（在座／加班／用餐／廁所／下班）可以被行事曆蓋掉——
      // 那些本來就是自動維護的，手動點過之後卻會把行事曆卡住（2026-09-22 使用者回報「行事曆有會議但狀態沒更新」）。
      // 公出、出國、以及自己點的會議／休假是電腦看不出來的，手動指定就一定保留。
      // 回報成 'manual' 而不是 'unchanged'，診斷時才分得出「沒偵測到」與「偵測到但被手動擋住」。
      if (source === 'manual' && !PIXEL_OFFICE_AUTO_STATUSES.includes(status)) return 'manual';
      // 行事曆上有會議，但人一直在電腦前：不要套用。心跳那邊會立刻把會議收回成在座，這裡每分鐘
      // 再設一次的話，畫面就會一分鐘閃一次（2026-09-23 加「人在電腦前就改回在座」時一起處理）。
      // 休假照設：人在電腦前處理一點事不代表沒請假。
      if (desired === 'meeting' && !room && pixelOfficeBackAtDesk(state, Number(row.last_seen) || 0, nowMs)) return 'at-desk';// 有訂會議室＝人在會議室裡，電腦開著也照樣入座
      state.status = desired;
      state.statusSource = 'calendar';
      if (desired === 'meeting' && room) state.meetingRoom = room; else delete state.meetingRoom;
      if (desired === 'meeting' && endMs) state.meetingEnd = endMs; else delete state.meetingEnd;
      // 會議剛開始時同樣重新起算，否則開會前一直在電腦前的人會在第一次心跳就被收回成在座。
      delete state.activeSince;
    } else {
      // 只收回自己設的；使用者手動點的會議／休假要自己取消。
      if (!['meeting', 'leave', 'out'].includes(status) || source !== 'calendar') return 'unchanged';
      state.status = pixelOfficeWorkStatus(nowMs);
      state.statusSource = 'auto';
      delete state.meetingRoom; delete state.meetingEnd;
    }
    state.statusAt = nowMs;
    const version = Math.max(nowMs, this.pixelOfficeVersion() + 1);
    this.ctx.storage.sql.exec('UPDATE pixel_office_people SET state = ?, updated_at = ? WHERE name = ?', JSON.stringify(state), version, name);
    return desired || 'released';
  }

  /**
   * 每分鐘由排程呼叫：先用 freeBusy 查五位設計師是否忙碌；若授權與分享權限允許，再讀取這一分鐘內
   * 重疊的最小事件欄位，用 Google 原生 outOfOffice 類型與明確請假關鍵字辨識休假。事件標題不留存。
   * 詳細事件看不到時只針對該人退回 freeBusy 的會議判斷，不會讓其他人的同步一起失敗。
   * 任何一步失敗（沒授權、沒開 API、某個人的行事曆看不到）都只是這一輪不動狀態，不會把人改錯。
   */
  /** 2026-10-28 一次性資料補登：王藍庭的頭像與衣服都已生成完成，只差「建立你的角色」最後一步，使用者指示直接設定完成。
   * 排進同仁座位 6（顯示在四樓 E 桌子群 5 號，見前端 STAFF_F4），造型用她剛做好的頭像與衣服。由每分鐘排程呼叫，只做一次。 */
  private async seedStaffLanTing(): Promise<void> {
    if (await this.ctx.storage.get('seed:王藍庭')) return;
    this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql;
      const name = '王藍庭';
      if (!sql.exec('SELECT 1 FROM pixel_office_staff WHERE name = ?', name).toArray().length && !sql.exec('SELECT 1 FROM pixel_office_staff WHERE seat = 6').toArray().length) {
        sql.exec('INSERT INTO pixel_office_staff (seat, name, account, joined_at) VALUES (?, ?, ?, ?)', 6, name, 'celine.wang@emctaipei.com', Date.now());
        const state: Row = { status: 'present', look: { outfit: 'c:2bdf597b-f9f4-4afb-a543-1cdbd8015b13', cap: '', glasses: '', head: 'h:e6d65a91-cfb2-41f1-bf79-2c6fbe2f8a98' } };
        const pos = PIXEL_OFFICE_STAFF_SEAT_POS[6];
        if (pos) { state.x = pos[0]; state.y = pos[1]; state.dir = 'down'; }
        const version = Math.max(Date.now(), this.pixelOfficeVersion() + 1);
        sql.exec('INSERT INTO pixel_office_people(name, state, photo, photo_version, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(name) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at', name, JSON.stringify(state), '', 0, version);
      }
    });
    await this.ctx.storage.put('seed:王藍庭', Date.now());
  }

  /** 2026-11-06 一次性資料補登：陳雅筠的車衣角色由管理者代為上架（角色工坊發佈），但「建立你的角色」最後一步（頭像快照）要本人登入才能送，
   * 所以她一直沒有座位。使用者指示直接幫她入座：排進下一個空的同仁座位，狀態在座。角色圖集由角色工坊發佈（charpub/陳雅筠）。 */
  private async seedStaffYaYun(): Promise<void> {
    if (await this.ctx.storage.get('seed:陳雅筠')) return;
    this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql, name = '陳雅筠';
      const seat = this.pixelOfficeAssignSeat(name, 'emily.chen@emctaipei.com');
      if (seat < 0) return;
      const existing = sql.exec<{ state: string }>('SELECT state FROM pixel_office_people WHERE name = ?', name).toArray()[0];
      let state: Row = {};
      try { state = existing ? JSON.parse(existing.state) as Row : {}; } catch { state = {}; }
      if (!state.status) state.status = 'present';
      const pos = PIXEL_OFFICE_STAFF_SEAT_POS[seat];
      if (pos && state.x === undefined) { state.x = pos[0]; state.y = pos[1]; state.dir = 'down'; }
      const version = Math.max(Date.now(), this.pixelOfficeVersion() + 1);
      sql.exec('INSERT INTO pixel_office_people(name, state, photo, photo_version, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(name) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at', name, JSON.stringify(state), '', 0, version);
    });
    await this.ctx.storage.put('seed:陳雅筠', Date.now());
  }

  /** 2026-11-06 一次性資料補登：謝榕（專案部）的角色已在角色工坊發佈，但還沒走完「建立你的角色」最後一步（頭像快照要本人登入才能送），
   * 所以後端不認得她，點她的人物會出現「找不到這位同仁」。直接排進下一個空的同仁座位、狀態在座。 */
  private async seedStaffRong(): Promise<void> {
    if (await this.ctx.storage.get('seed:謝榕')) return;
    this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql, name = '謝榕';
      const seat = this.pixelOfficeAssignSeat(name, 'poppy.hsieh@emctaipei.com');
      if (seat < 0) return;
      const existing = sql.exec<{ state: string }>('SELECT state FROM pixel_office_people WHERE name = ?', name).toArray()[0];
      let state: Row = {};
      try { state = existing ? JSON.parse(existing.state) as Row : {}; } catch { state = {}; }
      if (!state.status) state.status = 'present';
      const pos = PIXEL_OFFICE_STAFF_SEAT_POS[seat];
      if (pos && state.x === undefined) { state.x = pos[0]; state.y = pos[1]; state.dir = 'down'; }
      const version = Math.max(Date.now(), this.pixelOfficeVersion() + 1);
      sql.exec('INSERT INTO pixel_office_people(name, state, photo, photo_version, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(name) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at', name, JSON.stringify(state), '', 0, version);
    });
    if (this.pixelOfficeStaff().some(item => item.name === '謝榕')) await this.ctx.storage.put('seed:謝榕', Date.now());
  }

  /** 2026-12-03 一次性資料補登：朱祖翎（企劃部）的角色已發佈、已在畫面，但後端座位清單沒有她，
   * 登入元宇宙後位置同步會出現「找不到這位同仁」。直接排進下一個空的同仁座位、狀態在座。 */
  private async seedStaffLivia(): Promise<void> {
    if (await this.ctx.storage.get('seed:朱祖翎')) return;
    this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql, name = '朱祖翎';
      const seat = this.pixelOfficeAssignSeat(name, 'livia.chu@emctaipei.com');
      if (seat < 0) return;
      const existing = sql.exec<{ state: string }>('SELECT state FROM pixel_office_people WHERE name = ?', name).toArray()[0];
      let state: Row = {};
      try { state = existing ? JSON.parse(existing.state) as Row : {}; } catch { state = {}; }
      if (!state.status) state.status = 'present';
      const pos = PIXEL_OFFICE_STAFF_SEAT_POS[seat];
      if (pos && state.x === undefined) { state.x = pos[0]; state.y = pos[1]; state.dir = 'down'; }
      const version = Math.max(Date.now(), this.pixelOfficeVersion() + 1);
      sql.exec('INSERT INTO pixel_office_people(name, state, photo, photo_version, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(name) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at', name, JSON.stringify(state), '', 0, version);
    });
    if (this.pixelOfficeStaff().some(item => item.name === '朱祖翎')) await this.ctx.storage.put('seed:朱祖翎', Date.now());
  }

  async runPixelOfficeCalendarSync(nowMs = Date.now()): Promise<Row> {
    try { await this.seedStaffLanTing(); } catch { /* 下一分鐘再試 */ }
    try { await this.seedStaffYaYun(); } catch { /* 下一分鐘再試 */ }
    try { await this.seedStaffRong(); } catch { /* 下一分鐘再試 */ }
    try { await this.seedStaffLivia(); } catch { /* 下一分鐘再試 */ }
    setPixelHours(await this.ctx.storage.get<PixelHours>('pixelHours'));
    setPixelAllWorkUntil(await this.ctx.storage.get<number>('pixelAllWorkUntil'));
    setPixelForceMode(await this.ctx.storage.get<string>('pixelForceMode'));
    if (!pixelOfficeIsWorkday(nowMs)) return { ok: true, skipped: 'holiday' };
    const { hour } = taipeiClock(nowMs);
    // 全員上班／下班期間（手動強制時段）不受 08–22 點限制：半夜測試或加班時，行事曆會議也要讀
    if ((hour < PIXEL_OFFICE_CALENDAR_START_HOUR || hour >= PIXEL_OFFICE_CALENDAR_END_HOUR) && pixelForceNow(nowMs) === '') return { ok: true, skipped: 'off-hours' };
    let accessToken = '';
    try {
      accessToken = await this.getValidGmailAccessToken(PIXEL_OFFICE_CALENDAR_ACCOUNT);
    } catch (error) {
      const result = { ok: false, reason: 'no-token', message: error instanceof Error ? error.message : String(error) };
      await this.rememberCalendarSync(result, nowMs);
      return result;
    }
    const stored = this.getGmailTokens(PIXEL_OFFICE_CALENDAR_ACCOUNT);
    const canReadDetails = gmailScopesAllowCalendarDetails(stored?.scopes);
    const timeMin = new Date(nowMs).toISOString();
    const timeMax = new Date(nowMs + 60_000).toISOString();
    const response = await fetch('https://www.googleapis.com/calendar/v3/freeBusy', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      // freeBusy 回傳的忙碌區段會被裁到查詢範圍裡：只查這一分鐘的話，連「整天請假」看起來也只有一分鐘長，
      // 於是被當成會議（2026-10-02 有人請病假 tag 了大家，大家整天顯示「會議中」）。查前後 24 小時，才量得到真正的長度。
      body: JSON.stringify({
        timeMin: new Date(nowMs - 24 * 60 * 60_000).toISOString(),
        timeMax: new Date(nowMs + 24 * 60 * 60_000).toISOString(),
        items: Object.values(PIXEL_OFFICE_CALENDARS).map(id => ({ id }))
      })
    });
    const data = await response.json().catch(() => ({})) as Row;
    if (!response.ok) {
      const error = data.error as Row | undefined;
      const result = { ok: false, reason: 'freebusy-failed', status: response.status, message: text(error?.message) };
      await this.rememberCalendarSync(result, nowMs);
      return result;
    }
    const calendars = (data.calendars || {}) as Record<string, Row>;
    const detailStates = new Map<string, PixelOfficeCalendarState>();
    const detailRooms = new Map<string, string>();
    const detailEnds = new Map<string, number>();
    const detailItems = new Map<string, Row[]>();
    const detailUnreadable: string[] = [];
    if (canReadDetails) {
      await Promise.all(Object.entries(PIXEL_OFFICE_CALENDARS).map(async ([name, email]) => {
        try {
          const params = new URLSearchParams({
            timeMin, timeMax, singleEvents: 'true', maxResults: '20', timeZone: 'Asia/Taipei',
            fields: 'items(iCalUID,status,summary,location,description,eventType,start,end,transparency,organizer(email,self),attendees(self,responseStatus,resource,displayName,email))'
          });
          const detailsResponse = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(email)}/events?${params.toString()}`, {
            headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' }
          });
          const details = await detailsResponse.json().catch(() => ({})) as Row;
          if (!detailsResponse.ok) { detailUnreadable.push(name); return; }
          detailStates.set(name, pixelOfficeCalendarEventsState(details.items, email, name));
          detailRooms.set(name, pixelOfficeCalendarEventsRoom(details.items, email, name));
          detailEnds.set(name, pixelOfficeCalendarEventsEnd(details.items, email, name));
          detailItems.set(name, (Array.isArray(details.items) ? details.items : []) as Row[]);
        } catch {
          detailUnreadable.push(name);
        }
      }));
    }
    // 同一場會議（相同 iCalUID）：只要有一個人的行事曆看得到會議室，其他被邀的人就算同一間——有些人的行事曆讀得到活動、卻看不到受邀者名單。
    if (canReadDetails) {
      const uidRoom = new Map<string, string>();
      for (const [name, items] of detailItems) {
        const email = PIXEL_OFFICE_CALENDARS[name];
        for (const item of items) {
          const uid = text(item.iCalUID), room = pixelOfficeMeetingRoomOf(item);
          if (uid && room && pixelOfficeCalendarEventState(item, email, name) === 'meeting') uidRoom.set(uid, room);
        }
      }
      for (const [name, items] of detailItems) {
        if (detailRooms.get(name)) continue;
        const email = PIXEL_OFFICE_CALENDARS[name];
        for (const item of items) {
          const uid = text(item.iCalUID), room = uid ? uidRoom.get(uid) : '';
          if (room && pixelOfficeCalendarEventState(item, email, name) === 'meeting') { detailRooms.set(name, room); break; }
        }
      }
    }
    // 會議室自己的行事曆（meetingrooma～d.emc@gmail.com）：現在這一刻有哪些設計師被邀進哪間會議室。
    // 其他同事不一定開放活動詳細內容給這個授權帳號，但會議室行事曆（若讀得到）能直接看到受邀者；讀不到就略過、不影響原本流程。
    const roomByName = new Map<string, string>();
    const roomCalStatus: Row = {};
    // 企劃／專案同仁：通訊錄（設定表的帳號＝公司信箱）對得到的，就依會議室行事曆的受邀者排進會議室（2026-10-28）
    const staffByEmail = new Map<string, string>();
    try {
      for (const row of this.coinStaffRows((await this.snapshot()).database)) {
        const mail = text(row['帳號']).toLowerCase();
        if (mail.includes('@')) staffByEmail.set(mail, text(row['名字']));
      }
    } catch { /* 讀不到通訊錄就只排設計師 */ }
    const staffRooms: Record<string, string> = {};
    const roomUidLetter = new Map<string, { letter: string; end: number }>();
    const staffEnds: Record<string, number> = {};
    const staffCalStatus: Row = {};
    let staffRoomsReadable = false;
    if (canReadDetails) {
      await Promise.all(Object.entries(PIXEL_OFFICE_ROOM_CALENDARS).map(async ([letter, roomEmail]) => {
        try {
          const params = new URLSearchParams({ timeMin, timeMax, singleEvents: 'true', maxResults: '20', timeZone: 'Asia/Taipei', fields: 'items(iCalUID,status,start,end,transparency,organizer(email),attendees(email,responseStatus))' });
          const roomResponse = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(roomEmail)}/events?${params.toString()}`, { headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' } });
          const roomData = await roomResponse.json().catch(() => ({})) as Row;
          if (!roomResponse.ok) { roomCalStatus[letter] = 'unreadable'; return; }
          roomCalStatus[letter] = 'ok'; staffRoomsReadable = true;
          for (const item of Array.isArray(roomData.items) ? roomData.items as Row[] : []) {
            if (text(item.status) === 'cancelled' || text(item.transparency) === 'transparent') continue;
            const startRow = item.start && typeof item.start === 'object' ? item.start as Row : {};
            const endRow = item.end && typeof item.end === 'object' ? item.end as Row : {};
            const startMs = Date.parse(text(startRow.dateTime)), endMs = Date.parse(text(endRow.dateTime));
            if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs || endMs - startMs > PIXEL_OFFICE_CALENDAR_MAX_MEETING_MS) continue;
            const guests = new Set<string>();
            const organizer = item.organizer && typeof item.organizer === 'object' ? item.organizer as Row : {};
            if (text(organizer.email)) guests.add(text(organizer.email).toLowerCase());
            for (const guest of Array.isArray(item.attendees) ? item.attendees as Row[] : []) if (text(guest.responseStatus) !== 'declined' && text(guest.email)) guests.add(text(guest.email).toLowerCase());
            for (const [name, email] of Object.entries(PIXEL_OFFICE_CALENDARS)) if (guests.has(email.toLowerCase()) && !roomByName.has(name)) roomByName.set(name, letter);
            for (const [mail, who] of staffByEmail) if (guests.has(mail) && !staffRooms[who]) staffRooms[who] = letter;
            if (text(item.iCalUID)) roomUidLetter.set(text(item.iCalUID), { letter, end: endMs });
            for (const [mail, who] of staffByEmail) if (guests.has(mail) && staffRooms[who] === letter) staffEnds[who] = Math.max(staffEnds[who] || 0, endMs);
          }
        } catch { roomCalStatus[letter] = 'unreadable'; }
      }));
    }
    // 受邀的是通訊錄群組（b@emctaipei.com 之類）時，會議室行事曆的受邀者名單只有群組信箱、不會展開成員（吳冠賢，2026-10-28）：
    // 改讀同仁自己的行事曆（有分享才讀得到），用同一場會議的 iCalUID 對到會議室。
    if (canReadDetails && roomUidLetter.size) {
      await Promise.all([...staffByEmail].map(async ([mail, who]) => {
        if (staffRooms[who]) return;
        try {
          const params = new URLSearchParams({ timeMin, timeMax, singleEvents: 'true', maxResults: '20', timeZone: 'Asia/Taipei', fields: 'items(iCalUID,status,attendees(self,responseStatus))' });
          const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(mail)}/events?${params.toString()}`, { headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' } });
          const data = await response.json().catch(() => ({})) as Row;
          if (!response.ok) { staffCalStatus[who] = 'unreadable'; return; }
          staffCalStatus[who] = 'ok';
          for (const item of Array.isArray(data.items) ? data.items as Row[] : []) {
            if (text(item.status) === 'cancelled') continue;
            if ((Array.isArray(item.attendees) ? item.attendees as Row[] : []).some(a => a.self === true && text(a.responseStatus) === 'declined')) continue;
            const hit = roomUidLetter.get(text(item.iCalUID));
            if (hit) { staffRooms[who] = hit.letter; staffEnds[who] = hit.end; break; }
          }
        } catch { staffCalStatus[who] = 'unreadable'; }
      }));
    }
    // 會議室行事曆至少讀得到一間才更新（全讀不到就維持上一輪，不要把人誤趕回座位）；沒有會議的同仁自然不在名單裡
    // 同仁自己按了「回座位」的（提早散會），在那場會議預定結束前不再排進去
    const staffBack = (await this.ctx.storage.get<Record<string, number>>('staffReleased')) || {};
    for (const who of Object.keys(staffRooms)) if (Number(staffBack[who]) > nowMs && (!staffEnds[who] || staffEnds[who] <= Number(staffBack[who]))) delete staffRooms[who];
    await this.ctx.storage.put('staffReleased', Object.fromEntries(Object.entries(staffBack).filter(([, until]) => Number(until) > nowMs)));
    await this.ctx.storage.put('staffMeetEnds', staffEnds);
    if (staffRoomsReadable && pixelHours.meetingRooms) this.pixelOfficeSetStaffMeetings(staffRooms, nowMs);
    else if (!pixelHours.meetingRooms) this.pixelOfficeSetStaffMeetings({}, nowMs);
    const meeting: string[] = [], leave: string[] = [], out: string[] = [], released: string[] = [], unreadable: string[] = [];
    const detected: Row = {}, manualHeld: string[] = [], atDesk: string[] = [];
    // 人資系統的假單優先於 Google 行事曆：Google 上沒有活動（或設成空閒）的請假也要算休假。
    const femas = await this.femasLeaveNow(nowMs);
    for (const [name, email] of Object.entries(PIXEL_OFFICE_CALENDARS)) {
      const entry = calendars[email];
      if (femas.names.has(name)) {
        detected[name] = 'leave';
        const applied = this.pixelOfficeApplyCalendar(name, 'leave', nowMs);
        if (applied === 'leave') leave.push(name);
        else if (applied === 'manual') manualHeld.push(name);
        continue;
      }
      // 看不到這個人的行事曆（沒有權限、信箱打錯）：完全不動他的狀態，總比猜錯好。
      if (!entry || (Array.isArray(entry.errors) && entry.errors.length)) {
        unreadable.push(name);
        // 讀不到行事曆又沒有人資假單時，行事曆設的「休假／會議」不會有人來收回，會一直卡著（Leona 的休假卡了一週）。
        // 超過 12 小時還讀不到，就把它交還給電腦自動判斷；真的在休假的人仍可手動點「休假」或由人資假單維持。
        if (this.pixelOfficeCalendarStatusAge(name, nowMs) > 12 * 3600_000 && this.pixelOfficeApplyCalendar(name, '', nowMs) === 'released') released.push(name);
        continue;
      }
      const busy = Array.isArray(entry.busy) ? entry.busy as Row[] : [];
      const busyMeeting = pixelOfficeBusyMeetingNow(busy, nowMs);
      // 有成功讀到事件詳細資料時，以詳細資料為準（可排除專注時間、工作地點，也能辨識休假）；否則
      // 沿用 freeBusy 短忙碌區段＝會議的保守規則。
      let desired: PixelOfficeCalendarState = detailStates.has(name) ? detailStates.get(name) || '' : busyMeeting ? 'meeting' : '';
      const roomHere = pixelHours.meetingRooms ? detailRooms.get(name) || roomByName.get(name) || '' : '';
      if (!desired && roomHere) desired = 'meeting';// 讀不到他的活動內容、freeBusy 也沒標忙碌，但會議室行事曆說他在那間開會
      // 先記下「行事曆說這個人現在應該是什麼」，再記實際套用的結果——兩者分開才查得出問題出在哪一段。
      if (desired) detected[name] = desired;
      else if (busy.length) detected[name] = 'busy-ignored';
      const endHere = desired === 'meeting' ? detailEnds.get(name) || busy.reduce((m, span) => { const e = Date.parse(text(span.end)); const b = Date.parse(text(span.start)); return b <= nowMs + 60_000 && e > nowMs ? Math.max(m, e) : m; }, 0) : 0;
      const result = this.pixelOfficeApplyCalendar(name, desired, nowMs, desired === 'meeting' ? roomHere : '', endHere);
      if (result === 'meeting') meeting.push(name);
      else if (result === 'leave') leave.push(name);
      else if (result === 'out') out.push(name);
      else if (result === 'released') released.push(name);
      else if (result === 'manual') manualHeld.push(name);
      else if (result === 'at-desk') atDesk.push(name);
    }
    detailUnreadable.sort((a, b) => PIXEL_OFFICE_NAMES.indexOf(a) - PIXEL_OFFICE_NAMES.indexOf(b));
    const rooms: Row = { _roomCalendars: roomCalStatus };for (const name of meeting) rooms[name] = detailRooms.get(name) || roomByName.get(name) || (detailStates.has(name) ? '(會議沒寫會議室)' : '(讀不到活動詳細內容)');
    const result = { ok: true, detected, rooms, staffRooms, staffCalStatus, meeting, leave, out, released, manualHeld, atDesk, unreadable, detailUnreadable, femas: { ok: femas.ok, events: femas.events, onLeave: [...femas.names], ...(femas.error ? { error: femas.error } : {}) } };
    await this.rememberCalendarSync(result, nowMs);
    return result;
  }

  /** 企劃／專案同仁現在在哪間會議室（名字→A～D）。存在 pixel_office_settings，變動才更新時間戳（會驚動所有人的輪詢）。 */
  private pixelOfficeSetStaffMeetings(rooms: Record<string, string>, nowMs: number): void {
    const json = JSON.stringify(Object.fromEntries(Object.entries(rooms).sort(([x], [y]) => x.localeCompare(y))));
    const old = this.ctx.storage.sql.exec<{ value: string }>('SELECT value FROM pixel_office_settings WHERE key = ?', 'staffMeetings').toArray()[0];
    if ((old ? old.value : '{}') === json) return;
    const version = Math.max(nowMs, this.pixelOfficeVersion() + 1);
    this.ctx.storage.sql.exec('INSERT INTO pixel_office_settings(key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at', 'staffMeetings', json, version);
  }

  /** 企劃／專案同仁提早散會、回到電腦前（前端偵測到他在操作元宇宙頁面）：把他從會議室放回座位，直到那場會議預定結束。 */
  private async pixelOfficeStaffBack(payload: ApiPayload): Promise<ApiResult> {
    const name = text(payload.name);
    if (!this.pixelOfficeStaff().some(item => item.name === name)) throw new Error('找不到這位同仁');
    const rooms = this.pixelOfficeStaffMeetings();
    if (!rooms[name]) return { ok: true, action: 'pixelOfficeStaffBack', released: false };
    const nowMs = Date.now();
    const ends = (await this.ctx.storage.get<Record<string, number>>('staffMeetEnds')) || {};
    const until = Number(ends[name]) > nowMs ? Number(ends[name]) : nowMs + 30 * 60_000;
    const back = (await this.ctx.storage.get<Record<string, number>>('staffReleased')) || {};
    back[name] = until;
    await this.ctx.storage.put('staffReleased', back);
    delete rooms[name];
    this.pixelOfficeSetStaffMeetings(rooms, nowMs);
    return { ok: true, action: 'pixelOfficeStaffBack', released: true };
  }

  private pixelOfficeStaffMeetings(): Record<string, string> {
    const row = this.ctx.storage.sql.exec<{ value: string }>('SELECT value FROM pixel_office_settings WHERE key = ?', 'staffMeetings').toArray()[0];
    try { return row ? JSON.parse(row.value) as Record<string, string> : {}; } catch { return {}; }
  }

  /** 行事曆同步的最後一次結果。這個功能靠好幾個外部條件（授權、Calendar API 有沒有啟用、網域共用設定），
   * 出問題時如果只能翻 Worker 的 log 會很難查，所以把結果留下來，用服務金鑰就能查。 */
  private async rememberCalendarSync(result: Row, nowMs: number): Promise<void> {
    await this.ctx.storage.put('pixelOfficeCalendarSync', { ...result, at: new Date(nowMs).toISOString() });
  }

  /**
   * 人資系統（Femas）的請假名單：現在這一刻誰在假單期間。網址與姓名對應放在 secret（FEMAS_ICAL_URL／FEMAS_NAME_MAP），
   * 只把「設計師名字＋起訖時間」快取 5 分鐘，不存姓名全文或假別。抓不到就沿用最近一次的結果（一天內），不會讓同步失敗。
   */
  private async femasLeaveNow(nowMs: number): Promise<{ names: Set<string>; ok: boolean; events: number; error?: string }> {
    const vars = this.env as unknown as Record<string, string | undefined>;
    const url = text(vars.FEMAS_ICAL_URL), nameMap = parseFemasNameMap(vars.FEMAS_NAME_MAP);
    if (!url || !Object.keys(nameMap).length) return { names: new Set(), ok: false, events: 0, error: 'not-configured' };
    const cached = await this.ctx.storage.get<{ at: number; leaves: FemasLeave[] }>('femasLeaves');
    let leaves = cached?.leaves || [];
    let error = '';
    if (!cached || nowMs - cached.at > 5 * 60_000) {
      try {
        const response = await fetch(url, { headers: { Accept: 'text/calendar' }, signal: AbortSignal.timeout(10_000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        leaves = parseFemasIcal(await response.text(), nameMap);
        await this.ctx.storage.put('femasLeaves', { at: nowMs, leaves });
      } catch (err) {
        error = err instanceof Error ? err.message : String(err);
        if (!cached || nowMs - cached.at > 24 * 60 * 60_000) leaves = [];
      }
    }
    return { names: femasOnLeave(leaves, nowMs), ok: !error, events: leaves.length, ...(error ? { error } : {}) };
  }

  /** 設計部行事曆：五位設計師的 Google 行事曆（用同一個授權帳號讀）＋人資系統假單，供前台「行事曆」頁顯示。 */
  private designCalendarCache = new Map<string, { at: number; data: Row }>();
  private async designCalendar(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireSession(session);
    const department = text(settingsRow(database, current.account || current.user)?.['部門']);
    if (department !== '設計部' && !isManager(database, current)) throw new Error('行事曆僅限設計部人員使用');
    return this.designCalendarCore(text(payload.from), text(payload.to));
  }

  /** 設計部行事曆核心（不含權限檢查，呼叫端自己負責）：給 designCalendar 與小黃共用。 */
  private async designCalendarCore(from: string, to: string): Promise<ApiResult> {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) throw new Error('日期格式錯誤');
    const timeMin = `${from}T00:00:00+08:00`, timeMax = `${to}T23:59:59+08:00`;
    const minMs = Date.parse(timeMin), maxMs = Date.parse(timeMax);
    if (!(maxMs > minMs) || maxMs - minMs > 70 * 86_400_000) throw new Error('日期範圍不正確（最多 70 天）');
    const key = `${from}|${to}`;
    const hit = this.designCalendarCache.get(key);
    if (hit && Date.now() - hit.at < 120_000) return hit.data as ApiResult;
    const events: Row[] = [];
    const unreadable: string[] = [];
    let accessToken = '';
    try { accessToken = await this.getValidGmailAccessToken(PIXEL_OFFICE_CALENDAR_ACCOUNT); } catch { accessToken = ''; }
    const toMs = (value: Row | undefined): number => {
      const v = value || {};
      return text(v.dateTime) ? Date.parse(text(v.dateTime)) : (text(v.date) ? Date.parse(`${text(v.date)}T00:00:00+08:00`) : NaN);
    };
    if (accessToken) {
      await Promise.all(Object.entries(PIXEL_OFFICE_CALENDARS).map(async ([name, email]) => {
        try {
          const params = new URLSearchParams({
            timeMin, timeMax, singleEvents: 'true', orderBy: 'startTime', maxResults: '250', timeZone: 'Asia/Taipei',
            fields: 'items(id,iCalUID,status,summary,location,eventType,visibility,start,end,transparency,organizer(email),attendees(self,responseStatus,email,resource,displayName))'
          });
          const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(email)}/events?${params.toString()}`, {
            headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' }
          });
          const data = await response.json().catch(() => ({})) as Row;
          if (!response.ok) { unreadable.push(name); return; }
          for (const item of (Array.isArray(data.items) ? data.items : []) as Row[]) {
            if (text(item.status) === 'cancelled' || text(item.eventType) === 'workingLocation') continue;
            const attendees = (Array.isArray(item.attendees) ? item.attendees : []) as Row[];
            if (attendees.some(a => a.self === true && text(a.responseStatus) === 'declined')) continue;
            const start = toMs(item.start as Row), end = toMs(item.end as Row);
            if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
            const title = text(item.summary) || (text(item.visibility) === 'private' ? '忙碌' : '（無標題）');
            const leave = text(item.eventType) === 'outOfOffice' || /休假|特休|請假|病假|事假|補休|出差|OOO|Out of office/i.test(title);
            // 別人建立、只是把這個人 tag 進去的休假通知（例如 Leona 建了「Leona休假」並邀請 Machi）不算他的休假，不要顯示在他身上；
            // 只有建立者本人、或標題點名這份行事曆主人的才算。休假者自己的行事曆本來就有這筆。
            if (leave && text(item.eventType) !== 'outOfOffice') {
              const organizerEmail = text((item.organizer as Row | undefined)?.email).toLowerCase();
              const namesOwner = text(item.summary).toLowerCase().includes(name.toLowerCase()) || text(item.summary).toLowerCase().includes(email.split('@')[0].toLowerCase());
              if (organizerEmail !== email.toLowerCase() && !namesOwner) continue;
            }
            const room = leave ? '' : pixelOfficeMeetingRoomOf(item);
            events.push({ who: name, title, start, end, allDay: Boolean((item.start as Row | undefined)?.date), kind: leave ? 'leave' : 'event', free: text(item.transparency) === 'transparent', src: 'google', ...(room ? { room } : {}), ...(text(item.iCalUID) ? { uid: text(item.iCalUID) } : {}) });
          }
        } catch { unreadable.push(name); }
      }));
    } else {
      unreadable.push(...Object.keys(PIXEL_OFFICE_CALENDARS));
    }
    // 同一場會議（相同 iCalUID）：有人的行事曆看得到會議室，其他被邀的人就算同一間（有些人看得到活動卻看不到受邀者名單）。
    {
      const uidRoom = new Map<string, string>();
      for (const item of events) if (item.uid && item.room) uidRoom.set(text(item.uid), text(item.room));
      for (const item of events) { if (item.uid) { if (!item.room && uidRoom.has(text(item.uid))) item.room = uidRoom.get(text(item.uid)); delete item.uid; } }
    }
    // 人資系統假單：同一個人同一段時間，Google 上也有休假事件就只留人資這一筆。
    let femasOk = false;
    try {
      const femas = await this.femasLeaveNow(Date.now());
      femasOk = femas.ok;
      const stored = await this.ctx.storage.get<{ at: number; leaves: FemasLeave[] }>('femasLeaves');
      for (const leave of stored?.leaves || []) {
        if (leave.end <= minMs || leave.start >= maxMs) continue;
        for (let i = events.length - 1; i >= 0; i -= 1) {
          if (events[i].kind === 'leave' && events[i].who === leave.who && Number(events[i].end) > leave.start && Number(events[i].start) < leave.end) events.splice(i, 1);
        }
        events.push({ who: leave.who, title: '休假（人資系統）', start: leave.start, end: leave.end, allDay: false, kind: 'leave', free: false, src: 'femas' });
      }
    } catch { /* 人資系統讀不到就只顯示 Google 行事曆 */ }
    events.sort((a, b) => Number(a.start) - Number(b.start) || text(a.who).localeCompare(text(b.who)));
    const data = { ok: true, action: 'designCalendar', from, to, designers: Object.keys(PIXEL_OFFICE_CALENDARS), events, unreadable, femas: femasOk } as ApiResult;
    this.designCalendarCache.set(key, { at: Date.now(), data });
    if (this.designCalendarCache.size > 12) this.designCalendarCache.delete(this.designCalendarCache.keys().next().value as string);
    return data;
  }

  private async pixelOfficeCalendarStatus(payload: ApiPayload): Promise<ApiResult> {
    const apiKey = text(payload.serviceKey || payload.apiKey);
    const authorized = Boolean(apiKey && this.env.NAS_WATCHER_API_KEY) && await secureEqual(apiKey, this.env.NAS_WATCHER_API_KEY);
    if (!authorized) throw new Error('缺少或錯誤的服務金鑰');
    const last = await this.ctx.storage.get('pixelOfficeCalendarSync');
    const stored = this.getGmailTokens(PIXEL_OFFICE_CALENDAR_ACCOUNT);
    // 誰的電腦還在線：很多「狀態不對」的問題其實是那台沒在送心跳，沒有這個就只能用猜的。
    const seen = this.ctx.storage.sql.exec<{ name: string; last_seen: number }>(
      'SELECT name, last_seen FROM pixel_office_people'
    ).toArray();
    const heartbeats: Row = {};
    for (const row of seen) {
      const at = Number(row.last_seen) || 0;
      heartbeats[row.name] = at ? { at: new Date(at).toISOString(), online: Date.now() - at <= PIXEL_OFFICE_OFFLINE_MS } : null;
    }
    return {
      ok: true, action: 'pixelOfficeCalendarStatus', heartbeats,
      account: PIXEL_OFFICE_CALENDAR_ACCOUNT,
      connected: Boolean(stored),
      canReadCalendar: Boolean(stored) && gmailScopesAllowCalendar(stored?.scopes),
      canReadCalendarDetails: Boolean(stored) && gmailScopesAllowCalendarDetails(stored?.scopes),
      calendars: PIXEL_OFFICE_CALENDARS,
      last: (last || null) as Row | null
    };
  }

  private async pixelOfficeHeartbeat(payload: ApiPayload): Promise<ApiResult> {
    const apiKey = text(payload.serviceKey || payload.apiKey);
    const authorized = Boolean(apiKey && this.env.NAS_WATCHER_API_KEY) && await secureEqual(apiKey, this.env.NAS_WATCHER_API_KEY);
    if (!authorized) throw new Error('缺少或錯誤的服務金鑰');
    const name = text(payload.name);
    if (!PIXEL_OFFICE_NAMES.includes(name)) throw new Error('找不到這位設計師');
    const nowMs = Date.now();
    const existing = this.ctx.storage.sql.exec<{ state: string; last_seen: number }>(
      'SELECT state, last_seen FROM pixel_office_people WHERE name = ?', name
    ).toArray()[0];
    let state: Row = {};
    try { state = existing ? JSON.parse(existing.state) as Row : {}; } catch { state = {}; }
    const lastSeen = Number(existing?.last_seen) || 0;
    const wasOnline = lastSeen > 0 && nowMs - lastSeen <= PIXEL_OFFICE_OFFLINE_MS;
    const current = text(state.status) || 'present';
    const idleSeconds = Number(payload.idleSeconds);
    const desired = pixelOfficeWorkStatus(nowMs, Number.isFinite(idleSeconds) ? idleSeconds : undefined);
    // 「連續在電腦前多久」的起點。剛開機／剛醒來一律重新計時，否則關機前留下的舊起點會讓下面的
    // 判定在第一次心跳就成立。
    if (!wasOnline) delete state.activeSince;
    if (pixelOfficeAtDesk(payload.idleSeconds)) { if (!Number(state.activeSince)) state.activeSince = nowMs; }
    else delete state.activeSince;
    let next = current;
    let source = text(state.statusSource);
    // 手動指定只在同一個時段內有效：時間規則一換班（白天↔晚上↔假日，不含用餐／廁所這種同一時段內的
    // 來回）就交還給自動。沒有記錄過時段的舊資料一律視為過期，這樣升級之後不會有人卡在舊狀態。
    // 只適用於電腦判斷得出來的狀態；出國／公出電腦看不出來，手動指定了就維持到關機為止。
    const manualExpired = source === 'manual' && PIXEL_OFFICE_AUTO_STATUSES.includes(current)
      && nowMs - (Number(state.statusAt) || 0) >= PIXEL_OFFICE_MANUAL_HOLD_MS;   // 手動指定維持到兩小時沒再改狀態（不管時段、假日）
    // 開會／休假期間電腦有心跳，不要被「剛開機」改成在座——下一分鐘行事曆同步又會改回去，畫面會來回跳。
    const inCalendarEvent = ['meeting', 'leave'].includes(current) && source === 'calendar';
    // 人就在電腦前敲鍵盤，卻還掛著公出／會議／用餐：收回成在座（使用者 2026-09-23 要求）。
    // 不管是自己點的還是行事曆設的都收——會議排到了但人沒去、或是提早散會回座位，都屬於這一類。
    const inRoomMeeting = current === 'meeting' && source === 'calendar' && Boolean(text(state.meetingRoom));
    // 訂了會議室的會議也一樣：人連續在電腦前就是提早散會了（2026-10-28），收回成在座，並記下這場會議的結束時間，
    // 行事曆同步在那之前不要再把他設回會議。
    const returned = PIXEL_OFFICE_RETURN_STATUSES.includes(current)
      && pixelOfficeBackAtDesk(state, nowMs, nowMs);
    if (returned && inRoomMeeting) { state.deskReleasedEnd = Number(state.meetingEnd) || nowMs + 30 * 60_000; delete state.meetingEnd; }
    if (!wasOnline && !inCalendarEvent) {
      next = desired;
      source = 'auto';
    } else if (returned) {
      next = desired;
      source = 'auto';
    } else if (!inCalendarEvent && (manualExpired || (PIXEL_OFFICE_AUTO_STATUSES.includes(current) && source !== 'manual'))) {
      next = desired;
      if (manualExpired) source = 'auto';
    }
    // 行事曆會議進行中，人先回到電腦前（會議被收回、deskReleasedEnd 記著結束時間），之後電腦閒置離開座位：
    // 還在會議時間內，應該是「會議」而不是「廁所」（2026-11-05 Noise 回報）。
    if (next === 'toilet' && Number(state.deskReleasedEnd) > nowMs) {
      next = 'meeting'; source = 'calendar'; state.meetingEnd = Number(state.deskReleasedEnd); delete state.deskReleasedEnd;
    }
    const changed = next !== current || source !== text(state.statusSource) || !existing;
    if (changed) {
      state.status = next;
      state.statusSource = source || 'auto';
      state.statusAt = nowMs;
    }
    if (!changed) {
      // 狀態沒變：更新最後心跳時間與 activeSince（「連續在電腦前多久」要能跨心跳累積），
      // 但不動 updated_at——這兩個值遊戲端看不到，不需要驚動其他人的畫面。
      this.ctx.storage.sql.exec('UPDATE pixel_office_people SET state = ?, last_seen = ? WHERE name = ?', JSON.stringify(state), nowMs, name);
    } else {
      const version = Math.max(nowMs, this.pixelOfficeVersion() + 1);
      if (existing) this.ctx.storage.sql.exec('UPDATE pixel_office_people SET state = ?, last_seen = ?, updated_at = ? WHERE name = ?', JSON.stringify(state), nowMs, version, name);
      else this.ctx.storage.sql.exec('INSERT INTO pixel_office_people(name, state, photo, photo_version, updated_at, last_seen) VALUES (?, ?, ?, ?, ?, ?)', name, JSON.stringify(state), '', 0, version, nowMs);
    }
    return { ok: true, action: 'pixelOfficeHeartbeat', name, status: next, changed };
  }

  /** 元宇宙場景（全員共用，管理者在角色頁面切換）：auto＝依日期（PLAZA_SCENE_DATES），其他＝固定那一種。沒設定過＝auto。 */
  private pixelOfficeSceneMode(): string {
    const row = this.ctx.storage.sql.exec<{ value: string }>('SELECT value FROM pixel_office_settings WHERE key = ?', 'plazaScene').toArray()[0];
    return row && PLAZA_SCENE_MODES.includes(row.value) ? row.value : 'auto';
  }
  /** 給前端的場景欄位；xmas 是舊版頁面還在讀的布林值。 */
  private pixelOfficeSceneFields(now: number): { scene: string; sceneMode: string; xmas: boolean; nyFirst: string } {
    const sceneMode = this.pixelOfficeSceneMode(), scene = plazaSceneAt(sceneMode, now);
    return { scene, sceneMode, xmas: scene === 'xmas', nyFirst: scene === 'nye' && now < NY_FIRST_UNTIL ? this.pixelOfficeNyFirst() : '' };
  }
  /** 2027 年第一個進元宇宙的人（元旦當天頭上有小皇冠）。 */
  private pixelOfficeNyFirst(): string {
    return this.ctx.storage.sql.exec<{ value: string }>('SELECT value FROM pixel_office_settings WHERE key = ?', 'nyFirst2027').toArray()[0]?.value || '';
  }
  private setPixelOfficeScene(mode: string): void {
    const version = Math.max(Date.now(), this.pixelOfficeVersion() + 1);
    this.ctx.storage.sql.exec('INSERT INTO pixel_office_settings(key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at', 'plazaScene', mode, version);
    this.pixelVersionMemo = null;
  }
  /** 元宇宙的離職同仁名單（顯示成玻璃材質）；沒設定過時預設為已知的離職者。 */
  private pixelOfficeLeft(): string[] {
    const row = this.ctx.storage.sql.exec<{ value: string }>('SELECT value FROM pixel_office_settings WHERE key = ?', 'leftPeople').toArray()[0];
    if (!row) return ['邱品豪'];
    try { const list = JSON.parse(row.value) as unknown; return Array.isArray(list) ? list.map(String) : []; } catch { return []; }
  }
  private pixelOfficeState(payload: ApiPayload): ApiResult {
    this.pixelOfficeApplyOffline(Date.now());
    const version = this.pixelOfficeVersion();
    // 全員共用的貓（歸屬感、貓碗）與伺服器時間：每個人（含訪客）每次輪詢都帶回，貓的行程才會在每個人畫面上一致（不依賴各人本機存檔與電腦時鐘）
    const catOfficeOf = (key: string) => { let o: Row = {}; try { const row = this.ctx.storage.sql.exec<{ value: string }>('SELECT value FROM pixel_office_settings WHERE key = ?', key).toArray()[0]; o = asRow(JSON.parse(row?.value || '{}')); } catch { o = {}; } return { belong: pixelPetDecay(Math.max(0, Math.floor(Number(o.belong) || 0)), Math.floor(Number(o.careAt) || 0), Date.now(), PIXEL_PET_BELONG_DECAY), bowlAt: Math.floor(Number(o.bowlAt) || 0), waterAt: Math.floor(Number(o.waterAt) || 0), ...pixelPetExtra(o), act: this.pixelOfficeCatAct(o.act) }; };
    const office = catOfficeOf('cat:office'), office2 = catOfficeOf('cat2:office'), dog1Office = catOfficeOf('dog1:office'), dog2Office = catOfficeOf('dog2:office');
    if (Number(payload.since) === version && version > 0) return { ok: true, action: 'pixelOfficeState', version, unchanged: true, workday: pixelOfficeIsWorkday(Date.now()), streakCal: pixelOfficeStreakCalendar(Date.now()), serverNow: Date.now(), ...this.pixelOfficeSceneFields(Date.now()), left: this.pixelOfficeLeft(), catOffice: office, cat2Office: office2, dog1Office, dog2Office };   // 國定假日要在不換版本時也傳到畫面
    const rows = this.ctx.storage.sql.exec<{ name: string; state: string; photo_version: number; updated_at: number }>(
      'SELECT name, state, photo_version, updated_at FROM pixel_office_people'
    ).toArray();
    const people = rows.map(row => {
      let state: Row = {};
      try { state = JSON.parse(row.state) as Row; } catch { state = {}; }
      return { name: row.name, ...state, photoVersion: Number(row.photo_version) || 0, updatedAt: Number(row.updated_at) || 0 };
    });
    // 稱號跟著狀態一起回：前端不必為了它多打一次 API，改了也會隨輪詢傳到每個人的畫面。
    const avatars: Record<string, number> = {};
    for (const row of this.ctx.storage.sql.exec<{ name: string; updated_at: number }>('SELECT name, updated_at FROM pixel_office_avatar_current').toArray()) avatars[row.name] = Number(row.updated_at) || 0;
    return { ok: true, action: 'pixelOfficeState', version, serverNow: Date.now(), ...this.pixelOfficeSceneFields(Date.now()), left: this.pixelOfficeLeft(), catOffice: office, cat2Office: office2, dog1Office, dog2Office, people, staff: this.pixelOfficeStaff().map(item => ({ seat: item.seat, name: item.name })), staffMeetings: this.pixelOfficeStaffMeetings(), funClaims: this.pixelOfficeFunClaims(), levels: this.pixelOfficeLevelTitlesResult(), stories: this.pixelOfficeActiveStories(), avatars, hours: { dayStart: pixelHours.dayStart, workEnd: pixelHours.workEnd, overtimeStart: pixelHours.overtimeStart, force: pixelForceNow(Date.now()) }, workday: pixelOfficeIsWorkday(Date.now()), streakCal: pixelOfficeStreakCalendar(Date.now()) };
  }

  /** 辦公室小樂趣（便便、驚喜道具、遺落物、投影機）的「已被處理」紀錄：所有人共用。
   *  內容由前端依時段亂數決定（每個人算出來都一樣），這裡只記誰先沖了馬桶、撿走了道具、開關了投影機。存 pixel_office_settings.funClaims，變動會更新時間戳讓所有人的輪詢拿到。 */
  private pixelOfficeFunClaims(): Record<string, [number, number]> {
    const row = this.ctx.storage.sql.exec<{ value: string }>('SELECT value FROM pixel_office_settings WHERE key = ?', 'funClaims').toArray()[0];
    try { const m = JSON.parse(row?.value || '{}'); return m && typeof m === 'object' ? m : {}; } catch { return {}; }
  }

  /** 3D 辦公室的個人進度（撿到的圖鑑、撿東西／遺落物／沖馬桶次數，等級由此算出）：換電腦、換瀏覽器也在。
   *  op:'get' 讀取；op:'save' 與雲端合併後存回（圖鑑取聯集、次數取較大值，所以不會被舊裝置蓋掉）。存 pixel_office_settings 的 progress:<名字>，不寫 GitHub。 */
  private pixelOfficeProgress(payload: ApiPayload, snackReal: { took: number; max: number; rush: number } | null = null): ApiResult {
    const name = text(payload.name);
    if (!this.pixelOfficeKnownName(name)) return { ok: false, action: 'pixelOfficeProgress', error: '找不到這位同仁' } as ApiResult;
    const key = 'progress:' + name, sql = this.ctx.storage.sql;
    const row = sql.exec<{ value: string }>('SELECT value FROM pixel_office_settings WHERE key = ?', key).toArray()[0];
    let saved: Row = {};
    try { saved = JSON.parse(row?.value || '{}') as Row; } catch { saved = {}; }
    const ids = (list: unknown): number[] => Array.isArray(list) ? [...new Set(list.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n < 400))].sort((x, y) => x - y) : [];
    const count = (value: unknown): number => Math.max(0, Math.min(1_000_000, Math.floor(Number(value) || 0)));
    const dexOld = asRow(saved.dex), statOld = asRow(saved.stat);
    const cleanLast = (value: unknown): { x: number; z: number; at: number } | null => { const v = asRow(value), x = Number(v.x), z = Number(v.z), at = Number(v.at), now = Date.now(); return Number.isFinite(x) && Number.isFinite(z) && Number.isFinite(at) && x >= 0 && x <= 6000 && z >= -300 && z <= 2000 && at <= now + 60_000 && now - at < 7 * 86_400_000 ? { x: Math.round(x), z: Math.round(z), at: Math.round(at) } : null; };
    let last = cleanLast(saved.last);
    let dexD = ids(dexOld.d), dexN = ids(dexOld.n), stat = { flush: count(statOld.flush), found: count(statOld.found), notes: count(statOld.notes) };
    const extra: { snack?: number; pet?: number; snackMax?: number; rush?: number } = {};
    for (const key of ['snack', 'pet', 'snackMax', 'rush'] as const) { const n = count(statOld[key]); if (n) extra[key] = n; }
    // fresh：從合成遊戲解鎖、本人還沒在圖鑑看過的格子（元宇宙標紅色 NEW）
    const freshOld = asRow(saved.fresh);
    let freshD = ids(freshOld.d), freshN = ids(freshOld.n), added: number | undefined;
    if (text(payload.op) === 'save') {
      const incoming = asRow(payload.progress), dexIn = asRow(incoming.dex), statIn = asRow(incoming.stat), seenIn = asRow(incoming.seen);
      if (text(incoming.from) === 'merge') {
        const newD = ids(dexIn.d).filter(n => !dexD.includes(n)), newN = ids(dexIn.n).filter(n => !dexN.includes(n));
        freshD = ids([...freshD, ...newD]); freshN = ids([...freshN, ...newN]); added = newD.length + newN.length;
      }
      const seenD = ids(seenIn.d), seenN = ids(seenIn.n);
      freshD = freshD.filter(n => !seenD.includes(n)); freshN = freshN.filter(n => !seenN.includes(n));
      dexD = ids([...dexD, ...ids(dexIn.d)]); dexN = ids([...dexN, ...ids(dexIn.n)]);
      stat = { flush: Math.max(stat.flush, count(statIn.flush)), found: Math.max(stat.found, count(statIn.found)), notes: Math.max(stat.notes, count(statIn.notes)) };
      // 吃零食、貓狗互動次數：只用在排行榜與稱號，不算進等級；0 就不寫
      for (const key of ['snack', 'pet', 'snackMax', 'rush'] as const) { const n = Math.max(count(statOld[key]), count(statIn[key])); if (n) extra[key] = n; }
      if (snackReal) pixelSnackFromServer(extra, snackReal);   // 零食三項以冰箱紀錄為準（瀏覽器回報的可被灌水）
      const lastIn = cleanLast(incoming.last); if (lastIn && (!last || lastIn.at > last.at)) last = lastIn;   // 最後停留的位置：取較新的（一天內有效由前端判斷）
      sql.exec('INSERT INTO pixel_office_settings(key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at', key, JSON.stringify({ dex: { d: dexD, n: dexN }, stat: { ...stat, ...extra }, last, fresh: { d: freshD, n: freshN } }), Date.now());
    }
    if (snackReal) pixelSnackFromServer(extra, snackReal);
    const fresh = freshD.length || freshN.length ? { fresh: { d: freshD, n: freshN } } : {};
    return { ok: true, action: 'pixelOfficeProgress', progress: { dex: { d: dexD, n: dexN }, stat: { ...stat, ...extra }, last, ...fresh, ...(snackReal ? { snackSync: true } : {}) }, ...(added === undefined ? {} : { added }) } as ApiResult;
  }

  /* ---------- 元宇宙等級里程碑與排行榜 ----------
   *  每升 10 級發 5 點平台幣。次數是瀏覽器回報的，所以另記一份「認列次數」：第一次以伺服器原本存的次數認列（舊等級全部補發），
   *  之後每天最多多認列 PIXEL_LEVEL_DAILY_CAP 次，超過的留到之後幾天；帳本以 lvpay:<名字>:<等級> 為 ref，同一個里程碑只發一次。 */
  private pixelLevelRecord(name: string): { credit: number; paid: number; day: string; today: number; week: string; weekN: number; wDay: string; wToday: number; wWeek: string; wN: number } | null {
    const row = this.ctx.storage.sql.exec<{ value: string }>('SELECT value FROM pixel_office_settings WHERE key = ?', 'levelpay:' + name).toArray()[0];
    if (!row) return null;
    try { const v = asRow(JSON.parse(row.value)); return { credit: Number(v.credit) || 0, paid: Number(v.paid) || 0, day: text(v.day), today: Number(v.today) || 0, week: text(v.week), weekN: Number(v.weekN) || 0, wDay: text(v.wDay), wToday: Number(v.wToday) || 0, wWeek: text(v.wWeek), wN: Number(v.wN) || 0 }; } catch { return null; }
  }

  private pixelLevelSave(name: string, record: object): void {
    this.ctx.storage.sql.exec('INSERT INTO pixel_office_settings(key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at', 'levelpay:' + name, JSON.stringify(record), Date.now());
  }

  private pixelStoredTotal(name: string): number {
    const row = this.ctx.storage.sql.exec<{ value: string }>('SELECT value FROM pixel_office_settings WHERE key = ?', 'progress:' + name).toArray()[0];
    try { const stat = asRow(asRow(JSON.parse(row?.value || '{}')).stat); return (Number(stat.found) || 0) + (Number(stat.notes) || 0) + (Number(stat.flush) || 0); } catch { return 0; }
  }

  /** 進度存取之後呼叫：before 是這次寫入「之前」伺服器上的次數。回傳這次發出的平台幣點數。 */
  private async pixelLevelReward(name: string, before: number): Promise<number> {
    const now = Date.now(), day = taipeiClock(now).date, week = pixelWeekStart(now);
    const old = this.pixelLevelRecord(name);
    const record = old || { credit: before, paid: 0, day, today: 0, week, weekN: 0, wDay: day, wToday: 0, wWeek: week, wN: 0 };
    if (record.day !== day) { record.day = day; record.today = 0; }
    if (record.week !== week) { record.week = week; record.weekN = 0; }
    if (record.wDay !== day) { record.wDay = day; record.wToday = 0; }
    if (record.wWeek !== week) { record.wWeek = week; record.wN = 0; }
    const after = this.pixelStoredTotal(name);
    const add = Math.max(0, Math.min(after - record.credit, PIXEL_LEVEL_DAILY_CAP - record.today));
    record.credit += add; record.today += add; record.weekN += add;
    // 排行榜「本週」：只算這次存檔真的新增的次數（每天最多 PIXEL_LEVEL_DAILY_CAP），不算補發等級時消化的舊存量
    //（舊做法把舊存量每天認列 100 次也算進本週，存量多的人每天開頁面就固定 +100，看起來像卡在 100 次）
    const wAdd = !old && before === 0 ? 0 : Math.max(0, Math.min(after - before, PIXEL_LEVEL_DAILY_CAP - record.wToday));   // 第一次建檔（整包舊紀錄搬上雲端）不算本週
    record.wToday += wAdd; record.wN += wAdd;
    this.pixelLevelSave(name, record);
    const reached = Math.floor(pixelLevelOf(name, record.credit) / PIXEL_LEVEL_STEP);
    if (reached <= record.paid) return 0;
    try {
      const database = (await this.snapshot()).database;
      if (!this.isCoinHolder(database, name)) return 0;
      const sql = this.ctx.storage.sql;
      const inputs: Array<{ kind: CoinKind; holder: string; amount: number; ref: string; memo: string; actor: string }> = [];
      for (let k = 1; k <= reached; k++) {
        const level = k * PIXEL_LEVEL_STEP, ref = `lvpay:${name}:${level}`;
        if (!sql.exec('SELECT 1 FROM coin_ledger WHERE kind = ? AND ref = ?', 'earn', ref).toArray().length) inputs.push({ kind: 'earn', holder: name, amount: coinsToTenths(PIXEL_LEVEL_COINS), ref, memo: `元宇宙升到 Lv.${level} 里程碑獎勵`, actor: 'system' });
      }
      if (inputs.length) await this.coinAppend(inputs);
      const latest = this.pixelLevelRecord(name) || record;
      this.pixelLevelSave(name, { ...latest, paid: Math.max(latest.paid, reached) });
      return inputs.length * PIXEL_LEVEL_COINS;
    } catch { return 0; }   // 發放失敗（例如同一時間重複送出）：下次存進度再補
  }

  /** 冰箱實際拿取次數（另一個 Durable Object 的伺服器紀錄）；讀不到回 null，呼叫端退回原本存的數字。 */
  private async pixelFridgeTotals(): Promise<Record<string, { took: number; max: number; rush: number }> | null> {
    try {
      const board = this.env.MINIGAME_BOARD?.getByName('primary', { locationHint: 'apac' }) as unknown as { fridgeTotals(since: string): Promise<Record<string, { took: number; max: number; rush: number }>> } | undefined;
      return board ? await board.fridgeTotals(PIXEL_SNACK_SINCE) : null;
    } catch { return null; }
  }

  /** 排行榜（公開讀取，只有名字與遊戲數字）：等級、圖鑑、連續上線天數、本週新增次數。隱藏人物不列。
   *  零食次數以冰箱的伺服器紀錄為準（fridge 傳 null 時退回瀏覽器回報的數字）。 */
  private pixelOfficeLeaderboard(hidden: string[], fridge: Record<string, { took: number; max: number; rush: number }> | null = null): ApiResult {
    const sql = this.ctx.storage.sql, week = pixelWeekStart(Date.now()), prev = pixelOfficeStreakCalendar(Date.now()).prev;
    const states = new Map<string, Row>();
    for (const row of sql.exec<{ name: string; state: string }>('SELECT name, state FROM pixel_office_people').toArray()) { try { states.set(row.name, asRow(JSON.parse(row.state))); } catch { /* 略過壞資料 */ } }
    const rows: Row[] = [];
    for (const item of sql.exec<{ key: string; value: string }>("SELECT key, value FROM pixel_office_settings WHERE key LIKE 'progress:%'").toArray()) {
      const name = item.key.slice('progress:'.length);
      if (!this.pixelOfficeKnownName(name) || hidden.includes(name)) continue;
      let saved: Row = {};
      try { saved = asRow(JSON.parse(item.value)); } catch { continue; }
      const stat = asRow(saved.stat), dex = asRow(saved.dex), state = states.get(name) || {}, record = this.pixelLevelRecord(name);
      const total = (Number(stat.found) || 0) + (Number(stat.notes) || 0) + (Number(stat.flush) || 0);
      const streakAt = text(state.streakAt).replace(/-/g, ''), stale = streakAt !== '' && streakAt < prev.replace(/-/g, '');   // 上一個上班日起都沒上線：連續天數已經斷了（日期格式統一成 YYYYMMDD 再比）
      rows.push({
        name, lv: pixelLevelOf(name, total), total, dex: (Array.isArray(dex.d) ? dex.d.length : 0) + (Array.isArray(dex.n) ? dex.n.length : 0),
        snack: fridge ? fridge[name]?.took || 0 : Number(stat.snack) || 0, pet: Number(stat.pet) || 0,
        streak: stale ? 0 : Number(state.streak) || 0, week: record && record.wWeek === week ? record.wN : 0, title: text(state.title)
      });
    }
    return { ok: true, action: 'pixelOfficeLeaderboard', weekStart: week, rows } as ApiResult;
  }

  /** 翻身記一個人的闖關紀錄。還沒送過成績、但雲端已有存檔的人（剛進來的新同事）用存檔推算；都沒有就是 null。 */
  private officeMergeRankOf(name: string): { done: number; xp: number; level: number; progress: number; at: number } | null {
    const json = (key: string): Row | null => {
      const row = this.ctx.storage.sql.exec<{ value: string }>('SELECT value FROM pixel_office_settings WHERE key = ?', key).toArray()[0];
      if (!row) return null;
      try { return asRow(JSON.parse(row.value)); } catch { return null; }
    };
    const v = json('merge:' + name);
    if (v && Number(v.level)) return { done: Number(v.done) || 0, xp: Number(v.xp) || 0, level: Number(v.level), progress: Number(v.progress) || 0, at: Number(v.at) || 0 };
    // 舊紀錄沒有關卡，或還沒有紀錄：用雲端存檔的章節推算（過加班挑戰以前，關卡＝章節＋1）
    const saved = json('merge-save:' + name);
    if (!v && !saved?.state) return null;
    const state = asRow(saved?.state), from = v || state;
    return { done: Number(from.done) || 0, xp: Number(from.xp) || 0, level: (Number(state.chapter) || 0) + 1, progress: Number(v?.progress) || 0, at: Number(v?.at) || Number(state.savedAt) || 0 };
  }

  /** 合成遊戲「辦公室翻身記」闖關榜：每人存關卡、本關進度、完成訂單數與經驗值，只往前記（舊裝置或重新開始不會蓋掉最佳紀錄）。
   *  op:'list' 讀全部；op:'save' 記一筆並回傳全部。存 pixel_office_settings 的 merge:<名字>，不寫 GitHub。與其他元宇宙寫入一樣不驗證身分。 */
  private officeMergeRank(payload: ApiPayload, staff: string[] = [], hidden: string[] = []): ApiResult {
    const sql = this.ctx.storage.sql;
    const read = (name: string) => this.officeMergeRankOf(name);
    if (text(payload.op) === 'save') {
      const name = text(payload.name), done = Number(payload.done), xp = Number(payload.xp);
      const level = Number(payload.level ?? 0), progress = Number(payload.progress ?? 0);
      if (!OFFICE_MERGE_NAMES.includes(name) && !staff.includes(name)) return { ok: false, action: 'officeMergeRank', error: '找不到這位同仁' } as ApiResult;
      const whole = (value: number, max: number) => Number.isInteger(value) && value >= 0 && value <= max;
      if (!whole(done, 100_000) || !whole(xp, 10_000_000) || !whole(level, 10_000) || !whole(progress, 100)) return { ok: false, action: 'officeMergeRank', error: '進度格式不正確' } as ApiResult;
      const old = read(name);
      // 關卡與本關進度成對比較：比較前面才換掉
      const further = !old || level > old.level || (level === old.level && progress > old.progress);
      const next = { done: Math.max(done, old?.done ?? 0), xp: Math.max(xp, old?.xp ?? 0), level: further && level ? level : old?.level ?? 1, progress: further ? progress : old?.progress ?? 0 };
      if (!old || next.done !== old.done || next.xp !== old.xp || next.level !== old.level || next.progress !== old.progress) {
        const at = Date.now();
        sql.exec('INSERT INTO pixel_office_settings(key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at', 'merge:' + name, JSON.stringify({ ...next, at }), at);
      }
    }
    const ranks: Record<string, NonNullable<ReturnType<typeof read>>> = {};
    for (const name of this.officeMergeNames()) { if (hidden.includes(name) && !OFFICE_MERGE_NAMES.includes(name)) continue; const v = read(name); if (v) ranks[name] = v; }
    return { ok: true, action: 'officeMergeRank', ranks, left: this.pixelOfficeLeft() } as ApiResult;
  }

  /* ---------- 合成遊戲「辦公室翻身記」的能量：元宇宙撿道具回饋、平台幣兌換。存 pixel_office_settings 的 merge-energy:<名字>。
     能量先記在 pending，遊戲領取（claim）後才加進它自己的存檔；同一個領取編號重送會拿到同一個數字，不會重複加也不會遺失。 ---------- */
  private officeMergeName(database: DatabaseSnapshot, session: SessionRecord | null): string {
    if (!session) return '';
    const row = settingsRow(database, session.account || session.user);
    const labels = [row?.['名字'], row?.['顯示名'], session.user, text(session.account).split('@')[0]].map(value => text(value).toLowerCase()).filter(Boolean);
    const known = OFFICE_MERGE_NAMES.find(name => labels.includes(name.toLowerCase()));
    if (known) return known;
    // 名單以外的同仁（新同事）：用設定表的名字，不必每次加人都改程式
    return text(row?.['名字']);
  }

  /** 翻身記的所有玩家：固定名單，加上已經有進度或雲端存檔的新同事；離職同仁不列（進度仍留在資料庫，取消離職就會回來） */
  private officeMergeNames(): string[] {
    const rows = this.ctx.storage.sql.exec<{ key: string }>("SELECT key FROM pixel_office_settings WHERE key LIKE 'merge:%' OR key LIKE 'merge-save:%'").toArray();
    const left = this.pixelOfficeLeft();
    return [...new Set([...OFFICE_MERGE_NAMES, ...rows.map(row => row.key.slice(row.key.indexOf(':') + 1)).filter(Boolean)])].filter(name => !left.includes(name));
  }

  private officeMergeEnergyRead(name: string): { pending: number; claims: Array<[string, number]>; bought: string[]; day: string; picked: number } {
    const row = this.ctx.storage.sql.exec<{ value: string }>('SELECT value FROM pixel_office_settings WHERE key = ?', 'merge-energy:' + name).toArray()[0];
    let v: Row = {};
    try { v = asRow(JSON.parse(row?.value || '{}')); } catch { v = {}; }
    return { pending: Math.max(0, Math.floor(Number(v.pending) || 0)), claims: Array.isArray(v.claims) ? v.claims as Array<[string, number]> : [], bought: Array.isArray(v.bought) ? v.bought.map(String) : [], day: text(v.day), picked: Math.max(0, Math.floor(Number(v.picked) || 0)) };
  }

  private officeMergeEnergyWrite(name: string, value: object): void {
    this.ctx.storage.sql.exec('INSERT INTO pixel_office_settings(key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at', 'merge-energy:' + name, JSON.stringify(value), Date.now());
  }

  /** 撿到一個地上道具、清掉一坨大便 → 回饋能量（點數見 OFFICE_MERGE_FUN_ENERGY）。每天有上限，擋掉直接打 API 灌點。回傳實際給的點數。 */
  private officeMergePickup(name: string, points: number): number {
    const record = this.officeMergeEnergyRead(name);
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date());
    if (record.day !== day) { record.day = day; record.picked = 0; }
    const got = Math.min(points, OFFICE_MERGE_PICKUPS_PER_DAY - record.picked);
    if (got <= 0) return 0;
    record.picked += got; record.pending += got;
    this.officeMergeEnergyWrite(name, record);
    return got;
  }

  /** op:'status' 查名字、平台幣餘額；op:'claim'（claimId）領取累積的能量；op:'buy'（requestId）用平台幣兌換能量，item:'cool' 則是解除冷卻（只扣款，效果由遊戲套用）。一律要登入。 */
  private async officeMergeEnergy(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireSession(session);
    const name = this.officeMergeName(database, current);
    if (!name) throw new Error('這個帳號沒有對應的遊戲人物');
    const holder = this.coinHolderName(database, current);
    const op = text(payload.op), uuid = /^[0-9a-f-]{36}$/;
    let claimed = 0;
    if (op === 'claim') {
      const id = text(payload.claimId);
      if (!uuid.test(id)) throw new Error('缺少領取編號');
      const record = this.officeMergeEnergyRead(name);
      const done = record.claims.find(item => item[0] === id);
      if (done) claimed = done[1];
      else if (record.pending > 0) {
        claimed = record.pending; record.pending = 0;
        record.claims = [...record.claims, [id, claimed] as [string, number]].slice(-20);
        this.officeMergeEnergyWrite(name, record);
      }
    } else if (op === 'buy') {
      const id = text(payload.requestId);
      if (!uuid.test(id)) throw new Error('缺少兌換編號');
      if (!holder) throw new Error('這個帳號沒有平台幣');
      const cool = text(payload.item) === 'cool';
      const price = cool ? OFFICE_MERGE_COOL_PRICE : OFFICE_MERGE_ENERGY_PRICE;
      const ref = cool ? `merge:cool:${id}` : `merge:${id}`, cost = price * COIN_TENTHS;
      let entry = this.ctx.storage.sql.exec<CoinEntry>('SELECT * FROM coin_ledger WHERE kind = ? AND ref = ?', 'merge_energy', ref).toArray()[0];
      if (entry && entry.holder !== holder) throw new Error('兌換編號重複');
      if (!entry) {
        [entry] = await this.coinAppend([{ kind: 'merge_energy', holder, amount: -cost, ref, memo: cool ? '翻身記解除產生器冷卻' : `翻身記兌換能量 ${OFFICE_MERGE_ENERGY_AMOUNT} 點`, actor: current.account }], () => {
          const balance = this.coinBalance(holder);
          if (balance < cost) throw new Error(`平台幣不足：目前 ${tenthsToCoins(balance)} 點，兌換需要 ${price} 點`);
        });
      }
      const record = this.officeMergeEnergyRead(name);
      if (!cool && !record.bought.includes(id)) {
        record.pending += OFFICE_MERGE_ENERGY_AMOUNT;
        record.bought = [...record.bought, id].slice(-200);
        this.officeMergeEnergyWrite(name, record);
      }
    } else if (op !== 'status') throw new Error('不支援的操作');
    return { ok: true, action: 'officeMergeEnergy', name, claimed, pending: this.officeMergeEnergyRead(name).pending, wallet: Boolean(holder), balance: holder ? tenthsToCoins(this.coinBalance(holder)) : 0, price: OFFICE_MERGE_ENERGY_PRICE, amount: OFFICE_MERGE_ENERGY_AMOUNT, coolPrice: OFFICE_MERGE_COOL_PRICE } as ApiResult;
  }

  /** 「辦公室翻身記」30 分鐘消除冷卻券：同事之間互送。要登入。每天（台北換日）對每位同事最多送 1 張，可同時送給不同人；收到的券每張保存 7 天，過期作廢。
   *  op:'status' 查持有；op:'send'（to）送給別人；op:'use'（useId）用掉一張（先用快到期的），op:'seen' 標記新券已看過（小幫手紅圈數字歸零），同一個 useId 重送不會再扣。
   *  存 pixel_office_settings 的 merge-ticket:<名字>（持有）與 merge-ticket-day:<名字>（今天送過的對象），讀寫之間沒有 await，不會重複送。 */
  private officeMergeTicket(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): ApiResult {
    const current = this.requireSession(session);
    const name = this.officeMergeName(database, current);
    if (!name) throw new Error('這個帳號沒有對應的遊戲人物');
    const sql = this.ctx.storage.sql, now = Date.now();
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date(now));
    const read = (key: string): Row => {
      const row = sql.exec<{ value: string }>('SELECT value FROM pixel_office_settings WHERE key = ?', key).toArray()[0];
      try { return asRow(JSON.parse(row?.value || '{}')); } catch { return {}; }
    };
    const write = (key: string, value: object) => sql.exec('INSERT INTO pixel_office_settings(key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at', key, JSON.stringify(value), now);
    type Ticket = { id: string; from: string; exp: number };
    const held = (who: string): { list: Ticket[]; used: string[]; seen: number } => {
      const v = read('merge-ticket:' + who);
      const list = (Array.isArray(v.list) ? v.list as Ticket[] : []).filter(t => t && Number(t.exp) > now).sort((a, b) => a.exp - b.exp);
      return { list, used: Array.isArray(v.used) ? v.used.map(String) : [], seen: Math.max(0, Number(v.seen) || 0) };
    };
    const sentToday = (): string[] => { const v = read('merge-ticket-day:' + name); return text(v.day) === day && Array.isArray(v.to) ? v.to.map(String) : []; };
    const op = text(payload.op);
    let used = false;
    if (op === 'send') {
      const to = text(payload.to);
      if (!this.officeMergeNames().includes(to)) throw new Error('找不到這位同仁');
      if (to === name) throw new Error('不能送給自己');
      if (sentToday().includes(to)) throw new Error(`今天已經送過 ${to} 了，明天再送吧`);
      const target = held(to);
      if (target.list.length >= OFFICE_MERGE_TICKET_CAP) throw new Error('對方持有的券太多了');
      target.list.push({ id: crypto.randomUUID(), from: name, exp: now + OFFICE_MERGE_TICKET_MS });
      write('merge-ticket:' + to, target);
      write('merge-ticket-day:' + name, { day, to: [...sentToday(), to] });
    } else if (op === 'use') {
      const id = text(payload.useId);
      if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error('缺少使用編號');
      const mine = held(name);
      if (!mine.used.includes(id)) {
        if (!mine.list.length) throw new Error('沒有可用的冷卻券');
        mine.list.shift();
        mine.used = [...mine.used, id].slice(-20);
        write('merge-ticket:' + name, mine);
      }
      used = true;
    } else if (op === 'seen') {
      const mine = held(name);
      mine.seen = now;
      write('merge-ticket:' + name, mine);
    } else if (op !== 'status') throw new Error('不支援的操作');
    const mine = held(name);
    // 還沒「看過」的新券（收到的時間 ＝ 到期時間 − 7 天）：小幫手用它顯示紅圈數字
    const fresh = mine.list.filter(t => t.exp - OFFICE_MERGE_TICKET_MS > mine.seen);
    return { ok: true, action: 'officeMergeTicket', name, used, count: mine.list.length, fresh: fresh.length, freshFrom: [...new Set(fresh.map(t => t.from))], next: mine.list[0]?.exp ?? 0, sentTo: sentToday(), minutes: OFFICE_MERGE_TICKET_MINUTES } as ApiResult;
  }

  // 只傳回展示欄位。每日紀錄以拜訪者為單位，週榜及能量在同一交易更新。
  private officeMergeVisit(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): ApiResult {
    const name = this.officeMergeName(database, this.requireSession(session));
    const op = text(payload.op), to = text(payload.to);
    if (!name || text(payload.viewer) !== name) throw new Error('請重新登入自己的帳號');
    if (!['status', 'visit', 'like'].includes(op)) throw new Error('不支援的操作');
    const now = Date.now(), day = Math.floor((now + 28800000) / 86400000), week = Math.floor((day - 4) / 7);
    const storage = this.ctx.storage, sql = storage.sql;
    const read = (key: string) => {
      const row = sql.exec<{value:string}>('SELECT value FROM pixel_office_settings WHERE key = ?', key).toArray()[0];
      return asRow(JSON.parse(row?.value || '{}'));
    };
    const write = (key: string, data: object) => sql.exec('INSERT INTO pixel_office_settings(key,value,updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at', key, JSON.stringify(data), now);
    return storage.transactionSync(() => {
      const log = read('merge-visits');
      const today = log.day === day ? asRow(log.today) : {};
      const scores = log.week === week ? asRow(log.scores) : {};
      const mine = asRow(today[name]);
      const visits = asRow(mine.visits), likes = asRow(mine.likes);
      let bonus = 0, room = null;
      if (op !== 'status') {
        if (to === name || !this.officeMergeNames().includes(to) || !this.officeMergeRankOf(to)) throw new Error('請選擇已上榜的其他同事');
        const s = asRow(read('merge-save:' + to).state), d = asRow(s.desk);
        const display = Array.isArray(d.display) ? d.display.filter(k => typeof k === 'string' && /^[stimdw][1-9]$/.test(k)).slice(0,54) : [];
        const tabletop = payload.gallery === 12;
        const modern = payload.gallery === 11 || tabletop;
        const earned = modern ? badges(s).map(entry => !!entry[2]) : [true, Number(s.done)>=100, Array.isArray(s.lines) && s.lines.length===6, Number(d.passed)>=5, Number(d.weeks)>=4, display.length>=8, Number(s.chapter)>=150, [11,13,17,19,8,9].some(i => !!asRow(s.seen)['x'+i])];
        const theme = Number(d.theme);
        room = { ...(tabletop ? { desktop:safeDesk(d.desktop), seat:seatOf(d), pad:padOf(d) } : {}), ...(modern ? { layout:safeLayout(d.layout,display) } : {}), owner:to, theme: [1,2,3,4].includes(theme) ? theme : 0, show: display.includes(d.show) ? d.show : 's1', display, earned, title: earned[Number(d.title)] ? Number(d.title) : earned.lastIndexOf(true) };
        if (op === 'visit' && !visits[to]) {
          if (Object.keys(visits).length < 5) {
            const energy = this.officeMergeEnergyRead(name);
            bonus = 2; energy.pending += bonus;
            this.officeMergeEnergyWrite(name,energy);
          }
          visits[to] = now;
        }
        if (op === 'like' && !likes[to]) {
          if (!visits[to]) throw new Error('請先參觀辦公室');
          likes[to] = true;
          scores[to] = (Number(scores[to]) || 0) + 1;
        }
        today[name] = { visits, likes };
        write('merge-visits', { day, week, today, scores });
      }
      const visitors = this.officeMergeNames().map(who => ({who, at:Number(asRow(asRow(today[who]).visits)[name]) || 0})).filter(v => v.at).sort((a,b)=>b.at-a.at);
      const board = this.officeMergeNames().map(who => ({who, count:Number(scores[who]) || 0})).filter(v=>v.count).sort((a,b)=>b.count-a.count);
      return {ok:true, action:'officeMergeVisit', name, room, bonus, visited:Object.keys(visits), liked:Object.keys(likes), visitors, board} as ApiResult;
    });
  }

  /** 「辦公室翻身記」雲端存檔：整份遊戲進度，換裝置接著玩。要登入，只能讀寫自己的。存 pixel_office_settings 的 merge-save:<名字>，不寫 GitHub。
   *  op:'load' 讀取；op:'save' 帶 baseRev（上次同步到的版本）。版本對不上代表別台裝置存過了：不覆蓋，回傳雲端那份讓遊戲決定。 */
  private officeMergeSave(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): ApiResult {
    const current = this.requireSession(session);
    const name = this.officeMergeName(database, current);
    if (!name) throw new Error('這個帳號沒有對應的遊戲人物');
    const key = 'merge-save:' + name, sql = this.ctx.storage.sql;
    // 讀與寫之間沒有 await，兩台裝置同時存也不會互相蓋掉
    const row = sql.exec<{ value: string }>('SELECT value FROM pixel_office_settings WHERE key = ?', key).toArray()[0];
    let saved: Row = {};
    try { saved = asRow(JSON.parse(row?.value || '{}')); } catch { saved = {}; }
    const rev = Number(saved.rev) || 0;
    const stored = () => ({ ok: true, action: 'officeMergeSave', name, rev, state: saved.state ?? null, by: text(saved.by) }) as ApiResult;
    if (text(payload.op) === 'load') return stored();
    if (text(payload.op) !== 'save') throw new Error('不支援的操作');
    const state = asRow(payload.state);
    const valid = state.v === 1 && Array.isArray(state.cells) && state.cells.length === 63 && Array.isArray(state.slots) && Array.isArray(state.orders)
      && Number.isFinite(state.done) && Number.isFinite(state.xp) && Number.isFinite(state.energy) && Number.isFinite(state.savedAt);
    const json = valid ? JSON.stringify(state) : '';
    if (!valid || json.length > OFFICE_MERGE_SAVE_LIMIT) throw new Error('存檔格式不正確');
    if ((Number(asRow(saved.state).ver) || 1) > (Number(state.ver) || 1)) throw new Error('遊戲版本太舊，請重新整理頁面');
    // 同一個遊戲頁面自己的較新進度照收（手機切走時搶送的那份，版本號可能還沒更新到）
    const device = text(payload.device).slice(0, 40);
    const own = device !== '' && device === text(saved.by) && Number(state.savedAt) >= Number(asRow(saved.state).savedAt);
    if (Number(payload.baseRev) !== rev && !own) return { ...stored(), conflict: true } as ApiResult;
    sql.exec('INSERT INTO pixel_office_settings(key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at', key, JSON.stringify({ rev: rev + 1, state, by: device }), Date.now());
    return { ok: true, action: 'officeMergeSave', name, rev: rev + 1 } as ApiResult;
  }

  /** 3D 辦公室的流浪貓：辦公室歸屬感（全員共用，cat:office）與每人的信任度（cat:<名字>）。
   *  op:'get' 讀取；op:'care' 記一次有效互動（kind: feed／treat／play／company／pet），每人每天每種互動只有前幾次會增加進度（上限在 CAT_CARE）。
   *  effect:'food'／'water' 會更新共用貓碗的補充時間。不寫 GitHub；太久沒照顧信任度與歸屬感會下降（pixelPetDecay）。 */
  /** 最近一次有人和貓互動（讓其他人的畫面也播同樣動作）。只留 5 分鐘內的。 */
  private pixelOfficeCatAct(raw: unknown): { name: string; kind: string; at: number } | null {
    const a = asRow(raw), at = Math.floor(Number(a.at) || 0), kind = text(a.kind), name = text(a.name);
    return name && ['pet', 'treat', 'play', 'company', 'call', 'greet'].includes(kind) && Date.now() - at < 300_000 ? { name, kind, at } : null;
  }

  private pixelOfficeCat(payload: ApiPayload, admin = false): ApiResult {
    const name = text(payload.name), pk = ['cat2', 'dog1', 'dog2'].includes(text(payload.pet)) ? text(payload.pet) : 'cat';   // 每隻寵物用自己的鍵前綴（cat:／cat2:／dog1:／dog2:），資料完全分開
    if (text(payload.op).startsWith('name')) return this.pixelOfficeCatNaming(payload, name, pk, admin);
    if (!this.pixelOfficeKnownName(name)) return { ok: false, action: 'pixelOfficeCat', error: '找不到這位同仁' } as ApiResult;
    const sql = this.ctx.storage.sql, now = Date.now(), day = new Date(now + 8 * 3_600_000).toISOString().slice(0, 10);
    const read = (key: string): Row => { const row = sql.exec<{ value: string }>('SELECT value FROM pixel_office_settings WHERE key = ?', key).toArray()[0]; try { return asRow(JSON.parse(row?.value || '{}')); } catch { return {}; } };
    const write = (key: string, value: unknown) => sql.exec('INSERT INTO pixel_office_settings(key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at', key, JSON.stringify(value), now);
    const CAT_CARE: Record<string, { trust: number; belong: number; cap: number }> = { clean: { trust: 1, belong: 2, cap: 5 }, bath: { trust: 2, belong: 4, cap: 1 }, gift: { trust: 0, belong: 0, cap: 1 }, feed: { trust: 1, belong: 3, cap: 2 }, treat: { trust: 4, belong: 1, cap: 3 }, play: { trust: 3, belong: 1, cap: 3 }, company: { trust: 2, belong: 0, cap: 2 }, pet: { trust: 1, belong: 0, cap: 3 } };
    const meRaw = read(pk + ':' + name), officeRaw = read(pk + ':office');
    let trust = Math.max(0, Math.min(100, Math.floor(Number(meRaw.trust) || 0)));
    let daily: Record<string, number> = meRaw.day === day ? Object.fromEntries(Object.entries(asRow(meRaw.daily)).map(([k, v]) => [k, Math.max(0, Math.floor(Number(v) || 0))])) : {};
    let belong = Math.max(0, Math.min(1_000_000, Math.floor(Number(officeRaw.belong) || 0)));
    let trustAt = Math.floor(Number(meRaw.at) || 0), careAt = Math.floor(Number(officeRaw.careAt) || 0);
    trust = pixelPetDecay(trust, trustAt, now, PIXEL_PET_TRUST_DECAY); belong = pixelPetDecay(belong, careAt, now, PIXEL_PET_BELONG_DECAY);
    const storedBelong = Math.max(0, Math.floor(Number(officeRaw.belong) || 0));
    let bowlAt = Math.floor(Number(officeRaw.bowlAt) || 0), waterAt = Math.floor(Number(officeRaw.waterAt) || 0), gained = false;
    let reward: { found: number; energy: number } | null = null;
    if (text(payload.op) === 'act') {
      const kind = text(payload.kind);
      if (!['pet', 'treat', 'play', 'company', 'call', 'greet'].includes(kind)) return { ok: false, action: 'pixelOfficeCat', error: 'invalid kind' } as ApiResult;
      write(pk + ':office', { ...officeRaw, belong: storedBelong, careAt, bowlAt, waterAt, act: { name, kind, at: now } });
      return { ok: true, action: 'pixelOfficeCat' } as ApiResult;
    }
    if (text(payload.op) === 'care') {
      const kind = text(payload.kind), rule = CAT_CARE[kind], effect = text(payload.effect);
      if (!rule) return { ok: false, action: 'pixelOfficeCat', error: 'invalid kind' } as ApiResult;
      let poopAt = Math.floor(Number(officeRaw.poopAt) || 0), bathAt = Math.floor(Number(officeRaw.bathAt) || 0);
      // 沒有便便可清、或還不到洗澡時間：什麼都不改（別人先做掉了）
      if ((kind === 'clean' && !(poopAt && now >= poopAt)) || (kind === 'bath' && now - bathAt < PIXEL_PET_BATH_MS)) return { ok: true, action: 'pixelOfficeCat', gained: false, cat: { trust, day, daily }, office: { belong, bowlAt, waterAt, ...pixelPetExtra(officeRaw) } } as ApiResult;
      if (kind === 'clean') poopAt = 0;
      if (kind === 'bath') bathAt = now;
      if (effect === 'food' && !poopAt) poopAt = now + (20 + Math.floor(Math.random() * 30)) * 60_000;   // 吃飽 20～50 分鐘後會大便
      let log = asRow(officeRaw.log), prevLog: unknown = officeRaw.prevLog;
      if (log.day !== day) { if (log.day) prevLog = log; log = { day, by: {} }; }
      const by = asRow(log.by), mine = asRow(by[name]);
      const act = kind === 'feed' && (effect === 'food' || effect === 'water') ? effect : kind;   // 日記要分得出加飼料和換水
      by[name] = { ...mine, [act]: (Number(mine[act]) || 0) + 1 }; log.by = by;
      officeRaw.poopAt = poopAt; officeRaw.bathAt = bathAt; officeRaw.log = log; officeRaw.prevLog = prevLog;
      const trustBefore = trust;
      if (kind === 'gift' && trust < PIXEL_PET_GIFT.trust) return { ok: true, action: 'pixelOfficeCat', gained: false, cat: { trust, day, daily }, office: { belong, bowlAt, waterAt, ...pixelPetExtra(officeRaw) } } as ApiResult;
      if ((daily[kind] || 0) < rule.cap) { daily[kind] = (daily[kind] || 0) + 1; trust = Math.min(100, trust + rule.trust); belong += rule.belong; gained = true; }
      if (kind === 'gift' && gained) {
        reward = { found: PIXEL_PET_GIFT.found, energy: 0 };
        if (OFFICE_MERGE_NAMES.includes(name)) {
          const record = this.officeMergeEnergyRead(name);
          record.pending += PIXEL_PET_GIFT.energy; reward.energy = PIXEL_PET_GIFT.energy;
          this.officeMergeEnergyWrite(name, record);
        }
      }
      if (trust > trustBefore) {
        for (const row of sql.exec<{ key: string }>('SELECT key FROM pixel_office_settings WHERE key LIKE ?', pk + ':%').toArray()) {
          if (row.key === pk + ':office' || row.key === pk + ':name' || row.key === pk + ':' + name) continue;
          const other = read(row.key), value = Math.floor(Number(other.trust) || 0), lost = other.lostDay === day ? Number(other.lost) || 0 : 0;
          if (value > 0 && lost < PIXEL_PET_JEALOUS_CAP) write(row.key, { ...other, trust: value - 1, lostDay: day, lost: lost + 1 });
        }
      }
      if (effect === 'food') bowlAt = now; else if (effect === 'water') waterAt = now;
      trustAt = now; careAt = now;
      write(pk + ':' + name, { ...meRaw, trust, day, daily, at: trustAt }); write(pk + ':office', { ...officeRaw, belong, careAt, bowlAt, waterAt });
    }
    return { ok: true, action: 'pixelOfficeCat', gained, ...(reward ? { reward } : {}), cat: { trust, day, daily }, office: { belong, bowlAt, waterAt, ...pixelPetExtra(officeRaw) } } as ApiResult;
  }

  /** 寵物打扮。op:'wardrobe' 我有哪些道具；'buy' 用自己的平台幣買（同一件每人只收一次）並幫這隻戴上；'wear' 換上自己的道具（item 空字串＝拿掉該部位）。 */
  private async pixelPetShop(payload: ApiPayload): Promise<ApiResult> {
    const session = this.requireSession(await this.sessionFor(payload));
    const database = (await this.snapshot()).database;
    const holder = this.coinHolderName(database, session);
    const fail = (error: string) => ({ ok: false, action: 'pixelOfficeCat', error }) as ApiResult;
    if (!holder || !this.isCoinHolder(database, holder)) return fail('這個帳號沒有平台幣');
    const sql = this.ctx.storage.sql, op = text(payload.op), item = text(payload.item), goods = PIXEL_PET_WEAR[item];
    const owned = () => [...new Set(sql.exec<{ ref: string }>("SELECT ref FROM coin_ledger WHERE kind = 'pet_shop' AND holder = ?", holder).toArray().map(row => row.ref.split(':').pop() || ''))];
    const mine = () => ({ owned: owned(), balance: tenthsToCoins(this.coinBalance(holder)) });
    if (op === 'wardrobe') return { ok: true, action: 'pixelOfficeCat', ...mine() } as ApiResult;
    if (item && !goods) return fail('沒有這個商品');
    if (op === 'buy') {
      if (!goods) return fail('沒有這個商品');
      if (!owned().includes(item)) {
        const cost = goods.price * COIN_TENTHS;
        try {
          await this.coinAppend([{ kind: 'pet_shop', holder, amount: -cost, ref: `petwear:${holder}:${item}`, memo: `寵物打扮：${goods.name}`, actor: session.account }], () => {
            const balance = this.coinBalance(holder);
            if (balance < cost) throw new Error(`平台幣不足：目前 ${tenthsToCoins(balance)} 點，需要 ${goods.price} 點`);
          });
        } catch (error) {
          if (!owned().includes(item)) return fail(error instanceof Error ? error.message : '購買失敗');
        }
      }
    } else if (item && !owned().includes(item)) return fail('你還沒有這個配件');
    const pk = ['cat2', 'dog1', 'dog2'].includes(text(payload.pet)) ? text(payload.pet) : 'cat', key = pk + ':office';
    const slot = goods ? goods.slot : text(payload.slot) === 'head' ? 'head' : 'neck';
    let office: Row = {};
    try { office = asRow(JSON.parse(sql.exec<{ value: string }>('SELECT value FROM pixel_office_settings WHERE key = ?', key).toArray()[0]?.value || '{}')); } catch { /* 沒有紀錄就從空的開始 */ }
    const color = PIXEL_PET_COLORS.includes(text(payload.color)) ? text(payload.color) : 'red';
    office.wear = { ...pixelPetExtra(office).wear, [slot]: item, [slot + 'Color']: item ? color : '', [slot + 'By']: item ? holder : '' };
    sql.exec('INSERT INTO pixel_office_settings(key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at', key, JSON.stringify(office), Date.now());
    this.pixelVersionMemo = null;
    return { ok: true, action: 'pixelOfficeCat', office: pixelPetExtra(office), ...mine() } as ApiResult;
  }

  /** 貓的取名投票（cat:name）：op = nameGet／namePropose（text）／nameVote（id）／nameClose／nameRemove（id）。
   *  nameGet 任何人（含訪客）都能讀；其餘要是已知同仁。管理者＝名字是 Machi（和 pixelOfficeUpdate 一樣不驗證身分，只擋畫面上的操作）。
   *  有變動才寫入（寫入會更新時間戳、驚動所有人的輪詢）。 */
  private pixelOfficeCatNaming(payload: ApiPayload, name: string, pk = 'cat', admin = false): ApiResult {
    const op = text(payload.op), known = name !== '' && this.pixelOfficeKnownName(name), who = known ? name : '';
    if (name && !known && op !== 'nameGet') return { ok: false, action: 'pixelOfficeCat', error: '找不到這位同仁' } as ApiResult;
    const sql = this.ctx.storage.sql, now = Date.now();
    const row = sql.exec<{ value: string }>('SELECT value FROM pixel_office_settings WHERE key = ?', pk + ':name').toArray()[0];
    let raw: unknown = null; try { raw = row ? JSON.parse(row.value) : null; } catch { raw = null; }
    const before: CatNaming = normalizeNaming(raw, now), res = applyNamingOp(before, op, who, text(payload.arg), now, admin);
    const json = JSON.stringify(res.naming);
    if (op !== 'nameGet' && (!row || json !== JSON.stringify(before) || json !== row.value)) sql.exec('INSERT INTO pixel_office_settings(key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at', pk + ':name', json, now);
    if (res.error) return { ok: false, action: 'pixelOfficeCat', error: res.error, naming: namingView(res.naming, who, admin) } as ApiResult;
    return { ok: true, action: 'pixelOfficeCat', naming: namingView(res.naming, who, admin) } as ApiResult;
  }

  private async pixelOfficeFun(payload: ApiPayload): Promise<ApiResult> {
    const id = String(payload.id || '');
    if (!/^[a-z]:[A-Za-z0-9:._-]{1,70}$/.test(id)) return { ok: false, action: 'pixelOfficeFun', error: 'invalid id' } as ApiResult;
    // 投影機（j:）的值是 0＝關、1～99＝開且畫面編號（開啟的人決定，所有人看到同一張）；其他是 0／1
    const v = id.startsWith('j:') ? Math.min(99, Math.max(0, Math.floor(Number(payload.v) || 0))) : (Number(payload.v) ? 1 : 0);
    const now = Date.now();
    const claims = this.pixelOfficeFunClaims();
    const old = claims[id];
    // 撿道具、沖馬桶、撿遺落物只能被處理一次（先到先得）；投影機的開關可以反覆切
    const once = !id.startsWith('j:') && !id.startsWith('f:');
    let won = true;
    if (once && old) won = false;
    else claims[id] = [v, now];
    for (const k of Object.keys(claims)) if (now - Number(claims[k][1]) > 90 * 60 * 1000) delete claims[k];
    const keys = Object.keys(claims);
    if (keys.length > 400) keys.sort((x, y) => Number(claims[x][1]) - Number(claims[y][1])).slice(0, keys.length - 400).forEach(k => delete claims[k]);
    if (won) {
      this.ctx.storage.sql.exec('INSERT INTO pixel_office_settings(key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at', 'funClaims', JSON.stringify(claims), now);
      this.pixelVersionMemo = null;
    }
    // 地上驚喜道具 +1、清大便 +2 點翻身記能量（要登入，才知道是誰做的；同一個只算第一個人）
    let energy = 0;
    const points = OFFICE_MERGE_FUN_ENERGY[id.slice(0, 2)] || 0;
    if (won && v === 1 && points && sessionToken(payload)) {
      try {
        const name = this.officeMergeName((await this.snapshot()).database, await this.sessionFor(payload));
        if (name) energy = this.officeMergePickup(name, points);
      } catch { energy = 0; }
    }
    // 地上驚喜道具：撿到的人有 1/FUN_DROP_COIN_ODDS（0.2%）機會獲得系統回饋 1 點平台幣（伺服器抽籤、帳本以道具 id 為 ref 保證同一個道具不會重複發）
    let reward = 0;
    if (won && id.startsWith('d:') && sessionToken(payload) && Math.floor(Math.random() * FUN_DROP_COIN_ODDS) === 0) {
      try {
        const session = await this.sessionFor(payload);
        const database = (await this.snapshot()).database;
        const holder = this.coinHolderName(database, session);
        if (holder && this.isCoinHolder(database, holder)) {
          await this.coinAppend([{ kind: 'earn', holder, amount: coinsToTenths(1), ref: `fun:${id}`, memo: '辦公室驚喜道具回饋', actor: 'system' }]);
          reward = 1;
        }
      } catch { reward = 0; }
    }
    return { ok: true, action: 'pixelOfficeFun', won, reward, energy, funClaims: claims } as ApiResult;
  }

  private pixelOfficeUpdate(payload: ApiPayload): ApiResult {
    const name = text(payload.name);
    if (!this.pixelOfficeKnownName(name)) throw new Error('找不到這位同仁');
    const patch = asRow(payload.patch);
    const existing = this.ctx.storage.sql.exec<{ state: string; photo_version: number }>(
      'SELECT state, photo_version FROM pixel_office_people WHERE name = ?', name
    ).toArray()[0];
    let state: Row = {};
    try { state = existing ? JSON.parse(existing.state) as Row : {}; } catch { state = {}; }
    // 班長罰坐中：坐在自己的位置上，不能移動、不能變裝、不能做動作（到期前一律擋下）
    const punish = asRow(state.punish);
    if (Number(punish.until) > Date.now() && ['x', 'y', 'dir', 'look', 'action'].some(key => key in patch)) throw new Error('罰坐中：' + text(punish.reason) + '，不能移動或變裝');
    // 行事曆會議正在會議室裡：畫面上的位置是前端依會議室排的，不能把它當成真的座標存回來（否則散會後人會留在會議室）
    if (text(state.status) === 'meeting' && text(state.statusSource) === 'calendar' && text(state.meetingRoom)) { delete patch.x; delete patch.y; delete patch.dir; }
    if ('message' in patch) {
      const message = String(patch.message ?? '');
      if (message.length > 60) throw new Error('對話最多 60 個字');
      state.message = message;
    }
    // 元宇宙等級與連續上線天數（只顯示用，由前端算好送來；限制範圍避免亂值）
    if ('lv' in patch) { const lv = Math.floor(Number(patch.lv)); if (!Number.isFinite(lv) || lv < 1 || lv > 9999) throw new Error('等級不正確'); state.lv = lv; }
    if ('streak' in patch) { const streak = Math.floor(Number(patch.streak)); if (!Number.isFinite(streak) || streak < 0 || streak > 9999) throw new Error('連續天數不正確'); Object.assign(state, pixelOfficeMergeStreak(state, streak, Date.now())); }
    // 自選稱號：只存代號（l50、h_flush…），文字在前端；空字串＝跟著目前等級
    if ('title' in patch) { const title = text(patch.title); if (!/^[a-z0-9_]{0,16}$/.test(title)) throw new Error('稱號不正確'); state.title = title; }
    if ('xhat' in patch) { const xhat = text(patch.xhat); if (!['hat', 'antler', 'none'].includes(xhat)) throw new Error('頭飾不正確'); state.xhat = xhat; }   // 聖誕頭飾
    if ('nhat' in patch) { const nhat = text(patch.nhat); if (!['party', 'glasses', 'horns', 'caishen', 'none'].includes(nhat)) throw new Error('頭飾不正確'); state.nhat = nhat; }   // 跨年、過年頭飾
    if (patch.arrive === true && Date.now() >= NY_START && Date.now() < NY_FIRST_UNTIL && !this.pixelOfficeNyFirst()) {   // 元旦第一個進來的人：先到先得，只記一次
      this.ctx.storage.sql.exec('INSERT INTO pixel_office_settings(key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO NOTHING', 'nyFirst2027', name, Date.now());
    }
    if ('ride' in patch) {   // 聖誕雪橇座位（0～3）與麋鹿（4～15）、跨年熱氣球（16～21）與飛行香檳（22～25）、過年舞龍與羊（32～49）；-1＝下車
      const ride = Number(patch.ride);
      if (!Number.isInteger(ride) || ride < -1 || ride > 63) throw new Error('座位不正確');
      if (ride < 0) delete state.ride; else state.ride = ride;
    }
    if ('binge' in patch) {
      const key = text(patch.binge);
      if (!Object.hasOwn(PIXEL_BINGE_MS, key)) throw new Error('零食反應不正確');
      const at = Date.now(), active: Row = {};
      for (const [k, until] of Object.entries(asRow(state.binge))) if (Number(until) > at) active[k] = until;
      active[key] = at + PIXEL_BINGE_MS[key];
      state.binge = active;
    }
    if ('mood' in patch) {
      const mood = text(patch.mood);
      if (!['', 'happy', 'angry', 'sad', 'joy'].includes(mood)) throw new Error('心情不正確');
      state.mood = mood;
    }
    if ('status' in patch) {
      const status = text(patch.status);
      // 'auto' 不是一種狀態，而是「把這個人交還給電腦自動判斷」：清掉手動標記，立刻套用這個時間點
      // 該有的狀態。沒有這個出口的話，手動點過就只能等跨時段或關機重開才會回到自動。
      if (status === 'auto') {
        state.status = pixelOfficeWorkStatus(Date.now());
        state.statusSource = 'auto';
        delete state.activeSince;
        delete state.statusBaseline;
        state.statusAt = Date.now();
      } else {
      if (!PIXEL_OFFICE_STATUSES.includes(status)) throw new Error('狀態不正確');
      state.status = status;
      // 企劃部／專案部下班後手動解除下班：先套用加班（2026-11-05）
      if (status === 'present' && pixelOfficeStaffStatus(Date.now()) === 'offwork' && pixelForceNow(Date.now()) !== 'work' && (this.pixelOfficeStaff().some(item => item.name === name) || !pixelOfficeIsWorkday(Date.now()))) state.status = 'overtime';   // 設計部在假日也一樣（2026-11-08）：手動／走動回到「在座」算加班（平日晚上設計部維持手動指定的在座）
      // 使用者在遊戲裡手動指定：在同一個時段內不會被自動狀態蓋掉（見 pixelOfficeHeartbeat）。
      // 記下指定當下「時間規則算出來的狀態」，跨到下一個時段（例如從白天到晚上、或隔天）就交還給自動，
      // 免得昨晚手動點的加班隔天中午還掛在那裡。
      state.statusSource = 'manual';
      state.statusBaseline = pixelOfficeWorkStatus(Date.now());
      // 「連續在電腦前多久」重新起算。剛點下公出的人通常還坐在位子上收東西，沿用點之前累積的時間
      // 會讓下一次心跳立刻把公出打回在座。
      delete state.activeSince;
      state.statusAt = Date.now();
      }
    }
    // 午餐時段只有電腦沒心跳（離線或閒置）才算用餐：人在遊戲裡走動就是回來了，解除用餐；之後心跳又停了，
    // 離線判斷（pixelOfficeApplyOffline）／心跳閒置判斷會再切回用餐，直到午休結束。
    // 企劃部／專案同仁沒有電腦心跳：走動解除用餐後記成「手動」，才不會被前端的時間規則馬上蓋回用餐；
    // 只要還在走動就一直重新計時，停下來五分鐘（pixelOfficeApplyOffline）才回到時間規則（2026-11-06）。
    const moved = !('status' in patch) && ('x' in patch || 'y' in patch || 'fx' in patch || 'fy' in patch);
    const staffMember = this.pixelOfficeStaff().some(item => item.name === name);
    if (moved && text(state.status) === 'lunch' && pixelOfficeWorkStatus(Date.now()) === 'present') {
      state.status = 'present'; state.statusSource = staffMember ? 'manual' : 'auto'; delete state.activeSince; state.statusAt = Date.now();
    } else if (moved && staffMember && ['offwork', 'present'].includes(text(state.status) || 'present') && state.statusSource !== 'calendar' && pixelOfficeStaffStatus(Date.now()) === 'offwork') {
      // 下班也是同一套：走動解除下班（先套用加班），開著頁面就重新計時，離開五分鐘回下班。白天留下的「在座」也算（2026-12-01）
      state.status = 'overtime'; state.statusSource = 'manual'; delete state.activeSince; state.statusAt = Date.now();
    } else if (moved && staffMember && state.statusSource === 'manual' && ['present', 'overtime'].includes(text(state.status))) {
      state.statusAt = Date.now();   // 開著頁面的在線回報（原地也算）就一直重新計時
    }
    if ('x' in patch || 'y' in patch) {
      const x = Number(patch.x), y = Number(patch.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('位置不正確');
      state.x = Math.round(Math.max(0, Math.min(PIXEL_OFFICE_MAX_X, x)));
      state.y = Math.round(Math.max(PIXEL_OFFICE_MIN_Y, Math.min(PIXEL_OFFICE_MAX_Y, y)));
    }
    // 樓層（2026-10-27）：人在四樓時前端每分鐘回報一次 floor:4，記下時間；回五樓回報 floor:5 清掉。五樓畫面據此把人藏起來（超過 2.5 分鐘沒更新就當作已離開四樓）
    if ('floor' in patch) {
      if (Number(patch.floor) === 4) {
        state.floor4At = Date.now();
        // 四樓的位置（四樓場景座標，和五樓的 x、y 分開存）：讓同樣在四樓的人看得到他
        const fx = Number(patch.fx), fy = Number(patch.fy);
        if ('fx' in patch && 'fy' in patch && Number.isFinite(fx) && Number.isFinite(fy)) { state.f4x = Math.round(Math.max(0, Math.min(6000, fx))); state.f4y = Math.round(Math.max(0, Math.min(6000, fy))); }
        if (['up', 'down', 'left', 'right'].includes(text(patch.fdir))) state.f4dir = text(patch.fdir);
      } else { delete state.floor4At; delete state.f4x; delete state.f4y; delete state.f4dir; }
    }
    if ('dir' in patch) {
      const dir = text(patch.dir);
      if (!['up', 'down', 'left', 'right'].includes(dir)) throw new Error('方向不正確');
      state.dir = dir;
    }
    if ('music' in patch) {
      // 正在聽的音樂：只收 Spotify（單曲／專輯／歌單／Podcast 節目與單集）與 Apple Music 歌曲的網址（點歌名會開這個網址，不能是任意連結）。空值＝停止分享。
      const music = patch.music ? asRow(patch.music) : null;
      if (!music || !text(music.url)) delete state.music;
      else {
        const url = text(music.url);
        const provider = /^https:\/\/open\.spotify\.com\/(?:track|episode|show|playlist|album)\/[A-Za-z0-9]{22}(?:[/?][^\s]*)?$/.test(url) ? 'spotify'
          : /^https:\/\/music\.apple\.com\/[a-z]{2}\/[^\s]+$/.test(url) ? 'apple' : '';
        if (!provider || url.length > 300) throw new Error('請貼上 Spotify 單曲或 Apple Music 的網址');
        state.music = { url, provider, title: text(music.title).replace(/\s+/g, ' ').slice(0, 80) || (provider === 'spotify' ? 'Spotify 單曲' : 'Apple Music 單曲') };
      }
    }
    if ('look' in patch) {
      // 造型（2026-10-01）：服裝 0–5（-1＝原本造型）、帽子、眼鏡。全部是預設值就不存。
      const look = patch.look ? asRow(patch.look) : null;
      if (!look) delete state.look;
      else {
        // 服裝：0–5 是遊戲內建的六套、-1 是原本造型；'c:<uuid>' 是服裝生成器做好並發佈的自訂服裝（存不存在、是不是本人的由遊戲畫面端判斷，後端只擋格式）。
        const customOutfit = typeof look.outfit === 'string' && /^c:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(look.outfit);
        const outfit: number | string = customOutfit ? String(look.outfit) : Number.isInteger(look.outfit) ? Number(look.outfit) : -1;
        const cap = text(look.cap), glasses = text(look.glasses);
        // 帽子、眼鏡也可以是 'a:<uuid>'：配件生成器做好並發佈的自訂帽子／眼鏡（是不是本人的由遊戲畫面端判斷）
        const accId = (value: string) => /^a:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value);
        // 頭像：'h:<uuid>' 是頭像生成器做好並發佈的自訂頭像（是不是本人的由遊戲畫面端判斷），空字串＝原本的頭
        const head = typeof look.head === 'string' && /^h:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(look.head) ? look.head : '';
        if ((typeof outfit === 'number' && (outfit < -1 || outfit > 5)) || (!['', 'black', 'blue'].includes(cap) && !accId(cap)) || (!['', 'clear', 'sun'].includes(glasses) && !accId(glasses))) throw new Error('造型不正確');
        if (outfit === -1 && !cap && !glasses && !head) delete state.look;
        else state.look = head ? { outfit, cap, glasses, head } : { outfit, cap, glasses };
      }
    }
    if ('action' in patch) {
      // 動作（2026-10-02）：目前只有 Machi 的「閃身步」。時間用伺服器的，畫面只在開始後幾秒內播放，不會一直卡著。
      const action = patch.action ? asRow(patch.action) : null;
      if (!action) delete state.action;
      else {
        const id = text(action.id);
        if (!PIXEL_OFFICE_ACTIONS[id] || !PIXEL_OFFICE_ACTIONS[id].includes(name)) throw new Error('這個動作只有指定的人可以使用');
        state.action = { id, at: Date.now() };
      }
    }
    const now = Math.max(Date.now(), this.pixelOfficeVersion() + 1);
    // 照片欄位已改成限時動態（pixelOfficeStoryAdd）。還沒重新整理的舊版畫面會送 photo 過來，直接忽略。
    if (existing) this.ctx.storage.sql.exec('UPDATE pixel_office_people SET state = ?, updated_at = ? WHERE name = ?', JSON.stringify(state), now, name);
    else this.ctx.storage.sql.exec('INSERT INTO pixel_office_people(name, state, photo, photo_version, updated_at) VALUES (?, ?, ?, ?, ?)', name, JSON.stringify(state), '', 0, now);
    return { ok: true, action: 'pixelOfficeUpdate', name, version: now, person: { name, ...state, photoVersion: 0, updatedAt: now } };
  }

  private pixelOfficePhoto(payload: ApiPayload): ApiResult {
    const name = text(payload.name);
    if (!this.pixelOfficeKnownName(name)) throw new Error('找不到這位同仁');
    const row = this.ctx.storage.sql.exec<{ photo: string; photo_version: number }>('SELECT photo, photo_version FROM pixel_office_people WHERE name = ?', name).toArray()[0];
    return { ok: true, action: 'pixelOfficePhoto', name, photo: row?.photo || '', photoVersion: Number(row?.photo_version) || 0 };
  }

  /* ---------------------------------------------------------------------------------------------
   * 限時動態（2026-09-30，取代「想分享的照片」）：不用登入，跟 Pixel Office 其他功能一樣誰打開誰都能用。
   * - 貼出後 24 小時自動下架；過期的圖片會被清掉，互動紀錄留在後台的 reels 資料表。
   * - 每位設計師同時最多 5 則。按讚／留言用「以誰的身分」的名字記錄。
   * - 每次變動都會把那則動態鏡射到 reels 資料表（後台「設計列表」的 REELS 卡片），但不等它完成才回應。
   * ------------------------------------------------------------------------------------------- */
  private pixelOfficeStoryList(json: string): string[] {
    try { const list = JSON.parse(json); return Array.isArray(list) ? list.map(item => text(item)).filter(Boolean) : []; } catch { return []; }
  }

  private pixelOfficeStoryComments(json: string): Row[] {
    try { const list = JSON.parse(json); return Array.isArray(list) ? list.filter(item => item && text(item.name) && text(item.text)) : []; } catch { return []; }
  }

  private pixelOfficePublicStory(row: { id: string; name: string; mime: string; created_at: number; expires_at: number; likes: string; comments: string; viewers: string }): Row {
    const likes = this.pixelOfficeStoryList(row.likes);
    return {
      id: row.id, name: row.name,
      mime: row.mime || 'image/jpeg', mediaType: (row.mime || '').startsWith('video/') ? 'video' : 'image',
      createdAt: Number(row.created_at), expiresAt: Number(row.expires_at),
      likes, comments: this.pixelOfficeStoryComments(row.comments),
      viewerCount: this.pixelOfficeStoryList(row.viewers).length,
      imageUrl: `${PIXEL_STORY_IMAGE_BASE}${row.id}`
    };
  }

  /** 目前還在上架的動態（不含圖片本身，圖片用 imageUrl 另外載）。順便把過期動態的圖片清掉。 */
  private pixelOfficeActiveStories(nowMs = Date.now()): Row[] {
    // 過期的內容（圖片與分段的影片）清掉，只留互動紀錄——但要等備份到 Google Drive 之後（backed_up = 1）；
    // 備份沒成功的最多再留 30 天。
    const keepUntil = nowMs - PIXEL_STORY_RETENTION_MS;
    this.ctx.storage.sql.exec("UPDATE pixel_office_stories SET image = '' WHERE image != '' AND ((expires_at <= ? AND backed_up = 1) OR expires_at <= ?)", nowMs, keepUntil);
    this.ctx.storage.sql.exec('DELETE FROM pixel_office_story_chunks WHERE story_id IN (SELECT id FROM pixel_office_stories WHERE (expires_at <= ? AND backed_up = 1) OR expires_at <= ?)', nowMs, keepUntil);
    return this.ctx.storage.sql.exec<{ id: string; name: string; mime: string; created_at: number; expires_at: number; likes: string; comments: string; viewers: string }>(
      'SELECT id, name, mime, created_at, expires_at, likes, comments, viewers FROM pixel_office_stories WHERE hidden = 0 AND expires_at > ? ORDER BY created_at ASC', nowMs
    ).toArray().map(row => this.pixelOfficePublicStory(row));
  }

  private pixelOfficeStoryRow(id: string, nowMs = Date.now()) {
    const row = this.ctx.storage.sql.exec<{ id: string; name: string; image: string; mime: string; created_at: number; expires_at: number; likes: string; comments: string; viewers: string; hidden: number }>(
      'SELECT id, name, image, mime, created_at, expires_at, likes, comments, viewers, hidden FROM pixel_office_stories WHERE id = ?', id
    ).toArray()[0];
    if (!row || row.hidden || Number(row.expires_at) <= nowMs) throw new Error('這則動態已經下架');
    return row;
  }

  private pixelOfficeTouchStory(id: string, sets: Record<string, string>): number {
    const now = Math.max(Date.now(), this.pixelOfficeVersion() + 1);
    const columns = Object.keys(sets);
    this.ctx.storage.sql.exec(
      `UPDATE pixel_office_stories SET ${columns.map(column => `${column} = ?`).join(', ')}${columns.length ? ', ' : ''}updated_at = ? WHERE id = ?`,
      ...columns.map(column => sets[column]), now, id
    );
    return now;
  }

  /** 把一則動態的最新狀態寫進 reels 資料表。找不到就新增一列，找得到就更新（用圖片連結對應）。 */
  private async pixelOfficeMirrorStory(id: string): Promise<void> {
    const row = this.ctx.storage.sql.exec<{ id: string; name: string; created_at: number; expires_at: number; likes: string; comments: string; viewers: string; hidden: number; backup_url: string }>(
      'SELECT id, name, created_at, expires_at, likes, comments, viewers, hidden, backup_url FROM pixel_office_stories WHERE id = ?', id
    ).toArray()[0];
    if (!row) return;
    const workerUrl = `${PIXEL_STORY_IMAGE_BASE}${row.id}`;
    // 備份到 Drive 之後，後台 REELS 的連結換成備份檔（原本的網址過期就 404 了）；兩種網址都能對到同一列。
    const url = row.backup_url || workerUrl;
    await this.mutate('pixelOfficeStory', null, draft => {
      const rows = draft.tables.reels.rows;
      let target = rows.find(item => text(item['限時動態連結']) === url || text(item['限時動態連結']) === workerUrl);
      if (!target) { target = {}; rows.push(target); }
      Object.assign(target, {
        '名字': row.name,
        '限時動態連結': url,
        '保留期限': '24小時',
        '到期時間': new Date(Number(row.expires_at)).toISOString(),
        '按讚': this.pixelOfficeStoryList(row.likes).join(' , '),
        '倒讚': text(target['倒讚']),
        '留言': JSON.stringify(this.pixelOfficeStoryComments(row.comments).map(({ id: commentId, name, text: body, createdAt }) => ({ id: commentId, name, avatar: '', text: body, createdAt }))),
        '狀態': row.hidden ? '下架' : '',
        '已讀': this.pixelOfficeStoryList(row.viewers).join(' , ')
      });
      return { result: { ok: true, action: 'pixelOfficeStory' }, changedTables: ['reels'] };
    });
  }

  private pixelOfficeMirrorLater(id: string): void {
    this.ctx.waitUntil(this.pixelOfficeMirrorStory(id).catch(() => undefined));
  }

  private pixelOfficeStoryAdd(payload: ApiPayload): ApiResult {
    const name = text(payload.name);
    if (!this.pixelOfficeKnownName(name)) throw new Error('找不到這位同仁');
    const media = String(payload.media ?? payload.image ?? payload.photo ?? '');
    const header = /^data:([a-z]+\/[a-z0-9.+-]+);base64,/.exec(media);
    if (!header) throw new Error('檔案格式不正確');
    const mime = header[1];
    const base64 = media.slice(header[0].length);
    // 一般照片（JPG／PNG／WebP）維持原本的單列存放；GIF 與影片可能很大，分段存放。
    const isPhoto = ['image/jpeg', 'image/png', 'image/webp'].includes(mime);
    if (!isPhoto && !['image/gif', 'video/mp4', 'video/webm', 'video/quicktime'].includes(mime)) throw new Error('只支援 JPG、PNG、WebP、GIF 與 MP4／MOV／WebM 影片');
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) throw new Error('檔案格式不正確');
    if (isPhoto && media.length > PIXEL_OFFICE_PHOTO_MAX_CHARS) throw new Error('照片太大，請換一張小一點的照片');
    if (!isPhoto && base64.length > PIXEL_STORY_MEDIA_MAX_CHARS) throw new Error('檔案太大，請縮短影片或換一個小一點的檔案（上限約 10 MB）');
    const nowMs = Date.now();
    const active = this.ctx.storage.sql.exec<{ n: number }>(
      'SELECT COUNT(*) AS n FROM pixel_office_stories WHERE name = ? AND hidden = 0 AND expires_at > ?', name, nowMs
    ).toArray()[0];
    if (Number(active?.n) >= PIXEL_STORY_MAX_ACTIVE) throw new Error(`同時最多只能有 ${PIXEL_STORY_MAX_ACTIVE} 則限時動態，請先移除一則`);
    const id = crypto.randomUUID();
    const version = Math.max(nowMs, this.pixelOfficeVersion() + 1);
    this.ctx.storage.transactionSync(() => {
      this.ctx.storage.sql.exec(
        'INSERT INTO pixel_office_stories(id, name, image, mime, created_at, expires_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        id, name, isPhoto ? media : '', mime, nowMs, nowMs + PIXEL_STORY_TTL_MS, version
      );
      if (!isPhoto) {
        for (let seq = 0, at = 0; at < base64.length; seq += 1, at += PIXEL_STORY_CHUNK_CHARS) {
          this.ctx.storage.sql.exec('INSERT INTO pixel_office_story_chunks(story_id, seq, data) VALUES (?, ?, ?)', id, seq, base64.slice(at, at + PIXEL_STORY_CHUNK_CHARS));
        }
      }
    });
    this.pixelOfficeMirrorLater(id);
    return { ok: true, action: 'pixelOfficeStoryAdd', version, stories: this.pixelOfficeActiveStories(nowMs) };
  }

  /** 一則動態的檔案內容（類型＋base64）：單列存放的照片或分段存放的 GIF／影片。內容已清掉則回 null。 */
  private pixelOfficeStoryContent(row: { id: string; image: string; mime: string }): { mime: string; base64: string } | null {
    if (row.image) {
      const parsed = /^data:([^;]+);base64,(.*)$/s.exec(row.image);
      if (parsed) return { mime: parsed[1], base64: parsed[2] };
    }
    const chunks = this.ctx.storage.sql.exec<{ data: string }>('SELECT data FROM pixel_office_story_chunks WHERE story_id = ? ORDER BY seq', row.id).toArray();
    if (!chunks.length) return null;
    return { mime: row.mime || 'image/jpeg', base64: chunks.map(chunk => chunk.data).join('') };
  }

  /** 動態的檔案內容（給 GET /pixel-story/<id> 用）：回傳類型與 base64，由路由解成位元組並處理影片的 Range 請求。 */
  private pixelOfficeStoryImage(payload: ApiPayload): ApiResult {
    const row = this.pixelOfficeStoryRow(text(payload.id));
    const content = this.pixelOfficeStoryContent(row);
    if (!content) throw new Error('這則動態已經下架');
    return { ok: true, action: 'pixelOfficeStoryImage', id: row.id, ...content };
  }

  /** 把到期（或被移除）、還沒備份的動態存到 Google Drive（設計師資料夾/限時動態/）。
   * 每分鐘由排程呼叫；備份成功才清掉內容，失敗 5 分鐘後再試。後台 REELS 的連結會換成 Drive 上的備份。 */
  async runPixelOfficeStoryBackup(nowMs = Date.now(), limit = 3): Promise<Row> {
    if (this.env.MAINTENANCE_MODE === 'on') return { status: 'maintenance' };
    const scriptUrl = text(this.env.UPLOAD_APPS_SCRIPT_URL);
    const serviceKey = text(this.env.NAS_WATCHER_API_KEY);
    if (!scriptUrl || !serviceKey) return { ok: true, skipped: 'not-configured' };
    const due = this.ctx.storage.sql.exec<{ id: string; name: string; image: string; mime: string; created_at: number }>(
      `SELECT id, name, image, mime, created_at FROM pixel_office_stories
       WHERE backed_up = 0 AND (expires_at <= ? OR hidden = 1) AND backup_tried_at <= ?
         AND (image != '' OR EXISTS (SELECT 1 FROM pixel_office_story_chunks WHERE story_id = pixel_office_stories.id))
       ORDER BY expires_at LIMIT ?`, nowMs, nowMs - PIXEL_STORY_BACKUP_RETRY_MS, limit
    ).toArray();
    let backedUp = 0;
    const failures: string[] = [];
    for (const row of due) {
      this.ctx.storage.sql.exec('UPDATE pixel_office_stories SET backup_tried_at = ? WHERE id = ?', nowMs, row.id);
      try {
        const content = this.pixelOfficeStoryContent(row);
        if (!content) continue;
        let response = await fetch(scriptUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          redirect: 'manual',
          body: JSON.stringify({ action: 'backupPixelOfficeStory', serviceKey, designer: row.name, storyId: row.id, createdAt: new Date(Number(row.created_at)).toISOString(), mime: content.mime, base64: content.base64 })
        });
        const location = response.headers.get('location');
        if (response.status >= 300 && response.status < 400 && location) response = await fetch(location);
        const result = await response.json() as { success?: boolean; message?: string; url?: string };
        if (!result.success || !text(result.url)) throw new Error(text(result.message) || '備份服務沒有回傳檔案連結');
        this.ctx.storage.sql.exec('UPDATE pixel_office_stories SET backed_up = 1, backup_url = ? WHERE id = ?', text(result.url), row.id);
        // 備份在 Drive 上了：資料庫裡的內容清掉，後台 REELS 的圖片連結換成 Drive 上的備份。
        this.ctx.storage.sql.exec("UPDATE pixel_office_stories SET image = '' WHERE id = ?", row.id);
        this.ctx.storage.sql.exec('DELETE FROM pixel_office_story_chunks WHERE story_id = ?', row.id);
        await this.pixelOfficeMirrorStory(row.id).catch(() => undefined);
        backedUp += 1;
      } catch (error) {
        failures.push(`${row.id.slice(0, 8)}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    return { ok: true, due: due.length, backedUp, failures };
  }

  /** 按讚、留言、已讀的人一律取自登入的前台帳號，不信任前端自己報的名字；沒登入不能互動。 */
  /** 關閉元宇宙時存下本人目前造型的頭像快照。沒帶 png：這個造型以前存過就直接換成它（不必重拍），沒存過回 need。 */
  private async ventArenaTop(): Promise<Array<{ name: string; score: number; mode: string; kos: number; at: number }>> {
    const list = (await this.ctx.storage.get<Array<{ name: string; score: number; mode: string; kos: number; at: number }>>('ventArenaRank')) || [];
    return list.slice(0, 10).map(item => ({ name: item.name, score: item.score, mode: item.mode, kos: item.kos, at: item.at }));
  }

  /** 頭像快照的每個環節都留一筆紀錄（後台「異動紀錄」可查）：誰、替誰、哪個造型、結果（已存／相同／要求補圖／被拒原因） */
  private async snapshotAudit(session: SessionRecord | null, name: string, lookKey: string, outcome: string): Promise<void> {
    try {
      await this.queueAudit([{ t: new Date().toISOString(), kind: '欄位修改', actor: auditActor(session), caseId: `頭像快照:${name}`, field: outcome, to: lookKey.slice(0, 60) }]);
    } catch { /* 紀錄失敗不影響更新 */ }
  }

  private async pixelOfficeAvatarSnapshot(payload: ApiPayload): Promise<ApiResult> {
    try {
      return await this.pixelOfficeAvatarSnapshotCore(payload);
    } catch (error) {
      const session = await this.sessionFor(payload).catch(() => null);
      await this.snapshotAudit(session, text(payload.target) || '本人', text(payload.lookKey), '被拒：' + (error instanceof Error ? error.message : String(error)));
      throw error;
    }
  }

  private async pixelOfficeAvatarSnapshotCore(payload: ApiPayload): Promise<ApiResult> {
    const session = await this.sessionFor(payload);
    const viewer = text(session?.user || session?.account?.split('@')[0]);
    let name = PIXEL_OFFICE_NAMES.find(item => item.toLowerCase() === viewer.toLowerCase())
      || this.pixelOfficeStaff().find(item => item.account && item.account === text(session?.account))?.name;
    // 管理者與 Machi 進元宇宙時，順便幫「快照與目前造型不一致」的人更新（帶 target＝對方名字）
    const target = text(payload.target);
    if (target) {
      const current = this.requireSession(session);
      const { database } = await this.snapshot();
      const isMonitor = hasCapability(database, current, 'database.manage') || this.coinDesignerName(database, current) === 'Machi';
      if (!isMonitor) throw new Error('只有管理者與 Machi 可以更新別人的頭像快照');
      // 企劃／專案／呈鈺顧問同仁用角色工坊發佈角色後，不一定已排進元宇宙座位清單（pixel_office_staff）；設定表有這個人就算認得（朱祖翎：已發佈、已在畫面，但管理者更新頭像被擋）
      const listed = (database.tables['設定']?.rows || []).some(item => (text(item['名字']) === target || text(item['顯示名']) === target) && isStaffDepartment(item['部門']));
      if (!this.pixelOfficeKnownName(target) && !listed) throw new Error('找不到這位同仁');
      name = target;
    }
    if (!name) throw new Error('只有設計師或已入座的同仁本人可以更新自己的頭像快照');
    const lookKey = text(payload.lookKey);
    // 自訂頭像的造型代碼帶「@更新時間」（例如 c:uuid||h:uuid@20261015092147|c4，約 96 字），以前不允許 @ 又只收 140 字，自訂頭像的人快照從來存不進去
    if (!/^[\w:|.@-]{1,200}$/.test(lookKey)) throw new Error('造型代碼不正確');
    const now = Date.now();
    const png = text(payload.png);
    const sql = this.ctx.storage.sql;
    const hashKey = `snapHash:${name}:${lookKey}`;
    let storedHash: string | undefined;
    if (png) {
      const match = png.match(/^data:image\/png;base64,([A-Za-z0-9+/=]+)$/);
      if (!match || match[1].length > 150_000) throw new Error('頭像圖片不正確或太大');
      if (match[1].length < 1500) throw new Error('頭像圖片是空白的（造型圖還沒載好），請稍後再試');   // 空白圖約 600 字，正常頭像 3 萬字以上；擋下才不會把正常快照蓋成空白
      await this.ctx.storage.put(hashKey, await sha256Hex(match[1]));   // 記下存進去的圖的指紋，管理者之後可以比對「同一個造型代碼、圖卻不一樣」的舊快照
      sql.exec('INSERT INTO pixel_office_avatars (name, look_key, png, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(name, look_key) DO UPDATE SET png = excluded.png, updated_at = excluded.updated_at', name, lookKey, match[1], now);
      // 每個人最多留 16 個造型的快照，超過的丟掉最久沒用的
      sql.exec('DELETE FROM pixel_office_avatars WHERE name = ? AND look_key NOT IN (SELECT look_key FROM pixel_office_avatars WHERE name = ? ORDER BY updated_at DESC LIMIT 16)', name, name);
    } else if (!sql.exec('SELECT 1 FROM pixel_office_avatars WHERE name = ? AND look_key = ?', name, lookKey).toArray().length) {
      await this.snapshotAudit(session, name, lookKey, '要求補圖（沒存過這個造型）');
      return { ok: true, action: 'pixelOfficeAvatarSnapshot', need: true, why: 'no-row' };
    } else if (target && /^[0-9a-f]{64}$/.test(text(payload.hash)) && (storedHash = await this.ctx.storage.get<string>(hashKey)) !== text(payload.hash)) {
      // 管理者幫別人更新：造型代碼相同、但存著的圖跟管理者畫面上算出來的不一樣（例如以前在造型圖沒載完時存到舊衣服）→ 要求補傳圖片覆蓋
      await this.snapshotAudit(session, name, lookKey, '要求補圖（圖的指紋不同）');
      return { ok: true, action: 'pixelOfficeAvatarSnapshot', need: true, why: 'hash', stored: (storedHash || '無').slice(0, 8), got: text(payload.hash).slice(0, 8) };
    } else {
      sql.exec('UPDATE pixel_office_avatars SET updated_at = ? WHERE name = ? AND look_key = ?', now, name, lookKey);
    }
    // 目前指向的造型已經是這個了：不必再寫入、也不要推動版本號（每次關閉元宇宙都會帶著造型代碼來問，不該讓所有人的畫面跟著重讀）。
    const currentRow = sql.exec<{ look_key: string }>('SELECT look_key FROM pixel_office_avatar_current WHERE name = ?', name).toArray()[0];
    if (!png && currentRow?.look_key === lookKey) return { ok: true, action: 'pixelOfficeAvatarSnapshot', saved: false, unchanged: true };   // 沒有變動就不留紀錄（每次進元宇宙都會問，會洗版）
    sql.exec('INSERT INTO pixel_office_avatar_current (name, look_key, updated_at) VALUES (?, ?, ?) ON CONFLICT(name) DO UPDATE SET look_key = excluded.look_key, updated_at = excluded.updated_at', name, lookKey, now);
    // 讓大家的畫面重新讀一次狀態，首頁才會拿到新的快照版本
    sql.exec('UPDATE pixel_office_people SET updated_at = ? WHERE name = ?', Math.max(now, this.pixelOfficeVersion() + 1), name);
    await this.snapshotAudit(session, name, lookKey, png ? '已更新（收到圖片 ' + png.length + ' 字）' : '已切換到既有快照');
    return { ok: true, action: 'pixelOfficeAvatarSnapshot', saved: Boolean(png), version: now };
  }

  private pixelOfficeAvatarGet(payload: ApiPayload): ApiResult {
    const wanted = text(payload.name).toLowerCase();
    const name = this.ctx.storage.sql.exec<{ name: string }>('SELECT name FROM pixel_office_avatar_current').toArray().map(item => item.name).find(item => item.toLowerCase() === wanted)
      || PIXEL_OFFICE_NAMES.find(item => item.toLowerCase() === wanted);
    if (!name) throw new Error('找不到這位同仁');
    const row = this.ctx.storage.sql.exec<{ png: string }>(
      'SELECT a.png AS png FROM pixel_office_avatar_current c JOIN pixel_office_avatars a ON a.name = c.name AND a.look_key = c.look_key WHERE c.name = ?', name
    ).toArray()[0];
    if (!row) throw new Error('還沒有頭像快照');
    return { ok: true, action: 'pixelOfficeAvatarGet', png: row.png };
  }

  /** 小遊戲排行榜用：把登入 token 換成帳號本人的名字（沒登入或無效回空字串）。名字由伺服器決定，前端傳的暱稱不算。 */
  /** 發遊戲幣：holder 是 minigameViewer 驗證出的帳號名；target 是這個場次應得的總額，重送不會重複發。 */
  async gameGoldGrant(holder: string, game: string, target: number, ref: string): Promise<GameGoldResult> {
    const now = Date.now(), key = goldWalletKey(holder);
    const wallet = readWallet(await this.ctx.storage.get<GameGoldWallet>(key), now);
    const awarded = grantGold(wallet, game, target, ref, now);
    if (awarded > 0) await this.ctx.storage.put(key, wallet);
    return goldResult(wallet, awarded);
  }

  /** op:'status' 查自己的遊戲幣；op:'claim' 給沒有伺服器成績的遊戲（對決、足球）回報輸贏；op:'sync' 給翻身記、賽車、椅戰到底併入自己的金幣。 */
  private async gameGold(payload: ApiPayload): Promise<ApiResult> {
    const action = 'gameGold';
    const holder = await this.minigameViewer(sessionToken(payload));
    if (!holder) return { ok: false, action, error: '請先登入後才能領遊戲幣', reason: 'TOKEN_EXPIRED' };
    const now = Date.now(), key = goldWalletKey(holder);
    const wallet = readWallet(await this.ctx.storage.get<GameGoldWallet>(key), now);
    if (text(payload.op) === 'sync') {
      const game = text(payload.game), id = text(payload.batch);
      if ((game !== 'merge' && game !== 'kart' && game !== 'chair' && game !== 'heads') || !/^[a-z0-9]{6,24}$/.test(id)) return { ok: false, action, error: '遊戲資料不正確' };
      const { awarded, capped } = syncGold(wallet, game, { id, earn: Number(payload.earn), spend: Number(payload.spend), first: Number(payload.first) }, now);
      await this.ctx.storage.put(key, wallet);
      return { ok: true, action, ...goldResult(wallet, awarded), capped };
    }
    if (text(payload.op) !== 'claim') return { ok: true, action, ...goldResult(wallet, 0), log: wallet.log.slice(-20) };
    const game = text(payload.game), matchId = text(payload.matchId).slice(0, 40);
    if (!['duel', 'soccer'].includes(game) || !matchId) return { ok: false, action, error: '遊戲資料不正確' };
    const ref = `${game}:${matchId}`;
    if (wallet.refs.some(item => item[0] === ref)) return { ok: true, action, ...goldResult(wallet, 0) };
    if (now - (wallet.lastAt[game] || 0) < 45_000) return { ok: false, action, error: '領得太快了，請稍後再試' };
    const awarded = grantGold(wallet, game, goldFor(game, { win: payload.win === true }), ref, now);
    wallet.lastAt[game] = now;
    await this.ctx.storage.put(key, wallet);
    return { ok: true, action, ...goldResult(wallet, awarded) };
  }

  /** 丟鼠大賽道具：背包只存在雲端，要登入。op：status／buy／use／equip。 */
  private async mouseTossShop(payload: ApiPayload): Promise<ApiResult> {
    const action = 'mouseTossShop';
    const holder = await this.minigameViewer(sessionToken(payload));
    if (!holder) return { ok: false, action, error: '請先登入後才能使用道具商店', reason: 'TOKEN_EXPIRED' };
    const bagKey = tossBagKey(holder), walletKey = goldWalletKey(holder), op = text(payload.op);
    const bag = readBag(await this.ctx.storage.get<TossBag>(bagKey));
    const wallet = readWallet(await this.ctx.storage.get<GameGoldWallet>(walletKey), Date.now());
    let error = '';
    if (op === 'buy') {
      const before = wallet.balance;
      error = buyTossItem(bag, wallet, text(payload.item), Number(payload.qty), text(payload.requestId).slice(0, 40));
      if (wallet.balance !== before) wallet.log = [...wallet.log, { at: Date.now(), game: 'toss:買道具', amount: wallet.balance - before }].slice(-50);
      if (!error) await this.ctx.storage.put<unknown>({ [bagKey]: bag, [walletKey]: wallet });
    } else if (op === 'use' || op === 'equip') {
      error = op === 'use' ? useTossItem(bag, text(payload.item), text(payload.useId).slice(0, 40)) : equipTossItems(bag, payload.load);
      if (!error) await this.ctx.storage.put(bagKey, bag);
    }
    return { ok: !error, action, ...(error ? { error } : {}), stock: bag.stock, load: bag.load, balance: wallet.balance, prices: TOSS_PRICES, loadMax: TOSS_LOAD_MAX };
  }

  /** 年貨大亨：op open 進場、roll 擲骰、buy 買賣、cup 擲筊、ferry 渡船、store 買道具、use 用道具、stock 進貨、collect 收貨款、build 遠端擴建、reward 領任務骰子、claim 領結算獎勵（都要登入）；board 只看。規則在 newyear/rich-rules.js。 */
  private async newyearRich(payload: ApiPayload): Promise<ApiResult> {
    const action = 'newyearRich', op = text(payload.op), act = RICH_OPS.includes(op), holder = await this.minigameViewer(sessionToken(payload));
    if (act && !holder) return { ok: false, action, error: '請先登入才能一起玩', reason: 'TOKEN_EXPIRED' };
    let hidden: string[] = [];
    try { hidden = hiddenPeopleNames((await this.snapshot()).database); } catch { /* 讀不到就不隱藏 */ }
    // 從這裡讀到寫回中間不能 await 別的東西，才不會蓋掉同一時間別人的動作
    const now = Date.now(), blank = richNew(now), key = richKey(blank.season), state = (await this.ctx.storage.get<RichState>(key)) || blank;
    const done: RichDone = act ? richAct(state, holder, op, payload as unknown as Record<string, unknown>, now, () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296) : { ok: true, dirty: false };
    if (done.dirty) await this.ctx.storage.put(key, state);
    let gold: GameGoldResult | undefined;
    if (done.gold) gold = await this.gameGoldGrant(holder, 'rich', done.gold.target, done.gold.ref);
    if (done.prize) gold = await this.gameGoldGrant(holder, 'rich', done.prize, `rich:prize:${state.season}`);
    const view = richView(state, holder, hidden, now);
    return { ok: done.ok, action, me: holder, now, ...view, ...(done.ok ? {} : { error: done.error }), ...(done.ev ? { ev: done.ev } : {}), ...(done.deal ? { deal: done.deal } : {}), ...(gold ? { gold } : {}) } as ApiResult;
  }

  /** 走春牧羊：op open 進場、sync 送出走路與動作（要登入）；land 讀附近的花（不必登入）、shop 查遊戲幣、buy 商城買東西、pass 導航一日券。規則在 newyear/herd-rules.js。 */
  private async newyearHerd(payload: ApiPayload): Promise<ApiResult> {
    const action = 'newyearHerd', op = text(payload.op), body = payload as unknown as Record<string, unknown>, holder = await this.minigameViewer(sessionToken(payload));
    if (op !== 'land' && !holder) return { ok: false, action, error: '登入後才會存到雲端', reason: 'TOKEN_EXPIRED' };
    let hidden: string[] = [];
    try { hidden = hiddenPeopleNames((await this.snapshot()).database); } catch { /* 讀不到就不隱藏 */ }
    if (!(await this.ctx.storage.get(ISLE_KEY))) await this.ctx.storage.put(ISLE_KEY, herdCount((await this.ctx.storage.list<HerdLand>({ prefix: LAND_PREFIX })).values()));
    const now = Date.now(), roam = op === 'sync' && Array.isArray(body.path) ? herdTrail(await this.ctx.storage.get<Herd>(herdKey(holder)), body.path, now) : [];   // 離線導航經過的區也要讀出來
    const want = [...new Set([...herdRegions(op === 'sync' ? [...Object.keys((body.sown as object) || {}), ...Object.keys((body.wet as object) || {})] : body.regions), ...roam])], to = ['greet', 'post', 'say', 'talk'].includes(op) ? text(payload.to).slice(0, 20) : '', chat = op === 'say' || op === 'talk', keys = [FOLK_KEY, ISLE_KEY, GRAND_KEY, FIELD_KEY, WIRE_KEY, WAR_KEY, ...(holder ? [boxKey(holder)] : []), ...(chat && to && to !== holder ? [boxKey(to), threadKey(holder, to)] : []), ...want.map(landKey), ...(to && to !== holder ? [herdKey(to)] : [])];
    // 從這裡讀到寫回中間不能 await 別的東西，才不會蓋掉同一時間別人種的花
    const ask = [...(holder ? [herdKey(holder), goldWalletKey(holder)] : []), ...keys], got = new Map<string, unknown>(); for (const part of await Promise.all(Array.from({ length: Math.ceil(ask.length / 128) }, (_, i) => this.ctx.storage.get<unknown>(ask.slice(i * 128, i * 128 + 128))))) for (const [k, v] of part) got.set(k, v);   // 一次最多讀 128 筆
    const lands: Record<string, HerdLand> = {}, folk = herdSettle((got.get(FOLK_KEY) as HerdFolk | undefined) || {}), isle = got.get(ISLE_KEY) as HerdIsle, grand = (got.get(GRAND_KEY) as HerdGrand | undefined) || {}, field = (got.get(FIELD_KEY) as HerdGrand | undefined) || {};
    for (const r of want) { const l = got.get(landKey(r)) as HerdLand | undefined; if (l) { herdFade(l, now); lands[r] = l; } }
    const fort = (got.get(WAR_KEY) as WarState | undefined) || {}, war = () => warView(fort, holder, now);   // 據點
    // 公共頻道、私人訊息、動態：登入的人每次同步都順便帶回新內容
    const wire = wireOf(got.get(WIRE_KEY)), box = (got.get(boxKey(holder)) as Box | undefined) || {}, news = () => holder ? { wire: wireFor(wire, box, hidden, body.since, now) } : {};
    if (chat) {
      if (to && (to === holder || hidden.includes(to) || !(Object.hasOwn(folk, to) || Object.hasOwn(box, to)))) return { ok: false, action, now, error: '找不到這位同事' } as ApiResult;
      const thread = (got.get(threadKey(holder, to)) as Thread | undefined) || { l: [] }, theirs = (got.get(boxKey(to)) as Box | undefined) || {}; let error = '';
      if (op === 'say') { const r = to ? whisper(thread, box, theirs, holder, to, body.s, body.id, now) : herdSay(wire, holder, body.s, body.id, now); error = r.error || ''; if (r.fresh) await this.ctx.storage.put<unknown>(to ? { [threadKey(holder, to)]: thread, [boxKey(holder)]: box, [boxKey(to)]: theirs } : { [WIRE_KEY]: wire }); }
      else if (to && herdSeen(box, to)) await this.ctx.storage.put(boxKey(holder), box);
      return { ok: !error, action, me: holder, now, ...news(), ...(to ? { thread: { to, l: thread.l } } : {}), ...(error ? { error } : {}) } as ApiResult;
    }
    if (op === 'land') return { ok: true, action, now, ...news(), war: war(), isle, grand, field, folk: herdFolkFor(folk, holder, hidden), land: Object.fromEntries(want.map(r => [r, lands[r]?.c || {}])), age: Object.fromEntries(want.map(r => [r, lands[r]?.t || {}])) } as ApiResult;
    const saved = got.get(herdKey(holder)) as Herd | undefined, herd = saved || herdNew(now);
    const purse = readWallet(got.get(goldWalletKey(holder)) as GameGoldWallet | undefined, now);
    herd.guard = guardOf(fort, holder, now);   // 留在據點的羊不在身邊；被搶走或滿 3 天就自己回來
    if (op === 'war') {
      const r = warAct(herd, fort, holder, (body.a || {}) as Record<string, unknown>, now, { area: herdArea(isle) }) as { error?: string; done?: string; win?: boolean; size?: string; from?: string };
      if (!r.error) {
        const i = Number((body.a as Record<string, unknown>).i), feed = r.done === 'hold' && r.size === 'l' ? 'hold' : r.done === 'fight' && r.win ? 'take' : '';
        if (feed) happen(wire, [{ n: holder, k: feed, v: i }], now);
        herdMark(folk, holder, herd, now);
        await this.ctx.storage.put<unknown>({ [herdKey(holder)]: herd, [WAR_KEY]: fort, [FOLK_KEY]: folk, ...(feed ? { [WIRE_KEY]: wire } : {}) });
      }
      return { ok: !r.error, action, me: holder, now, you: herd, ...news(), war: war(), result: r, ...(r.error ? { error: r.error } : {}) } as ApiResult;
    }
    if (op === 'shop') return { ok: true, action, me: holder, now, balance: purse.balance } as ApiResult;
    if (op === 'buy') {   // 扣遊戲幣和拿到東西同一次寫入
      const g = text(payload.item).slice(0, 20), r = herdBuy(herd, purse.balance, g, text(body.b).slice(0, 20), text(body.id), now);
      if (r.price) { purse.balance -= r.price; purse.log = [...purse.log, { at: now, game: `herd:買${g}`, amount: -r.price }].slice(-50); herdMark(folk, holder, herd, now); await this.ctx.storage.put<unknown>({ [herdKey(holder)]: herd, [goldWalletKey(holder)]: purse, [FOLK_KEY]: folk }); }
      return { ok: !r.error, action, me: holder, now, you: herd, balance: purse.balance, ...(r.error ? { error: r.error } : {}) } as ApiResult;
    }
    if (op === 'pass') {   // 導航一日券：扣遊戲幣和到期時間同一次寫入
      const r = herdPass(herd, purse.balance, body.from, body.to, body.price, now); if (r.price) { purse.balance -= r.price; purse.log = [...purse.log, { at: now, game: 'herd:導航一日券', amount: -r.price }].slice(-50); }
      if (!r.error) await this.ctx.storage.put<unknown>({ [herdKey(holder)]: herd, ...(r.price ? { [goldWalletKey(holder)]: purse } : {}) });
      return { ok: !r.error, action, me: holder, now, you: herd, balance: purse.balance, ...(r.error ? { error: r.error } : {}) } as ApiResult;
    }
    if (op === 'ride') {
      const r = herdRide(herd, body.to, isle); if (!r.error) { herdMark(folk, holder, herd, now); await this.ctx.storage.put<unknown>({ [herdKey(holder)]: herd, [FOLK_KEY]: folk }); }
      return { ok: !r.error, action, me: holder, now, you: herd, ...r } as ApiResult;
    }
    if (op === 'greet' || op === 'post') {
      const other = got.get(herdKey(to)) as Herd | undefined, hi = hidden.includes(to) ? { error: '找不到這位同事' } : op === 'post' ? herdPost(herd, holder, to, other, folk, text(payload.c), Number(payload.w), now) : herdGreet(herd, holder, to, other, folk, now);
      if (!hi.error) await this.ctx.storage.put<unknown>({ [herdKey(holder)]: herd, [herdKey(to)]: other });
      return { ok: !hi.error, action, me: holder, now, you: herd, ...hi } as ApiResult;
    }
    const done = op === 'sync' ? herdSync(herd, holder, body, lands, now, isle, grand, field) : { ok: true, dirty: goHome(herd, herdArea(isle)) || !saved, grown: false, tilled: false, changed: [] as string[], error: '', gold: [] as Array<[string, number]> };
    const paid = warSettle(herd, fort, holder, now); if (paid.length) done.dirty = true;   // 昨天就守著的據點領獎勵
    // 派羊搬回來的遊戲幣和進度同一次寫入，不會只存一半
    let gold: GameGoldResult | undefined; const more: Record<string, unknown> = {};
    if (done.gold.length) { const wallet = purse; let sum = 0; for (const [ref, n] of done.gold) sum += grantGold(wallet, 'herd', n, `herd:${ref}`, now); more[goldWalletKey(holder)] = wallet; gold = goldResult(wallet, sum); }
    if (done.changed.length) more[ISLE_KEY] = isle; if (done.grown) more[GRAND_KEY] = grand; if (done.tilled) more[FIELD_KEY] = field;
    if (op === 'sync' && done.dirty) { herdMark(folk, holder, herd, now); more[FOLK_KEY] = folk; }
    if ('news' in done && done.news?.length ? happen(wire, done.news.map(q => ({ n: holder, ...q })), now) : op === 'open' && arrive(wire, holder, folk[holder]?.at || 0, now)) more[WIRE_KEY] = wire;
    if (done.dirty || more[WIRE_KEY]) { const all = Object.entries<unknown>({ [herdKey(holder)]: herd, ...more, ...Object.fromEntries(done.changed.map(r => [landKey(r), lands[r]])) }); await Promise.all(Array.from({ length: Math.ceil(all.length / 128) }, (_, i) => this.ctx.storage.put<unknown>(Object.fromEntries(all.slice(i * 128, i * 128 + 128))))); }   // 一次最多寫 128 筆；中間沒有等別的事，會當成同一次寫入
    return { ok: done.ok, action, me: holder, now, you: herd, ...news(), war: war(), ...(paid.length ? { paid } : {}), isle, grand, field, folk: herdFolkFor(folk, holder, hidden), balance: purse.balance, ...(gold ? { gold } : {}), ...(done.error ? { error: done.error } : {}) } as ApiResult;
  }

  /** 年貨大街（各款對照表在 newyear-games.ts）：op start 領場次編號、op save 交成績並發遊戲幣（兩者都要登入，名字取自登入身分）；其他 op 只讀排行。 */
  private async newyearGame(payload: ApiPayload, action: string): Promise<ApiResult> {
    const game = NEWYEAR_GAMES[action], op = text(payload.op), now = Date.now();
    const holder = await this.minigameViewer(sessionToken(payload));
    if (['start', 'save', 'claim'].includes(op) && !holder) return { ok: false, action, error: '請先登入後才會列入紀錄', reason: 'TOKEN_EXPIRED' };
    if (op === 'start') {
      const { runs, run } = openRain(await this.ctx.storage.get<RainRun[]>(game.runsKey(holder)), crypto.randomUUID(), now);
      await this.ctx.storage.put(game.runsKey(holder), runs);
      return { ok: true, action, runId: run.id, noon: run.noon, now };
    }
    let board = (await this.ctx.storage.get<NewyearBoard>(game.boardKey)) || {}, gold: GameGoldResult | undefined, extra = {};
    if (op === 'save') {
      const runId = text(payload.runId), again = Boolean(runId) && board[holder]?.lastRun === runId;
      if (!again) {
        const done = game.close(board, holder, await this.ctx.storage.get<RainRun[]>(game.runsKey(holder)), payload, now);
        if (!done.ok) return { ok: false, action, error: done.error };
        // 上面讀 runs 時別人可能剛好也交了成績，重新讀一次再寫，免得蓋掉（共用血量靠這份加總）
        board = { ...((await this.ctx.storage.get<NewyearBoard>(game.boardKey)) || {}), [holder]: done.player };
        await this.ctx.storage.put({ [game.boardKey]: board, [game.runsKey(holder)]: done.runs });
        extra = { record: done.record, noon: done.run.noon };
      }
      gold = await this.gameGoldGrant(holder, game.gold, again ? 0 : goldFor(game.gold, { score: Number(payload.score) }), `${game.gold}:${runId}`);
    }
    if (op === 'claim' && action === 'newyearBeast') {
      // 年獸擊退獎勵：碰到每日上限只發一部分時，剩下的隔天可以再領
      const beasts = board as BeastBoard, due = beastDue(beasts, holder, now);
      if (!due) return { ok: false, action, error: '目前沒有可以領的擊退獎勵' };
      const player = beasts[holder];
      gold = await this.gameGoldGrant(holder, 'beast', due, `beast:win:${player.claimed}`);
      if (gold.awarded > 0) { const fresh = (await this.ctx.storage.get<BeastBoard>(game.boardKey)) || beasts; board = { ...fresh, [holder]: { ...fresh[holder], claimed: player.claimed + gold.awarded } } as BeastBoard; await this.ctx.storage.put(game.boardKey, board); }
    }
    let hidden: string[] = [];
    try { hidden = hiddenPeopleNames((await this.snapshot()).database); } catch { /* 讀不到就不隱藏 */ }
    return { ok: true, action, me: holder, now, noonNow: isNoonRain(now), rows: game.rows(board, hidden, now), ...(game.extra?.(board, holder, now) || {}), ...extra, ...(gold ? { gold } : {}) };
  }

  /** 頭頭是道每週排名（台北時間週一起算）：所有人讀得到；送成績要登入（minigameViewer），每人每週只留最高分，存 DO storage。
   *  2026-12-20 起分兩個榜：經典模式 mode≠'stage'（沿用 heads-rank:<週>）、闖關模式 mode='stage'（heads-rank-stage:<週>）。 */
  private async headsRank(payload: ApiPayload): Promise<ApiResult> {
    const action = 'headsRank';
    const d = new Date(Date.now() + 8 * 3600_000), day = (d.getUTCDay() + 6) % 7;
    const week = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)).toISOString().slice(0, 10);
    const stageMode = text(payload.mode) === 'stage', prefix = stageMode ? 'heads-rank-stage:' : 'heads-rank:';
    type RankRow = { name: string; score: number; main: string; at: number };
    const key = prefix + week;
    let list = (await this.ctx.storage.get<RankRow[]>(key)) || [];
    if (text(payload.op) === 'profile') {
      // 點排名上的人看個人數據：所有人讀得到，只回公開欄位（不含遊戲幣、每日任務、轉蛋券）；經典與闖關各自的名次都回
      const who = text(payload.name).slice(0, 12);
      if (!who) return { ok: false, action, error: '缺少名字' } as ApiResult;
      const saves = await this.ctx.storage.list<HeadsSave>({ prefix: 'heads-save:' });
      const s = saves.get('heads-save:' + who);
      const part = (rows: RankRow[], field: 'best' | 'sbest') => {
        const sorted = rows.slice().sort((a, b) => b.score - a.score), wi = sorted.findIndex(e => e.name === who);
        const bests = [...saves.values()].map(v => v?.[field] || 0).filter(v => v > 0);
        const best = Math.max(s?.[field] || 0, wi >= 0 ? sorted[wi].score : 0);
        return { best, bestRank: best > 0 ? bests.filter(v => v > best).length + 1 : 0, players: Math.max(bests.length, best > 0 ? 1 : 0),
          weekScore: wi >= 0 ? sorted[wi].score : 0, weekRank: wi + 1, weekPlayers: sorted.length, weekMain: wi >= 0 ? sorted[wi].main : '' };
      };
      const classic = part(stageMode ? (await this.ctx.storage.get<RankRow[]>('heads-rank:' + week)) || [] : list, 'best');
      const stage = part(stageMode ? list : (await this.ctx.storage.get<RankRow[]>('heads-rank-stage:' + week)) || [], 'sbest');
      const st = s?.stages || {}, cleared = [1, 2, 3].map(lv => Object.values(st).filter(v => v >= lv).length);
      const left = this.pixelOfficeLeft(), main = [s?.main, classic.weekMain, stage.weekMain].find(m => m && !left.includes(m)) || '';   // 離職同仁不顯示、不算收集數
      return { ok: true, action, week, profile: {
        name: who, cloud: Boolean(s), main, mainLv: s?.owned?.[main]?.lv || 0, owned: s ? Object.keys(s.owned).filter(id => !left.includes(id)).length : 0,
        ...classic, stage: { ...stage, cleared }, stats: s?.stats || {}
      } } as ApiResult;
    }
    if (text(payload.op) === 'save') {
      const name = await this.minigameViewer(sessionToken(payload));
      if (!name) return { ok: false, action, error: '請先登入前台帳號' } as ApiResult;
      const score = Math.floor(Number(payload.score));
      if (!Number.isFinite(score) || score < 1 || score > 5_000_000) return { ok: false, action, error: '成績不正確' } as ApiResult;
      const main = text(payload.main).slice(0, 12);
      const i = list.findIndex(e => e.name === name);
      if (i < 0) list.push({ name, score, main, at: Date.now() });
      else if (score > list[i].score) list[i] = { name, score, main, at: Date.now() };
      list = list.sort((a, b) => b.score - a.score).slice(0, 100);
      await this.ctx.storage.put(key, list);
      // 上上週以前的榜清掉，storage 不無限長
      const old = new Date(Date.parse(week) - 14 * 86400_000).toISOString().slice(0, 10);
      await this.ctx.storage.delete(prefix + old);
    }
    const left = this.pixelOfficeLeft();
    return { ok: true, action, week, left, ranks: list.filter(e => !left.includes(e.name)).slice(0, 30).map((e, i) => ({ rank: i + 1, name: e.name, score: e.score, main: left.includes(e.main) ? '' : e.main })) } as ApiResult;
  }

  /** 頭頭是道雲端存檔：登入的人送上本機進度，和雲端的只增不減地合併後回傳 */
  private async headsSave(payload: ApiPayload): Promise<ApiResult> {
    const action = 'headsSave';
    const name = await this.minigameViewer(sessionToken(payload));
    if (!name) return { ok: false, action, error: '請先登入前台帳號' } as ApiResult;
    const key = 'heads-save:' + name;
    const old = await this.ctx.storage.get<HeadsSave>(key);
    if (text(payload.op) !== 'sync') return { ok: true, action, save: old || null } as ApiResult;
    const merged = mergeHeadsSave(old, cleanHeadsSave(payload.save));
    await this.ctx.storage.put(key, merged);
    return { ok: true, action, save: merged, left: this.pixelOfficeLeft() } as ApiResult;
  }

  /** 頭頭是道「發起挑戰」（事後比分）：op create／list／reply，要登入；資料只在 DO storage，7 天過期 */
  private async headsChallenge(payload: ApiPayload): Promise<ApiResult> {
    const action = 'headsChallenge';
    const me = await this.minigameViewer(sessionToken(payload));
    if (!me) return { ok: false, action, error: '請先登入前台帳號' } as ApiResult;
    const now = Date.now(), op = text(payload.op);
    let list = pruneChallenges((await this.ctx.storage.get<HeadsChallenge[]>('heads-chal')) || [], now);
    const p = payload as unknown as Record<string, unknown>;
    if (op === 'create') {
      const c = createChallenge(list, me, p, now, now.toString(36) + Math.random().toString(36).slice(2, 7));
      if (typeof c === 'string') return { ok: false, action, error: c } as ApiResult;
      list = [...list, c]; await this.ctx.storage.put('heads-chal', list);
      return { ok: true, action, challenge: c, ...challengesFor(list, me) } as ApiResult;
    }
    if (op === 'reply') {
      const c = list.find(x => x.id === text(payload.id));
      if (!c) return { ok: false, action, error: '這張挑戰書已經過期了' } as ApiResult;
      const err = replyChallenge(c, me, p, now);
      if (err) return { ok: false, action, error: err } as ApiResult;
      await this.ctx.storage.put('heads-chal', list);
      return { ok: true, action, challenge: c, ...challengesFor(list, me) } as ApiResult;
    }
    return { ok: true, action, me, ...challengesFor(list, me) } as ApiResult;
  }

  /** 頭頭是道雙人等待名單：op wait（登記／續約）、leave（離開）、其他＝只看名單 */
  private async headsLobby(payload: ApiPayload): Promise<ApiResult> {
    const action = 'headsLobby';
    const me = await this.minigameViewer(sessionToken(payload));
    if (!me) return { ok: false, action, error: '請先登入前台帳號' } as ApiResult;
    const now = Date.now(), op = text(payload.op), p = payload as unknown as Record<string, unknown>;
    if (op === 'wait') { const err = lobbyWait(this.headsLobbyMap, me, p, now); if (err) return { ok: false, action, error: err } as ApiResult; }
    if (op === 'leave') this.headsLobbyMap.delete(me);
    return { ok: true, action, me, waiting: lobbyList(this.headsLobbyMap, me, p.kind, now) } as ApiResult;
  }

  async minigameViewer(token: string): Promise<string> {
    if (!token) return '';
    try {
      const session = await this.sessionFor({ token } as ApiPayload);
      return text(session?.user || session?.account?.split('@')[0]).slice(0, 12);
    } catch { return ''; }
  }

  private async pixelOfficeStoryViewer(payload: ApiPayload): Promise<string> {
    const session = await this.sessionFor(payload);
    const viewer = text(session?.user || session?.account?.split('@')[0]).slice(0, 20);
    if (!viewer) throw new Error('請先登入前台帳號，才能按讚與留言');
    return viewer;
  }

  private async pixelOfficeStoryReact(payload: ApiPayload): Promise<ApiResult> {
    const row = this.pixelOfficeStoryRow(text(payload.id));
    const viewer = await this.pixelOfficeStoryViewer(payload);
    const likes = this.pixelOfficeStoryList(row.likes);
    const at = likes.indexOf(viewer);
    if (at >= 0) likes.splice(at, 1); else likes.push(viewer);
    const version = this.pixelOfficeTouchStory(row.id, { likes: JSON.stringify(likes) });
    this.pixelOfficeMirrorLater(row.id);
    return { ok: true, action: 'pixelOfficeStoryReact', version, stories: this.pixelOfficeActiveStories() };
  }

  private async pixelOfficeStoryComment(payload: ApiPayload): Promise<ApiResult> {
    const row = this.pixelOfficeStoryRow(text(payload.id));
    const viewer = await this.pixelOfficeStoryViewer(payload);
    const body = text(payload.text).replace(/\s+/g, ' ');
    if (!body || body.length > PIXEL_STORY_COMMENT_MAX_CHARS) throw new Error(`留言必須為 1–${PIXEL_STORY_COMMENT_MAX_CHARS} 字`);
    const comments = this.pixelOfficeStoryComments(row.comments);
    if (comments.length >= PIXEL_STORY_MAX_COMMENTS) throw new Error('這則動態的留言已達上限');
    comments.push({ id: crypto.randomUUID(), name: viewer, text: body, createdAt: new Date().toISOString() });
    const version = this.pixelOfficeTouchStory(row.id, { comments: JSON.stringify(comments) });
    this.pixelOfficeMirrorLater(row.id);
    return { ok: true, action: 'pixelOfficeStoryComment', version, stories: this.pixelOfficeActiveStories() };
  }

  /** 被動記錄「已讀」：同一個名字只算一次，沒有變動就不驚動任何人的畫面。 */
  private async pixelOfficeStoryView(payload: ApiPayload): Promise<ApiResult> {
    const row = this.pixelOfficeStoryRow(text(payload.id));
    const viewer = await this.pixelOfficeStoryViewer(payload);
    const viewers = this.pixelOfficeStoryList(row.viewers);
    if (viewers.includes(viewer)) return { ok: true, action: 'pixelOfficeStoryView', changed: false };
    viewers.push(viewer);
    this.ctx.storage.sql.exec('UPDATE pixel_office_stories SET viewers = ? WHERE id = ?', JSON.stringify(viewers), row.id);
    this.pixelOfficeMirrorLater(row.id);
    return { ok: true, action: 'pixelOfficeStoryView', changed: true };
  }

  private pixelOfficeStoryRemove(payload: ApiPayload): ApiResult {
    const row = this.pixelOfficeStoryRow(text(payload.id));
    // 提前下架＝現在就到期。內容先留著，等備份到 Google Drive 之後才由 pixelOfficeActiveStories 清掉。
    const version = this.pixelOfficeTouchStory(row.id, {});
    this.ctx.storage.sql.exec('UPDATE pixel_office_stories SET hidden = 1, expires_at = ? WHERE id = ?', Math.min(Number(row.expires_at), Date.now()), row.id);
    this.pixelOfficeMirrorLater(row.id);
    return { ok: true, action: 'pixelOfficeStoryRemove', version, stories: this.pixelOfficeActiveStories() };
  }

  /* ---------------------------------------------------------------------------------------------
   * 平台幣（2026-10-05）。規則見 coins.ts：完成案件積分 1 點＝1 點平台幣（2026/10/01 起）、每次 AI 服裝生成扣 200 點、
   * 設計師之間可以互轉（立即入帳）。帳本只新增不修改，每筆帶上一筆的雜湊；後台可以驗證與調整（調整也是一筆紀錄）。
   * 扣點與退回只有「服裝生成器」那個 Worker 能呼叫（要帶 COIN_SERVICE_KEY），使用者自己打 API 不能退錢給自己。
   * ------------------------------------------------------------------------------------------- */
  private coinDesignerName(database: DatabaseSnapshot, session: SessionRecord | null): string {
    if (!session) return '';
    const row = settingsRow(database, session.account || session.user);
    const name = text(row?.['名字']);
    return PIXEL_OFFICE_NAMES.includes(name) ? name : '';
  }

  /** 企劃部、專案部同仁（2026-10-15 起也有平台幣）：帳本的持有人就是設定表的「名字」。 */
  private coinStaffRows(database: DatabaseSnapshot): Row[] {
    return (database.tables['設定']?.rows || []).filter(row => isStaffDepartment(row['部門']) && text(row['名字']) && !PIXEL_OFFICE_NAMES.includes(text(row['名字'])));
  }

  /** 這個登入者在帳本裡的持有人：設計師用 Pixel Office 的名字，企劃／專案同仁用設定表的名字；沒有錢包回傳空字串。 */
  private coinHolderName(database: DatabaseSnapshot, session: SessionRecord | null): string {
    const designer = this.coinDesignerName(database, session);
    if (designer || !session) return designer;
    const row = settingsRow(database, session.account || session.user);
    const name = text(row?.['名字']);
    return row && isStaffDepartment(row['部門']) && name ? name : '';
  }

  /** 專案負責人欄位寫的可能是名字、顯示名或帳號：對到企劃／專案同仁的持有人名字。 */
  private coinStaffHolderByLabel(database: DatabaseSnapshot, label: string): string {
    const needle = text(label).toLowerCase();
    if (!needle) return '';
    const row = this.coinStaffRows(database).find(item => [item['名字'], item['顯示名'], text(item['帳號']).split('@')[0]].some(value => text(value).toLowerCase() === needle));
    return row ? text(row['名字']) : '';
  }

  private isCoinHolder(database: DatabaseSnapshot, holder: string): boolean {
    return PIXEL_OFFICE_NAMES.includes(holder) || this.coinStaffRows(database).some(row => text(row['名字']) === holder);
  }

  private coinBalance(holder: string): number {
    const row = this.ctx.storage.sql.exec<{ total: number | null }>('SELECT SUM(amount) AS total FROM coin_ledger WHERE holder = ?', holder).toArray()[0];
    return Number(row?.total) || 0;
  }

  private coinEntries(): CoinEntry[] {
    return this.ctx.storage.sql.exec<CoinEntry>('SELECT * FROM coin_ledger ORDER BY seq ASC').toArray();
  }

  private coinPublic(entry: CoinEntry): Row {
    return {
      seq: entry.seq, id: entry.id, at: new Date(entry.at).toISOString(), kind: entry.kind, label: COIN_KIND_LABEL[entry.kind as CoinKind] || entry.kind,
      holder: entry.holder, amount: tenthsToCoins(entry.amount), counterparty: entry.counterparty, ref: entry.ref, memo: entry.memo, actor: entry.actor,
      hash: entry.hash.slice(0, 12)
    };
  }

  /** 依序新增帳本紀錄。precheck 在同一把鎖裡先檢查（例如餘額夠不夠），之後才算雜湊與寫入，不會被別的扣款插隊。 */
  private async coinAppend(inputs: Array<{ kind: CoinKind; holder: string; amount: number; counterparty?: string; ref?: string; memo?: string; actor?: string }>, precheck?: () => void): Promise<CoinEntry[]> {
    return this.serialized(() => this.coinAppendLocked(inputs, precheck));
  }

  /** 已持有 serialized 鎖時用（福利品競標在同一把鎖裡連續寫帳本與競標資料）；extra 在同一個交易內執行。 */
  private async coinAppendLocked(inputs: Array<{ kind: CoinKind; holder: string; amount: number; counterparty?: string; ref?: string; memo?: string; actor?: string }>, precheck?: () => void, extra?: () => void): Promise<CoinEntry[]> {
    {
      precheck?.();
      const sql = this.ctx.storage.sql;
      let prev = sql.exec<{ hash: string }>('SELECT hash FROM coin_ledger ORDER BY seq DESC LIMIT 1').toArray()[0]?.hash || '';
      const built: CoinEntry[] = [];
      for (const input of inputs) {
        const base = { id: crypto.randomUUID(), at: Date.now(), kind: input.kind, holder: input.holder, amount: input.amount, counterparty: input.counterparty || '', ref: input.ref || '', memo: input.memo || '', actor: input.actor || '' };
        const hash = await coinHash(prev, base);
        built.push({ seq: 0, ...base, prev_hash: prev, hash });
        prev = hash;
      }
      this.ctx.storage.transactionSync(() => {
        for (const entry of built) {
          sql.exec(
            'INSERT INTO coin_ledger(id, at, kind, holder, amount, counterparty, ref, memo, actor, prev_hash, hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            entry.id, entry.at, entry.kind, entry.holder, entry.amount, entry.counterparty, entry.ref, entry.memo, entry.actor, entry.prev_hash, entry.hash
          );
        }
        extra?.();
      });
      return built;
    }
  }

  /** 班長（管理者與 Machi）處罰：坐在自己的位置上整整 N 天，不能移動、變裝；人物上方顯示原因與剩餘天數。days = 0 解除。 */
  private async pixelOfficePunish(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireSession(session);
    const isMonitor = hasCapability(database, current, 'database.manage') || this.coinDesignerName(database, current) === 'Machi';
    if (!isMonitor) throw new Error('只有班長（管理者與 Machi）可以處罰');
    const name = text(payload.name);
    if (!this.pixelOfficeKnownName(name)) throw new Error('找不到這位同仁');
    const days = Math.round(Number(payload.days));
    if (!Number.isFinite(days) || days < 0 || days > 30) throw new Error('天數請填 0（解除）到 30');
    const row = this.ctx.storage.sql.exec<{ state: string }>('SELECT state FROM pixel_office_people WHERE name = ?', name).toArray()[0];
    let state: Row = {};
    try { state = row ? JSON.parse(row.state) as Row : {}; } catch { state = {}; }
    if (days === 0) delete state.punish;
    else {
      const reason = text(payload.reason).replace(/\s+/g, ' ').slice(0, 30);
      if (reason.length < 2) throw new Error('請寫下處罰原因（至少 2 個字）');
      const now = Date.now(), parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(now)).map(part => [part.type, part.value]));
      const dayStart = Date.parse(`${parts.year}-${parts.month}-${parts.day}T00:00:00+08:00`);
      state.punish = { reason, days, from: now, until: dayStart + days * 86_400_000, by: current.account };
      const staffSeat = this.pixelOfficeStaff().find(item => item.name === name);
      const seat = PIXEL_OFFICE_DESIGNER_SEATS[name] || (staffSeat ? PIXEL_OFFICE_STAFF_SEAT_POS[staffSeat.seat] : null);
      if (seat) { state.x = seat[0]; state.y = seat[1]; state.dir = 'down'; }
      delete state.action;
    }
    const now = Math.max(Date.now(), this.pixelOfficeVersion() + 1);
    if (row) this.ctx.storage.sql.exec('UPDATE pixel_office_people SET state = ?, updated_at = ? WHERE name = ?', JSON.stringify(state), now, name);
    else this.ctx.storage.sql.exec('INSERT INTO pixel_office_people(name, state, photo, photo_version, updated_at) VALUES (?, ?, ?, ?, ?)', name, JSON.stringify(state), '', 0, now);
    return { ok: true, action: 'pixelOfficePunish', name, punish: state.punish || null, version: now };
  }

  /** 企劃／專案同仁完成「個人形象」後的頭像快照：存成他們的站內頭像（首頁、側邊欄頭像框用）。設計師自己的快照走 pixelOfficeAvatarSnapshot。 */
  private personaAvatarSnapshot(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): ApiResult {
    const current = this.requireSession(session);
    const row = settingsRow(database, current.account || current.user);
    const department = normalizeDepartmentName(row?.['部門']);
    if (!isStaffDepartment(department) && !hasCapability(database, current, 'database.manage')) throw new Error('找不到你的同仁資料，無法建立個人形象');
    const name = text(row?.['名字']) || text(current.user) || text(current.account);
    if (!name || PIXEL_OFFICE_NAMES.includes(name)) throw new Error('設計師請使用元宇宙的頭像快照');
    const lookKey = text(payload.lookKey) || 'persona';
    if (!/^[\w:|.@-]{1,140}$/.test(lookKey)) throw new Error('造型代碼不正確');
    const match = text(payload.png).match(/^data:image\/png;base64,([A-Za-z0-9+/=]+)$/);
    if (!match || match[1].length > 150_000) throw new Error('頭像圖片不正確或太大');
    const now = Date.now(), sql = this.ctx.storage.sql;
    const before = sql.exec<{ look_key: string }>('SELECT look_key FROM pixel_office_avatar_current WHERE name = ?', name).toArray()[0];
    sql.exec('INSERT INTO pixel_office_avatars (name, look_key, png, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(name, look_key) DO UPDATE SET png = excluded.png, updated_at = excluded.updated_at', name, lookKey, match[1], now);
    sql.exec('INSERT INTO pixel_office_avatar_current (name, look_key, updated_at) VALUES (?, ?, ?) ON CONFLICT(name) DO UPDATE SET look_key = excluded.look_key, updated_at = excluded.updated_at', name, lookKey, now);
    // 元宇宙座位：完成角色的企劃／專案同仁依序入座，造型用剛做好的頭像與身體（之後可以在元宇宙裡自己換）
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    let seat = -1;
    if (isStaffDepartment(department) && uuid.test(text(payload.headId)) && uuid.test(text(payload.outfitId))) {
      seat = this.pixelOfficeAssignSeat(name, current.account);
      if (seat >= 0) {
        const look = { outfit: `c:${text(payload.outfitId)}`, cap: '', glasses: '', head: `h:${text(payload.headId)}` };
        const existing = sql.exec<{ state: string }>('SELECT state FROM pixel_office_people WHERE name = ?', name).toArray()[0];
        let state: Row = {};
        try { state = existing ? JSON.parse(existing.state) as Row : {}; } catch { state = {}; }
        if (!state.look) state.look = look;
        if (!state.status) state.status = 'present';
        const version = Math.max(now, this.pixelOfficeVersion() + 1);
        if (existing) sql.exec('UPDATE pixel_office_people SET state = ?, updated_at = ? WHERE name = ?', JSON.stringify(state), version, name);
        else sql.exec('INSERT INTO pixel_office_people(name, state, photo, photo_version, updated_at) VALUES (?, ?, ?, ?, ?)', name, JSON.stringify(state), '', 0, version);
      }
    }
    return { ok: true, action: 'personaAvatarSnapshot', name, version: now, seat, changed: !before || before.look_key !== lookKey };
  }

  /** 設定表裡的企劃／專案／呈鈺顧問同仁若還沒排進元宇宙座位，就排進下一個空座位、狀態在座。回傳座位；-1＝座位滿了；-2＝設定表沒有這位同仁或不是這幾個部門。 */
  private seatStaffFromSettings(name: string, database: DatabaseSnapshot): number {
    const row = (database.tables['設定']?.rows || []).find(item => text(item['名字']) === name);
    const department = normalizeDepartmentName(row?.['部門']);
    if (!row || !isStaffDepartment(department)) return -2;
    const sql = this.ctx.storage.sql;
    const seat = this.pixelOfficeAssignSeat(name, text(row['帳號']));
    if (seat < 0) return -1;
    const existing = sql.exec<{ state: string }>('SELECT state FROM pixel_office_people WHERE name = ?', name).toArray()[0];
    let state: Row = {};
    try { state = existing ? JSON.parse(existing.state) as Row : {}; } catch { state = {}; }
    if (!state.status) state.status = 'present';
    const pos = PIXEL_OFFICE_STAFF_SEAT_POS[seat];
    if (pos && state.x === undefined) { state.x = pos[0]; state.y = pos[1]; state.dir = 'down'; }
    const version = Math.max(Date.now(), this.pixelOfficeVersion() + 1);
    sql.exec('INSERT INTO pixel_office_people(name, state, photo, photo_version, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(name) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at', name, JSON.stringify(state), '', 0, version);
    return seat;
  }

  /** 管理者在角色工坊代同事發佈角色後，直接幫他完成「入座」：企劃部／專案部／呈鈺顧問的同仁排進下一個空座位、狀態在座（不用本人再登入走完最後一步）。已有座位就不動。 */
  private characterSeatFor(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): ApiResult {
    const current = this.requireSession(session);
    if (!hasCapability(database, current, 'database.manage')) throw new Error('只有管理者可以幫同事完成設定');
    const name = text(payload.name);
    if (!name || PIXEL_OFFICE_NAMES.includes(name)) return { ok: true, action: 'characterSeatFor', name, seat: -1, skipped: true };
    const seat = this.seatStaffFromSettings(name, database);
    if (seat === -2) return { ok: true, action: 'characterSeatFor', name, seat: -1, skipped: true };
    if (seat === -1) return { ok: true, action: 'characterSeatFor', name, seat: -1, full: true };
    return { ok: true, action: 'characterSeatFor', name, seat };
  }

  /** 角色工坊「發佈給誰」的名單：Pixel Office 12 位人物＋帳號設定（設定表）裡所有有名字的人員（不分部門）。只有管理者能讀。 */
  private characterRoster(database: DatabaseSnapshot, session: SessionRecord | null): ApiResult {
    const current = this.requireSession(session);
    if (!hasCapability(database, current, 'database.manage')) throw new Error('只有管理者可以讀取人員名單');
    const hidden = new Set(hiddenPeopleNames(database));
    const all = [...PIXEL_OFFICE_NAMES, ...(database.tables['設定']?.rows || []).map(row => text(row['名字']))].filter(Boolean);
    // 隱藏的人（測試帳號，例如「設計測試組」）排在最後但仍列入：角色工坊「設為預設／發佈」會用這份名單驗名字，只有管理者讀得到，管理者要能幫測試帳號切換人物
    const names = [...all.filter(name => !hidden.has(name)), ...all.filter(name => hidden.has(name))];
    return { ok: true, action: 'characterRoster', names: [...new Set(names)] };
  }

  private async coinMe(database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireSession(session);
    const name = this.coinHolderName(database, current);
    const pixelDesigner = Boolean(this.coinDesignerName(database, current));
    const admin = hasCapability(database, current, 'database.manage');
    const recent = name
      ? this.ctx.storage.sql.exec<CoinEntry>('SELECT * FROM coin_ledger WHERE holder = ? ORDER BY seq DESC LIMIT 30', name).toArray().map(entry => this.coinPublic(entry))
      : [];
    return {
      ok: true, action: 'coinMe', account: current.account, name, designer: Boolean(name), pixelDesigner, admin,
      department: normalizeDepartmentName(settingsRow(database, current.account || current.user)?.['部門']),
      settingsName: text(settingsRow(database, current.account || current.user)?.['名字']),   // 帳號設定裡的名字（沒有平台幣的帳號，例如測試員，角色工坊用它當發佈名字）
      balance: name ? tenthsToCoins(this.coinBalance(name)) : 0,
      spendPerGeneration: tenthsToCoins(COIN_SPEND_PER_GENERATION), spendPerRegeneration: tenthsToCoins(COIN_SPEND_PER_REGENERATION), startDate: COIN_START_DATE,
      recent, directory: [...PIXEL_OFFICE_NAMES, ...this.coinStaffRows(database).map(row => text(row['名字']))].filter(item => item !== name)
    };
  }

  private async coinTransfer(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireSession(session);
    const from = this.coinHolderName(database, current);
    if (!from) throw new Error('這個帳號沒有平台幣帳戶，無法轉讓平台幣');
    const to = text(payload.to);
    if (!this.isCoinHolder(database, to)) throw new Error('找不到收款的同仁');
    if (to === from) throw new Error('不能轉給自己');
    const amount = coinsToTenths(payload.amount, '轉讓點數');
    const memo = text(payload.memo).replace(/\s+/g, ' ').slice(0, 60);
    const ref = `tr:${crypto.randomUUID()}`;
    await this.coinAppend([
      { kind: 'transfer_out', holder: from, amount: -amount, counterparty: to, ref, memo, actor: current.account },
      { kind: 'transfer_in', holder: to, amount, counterparty: from, ref, memo, actor: current.account }
    ], () => {
      const balance = this.coinBalance(from);
      if (balance < amount) throw new Error(`平台幣不足：目前 ${tenthsToCoins(balance)} 點`);
    });
    return { ok: true, action: 'coinTransfer', transferId: ref, to, amount: tenthsToCoins(amount), balance: tenthsToCoins(this.coinBalance(from)) };
  }

  private coinServiceAuthorized(payload: ApiPayload): void {
    if (!safeEqual(text(payload.serviceKey), text(this.env.COIN_SERVICE_KEY))) throw new Error('未授權的呼叫');
  }

  /** 服裝生成前先扣點（服務金鑰＋使用者 token）；管理員（沒有設計師身分）不扣點。 */
  private async coinReserve(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    this.coinServiceAuthorized(payload);
    const current = this.requireSession(session);
    const name = this.coinHolderName(database, current);
    if (!name) {
      if (hasCapability(database, current, 'database.manage')) return { ok: true, action: 'coinReserve', exempt: true, account: current.account, name: '', balance: 0 };
      // 測試員（例如「設計測試組」）沒有平台幣帳戶：測試時不扣款，和管理者一樣免扣
      // 角色工坊（payload.character）：設計部或測試員帳號就算沒有平台幣帳戶（例如設計部的測試人員）也免扣；服裝生成器維持原規則
      const dept = normalizeDepartmentName(settingsRow(database, current.account || current.user)?.['部門']);
      if (dept === '測試員' || (payload.character === true && dept === '設計部')) return { ok: true, action: 'coinReserve', exempt: true, account: current.account, name: '', balance: 0 };
      throw new Error('這個帳號沒有平台幣帳戶，無法使用服裝生成器');
    }
    const generationId = text(payload.ref);
    if (!/^[0-9a-f-]{36}$/.test(generationId)) throw new Error('缺少生成編號');
    const ref = `gen:${generationId}`;
    const regenerate = payload.regenerate === true;
    const cost = regenerate ? COIN_SPEND_PER_REGENERATION : COIN_SPEND_PER_GENERATION;
    const existing = this.ctx.storage.sql.exec<CoinEntry>('SELECT * FROM coin_ledger WHERE kind = ? AND ref = ?', 'spend', ref).toArray()[0];
    if (!existing) {
      await this.coinAppend([{ kind: 'spend', holder: name, amount: -cost, ref, memo: regenerate ? 'AI 服裝重新生成（同一件服裝）' : 'AI 服裝生成', actor: current.account }], () => {
        const balance = this.coinBalance(name);
        if (balance < cost) throw new Error(`平台幣不足：目前 ${tenthsToCoins(balance)} 點，${regenerate ? '重新生成' : '每次生成'}需要 ${tenthsToCoins(cost)} 點`);
      });
    }
    return { ok: true, action: 'coinReserve', exempt: false, account: current.account, name, charged: tenthsToCoins(existing ? -existing.amount : cost), balance: tenthsToCoins(this.coinBalance(name)) };
  }

  /** 生成沒有成功（失敗、被內容檢查擋下）就把這筆扣款退回；同一筆只退一次。 */
  private async coinRefund(payload: ApiPayload): Promise<ApiResult> {
    this.coinServiceAuthorized(payload);
    const generationId = text(payload.ref);
    if (!/^[0-9a-f-]{36}$/.test(generationId)) throw new Error('缺少生成編號');
    const ref = `gen:${generationId}`;
    const spend = this.ctx.storage.sql.exec<CoinEntry>('SELECT * FROM coin_ledger WHERE kind = ? AND ref = ?', 'spend', ref).toArray()[0];
    if (!spend) return { ok: true, action: 'coinRefund', refunded: false, reason: 'no-spend' };
    const done = this.ctx.storage.sql.exec('SELECT 1 FROM coin_ledger WHERE kind = ? AND ref = ?', 'refund', ref).toArray();
    if (done.length) return { ok: true, action: 'coinRefund', refunded: false, reason: 'already-refunded' };
    await this.coinAppend([{ kind: 'refund', holder: spend.holder, amount: -spend.amount, counterparty: '', ref, memo: text(payload.reason).slice(0, 80) || '生成未成功', actor: 'system' }]);
    return { ok: true, action: 'coinRefund', refunded: true, balance: tenthsToCoins(this.coinBalance(spend.holder)) };
  }


  /**
   * 午餐探險隊（map.emc-art.com）的互動回饋（2026-12-03）：評分 +2、評論 +2、每張照片 +4（每則最多 3 張）、回報問題 +2（同人同店同類型只領一次），同一人 2 小時內只算一次，同一人對同一家店只回饋一次（storeKey），每人每天最多 30 點。
   * 只有午餐探險隊那個 Worker 能呼叫（要帶 COIN_SERVICE_KEY）；以登入帳號（email）對到設定表的持有人，沒有錢包就略過。
   * 每個項目一個 ref（lunch:<visitId>:rate／comment／photo:<照片id>），同一個項目不會重複給，刪除重寫也不會再領。
   */
  private async lunchReward(payload: ApiPayload, database: DatabaseSnapshot): Promise<ApiResult> {
    // 午餐探險隊可用專屬的 LUNCH_SERVICE_KEY（與服裝生成器的 COIN_SERVICE_KEY 分開）；舊的 COIN_SERVICE_KEY 也接受
    const lunchKey = text((this.env as unknown as { LUNCH_SERVICE_KEY?: string }).LUNCH_SERVICE_KEY);
    if (!(lunchKey && safeEqual(text(payload.serviceKey), lunchKey))) this.coinServiceAuthorized(payload);
    const account = text(payload.account).toLowerCase();
    const visitId = text(payload.visitId);
    const reportKey = text(payload.reportKey);
    if (!account || (!/^[0-9a-f-]{36}$/.test(visitId) && !/^[\w:.-]{1,200}$/.test(reportKey))) throw new Error('缺少帳號或留言編號');
    const row = settingsRow(database, account);
    const name = text(row?.['名字']);
    const holder = row && name && (PIXEL_OFFICE_NAMES.includes(name) || isStaffDepartment(row['部門'])) ? name : '';
    if (!holder) return { ok: true, action: 'lunchReward', awarded: 0, reason: 'no-wallet' };
    const photoIds = (Array.isArray(payload.photoIds) ? payload.photoIds : []).map(text).filter(id => /^[0-9a-f-]{36}$/.test(id));
    const wants: Array<{ ref: string; tenths: number; memo: string }> = [];
    // 回報問題 +2：同一人對同一家店同一種回報只領一次（撤回再送也不重複）
    if (payload.report === true && reportKey) wants.push({ ref: `lunch:report:${holder}:${reportKey}`, tenths: 2 * COIN_TENTHS, memo: '午餐探險隊：回報問題' });
    if (payload.rating === true && visitId) wants.push({ ref: `lunch:${visitId}:rate`, tenths: 2 * COIN_TENTHS, memo: '午餐探險隊：評分' });
    if (payload.comment === true && visitId) wants.push({ ref: `lunch:${visitId}:comment`, tenths: 2 * COIN_TENTHS, memo: '午餐探險隊：評論' });
    const sql = this.ctx.storage.sql;
    const have = (ref: string) => sql.exec('SELECT 1 FROM coin_ledger WHERE kind = ? AND ref = ?', 'earn', ref).toArray().length > 0;
    let photosGiven = !visitId ? 3 : Number(sql.exec<{ n: number }>("SELECT COUNT(*) AS n FROM coin_ledger WHERE kind = 'earn' AND ref LIKE ?", `lunch:${visitId}:photo:%`).toArray()[0]?.n || 0);
    for (const id of photoIds) {
      if (photosGiven >= 3) break;
      wants.push({ ref: `lunch:${visitId}:photo:${id}`, tenths: 4 * COIN_TENTHS, memo: '午餐探險隊：照片' });
      photosGiven += 1;
    }
    // 防刷：同一人 2 小時內只算一次（同一則留言／同一項回報補上的照片、評論不受影響）
    const group = (ref: string) => ref.startsWith('lunch:report:') ? ref : ref.split(':').slice(0, 2).join(':');
    const myGroup = reportKey && !visitId ? `lunch:report:${holder}:${reportKey}` : `lunch:${visitId}`;
    const recent = sql.exec<{ ref: string }>("SELECT ref FROM coin_ledger WHERE kind = 'earn' AND holder = ? AND ref LIKE 'lunch:%' AND at >= ?", holder, Date.now() - 2 * 3_600_000).toArray();
    if (recent.some(row => group(row.ref) !== myGroup)) return { ok: true, action: 'lunchReward', awarded: 0, reason: 'cooldown', balance: tenthsToCoins(this.coinBalance(holder)) };
    // 防刷：同一人對同一家店只回饋一次（之後再留言、再回報同一家都不給；同一則留言補上的照片、評論不受影響）
    const storeKey = text(payload.storeKey).slice(0, 150);
    const storeMarker = storeKey ? `lunchStore:${holder}:${storeKey}` : '';
    if (storeMarker) {
      const marked = await this.ctx.storage.get<string>(storeMarker);
      if (marked && marked !== myGroup) return { ok: true, action: 'lunchReward', awarded: 0, reason: 'repeat-store', balance: tenthsToCoins(this.coinBalance(holder)) };
    }
    const dayMs = 86_400_000, taipeiOffset = 8 * 3_600_000;
    const dayStart = Math.floor((Date.now() + taipeiOffset) / dayMs) * dayMs - taipeiOffset;
    const cap = 30 * COIN_TENTHS;
    let used = Number(sql.exec<{ t: number }>("SELECT COALESCE(SUM(amount), 0) AS t FROM coin_ledger WHERE kind = 'earn' AND holder = ? AND ref LIKE 'lunch:%' AND at >= ?", holder, dayStart).toArray()[0]?.t || 0);
    const inputs: Array<{ kind: CoinKind; holder: string; amount: number; ref: string; memo: string; actor: string }> = [];
    for (const want of wants) {
      if (have(want.ref)) continue;
      const room = cap - used;
      if (room <= 0) break;
      const amount = Math.min(want.tenths, room);
      inputs.push({ kind: 'earn', holder, amount, ref: want.ref, memo: want.memo, actor: 'system' });
      used += amount;
    }
    if (inputs.length) { await this.coinAppend(inputs); if (storeMarker) await this.ctx.storage.put(storeMarker, myGroup); }
    return { ok: true, action: 'lunchReward', awarded: tenthsToCoins(inputs.reduce((sum, i) => sum + i.amount, 0)), capped: used >= cap, todayTotal: tenthsToCoins(used), balance: tenthsToCoins(this.coinBalance(holder)) };
  }

  /** 後台：完整帳本、各設計師餘額、帳本串接是否完整。 */
  private async coinLedger(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    requireCapability(database, session, 'database.manage');
    const all = this.coinEntries();
    const chain = await verifyCoinChain(all);
    const holder = text(payload.holder), kind = text(payload.kind);
    const limit = Math.min(1000, Math.max(1, Number(payload.limit) || 200));
    const filtered = all.filter(entry => (!holder || entry.holder === holder) && (!kind || entry.kind === kind));
    const balances: Record<string, number> = {};
    for (const name of PIXEL_OFFICE_NAMES) balances[name] = tenthsToCoins(this.coinBalance(name));
    const isTestAccount = (row: Row) => /^local:/i.test(text(row['帳號'])) || /測試/.test(text(row['名字']) + text(row['顯示名']));   // 測試帳號不列在帳本裡
    const staff = this.coinStaffRows(database).filter(row => !isTestAccount(row));
    const groups = [
      { label: '設計部', names: [...PIXEL_OFFICE_NAMES] },
      { label: '企劃部', names: staff.filter(row => normalizeDepartmentName(row['部門']) === '企劃部').map(row => text(row['名字'])) },
      { label: '專案部', names: staff.filter(row => normalizeDepartmentName(row['部門']) === '專案部').map(row => text(row['名字'])) },
      { label: '呈鈺顧問', names: staff.filter(row => normalizeDepartmentName(row['部門']) === '呈鈺顧問').map(row => text(row['名字'])) },
      { label: '其他部門', names: staff.filter(row => !['企劃部', '專案部', '呈鈺顧問'].includes(normalizeDepartmentName(row['部門']))).map(row => text(row['名字'])) }
    ].filter(group => group.names.length > 0);
    for (const group of groups) for (const name of group.names) balances[name] = tenthsToCoins(this.coinBalance(name));   // 企劃部、專案部同仁（沒有紀錄的也列出，餘額 0）
    for (const entry of all) if (!(entry.holder in balances)) balances[entry.holder] = tenthsToCoins(this.coinBalance(entry.holder));   // 已離開或改部門但還有紀錄的人
    const totals: Record<string, number> = {};
    for (const entry of all) totals[entry.kind] = (totals[entry.kind] || 0) + tenthsToCoins(entry.amount);
    return {
      ok: true, action: 'coinLedger', chain, balances, groups, totals, count: all.length, startDate: COIN_START_DATE,
      entries: filtered.slice(-limit).reverse().map(entry => this.coinPublic(entry))
    };
  }

  /** 後台手動調整（補發、扣回、更正）：一定要寫原因，也是一筆帳本紀錄，不是改舊的。 */
  private async coinAdjust(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = requireCapability(database, session, 'database.manage') as SessionRecord;
    const holder = text(payload.holder);
    if (!this.isCoinHolder(database, holder)) throw new Error('找不到這位同仁');
    const reason = text(payload.reason).replace(/\s+/g, ' ');
    if (reason.length < 4) throw new Error('請寫下調整原因（至少 4 個字），之後有爭議才查得到');
    const negative = Number(payload.amount) < 0;
    const amount = coinsToTenths(Math.abs(Number(payload.amount)), '調整點數') * (negative ? -1 : 1);
    await this.coinAppend([{ kind: 'adjust', holder, amount, ref: `adj:${crypto.randomUUID()}`, memo: reason.slice(0, 120), actor: current.account }], () => {
      if (amount < 0 && this.coinBalance(holder) + amount < 0) throw new Error('扣回的點數超過目前餘額');
    });
    return { ok: true, action: 'coinAdjust', holder, amount: tenthsToCoins(amount), balance: tenthsToCoins(this.coinBalance(holder)) };
  }

  /* ---------------------------------------------------------------------------------------------
   * 福利品競標（2026-12-14）：邏輯在 auction.ts；這裡負責權限、帳本鎖與寄信（用管理者指定的專用 Gmail 帳號）。
   * ------------------------------------------------------------------------------------------- */
  private auctionCtx(): AuctionCtx {
    return {
      sql: this.ctx.storage.sql,
      balance: holder => this.coinBalance(holder),
      append: (inputs, precheck, extra) => this.coinAppendLocked(inputs, precheck, extra),
      mail: (to, subject, html) => this.auctionSendMail(to, subject, html)
    };
  }

  /** 用「寄件信箱」（後台設定的專用 Gmail 帳號，需先在系統內連接 Gmail）寄信；沒設定就略過，不影響競標。 */
  private async auctionSendMail(to: string, subject: string, bodyHtml: string): Promise<string> {
    // 與團購站（shop@emc-art.com）同一套：有 BREVO_API_KEY 走 Brevo、有 RESEND_API_KEY 走 Resend，寄件人預設 welfare@emc-art.com（可用 AUCTION_MAIL_FROM 覆寫）
    const mailEnv = this.env as unknown as { BREVO_API_KEY?: string; RESEND_API_KEY?: string; AUCTION_MAIL_FROM?: string };
    const fromText = text(mailEnv.AUCTION_MAIL_FROM) || 'EMC 福利品 <welfare@emc-art.com>';
    const fromMatch = /^(.*?)\s*<([^>]+)>\s*$/.exec(fromText);
    const fromAddr = fromMatch ? fromMatch[2] : fromText, fromName = fromMatch ? fromMatch[1].replace(/^"|"$/g, '') : '';
    try {
      if (mailEnv.BREVO_API_KEY) {
        const r = await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST', headers: { 'api-key': mailEnv.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ sender: fromName ? { name: fromName, email: fromAddr } : { email: fromAddr }, to: [{ email: to }], subject, htmlContent: bodyHtml })
        });
        if (!r.ok) { console.error('auction brevo error', r.status, await r.text()); return 'failed'; }
        return 'sent';
      }
      if (mailEnv.RESEND_API_KEY) {
        const r = await fetch('https://api.resend.com/emails', {
          method: 'POST', headers: { authorization: `Bearer ${mailEnv.RESEND_API_KEY}`, 'content-type': 'application/json' },
          body: JSON.stringify({ from: fromText, to: [to], subject, html: bodyHtml })
        });
        if (!r.ok) { console.error('auction resend error', r.status, await r.text()); return 'failed'; }
        return 'sent';
      }
    } catch (error) { console.error('auction mail exception', String(error)); return 'failed'; }
    const account = text(await this.ctx.storage.get<string>('auctionMailAccount'));
    if (!account) return 'skipped';
    try {
      const accessToken = await this.getValidGmailAccessToken(account);
      const raw = buildGmailRawMessage({ to, subject, bodyHtml, signatureHtml: '', inlineImages: [], attachments: [] });
      await postGmailMessage(accessToken, raw);
      return 'sent';
    } catch (error) {
      console.error(JSON.stringify({ event: 'auction-mail-error', message: error instanceof Error ? error.message : String(error) }));
      return 'failed';
    }
  }

  /** 福利品照片（公開讀取，id 是隨機 UUID）。 */
  async auctionImageGet(id: string): Promise<{ mime: string; data: ArrayBuffer } | null> {
    if (!/^[0-9a-f-]{36}$/.test(id)) return null;
    const row = this.ctx.storage.sql.exec<{ mime: string; data: ArrayBuffer }>('SELECT mime, data FROM auction_images WHERE id = ?', id).toArray()[0];
    return row ? { mime: row.mime, data: row.data } : null;
  }

  private async welfareSettings(): Promise<{ enabled: boolean; amount: number }> {
    const v = await this.ctx.storage.get<{ enabled?: boolean; amount?: number }>('welfareMonthly');
    return { enabled: v?.enabled === true, amount: Number.isFinite(Number(v?.amount)) && Number(v?.amount) >= 0 ? Number(v?.amount) : 100 };
  }

  /** 每月全員發平台幣（預設關閉）：每人每月一次，以帳本 ref 保證不重複；停權者不發。 */
  private async grantWelfareMonthly(force = false): Promise<{ granted: number; skipped: number; month: string }> {
    const { enabled, amount } = await this.welfareSettings();
    const month = taipeiMonthKey(Date.now());
    if (!force && !enabled) return { granted: 0, skipped: 0, month };
    if (!force && (await this.ctx.storage.get<string>('welfareLastMonth')) === month) return { granted: 0, skipped: 0, month };
    if (amount <= 0) return { granted: 0, skipped: 0, month };
    const { database } = await this.snapshot();
    return this.serialized(async () => {
      const ctx = this.auctionCtx();
      const known = new Set(this.ctx.storage.sql.exec<{ ref: string }>("SELECT ref FROM coin_ledger WHERE ref LIKE ?", `welfare:${month}:%`).toArray().map(r => r.ref));
      const isTest = (row: Row) => /^local:/i.test(text(row['帳號'])) || /測試/.test(text(row['名字']) + text(row['顯示名']));
      const names = [...PIXEL_OFFICE_NAMES, ...this.coinStaffRows(database).filter(row => !isTest(row)).map(row => text(row['名字']))];
      const pending: Array<{ kind: CoinKind; holder: string; amount: number; ref: string; memo: string; actor: string }> = [];
      let skipped = 0;
      for (const name of new Set(names)) {
        const ref = `welfare:${month}:${name}`;
        if (!name || known.has(ref) || getAuctionUser(ctx, name)?.blocked) { skipped++; continue; }
        pending.push({ kind: 'earn', holder: name, amount: amount * COIN_TENTHS, ref, memo: '福利品每月平台幣', actor: 'system' });
      }
      if (pending.length) await this.coinAppendLocked(pending);
      if (!force) await this.ctx.storage.put('welfareLastMonth', month);
      return { granted: pending.length, skipped, month };
    });
  }

  /** Cron 每分鐘呼叫（內部用 storage 標記，每月只做一次）。 */
  async runWelfareMonthlyGrant(): Promise<{ granted: number }> {
    const r = await this.grantWelfareMonthly(false);
    return { granted: r.granted };
  }

  /** 試行報表：發幣、花幣（轉帳不算）、各部門參與、得標集中度、庫存、帳本鏈。 */
  private async auctionReport(database: DatabaseSnapshot, monthText: string, now: number): Promise<Record<string, unknown>> {
    const month = /^\d{4}-\d{2}$/.test(monthText) ? monthText : taipeiMonthKey(now);
    const sql = this.ctx.storage.sql;
    const [y, m] = month.split('-').map(Number);
    const from = Date.UTC(y, m - 1, 1) - 8 * 3_600_000, to = Date.UTC(y, m, 1) - 8 * 3_600_000;
    const sum = (where: string, ...args: unknown[]) => Number(sql.exec<{ n: number | null }>(`SELECT COALESCE(SUM(amount),0) AS n FROM coin_ledger WHERE ${where}`, ...args).toArray()[0]?.n) || 0;
    const granted = sum('ref LIKE ?', `welfare:${month}:%`);
    const hold = sum("kind = 'auction_hold' AND at >= ? AND at < ?", from, to);
    const refund = sum("kind = 'auction_refund' AND at >= ? AND at < ?", from, to);
    const deptOf = new Map<string, string>();
    for (const name of PIXEL_OFFICE_NAMES) deptOf.set(name, '設計部');
    for (const row of this.coinStaffRows(database)) deptOf.set(text(row['名字']), normalizeDepartmentName(row['部門']) || '其他部門');
    const headcount: Record<string, number> = {};
    for (const d of deptOf.values()) headcount[d] = (headcount[d] || 0) + 1;
    const bidders = new Set(sql.exec<{ holder: string }>('SELECT DISTINCT holder FROM auction_bids WHERE at >= ? AND at < ?', from, to).toArray().map(r => r.holder));
    const orderRows = sql.exec<{ holder: string; status: string; note: string; item_id: string }>('SELECT holder, status, note, item_id FROM auction_orders WHERE created_at >= ? AND created_at < ?', from, to).toArray();
    const claimers = new Set(orderRows.filter(o => o.status !== 'cancelled').map(o => o.holder));
    const winners = new Map<string, number>();
    for (const o of orderRows) if (o.status !== 'cancelled') winners.set(o.holder, (winners.get(o.holder) || 0) + 1);
    const byDept: Record<string, { headcount: number; bidders: number; claimers: number }> = {};
    for (const [d, n] of Object.entries(headcount)) byDept[d] = { headcount: n, bidders: 0, claimers: 0 };
    for (const h of bidders) { const d = deptOf.get(h); if (d && byDept[d]) byDept[d].bidders++; }
    for (const h of claimers) { const d = deptOf.get(h); if (d && byDept[d]) byDept[d].claimers++; }
    const byStatus: Record<string, number> = {};
    for (const o of orderRows) byStatus[o.status] = (byStatus[o.status] || 0) + 1;
    const total = orderRows.filter(o => o.status !== 'cancelled').length;
    const top = [...winners.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([holder, count]) => ({ holder, count }));
    const stock = sql.exec<{ title: string; mode: string; stock: number; qty: number; status: string }>("SELECT title, mode, stock, qty, status FROM auction_items WHERE status IN ('live','draft') ORDER BY created_at DESC LIMIT 100").toArray();
    const chain = await verifyCoinChain(this.coinEntries());
    return { month, coins: { granted: granted / 10, hold: hold / 10, refund: refund / 10, spent: (Math.abs(hold) - refund) / 10 }, byDept, orders: { total, byStatus }, winnerTop: top, topShare: total ? Math.round((top[0]?.count || 0) / total * 100) : 0, stock, chain };
  }

  /** Cron 每分鐘呼叫：到時間的競標自動結標（得標、寄兌換碼）。 */
  async runAuctionSweep(): Promise<{ ended: number }> {
    return this.serialized(() => sweepAuctions(this.auctionCtx(), Date.now()));
  }

  /** 福利品專用密碼身分（不是主站帳號，只能用在福利品的操作）。 */
  private async auctionPassFor(payload: ApiPayload): Promise<{ id: string; name: string; level: 'admin' | 'user' } | null> {
    const token = sessionToken(payload);
    if (!token) return null;
    const rec = await this.ctx.storage.get<{ id: string; ver: number; exp: number }>('auctionPassTok:' + await sha256Base64Url(token));
    if (!rec || rec.exp < Date.now()) return null;
    const group = ((await this.ctx.storage.get<AuctionPassGroup[]>('auctionPasswords')) || []).find(g => g.id === rec.id);
    return group && group.ver === rec.ver ? { id: group.id, name: group.name, level: group.level } : null;
  }

  private async auctionPassLogin(payload: ApiPayload, context: RequestContext): Promise<ApiResult> {
    await this.assertLoginRate(context);
    const password = text(payload.password);
    const groups = (await this.ctx.storage.get<AuctionPassGroup[]>('auctionPasswords')) || [];
    let found: AuctionPassGroup | undefined;
    for (const g of groups) if (password && await secureEqual(await sha256Base64Url(`${g.salt}:${password}`), g.hash)) found = g;
    if (!found) return { ok: false, action: 'auctionPassLogin', error: '密碼不正確' };
    const token = randomToken();
    await this.ctx.storage.put('auctionPassTok:' + await sha256Base64Url(token), { id: found.id, ver: found.ver, exp: Date.now() + 12 * 3_600_000 });
    return { ok: true, action: 'auctionPassLogin', token, name: found.name, level: found.level };
  }

  private async auctionAction(action: string, payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null, context?: RequestContext): Promise<ApiResult> {
    if (action === 'auctionPassLogin' && context) return this.auctionPassLogin(payload, context);
    const pass = session ? null : await this.auctionPassFor(payload);
    if (action === 'auctionPassLogout') { const t = sessionToken(payload); if (t) await this.ctx.storage.delete('auctionPassTok:' + await sha256Base64Url(t)); return { ok: true, action }; }
    if (!session && !pass && action === 'auctionList') {   // 展示用：沒登入也能瀏覽福利品列表（不能出價／兌換）
      return this.serialized(async () => {
        const ctx = this.auctionCtx(), now = Date.now();
        await sweepAuctions(ctx, now);
        const items = this.ctx.storage.sql.exec<AuctionItem>("SELECT * FROM auction_items WHERE status IN ('live', 'ended') ORDER BY CASE status WHEN 'live' THEN 0 ELSE 1 END, end_at ASC LIMIT 200").toArray()
          .filter(item => item.status === 'live' || now - item.end_at < 14 * 86_400_000)
          .map(item => publicItem(ctx, item, '', now));
        const limit = (await this.ctx.storage.get<number>('auctionMonthlyLimit') ?? AUCTION_DEFAULTS.monthlyLimit);
        return { ok: true, action, items, me: '', balance: 0, wallet: false, admin: false, guest: true, pointPrice: POINT_PRICE, defaults: AUCTION_DEFAULTS, quota: { limit, used: 0 }, blocked: false };
      });
    }
    const current: SessionRecord = pass ? { user: pass.name, account: `pass:${pass.id}`, provider: 'password', expiresAt: Date.now() + 3_600_000 } : this.requireSession(session);
    const admin = pass ? pass.level === 'admin' : hasCapability(database, current, 'database.manage');
    const now = Date.now();
    const adminOnly = () => { if (!admin) throw new Error('只有管理者可以操作'); };
    const holder = pass ? pass.name : this.coinHolderName(database, current);
    return this.serialized(async () => {
      const ctx = this.auctionCtx();
      const sql = this.ctx.storage.sql;
      await sweepAuctions(ctx, now);
      const titleOf = (id: string) => auctionGetItem(ctx, id)?.title || '';
      const orders = (where: string, ...args: unknown[]) => sql.exec<AuctionOrder>(`SELECT * FROM auction_orders ${where} ORDER BY created_at DESC LIMIT 500`, ...args).toArray().map(order => publicOrder(order, titleOf(order.item_id), now));
      if (action === 'auctionList') {
        const limit = (await this.ctx.storage.get<number>('auctionMonthlyLimit') ?? AUCTION_DEFAULTS.monthlyLimit);
        const items = sql.exec<AuctionItem>("SELECT * FROM auction_items WHERE status IN ('live', 'ended') ORDER BY CASE status WHEN 'live' THEN 0 ELSE 1 END, end_at ASC LIMIT 200").toArray()
          .filter(item => item.status === 'live' || now - item.end_at < 14 * 86_400_000)
          .map(item => publicItem(ctx, item, holder, now));
        return { ok: true, action, items, me: holder, balance: holder ? this.coinBalance(holder) / 10 : 0, wallet: Boolean(holder), admin, pointPrice: POINT_PRICE, defaults: AUCTION_DEFAULTS, quota: { limit: holder ? userLimit(ctx, holder, limit, now) : limit, used: holder ? monthlyUsed(ctx, holder, now) : 0 }, blocked: holder ? Boolean(getAuctionUser(ctx, holder)?.blocked) : false };
      }
      if (action === 'auctionBid') {
        const result = await placeBid(ctx, { itemId: text(payload.itemId), holder, account: current.account, amount: payload.amount === undefined ? undefined : Number(payload.amount), now });
        return { ...result, action } as unknown as ApiResult;
      }
      if (action === 'auctionRedeemNow') {
        const limit = (await this.ctx.storage.get<number>('auctionMonthlyLimit') ?? AUCTION_DEFAULTS.monthlyLimit);
        const result = await redeemNow(ctx, { itemId: text(payload.itemId), holder, account: current.account, limit: holder ? userLimit(ctx, holder, limit, now) : limit, now, sets: Number(payload.sets) || 1, usePoints: payload.usePoints === true });
        return { ...result, action } as unknown as ApiResult;
      }
      if (action === 'auctionMine') {
        const bids = sql.exec<{ item_id: string; amount: number; at: number; status: string; rank: number }>('SELECT item_id, amount, at, status, rank FROM auction_bids WHERE holder = ? ORDER BY at DESC LIMIT 100', holder).toArray()
          .map(bid => ({ itemId: bid.item_id, title: titleOf(bid.item_id), amount: bid.amount / 10, at: bid.at, status: bid.status, rank: bid.rank }));
        return { ok: true, action, me: holder, balance: holder ? this.coinBalance(holder) / 10 : 0, quota: { limit: holder ? userLimit(ctx, holder, (await this.ctx.storage.get<number>('auctionMonthlyLimit') ?? AUCTION_DEFAULTS.monthlyLimit), now) : 0, used: holder ? monthlyUsed(ctx, holder, now) : 0 }, orders: holder ? orders('WHERE holder = ?', holder) : [], bids };
      }
      adminOnly();
      if (action === 'auctionAdminList') {
        const items = sql.exec<AuctionItem>('SELECT * FROM auction_items ORDER BY created_at DESC LIMIT 300').toArray().map(item => publicItem(ctx, item, holder, now, true));
        const mailAccount = text(await this.ctx.storage.get<string>('auctionMailAccount'));
        return { ok: true, action, items, orders: orders(''), mailAccount, mailConnected: Boolean(mailAccount && this.getGmailTokens(canonicalAccount(mailAccount))), defaults: AUCTION_DEFAULTS, monthlyLimit: (await this.ctx.storage.get<number>('auctionMonthlyLimit') ?? AUCTION_DEFAULTS.monthlyLimit), paused: Boolean(await this.ctx.storage.get<boolean>('auctionPaused')), welfare: await this.welfareSettings() };
      }
      if (action === 'auctionAdminBids') {
        const itemId = text(payload.itemId);
        const bids = sql.exec<{ holder: string; account: string; amount: number; at: number; status: string; rank: number }>('SELECT holder, account, amount, at, status, rank FROM auction_bids WHERE item_id = ? ORDER BY at DESC', itemId).toArray();
        return { ok: true, action, bids: bids.map(bid => ({ holder: bid.holder, account: bid.account, amount: bid.amount / 10, at: bid.at, status: bid.status, rank: bid.rank })) };
      }
      if (action === 'auctionAdminSave') {
        const id = text(payload.id);
        const publish = payload.publish === true;
        const clean = cleanAuctionInput(payload as Record<string, unknown>);
        const existing = id ? auctionGetItem(ctx, id) : undefined;
        if (id && !existing) throw new Error('找不到這件福利品');
        if (existing && (existing.status === 'ended' || existing.status === 'cancelled')) throw new Error('已結束的福利品不能再修改');
        const hasBids = existing && existing.mode === 'bid' ?  Number(sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM auction_bids WHERE item_id = ?', existing.id).toArray()[0]?.n) > 0 : false;
        if (existing && existing.mode !== clean.mode) throw new Error('品項建立後不能更改「競標制／兌換制」');
        const confirmed = payload.confirmed === true || Boolean(existing?.confirmed);
        if (publish && (!existing || existing.status === 'draft')) {
          if (await this.ctx.storage.get<boolean>('auctionPaused')) throw new Error('目前已暫停開新標（帳務或庫存確認中），草稿可先存，恢復後再上架');
          if (!confirmed) throw new Error('上架前請先勾選「已確認不是借測／待退／指定用途公關品」');
        }
        if (existing && existing.mode === 'redeem') {
          sql.exec('UPDATE auction_items SET title=?, description=?, image=?, category=?, stock=?, cost=?, redeem_days=?, redeem_note=?, deadline=?, confirmed=?, updated_at=?, status=CASE WHEN status=\'ended\' AND ? > 0 THEN \'live\' ELSE status END, end_at=CASE WHEN ? > 0 THEN 0 ELSE end_at END WHERE id=?', clean.title, clean.description, clean.image, clean.category, clean.stock, clean.cost, clean.redeem_days, clean.redeem_note, clean.deadline, confirmed ? 1 : 0, now, clean.stock, clean.stock, existing.id);
          if (publish && existing.status === 'draft') sql.exec("UPDATE auction_items SET status = 'live', start_at = ?, end_at = 0 WHERE id = ?", now, existing.id);
          return { ok: true, action, id: existing.id };
        }
        if (existing && hasBids) {
          sql.exec('UPDATE auction_items SET title = ?, description = ?, image = ?, category = ?, redeem_note = ?, redeem_days = ?, deadline = ?, updated_at = ? WHERE id = ?', clean.title, clean.description, clean.image, clean.category, clean.redeem_note, clean.redeem_days, clean.deadline, now, existing.id);
          return { ok: true, action, id: existing.id, note: '已有人出價，價格與時間不可更動，僅更新品名、說明、圖片與兌換設定' };
        }
        const itemId = existing?.id || crypto.randomUUID();
        let startAt = existing?.start_at || 0, endAt = existing?.end_at || 0, status: AuctionItem['status'] = existing?.status || 'draft';
        if (publish && status === 'draft') {
          const wanted = Number(payload.startAt) || 0;
          startAt = wanted > now ? wanted : now; status = 'live';
        }
        if (status === 'live') endAt = clean.mode === 'redeem' ? 0 : startAt + clean.duration_h * 3_600_000;
        if (existing) {
          sql.exec('UPDATE auction_items SET qty=?, title=?, description=?, image=?, category=?, start_price=?, step=?, cap=?, duration_h=?, redeem_days=?, redeem_note=?, deadline=?, confirmed=?, start_at=?, end_at=?, status=?, updated_at=? WHERE id=?',
            clean.qty, clean.title, clean.description, clean.image, clean.category, clean.start_price, clean.step, clean.cap, clean.duration_h, clean.redeem_days, clean.redeem_note, clean.deadline, confirmed ? 1 : 0, startAt, endAt, status, now, itemId);
        } else {
          sql.exec('INSERT INTO auction_items(id, mode, qty, stock, cost, title, description, image, category, start_price, step, cap, duration_h, redeem_days, redeem_note, deadline, confirmed, start_at, end_at, status, created_at, updated_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            itemId, clean.mode, clean.qty, clean.stock, clean.cost, clean.title, clean.description, clean.image, clean.category, clean.start_price, clean.step, clean.cap, clean.duration_h, clean.redeem_days, clean.redeem_note, clean.deadline, confirmed ? 1 : 0, startAt, endAt, status, now, now, current.account);
        }
        return { ok: true, action, id: itemId, status };
      }
      if (action === 'auctionImageUpload') return { ok: true, action, image: saveAuctionImage(sql, text(payload.dataUrl), current.account, now) };
      if (action === 'auctionAdminCancel') { await cancelAuction(ctx, text(payload.id), current.account, now); return { ok: true, action }; }
      if (action === 'auctionAdminEndNow') { const orders = await endAuctionNow(ctx, text(payload.id), now); return { ok: true, action, won: orders.length > 0, winners: orders.length }; }
      if (action === 'auctionAdminDelete') {
        const item = auctionGetItem(ctx, text(payload.id));
        if (!item || item.status !== 'draft') throw new Error('只有草稿可以刪除（其他請用「取消」）');
        sql.exec('DELETE FROM auction_items WHERE id = ?', item.id);
        return { ok: true, action };
      }
      if (action === 'auctionRedeem') return { ...redeemOrder(ctx, text(payload.code), current.account, now), action } as unknown as ApiResult;
      if (action === 'auctionOrderCancel') {
        const reason = text(payload.reason).replace(/\s+/g, ' ');
        if (reason.length < 2) throw new Error('請寫下取消原因');
        await cancelOrder(ctx, text(payload.orderId), current.account, reason, now);
        return { ok: true, action };
      }
      if (action === 'auctionOrderExtend') { extendOrder(ctx, text(payload.orderId), Number(payload.days)); return { ok: true, action }; }
      if (action === 'auctionOrderResend') return { ok: true, action, mailStatus: await resendOrderMail(ctx, text(payload.orderId)) };
      if (action === 'auctionUserList') {
        const globalLimit = (await this.ctx.storage.get<number>('auctionMonthlyLimit') ?? AUCTION_DEFAULTS.monthlyLimit);
        const isTest = (row: Row) => /^local:/i.test(text(row['帳號'])) || /測試/.test(text(row['名字']) + text(row['顯示名']));
        const accounts = new Map<string, string>();
        for (const row of this.coinStaffRows(database)) if (!isTest(row)) accounts.set(text(row['名字']), text(row['帳號']));
        for (const name of PIXEL_OFFICE_NAMES) if (!accounts.has(name)) accounts.set(name, (database.tables['設定']?.rows || []).find(row => text(row['名字']) === name) ? text((database.tables['設定']?.rows || []).find(row => text(row['名字']) === name)?.['帳號']) : '');
        const users = [...accounts.entries()].map(([name, account]) => {
          const u = getAuctionUser(ctx, name);
          return { holder: name, account, used: monthlyUsed(ctx, name, now), limit: userLimit(ctx, name, globalLimit, now), override: u && u.monthly_limit !== null ? u.monthly_limit : null, bonus: u && u.bonus_month === taipeiMonthKey(now) ? u.bonus : 0, blocked: Boolean(u?.blocked), note: u?.note || '', updatedBy: u?.updated_by || '' };
        });
        return { ok: true, action, users, globalLimit };
      }
      if (action === 'auctionUserSet') {
        const holder = text(payload.holder);
        if (!this.isCoinHolder(database, holder)) throw new Error('找不到這位同仁');
        const rawLimit = payload.limit === '' || payload.limit === null || payload.limit === undefined ? null : Number(payload.limit);
        setAuctionUser(ctx, { holder, limit: rawLimit, bonus: Math.round(Number(payload.bonus) || 0), blocked: payload.blocked === true, note: text(payload.note).replace(/\s+/g, ' '), actor: current.account, now });
        return { ok: true, action };
      }
      if (action === 'auctionGrant') {
        const holder = text(payload.holder);
        if (!this.isCoinHolder(database, holder)) throw new Error('找不到這位同仁');
        const row = (database.tables['設定']?.rows || []).find(item => text(item['名字']) === holder);
        const account = text(row?.['帳號']);
        const result = await grantItem(ctx, { itemId: text(payload.itemId), holder, account, actor: current.account, now });
        return { ...result, action } as unknown as ApiResult;
      }
      if (action === 'auctionSetLimit') {
        const n = Math.round(Number(payload.limit));
        if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('每月次數請填 0～100');
        await this.ctx.storage.put('auctionMonthlyLimit', n);
        return { ok: true, action, limit: n };
      }
      if (action === 'auctionOpenRound') { const round = openNextRound(ctx, text(payload.id)); return { ok: true, action, round }; }
      if (action === 'auctionPassList') return { ok: true, action, groups: ((await this.ctx.storage.get<AuctionPassGroup[]>('auctionPasswords')) || []).map(g => ({ id: g.id, name: g.name, level: g.level, updatedAt: g.updatedAt })) };
      if (action === 'auctionPassSave') {
        const groups = (await this.ctx.storage.get<AuctionPassGroup[]>('auctionPasswords')) || [];
        const name = text(payload.name).slice(0, 20), level: 'admin' | 'user' = payload.level === 'admin' ? 'admin' : 'user', password = text(payload.password);
        if (!name) throw new Error('請填這組密碼的名稱');
        if (groups.some(g => g.name === name && g.id !== text(payload.id))) throw new Error('名稱重複了');
        const existing = groups.find(g => g.id === text(payload.id));
        if (!existing && password.length < 6) throw new Error('密碼至少 6 個字元');
        if (password && password.length < 6) throw new Error('密碼至少 6 個字元');
        if (password) for (const g of groups) if (g.id !== existing?.id && await secureEqual(await sha256Base64Url(`${g.salt}:${password}`), g.hash)) throw new Error('這個密碼已被其他組使用');
        if (existing && existing.level === 'admin' && level !== 'admin' && groups.filter(g => g.level === 'admin').length < 2 && current.account.startsWith('pass:')) throw new Error('至少要保留一組管理者密碼');
        const salt = password ? randomToken().slice(0, 16) : existing!.salt;
        const hash = password ? await sha256Base64Url(`${salt}:${password}`) : existing!.hash;
        const next: AuctionPassGroup = { id: existing?.id || crypto.randomUUID(), name, level, salt, hash, ver: (existing?.ver || 0) + (password || (existing && existing.level !== level) ? 1 : 0), updatedAt: now };
        await this.ctx.storage.put('auctionPasswords', existing ? groups.map(g => g.id === existing.id ? next : g) : [...groups, next]);
        return { ok: true, action };
      }
      if (action === 'auctionPassDelete') {
        const groups = (await this.ctx.storage.get<AuctionPassGroup[]>('auctionPasswords')) || [];
        await this.ctx.storage.put('auctionPasswords', groups.filter(g => g.id !== text(payload.id)));
        return { ok: true, action };
      }
      if (action === 'auctionSetPaused') { const on = payload.paused === true; await this.ctx.storage.put('auctionPaused', on); return { ok: true, action, paused: on }; }
      if (action === 'auctionSetWelfare') {
        const amount = Math.round(Number(payload.amount));
        if (!Number.isFinite(amount) || amount < 0 || amount > 1000) throw new Error('每月發放點數請填 0～1000');
        await this.ctx.storage.put('welfareMonthly', { enabled: payload.enabled === true, amount });
        return { ok: true, action, welfare: await this.welfareSettings() };
      }
      if (action === 'auctionGrantMonthly') return { ok: true, action, ...(await this.grantWelfareMonthly(true)) };
      if (action === 'auctionReport') return { ok: true, action, ...(await this.auctionReport(database, text(payload.month), now)) };
      if (action === 'auctionSetMail') {
        const account = text(payload.account).toLowerCase();
        if (account && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account)) throw new Error('寄件信箱格式不正確');
        if (account) await this.ctx.storage.put('auctionMailAccount', account); else await this.ctx.storage.delete('auctionMailAccount');
        let test = '';
        if (account && payload.test === true) test = await this.auctionSendMail(current.account, '【福利品競標】測試信', '<p>這是一封測試信，代表專用信箱已可正常寄信。</p>');
        return { ok: true, action, account, test };
      }
      throw new Error('未知的競標操作');
    });
  }

  /** 把「2026/10/01 起結束、狀態已完成」的案件積分記成平台幣（每個案件列只記一次）。Cron 定時呼叫，後台也能手動觸發。 */
  async runCoinEarnSync(): Promise<Row> {
    const stored = await this.snapshot();
    const rows = stored.database.tables.database.rows;
    const known = new Set(this.ctx.storage.sql.exec<{ ref: string }>("SELECT ref FROM coin_ledger WHERE kind = 'earn'").toArray().map(row => row.ref));
    const occurrences = new Map<string, number>();
    const pending: Array<{ kind: CoinKind; holder: string; amount: number; ref: string; memo: string; actor: string }> = [];
    for (const row of rows) {
      const id = text(row['案件編號']);
      if (!id) continue;
      const occurrence = (occurrences.get(id) || 0) + 1;
      occurrences.set(id, occurrence);
      if (text(row['狀態']) !== '已完成') continue;
      if (!endedOnOrAfterStart(row['結束日期'])) continue;
      const amount = Math.round((Number(row['加權']) || 0) * 10);
      if (amount <= 0) continue;
      const owner = text(row['設計負責人']);
      const ref = `earn:${id}#${occurrence}`;
      if (PIXEL_OFFICE_NAMES.includes(owner) && !known.has(ref)) pending.push({ kind: 'earn', holder: owner, amount, ref, memo: `${id} ${text(row['專案名稱']).slice(0, 40)}（積分 ${tenthsToCoins(amount)}）`, actor: 'system' });
      // 企劃部、專案部同仁（案件的專案負責人）：同一件已完成案件的積分，同樣 1 點回饋 1 點平台幣（2026/10/01 起）
      const staff = this.coinStaffHolderByLabel(stored.database, text(row['專案負責人']));
      const staffRef = `earn-p:${id}#${occurrence}`;
      if (staff && !known.has(staffRef)) pending.push({ kind: 'earn', holder: staff, amount, ref: staffRef, memo: `${id} ${text(row['專案名稱']).slice(0, 40)}（專案負責人，積分 ${tenthsToCoins(amount)}）`, actor: 'system' });
    }
    if (pending.length) await this.coinAppend(pending);
    return { ok: true, added: pending.length };
  }

  private async serialized<T>(work: () => Promise<T>): Promise<T> {
    const previous = this.writeTail;
    let release!: () => void;
    this.writeTail = new Promise<void>(resolve => { release = resolve; });
    await previous;
    try { return await work(); } finally { release(); }
  }

  private storedSnapshot(): StoredSnapshot | null {
    const rows = this.ctx.storage.sql.exec<{ json: string; github_sha: string }>(
      'SELECT json, github_sha FROM database_state WHERE id = ?', STATE_KEY
    ).toArray();
    if (!rows.length) return null;
    return { database: normalizeSnapshot(JSON.parse(rows[0].json)), sha: rows[0].github_sha };
  }

  private persistSnapshot(stored: StoredSnapshot): void {
    const database = normalizeSnapshot(stored.database);
    this.ctx.storage.sql.exec(
      `INSERT INTO database_state(id, json, github_sha, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET json=excluded.json, github_sha=excluded.github_sha, updated_at=excluded.updated_at`,
      STATE_KEY, JSON.stringify(database), stored.sha, new Date().toISOString()
    );
  }

  private async snapshot(force = false): Promise<StoredSnapshot> {
    if (!force) {
      const stored = this.storedSnapshot();
      if (stored) return stored;
    }
    return this.serialized(async () => {
      if (!force) {
        const stored = this.storedSnapshot();
        if (stored) return stored;
      }
      const latest = await loadGitHubDatabase(this.env);
      this.persistSnapshot(latest);
      return latest;
    });
  }

  private async pixelActor(payload: ApiPayload) {
    const session = await this.sessionFor(payload);
    if (!session) return null;
    const database = (await this.snapshot()).database;
    const row = settingsRow(database, session.account || session.user);
    const staff = this.pixelOfficeStaff().find(item => item.account && canonicalAccount(item.account) === canonicalAccount(session.account));
    const labels = [staff?.name, row?.['名字'], row?.['顯示名']].map(value => text(value).toLowerCase()).filter(Boolean);
    return { session, admin: isManager(database, session), selfName: staff?.name || text(row?.['名字']) || text(row?.['顯示名']) || text(session.user),
      owns: (name: string) => Boolean(name) && (sessionMatchesName(session, name) || labels.includes(name.toLowerCase())) };
  }

  private async sessionFor(payload: ApiPayload): Promise<SessionRecord | null> {
    const token = sessionToken(payload);
    if (!token) return null;
    const tokenHash = await sha256Base64Url(token);
    const rows = this.ctx.storage.sql.exec<{ payload: string; expires_at: number }>(
      'SELECT payload, expires_at FROM sessions WHERE token_hash = ?', tokenHash
    ).toArray();
    if (!rows.length) return null;
    if (Number(rows[0].expires_at) <= Date.now()) {
      this.ctx.storage.sql.exec('DELETE FROM sessions WHERE token_hash = ?', tokenHash);
      return null;
    }
    try {
      const session = JSON.parse(rows[0].payload) as SessionRecord;
      if (session.provider === 'password' && [SHORTCUT_ADMIN_ACCOUNT, SHORTCUT_TESTER_ACCOUNT].includes(canonicalAccount(session.account)) && session.passwordSessionVersion !== 2) {
        this.ctx.storage.sql.exec('DELETE FROM sessions WHERE token_hash = ?', tokenHash);
        return null;
      }
      return session;
    } catch {
      this.ctx.storage.sql.exec('DELETE FROM sessions WHERE token_hash = ?', tokenHash);
      return null;
    }
  }

  private async createSession(session: Omit<SessionRecord, 'expiresAt'>): Promise<{ token: string; session: SessionRecord; expiresIn: number }> {
    const ttl = Math.min(30 * 24 * 60 * 60, Math.max(15 * 60, Number(this.env.SESSION_TTL_SECONDS) || 30 * 24 * 60 * 60));
    const token = randomToken();
    const tokenHash = await sha256Base64Url(token);
    const record: SessionRecord = { ...session, expiresAt: Date.now() + ttl * 1000 };
    this.ctx.storage.sql.exec(
      'INSERT INTO sessions(token_hash, payload, expires_at) VALUES (?, ?, ?)',
      tokenHash, JSON.stringify(record), record.expiresAt
    );
    this.ctx.storage.sql.exec('DELETE FROM sessions WHERE expires_at <= ?', Date.now());
    return { token, session: record, expiresIn: ttl };
  }

  private async deleteSession(payload: ApiPayload): Promise<void> {
    const token = sessionToken(payload);
    if (!token) return;
    this.ctx.storage.sql.exec('DELETE FROM sessions WHERE token_hash = ?', await sha256Base64Url(token));
  }

  private localPasswordHash(account: unknown): string {
    const rows = this.ctx.storage.sql.exec<{ password_hash: string }>(
      'SELECT password_hash FROM local_password_accounts WHERE account = ?', canonicalAccount(account)
    ).toArray();
    return rows.length ? text(rows[0].password_hash) : '';
  }

  private setLocalPasswordHash(account: unknown, passwordHash: string): void {
    this.ctx.storage.sql.exec(
      `INSERT INTO local_password_accounts(account, password_hash, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(account) DO UPDATE SET password_hash=excluded.password_hash, updated_at=excluded.updated_at`,
      canonicalAccount(account), passwordHash, new Date().toISOString()
    );
  }

  private getGmailTokens(accountValue: unknown): GmailTokenRow | null {
    const account = canonicalAccount(accountValue);
    const rows = this.ctx.storage.sql.exec<GmailTokenRow>(
      'SELECT account, refresh_token, access_token, access_token_expires_at, gmail_address, scopes FROM gmail_tokens WHERE account = ?', account
    ).toArray();
    return rows.length ? rows[0] : null;
  }

  private setGmailTokens(accountValue: unknown, tokens: { refreshToken?: string; accessToken?: string; accessTokenExpiresAt?: number; gmailAddress?: string; scopes?: string }): void {
    const account = canonicalAccount(accountValue);
    const existing = this.getGmailTokens(account);
    const refreshToken = text(tokens.refreshToken) || text(existing?.refresh_token);
    if (!refreshToken) throw new Error('缺少 Gmail refresh token，無法儲存連線');
    const scopes = tokens.scopes === undefined ? text(existing?.scopes) : text(tokens.scopes);
    this.ctx.storage.sql.exec(
      `INSERT INTO gmail_tokens(account, refresh_token, access_token, access_token_expires_at, gmail_address, scopes, connected_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(account) DO UPDATE SET refresh_token=excluded.refresh_token, access_token=excluded.access_token, scopes=excluded.scopes,
         access_token_expires_at=excluded.access_token_expires_at, gmail_address=excluded.gmail_address, updated_at=excluded.updated_at`,
      account, refreshToken, text(tokens.accessToken), Number(tokens.accessTokenExpiresAt) || null,
      text(tokens.gmailAddress) || text(existing?.gmail_address), scopes, new Date().toISOString(), new Date().toISOString()
    );
  }

  private deleteGmailTokens(accountValue: unknown): void {
    this.ctx.storage.sql.exec('DELETE FROM gmail_tokens WHERE account = ?', canonicalAccount(accountValue));
  }

  /** 取得目前帳號可用的 Gmail access token；過期就用 refresh_token 換新的，換不到就清掉連線並丟出錯誤。 */
  private async getValidGmailAccessToken(accountValue: unknown): Promise<string> {
    const account = canonicalAccount(accountValue);
    const stored = this.getGmailTokens(account);
    if (!stored) throw new Error('尚未連接 Gmail，請先在「發信」選單裡連接 Gmail 帳號');
    const expiresAt = Number(stored.access_token_expires_at) || 0;
    if (stored.access_token && expiresAt - 60_000 > Date.now()) return stored.access_token;
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({
        grant_type: 'refresh_token', refresh_token: stored.refresh_token,
        client_id: this.env.GMAIL_OAUTH_CLIENT_ID, client_secret: this.env.GMAIL_OAUTH_CLIENT_SECRET
      })
    });
    const data = await response.json().catch(() => ({})) as Row;
    if (!response.ok || !text(data.access_token)) {
      this.deleteGmailTokens(account);
      throw new Error('Gmail 連結已失效，請重新連接');
    }
    const accessToken = text(data.access_token);
    const expiresIn = Number(data.expires_in) || 3600;
    this.setGmailTokens(account, {
      accessToken, accessTokenExpiresAt: Date.now() + expiresIn * 1000,
      ...(text(data.scope) ? { scopes: text(data.scope) } : {})
    });
    return accessToken;
  }

  private deleteAccountPrivateState(accountValue: unknown): void {
    const account = canonicalAccount(accountValue);
    this.ctx.storage.sql.exec('DELETE FROM local_password_accounts WHERE account = ?', account);
    this.deleteGmailTokens(account);
    const sessions = this.ctx.storage.sql.exec<{ token_hash: string; payload: string }>('SELECT token_hash, payload FROM sessions').toArray();
    for (const row of sessions) {
      try {
        if (canonicalAccount((JSON.parse(row.payload) as SessionRecord).account) === account) {
          this.ctx.storage.sql.exec('DELETE FROM sessions WHERE token_hash = ?', row.token_hash);
        }
      } catch { /* malformed sessions are removed by their normal expiry path */ }
    }
  }

  private async assertLoginRate(context: RequestContext): Promise<void> {
    const identityHash = await sha256Base64Url(`${context.ip}|${context.userAgent.slice(0, 120)}`);
    const rows = this.ctx.storage.sql.exec<{ attempts: number; window_started_at: number }>(
      'SELECT attempts, window_started_at FROM login_attempts WHERE identity_hash = ?', identityHash
    ).toArray();
    const now = Date.now();
    if (!rows.length || now - Number(rows[0].window_started_at) >= LOGIN_WINDOW_MS) {
      this.ctx.storage.sql.exec(
        `INSERT INTO login_attempts(identity_hash, attempts, window_started_at) VALUES (?, 1, ?)
         ON CONFLICT(identity_hash) DO UPDATE SET attempts=1, window_started_at=excluded.window_started_at`,
        identityHash, now
      );
      return;
    }
    const attempts = Number(rows[0].attempts) + 1;
    this.ctx.storage.sql.exec('UPDATE login_attempts SET attempts=? WHERE identity_hash=?', attempts, identityHash);
    if (attempts > MAX_LOGIN_ATTEMPTS) throw new Error('登入嘗試次數過多，請稍後再試');
  }

  /** 小幫手答不上來時，用提問者的名字在「問題回報」開一筆（狀態：回報中），不檢查回報權限（是系統代為回報）。 */
  private async fileAssistantIssue(reporter: string, content: string, suggestion: string): Promise<void> {
    await this.mutate('reportIssue', null, draft => {
      const time = nowTaipei();
      const row = Object.fromEntries(TABLE_SCHEMAS.bug_report.headers.map((header: string) => [header, ''])) as Row;
      Object.assign(row, { '姓名': reporter || '未登入', '時間': time, '內容': content, '修改建議': suggestion, '狀態': '回報中', '狀態更改時間': time, '回報中': time });
      draft.tables.bug_report.rows.push(row);
      return { result: { ok: true, action: 'reportIssue' }, changedTables: ['bug_report'] };
    });
  }

  private async mutate(
    action: string,
    session: SessionRecord | null,
    mutator: (draft: DatabaseSnapshot) => MutatorResult | Promise<MutatorResult>
  ): Promise<ApiResult> {
    if (this.env.MAINTENANCE_MODE === 'on') return { ok: false, reason: 'MAINTENANCE', error: '系統維護中，請稍後再試' };
    return this.serialized(async () => {
      let stored = this.storedSnapshot();
      if (!stored) {
        stored = await loadGitHubDatabase(this.env);
        this.persistSnapshot(stored);
      }
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const draft = cloneDatabase(stored.database);
        const outcome = await mutator(draft);
        if (outcome.changed === false) return { ...outcome.result, jsonRevision: draft.revision, revision: draft.revision, unchanged: true };
        // 這兩欄是修改統計表的派生值，任何寫入在送往 GitHub 前都再校正一次。
        recalculateDatabaseModificationCounts(draft);
        normalizeSettingsDepartments(draft);
        normalizeCaseStatuses(draft);
        draft.revision = Math.max(0, Number(draft.revision) || 0) + 1;
        draft.updatedAt = new Date().toISOString();
        draft.internal.sessions = {};
        pruneIdempotency(draft);
        try {
          const committed = await commitGitHubDatabase(this.env, draft, stored.sha, commitMessage(action, session));
          this.persistSnapshot({ database: committed.database, sha: committed.sha });
          try { await this.queueAudit(diffAudit(stored.database, draft, auditActor(session), action)); } catch { /* 紀錄失敗不影響資料寫入 */ }
          this.pushDatabaseRevision(draft.revision);
          return {
            ...outcome.result,
            storage: 'cloudflare-worker-github-json',
            jsonRevision: draft.revision,
            revision: draft.revision,
            githubCommitSha: committed.commitSha,
            changedTables: outcome.changedTables || []
          };
        } catch (error) {
          if (Number((error as { status?: number }).status) !== 409 || attempt > 0) throw error;
          stored = await loadGitHubDatabase(this.env);
          this.persistSnapshot(stored);
        }
      }
      throw new Error('JSON 寫入發生版本衝突，請重新整理後再試');
    });
  }

  private requireSession(session: SessionRecord | null): SessionRecord {
    if (!session) throw new Error('請先登入後再執行此操作');
    return session;
  }

  private requireAccess(database: DatabaseSnapshot, session: SessionRecord | null, capability: string): SessionRecord {
    return requireCapability(database, session, capability) as SessionRecord;
  }

  private requireAnyAccess(database: DatabaseSnapshot, session: SessionRecord | null, capabilities: string[]): SessionRecord {
    const current = this.requireSession(session);
    if (capabilities.some(capability => hasCapability(database, current, capability))) return current;
    throw new Error(`此帳號沒有「${capabilities.join('／')}」權限`);
  }

  /** 疊加式的資料列層級授權：角色權限允許就直接放行，否則額外檢查客戶別的專案負責人是否等於這筆案件本人（見 model.ts 的 hasRowCapability）。 */
  private requireRowAccess(database: DatabaseSnapshot, session: SessionRecord | null, capability: string, row: Row | undefined): SessionRecord {
    const current = this.requireSession(session);
    if (hasRowCapability(database, current, capability, row || {})) return current;
    throw new Error(`此帳號沒有「${capability}」權限`);
  }

  private async googleLogin(payload: ApiPayload, context: RequestContext): Promise<ApiResult> {
    await this.assertLoginRate(context);
    const credential = text(payload.credential || payload.idToken);
    if (!credential) return { ok: false, action: 'googleLogin', error: '缺少 Google credential' };
    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, {
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) return { ok: false, action: 'googleLogin', error: 'Google token 驗證失敗', reason: 'TOKENINFO_FAILED' };
    const profile = await response.json() as Row;
    if (text(profile.aud) !== this.env.GOOGLE_OAUTH_CLIENT_ID) return { ok: false, action: 'googleLogin', error: 'Google OAuth client_id 不符合', reason: 'CLIENT_ID_MISMATCH' };
    if (!['true', '1'].includes(text(profile.email_verified).toLowerCase())) return { ok: false, action: 'googleLogin', error: 'Google 信箱尚未通過驗證', reason: 'EMAIL_NOT_VERIFIED' };
    if (Number(profile.exp) * 1000 <= Date.now()) return { ok: false, action: 'googleLogin', error: 'Google 登入憑證已過期', reason: 'TOKEN_EXPIRED' };
    const account = canonicalAccount(profile.email);
    if (!isAllowedLoginAccount(account)) return { ok: false, action: 'googleLogin', error: '請使用公司信箱（@emctaipei.com，或呈鈺顧問的 @jadeit.cc）登入', reason: 'DOMAIN_NOT_ALLOWED' };
    const { database } = await this.snapshot();
    const row = settingsRow(database, account);
    if (!row) return { ok: false, action: 'googleLogin', error: '此帳號尚未加入 JSON 資料庫「設定」，請聯絡管理者新增人員', reason: 'JSON_USER_NOT_REGISTERED' };
    const user = text(row['名字'] || profile.name || account.split('@')[0]);
    const issued = await this.createSession({ user, account, provider: 'google' });
    return {
      ok: true, action: 'googleLogin', provider: 'google', user, account, email: account,
      token: issued.token, expiresIn: issued.expiresIn, settings: settingsResponse(row),
      access: accessProfile(database, issued.session),
      loginDebug: { account, user, aud: text(profile.aud), expiresIn: issued.expiresIn, workerVersion: VERSION }
    };
  }

  private async passwordLogin(payload: ApiPayload, context: RequestContext): Promise<ApiResult> {
    await this.assertLoginRate(context);
    const password = text(payload.password);
    if (!password) return { ok: false, action: 'login', error: '帳號或密碼不正確' };
    const requestedAccount = canonicalAccount(payload.account || payload.user);
    const { database } = await this.snapshot();
    let account = '';
    if (!account) {
      const allowed = this.env.ADMIN_LOGIN_ACCOUNTS.split(',').map(canonicalAccount).includes(requestedAccount);
      if (allowed && await secureEqual(password, this.env.ADMIN_LOGIN_PASSWORD)) account = requestedAccount;
    }
    if (!account) {
      const passwordRows = database.tables['帳號權限'].rows.filter(row => text(row['登入方式']) === '密碼' || canonicalAccount(row['帳號']).startsWith('local:'));
      for (const permissionRow of passwordRows) {
        const candidateAccount = canonicalAccount(permissionRow['帳號']);
        const passwordHash = this.localPasswordHash(candidateAccount) || text(permissionRow['密碼雜湊']);
        if (!passwordHash || !await verifyLocalPassword(password, passwordHash)) continue;
        if (text(permissionRow['狀態']) === '停用') return { ok: false, action: 'login', error: '帳號已停用', reason: 'ACCOUNT_DISABLED' };
        account = candidateAccount;
        break;
      }
    }
    if (!account) return { ok: false, action: 'login', error: '帳號或密碼不正確' };
    const row = settingsRow(database, account);
    if (!row) return { ok: false, action: 'login', error: '帳號或密碼不正確' };
    const user = text(row['名字'] || account.split('@')[0]);
    const issued = await this.createSession({ user, account, provider: 'password', passwordSessionVersion: 2 });
    return { ok: true, action: 'login', provider: 'password', user, account, email: account.includes('@') ? account : '', token: issued.token, expiresIn: issued.expiresIn, settings: settingsResponse(row), access: accessProfile(database, issued.session) };
  }

  private async erpLogin(payload: ApiPayload, context: RequestContext): Promise<ApiResult> {
    await this.assertLoginRate(context);
    const code = text(payload.code);
    const codeVerifier = text(payload.codeVerifier || payload.code_verifier);
    const redirectUri = text(payload.redirectUri || payload.redirect_uri || this.env.ERP_REDIRECT_URI);
    if (!code) return { ok: false, action: 'erpLogin', error: '缺少 ERP 授權碼', reason: 'ERP_CODE_MISSING' };
    if (!codeVerifier) return { ok: false, action: 'erpLogin', error: '缺少 ERP PKCE verifier', reason: 'ERP_VERIFIER_MISSING' };
    if (redirectUri !== this.env.ERP_REDIRECT_URI) return { ok: false, action: 'erpLogin', error: 'ERP redirect_uri 與後端設定不一致', reason: 'ERP_REDIRECT_URI_MISMATCH' };
    const tokenResponse = await fetch(`${this.env.ERP_BASE_URL.replace(/\/+$/, '')}/api/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({
        grant_type: 'authorization_code', code, redirect_uri: this.env.ERP_REDIRECT_URI,
        client_id: this.env.ERP_CLIENT_ID, client_secret: this.env.ERP_CLIENT_SECRET, code_verifier: codeVerifier
      })
    });
    const tokenData = await tokenResponse.json().catch(() => ({})) as Row;
    if (!tokenResponse.ok || !text(tokenData.access_token)) return { ok: false, action: 'erpLogin', error: text(tokenData.error_description || tokenData.error) || `ERP token 換取失敗：${tokenResponse.status}`, reason: text(tokenData.error) || 'ERP_TOKEN_FAILED', status: tokenResponse.status };
    const profileResponse = await fetch(`${this.env.ERP_BASE_URL.replace(/\/+$/, '')}/api/oauth/userinfo`, {
      headers: { Authorization: `Bearer ${text(tokenData.access_token)}`, Accept: 'application/json' }
    });
    const profile = await profileResponse.json().catch(() => ({})) as Row;
    if (!profileResponse.ok || profile.is_active === false) return { ok: false, action: 'erpLogin', error: text(profile.error_description || profile.error) || 'ERP 帳號已停用或無效', reason: 'ERP_ACCOUNT_INACTIVE' };
    const account = canonicalAccount(profile.email);
    if (!account.endsWith('@emctaipei.com')) return { ok: false, action: 'erpLogin', error: '請使用 @emctaipei.com 公司帳號登入', reason: 'DOMAIN_NOT_ALLOWED' };
    let stored = await this.snapshot();
    let row = settingsRow(stored.database, account);
    if (!row) {
      const created = await this.mutate('erp-login-register', null, draft => {
        const newRow = Object.fromEntries(TABLE_SCHEMAS['設定'].headers.map((header: string) => [header, ''])) as Row;
        newRow['帳號'] = account;
        newRow['名字'] = text(profile.name || profile.name_en) || account.split('@')[0];
        newRow['顯示名'] = newRow['名字'];
        newRow['部門'] = normalizeDepartmentName(profile.department);
        draft.tables['設定'].rows.push(newRow);
        return { result: { ok: true, action: 'erp-login-register' }, changedTables: ['設定'] };
      });
      if (!created.ok) return created;
      stored = await this.snapshot();
      row = settingsRow(stored.database, account);
      if (!created.ok || !row) throw new Error('ERP 帳號建立失敗');
    }
    const user = text(row['名字'] || profile.name || profile.name_en || account.split('@')[0]);
    const issued = await this.createSession({
      user, account, provider: 'erp', department: normalizeDepartmentName(profile.department), role: text(profile.role), erpEmployeeId: text(profile.employee_id)
    });
    return {
      ok: true, action: 'erpLogin', provider: 'erp', user, account, email: account,
      token: issued.token, expiresIn: issued.expiresIn, settings: settingsResponse(row), access: accessProfile(stored.database, issued.session),
      erpProfile: {
        employee_id: text(profile.employee_id), name: text(profile.name), name_en: text(profile.name_en), email: account,
        role: text(profile.role), department: normalizeDepartmentName(profile.department), rank: text(profile.rank), title: text(profile.title),
        is_active: profile.is_active !== false, is_pm: Boolean(profile.is_pm)
      }
    };
  }

  /** 已登入使用者額外連接 Gmail（授權碼交換，換 refresh_token 存進 gmail_tokens）。 */
  private async gmailOauthConnect(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireAccess(database, session, 'request.mail');
    const code = text(payload.code);
    const codeVerifier = text(payload.codeVerifier || payload.code_verifier);
    const redirectUri = text(payload.redirectUri || payload.redirect_uri || this.env.ERP_REDIRECT_URI);
    if (!code) return { ok: false, action: 'gmailOauthConnect', error: '缺少 Google 授權碼', reason: 'GMAIL_CODE_MISSING' };
    if (redirectUri !== this.env.ERP_REDIRECT_URI) return { ok: false, action: 'gmailOauthConnect', error: 'redirect_uri 與後端設定不一致', reason: 'GMAIL_REDIRECT_URI_MISMATCH' };
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({
        grant_type: 'authorization_code', code, redirect_uri: redirectUri,
        client_id: this.env.GMAIL_OAUTH_CLIENT_ID, client_secret: this.env.GMAIL_OAUTH_CLIENT_SECRET,
        ...(codeVerifier ? { code_verifier: codeVerifier } : {})
      })
    });
    const tokenData = await tokenResponse.json().catch(() => ({})) as Row;
    if (!tokenResponse.ok || !text(tokenData.access_token)) {
      return { ok: false, action: 'gmailOauthConnect', error: text(tokenData.error_description || tokenData.error) || `Gmail 授權碼換取失敗：${tokenResponse.status}`, reason: text(tokenData.error) || 'GMAIL_TOKEN_FAILED' };
    }
    const profileResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${text(tokenData.access_token)}`, Accept: 'application/json' }
    });
    const profile = await profileResponse.json().catch(() => ({})) as Row;
    const gmailAddress = text(profile.email);
    this.setGmailTokens(current.account, {
      refreshToken: text(tokenData.refresh_token), accessToken: text(tokenData.access_token),
      accessTokenExpiresAt: Date.now() + (Number(tokenData.expires_in) || 3600) * 1000, gmailAddress,
      scopes: text(tokenData.scope)
    });
    // canCreateDraft 讓前端在使用者按下「指定排程時間」之前就能提示授權不足，不必等排程完才發現沒草稿。
    return {
      ok: true, action: 'gmailOauthConnect', gmailAddress,
      canCreateDraft: gmailScopesAllowDraft(tokenData.scope),
      canReadCalendar: gmailScopesAllowCalendar(tokenData.scope),
      canReadCalendarDetails: gmailScopesAllowCalendarDetails(tokenData.scope)
    };
  }

  private gmailStatus(database: DatabaseSnapshot, session: SessionRecord | null): ApiResult {
    const current = this.requireAccess(database, session, 'request.mail');
    const stored = this.getGmailTokens(current.account);
    return {
      ok: true, action: 'gmailStatus', connected: Boolean(stored), gmailAddress: text(stored?.gmail_address),
      canCreateDraft: Boolean(stored) && gmailScopesAllowDraft(stored?.scopes),
      canReadCalendar: Boolean(stored) && gmailScopesAllowCalendar(stored?.scopes),
      canReadCalendarDetails: Boolean(stored) && gmailScopesAllowCalendarDetails(stored?.scopes)
    };
  }

  /** 讀取目前連接的 Gmail 帳號設定的簽名檔（需要 gmail.settings.basic 範圍；沒有這個範圍的舊連線會收到 403，回傳明確的 reason 讓前端可以提示重新連接而不是整個擋住）。
   * Gmail 的 sendAs.list 本來就會回傳這個帳號設定的「所有」傳送郵件地址，每一個都可能各自帶不同的簽名檔——
   * 過去這裡只挑出「目前連接位址那一筆」（或 fallback 用 isPrimary）當作唯一的自動帶入簽名檔，其餘完全被丟棄；
   * 這次額外把整份清單（只保留真的有填簽名檔內容的項目）一併回傳，讓前端可以做「選擇不同預設簽名檔」的選單，
   * 不需要另外新增任何資料表或後台管理介面，單純多攤開既有已經抓到的資料。`signature` 這個既有欄位維持不變，
   * 繼續給「開啟編輯器自動帶入」這條既有路徑使用，不影響既有行為。 */
  private async getGmailSignature(database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireAccess(database, session, 'request.mail');
    const stored = this.getGmailTokens(current.account);
    if (!stored) return { ok: false, action: 'getGmailSignature', error: '尚未連接 Gmail' };
    const accessToken = await this.getValidGmailAccessToken(current.account);
    const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/settings/sendAs', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (response.status === 403) return { ok: false, action: 'getGmailSignature', error: '需要重新連接 Gmail 才能讀取簽名檔', reason: 'INSUFFICIENT_SCOPE' };
    const data = await response.json().catch(() => ({})) as Row;
    if (!response.ok) return { ok: false, action: 'getGmailSignature', error: text((data.error as Row)?.message) || `讀取簽名檔失敗：${response.status}` };
    const sendAsList = Array.isArray(data.sendAs) ? data.sendAs.map(asRow) : [];
    const match = sendAsList.find(item => text(item.sendAsEmail).toLowerCase() === text(stored.gmail_address).toLowerCase())
      || sendAsList.find(item => item.isPrimary);
    const signatures = sendAsList
      .map(item => ({ email: text(item.sendAsEmail), displayName: text(item.displayName), isPrimary: Boolean(item.isPrimary), signature: text(item.signature) }))
      .filter(item => item.signature.trim());
    return { ok: true, action: 'getGmailSignature', signature: text(match?.signature), signatures };
  }

  private async gmailDisconnect(database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireAccess(database, session, 'request.mail');
    const stored = this.getGmailTokens(current.account);
    if (stored?.refresh_token) {
      try {
        await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(stored.refresh_token)}`, { method: 'POST' });
      } catch { /* Google 撤銷失敗不擋斷線本身，DO 端連線紀錄仍會被刪除 */ }
    }
    this.deleteGmailTokens(current.account);
    return { ok: true, action: 'gmailDisconnect' };
  }

  /** 回覆全部風格的建議收件人／副本——依信件串最後一封信的標頭＋這次實際回信帳號的 Gmail 地址算出來，
   * getCaseMailThread（唯讀，讓前端可以先攤開顯示、讓使用者能編輯）與 replyCaseMail（送出時的最終
   * fallback，前端沒有帶 to/cc 時才會用到）共用同一套邏輯，確保兩邊算出來的預設值一致。 */
  private computeReplySuggestion(allMessages: unknown[], senderAccount: string): { to: string; cc: string } {
    const threadMessages = replyableThreadMessages(allMessages.map(asRow));
    const lastMessage = asRow(threadMessages[threadMessages.length - 1]);
    const headers = (asRow(lastMessage.payload).headers) as Array<{ name?: string; value?: string }> | undefined;
    const stored = this.getGmailTokens(senderAccount);
    const selfAddresses = new Set([canonicalAccount(senderAccount), text(stored?.gmail_address).toLowerCase()].filter(Boolean));
    const fromHeader = withoutBounceAddresses(gmailHeaderValue(headers, 'From'));
    const toHeader = withoutBounceAddresses(gmailHeaderValue(headers, 'To'));
    const ccHeader = withoutBounceAddresses(gmailHeaderValue(headers, 'Cc'));
    const fromSelf = extractEmailAddressesFromHeader(fromHeader).some(email => selfAddresses.has(email));
    // fromSelf 分支原本「排除自己後」可能整段變成空字串——最常見於同一個帳號身兼兩職（例如 PM 用自己的
    // 帳號填單寄出第一封信給「設計負責人」，之後又用同一個帳號登入回信）：上一封信的收件人本來就只有自己，
    // 排除自己後完全沒有剩下任何人，導致收件人欄位整個空白、使用者以為系統沒有帶入建議值。這種情況退回
    // 用 fromHeader（上一封信的寄件人，本來就是使用者這次要接續的對象）當收件人，至少不會是空的。
    const toAfterExcludingSelf = extractAddressEntriesFromHeader(toHeader).filter(entry => !selfAddresses.has(entry.email)).map(entry => entry.full).join(', ');
    const to = fromSelf ? (toAfterExcludingSelf || fromHeader) : fromHeader;
    // 副本比照一般信箱的「回覆全部」：把上一封信的收件人＋副本都留住（扣掉自己與這次要回覆的對象本身），
    // 確保討論串裡原本在場的人不會因為只是點了「回信」而被悄悄排除在外。「自己」同時要排除實際
    // 連接的 Gmail 信箱（例如 designer.mailbox@gmail.com）與系統帳號別名（例如
    // test.user@emctaipei.com）——這兩者在 Google Workspace 別名寄送的情境下常常是不同的兩個地址。
    // 這裡刻意用 extractAddressEntriesFromHeader（保留顯示名）而不是 extractEmailAddressesFromHeader
    // （只剩 email）組出最終要回傳的 cc 字串——後者只適合拿來做 email 是否存在的比對，如果拿它的結果直接
    // 組字串，前端信件編輯器的副本聯絡人晶片就只能顯示一長串信箱，不會顯示姓名。
    const excludedFromCc = new Set([...selfAddresses, ...extractEmailAddressesFromHeader(to)]);
    const seenCc = new Set<string>();
    const cc = [...extractAddressEntriesFromHeader(toHeader), ...extractAddressEntriesFromHeader(ccHeader)]
      .filter(entry => {
        if (excludedFromCc.has(entry.email) || seenCc.has(entry.email)) return false;
        seenCc.add(entry.email);
        return true;
      })
      .map(entry => entry.full)
      .join(', ');
    return { to, cc };
  }

  /** 透過 Gmail API 寄出案件信件（限第一次，該案件已經有信件串就拒絕，請改用回信）。 */
  private async sendCaseMail(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    if (this.env.MAINTENANCE_MODE === 'on') return { ok: false, reason: 'MAINTENANCE', error: '系統維護中，請稍後再試' };
    // 「合併信件」會把批次新增拆出來的好幾筆案件打包成一封寄出，所以這裡接受 caseIds 陣列；
    // 只有一筆時跟原本完全一樣。寄出後同一條 Gmail 討論串會綁到每一筆案件上，之後不論從哪一筆
    // 按「回信」，開的都是同一條討論串（本來就是同一件事的往來）。
    const caseIds = [...new Set((Array.isArray(payload.caseIds) ? payload.caseIds : [payload.caseId || payload.id])
      .map(text).filter(Boolean))];
    const caseId = caseIds[0] || '';
    const existingRow = database.tables.database.rows.find(item => text(item['案件編號']) === caseId);
    const current = this.requireRowAccess(database, session, 'request.mail', existingRow);
    const to = text(payload.to);
    const cc = text(Array.isArray(payload.cc) ? payload.cc.join(',') : payload.cc);
    const subject = text(payload.subject);
    const bodyHtml = resolveBodyHtml(payload);
    const signatureHtml = text(payload.signatureHtml);
    const inlineImages = resolveGmailInlineImages(payload);
    const attachments = resolveGmailAttachments(payload);
    if (!caseId) return { ok: false, action: 'sendCaseMail', error: '缺少案件編號' };
    if (!to || !subject) return { ok: false, action: 'sendCaseMail', error: '缺少收件人或主旨' };
    const row = existingRow;
    if (!row) return { ok: false, action: 'sendCaseMail', error: '找不到案件資料' };
    // 合併寄出時，每一筆都要各自通過權限檢查、也都必須還沒有信件串——只要有一筆不符合就整批不寄，
    // 避免寄出去之後只綁到其中幾筆、其餘案件卻按不了「回信」。
    const targetRows = caseIds.map(id => ({ id, row: database.tables.database.rows.find(item => text(item['案件編號']) === id) }));
    const missingRow = targetRows.find(item => !item.row);
    if (missingRow) return { ok: false, action: 'sendCaseMail', error: `找不到案件資料：${missingRow.id}` };
    for (const item of targetRows) this.requireRowAccess(database, session, 'request.mail', item.row);
    const boundRow = targetRows.find(item => text(item.row!['Gmail信件串ID']));
    if (boundRow) return { ok: false, action: 'sendCaseMail', error: `${boundRow.id} 已經有 Gmail 信件串，請改用「回信」`, reason: 'THREAD_EXISTS' };
    const accessToken = await this.getValidGmailAccessToken(current.account);
    const raw = buildGmailRawMessage({ to, cc, subject, bodyHtml, signatureHtml, inlineImages, attachments });
    const sendResponse = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ raw })
    });
    const sendData = await sendResponse.json().catch(() => ({})) as Row;
    if (!sendResponse.ok || !text(sendData.threadId)) {
      return { ok: false, action: 'sendCaseMail', error: text((sendData.error as Row)?.message) || `Gmail 寄送失敗：${sendResponse.status}` };
    }
    const threadId = text(sendData.threadId);
    await this.mutate('sendCaseMail', current, draft => {
      for (const id of caseIds) {
        const target = draft.tables.database.rows.find(item => text(item['案件編號']) === id);
        if (!target) throw new Error(`找不到案件資料：${id}`);
        target['Gmail信件串ID'] = threadId;
        target['Gmail寄件帳號'] = current.account;
      }
      return { result: { ok: true, action: 'sendCaseMail' }, changedTables: ['database'] };
    });
    return { ok: true, action: 'sendCaseMail', threadId, gmailMessageId: text(sendData.id), caseIds };
  }

  /** 設計師「串接」既有信件串的第一步——搜尋。填寫案件的通常是 PM／專案負責人，不是設計師，PM 常常直接
   * 用 Outlook 或自己的 Gmail 聯絡設計師，案件本身從沒經過這個系統寄過信，導致完全沒有 Gmail信件串ID，
   * 依賴這個欄位的既有機制（回信按鈕、NAS 輪次確認、設計師回覆信範本）都無法啟動。設計師自己的 Gmail
   * 信箱裡通常已經有跟 PM 往來討論這個案件的信件——這裡直接用登入設計師自己的 token 呼叫 Gmail 搜尋 API
   * 找信（預設用案件編號當關鍵字），不需要對方去 Gmail「顯示原始內容」找任何標頭資訊。只回傳輕量的
   * metadata（寄件人/主旨/摘要/時間/封數），不像 getCaseMailThread 會抓完整內文＋簽名檔比對——這裡的目的
   * 只是讓使用者從搜尋結果裡「認出」正確的那條討論串，不需要看完整內容。Gmail 的 messages.list 是依訊息
   * 逐封列出、不是依討論串分組，同一條討論串裡有好幾封信符合搜尋條件時會重複出現，這裡依 threadId 分組、
   * 只取每組裡最新一封的寄件人/主旨/摘要當代表，並計入這條討論串裡有幾封符合搜尋條件的信。 */
  private async searchGmailThreads(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const caseId = text(payload.caseId || payload.id);
    const row = database.tables.database.rows.find(item => text(item['案件編號']) === caseId);
    const current = this.requireRowAccess(database, session, 'request.mail', row);
    const query = text(payload.query) || caseId;
    if (!query) return { ok: false, action: 'searchGmailThreads', error: '缺少搜尋關鍵字' };
    const accessToken = await this.getValidGmailAccessToken(current.account);
    const listResponse = await fetch(
      // 草稿不能拿來串接（沒寄出過，也常常沒有 Message-Id），搜尋時就排除。
      `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=20&q=${encodeURIComponent(`${query} -in:drafts`)}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const listData = await listResponse.json().catch(() => ({})) as Row;
    if (!listResponse.ok) throw new Error(text((listData.error as Row)?.message) || `Gmail 搜尋失敗：${listResponse.status}`);
    const candidates = Array.isArray(listData.messages) ? listData.messages as Array<{ id?: string }> : [];
    if (!candidates.length) return { ok: true, action: 'searchGmailThreads', threads: [] };
    const details = await Promise.all(candidates.map(async item => {
      const id = text(item.id);
      if (!id) return null;
      try {
        const response = await fetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        if (!response.ok) return null;
        const data = await response.json().catch(() => ({})) as Row;
        const headers = (asRow(data.payload).headers) as Array<{ name?: string; value?: string }> | undefined;
        const threadId = text(data.threadId);
        if (!threadId) return null;
        return {
          threadId, from: gmailHeaderValue(headers, 'From'), subject: gmailHeaderValue(headers, 'Subject'),
          snippet: text(data.snippet), internalDate: Number(data.internalDate) || 0
        };
      } catch { return null; }
    }));
    const grouped = new Map<string, { threadId: string; from: string; subject: string; snippet: string; internalDate: number; messageCount: number }>();
    for (const item of details) {
      if (!item) continue;
      const existing = grouped.get(item.threadId);
      if (!existing) { grouped.set(item.threadId, { ...item, messageCount: 1 }); continue; }
      existing.messageCount += 1;
      if (item.internalDate > existing.internalDate) {
        existing.from = item.from; existing.subject = item.subject; existing.snippet = item.snippet; existing.internalDate = item.internalDate;
      }
    }
    const threads = [...grouped.values()].sort((a, b) => b.internalDate - a.internalDate).slice(0, 15).map(item => ({
      threadId: item.threadId, from: item.from, subject: item.subject, snippet: item.snippet,
      date: item.internalDate ? formatGmailDateForDisplay(new Date(item.internalDate).toISOString()) : '',
      messageCount: item.messageCount
    }));
    return { ok: true, action: 'searchGmailThreads', threads };
  }

  /** 「串接」流程的第二步——把使用者選定的既有信件串（或手動輸入路徑貼上的 Message-ID，這種情況改呼叫
   * 既有的 findOwnMailboxThreadId() 反查出目前帳號信箱裡對應的 threadId）寫回案件的 Gmail信件串ID／
   * Gmail寄件帳號，寫法比照 sendCaseMail 寄出成功後的既有寫回邏輯。這條信件串是從目前登入帳號自己的
   * Gmail 信箱搜尋/驗證出來的，之後這個案件的回信／讀信一律會用這個帳號的 token（見
   * getValidGmailAccessToken(owner)），所以這裡把 Gmail寄件帳號記成目前登入帳號，才會跟
   * sendCaseMail／replyCaseMail 既有的假設一致。案件已經有信件串時直接擋下，跟 sendCaseMail 的
   * THREAD_EXISTS 是同一種既有防呆，避免誤把既有信件串蓋掉。 */
  private async bindExistingThread(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const caseId = text(payload.caseId || payload.id);
    const existingRow = database.tables.database.rows.find(item => text(item['案件編號']) === caseId);
    const current = this.requireRowAccess(database, session, 'request.mail', existingRow);
    if (!caseId) return { ok: false, action: 'bindExistingThread', error: '缺少案件編號' };
    if (!existingRow) return { ok: false, action: 'bindExistingThread', error: '找不到案件資料' };
    if (text(existingRow['Gmail信件串ID'])) return { ok: false, action: 'bindExistingThread', error: '此案件已經有 Gmail 信件串', reason: 'THREAD_EXISTS' };
    const accessToken = await this.getValidGmailAccessToken(current.account);
    let threadId = text(payload.threadId);
    if (!threadId) {
      const messageId = text(payload.messageId);
      if (!messageId) return { ok: false, action: 'bindExistingThread', error: '請選擇信件串或輸入 Message-ID' };
      threadId = await findOwnMailboxThreadId(accessToken, messageId);
      if (!threadId) return { ok: false, action: 'bindExistingThread', error: '在你的 Gmail 信箱裡找不到符合這個 Message-ID 的信件，請確認貼上的內容是否正確' };
    }
    // 驗證這個 threadId 真的存在於目前帳號的信箱裡——Gmail API 本來就只會回傳目前 token 所屬信箱內的
    // 資料，就算前端被竄改送來別人的 threadId，這裡也只會得到「找不到」而不是誤綁到別人的信件串。
    const verifyResponse = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/threads/${encodeURIComponent(threadId)}?format=minimal`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (!verifyResponse.ok) return { ok: false, action: 'bindExistingThread', error: '找不到這條 Gmail 信件串，請重新搜尋或確認 Message-ID' };
    const result = await this.mutate('bindExistingThread', current, draft => {
      const target = draft.tables.database.rows.find(item => text(item['案件編號']) === caseId);
      if (!target) throw new Error('找不到案件資料');
      if (text(target['Gmail信件串ID'])) throw new Error('此案件已經有 Gmail 信件串');
      target['Gmail信件串ID'] = threadId;
      target['Gmail寄件帳號'] = current.account;
      return { result: { ok: true, action: 'bindExistingThread' }, changedTables: ['database'] };
    });
    if (!result.ok) return result;
    return { ok: true, action: 'bindExistingThread', threadId };
  }

  /** 讀取案件已寄出的 Gmail 信件串——2026-08-19 起需要同時通過兩層檢查才能查看/回覆：①客戶別「權限
   * 設定」白名單（跟 sendCaseMail／request.edit／request.delete 共用同一套 hasRowCapability，見
   * model.ts），客戶別沒設定過名單時退回一般角色權限判斷；②這個帳號的 email 是否出現在信件串本身的
   * 收件人/寄件人/副本裡（見 accountIsGmailThreadParticipant）——只有這封信原本就會寄給/副本給的人，
   * 才算「整串信件內容相關的人」，能看到內容也能回覆。兩者缺一不可：光是有客戶別權限、但不是這條討論
   * 串的實際相關人，一樣看不到內容（避免看到不相關的客戶通信內容）；反過來光是討論串相關人、但沒有這
   * 個客戶別的操作權限，也一樣被擋（跟發信/編輯/刪除的授權範圍保持一致）。Gmail 信件串實際上只存在寄
   * 件當下那個帳號自己的信箱裡，所以不論是誰在查看，實際呼叫 Gmail API 一律用
   * getValidGmailAccessToken(owner) 拿「當初寄件帳號」存的 token，不是目前登入者自己的 token——伺服器
   * 端本來就保存著寄件帳號的 refresh token，能代表它去讀信。只回傳 text/plain 內容＋內嵌圖片，不回傳
   * 原始 HTML（避免注入風險）。 */
  private async getCaseMailThread(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireSession(session);
    const caseId = text(payload.caseId || payload.id);
    const row = database.tables.database.rows.find(item => text(item['案件編號']) === caseId);
    if (!row) return { ok: false, action: 'getCaseMailThread', error: '找不到案件資料' };
    if (!hasRowCapability(database, current, 'request.mail', row)) {
      return { ok: false, action: 'getCaseMailThread', error: '此帳號沒有「request.mail」權限', reason: 'REQUEST_MAIL_DENIED' };
    }
    const threadId = text(row['Gmail信件串ID']);
    const owner = canonicalAccount(row['Gmail寄件帳號']);
    if (!threadId) return { ok: false, action: 'getCaseMailThread', error: '此案件尚未透過 Gmail 寄出過信件' };
    const accessToken = await this.getValidGmailAccessToken(owner);
    // 帳號可能存了不只一組簽名檔（Gmail 帳號本身的 sendAs 簽名＋所有自訂命名簽名檔，見個人設定「簽名檔
    // 設定」），歷史信件當初寄出時用的可能是「現在」已經不是預設、甚至已經被切換掉的其中一組——只拿
    // 「現在的預設簽名檔」單一比對，遇到帳號後來換過預設簽名檔的情況就會比對失敗，那封信的簽名檔會被誤判
    // 成一般內容，整段連格式一起顯示出來（貼近使用者回報的「簽名檔變成一段跑版純文字」）。這裡改成前端把
    // 「這個帳號目前存的所有簽名檔」都送過來，全部拿去比對，只要比對到任何一組就視為簽名檔一併截掉。
    const knownSignatureHtmlList = (Array.isArray(payload.signatureCandidates) ? payload.signatureCandidates.map(text) : [text(payload.signatureHtml)]).filter(Boolean);
    const knownSignatureTextList = knownSignatureHtmlList.map(htmlToPlainText);
    const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/threads/${encodeURIComponent(threadId)}?format=full`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    const data = await response.json().catch(() => ({})) as Row;
    if (!response.ok) return { ok: false, action: 'getCaseMailThread', error: text((data.error as Row)?.message) || `Gmail 讀取失敗：${response.status}` };
    const rawMessages = deliveredThreadMessages(Array.isArray(data.messages) ? data.messages : []);
    console.log(`getCaseMailThread ${caseId} viewer=${current.account} user=${current.user} owner=${owner} raw=${Array.isArray(data.messages) ? data.messages.length : -1} delivered=${rawMessages.length} designerMatch=${isCaseDesignerSession(row, current)}`);
    if (!rawMessages.length) {
      const all = Array.isArray(data.messages) ? data.messages.map(asRow) : [];
      const labels = all.map(m => (Array.isArray(m.labelIds) ? m.labelIds.map(text).join('/') : '無標籤') || '無標籤').join('、');
      return { ok: false, action: 'getCaseMailThread', error: `Gmail 信件串裡沒有可顯示的信件（寄件帳號 ${owner}，共 ${all.length} 封${labels ? `，標籤：${labels}` : ''}）`, reason: 'GMAIL_THREAD_EMPTY' };
    }
    if (!canAccessCaseMailThread(current.account, owner, rawMessages, isCaseDesignerSession(row, current))) {
      return { ok: false, action: 'getCaseMailThread', error: '此信件串的收件人/副本裡沒有這個帳號，無法查看內容', reason: 'GMAIL_THREAD_NOT_PARTICIPANT' };
    }
    const messages: Row[] = [];
    const imageJobs: Array<{ messageId: string; parts: GmailMessagePart[]; images: Array<{ dataUrl: string; contentId: string }> }> = [];
    for (const message of rawMessages) {
      const messageRow = asRow(message);
      const payloadPart = messageRow.payload as GmailMessagePart | undefined;
      const bodyText = gmailMessagePlainBody(messageRow, knownSignatureTextList, knownSignatureHtmlList);
      const links = gmailMessageLinks(messageRow, knownSignatureHtmlList);
      // 除了純文字版本（HTML 抽取失敗時的備援），也把（已經先截掉簽名/引用串的）原始 HTML 一併給前端——
      // Worker 端不做任何淨化，前端一律要先經過自己的 DOMParser 白名單過濾器才能顯示，這裡刻意不做任何
      // 「看起來安全」的處理，把安全邊界完全收斂在前端唯一一處，避免兩邊各自處理一半、互相假設對方已經
      // 處理過而其實都沒有處理的風險。
      const bodyHtml = gmailMessageVisibleHtml(messageRow, knownSignatureHtmlList);
      const images: Array<{ dataUrl: string; contentId: string }> = [];
      imageJobs.push({ messageId: text(messageRow.id), parts: collectGmailImageParts(payloadPart).slice(0, GMAIL_THREAD_IMAGE_LIMIT_PER_MESSAGE).filter(part => text(part.body?.attachmentId)), images });
      messages.push({
        id: text(messageRow.id), from: gmailHeaderValue(payloadPart?.headers, 'From'), to: gmailHeaderValue(payloadPart?.headers, 'To'),
        cc: gmailHeaderValue(payloadPart?.headers, 'Cc'), date: formatGmailDateForDisplay(gmailHeaderValue(payloadPart?.headers, 'Date')),
        snippet: text(messageRow.snippet), bodyText, bodyHtml, links, images
      });
    }
    // 圖片一張一張抓是開信最慢的一段：先依信件順序分配總量上限，再同時抓（一次最多 6 張，Worker 的同時連線上限）。
    // 前端讀取失敗後的重試會帶 skipImages：只要文字與收件人，不抓圖。
    const candidates = imageJobs.flatMap(job => job.parts.map(part => ({ job, part }))).slice(0, GMAIL_THREAD_IMAGE_LIMIT_TOTAL);
    let imageBytes = 0;
    const downloads = payload.skipImages === true ? [] : candidates.filter(({ part }) => {
      const size = Number(part.body?.size) || 0;
      if (imageBytes + size > GMAIL_THREAD_IMAGE_MAX_TOTAL_BYTES) return false;
      imageBytes += size;
      return true;
    });
    const fetched: Array<{ dataUrl: string; contentId: string } | null> = [];
    for (let start = 0; start < downloads.length; start += 6) {
      fetched.push(...await Promise.all(downloads.slice(start, start + 6).map(async ({ job, part }) => {
        try {
          const attResponse = await fetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(job.messageId)}/attachments/${encodeURIComponent(text(part.body?.attachmentId))}`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          if (!attResponse.ok) { await attResponse.body?.cancel(); return null; }
          const attData = await attResponse.json().catch(() => ({})) as Row;
          const rawData = text(attData.data);
          if (!rawData) return null;
          // Content-ID 標頭原始格式帶尖括號（例如 <abc123@mail.gmail.com>），HTML 內文裡對應的
          // <img src="cid:abc123@mail.gmail.com"> 參照不帶尖括號——去掉頭尾尖括號才能讓前端正確比對，
          // 把這張圖片安插回本文裡原本引用它的位置，而不是變成跟本文脫節、只能另外看的縮圖清單。
          const contentId = gmailHeaderValue(part.headers, 'Content-ID').replace(/^<|>$/g, '').trim();
          return { dataUrl: gmailAttachmentDataUrl(text(part.mimeType), rawData), contentId };
        } catch { return null; /* 單張圖片抓取失敗不擋整封信的顯示，略過這一張即可 */ }
      })));
    }
    fetched.forEach((image, index) => { if (image) downloads[index].job.images.push(image); });
    // 給前端「回覆」編輯器預先帶入、可再修改的收件人／副本建議值——跟 replyCaseMail 送出時如果前端
    // 沒帶 to/cc 會用的 fallback 是同一套計算方式（computeReplySuggestion），確保兩邊看到的預設值一致。
    const suggestion = rawMessages.length ? this.computeReplySuggestion(rawMessages, current.account) : { to: '', cc: '' };
    const replyFrom = text(this.getGmailTokens(current.account)?.gmail_address) || current.account;
    return { ok: true, action: 'getCaseMailThread', threadId, messages, imagesSkipped: candidates.length - downloads.length, replyFrom, suggestedTo: suggestion.to, suggestedCc: suggestion.cc };
  }

  /** 在既有信件串裡回覆一封信——讀取歷史仍使用當初寄件帳號的 token，但實際送出必須使用目前登入
   * 帳號自己連接的 Gmail token，收件人才會看到真正的回信者。當前帳號不是原寄件帳號時，原 threadId 屬於別的
   * Gmail 信箱，不可送給 messages.send；改由 In-Reply-To／References／同主旨維持郵件用戶端的回覆關聯。
   * 先抓整條信件串每一封信的標頭（含 Cc，用來判斷誰是「相關人」）組出正確的 In-Reply-To/References，並把
   * 上一封信的內容放進標準引用區，讓收件端保有前文脈絡。 */
  private async replyCaseMail(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireSession(session);
    const caseId = text(payload.caseId || payload.id);
    const row = database.tables.database.rows.find(item => text(item['案件編號']) === caseId);
    if (!row) return { ok: false, action: 'replyCaseMail', error: '找不到案件資料' };
    if (!hasRowCapability(database, current, 'request.mail', row)) {
      return { ok: false, action: 'replyCaseMail', error: '此帳號沒有「request.mail」權限', reason: 'REQUEST_MAIL_DENIED' };
    }
    const bodyHtml = resolveBodyHtml(payload);
    const signatureHtml = text(payload.signatureHtml);
    const inlineImages = resolveGmailInlineImages(payload);
    const attachments = resolveGmailAttachments(payload);
    if (!htmlToPlainText(bodyHtml) && !inlineImages.length && !attachments.length) return { ok: false, action: 'replyCaseMail', error: '回覆內容不可為空' };
    const threadId = text(row['Gmail信件串ID']);
    const owner = canonicalAccount(row['Gmail寄件帳號']);
    if (!threadId) return { ok: false, action: 'replyCaseMail', error: '此案件尚未透過 Gmail 寄出過信件' };
    const threadAccessToken = await this.getValidGmailAccessToken(owner);
    const threadResponse = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/threads/${encodeURIComponent(threadId)}?format=full`,
      { headers: { Authorization: `Bearer ${threadAccessToken}` } }
    );
    const threadData = await threadResponse.json().catch(() => ({})) as Row;
    const threadMessages = replyableThreadMessages(deliveredThreadMessages(Array.isArray(threadData.messages) ? threadData.messages : []));
    if (!threadResponse.ok || !threadMessages.length) return { ok: false, action: 'replyCaseMail', error: '找不到原始信件串，無法回覆' };
    if (!canAccessCaseMailThread(current.account, owner, threadMessages, isCaseDesignerSession(row, current))) {
      return { ok: false, action: 'replyCaseMail', error: '此信件串的收件人/副本裡沒有這個帳號，無法回覆', reason: 'GMAIL_THREAD_NOT_PARTICIPANT' };
    }
    const lastMessage = replyAnchorMessage(threadMessages) || asRow(threadMessages[threadMessages.length - 1]);
    const headers = (asRow(lastMessage.payload).headers) as Array<{ name?: string; value?: string }> | undefined;
    const lastMessageId = gmailHeaderValue(headers, 'Message-Id');
    const lastReferences = gmailHeaderValue(headers, 'References');
    const lastSubject = gmailHeaderValue(headers, 'Subject');
    if (!lastMessageId) return { ok: false, action: 'replyCaseMail', error: '無法取得原始信件標頭，無法回覆' };
    // 收件人／副本優先信任前端這次送來的值（信件編輯器裡使用者可以看到、也可以修改的欄位，2026-08-20
    // 起前端一律會帶）；沒帶（例如部署過渡期間還沒更新的舊分頁）才 fallback 用 computeReplySuggestion
    // 算出的「回覆全部」預設值，維持舊行為不中斷。
    const suggestion = this.computeReplySuggestion(threadMessages, current.account);
    const to = withoutBounceAddresses(text(payload.to)) || suggestion.to;
    if (!to) return { ok: false, action: 'replyCaseMail', error: '無法判斷回覆對象' };
    const cc = payload.cc !== undefined ? withoutBounceAddresses(text(Array.isArray(payload.cc) ? payload.cc.join(',') : payload.cc)) : suggestion.cc;
    const quote = gmailThreadQuote(threadMessages, htmlToPlainText(signatureHtml), signatureHtml);
    const candidateSubject = /^re:/i.test(lastSubject) ? lastSubject : `Re: ${lastSubject}`;
    const buildRaw = (subject: string) => buildGmailRawMessage({
      to, cc, subject: lastSubject, bodyHtml, signatureHtml, quotedHtml: quote.html, quotedText: quote.plainText, inlineImages, attachments,
      threadHeaders: { inReplyTo: lastMessageId, references: [lastReferences, lastMessageId].filter(Boolean).join(' '), subject }
    });
    const senderAccessToken = await this.getValidGmailAccessToken(current.account);
    // 同一帳號（owner===current.account）本來就是同一個信箱，直接沿用讀到的 threadId 即可；不同帳號則
    // 改查寄件帳號自己信箱裡對應的 threadId（見 findOwnMailboxThreadId 說明），確保寄件人自己也能在
    // Gmail 裡看到正確歸進同一條討論串的回覆，不是一封孤立、跟原討論串脫節的「Re:」信。
    const ownThreadId = owner === canonicalAccount(current.account)
      ? threadId
      : await findOwnMailboxThreadIdForThread(senderAccessToken, threadMessages);
    let sendResult: { threadId: string; messageId: string; threaded: boolean; threadNote?: string };
    try {
      sendResult = await sendThreadedGmailReply(senderAccessToken, ownThreadId, lastSubject, candidateSubject, buildRaw);
    } catch (err) {
      return { ok: false, action: 'replyCaseMail', error: err instanceof Error ? err.message : String(err) };
    }
    return { ok: true, action: 'replyCaseMail', gmailMessageId: sendResult.messageId, threaded: sendResult.threaded, ...(sendResult.threadNote ? { threadNote: sendResult.threadNote } : {}) };
  }

  private insertScheduledMail(options: {
    caseId: string; caseIds?: string[]; kind: 'send' | 'reply'; ownerAccount: string; requestedBy: string;
    to: string; cc: string; subject: string; bodyHtml: string; signatureHtml: string;
    inlineImages: GmailInlineImage[]; attachments: GmailAttachment[]; scheduledAt: number;
  }): string {
    const id = randomToken();
    const now = new Date().toISOString();
    const caseIds = [...new Set([options.caseId, ...(options.caseIds || [])].filter(Boolean))];
    this.ctx.storage.sql.exec(
      `INSERT INTO scheduled_mail(id, case_id, case_ids, kind, owner_account, requested_by, to_address, cc_address, subject, body_html, signature_html, inline_images, attachments, scheduled_at, status, error_message, draft_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NULL, NULL, ?, ?)`,
      id, options.caseId, JSON.stringify(caseIds), options.kind, canonicalAccount(options.ownerAccount), canonicalAccount(options.requestedBy),
      options.to, options.cc, options.subject, options.bodyHtml, options.signatureHtml, JSON.stringify(options.inlineImages),
      JSON.stringify(options.attachments), options.scheduledAt, now, now
    );
    return id;
  }

  /** 這筆排程不再需要寄出（取消排程、或案件已用其他方式寄出）時，把對應的 Gmail 草稿一併清掉。 */
  private async discardScheduledMailDraft(item: { draft_id?: string | null; owner_account: string }): Promise<void> {
    const draftId = text(item.draft_id);
    if (!draftId) return;
    try {
      const accessToken = await this.getValidGmailAccessToken(item.owner_account);
      await deleteGmailDraft(accessToken, draftId);
    } catch { /* 草稿刪不掉不影響取消本身 */ }
  }

  /** 「指定排程時間」寄信（第一次建立信件串）——驗證跟 sendCaseMail 一致，多一道 scheduledAt 檢查；
   * 排程建立當下就先驗證一次 Gmail token 有效（getValidGmailAccessToken 會嘗試 refresh），避免排到很久
   * 以後才發現帳號根本沒連 Gmail、使用者卻毫無所知——真正寄出時仍然會再驗一次，refresh token 有可能
   * 在排程等待期間才失效。這裡只登記排程，不做任何實際寄送，真正寄出交給 runScheduledDispatch()。
   *
   * caseIds：跟 sendCaseMail 同一套「一封信涵蓋多筆案件」的參數（批次新增後的「合併信件」）。每一筆案件
   * 都要通過 request.mail 檢查、都不能已經有信件串、也都不能已經有待寄出的排程；成功寄出後同一條
   * Gmail 信件串會綁到全部案件上（見 dispatchScheduledMailItem）。只帶 caseId 時行為與原本完全相同。
   *
   * 2026-09-30 起**不再**在使用者的 Gmail 草稿匣同步建立草稿。原本的用意是讓使用者能在 Gmail 端直接改
   * 內容，實際造成的後果卻是：那封信就這樣躺在「草稿」裡，同事看到「這封還沒寄出」就順手刪掉，時間到
   * 反而整封信沒寄出去（使用者實際回報）。Gmail API 沒有任何排程寄送的端點，也沒有辦法把信放進 Gmail
   * 的「已排程」檢視（那是 Gmail 前端自己的功能，API 不提供），所以「改放到已排程資料夾」做不到；改成
   * 完全不在 Gmail 留下任何待處理的東西，排程內容只存在這裡（Durable Object），要看要改都在系統的
   * 「已排程」清單（listScheduledMail／updateScheduledMail／cancelScheduledMail）。 */
  private async scheduleCaseMail(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const caseIds = [...new Set((Array.isArray(payload.caseIds) ? payload.caseIds : [payload.caseId || payload.id])
      .map(text).filter(Boolean))];
    const caseId = caseIds[0] || '';
    const targetRows = caseIds.map(id => ({ id, row: database.tables.database.rows.find(item => text(item['案件編號']) === id) }));
    const existingRow = targetRows[0]?.row;
    const current = this.requireRowAccess(database, session, 'request.mail', existingRow);
    for (const item of targetRows) this.requireRowAccess(database, session, 'request.mail', item.row);
    const to = text(payload.to);
    const cc = text(Array.isArray(payload.cc) ? payload.cc.join(',') : payload.cc);
    const subject = text(payload.subject);
    const bodyHtml = resolveBodyHtml(payload);
    const signatureHtml = text(payload.signatureHtml);
    const inlineImages = resolveGmailInlineImages(payload);
    const attachments = resolveGmailAttachments(payload);
    if (!caseId) return { ok: false, action: 'scheduleCaseMail', error: '缺少案件編號' };
    if (!to || !subject) return { ok: false, action: 'scheduleCaseMail', error: '缺少收件人或主旨' };
    if (targetRows.some(item => !item.row)) return { ok: false, action: 'scheduleCaseMail', error: '找不到案件資料' };
    const boundRow = targetRows.find(item => text(item.row!['Gmail信件串ID']));
    if (boundRow) {
      return { ok: false, action: 'scheduleCaseMail', error: `案件 ${boundRow.id} 已經有 Gmail 信件串，請改用「回信」`, reason: 'THREAD_EXISTS' };
    }
    const scheduledAt = parseScheduledAt(payload.scheduledAt);
    if (!scheduledAt) return { ok: false, action: 'scheduleCaseMail', error: '請指定合法的排程寄送時間（1 分鐘後到 1 年內）' };
    await this.getValidGmailAccessToken(current.account);
    // 同一案件的「首次寄信」只能有一筆待送排程（合併信件則是其中任何一筆案件都不能重複）。檢查放在最後
    // 一個 await 之後，與下面的 INSERT 之間沒有交出 Durable Object 執行權，兩個同時點下的請求也不會同時
    // 通過檢查而重複建立。待寄出的排程筆數本來就很少，直接全部讀出來在記憶體裡比對案件編號的交集，
    // 比替 case_ids 這個 JSON 欄位拼 SQL 條件單純可靠。
    const pendingSends = this.ctx.storage.sql.exec<{ id: string; case_id: string; case_ids: string | null; scheduled_at: number }>(
      `SELECT id, case_id, case_ids, scheduled_at FROM scheduled_mail
       WHERE kind = 'send' AND status IN ('pending', 'sending') ORDER BY created_at ASC`
    ).toArray();
    const clash = pendingSends.find(item => scheduledMailCaseIds(item).some(id => caseIds.includes(id)));
    if (clash) {
      return {
        ok: false, action: 'scheduleCaseMail', reason: 'SCHEDULE_EXISTS',
        error: '此案件已有一封待寄出的排程信件，不會重複建立',
        scheduledId: clash.id, scheduledAt: clash.scheduled_at
      };
    }
    const scheduledId = this.insertScheduledMail({
      caseId, caseIds, kind: 'send', ownerAccount: current.account, requestedBy: current.account,
      to, cc, subject, bodyHtml, signatureHtml, inlineImages, attachments, scheduledAt
    });
    return { ok: true, action: 'scheduleCaseMail', scheduledId, scheduledAt, caseIds };
  }

  /** 「指定排程時間」回信——驗證跟 replyCaseMail 一致（含討論串相關人檢查），多一道 scheduledAt 檢查。
   * 收件人／副本邏輯跟 replyCaseMail 完全一致：前端有帶就用前端的，沒帶才 fallback 用 computeReplySuggestion
   * 算出的「回覆全部」預設值。這裡只登記排程，In-Reply-To/References 標頭要等真正寄出那一刻
   * （dispatchScheduledMailItem）才重新讀一次信件串現況去組，不是排程當下就算好固定死——如果排程等待期間
   * 這條討論串又有新信件加入，寄出時仍然會正確接在「當時最新的那一封」後面，行為跟立即回信一致。 */
  private async scheduleCaseReply(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireSession(session);
    const caseId = text(payload.caseId || payload.id);
    const row = database.tables.database.rows.find(item => text(item['案件編號']) === caseId);
    if (!row) return { ok: false, action: 'scheduleCaseReply', error: '找不到案件資料' };
    if (!hasRowCapability(database, current, 'request.mail', row)) {
      return { ok: false, action: 'scheduleCaseReply', error: '此帳號沒有「request.mail」權限', reason: 'REQUEST_MAIL_DENIED' };
    }
    const bodyHtml = resolveBodyHtml(payload);
    const signatureHtml = text(payload.signatureHtml);
    const inlineImages = resolveGmailInlineImages(payload);
    const attachments = resolveGmailAttachments(payload);
    if (!htmlToPlainText(bodyHtml) && !inlineImages.length && !attachments.length) return { ok: false, action: 'scheduleCaseReply', error: '回覆內容不可為空' };
    const threadId = text(row['Gmail信件串ID']);
    const owner = canonicalAccount(row['Gmail寄件帳號']);
    if (!threadId) return { ok: false, action: 'scheduleCaseReply', error: '此案件尚未透過 Gmail 寄出過信件' };
    const accessToken = await this.getValidGmailAccessToken(owner);
    const threadMessages = await fetchGmailThreadMessages(accessToken, threadId);
    if (!canAccessCaseMailThread(current.account, owner, threadMessages, isCaseDesignerSession(row, current))) {
      return { ok: false, action: 'scheduleCaseReply', error: '此信件串的收件人/副本裡沒有這個帳號，無法回覆', reason: 'GMAIL_THREAD_NOT_PARTICIPANT' };
    }
    const suggestion = this.computeReplySuggestion(threadMessages, current.account);
    const to = withoutBounceAddresses(text(payload.to)) || suggestion.to;
    if (!to) return { ok: false, action: 'scheduleCaseReply', error: '無法判斷回覆對象' };
    const cc = payload.cc !== undefined ? withoutBounceAddresses(text(Array.isArray(payload.cc) ? payload.cc.join(',') : payload.cc)) : suggestion.cc;
    const scheduledAt = parseScheduledAt(payload.scheduledAt);
    if (!scheduledAt) return { ok: false, action: 'scheduleCaseReply', error: '請指定合法的排程寄送時間（1 分鐘後到 1 年內）' };
    await this.getValidGmailAccessToken(current.account);
    const scheduledId = this.insertScheduledMail({
      caseId, kind: 'reply', ownerAccount: current.account, requestedBy: current.account,
      to, cc, subject: '', bodyHtml, signatureHtml, inlineImages, attachments, scheduledAt
    });
    return { ok: true, action: 'scheduleCaseReply', scheduledId, scheduledAt };
  }

  /** 讀回一筆仍待寄送的完整排程草稿。正文、簽名與 inline image base64 只存在 Durable Object SQLite，
   * 不進公開 GitHub JSON；同時沿用案件 request.mail 權限，避免只知道排程 id 就能讀到信件內容。 */
  private getScheduledMail(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): ApiResult {
    const current = this.requireSession(session);
    const id = text(payload.id || payload.scheduledId);
    if (!id) return { ok: false, action: 'getScheduledMail', error: '缺少排程編號' };
    const item = this.ctx.storage.sql.exec<ScheduledMailRow>('SELECT * FROM scheduled_mail WHERE id = ?', id).toArray()[0];
    if (!item) return { ok: false, action: 'getScheduledMail', error: '找不到這筆排程' };
    if (item.status !== 'pending') return { ok: false, action: 'getScheduledMail', error: '這筆排程已經開始處理，無法再編輯', reason: 'SCHEDULE_NOT_PENDING' };
    const row = database.tables.database.rows.find(record => text(record['案件編號']) === item.case_id);
    if (!hasRowCapability(database, current, 'request.mail', row || {})) {
      return { ok: false, action: 'getScheduledMail', error: '此帳號沒有「request.mail」權限', reason: 'REQUEST_MAIL_DENIED' };
    }
    let inlineImages: GmailInlineImage[] = [];
    try { inlineImages = resolveGmailInlineImages({ inlineImages: JSON.parse(item.inline_images || '[]') }); }
    catch { return { ok: false, action: 'getScheduledMail', error: '排程中的內嵌圖片資料已損壞，無法安全編輯' }; }
    let attachments: GmailAttachment[] = [];
    try { attachments = resolveGmailAttachments({ attachments: JSON.parse(item.attachments || '[]') }); }
    catch { return { ok: false, action: 'getScheduledMail', error: '排程中的附加檔案資料已損壞，無法安全編輯' }; }
    return {
      ok: true, action: 'getScheduledMail', item: {
        id: item.id, caseId: item.case_id, kind: item.kind, ownerAccount: item.owner_account,
        to: item.to_address, cc: item.cc_address, subject: item.subject, bodyHtml: item.body_html,
        signatureHtml: item.signature_html, inlineImages, attachments, scheduledAt: item.scheduled_at,
        requestedBy: item.requested_by, createdAt: item.created_at, updatedAt: item.updated_at
      }
    };
  }

  /** 更新原本的 pending 排程，不先取消、也不另外建立第二筆。最後一個 UPDATE 帶 status='pending' 條件，
   * 就算 Cron 剛好在讀取草稿後搶先 claim 成 sending，也不會覆蓋正在寄送的內容或產生第二封信。 */
  private async updateScheduledMail(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireSession(session);
    const id = text(payload.id || payload.scheduledId);
    if (!id) return { ok: false, action: 'updateScheduledMail', error: '缺少排程編號' };
    const item = this.ctx.storage.sql.exec<ScheduledMailRow>('SELECT * FROM scheduled_mail WHERE id = ?', id).toArray()[0];
    if (!item) return { ok: false, action: 'updateScheduledMail', error: '找不到這筆排程' };
    if (item.status !== 'pending') return { ok: false, action: 'updateScheduledMail', error: '這筆排程已經開始處理，無法再修改', reason: 'SCHEDULE_NOT_PENDING' };
    const itemCaseIds = scheduledMailCaseIds(item);
    const itemRows = itemCaseIds.map(caseId => database.tables.database.rows.find(record => text(record['案件編號']) === caseId));
    const row = itemRows[0];
    if (!hasRowCapability(database, current, 'request.mail', row || {})) {
      return { ok: false, action: 'updateScheduledMail', error: '此帳號沒有「request.mail」權限', reason: 'REQUEST_MAIL_DENIED' };
    }
    const to = text(payload.to);
    const cc = text(Array.isArray(payload.cc) ? payload.cc.join(',') : payload.cc);
    const subject = item.kind === 'send' ? text(payload.subject) : '';
    const bodyHtml = resolveBodyHtml(payload);
    const signatureHtml = text(payload.signatureHtml);
    const inlineImages = resolveGmailInlineImages(payload);
    const attachments = resolveGmailAttachments(payload);
    const scheduledAt = parseScheduledAt(payload.scheduledAt);
    if (!to || (item.kind === 'send' && !subject)) return { ok: false, action: 'updateScheduledMail', error: '缺少收件人或主旨' };
    if (item.kind === 'reply' && !htmlToPlainText(bodyHtml) && !inlineImages.length && !attachments.length) return { ok: false, action: 'updateScheduledMail', error: '回覆內容不可為空' };
    if (!scheduledAt) return { ok: false, action: 'updateScheduledMail', error: '請指定合法的排程寄送時間（1 分鐘後到 1 年內）' };
    if (!row) return { ok: false, action: 'updateScheduledMail', error: '找不到案件資料' };
    if (item.kind === 'send' && itemRows.some(record => text(record?.['Gmail信件串ID']))) {
      return { ok: false, action: 'updateScheduledMail', error: '此案件已經有 Gmail 信件串，原排程不會再寄出', reason: 'THREAD_EXISTS' };
    }
    if (item.kind === 'reply' && !text(row['Gmail信件串ID'])) {
      return { ok: false, action: 'updateScheduledMail', error: '此案件已沒有可回覆的 Gmail 信件串' };
    }
    const updatedAt = new Date().toISOString();
    const updated = this.ctx.storage.sql.exec<{ id: string }>(
      `UPDATE scheduled_mail
       SET to_address = ?, cc_address = ?, subject = ?, body_html = ?, signature_html = ?, inline_images = ?, attachments = ?, scheduled_at = ?, error_message = NULL, updated_at = ?
       WHERE id = ? AND status = 'pending'
       RETURNING id`,
      to, cc, subject, bodyHtml, signatureHtml, JSON.stringify(inlineImages), JSON.stringify(attachments), scheduledAt, updatedAt, id
    ).toArray();
    if (updated.length !== 1) return { ok: false, action: 'updateScheduledMail', error: '這筆排程已經開始處理，無法再修改', reason: 'SCHEDULE_NOT_PENDING' };
    // 排程內容只存在這裡，不再同步到 Gmail 草稿匣（見 scheduleCaseMail 的說明）。舊版留下來、還沒寄出
    // 的排程可能仍帶著 draft_id，那份殘留草稿會在真正寄出或取消時一併清掉。
    return { ok: true, action: 'updateScheduledMail', id, scheduledAt, updatedAt };
  }

  /** 給信件編輯器顯示「已排程」清單用——只有跟 sendCaseMail/replyCaseMail 同一套 request.mail 權限的帳號
   * 才看得到，沒有另外限定「只能看自己排的」，因為這本來就是同一個案件、同一批人共用的信件操作範圍。 */
  private listScheduledMail(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): ApiResult {
    const current = this.requireSession(session);
    const caseId = text(payload.caseId || payload.id);
    if (!caseId) return { ok: false, action: 'listScheduledMail', error: '缺少案件編號' };
    const row = database.tables.database.rows.find(item => text(item['案件編號']) === caseId);
    if (!hasRowCapability(database, current, 'request.mail', row || {})) {
      return { ok: false, action: 'listScheduledMail', error: '此帳號沒有「request.mail」權限', reason: 'REQUEST_MAIL_DENIED' };
    }
    // 舊版在同一案件有多筆首次寄信排程時，第一筆成功後會把後續重複項目記成 failed。案件既然已經
    // 有 Gmail 信件串，這類項目實際上是「已成功寄出，重複排程未再寄」，在清單讀取時一次性改成 canceled，
    // 避免繼續以紅色「寄送失敗」誤導使用者；其他真正的 Gmail 失敗仍保留 failed 供查看。
    if (text(row?.['Gmail信件串ID'])) {
      this.ctx.storage.sql.exec(
        `UPDATE scheduled_mail SET status = 'canceled', error_message = NULL, updated_at = ?
         WHERE case_id = ? AND kind = 'send' AND status = 'failed'
           AND error_message LIKE '此案件已經有 Gmail 信件串%'`,
        new Date().toISOString(), caseId
      );
    }
    // case_ids LIKE '%"編號"%'：合併信件的排程只有一列，case_id 記的是其中第一筆案件，但這封信同時
    // 代表清單裡的每一筆案件，所以其餘案件也要能在自己的排程清單裡看到（並且「全部寄出」時才會正確
    // 判定成「已排程、不要再立即寄一次」）。案件編號本身沒有引號，用 JSON 陣列的引號夾住比對不會誤中。
    const items = this.ctx.storage.sql.exec<ScheduledMailRow>(
      `SELECT id, case_id, case_ids, kind, to_address, cc_address, subject, scheduled_at, status, error_message, requested_by, created_at
       FROM scheduled_mail WHERE case_id = ? OR case_ids LIKE ? ORDER BY scheduled_at DESC LIMIT 30`,
      caseId, `%"${caseId}"%`
    ).toArray();
    return {
      ok: true, action: 'listScheduledMail',
      // 前端排程寄信後不該再等 GitHub Pages 的靜態 db.json 部署。
      // 直接帶回 Durable Object 目前已經寫入的信件串狀態，讓前端能在 Cron 寄出後立即把「發信」切成「回信」。
      gmailThreadId: text(row?.['Gmail信件串ID']),
      gmailThreadOwnerAccount: canonicalAccount(row?.['Gmail寄件帳號']),
      items: items.map(item => ({
        id: item.id, kind: item.kind, to: item.to_address, cc: item.cc_address, subject: item.subject,
        scheduledAt: item.scheduled_at, status: item.status, errorMessage: item.error_message || '',
        requestedBy: item.requested_by, createdAt: item.created_at, caseIds: scheduledMailCaseIds(item)
      }))
    };
  }

  /** 所有「還沒寄出」的排程（跨案件），給案件列表在每個案件旁標出「已排程」、並提供找回編輯／取消的入口。
   * 只回傳這個帳號有「request.mail」權限的案件；只含清單需要的欄位（不含信件內文與附件）。 */
  private listPendingScheduledMail(database: DatabaseSnapshot, session: SessionRecord | null): ApiResult {
    const current = this.requireSession(session);
    const rows = this.ctx.storage.sql.exec<ScheduledMailRow>(
      `SELECT id, case_id, case_ids, kind, to_address, subject, scheduled_at, requested_by
       FROM scheduled_mail WHERE status = 'pending' ORDER BY scheduled_at ASC LIMIT 200`
    ).toArray();
    const items = rows.filter(item => {
      const row = database.tables.database.rows.find(record => text(record['案件編號']) === item.case_id);
      return hasRowCapability(database, current, 'request.mail', row || {});
    }).map(item => ({
      id: item.id, kind: item.kind, to: item.to_address, subject: item.subject,
      scheduledAt: item.scheduled_at, requestedBy: item.requested_by, caseIds: scheduledMailCaseIds(item)
    }));
    return { ok: true, action: 'listPendingScheduledMail', items };
  }

  /** 取消一筆還沒寄出的排程——只有還是 pending 狀態的才能取消（已經在寄送中／已寄出／已失敗／已取消都不能
   * 再改動），權限判斷比照該筆排程所屬案件的 request.mail（跟建立排程時同一套邏輯，不是只看「是不是本人排
   * 的」，因為信件操作本來就是同一批有權限的人共用，不是個人專屬）。 */
  private async cancelScheduledMail(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireSession(session);
    const id = text(payload.id || payload.scheduledId);
    if (!id) return { ok: false, action: 'cancelScheduledMail', error: '缺少排程編號' };
    const rows = this.ctx.storage.sql.exec<ScheduledMailRow>('SELECT * FROM scheduled_mail WHERE id = ?', id).toArray();
    const item = rows[0];
    if (!item) return { ok: false, action: 'cancelScheduledMail', error: '找不到這筆排程' };
    if (item.status !== 'pending') return { ok: false, action: 'cancelScheduledMail', error: '這筆排程已經處理過，無法取消' };
    const row = database.tables.database.rows.find(r => text(r['案件編號']) === item.case_id);
    if (!hasRowCapability(database, current, 'request.mail', row || {})) {
      return { ok: false, action: 'cancelScheduledMail', error: '此帳號沒有「request.mail」權限', reason: 'REQUEST_MAIL_DENIED' };
    }
    this.ctx.storage.sql.exec('UPDATE scheduled_mail SET status = ?, updated_at = ? WHERE id = ? AND status = ?', 'canceled', new Date().toISOString(), id, 'pending');
    // 取消排程之後，那封信不會再寄出，Gmail 信箱裡同步建立的草稿也一起刪掉，不留下一封永遠不會寄出、
    // 使用者卻可能誤以為「還會自動寄」的殘留草稿。
    await this.discardScheduledMailDraft(item);
    return { ok: true, action: 'cancelScheduledMail', id };
  }

  /** 實際把一筆排定的信寄出去——由 runScheduledDispatch() 對每一筆到期的排程各自呼叫。kind='send' 在真正
   * 寄出前重新檢查一次案件是否「已經有」Gmail 信件串（排程等待期間，案件有可能被用其他方式先寄出過），
   * 避免重複建立第二條信件串；成功後跟 sendCaseMail 一樣把 Gmail信件串ID／Gmail寄件帳號寫回 database 表。
   * kind='reply' 一律在寄出前重新讀一次信件串現況（fetchGmailThreadMessages/buildGmailReplyRawVariants），不是沿用
   * 排程建立當下的舊標頭，確保接在正確的最新一封信後面。失敗直接讓例外往外拋，由呼叫端統一記錄失敗原因。 */
  private async dispatchScheduledMailItem(item: ScheduledMailRow): Promise<{ outcome: 'sent' | 'canceled'; note?: string }> {
    const inlineImages = JSON.parse(item.inline_images || '[]') as GmailInlineImage[];
    const attachments = JSON.parse(item.attachments || '[]') as GmailAttachment[];
    const accessToken = await this.getValidGmailAccessToken(item.owner_account);
    if (item.kind === 'send') {
      const caseIds = scheduledMailCaseIds(item);
      const stored = await this.snapshot();
      const rows = caseIds.map(caseId => stored.database.tables.database.rows.find(r => text(r['案件編號']) === caseId));
      if (rows.some(row => !row)) throw new Error('找不到案件資料，排程未寄出');
      // 排程等待期間若已用其他方式建立信件串，代表「不需要再寄」，不是 Gmail 寄送失敗。
      if (rows.some(row => text(row!['Gmail信件串ID']))) {
        await this.discardScheduledMailDraft(item);
        return { outcome: 'canceled', note: '案件已經有 Gmail 信件串（可能已用其他方式寄出），排程未重複寄送' };
      }
      // 一律用這裡存下來的內容寄出。2026-09-30 之前是「有草稿就寄草稿，草稿被刪掉就視同取消不寄」——
      // 那個規則正是這次要修掉的問題：同事在草稿匣看到一封沒寄出的信、順手刪掉，時間到整封信就沒寄出去
      // （見 scheduleCaseMail 的說明）。舊版留下來的殘留草稿在寄出後順手清掉，免得草稿匣裡留著一封跟
      // 已寄出內容重複、看起來還沒寄的信。
      const raw = buildGmailRawMessage({ to: item.to_address, cc: item.cc_address, subject: item.subject, bodyHtml: item.body_html, signatureHtml: item.signature_html, inlineImages, attachments });
      const result = await postGmailMessage(accessToken, raw);
      await this.discardScheduledMailDraft(item);
      await this.mutate('scheduleCaseMail', { user: item.requested_by, account: item.requested_by, provider: 'password', expiresAt: Date.now() }, draft => {
        // 合併信件：同一條 Gmail 信件串要綁到這封信涵蓋的每一筆案件上，讓每一筆案件之後都能正常「回信」。
        for (const caseId of caseIds) {
          const target = draft.tables.database.rows.find(r => text(r['案件編號']) === caseId);
          if (!target) throw new Error('找不到案件資料');
          target['Gmail信件串ID'] = result.threadId;
          target['Gmail寄件帳號'] = item.owner_account;
        }
        return { result: { ok: true }, changedTables: ['database'] };
      });
      // 清掉舊版可能已建立的其他同案件首次寄信排程。包含 sending，因為同一輪 Cron 可能一次 claim 到多筆舊資料。
      for (const caseId of caseIds) {
        this.ctx.storage.sql.exec(
          `UPDATE scheduled_mail SET status = 'canceled', error_message = NULL, updated_at = ?
           WHERE kind = 'send' AND id <> ? AND status IN ('pending', 'sending') AND (case_id = ? OR case_ids LIKE ?)`,
          new Date().toISOString(), item.id, caseId, `%"${caseId}"%`
        );
      }
      return { outcome: 'sent' };
    }
    const stored = await this.snapshot();
    const row = stored.database.tables.database.rows.find(r => text(r['案件編號']) === item.case_id);
    if (!row) throw new Error('找不到案件資料，排程未寄出');
    const threadId = text(row['Gmail信件串ID']);
    if (!threadId) throw new Error('此案件已經沒有 Gmail 信件串，排程未寄出');
    const threadOwner = canonicalAccount(row['Gmail寄件帳號']);
    const threadAccessToken = threadOwner === canonicalAccount(item.owner_account)
      ? accessToken
      : await this.getValidGmailAccessToken(threadOwner);
    const threadMessages = await fetchGmailThreadMessages(threadAccessToken, threadId);
    const { lastSubject, candidateSubject, buildRaw } = buildGmailReplyRawVariants(threadMessages, { to: item.to_address, cc: item.cc_address, bodyHtml: item.body_html, signatureHtml: item.signature_html, inlineImages, attachments });
    // 跟 replyCaseMail 同一套邏輯：同一帳號直接沿用既有 threadId；不同帳號則查寄件帳號自己信箱裡對應的
    // threadId，確保排程寄出的回覆一樣能正確歸進寄件人自己視角下的討論串（見 findOwnMailboxThreadId 說明）。
    const ownThreadId = threadOwner === canonicalAccount(item.owner_account)
      ? threadId
      : await findOwnMailboxThreadIdForThread(accessToken, threadMessages);
    const sendResult = await sendThreadedGmailReply(accessToken, ownThreadId, lastSubject, candidateSubject, buildRaw);
    // 排程是背景寄出，使用者當下看不到——沒有正確歸進原本信件串時，把原因記進這筆排程（error_message），
    // 供之後查詢／除錯；目前排程清單只顯示待寄送與失敗項目（見 index.html 的 refreshScheduledMailList），
    // 這則提醒暫時不會出現在畫面上，是已知的限制，不是視為已完整解決。
    return sendResult.threaded ? { outcome: 'sent' } : { outcome: 'sent', note: '回覆已寄出，但可能沒有正確歸進原本的 Gmail 信件串，請至寄件備份確認' };
  }

  /** Cron Trigger（cloudflare.config.ts 的 triggers.scheduled，每分鐘一次）觸發的入口——找出所有「到期的待寄送排程」
   * 逐一寄出。這是公開方法（不是 private），供 index.ts 的 scheduled() 直接用 stub.runScheduledDispatch()
   * 呼叫，不走一般帶 session 的 handle() action 路由（這是背景排程，沒有使用者 session 可言）。
   *
   * claim 這一步（SELECT 到期項目→同步呼叫 UPDATE 標成 'sending'）刻意寫成兩個 sql.exec 之間完全沒有
   * await，確保這兩行在 Durable Object 裡是同一個不可中斷的同步區塊執行完——Cloudflare 允許同一個 DO
   * 實例同時處理多個並行呼叫（在 await 的地方才會真的交錯執行），如果兩次 Cron 觸發剛好重疊（例如上一輪
   * 因為要寄的信很多、還沒寄完，下一分鐘又觸發一次），沒有這道 claim 會讓兩輪都读到同一批 'pending'
   * 項目、各自呼叫 Gmail API 寄出兩次——這正是這個系統最近才真正踩過、也修過的同一類重複寄送問題
   * （NAS 自動上傳的鎖只保護自己、不保護另一支同時讀寫同一份狀態的程式），這裡從一開始就把兩個入口
   * （claim 與 dispatch）分開、claim 用同步區塊完成，避免重演同一種錯誤。
   *
   * 'sending' 狀態如果卡住超過 10 分鐘沒有變成 'sent'/'failed'（例如那次 Worker 執行被平台中途中止），
   * 视為異常中斷，下一輪執行一開始會先把它們收回 'pending' 重新排隊，不會永遠卡住不寄。 */
  /** 操作紀錄先排進佇列，由 Cron 批次寫入 GitHub（見 runAuditFlush） */
  private async queueAudit(entries: AuditEntry[]): Promise<void> {
    if (!entries.length) return;
    const queue = ((await this.ctx.storage.get<AuditEntry[]>('auditQueue')) || []).concat(entries).slice(-3000);
    await this.ctx.storage.put('auditQueue', queue);
  }

  private async auditLogin(action: string, payload: ApiPayload, result: ApiResult): Promise<ApiResult> {
    try {
      const provider = action === 'googleLogin' ? 'Google' : action === 'erpLogin' ? 'ERP' : '密碼';
      if (result.ok) await this.queueAudit([{ t: new Date().toISOString(), kind: '登入', actor: text(result.user || result.account), target: text(result.account), note: provider }]);
      else await this.queueAudit([{ t: new Date().toISOString(), kind: '登入失敗', actor: text(payload.account || payload.user) || '未知帳號', note: `${provider}｜${text(result.reason || result.error).slice(0, 80)}` }]);
    } catch { /* 紀錄失敗不影響登入 */ }
    return result;
  }

  private async auditMail(action: string, payload: ApiPayload, session: SessionRecord | null, run: () => Promise<ApiResult>): Promise<ApiResult> {
    const ids = Array.isArray(payload.caseIds) && payload.caseIds.length ? payload.caseIds.map(text).join('、') : text(payload.caseId);
    const base = { t: new Date().toISOString(), actor: auditActor(session), caseId: ids };
    const kindNote = action.startsWith('schedule') ? '排程' : action === 'replyCaseMail' ? '回覆' : '新案寄信';
    try {
      const result = await run();
      await this.queueAudit([result.ok === false
        ? { ...base, kind: '寄信失敗' as const, note: `${kindNote}｜${text(result.error).slice(0, 120)}` }
        : { ...base, kind: '寄信' as const, to: maskRecipients(payload.to), note: result.threaded === false ? `${kindNote}｜未接回信件串：${text(result.threadNote)}` : kindNote }]).catch(() => {});
      return result;
    } catch (error) {
      await this.queueAudit([{ ...base, kind: '寄信失敗' as const, note: `${kindNote}｜${(error instanceof Error ? error.message : String(error)).slice(0, 120)}` }]).catch(() => {});
      throw error;
    }
  }

  private dutyReplyWaitMs = 3000;
  private async calMemos(): Promise<Row[]> { return (await this.ctx.storage.get<Row[]>('calMemos')) || []; }
  private async dutyOverrides(): Promise<DutyOverrides> { return (await this.ctx.storage.get<DutyOverrides>('dutyOverrides')) || {}; }
  /** 當月實際的值日生：有手動替換就用替換的人，否則照輪值表 */
  private async dutyWho(year: number, month0: number): Promise<string> {
    const over = (await this.dutyOverrides())[dutyMonthKey(year, month0)];
    return over && isDutyName(over.who) ? over.who : dutyOf(year, month0);
  }
  private dutyCurrentMonthKey(nowMs = Date.now()): string {
    const t = new Date(nowMs + 8 * 60 * 60 * 1000);
    return dutyMonthKey(t.getUTCFullYear(), t.getUTCMonth());
  }

  private dutyAccount(database: DatabaseSnapshot, name: string): string {
    const row = database.tables['設定'].rows.find(item => text(item['名字']).toLowerCase() === name.toLowerCase());
    return canonicalAccount(row?.['帳號']);
  }

  /** ERIC＝傅思凱（固定帳號），其餘五位用「設定」表的名字找帳號 */
  private dutyAttendeeEmails(database: DatabaseSnapshot): { emails: string[]; missing: string[] } {
    const emails: string[] = [], missing: string[] = [];
    for (const name of DUTY_ATTENDEES) {
      const email = name === 'ERIC' ? DUTY_ERIC_EMAIL : this.dutyAccount(database, name);
      if (email && email.includes('@')) emails.push(email); else missing.push(name);
    }
    return { emails, missing };
  }

  /**
   * 用值日生自己的 Google 連線，在他的行事曆建立當月兩場雙週會（會議室 H＋六位成員都邀請），已經建立過的不會重複。
   * 結果存成「當月預約狀態」：done／failed／needs-auth（還沒連 Google、或授權只有唯讀，需要重新授權行事曆）。
   */
  private async dutyBook(database: DatabaseSnapshot, year: number, month0: number, actor: string): Promise<DutyState> {
    const month = dutyMonthKey(year, month0), who = await this.dutyWho(year, month0);
    const previous = await this.ctx.storage.get<DutyState>(`dutyBooking:${month}`);
    const base = { who, month, results: [] as DutyResult[], at: Date.now(), attempts: (previous?.attempts || 0) + 1 };
    const finish = async (state: Omit<DutyState, 'who' | 'month' | 'at' | 'attempts'>): Promise<DutyState> => {
      const full: DutyState = { ...base, ...state };
      await this.ctx.storage.put(`dutyBooking:${month}`, full);
      if (full.results.some(r => r.status === 'created')) {
        try { await this.queueAudit([{ t: new Date().toISOString(), kind: '預約會議', actor, caseId: `雙週會 ${month}`, note: `值日生 ${who}｜${full.results.filter(r => r.status === 'created').map(r => r.date).join('、')}` }]); } catch { /* 不影響預約 */ }
      }
      return full;
    };
    const account = this.dutyAccount(database, who);
    if (!account) return finish({ status: 'failed', message: `找不到值日生 ${who} 的帳號（請確認「設定」表）`, results: [] });
    const { emails, missing } = this.dutyAttendeeEmails(database);
    if (missing.length) return finish({ status: 'failed', message: `找不到這幾位的信箱：${missing.join('、')}`, results: [] });
    const stored = this.getGmailTokens(account);
    if (!stored) return finish({ status: 'needs-auth', message: `${who} 還沒有連接 Google。請 ${who} 登入網站，在「發信」選單連接 Gmail，並勾選允許「行事曆活動」權限。`, results: [] });
    if (!gmailScopesAllowCalendarWrite(stored.scopes)) return finish({ status: 'needs-auth', message: `${who} 的 Google 授權目前只有讀取行事曆，無法建立會議。請 ${who} 重新授權行事曆（允許建立與編輯活動）。`, results: [] });
    let token = '';
    try { token = await this.getValidGmailAccessToken(account); } catch (error) { return finish({ status: 'needs-auth', message: error instanceof Error ? error.message : String(error), results: [] }); }
    const results: DutyResult[] = [];
    for (const meeting of dutyMeetings(year, month0)) results.push(await this.dutyBookOne(token, meeting, who, emails));
    const failed = results.filter(r => r.status === 'failed');
    const authFailed = failed.some(r => /權限|insufficient|forbidden|403/i.test(r.note || ''));
    if (failed.length) return finish({ status: authFailed ? 'needs-auth' : 'failed', message: authFailed ? `${who} 的 Google 授權不足以建立會議，請重新授權行事曆。` : '有會議建立失敗，請稍後重試或手動建立。', results });
    const declined = results.find(r => /已拒絕|無法使用/.test(r.note || ''));
    return finish({ status: 'done', message: declined ? '會議已建立，但會議室 H 回覆無法使用，請確認時段或改期。' : '兩場雙週會都已建立並邀請會議室 H 與六位成員。', results });
  }

  private async dutyBookOne(token: string, meeting: DutyMeeting, who: string, emails: string[]): Promise<DutyResult> {
    const result: DutyResult = { title: meeting.title, date: meeting.date, status: 'failed' };
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
    try {
      const params = new URLSearchParams({ timeMin: `${meeting.date}T00:00:00+08:00`, timeMax: `${meeting.date}T23:59:59+08:00`, q: meeting.title, singleEvents: 'true', fields: 'items(id,summary,status,htmlLink)' });
      const listed = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`, { headers });
      if (listed.ok) {
        const items = ((await listed.json()) as { items?: Array<{ summary?: string; status?: string; htmlLink?: string }> }).items || [];
        const hit = items.find(item => item.summary === meeting.title && item.status !== 'cancelled');
        if (hit) return { ...result, status: 'exists', link: hit.htmlLink, note: '已經建立過，沒有重複建立' };
      } else if (listed.status === 403 || listed.status === 401) {
        return { ...result, note: `沒有行事曆權限（HTTP ${listed.status}）` };
      }
      const created = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?sendUpdates=all', { method: 'POST', headers, body: JSON.stringify(dutyEventBody(meeting, who, emails)) });
      if (!created.ok) {
        const detail = ((await created.json().catch(() => ({}))) as { error?: { message?: string } }).error?.message || `HTTP ${created.status}`;
        return { ...result, note: created.status === 403 || created.status === 401 ? `沒有行事曆權限：${detail}` : `建立失敗：${detail}` };
      }
      const event = (await created.json()) as { id?: string; htmlLink?: string };
      result.status = 'created'; result.link = event.htmlLink;
      // 會議室 H 是一個獨立的 Google 帳號：它自動回覆後才算訂到。等幾秒看它有沒有拒絕（時段被占用時會拒絕）。
      if (event.id) {
        await new Promise(resolve => setTimeout(resolve, this.dutyReplyWaitMs));
        const check = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(event.id)}?fields=attendees(email,responseStatus)`, { headers });
        if (check.ok) {
          const room = (((await check.json()) as { attendees?: Array<{ email?: string; responseStatus?: string }> }).attendees || []).find(a => text(a.email).toLowerCase() === DUTY_ROOM_EMAIL);
          if (room?.responseStatus === 'declined') result.note = '會議室 H 已拒絕（該時段可能已被預約），請改期或另訂';
          else if (room?.responseStatus === 'accepted') result.note = '會議室 H 已接受';
          else result.note = '已邀請會議室 H，等待它回覆';
        }
      }
      return result;
    } catch (error) {
      return { ...result, note: error instanceof Error ? error.message : String(error) };
    }
  }

  /** Cron（每分鐘）：每月 1～3 號上午 9 點後，替當月值日生預約；失敗的每 30 分鐘重試一次，成功就停。 */
  async runDutyBooking(nowMs = Date.now()): Promise<{ attempted: boolean; status?: string }> {
    const t = new Date(nowMs + 8 * 60 * 60 * 1000);
    if (t.getUTCDate() > 3 || t.getUTCHours() < 9) return { attempted: false };
    const year = t.getUTCFullYear(), month0 = t.getUTCMonth(), month = dutyMonthKey(year, month0);
    const previous = await this.ctx.storage.get<DutyState>(`dutyBooking:${month}`);
    if (previous && (previous.status === 'done' || nowMs - previous.at < 30 * 60 * 1000)) return { attempted: false, status: previous.status };
    const stored = await this.snapshot();
    const state = await this.dutyBook(stored.database, year, month0, '自動預約');
    return { attempted: true, status: state.status };
  }

  private boxKey: CryptoKey | null | undefined;
  private async notebookKey(): Promise<CryptoKey | null> {
    if (this.boxKey === undefined) this.boxKey = await importBoxKey((this.env as unknown as { NOTEBOOK_KEY?: string }).NOTEBOOK_KEY);
    return this.boxKey;
  }
  private async sealFields(fields: NotebookField[]): Promise<string> {
    const json = JSON.stringify(fields), key = await this.notebookKey();
    return key ? await sealText(key, json) : json;
  }
  private async openFields(raw: string): Promise<NotebookField[]> {
    let json = raw;
    if (isSealed(raw)) {
      const key = await this.notebookKey();
      if (!key) throw new Error('記事本已加密，但這個 Worker 沒有 NOTEBOOK_KEY');
      json = await openText(key, raw);
    }
    try { return (JSON.parse(json) as NotebookField[]).map(f => ({ label: text(f.label), value: text(f.value), secret: Boolean(f.secret) })); } catch { return []; }
  }
  private async notebookRows(): Promise<NotebookItem[]> {
    const rows = this.ctx.storage.sql.exec<{ id: string; category: string; section: string; title: string; fields: string; sort: number; updated_at: number; updated_by: string }>(
      'SELECT id, category, section, title, fields, sort, updated_at, updated_by FROM notebook_items ORDER BY sort ASC, updated_at ASC'
    ).toArray();
    return Promise.all(rows.map(async row => {
      const fields = await this.openFields(row.fields);
      return { id: row.id, category: row.category, section: row.section, title: row.title, fields, sort: Number(row.sort) || 0, updatedAt: Number(row.updated_at) || 0, updatedBy: row.updated_by };
    }));
  }

  /** 把還是明文的記事本資料一次加密（只在有金鑰、且還沒做過時執行） */
  private async notebookEncryptAll(): Promise<void> {
    if (!(await this.notebookKey()) || await this.ctx.storage.get<boolean>('notebookEncrypted')) return;
    const rows = this.ctx.storage.sql.exec<{ id: string; fields: string }>('SELECT id, fields FROM notebook_items').toArray();
    for (const row of rows) {
      if (isSealed(row.fields)) continue;
      const sealed = await this.sealFields(await this.openFields(row.fields));
      this.ctx.storage.sql.exec('UPDATE notebook_items SET fields = ? WHERE id = ?', sealed, row.id);
    }
    await this.ctx.storage.put('notebookEncrypted', true);
  }

  /** 2026-11-06：公司資訊（凱曜、承揚）當成一般記事本卡片，排在最前面；只加一次，之後可在網站內自行編輯／刪除。 */
  private async notebookCompanySeedOnce(): Promise<void> {
    if (await this.ctx.storage.get<boolean>('notebookCompanySeeded')) return;
    const companies: Array<{ title: string; fields: NotebookField[] }> = [
      { title: '凱曜網路股份有限公司', fields: [['電話', '(02)27171277'], ['傳真', '(02)27171677'], ['地址', '台北市松山區復興北路231巷19號5樓'], ['統編', '53521839']].map(([label, value]) => ({ label, value, secret: false })) },
      { title: '承揚股份有限公司', fields: [['電話', '(02)87120868'], ['地址', '台北市松山區復興北路231巷32號3樓'], ['統編', '85007237']].map(([label, value]) => ({ label, value, secret: false })) }
    ];
    const sealed = await Promise.all(companies.map(company => this.sealFields(company.fields)));
    const min = Number(this.ctx.storage.sql.exec<{ m: number | null }>('SELECT MIN(sort) AS m FROM notebook_items').toArray()[0]?.m ?? 10);
    const now = Date.now();
    this.ctx.storage.transactionSync(() => {
      companies.forEach((company, index) => {
        this.ctx.storage.sql.exec('INSERT INTO notebook_items(id, category, section, title, fields, sort, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          crypto.randomUUID(), '公司資訊', '公司資訊', company.title, sealed[index], min - 40 + index * 10, now, 'Machi');
      });
    });
    await this.ctx.storage.put('notebookCompanySeeded', true);
  }

  /** 第一次使用且還沒有任何資料時，從原本的 Google 試算表匯入一次（之後完全在網站內編輯，不再讀試算表） */
  private async notebookSeedOnce(): Promise<string> {
    if (await this.ctx.storage.get<boolean>('notebookSeeded')) return '';
    if ((await this.notebookRows()).length) { await this.ctx.storage.put('notebookSeeded', true); return ''; }
    try {
      const grids = await Promise.all(NOTEBOOK_SEED_TABS.map(async tab => {
        const response = await fetch(notebookCsvUrl(tab.gid), { headers: { Accept: 'text/csv' }, redirect: 'follow' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const body = await response.text();
        if (/^\s*<(!doctype|html)/i.test(body)) throw new Error('試算表需要登入才能讀取');
        return { gid: tab.gid, rows: trimGrid(parseCsv(body)) };
      }));
      const seeds = seedFromGrids(grids);
      if (!seeds.length) return '試算表沒有可匯入的內容';
      const now = Date.now();
      const sealedSeeds = await Promise.all(seeds.map(seed => this.sealFields(seed.fields)));
      this.ctx.storage.transactionSync(() => {
        seeds.forEach((seed, index) => {
          this.ctx.storage.sql.exec('INSERT INTO notebook_items(id, category, section, title, fields, sort, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            crypto.randomUUID(), seed.category, seed.section, seed.title, sealedSeeds[index], (index + 1) * 10, now, '匯入');
        });
      });
      await this.ctx.storage.put('notebookSeeded', true);
      return '';
    } catch (error) {
      return `首次匯入失敗：${error instanceof Error ? error.message : String(error)}`;
    }
  }

  /** 專案分配表：第一次使用時從 Google 試算表匯入一次，之後在網站內編輯 */
  private async assignmentsHandle(action: string, payload: ApiPayload, who: SessionRecord): Promise<ApiResult> {
    let list = (await this.ctx.storage.get<Assignment[]>('assignments')) || null;
    let seedError = '';
    if (!list) {
      list = [];
      try {
        const response = await fetch(assignCsvUrl(), { headers: { Accept: 'text/csv' }, redirect: 'follow' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const body = await response.text();
        if (/^\s*<(!doctype|html)/i.test(body)) throw new Error('試算表需要登入才能讀取');
        list = seedAssignments(body).map((seed, index) => ({ id: crypto.randomUUID(), ...seed, sort: (index + 1) * 10 }));
        if (!list.length) seedError = '試算表沒有可匯入的內容';
        else await this.ctx.storage.put('assignments', list);
      } catch (error) {
        seedError = `首次匯入失敗：${error instanceof Error ? error.message : String(error)}`;
      }
    }
    if (list.some(item => item.designer === '外發')) { list = list.filter(item => item.designer !== '外發'); await this.ctx.storage.put('assignments', list); }
    const actor = auditActor(who);
    const clip = (value: unknown, max: number): string => text(value).slice(0, max);
    if (action === 'saveAssignment') {
      const designer = clip(payload.designer, 20), client = clip(payload.client, 60);
      if (!designer || !client) throw new Error('請填寫設計師與客戶');
      const fields = { designer, client, team: clip(payload.team, 300), monthly: clip(payload.monthly, 500), note: clip(payload.note, 1000) };
      const id = text(payload.id);
      const index = id ? list.findIndex(item => item.id === id) : -1;
      if (index >= 0) {
        const prev = list[index];
        list[index] = { ...prev, ...fields };
        if (prev.designer !== designer) await this.queueAudit([{ t: new Date().toISOString(), kind: '欄位修改', actor, target: client, field: '負責設計師', from: prev.designer, to: designer, note: '專案分配' }]);
      } else {
        const max = list.reduce((m, item) => Math.max(m, item.sort), 0);
        list.push({ id: crypto.randomUUID(), ...fields, sort: max + 10 });
        await this.queueAudit([{ t: new Date().toISOString(), kind: '欄位修改', actor, target: client, field: '負責設計師', to: designer, note: '專案分配（新增）' }]);
      }
      await this.ctx.storage.put('assignments', list);
    } else if (action === 'deleteAssignment') {
      const id = text(payload.id);
      list = list.filter(item => item.id !== id);
      await this.ctx.storage.put('assignments', list);
    }
    return { ok: true, action, items: list, seedError: list.length ? '' : seedError };
  }

  private async notebookList(): Promise<ApiResult> {
    const seedError = await this.notebookSeedOnce();
    await this.notebookCompanySeedOnce();
    await this.notebookEncryptAll();
    const items = await this.notebookRows();
    return { ok: true, action: 'getNotebook', items, categoryOrder: (await this.ctx.storage.get<string[]>('notebookCategoryOrder')) || [], seedError: items.length ? '' : seedError };
  }

  private async notebookSave(payload: ApiPayload, who: SessionRecord): Promise<ApiResult> {
    const raw = asRow(payload.item);
    const title = text(raw.title).slice(0, 80), category = text(raw.category).slice(0, 40), section = text(raw.section).slice(0, 60);
    if (!title) throw new Error('請填寫名稱');
    if (!category) throw new Error('請選擇分類');
    const fields: NotebookField[] = asRows(raw.fields).slice(0, 40).map(f => ({ label: text(f.label).slice(0, 40), value: text(f.value).slice(0, 2000), secret: Boolean(f.secret) })).filter(f => f.label && f.value);
    const now = Date.now(), actor = auditActor(who), id = text(raw.id);
    const existing = id ? (await this.notebookRows()).find(item => item.id === id) : undefined;
    const sealedFields = await this.sealFields(fields);
    if (id && !existing) throw new Error('找不到這筆記事本資料，可能已被刪除');
    if (existing) {
      this.ctx.storage.sql.exec('UPDATE notebook_items SET category = ?, section = ?, title = ?, fields = ?, updated_at = ?, updated_by = ? WHERE id = ?', category, section, title, sealedFields, now, actor, id);
    } else {
      const max = this.ctx.storage.sql.exec<{ m: number | null }>('SELECT MAX(sort) AS m FROM notebook_items').toArray()[0]?.m || 0;
      this.ctx.storage.sql.exec('INSERT INTO notebook_items(id, category, section, title, fields, sort, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', crypto.randomUUID(), category, section, title, sealedFields, Number(max) + 10, now, actor);
    }
    // 稽核只記「誰改了哪一張卡」，不記欄位內容（含密碼）
    try { await this.queueAudit([{ t: new Date(now).toISOString(), kind: '欄位修改', actor, caseId: `記事本：${title}`, field: existing ? '修改' : '新增', note: '記事本' }]); } catch { /* 不影響儲存 */ }
    return { ok: true, action: 'saveNotebookItem', items: await this.notebookRows() };
  }

  private async notebookDelete(payload: ApiPayload, who: SessionRecord): Promise<ApiResult> {
    const id = text(payload.id);
    const existing = (await this.notebookRows()).find(item => item.id === id);
    if (!existing) throw new Error('找不到這筆記事本資料，可能已被刪除');
    this.ctx.storage.sql.exec('DELETE FROM notebook_items WHERE id = ?', id);
    try { await this.queueAudit([{ t: new Date().toISOString(), kind: '欄位修改', actor: auditActor(who), caseId: `記事本：${existing.title}`, field: '刪除', note: '記事本' }]); } catch { /* 不影響刪除 */ }
    return { ok: true, action: 'deleteNotebookItem', items: await this.notebookRows() };
  }

  /** 分類頁籤的排列順序（全體共用）：只收現有的分類名稱，去重 */
  private async notebookSaveCategoryOrder(payload: ApiPayload): Promise<ApiResult> {
    const known = new Set((await this.notebookRows()).map(item => item.category));
    const order = [...new Set((Array.isArray(payload.order) ? payload.order : []).map(text).filter(name => known.has(name)))];
    await this.ctx.storage.put('notebookCategoryOrder', order);
    return { ok: true, action: 'saveNotebookCategoryOrder', categoryOrder: order };
  }

  /** 同一個分類內，把一張卡往前或往後移一格（跟相鄰那張交換排序） */
  private async notebookMove(payload: ApiPayload): Promise<ApiResult> {
    const id = text(payload.id), dir = Number(payload.dir) < 0 ? -1 : 1;
    const all = await this.notebookRows(), current = all.find(item => item.id === id);
    if (!current) throw new Error('找不到這筆記事本資料');
    const peers = all.filter(item => item.category === current.category && item.section === current.section);
    const at = peers.findIndex(item => item.id === id), other = peers[at + dir];
    if (other) {
      this.ctx.storage.sql.exec('UPDATE notebook_items SET sort = ? WHERE id = ?', other.sort, current.id);
      this.ctx.storage.sql.exec('UPDATE notebook_items SET sort = ? WHERE id = ?', current.sort, other.id);
    }
    return { ok: true, action: 'moveNotebookItem', items: await this.notebookRows() };
  }

  /** 每週把 Durable Object 裡「只存在這裡」的資料（記事本、專案分配、值日替換）加密後備份到 GitHub（do-backup.enc.json） */
  private async backupPayload(): Promise<Record<string, unknown>> {
    return {
      at: new Date().toISOString(),
      notebook: { items: await this.notebookRows(), categoryOrder: (await this.ctx.storage.get<string[]>('notebookCategoryOrder')) || [] },
      assignments: (await this.ctx.storage.get<Assignment[]>('assignments')) || [],
      dutyOverrides: await this.dutyOverrides(),
      calMemos: await this.calMemos()
    };
  }

  async runBackup(force = false): Promise<{ status: string; notebook?: number; assignments?: number }> {
    if (this.env.MAINTENANCE_MODE === 'on') return { status: 'maintenance' };
    const key = await this.notebookKey();
    if (!key) return { status: 'no-key' };
    await this.notebookEncryptAll();
    const last = (await this.ctx.storage.get<number>('lastBackupAt')) || 0;
    if (!force && Date.now() - last < 7 * 24 * 3600 * 1000) return { status: 'not-due' };
    const payload = await this.backupPayload();
    const sealed = await sealText(key, JSON.stringify(payload));
    await saveBackupFile(this.env, JSON.stringify({ schemaVersion: 1, updatedAt: payload.at, data: sealed }));
    await this.ctx.storage.put('lastBackupAt', Date.now());
    return { status: 'written', notebook: (payload.notebook as { items: unknown[] }).items.length, assignments: (payload.assignments as unknown[]).length };
  }

  private async restoreBackup(who: SessionRecord): Promise<ApiResult> {
    const key = await this.notebookKey();
    if (!key) throw new Error('沒有 NOTEBOOK_KEY，無法解密備份');
    const file = await loadBackupFile(this.env);
    if (!file.content) throw new Error('GitHub 上還沒有備份檔');
    const wrapper = JSON.parse(file.content) as { data?: string };
    if (!wrapper.data) throw new Error('備份檔格式不正確');
    const data = JSON.parse(await openText(key, wrapper.data)) as { at?: string; notebook?: { items: NotebookItem[]; categoryOrder: string[] }; assignments?: Assignment[]; dutyOverrides?: DutyOverrides; calMemos?: Row[] };
    const items = data.notebook?.items || [];
    const sealedRows = await Promise.all(items.map(item => this.sealFields(item.fields)));
    this.ctx.storage.transactionSync(() => {
      this.ctx.storage.sql.exec('DELETE FROM notebook_items');
      items.forEach((item, index) => this.ctx.storage.sql.exec('INSERT INTO notebook_items(id, category, section, title, fields, sort, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', item.id, item.category, item.section, item.title, sealedRows[index], item.sort, item.updatedAt, item.updatedBy));
    });
    await this.ctx.storage.put('notebookSeeded', true);
    await this.ctx.storage.put('notebookCategoryOrder', data.notebook?.categoryOrder || []);
    await this.ctx.storage.put('assignments', data.assignments || []);
    await this.ctx.storage.put('dutyOverrides', data.dutyOverrides || {});
    await this.ctx.storage.put('calMemos', data.calMemos || []);
    await this.queueAudit([{ t: new Date().toISOString(), kind: '欄位修改', actor: auditActor(who), caseId: '備份還原', field: '還原', note: `備份時間 ${data.at || ''}：記事本 ${items.length}、專案分配 ${(data.assignments || []).length}` }]);
    return { ok: true, action: 'restoreBackup', at: data.at || '', notebook: items.length, assignments: (data.assignments || []).length };
  }

  private auditFlushing = false;
  /** Cron 每分鐘呼叫：佇列有 50 筆以上、或最舊的一筆超過 5 分鐘才寫入，避免頻繁 commit */
  /** 一次性資料遷移：把案件表裡還留著的「已取消」改成「暫停中」（之後任何寫入也會順手修正）。每分鐘排程呼叫，沒有殘留就什麼都不做。 */
  /** 小黃的行事曆與值日生資料來源（行事曆內容公開，不做設計部限定的權限檢查）。 */
  private assistantCalendarDeps(): { calendar: (from: string, to: string) => Promise<{ events: Row[]; unreadable: string[] }>; dutyWho: (year: number, month0: number) => Promise<string>; calendarOwners: string[] } {
    return {
      calendar: async (from, to) => { const data = await this.designCalendarCore(from, to) as unknown as { events?: Row[]; unreadable?: string[] }; return { events: data.events || [], unreadable: data.unreadable || [] }; },
      dutyWho: (year, month0) => this.dutyWho(year, month0),
      calendarOwners: Object.keys(PIXEL_OFFICE_CALENDARS)
    };
  }

  /** 小黃讀 GitHub 更新紀錄用的 repo 設定（公開 repo，GITHUB_TOKEN 只用來提高 API 額度）。 */
  private githubSource(): { owner: string; repo: string; branch: string; token?: string } { return codeGithubSource(this.env); }

  private dataGithubSource(): { owner: string; repo: string; branch: string; token?: string } {
    const env = this.env as unknown as Record<string, string | undefined>;
    return { owner: text(env.GITHUB_OWNER) || 'EMCtaipeiART', repo: text(env.GITHUB_REPO) || 'EMCtaipeiART.github.io', branch: text(env.GITHUB_BRANCH) || 'main', token: text(env.GITHUB_TOKEN) || undefined };
  }

  /** 小幫手紀錄與額度的保留期限清理；每分鐘 Cron 會呼叫，函式內自己記日期，一天只真正跑一次。 */
  async runAssistantCleanup(): Promise<number> { return cleanupAssistantStorage(this.ctx.storage, Date.now()); }

  async runStatusMigration(): Promise<Row> {
    const stored = this.storedSnapshot();
    if (!stored || !(stored.database.tables.database?.rows || []).some(row => text(row['狀態']) === '已取消')) return { ok: true, migrated: 0 };
    const result = await this.mutate('migrateCancelledToPaused', null, draft => {
      const migrated = normalizeCaseStatuses(draft);
      return { result: { ok: true, migrated }, changed: migrated > 0, changedTables: ['database'] };
    });
    return result as Row;
  }

  async runAuditFlush(force = false): Promise<{ queued: number; written: number }> {
    if (this.auditFlushing) return { queued: 0, written: 0 };
    const queue = (await this.ctx.storage.get<AuditEntry[]>('auditQueue')) || [];
    if (!queue.length || this.env.MAINTENANCE_MODE === 'on') return { queued: queue.length, written: 0 };
    const oldest = Date.parse(queue[0].t) || 0;
    if (!force && queue.length < 50 && Date.now() - oldest < 5 * 60 * 1000) return { queued: queue.length, written: 0 };
    this.auditFlushing = true;
    try {
      await appendAuditFile(this.env, queue);
      const rest = ((await this.ctx.storage.get<AuditEntry[]>('auditQueue')) || []).slice(queue.length);
      if (rest.length) await this.ctx.storage.put('auditQueue', rest); else await this.ctx.storage.delete('auditQueue');
      return { queued: rest.length, written: queue.length };
    } finally { this.auditFlushing = false; }
  }

  /** 一次性資料修正（2026-10-30）：項目細節裡短暫出現過的「急急件」一律改回「急件」並重算加權；做完在 _sql_schema_migrations 記 100，之後不再檢查。 */
  private async fixUrgentDetailsOnce(): Promise<void> {
    const done = this.ctx.storage.sql.exec('SELECT 1 AS ok FROM _sql_schema_migrations WHERE version = 100').toArray().length > 0;
    if (done) return;
    await this.mutate('fixUrgentDetails', null, draft => {
      let fixed = 0;
      for (const row of draft.tables.database.rows) {
        const raw = text(row['項目細節']);
        if (!raw.includes('急急件')) continue;
        const parts = raw.split(/[,，、\n]/).map(item => text(item).replace('急急件', '急件')).filter(Boolean);
        row['項目細節'] = [...new Set(parts)].join(', ');
        fixed += 1;
      }
      if (fixed) recalculateDatabaseWeights(draft);
      return { result: { ok: true, action: 'fixUrgentDetails', fixed }, changed: fixed > 0, changedTables: fixed ? ['database'] : [] };
    });
    this.ctx.storage.sql.exec('INSERT OR IGNORE INTO _sql_schema_migrations(version, applied_at) VALUES (?, ?)', 100, new Date().toISOString());
  }
  /** 設計師取消回信後保留的「尚未發信」圖片，超過 14 天沒發信就從修改紀錄清掉。
   * 舊的註記（沒有 unsentAt）從第一次掃描當天起算 14 天寬限。每 6 小時最多掃一次。 */
  async purgeStaleUnsentImages(nowMs: number = Date.now()): Promise<{ purged: number; stamped: number }> {
    const last = Number(await this.ctx.storage.get<number>('unsentImagePurgeAt') || 0);
    if (nowMs - last < 6 * 60 * 60 * 1000) return { purged: 0, stamped: 0 };
    await this.ctx.storage.put('unsentImagePurgeAt', nowMs);
    let purged = 0;
    let stamped = 0;
    await this.mutate('purgeStaleUnsentImages', null, draft => {
      const touched = new Set<string>();
      for (const row of draft.tables['修改統計表'].rows) {
        const images = parseCaseDesignImages_(row);
        if (!images.some(item => item.unsent)) continue;
        let dirty = false;
        const next: CaseDesignImage[] = [];
        for (const item of images) {
          if (!item.unsent) { next.push(item); continue; }
          const at = Date.parse(item.unsentAt || '');
          if (!Number.isFinite(at)) { next.push({ ...item, unsentAt: new Date(nowMs).toISOString() }); stamped += 1; dirty = true; continue; }
          if (nowMs - at >= UNSENT_IMAGE_TTL_MS) { purged += 1; dirty = true; continue; }
          next.push(item);
        }
        if (!dirty) continue;
        row['圖片連結'] = JSON.stringify(next);
        row['圖片更新時間'] = nowTaipei();
        touched.add(text(row['案件編號']));
      }
      return { result: { ok: true, action: 'purgeStaleUnsentImages', purged, stamped }, changed: touched.size > 0, changedTables: touched.size ? ['修改統計表'] : [] };
    });
    return { purged, stamped };
  }
  async runScheduledDispatch(): Promise<{ processed: number; sent: number; failed: number }> {
    if (this.env.MAINTENANCE_MODE === 'on') return { processed: 0, sent: 0, failed: 0 };
    try { await this.fixUrgentDetailsOnce(); } catch (error) { console.warn('fixUrgentDetails failed', error); }
    try { await this.purgeStaleUnsentImages(); } catch (error) { console.warn('purgeStaleUnsentImages failed', error); }
    const staleBefore = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    this.ctx.storage.sql.exec(
      `UPDATE scheduled_mail SET status = 'pending' WHERE status = 'sending' AND updated_at < ?`, staleBefore
    );
    const due = this.ctx.storage.sql.exec<ScheduledMailRow>(
      `SELECT * FROM scheduled_mail WHERE status = 'pending' AND scheduled_at <= ? ORDER BY scheduled_at ASC LIMIT 20`, Date.now()
    ).toArray();
    if (due.length) {
      const claimedAt = new Date().toISOString();
      const placeholders = due.map(() => '?').join(',');
      this.ctx.storage.sql.exec(
        `UPDATE scheduled_mail SET status = 'sending', updated_at = ? WHERE id IN (${placeholders})`,
        claimedAt, ...due.map(item => item.id)
      );
    }
    let sent = 0, failed = 0;
    for (const item of due) {
      // 前一筆成功寄出後可能已把同一批 claim 到的舊重複排程改成 canceled；不可繼續用 due 的舊快照寄出。
      const live = this.ctx.storage.sql.exec<{ status: string }>('SELECT status FROM scheduled_mail WHERE id = ?', item.id).toArray()[0];
      if (live?.status !== 'sending') continue;
      try {
        const { outcome, note } = await this.dispatchScheduledMailItem(item);
        // note 只在 canceled 時有值，記的是「為什麼沒寄」（草稿被刪掉／案件已經有信件串），
        // 讓這筆資料本身說得清楚，不需要回頭看程式碼才知道發生什麼事。
        this.ctx.storage.sql.exec('UPDATE scheduled_mail SET status = ?, error_message = ?, updated_at = ? WHERE id = ?', outcome, note || null, new Date().toISOString(), item.id);
        if (outcome === 'sent') { sent += 1; try { await this.queueAudit([{ t: new Date().toISOString(), kind: '寄信', actor: `排程:${text(item.owner_account)}`, note: '排程寄出' }]); } catch { /* 不影響寄信 */ } }
      } catch (error) {
        const message = (error instanceof Error ? error.message : String(error)).slice(0, 500);
        this.ctx.storage.sql.exec('UPDATE scheduled_mail SET status = ?, error_message = ?, updated_at = ? WHERE id = ?', 'failed', message, new Date().toISOString(), item.id);
        failed += 1;
      }
    }
    return { processed: due.length, sent, failed };
  }

  /**
   * 前台「填寫設計需求」表單「客戶別」下拉選單的「新增客戶別」——只需要 request.create（跟新增案件同一個
   * 廣泛授權），任何登入角色都能建立。「部門／組別」與「權限設定」不再留空白等人回後台補，建立當下就
   * 直接寫入預設名單（見 newCustomerDefaults）；「喜愛設定」（設計負責人）維持空白，那是每個客戶別各自
   * 不同的偏好，沒有合理的共通預設。後台管理者要調整名單，改走通用的 adminTableUpdate（database.manage）。
   */
  private async addCustomer(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    this.requireAccess(database, session, 'request.create');
    const name = text(payload.name || payload['客戶別']);
    if (!name) throw new Error('請輸入客戶別名稱');
    if (name.length > 40) throw new Error('客戶別名稱不得超過 40 個字');
    const defaults = newCustomerDefaults(database, session);
    return this.mutate('addCustomer', session, draft => {
      const table = draft.tables['客戶別'];
      if (table.rows.some(row => text(row['客戶別']) === name)) throw new Error('這個客戶別已經存在');
      const row: Row = {
        '客戶別': name, '排序': '',
        '專案負責人': JSON.stringify(defaults.ownerRules), '設計負責人': '[]', '部門組別': JSON.stringify(defaults.visibleUnits),
        // 填完案件跳出的信件編輯器要用的預設副本名單（設計部平面四位＋負責人）。
        '預設信箱': JSON.stringify(DEFAULT_CUSTOMER_CC_EMAILS),
        '更新時間': nowTaipei(), '更新者': session?.account ? text(session.account) : '匿名填單'
      };
      table.rows.push(row);
      return { result: { ok: true, action: 'addCustomer', customer: row }, changedTables: ['客戶別'] };
    });
  }

  /* ------------------------------------------------------------------------------------------
   * 客戶設定（前台「個人設定 › 客戶設定」）
   *
   * 讓實際負責這個客戶的人自己維護三份名單，不必每次都找管理者進資料庫後台改「客戶別」：
   * - 權限人員：誰能編輯／刪除／發信這個客戶別的案件
   * - 預設信箱：填完案件跳出的信件編輯器要帶入的副本名單
   * - 喜愛設定：前台填單選到這個客戶別時自動帶入的設計負責人
   *
   * 授權刻意跟案件層級同一套規則（matchesCustomerEditRule）：目前就對這個客戶別有權限的人才能改。
   * 權限名單分兩部分：`rules`（department:／group: 動態規則，前台部門／組別的「全選」）與 `owners`
   * （個別帳號），各自沒帶就維持原狀。測試用單位（測試員／測試組）前台不顯示，既有規則一律保留。
   * 權限有任何變動時一定會把自己留在名單裡——否則有人手滑取消自己之後，連這個設定畫面都再也打不開。
   * ---------------------------------------------------------------------------------------- */
  private async saveCustomerSettings(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireSession(session);
    const name = text(payload.customer || payload['客戶別']);
    if (!name) throw new Error('請選擇客戶別');
    const existing = database.tables['客戶別']?.rows.find(item => text(item['客戶別']) === name);
    if (!existing) throw new Error(`找不到客戶別「${name}」`);
    const existingRules = accessList(existing['專案負責人']);
    // 還沒設定過名單的客戶別本來就不鎖（見 hasRowCapability），這裡沿用同一個判斷：有編輯權限就能設定。
    const permitted = isManager(database, current)
      || (existingRules.length
        ? existingRules.some(rule => matchesCustomerEditRule(database, current, rule))
        : hasCapability(database, current, 'request.edit'));
    if (!permitted) throw new Error(`你沒有客戶別「${name}」的權限，無法調整設定`);

    const settingsRows = database.tables['設定'].rows;
    const knownAccounts = new Set(settingsRows.map(item => canonicalAccount(item['帳號'])).filter(Boolean));
    const designerNames = new Set(settingsRows.filter(item => isDesignerSettingsRow(item)).map(item => text(item['名字'])));
    const self = canonicalAccount(current.account || current.user);

    const requestedOwners = (Array.isArray(payload.owners) ? payload.owners : []).map(canonicalAccount).filter(account => account && knownAccounts.has(account));
    const knownUnits = new Set([
      ...settingsRows.flatMap(item => [normalizeDepartmentName(item['部門']), text(item['組別'])]),
      ...(database.tables['組織選項']?.rows || []).map(item => text(item['名稱'])),
      ...existingRules.filter(isCustomerUnitRule).map(customerRuleTarget)
    ].filter(Boolean));
    const requestedRules = unique((Array.isArray(payload.rules) ? payload.rules : []).map(text).filter(Boolean));
    for (const rule of requestedRules) {
      if (!isCustomerUnitRule(rule) || !knownUnits.has(customerRuleTarget(rule))) throw new Error(`權限規則「${rule}」不是有效的部門或組別`);
    }
    const mails = (Array.isArray(payload.mails) ? payload.mails : []).map(text).filter(Boolean);
    for (const entry of mails) {
      if (extractEmailAddressesFromHeader(entry).length !== 1) throw new Error(`預設信箱「${entry}」不是有效的 Email`);
    }
    const designers = unique((Array.isArray(payload.designers) ? payload.designers : []).map(text).filter(Boolean));
    for (const designer of designers) {
      if (!designerNames.has(designer)) throw new Error(`「${designer}」不是啟用中的設計師，無法設定成喜愛設定`);
    }

    return this.mutate('saveCustomerSettings', current, draft => {
      const row = draft.tables['客戶別'].rows.find(item => text(item['客戶別']) === name);
      if (!row) throw new Error(`找不到客戶別「${name}」`);
      let changed = false;
      const apply = (header: string, value: string): void => { if (text(row[header]) !== value) { row[header] = value; changed = true; } };
      if ('owners' in payload || 'rules' in payload) {
        const currentList = accessList(row['專案負責人']);
        const currentRules = currentList.filter(isCustomerUnitRule);
        const rules = 'rules' in payload
          ? unique([...currentRules.filter(rule => /測試/.test(customerRuleTarget(rule))), ...requestedRules])
          : currentRules;
        const owners = unique([...('owners' in payload ? requestedOwners : currentList.filter(rule => !isCustomerUnitRule(rule)).map(canonicalAccount)), self].filter(Boolean));
        apply('專案負責人', JSON.stringify([...rules, ...owners]));
        // 「部門組別」是前台可見範圍：個別人員要跟著權限名單一起走，否則剛被授權的人在列表上根本看不到
        // 這個客戶別的案件。新加入的部門／組別規則也補進可見範圍；取消規則時不動可見範圍——例如設計部
        // 即使沒有編輯權限，仍然需要看得到案件，可見範圍請到資料庫後台調整。
        const currentUnits = accessList(row['部門組別']);
        const keptUnits = currentUnits.filter(unit => !unit.includes('@'));
        const addedUnits = rules.filter(rule => !currentRules.includes(rule)).map(customerRuleTarget);
        apply('部門組別', JSON.stringify(unique([...keptUnits, ...addedUnits, ...owners])));
      }
      if ('mails' in payload) apply('預設信箱', JSON.stringify(mails));
      if ('designers' in payload) apply('設計負責人', JSON.stringify(designers));
      if (!changed) return { result: { ok: true, action: 'saveCustomerSettings', customer: row, unchanged: true }, changed: false };
      row['更新時間'] = nowTaipei();
      row['更新者'] = text(current.user || current.account);
      return { result: { ok: true, action: 'saveCustomerSettings', customer: row }, changedTables: ['客戶別'] };
    });
  }

  /** 像素辦公室的即時推送：前台用 WebSocket 連到這裡，狀態／對話框／音樂／限時動態一有變動就通知所有人重新讀取。 */
  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    try { pair[1].send(JSON.stringify({ type: 'pixel', v: this.pixelOfficeVersion() })); } catch { /* 連線剛建立就斷了 */ }
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  private pixelGates = new WeakMap<WebSocket, PixelGate>();
  /** 即時連線的身分確認：這個登入 token 是不是這位同仁（帳號、姓名、顯示名或座位帳號任一對得上，和其他本人操作同一套）。 */
  async pixelRelayIdentify(name: string, token: string): Promise<boolean> {
    if (!this.pixelOfficeKnownName(name)) return false;
    try { return Boolean((await this.pixelActor({ token } as ApiPayload))?.owns(name)); } catch { return false; }
  }

  /** 舊版畫面仍連在這裡送即時訊息（新版走 PixelRelay）：hello 確認身分，之後轉發位置、跳舞、升級特效，不寫資料庫。ping 由 setWebSocketAutoResponse 處理。 */
  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== 'string' || message.length > 400) return;
    let m: Record<string, unknown>;
    try { m = asRow(JSON.parse(message)); } catch { return; }
    if (m.t === 'hello') {
      const name = text(m.name), ok = await this.pixelRelayIdentify(name, text(m.token));
      try { ws.serializeAttachment(ok ? { name } : {}); ws.send(JSON.stringify({ t: 'hi', ok })); } catch { /* 連線已斷 */ }
      return;
    }
    let who = '';
    try { who = text((ws.deserializeAttachment() as { name?: string } | null)?.name); } catch { who = ''; }
    if (!who) return;
    let gate = this.pixelGates.get(ws);
    if (!gate) this.pixelGates.set(ws, gate = {});
    const out = pixelFrame(m, who, Date.now(), gate);
    if (out) for (const socket of this.ctx.getWebSockets()) { if (socket === ws) continue; try { socket.send(out); } catch { /* 已失效 */ } }
  }

  webSocketClose(ws: WebSocket, code: number): void { try { ws.close(code >= 1000 && code < 5000 && code !== 1005 && code !== 1006 ? code : 1000); } catch { /* 已關閉 */ } }

  webSocketError(ws: WebSocket): void { try { ws.close(1011); } catch { /* 已關閉 */ } }

  /** 案件資料寫入成功後，通知所有連線的前台「有新版本」，前台直接向本物件要最新資料（不必等 GitHub Pages 重新發布）。 */
  private pushDatabaseRevision(revision: number): void {
    try {
      const message = JSON.stringify({ type: 'db', rev: revision });
      for (const socket of this.ctx.getWebSockets()) { try { socket.send(message); } catch { /* 這條連線已失效 */ } }
    } catch { /* 推送失敗不影響寫入 */ }
  }

  private pixelLastPushed = 0;
  /** 版本（最後更新時間）有變才推送；沒人連線時只做兩次輕量查詢。 */
  pixelPushIfChanged(): void {
    const sockets = this.ctx.getWebSockets();
    if (!sockets.length) return;
    this.pixelOfficeApplyOffline(Date.now());
    const version = this.pixelOfficeVersion();
    if (version === this.pixelLastPushed) return;
    this.pixelLastPushed = version;
    const message = JSON.stringify({ type: 'pixel', v: version });
    for (const socket of sockets) { try { socket.send(message); } catch { /* 這條連線已失效，前台會自己重連 */ } }
  }

  /** Cron 每分鐘呼叫：行事曆自動切換、離線判定、限時動態到期這類沒有人操作的變動也要推出去。 */
  async runPixelPush(): Promise<void> { this.pixelPushIfChanged(); }

  async handle(actionValue: string, payload: ApiPayload = {}, context: RequestContext): Promise<ApiResult> {
    setPixelHours(await this.ctx.storage.get<PixelHours>('pixelHours'));
    setPixelAllWorkUntil(await this.ctx.storage.get<number>('pixelAllWorkUntil'));
    setPixelForceMode(await this.ctx.storage.get<string>('pixelForceMode'));
    const result = await this.handleCore(actionValue, payload, context);
    const action = text(actionValue || payload.action || '');
    if (action.startsWith('pixelOffice') && !['pixelOfficeStoryImage', 'pixelOfficeCalendarStatus', 'pixelOfficeLeaderboard'].includes(action) && !(action === 'pixelOfficeCat' && !['act', 'care', 'buy', 'wear', 'wardrobe'].includes(text(payload.op)) && (!text(payload.op).startsWith('name') || text(payload.op) === 'nameGet'))) {
      // 夜間：電腦心跳（每台每分鐘一次）不立刻比對版本，交給每 5 分鐘的排程；其他操作（改狀態、貼動態…）照舊即時推送。
      if (!['pixelOfficeState'].includes(action)) this.pixelVersionMemo = null;
      if (!(action === 'pixelOfficeHeartbeat' && isQuietHours(Date.now()))) {
        try { this.pixelPushIfChanged(); } catch { /* 推送失敗不影響操作本身 */ }
      }
    }
    return result;
  }

  private sessionReadFailure(database: DatabaseSnapshot, session: SessionRecord | null, action: string): ApiResult | null {
    if (!session) return { ok: false, action, reason: 'TOKEN_EXPIRED', error: '請先登入後再讀取資料' };
    const account = canonicalAccount(session.account || session.user);
    const permission = database.tables['帳號權限']?.rows.find(row => canonicalAccount(row['帳號']) === account);
    if (accessProfile(database, session).status === '停用' || text(permission?.['狀態']) === '停用') {
      return { ok: false, action, reason: 'ACCOUNT_DISABLED', error: '帳號已停用' };
    }
    return null;
  }

  private async dataRepoWriteCheck(action: string): Promise<ApiResult> {
    const owner = text(this.env.DATA_MIGRATION_OWNER), name = text(this.env.DATA_MIGRATION_REPO), token = text(this.env.GITHUB_TOKEN);
    const repo = owner + '/' + name, checkedAt = new Date().toISOString();
    if (!owner || !name || !token) return { ok: false, action, error: '資料儲存庫設定或 GitHub 憑證不足（HTTP 請求未發出）' };
    const base = 'https://api.github.com/repos/' + encodeURIComponent(owner) + '/' + encodeURIComponent(name);
    const headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'User-Agent': 'EMC-data-write-check', 'Content-Type': 'application/json' };
    try {
      const info = await fetch(base, { headers });
      if (!info.ok) return { ok: false, action, error: '讀取儲存庫失敗（HTTP ' + info.status + '）' };
      const metadata = await info.json() as { private?: boolean };
      if (metadata.private !== true) return { ok: false, action, error: '儲存庫不是私人儲存庫，拒絕寫入（HTTP ' + info.status + '）', repo, private: false, checkedAt };
      const url = base + '/contents/.write-check.json';
      const existing = await fetch(url, { headers });
      let sha: string | undefined;
      if (existing.ok) { const file = await existing.json() as { sha?: string }; sha = file.sha; if (!sha) return { ok: false, action, error: '讀取檔案 SHA 失敗（HTTP ' + existing.status + '）' }; }
      else if (existing.status !== 404) return { ok: false, action, error: '讀取檢查檔失敗（HTTP ' + existing.status + '）' };
      const content = btoa(JSON.stringify({ checkedAt }));
      const put = await fetch(url, { method: 'PUT', headers, body: JSON.stringify({ message: 'Check data repository write access', content, ...(sha ? { sha } : {}) }) });
      if (!put.ok) return { ok: false, action, error: '寫入檢查檔失敗（HTTP ' + put.status + '）' };
      const verify = await fetch(url, { headers });
      if (!verify.ok) return { ok: false, action, error: '讀回檢查檔失敗（HTTP ' + verify.status + '）' };
      const file = await verify.json() as { content?: string };
      if (!file.content || atob(file.content.replace(/\s/g, '')) !== JSON.stringify({ checkedAt })) return { ok: false, action, error: '讀回檢查檔內容不符（HTTP ' + verify.status + '）' };
      return { ok: true, action, repo, private: true, checkedAt };
    } catch { return { ok: false, action, error: '資料儲存庫連線或回應處理失敗（HTTP 無法取得狀態）' }; }
  }

  private async handleCore(actionValue: string, payload: ApiPayload = {}, context: RequestContext): Promise<ApiResult> {
    const action = text(actionValue || payload.action || 'list');
    if (this.env.MAINTENANCE_MODE === 'on' && ['pixelOfficeStoryAdd', 'pixelOfficeStoryReact', 'pixelOfficeStoryComment', 'pixelOfficeStoryView', 'pixelOfficeStoryRemove', 'backupReplyInlineImages'].includes(action)) return { ok: false, reason: 'MAINTENANCE', error: '系統維護中，請稍後再試' };
    try {
      // 只問目前的資料版本號：直接用 SQL 取 JSON 裡的 revision，不載入、不解析整份 1.2 MB 資料庫。前台背景輪詢用這個判斷有沒有新資料。
      if (action === 'publicRevision') {
        const row = this.ctx.storage.sql.exec<{ r: number | null }>("SELECT json_extract(json, '$.revision') AS r FROM database_state WHERE id = ?", STATE_KEY).toArray()[0];
        return { ok: true, action, revision: Number(row?.r) || 0 };
      }
      /* 出氣擂台排行榜：所有人讀得到；送成績時有登入就記帳號名字，沒登入就是「未登入使用者」。
         每個登入的人每種模式只留最高分，未登入的成績各自一筆；只留前 50 名，回傳前 10 名。 */
      if (action === 'ventArenaRanking') return { ok: true, action, items: await this.ventArenaTop() };
      /* 「遊戲排行榜」總覽用：出氣擂台前三名，range＝today／week／all（歷史）。每人（帳號或未登入各筆）取範圍內最高分；
         today／week 依「該最高分的時間」篩，台北時間的日界線。 */
      if (action === 'ventArenaTop3') {
        const range = payload.range === 'week' ? 'week' : payload.range === 'all' ? 'all' : 'today';
        const list = (await this.ctx.storage.get<Array<{ id: string; user: string; name: string; score: number; at: number }>>('ventArenaRank')) || [];
        const taipeiDay = (t: number) => new Date(t + 8 * 3600_000).toISOString().slice(0, 10);
        const nowDay = taipeiDay(Date.now());
        const from = range === 'all' ? '0000-01-01' : range === 'week' ? taipeiDay(Date.now() - 6 * 86400_000) : nowDay;
        const best = new Map<string, { name: string; score: number; account: boolean }>();
        for (const item of list) {
          if (taipeiDay(item.at) < from) continue;
          const key = item.user ? 'u:' + item.user : 'i:' + item.id;
          const have = best.get(key);
          if (!have || item.score > have.score) best.set(key, { name: item.name, score: item.score, account: Boolean(item.user) });
        }
        const entries = [...best.values()].sort((a, b) => b.score - a.score).slice(0, 3).map((e, i) => ({ rank: i + 1, ...e }));
        return { ok: true, action, range, entries };
      }
      if (action === 'ventArenaScore') {
        const session = await this.sessionFor(payload);
        const mode = payload.mode === 'timed' ? 'timed' : 'free';
        const score = Math.floor(Number(payload.score)), kos = Math.max(0, Math.min(999, Math.floor(Number(payload.kos)) || 0));
        const roundId = text(payload.roundId).slice(0, 40);
        if (!Number.isFinite(score) || score < 1 || score > 250000) throw new Error('成績不正確');
        const user = session ? auditActor(session) : '';
        const list = ((await this.ctx.storage.get<Array<{ id: string; user: string; name: string; score: number; mode: string; kos: number; at: number }>>('ventArenaRank')) || []).slice();
        const name = user || '未登入使用者';
        const idx = list.findIndex(item => (user ? item.user === user && item.mode === mode : roundId !== '' && item.id === roundId && !item.user));
        const entry = { id: roundId || crypto.randomUUID().slice(0, 12), user, name, score, mode, kos, at: Date.now() };
        if (idx >= 0) { if (score > list[idx].score) list[idx] = entry; else list[idx] = { ...list[idx], name }; } else list.push(entry);
        list.sort((a, b) => b.score - a.score);
        await this.ctx.storage.put('ventArenaRank', list.slice(0, 50));
        // 同一局會分數越打越高、重複送出：遊戲幣只補差額
        const holder = session && roundId ? await this.minigameViewer(sessionToken(payload)) : '';
        const gold = holder ? await this.gameGoldGrant(holder, 'vent', goldFor('vent', { score }), 'vent:' + roundId) : undefined;
        return { ok: true, action, items: await this.ventArenaTop(), ...(gold ? { gold } : {}) };
      }
      if (action === 'gameGold') return await this.gameGold(payload);
      if (action === 'headsRank') return await this.headsRank(payload);
      if (action === 'headsSave') return await this.headsSave(payload);
      if (action === 'headsChallenge') return await this.headsChallenge(payload);
      if (action === 'headsLobby') return await this.headsLobby(payload);
      if (action === 'newyearStreet') {
        const me = await this.minigameViewer(sessionToken(payload));
        let hidden: string[] = [];
        try { hidden = hiddenPeopleNames((await this.snapshot()).database); } catch { /* 讀不到就不隱藏 */ }
        return { ok: true, action, now: Date.now(), ...streetBeat(this.newyearStreetMap, me, payload as unknown as Record<string, unknown>, hidden, Date.now()) } as ApiResult;
      }
      if (action === 'newyearSky') { const now = Date.now(); return { ok: true, action, now, sky: await taipeiSky(now) } as ApiResult; }
      if (action === 'newyearRich') return await this.newyearRich(payload);
      if (action === 'newyearHerd') return await this.newyearHerd(payload);
      if (Object.hasOwn(NEWYEAR_GAMES, action)) return await this.newyearGame(payload, action);
      if (action === 'mouseTossShop') return await this.mouseTossShop(payload);
      /* 辦公室丟鼠大賽戰績榜：所有人讀得到；只有登入帳號送得出戰績，名字取自登入身分。 */
      if (action === 'mouseTossRank') {
        const session = await this.sessionFor(payload);
        const user = session ? auditActor(session) : '';
        const board = { ...((await this.ctx.storage.get<MouseTossBoard>(MOUSE_TOSS_KEY)) || {}) };
        let gold: GameGoldResult | undefined;
        if (text(payload.op) === 'save') {
          if (!user) return { ok: false, action, error: '請先登入後才會記入戰績榜', reason: 'TOKEN_EXPIRED' };
          const error = addMouseTossMatch(board, user, payload, Date.now());
          if (error) return { ok: false, action, error };
          await this.ctx.storage.put(MOUSE_TOSS_KEY, board);
          gold = await this.gameGoldGrant(await this.minigameViewer(sessionToken(payload)), 'toss', goldFor('toss', { win: payload.win === true, diff: Number(payload.diff), online: payload.online === true }), 'toss:' + text(payload.matchId).slice(0, 40));
        }
        let hidden: string[] = [];
        try { hidden = hiddenPeopleNames((await this.snapshot()).database); } catch { /* 讀不到就不隱藏 */ }
        return { ok: true, action, me: user, rows: mouseTossRows(board, hidden), ...(gold ? { gold } : {}) };
      }
      if (action === 'getPixelHours') return { ok: true, action, config: { ...cleanPixelHours(await this.ctx.storage.get<PixelHours>('pixelHours')) }, defaults: PIXEL_HOURS_DEFAULT, force: pixelForceNow(Date.now()) };
      if (action === 'getHeroConfig') return { ok: true, action, config: (await this.ctx.storage.get<HeroConfig>('heroConfig')) || null };
      if (action === 'releaseInfo') return { ok: true, action: 'releaseInfo', release: Number(await this.ctx.storage.get('appRelease')) || 0 };
      if (action === 'pixelOfficeState') { let hidden: string[] = []; try { hidden = hiddenPeopleNames((await this.snapshot()).database); } catch { /* 讀不到就不隱藏 */ } return { ...this.pixelOfficeState(payload), hidden }; }
      const catRead = action === 'pixelOfficeCat' && !['act', 'care', 'buy', 'wear', 'wardrobe'].includes(text(payload.op)) && (!text(payload.op).startsWith('name') || text(payload.op) === 'nameGet');
      const ownActions = ['pixelOfficeUpdate', 'pixelOfficeStaffBack', 'pixelOfficeStoryAdd', 'pixelOfficeStoryRemove', 'pixelOfficeProgress'];
      const needsActor = ownActions.includes(action) || action === 'pixelOfficeFun' || action === 'pixelOfficeLevelTitlesUpdate'
        || (action === 'officeMergeRank' && text(payload.op) === 'save') || (action === 'pixelOfficeCat' && !catRead);
      let actor: Awaited<ReturnType<DatabaseCoordinator['pixelActor']>> = null;
      if (needsActor) {
        actor = await this.pixelActor(payload);
        if (!actor) return { ok: false, action, error: '請先登入後再操作元宇宙（登入狀態已失效）', reason: 'TOKEN_EXPIRED' };
        const name = action === 'pixelOfficeStoryRemove' ? this.pixelOfficeStoryRow(text(payload.id)).name : text(payload.name);
        const forbidden = action === 'pixelOfficeLevelTitlesUpdate' ? !actor.admin
          : action === 'officeMergeRank' ? !actor.owns(name)
          : (ownActions.includes(action) || action === 'pixelOfficeCat') && !actor.admin && !actor.owns(name);
        if (forbidden) return { ok: false, action, error: '只能操作自己的人物', reason: 'FORBIDDEN' };
        // 企劃／專案同仁發佈角色後若還沒排進座位清單，本人（或管理者）第一次操作時自動入座，不必一個一個補登
        if (name && !this.pixelOfficeKnownName(name)) { try { this.seatStaffFromSettings(name, (await this.snapshot()).database); } catch { /* 找不到就走原本的錯誤 */ } }
      }
      if (action === 'pixelOfficeUpdate') return this.pixelOfficeUpdate(payload);
      if (action === 'pixelOfficeStaffBack') return await this.pixelOfficeStaffBack(payload);
      if (action === 'pixelOfficeFun') return await this.pixelOfficeFun(payload);
      if (action === 'pixelOfficeProgress') {
        const name = text(payload.name), before = this.pixelStoredTotal(name), fridge = await this.pixelFridgeTotals();
        const result = this.pixelOfficeProgress(payload, fridge ? fridge[name] || { took: 0, max: 0, rush: 0 } : null);
        if (result.ok === false) return result;
        const levelCoins = await this.pixelLevelReward(name, before);
        return (levelCoins ? { ...result, levelCoins } : result) as ApiResult;
      }
      if (action === 'pixelOfficeLeaderboard') { let hidden: string[] = []; try { hidden = hiddenPeopleNames((await this.snapshot()).database); } catch { /* 讀不到就不隱藏 */ } return this.pixelOfficeLeaderboard(hidden, await this.pixelFridgeTotals()); }
      if (action === 'officeMergeRank') { let staff: string[] = [], hidden: string[] = []; try { const { database } = await this.snapshot(); staff = (database.tables['設定']?.rows || []).map(row => text(row['名字'])).filter(Boolean); hidden = hiddenPeopleNames(database); } catch { /* 讀不到就只認固定名單 */ } return this.officeMergeRank(payload, staff, hidden); }
      if (action === 'pixelOfficeCat') {
        if (['buy', 'wear', 'wardrobe'].includes(text(payload.op))) return await this.pixelPetShop(payload);
        if (catRead && text(payload.op) === 'nameGet' && sessionToken(payload)) actor = await this.pixelActor(payload);
        const name = text(payload.name);
        return this.pixelOfficeCat(catRead && text(payload.op) === 'nameGet' && !actor?.owns(name) ? { ...payload, name: '' } : payload, actor?.admin || false);
      }
      if (action === 'pixelOfficeHeartbeat') return await this.pixelOfficeHeartbeat(payload);
      if (action === 'pixelOfficeCalendarStatus') return await this.pixelOfficeCalendarStatus(payload);
      if (action === 'pixelOfficePhoto') return this.pixelOfficePhoto(payload);
      if (action === 'pixelOfficeAvatarSnapshot') return await this.pixelOfficeAvatarSnapshot(payload);
      if (action === 'pixelOfficeAvatarGet') return this.pixelOfficeAvatarGet(payload);
      if (action === 'pixelOfficeStoryAdd') return this.pixelOfficeStoryAdd(payload);
      if (action === 'pixelOfficeStoryImage') return this.pixelOfficeStoryImage(payload);
      if (action === 'pixelOfficeStoryReact') return await this.pixelOfficeStoryReact(payload);
      if (action === 'pixelOfficeStoryComment') return await this.pixelOfficeStoryComment(payload);
      if (action === 'pixelOfficeStoryView') return await this.pixelOfficeStoryView(payload);
      if (action === 'pixelOfficeStoryRemove') return this.pixelOfficeStoryRemove(payload);
      if (action === 'pixelOfficeLevelTitles') return this.pixelOfficeLevelTitlesResult();
      if (action === 'pixelOfficeLevelTitlesUpdate') return this.pixelOfficeLevelTitlesUpdate(payload);
      if (action === 'googleLogin') return await this.auditLogin(action, payload, await this.googleLogin(payload, context));
      if (action === 'login') return await this.auditLogin(action, payload, await this.passwordLogin(payload, context));
      if (action === 'erpLogin') return await this.auditLogin(action, payload, await this.erpLogin(payload, context));
      if (action === 'erpLoginConfig') return { ok: true, action, baseUrl: this.env.ERP_BASE_URL, clientId: this.env.ERP_CLIENT_ID, redirectUri: this.env.ERP_REDIRECT_URI, scope: 'openid profile' };

      const stored = await this.snapshot(action === 'refreshDatabase');
      const database = stored.database;
      const session = await this.sessionFor(payload);
      const baseUrl = text(payload.supplementBaseUrl) || context.baseUrl;

      if (action === 'collabShareData') {
        const token = text(payload.share);
        const share = token ? await this.ctx.storage.get<CollabShare>(COLLAB_SHARE_PREFIX + await sha256Base64Url(token)) : undefined;
        if (!share || share.expiresAt <= Date.now()) return { ok: false, action, error: '這個分享連結已失效，請向提供連結的人索取新的' };
        let cached = this.dataFileCache.get('database_archive');
        if (!cached || cached.expiresAt <= Date.now()) {
          cached = { data: await loadGitHubDataFile(this.env, 'database_archive'), expiresAt: Date.now() + 10 * 60_000 };
          this.dataFileCache.set('database_archive', cached);
        }
        const archive = (cached.data || {}) as { rows?: Row[]; dashboardData?: { modifications?: Row[] } };
        const data = collabShareData({
          // 舊連結只有 client（單一客戶），新連結用 clients；兩者都空代表全部客戶
          clients: share.clients || (share.client ? [share.client] : []),
          history: archive.rows || [],
          current: database.tables.database?.rows || [],
          settings: database.tables['設定']?.rows || [],
          modifications: [...(archive.dashboardData?.modifications || []), ...(database.tables['修改統計表']?.rows || [])],
          minYear: Number(nowTaipei().slice(0, 4)) - 2
        });
        return { ok: true, action, label: share.label, client: share.client, expiresAt: share.expiresAt, updatedAt: database.updatedAt, ...data };
      }
      if (action === 'createCollabShare' || action === 'listCollabShares' || action === 'revokeCollabShare') {
        const failure = this.sessionReadFailure(database, session, action);
        if (failure) return failure;
        const current = this.requireAccess(database, session, 'database.manage');
        if (action === 'createCollabShare') {
          const clients = [...new Set((Array.isArray(payload.clients) ? payload.clients : [payload.client]).map(text).filter(Boolean))], days = Number(payload.days);
          if (!Number.isInteger(days) || days < 1 || days > 365) throw new Error('有效天數需為 1～365 天');
          if (clients.length > 300 || clients.some(name => name.length > 100)) throw new Error('客戶清單不正確');
          const client = clients.length > 3 ? `${clients.slice(0, 3).join('、')} 等 ${clients.length} 個客戶` : clients.join('、');
          const token = randomToken(), hash = await sha256Base64Url(token);
          const share: CollabShare = { id: hash.slice(0, 16), label: text(payload.label).slice(0, 60) || client || '全部客戶', client, clients, createdAt: nowTaipei(), createdBy: text(current.user), expiresAt: Date.now() + days * 86_400_000 };
          await this.ctx.storage.put(COLLAB_SHARE_PREFIX + hash, share);
          return { ok: true, action, token, share };
        }
        const entries = [...(await this.ctx.storage.list<CollabShare>({ prefix: COLLAB_SHARE_PREFIX })).entries()];
        if (action === 'revokeCollabShare') {
          const found = entries.find(([, share]) => share.id === text(payload.id));
          if (found) await this.ctx.storage.delete(found[0]);
          return { ok: true, action, id: text(payload.id) };
        }
        return { ok: true, action, shares: entries.map(([, share]) => share).filter(share => share.expiresAt > Date.now()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
      }

      if (action === 'dataRepoWriteCheck') {
        const failure = this.sessionReadFailure(database, session, action);
        if (failure) return failure;
        this.requireAccess(database, session, 'database.manage');
        return await this.dataRepoWriteCheck(action);
      }

      if (['bundle', 'listModificationRecords'].includes(action)) {
        const apiKey = text(payload.serviceKey || payload.apiKey);
        const nasAuthorized = Boolean(apiKey && this.env.NAS_WATCHER_API_KEY) && await secureEqual(apiKey, this.env.NAS_WATCHER_API_KEY);
        if (!nasAuthorized) {
          const failure = this.sessionReadFailure(database, session, action);
          if (failure) return failure;
        }
      }

      if (['sessionDatabase', 'sessionDataFile', 'publicDatabase', 'list', 'recent', 'statsData', 'listCustomers', 'listDesignerProfiles', 'listIssueReports', 'listReels', 'pixelOfficeDesigners', 'reportIssue'].includes(action)) {
        const failure = this.sessionReadFailure(database, session, action);
        if (failure) return failure;
      }
      if (action === 'sessionDatabase' || action === 'sessionDataFile') {
        if (action === 'sessionDatabase') {
          if (Number(payload.since) === database.revision && database.revision > 0) return { ok: true, action, revision: database.revision, unchanged: true };
          return { ok: true, action, revision: database.revision, database: { schemaVersion: database.schemaVersion, revision: database.revision, createdAt: database.createdAt, updatedAt: database.updatedAt, tables: database.tables } };
        }
        const file = typeof payload.file === 'string' ? payload.file : '';
        if (!/^(?:database_archive|designer_levels|works\/[0-9]{4})$/.test(file)) return { ok: false, action, error: '不允許讀取此資料檔' };
        const cached = this.dataFileCache.get(file);
        if (cached && cached.expiresAt > Date.now()) return { ok: true, action, file, data: cached.data };
        const data = await loadGitHubDataFile(this.env, file);
        this.dataFileCache.set(file, { data, expiresAt: Date.now() + 10 * 60_000 });
        return { ok: true, action, file, data };
      }
      if (action === 'adminDatabaseAtCommit') {
        this.requireAccess(database, session, 'database.manage');
        const commitSha = typeof payload.commitSha === 'string' ? payload.commitSha : '';
        if (!/^[0-9a-fA-F]{7,40}$/.test(commitSha)) return { ok: false, action, error: 'Invalid commitSha' };
        const historical = await loadGitHubDatabaseAtCommit(this.env, commitSha);
        return { ok: true, action, database: historical };
      }
      if (action === 'nasDatabase') {
        const apiKey = text(payload.serviceKey || payload.apiKey);
        if (!(apiKey && this.env.NAS_WATCHER_API_KEY) || !(await secureEqual(apiKey, this.env.NAS_WATCHER_API_KEY))) return { ok: false, action, reason: 'FORBIDDEN', error: '服務金鑰不正確' };
        const tables = Object.fromEntries(Object.entries(NAS_DATABASE_FIELDS).map(([name, fields]) => [name, { rows: (database.tables[name]?.rows || []).map(row => Object.fromEntries(fields.filter(field => Object.hasOwn(row, field)).map(field => [field, row[field]]))) }]));
        return { ok: true, action, revision: database.revision, database: { schemaVersion: database.schemaVersion, revision: database.revision, updatedAt: database.updatedAt, tables } };
      }

      if (!session && ['append', 'create', 'add', 'submit', 'save', 'batchAdd', 'batchAppend', 'addRows', 'update', 'batchUpdate', 'addModificationRecord', 'addCustomer'].includes(action)) {
        return { ok: false, action, error: '請先登入後再新增或修改案件資料（登入狀態已失效）', reason: 'TOKEN_EXPIRED' };
      }

      if (action === 'coinMe') return await this.coinMe(database, session);
      if (action.startsWith('auction')) return await this.auctionAction(action, payload, database, session, context);
      if (action === 'characterRoster') return this.characterRoster(database, session);
      if (action === 'characterSeatFor') return this.characterSeatFor(payload, database, session);
      if (action === 'personaAvatarSnapshot') return this.personaAvatarSnapshot(payload, database, session);
      if (action === 'officeMergeSave') return this.officeMergeSave(payload, database, session);
      if (action === 'officeMergeEnergy') return await this.officeMergeEnergy(payload, database, session);
      if (action === 'officeMergeVisit') return this.officeMergeVisit(payload, database, session);
      if (action === 'officeMergeTicket') return this.officeMergeTicket(payload, database, session);
      if (action === 'pixelOfficePunish') return await this.pixelOfficePunish(payload, database, session);
      if (action === 'coinTransfer') return await this.coinTransfer(payload, database, session);
      if (action === 'coinReserve') return await this.coinReserve(payload, database, session);
      if (action === 'coinRefund') return await this.coinRefund(payload);
      if (action === 'lunchReward') return await this.lunchReward(payload, database);
      if (action === 'gamePlayStats') {
        requireCapability(database, session, 'database.manage');
        const board = this.env.MINIGAME_BOARD.getByName('playlog', { locationHint: 'apac' }) as unknown as { playStats(req: Record<string, unknown>): Promise<Record<string, unknown>> };
        return { ...await board.playStats({ days: payload.days, game: payload.game, who: payload.who }), ok: true, action };
      }
      if (action === 'coinLedger') return await this.coinLedger(payload, database, session);
      if (action === 'forceReload') {
        requireCapability(database, session, 'database.manage');
        const last = Number(await this.ctx.storage.get('appRelease')) || 0;
        // 連按保護：30 秒內已經發布過就不再發布，避免大家被連續重整好幾次。
        if (Date.now() - last < 30000) return { ok: true, action: 'forceReload', sent: 0, release: last, throttled: true };
        const release = Date.now();
        await this.ctx.storage.put('appRelease', release);
        const message = JSON.stringify({ type: 'reload', rel: release });
        let sent = 0;
        for (const socket of this.ctx.getWebSockets()) { try { socket.send(message); sent += 1; } catch { /* 已失效 */ } }
        return { ok: true, action: 'forceReload', sent, release };
      }
      if (action === 'designCalendar') return await this.designCalendar(payload, database, session);
      if (action === 'coinAdjust') return await this.coinAdjust(payload, database, session);
      if (action === 'coinEarnSyncNow') { requireCapability(database, session, 'database.manage'); return { ok: true, ...(await this.runCoinEarnSync()), action }; }
      if (action === 'ping') return { ok: true, action, version: VERSION, storage: 'cloudflare-worker-github-json', revision: database.revision, message: 'connected' };
      if (action === 'assistantToday') {
        const current = this.requireSession(session);
        const latest = latestSystemAnnouncement(database);
        const readAccounts = latest ? systemAnnouncementReadRecords(latest).map((record: { account: string }) => record.account) : [];
        return await assistantToday(database, current, this.ctx.storage, publicSystemAnnouncement(database), readAccounts, Date.now());
      }
      if (action === 'assistantChat') {
        const current = this.requireSession(session);
        return await assistantChat(payload, database, current, this.ctx.storage, { apiKey: (this.env as { ANTHROPIC_API_KEY?: string }).ANTHROPIC_API_KEY, github: this.githubSource(), dataGithub: this.dataGithubSource(), ...this.assistantCalendarDeps(), fileIssue: (reporter, content, suggestion) => this.fileAssistantIssue(reporter, content, suggestion) });
      }
      if (action === 'assistantUsage') {
        this.requireAccess(database, session, 'database.manage');
        return await assistantUsageReport(this.ctx.storage, Number(payload.days) || 7, Date.now());
      }
      if (action === 'assistantTicker') {
        this.requireSession(session);
        const changes = await getChangeLog(this.ctx.storage, Date.now(), this.githubSource()).catch(() => ({ sections: [], commits: [] }));
        return { ok: true, action, items: await getNewsTicker(this.ctx.storage, Date.now()), tips: [...ROLE_TIPS[session ? roleOf(database, session).key : 'other'], ...FEATURE_TIPS], updates: changes.sections.slice(0, 3).map(section => section.title) };
      }
      if (action === 'assistantLogs') {
        this.requireAccess(database, session, 'database.manage');
        return await assistantLogsReport(this.ctx.storage, Number(payload.days) || 7, Number(payload.limit) || 300, Date.now());
      }
      if (action === 'assistantGaps') {
        this.requireAccess(database, session, 'database.manage');
        return await listGaps(this.ctx.storage, text(payload.status));
      }
      if (action === 'assistantGapUpdate') {
        this.requireAccess(database, session, 'database.manage');
        return await updateGap(this.ctx.storage, payload, Date.now());
      }
      if (action === 'assistantNotes') {
        this.requireAccess(database, session, 'database.manage');
        return await listNotes(this.ctx.storage);
      }
      if (action === 'assistantNoteSave') {
        const current = this.requireAccess(database, session, 'database.manage');
        return await saveNote(this.ctx.storage, payload, current.user || current.account, Date.now());
      }
      if (action === 'assistantNoteDelete') {
        this.requireAccess(database, session, 'database.manage');
        return await deleteNote(this.ctx.storage, text(payload.id));
      }
      if (action === 'assistantTrial') {
        const current = this.requireAccess(database, session, 'database.manage');
        return await assistantChat({ message: payload.message }, database, current, this.ctx.storage, { apiKey: (this.env as { ANTHROPIC_API_KEY?: string }).ANTHROPIC_API_KEY, github: this.githubSource(), dataGithub: this.dataGithubSource(), ...this.assistantCalendarDeps(), dryRun: true });
      }
      if (action === 'assistantFeedback') {
        const current = this.requireSession(session);
        return { ok: true, action, saved: await recordFeedback(this.ctx.storage, current, payload, Date.now()) };
      }
      if (action === 'getSystemAnnouncement') return { ok: true, action, announcement: publicSystemAnnouncement(database), revision: database.revision };
      if (action === 'markSystemAnnouncementRead') {
        const current = this.requireSession(session);
        const version = text(payload.version || payload['公告版本']);
        if (!version) throw new Error('缺少公告版本');
        return this.mutate(action, current, draft => {
          const row = draft.tables['系統公告欄'].rows.find(item => text(item['公告版本']) === version);
          if (!row) throw new Error('找不到這個系統公告');
          const account = canonicalAccount(current.account || current.user);
          const records = systemAnnouncementReadRecords(row);
          const result = { ok: true, action, version, account, readCount: records.length, readRecords: records };
          if (records.some(record => record.account === account)) return { result, changed: false };
          const profile = settingsRow(draft, account || current.user);
          records.push({
            account,
            name: text(profile?.['顯示名'] || profile?.['名字'] || current.user || account),
            readAt: nowTaipei()
          });
          row['已讀紀錄'] = JSON.stringify(records);
          return {
            result: { ...result, readCount: records.length, readRecords: records },
            changedTables: ['系統公告欄']
          };
        });
      }
      if (action === 'diagnose') return { ok: true, action, version: VERSION, storage: 'cloudflare-worker-github-json', revision: database.revision, tables: Object.fromEntries(tableNames().map(name => [name, database.tables[name].rows.length])) };
      if (action === 'urlFetchAuthCheck') return { ok: true, action, status: 200, message: 'Cloudflare Worker fetch 可執行', version: VERSION };
      if (action === 'writeAccessCheck') return { ok: true, action, checkedAt: new Date().toISOString(), nonMutating: true, permissions: { createRequest: true, updateRequest: true, updateStatusDetails: Boolean(session), reason: 'Cloudflare Worker 已連線；狀態與細節依登入權限判斷' }, checks: { databaseWritable: Boolean(this.env.GITHUB_TOKEN) } };
      if (action === 'refreshDatabase') { this.requireAccess(database, session, 'database.manage'); return { ok: true, action, revision: database.revision, refreshed: true }; }
      if (action === 'verifyToken') {
        if (!session) return { ok: false, action, error: 'TOKEN_EXPIRED' };
        const access = accessProfile(database, session);
        if (access.status === '停用') return { ok: false, action, error: '帳號已停用', reason: 'ACCOUNT_DISABLED' };
        return { ok: true, action, user: session.user, account: session.account, email: session.account, expiresIn: Math.max(0, Math.floor((session.expiresAt - Date.now()) / 1000)), settings: settingsResponse(settingsRow(database, session.account || session.user) || {}), access };
      }
      if (action === 'getAccessProfile') { this.requireSession(session); return { ok: true, action, user: session!.user, access: accessProfile(database, session) }; }
      if (action === 'logout') { await this.deleteSession(payload); return { ok: true, action }; }
      if (action === 'gmailStatus') return this.gmailStatus(database, session);
      if (action === 'getGmailSignature') return await this.getGmailSignature(database, session);
      if (action === 'gmailOauthConnect') return await this.gmailOauthConnect(payload, database, session);
      if (action === 'gmailDisconnect') return await this.gmailDisconnect(database, session);
      if (action === 'sendCaseMail') return await this.auditMail(action, payload, session, () => this.sendCaseMail(payload, database, session));
      if (action === 'searchGmailThreads') return await this.searchGmailThreads(payload, database, session);
      if (action === 'bindExistingThread') return await this.bindExistingThread(payload, database, session);
      if (action === 'getCaseMailThread') return await this.getCaseMailThread(payload, database, session);
      if (action === 'replyCaseMail') return await this.auditMail(action, payload, session, () => this.replyCaseMail(payload, database, session));
      if (action === 'scheduleCaseMail') return await this.auditMail(action, payload, session, () => this.scheduleCaseMail(payload, database, session));
      if (action === 'scheduleCaseReply') return await this.auditMail(action, payload, session, () => this.scheduleCaseReply(payload, database, session));
      if (action === 'listScheduledMail') return this.listScheduledMail(payload, database, session);
      if (action === 'listPendingScheduledMail') return this.listPendingScheduledMail(database, session);
      if (action === 'getScheduledMail') return this.getScheduledMail(payload, database, session);
      if (action === 'updateScheduledMail') return await this.updateScheduledMail(payload, database, session);
      if (action === 'cancelScheduledMail') return await this.cancelScheduledMail(payload, database, session);
      if (action === 'addCustomer') return await this.addCustomer(payload, database, session);
      if (action === 'saveCustomerSettings') return await this.saveCustomerSettings(payload, database, session);

      if (action === 'list' || action === 'recent') {
        const year = text(payload.year);
        let indexed = database.tables.database.rows.map((row, index) => ({ row, index })).filter(item => !year || rowYear(item.row) === year);
        if (action === 'recent') indexed = indexed.sort((a, b) => text(b.row['案件編號']).localeCompare(text(a.row['案件編號']))).slice(0, Math.min(200, Math.max(1, Number(payload.limit) || 30)));
        return { ok: true, action, rows: indexed.map(item => toApiRow(item.row, item.index)), revision: database.revision };
      }
      if (action === 'publicDatabase') {
        if (Number(payload.since) === database.revision && database.revision > 0) return { ok: true, action, revision: database.revision, unchanged: true };
        return { ok: true, action, revision: database.revision, database: { schemaVersion: database.schemaVersion, revision: database.revision, createdAt: database.createdAt, updatedAt: database.updatedAt, tables: database.tables } };
      }
      if (action === 'bundle' || action === 'statsData') {
        const year = text(payload.year);
        const rows = database.tables.database.rows.filter(row => !year || rowYear(row) === year);
        return { ok: true, action: 'bundle', version: VERSION, rows: rows.map((row, index) => toApiRow(row, index)), databaseRows: rows, weights: database.tables['加權計分標準'].rows, stages: [], revision: database.revision };
      }
      if (action === 'createRequestStatus') return { ok: true, action, pending: !database.internal.idempotency[text(payload.requestId)], result: database.internal.idempotency[text(payload.requestId)] || null };
      if (action === 'resolveShortLink') {
        const code = text(payload.code).normalize('NFC').toLowerCase();
        const record = database.tables['短連結'].rows.find(row => text(row['短碼']).toLowerCase() === code);
        if (!record || !isHttpUrl(record['原始網址'])) throw new Error('找不到這個短連結');
        if (payload.count === true || payload.count === 'true') {
          const visitor = text(payload.visitor);
          if (visitor) {
            let salt = this.ctx.storage.sql.exec<{ value: string }>("SELECT value FROM short_link_meta WHERE key = 'salt'").toArray()[0]?.value;
            if (!salt) {
              salt = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
              this.ctx.storage.sql.exec("INSERT OR IGNORE INTO short_link_meta (key, value) VALUES ('salt', ?)", salt);
            }
            const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}|${visitor}`));
            const vhash = Array.from(new Uint8Array(digest).slice(0, 12), b => b.toString(16).padStart(2, '0')).join('');
            this.ctx.storage.sql.exec('INSERT OR IGNORE INTO short_link_visitors (code, vhash) VALUES (?, ?)', text(record['短碼']).toLowerCase(), vhash);
          }
          this.ctx.storage.sql.exec(
            `INSERT INTO short_link_clicks (code, clicks, last_at) VALUES (?, 1, ?)
             ON CONFLICT(code) DO UPDATE SET clicks = clicks + 1, last_at = excluded.last_at`,
            text(record['短碼']).toLowerCase(), nowTaipei()
          );
        }
        return { ok: true, action, code: text(record['短碼']), url: withUtm(text(record['原始網址']), record) };
      }
      if (action === 'listShortLinks') {
        const current = this.requireSession(session);
        const manager = isManager(database, current), me = canonicalAccount(current.account || current.user);
        const clicks = new Map(this.ctx.storage.sql.exec<{ code: string; clicks: number; last_at: string }>('SELECT code, clicks, last_at FROM short_link_clicks').toArray().map(r => [r.code, r]));
        const uniques = new Map(this.ctx.storage.sql.exec<{ code: string; n: number }>('SELECT code, COUNT(*) AS n FROM short_link_visitors GROUP BY code').toArray().map(r => [r.code, Number(r.n)]));
        // 隱私：只看得到自己建立的，或「建立者目前的組別」與自己相同的短網址；管理者看全部。
        const groupOf = (account: unknown) => text(settingsRow(database, account)?.['組別']);
        const myGroup = groupOf(me);
        const visible = (row: Row) => {
          if (manager || canonicalAccount(row['建立者帳號']) === me) return true;
          const range = normalizeShortVisibility(row['可見範圍']);
          if (range === '全部') return true;
          return range === '同組' && myGroup !== '' && groupOf(row['建立者帳號']) === myGroup;
        };
        const links = [...database.tables['短連結'].rows].filter(visible).reverse().map(row => ({
          group: groupOf(row['建立者帳號']), visibility: normalizeShortVisibility(row['可見範圍']), utmSource: text(row['UTM來源']), utmMedium: text(row['UTM媒介']), utmCampaign: text(row['UTM活動']),
          code: text(row['短碼']), url: text(row['原始網址']), name: text(row['名稱']), project: text(row['專案']), owner: text(row['建立者']),
          clicks: Number(clicks.get(text(row['短碼']).toLowerCase())?.clicks || 0), uniqueClicks: uniques.get(text(row['短碼']).toLowerCase()) || 0, lastClickAt: text(clicks.get(text(row['短碼']).toLowerCase())?.last_at),
          createdAt: text(row['建立時間']), updatedAt: text(row['更新時間']),
          canEdit: manager || canonicalAccount(row['建立者帳號']) === me
        }));
        return { ok: true, action, links };
      }
      if (action === 'resolveSupplementLink') {
        const id = text(payload.id || payload.caseId), slot = text(payload.slot).toLowerCase();
        if (!/^\d{8}$/.test(id) || !SUPPLEMENT_SLOTS[slot]) throw new Error('補充資料連結格式錯誤');
        const record = database.tables['補充資料連結'].rows.find(row => text(row['案件編號']) === id);
        const url = text(record?.[SUPPLEMENT_SLOTS[slot].column]);
        if (!isHttpUrl(url)) throw new Error('找不到可用的補充資料連結');
        return { ok: true, action, id, slot, url };
      }

      if (action === 'getUserSettings') {
        const current = this.requireSession(session);
        const account = canonicalAccount(payload.account || current.account);
        if (account !== canonicalAccount(current.account) && !hasCapability(database, current, 'database.manage')) throw new Error('不可讀取其他帳號的個人設定');
        return { ok: true, action, account, settings: settingsResponse(settingsRow(database, account || current.user) || {}) };
      }
      if (action === 'listDesignerProfiles') {
        const profiles = database.tables['設定'].rows.filter(isDesignerSettingsRow).map(row => ({
          name: text(row['名字']), account: canonicalAccount(row['帳號']), avatar: text(row['頭像連結']),
          poster: text(row['頭像大圖連結'] || row['頭像連結']), musicUrl: text(row['分享音樂']),
          musicStartAt: Math.max(0, Number(row['音樂起始秒數']) || 0), skills: splitNames(row['技能']),
          quote: text(row['對話框']), replyTemplates: normalizedReplyTemplates(row['回信範本設定']), replyTemplateDefault: normalizedReplyTemplateDefault(row['預設回信範本'], normalizedReplyTemplates(row['回信範本設定'])), rotation: Number(row['新專案輪值']) || 99,
          // 設計師設定裡也能編輯簽名檔（跟個人設定同一組欄位），所以這裡要一起帶出來給表單預先填入。
          signaturePresets: normalizeSignaturePresetsValue(row['簽名檔清單']),
          signaturePresetDefault: normalizeSignaturePresetDefaultValue(row['預設簽名檔'], normalizeSignaturePresetsValue(row['簽名檔清單'])),
          skillMappings: normalizedSkillMappings(row['技能表單設定']), enabled: true,
          designType: /影音|影像|影片/i.test(text(row['組別'])) ? '影音' : (/平面/.test(text(row['組別'])) ? '平面' : '')
        }));
        return { ok: true, action, profiles };
      }
      if (action === 'listReels') {
        const stories = database.tables.reels.rows.map((row, index) => ({ row, index })).filter(item => activeReel(item.row)).map(item => publicReel(item.row, item.index));
        return { ok: true, action, stories, reels: stories };
      }
      if (action === 'listIssueReports') return { ok: true, action, reports: database.tables.bug_report.rows.map(issueRow).reverse() };
      // 客戶別的即時資料（預設信箱、喜愛設定等）。前台平常讀 GitHub Pages 的 db.json，存檔後要等 1～3 分鐘
      // Pages 才會更新；新增案件後的信件編輯器改用這裡即時帶入副本，剛在後台設定好的預設信箱才會立刻生效。
      // 內容與公開的 db.json 相同，不需要登入。
      if (action === 'listCustomers') return { ok: true, action, rows: database.tables['客戶別'].rows, revision: database.revision };
      // 像素辦公室的人物表單要顯示技能與「新專案找誰」。只回傳這幾個欄位，前端就不必下載整份 db.json
      //（1.5 MB）。輪值的排法跟主系統的 rotationDesignerForGroup() 一樣：同組裡「新專案輪值」最小的是下一位。
      if (action === 'pixelOfficeDesigners') {
        const rows = database.tables['設定'].rows
          .filter(row => text(row['部門']) === '設計部' && PIXEL_OFFICE_NAMES.includes(text(row['名字'])))
          .map<Row>(row => ({
            name: text(row['名字']),
            group: text(row['組別']),
            skills: text(row['技能']).split(/[,、，]/).map(skill => skill.trim()).filter(Boolean),
            rotation: Number(text(row['新專案輪值'])) || 0,
            enabled: text(row['設計師顯示']) !== 'x'
          }));
        const priority: Row = {};
        for (const group of ['平面', '影音']) {
          const ordered = rows.filter(row => row.group === group && row.enabled && Number(row.rotation) > 0)
            .sort((a, b) => Number(a.rotation) - Number(b.rotation));
          if (ordered.length) priority[group] = ordered[0].name;
        }
        return { ok: true, action, designers: rows, priority, revision: database.revision };
      }
      if (action === 'getCalMemos') { this.requireSession(session); return { ok: true, action, memos: await this.calMemos() }; }
      if (action === 'saveCalMemo') {
        const current = this.requireSession(session);
        const day = text(payload.day), body = text(payload.text).slice(0, 1000);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error('日期格式錯誤');
        if (!body) throw new Error('便條內容不能空白');
        const memos = await this.calMemos(), id = text(payload.id);
        const old = id ? memos.find(m => m.id === id) : undefined;
        if (id && !old) throw new Error('找不到這張便條');
        const next: Row = { id: old?.id || crypto.randomUUID(), day, text: body, todo: Boolean(payload.todo), done: Boolean(payload.todo) && Boolean(payload.done), by: old?.by || auditActor(current), who: old?.who || auditActor(current), x: Number.isFinite(Number(payload.x)) && payload.x !== null && payload.x !== '' ? Math.max(-0.6, Math.min(1.6, Number(payload.x))) : old?.x, y: Number.isFinite(Number(payload.y)) && payload.y !== null && payload.y !== '' ? Math.max(-0.6, Math.min(1.6, Number(payload.y))) : old?.y, at: old?.at || Date.now(), upd: Date.now() };
        const list = old ? memos.map(m => (m.id === id ? next : m)) : [...memos, next];
        if (list.length > 2000) list.splice(0, list.length - 2000);
        await this.ctx.storage.put('calMemos', list);
        return { ok: true, action, memo: next, memos: list };
      }
      if (action === 'deleteCalMemo') {
        this.requireSession(session);
        const id = text(payload.id), list = (await this.calMemos()).filter(m => m.id !== id);
        await this.ctx.storage.put('calMemos', list);
        return { ok: true, action, memos: list };
      }
      if (action === 'getDutyOverrides') { this.requireSession(session); return { ok: true, action, overrides: await this.dutyOverrides() }; }
      if (action === 'saveDutyOverride') {
        const current = this.requireSession(session);
        const month = text(payload.month), match = month.match(/^(\d{4})-(\d{2})$/);
        if (!match) throw new Error('月份格式錯誤');
        const year = Number(match[1]), month0 = Number(match[2]) - 1, target = text(payload.who);
        const nowWho = await this.dutyWho(year, month0);
        const mine = canonicalAccount(current.account);
        const allowed = [nowWho, dutyOf(year, month0)].some(name => mine === canonicalAccount(this.dutyAccount(database, name)));
        if (!allowed && !hasCapability(database, current, 'database.manage')) throw new Error('只有目前的值日生、原輪值的人或管理者可以替換');
        const overrides = await this.dutyOverrides();
        if (!target || target === dutyOf(year, month0)) delete overrides[month];
        else if (isDutyName(target)) overrides[month] = { who: target, by: auditActor(current), at: Date.now() };
        else throw new Error('找不到這位設計師');
        await this.ctx.storage.put('dutyOverrides', overrides);
        try { await this.queueAudit([{ t: new Date().toISOString(), kind: '值日替換', actor: auditActor(current), caseId: `值日生 ${month}`, from: nowWho, to: overrides[month]?.who || dutyOf(year, month0), note: overrides[month] ? '手動替換' : '恢復輪值' }]); } catch { /* 不影響替換 */ }
        return { ok: true, action, month, who: await this.dutyWho(year, month0), overrides };
      }
      if (action === 'getDutyBooking' || action === 'bookDutyMeetings') {
        const current = this.requireSession(session);
        const month = text(payload.month) || this.dutyCurrentMonthKey();
        const match = month.match(/^(\d{4})-(\d{2})$/);
        if (!match) throw new Error('月份格式錯誤');
        const year = Number(match[1]), month0 = Number(match[2]) - 1;
        const who = await this.dutyWho(year, month0);
        if (action === 'getDutyBooking') return { ok: true, action, month, who, rotationWho: dutyOf(year, month0), override: (await this.dutyOverrides())[month] || null, state: (await this.ctx.storage.get<DutyState>(`dutyBooking:${month}`)) || null };
        const dutyAccount = this.dutyAccount(database, who);
        if (canonicalAccount(current.account) !== canonicalAccount(dutyAccount) && !hasCapability(database, current, 'database.manage')) throw new Error('只有該月值日生或管理者可以預約');
        const state = await this.dutyBook(database, year, month0, auditActor(current));
        return { ok: true, action, month, who, state };
      }
      if (action === 'getNotebook' || action === 'saveNotebookItem' || action === 'deleteNotebookItem' || action === 'moveNotebookItem' || action === 'saveNotebookCategoryOrder') {
        // 記事本含共用帳號密碼：登入且是設計部／管理者才讀得到、改得了；內容只存在 Worker 的資料庫，不進公開的 GitHub。
        const who = this.requireAnyAccess(database, session, ['database.manage', 'designer.settings', 'media.manage']);
        if (action === 'saveNotebookItem') return await this.notebookSave(payload, who);
        if (action === 'deleteNotebookItem') return await this.notebookDelete(payload, who);
        if (action === 'moveNotebookItem') return this.notebookMove(payload);
        if (action === 'saveNotebookCategoryOrder') return await this.notebookSaveCategoryOrder(payload);
        return await this.notebookList();
      }
      if (action === 'getAssignments' || action === 'saveAssignment' || action === 'deleteAssignment') {
        const who = this.requireAnyAccess(database, session, ['database.manage', 'designer.settings', 'media.manage']);
        return await this.assignmentsHandle(action, payload, who);
      }
      if (action === 'pixelOfficeDiagnose') {
        this.requireAccess(database, session, 'database.manage');
        return await this.pixelOfficeDiagnose();
      }
      if (action === 'pixelOfficeAllWork') {
        // 全員上班／全員下班（同一個按鈕來回切換，payload.mode = 'work' | 'off'）：把所有設計師的狀態一次設成在座或下班，之後可以自由手動切換。休假與出國的人不動。
        // 切換之後時間規則（假日、下班、沒心跳自動下班）暫停，直到下一次切換或台北時間當天 24:00。
        const who = this.requireAccess(database, session, 'database.manage');
        const nowMs = Date.now();
        const until = Math.floor((nowMs + 8 * 3600000) / 86400000) * 86400000 - 8 * 3600000 + 86400000;// 台北時間今天 24:00
        const mode = payload.mode === 'off' ? 'off' : 'work';
        await this.ctx.storage.put('pixelAllWorkUntil', until);
        await this.ctx.storage.put('pixelForceMode', mode);
        setPixelAllWorkUntil(until);
        setPixelForceMode(mode);
        const result = this.pixelOfficeAllWork(nowMs);
        await this.queueAudit([{ t: new Date().toISOString(), kind: '欄位修改', actor: auditActor(who), caseId: '像素辦公室', field: payload.mode === 'off' ? '全員下班' : '全員上班', to: String(result.changed.length) + ' 人' }]);
        return { ok: true, action, ...result };
      }
      if (action === 'pixelOfficeScene' || action === 'pixelOfficeXmas') {
        // 元宇宙場景切換：只有後台管理者（含 Machi）能改；開著的畫面下一次讀狀態時自動重新整理套用。pixelOfficeXmas 是舊版頁面的聖誕開關
        const who = this.requireAccess(database, session, 'database.manage');
        if (action === 'pixelOfficeXmas' && typeof payload.on !== 'boolean') throw new Error('請指定開啟或關閉');
        const mode = action === 'pixelOfficeXmas' ? (payload.on ? 'xmas' : 'auto') : text(payload.mode);
        if (!PLAZA_SCENE_MODES.includes(mode)) throw new Error('沒有這個場景');
        this.setPixelOfficeScene(mode);
        await this.queueAudit([{ t: new Date().toISOString(), kind: '欄位修改', actor: auditActor(who), caseId: '像素辦公室', field: '元宇宙場景', to: { auto: '自動依日期', none: '一般', xmas: '聖誕節', nye: '跨年' }[mode] || mode }]);
        return { ok: true, action, on: mode === 'xmas', ...this.pixelOfficeSceneFields(Date.now()) };
      }
      if (action === 'pixelOfficeLeft') {
        const who = this.requireAccess(database, session, 'database.manage');
        const name = text(payload.name);
        if (!name || name.length > 40 || typeof payload.on !== 'boolean') throw new Error('請指定人員與是否離職');
        const left = this.pixelOfficeLeft().filter(item => item !== name);
        if (payload.on) left.push(name);
        const version = Math.max(Date.now(), this.pixelOfficeVersion() + 1);
        this.ctx.storage.sql.exec('INSERT INTO pixel_office_settings(key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at', 'leftPeople', JSON.stringify(left), version);
        this.pixelVersionMemo = null;
        await this.queueAudit([{ t: new Date().toISOString(), kind: '欄位修改', actor: auditActor(who), caseId: '像素辦公室', field: '離職人員', to: `${name}：${payload.on ? '離職' : '取消離職'}` }]);
        return { ok: true, action, left };
      }
      if (action === 'savePixelHours') {
        // 上下班時段設定：只有後台管理者（含 Machi）能改；enabled=false 代表整個時間規則關閉（測試用）
        const who = this.requireAccess(database, session, 'database.manage');
        const config = cleanPixelHours({ enabled: payload.enabled !== false, dayStart: payload.dayStart as number, lunchStart: payload.lunchStart as number, lunchEnd: payload.lunchEnd as number, workEnd: payload.workEnd as number, overtimeStart: payload.overtimeStart as number, meetingRooms: payload.meetingRooms !== false });
        await this.ctx.storage.put('pixelHours', config);
        setPixelHours(config);
        // 讓所有開著的畫面重新讀一次狀態（上下班時段變了，人物與桌子的亮暗、加班遮罩要跟著變）
        this.ctx.storage.sql.exec('UPDATE pixel_office_people SET updated_at = ? WHERE name = (SELECT name FROM pixel_office_people ORDER BY updated_at DESC LIMIT 1)', Math.max(Date.now(), this.pixelOfficeVersion() + 1));
        this.pixelVersionMemo = null;
        await this.queueAudit([{ t: new Date().toISOString(), kind: '欄位修改', actor: auditActor(who), caseId: '上下班時段', field: config.enabled ? '時間規則開啟' : '時間規則關閉', to: JSON.stringify(config) }]);
        return { ok: true, action, config };
      }
      if (action === 'saveHeroConfig') {
        // 首頁背景是全站共用的設定：只有後台管理者（含 Machi）能改，所有人（含未登入）都讀得到
        const who = this.requireAccess(database, session, 'database.manage');
        const color3 = /^#[0-9a-f]{6}\|#[0-9a-f]{6}\|#[0-9a-f]{6}$/;
        const withFest = /^#[0-9a-f]{6}\|#[0-9a-f]{6}\|#[0-9a-f]{6}(?:\|(?:halloween|xmas|nye|cny|valentine|duanwu|midautumn))?$/;
        const base = text(payload.base).toLowerCase(), fixed = text(payload.fixed).toLowerCase();
        const config: HeroConfig = { auto: payload.auto !== false, base: color3.test(base) ? base : '', fixed: withFest.test(fixed) ? fixed : '', frame: payload.frame !== false, updatedBy: auditActor(who), updatedAt: new Date().toISOString() };
        await this.ctx.storage.put('heroConfig', config);
        await this.queueAudit([{ t: config.updatedAt, kind: '欄位修改', actor: config.updatedBy, caseId: '首頁背景', field: config.auto ? '依節慶自動' : '固定', to: config.auto ? config.base || '預設綠' : config.fixed || '預設綠', note: '首頁背景' }]);
        return { ok: true, action, config };
      }
      if (action === 'backupNow' || action === 'restoreBackup') {
        const who = this.requireAccess(database, session, 'database.manage');
        if (action === 'backupNow') return { ok: true, action, ...(await this.runBackup(true)) };
        if (payload.confirm !== true) throw new Error('還原會覆蓋目前的記事本、專案分配與值日替換，請帶 confirm: true');
        return await this.restoreBackup(who);
      }
      if (action === 'listPermissionOverview') {
        // 權限總覽：每個帳號實際生效的頁面與功能權限（含沒有明確設定、吃角色預設的帳號），只有後台管理者讀得到
        this.requireAccess(database, session, 'database.manage');
        const seen = new Set<string>();
        const accounts: Array<{ account: string; name: string; dept: string; group: string }> = [];
        for (const row of database.tables['設定']?.rows || []) {
          const account = canonicalAccount(row['帳號']);
          if (!account || seen.has(account)) continue;
          seen.add(account);
          accounts.push({ account, name: text(row['名字']), dept: text(row['部門']), group: text(row['組別']) });
        }
        for (const row of database.tables['帳號權限']?.rows || []) {
          const account = canonicalAccount(row['帳號']);
          if (!account || seen.has(account)) continue;
          seen.add(account);
          accounts.push({ account, name: '', dept: '', group: '' });
        }
        const rows = accounts.map(item => {
          const profile = accessProfile(database, { user: item.name || item.account, account: item.account, provider: 'google', expiresAt: 0 });
          const role = text(profile.role), active = text(profile.status) !== '停用', isAdmin = role === '管理者' || item.group === '管理者';
          const settingsRow = (database.tables['設定']?.rows || []).find(r => canonicalAccount(r['帳號']) === item.account);
          const isDesigner = role === '設計師' || isAdmin || item.group === '平面' || item.group === '影音';
          const isDesignDept = isDesigner || /設計/.test(item.dept) || /設計/.test(item.group);
          const isMachi = item.name === 'Machi';
          // 新功能不在「帳號權限」表裡，這裡依前台目前的實際規則推算（唯讀，與 site.js 的判斷一致）
          const features: Record<string, boolean> = {
            calendar: active && isDesignDept,
            notes: active && (isDesigner || isMachi),
            assign: active && (isDesigner || isMachi),
            owner: active && (isAdmin || !isDesignDept),
            wall: active, links: active, outfit: active, lunch: active, plaza: active, games: active,
            assistant: active && text(settingsRow?.['小幫手']) !== '關',
            assistant_teach: active && isAdmin,
            designer_list: active && isAdmin, audit: active && isAdmin, perm_overview: active && isAdmin, backup: active && isAdmin
          };
          return { ...item, role, status: text(profile.status), pages: profile.pages, capabilities: profile.capabilities, features, explicit: Boolean(profile.explicit) };
        });
        return { ok: true, action, rows, pages: ACCESS_PAGES, capabilities: ACCESS_CAPABILITIES, featureList: PERMISSION_FEATURE_LIST };
      }
      if (action === 'listAuditLog') {
        this.requireAccess(database, session, 'database.manage');
        const file = await loadAuditFile(this.env);
        const queued = (await this.ctx.storage.get<AuditEntry[]>('auditQueue')) || [];
        const limit = Math.max(1, Math.min(2000, Number(payload.limit) || 500));
        return { ok: true, action, rows: file.rows.concat(queued).slice(-limit).reverse(), total: file.rows.length + queued.length };
      }
      if (action === 'listModificationRecords') {
        const ids = Array.isArray(payload.ids) && payload.ids.length ? new Set(payload.ids.map(text)) : null;
        const rows = database.tables['修改統計表'].rows.map<Row>((row, index) => ({ rowNumber: index + 2, ...row })).filter(row => !ids || ids.has(text(row['案件編號'])));
        return { ok: true, action, rows };
      }

      if (action === 'adminTables') {
        this.requireAccess(database, session, 'database.manage');
        const tables = Object.fromEntries(ADMIN_TABLE_ORDER.filter(name => database.tables[name]).map(name => [name, {
          headers: database.tables[name].headers, primaryKey: database.tables[name].primaryKey || '', rowCount: database.tables[name].rows.length
        }]));
        return { ok: true, action, revision: database.revision, updatedAt: database.updatedAt, source: 'cloudflare-worker-github-json', tables };
      }
      if (action === 'adminTableRows') {
        this.requireAccess(database, session, 'database.manage');
        return this.adminTableRows(database, payload);
      }
      if (action === 'backupDatabaseToSheet') {
        this.requireAccess(database, session, 'database.manage');
        return await this.backupDatabaseToSheet(database);
      }
      if (action === 'backupReplyInlineImages') {
        this.requireAccess(database, session, 'media.manage');
        // 刻意不包在 mutate() 裡：Apps Script 存完 Drive 之後會回頭呼叫本 Worker 的 addCaseDesignImages 寫入
        // 修改紀錄，那一步才需要序列化鎖；這裡如果先拿著鎖等 Apps Script，回呼會永遠排不到而卡死。
        return await this.backupReplyInlineImages(payload, database);
      }

      return await this.handleWriteAction(action, payload, context, database, session, baseUrl);
    } catch (error) {
      console.error(JSON.stringify({ event: 'api-error', action, message: error instanceof Error ? error.message : String(error) }));
      return { ok: false, action, error: error instanceof Error ? error.message : String(error) };
    }
  }

  private adminTableRows(database: DatabaseSnapshot, payload: ApiPayload): ApiResult {
    const tableName = text(payload.table);
    const table = database.tables[tableName];
    if (!table) throw new Error(`未知資料表：${tableName}`);
    const offset = Math.max(0, Number(payload.offset) || 0);
    const limit = Math.min(100000, Math.max(1, Number(payload.limit) || 100));
    const query = text(payload.q).toLocaleLowerCase();
    const sort = text(payload.sort);
    const order = text(payload.order).toLowerCase() === 'desc' ? -1 : 1;
    let filters: Row = {};
    if (payload.filters && typeof payload.filters === 'object' && !Array.isArray(payload.filters)) filters = payload.filters as Row;
    else if (text(payload.filters)) { try { const parsed = JSON.parse(text(payload.filters)); if (parsed && typeof parsed === 'object') filters = parsed; } catch { /* ignore malformed filters */ } }
    const activeFilters = Object.entries(filters).map(([header, value]) => [header, text(value)] as const).filter(([, value]) => value);
    let rows = table.rows.map<Row>((row, index) => {
      const result = { _rowNumber: index + 2, ...row } as Row;
      if (tableName === '帳號權限') {
        delete result['密碼雜湊'];
        result._credentialConfigured = Boolean(this.localPasswordHash(row['帳號']) || text(row['密碼雜湊']));
      }
      return result;
    });
    if (activeFilters.length) rows = rows.filter(row => activeFilters.every(([header, value]) => text(row[header]) === value));
    if (query) rows = rows.filter(row => Object.values(row).some(value => text(value).toLocaleLowerCase().includes(query)));
    if (sort) rows.sort((left, right) => text(left[sort]).localeCompare(text(right[sort]), 'zh-Hant', { numeric: true }) * order);
    return { ok: true, action: 'adminTableRows', table: tableName, revision: database.revision, offset, limit, total: rows.length, rows: rows.slice(offset, offset + limit) };
  }

  private async backupDatabaseToSheet(database: DatabaseSnapshot): Promise<ApiResult> {
    const table = database.tables.database;
    if (!table) throw new Error('找不到資料庫資料表');
    const headers = table.headers;
    const primaryKey = text(table.primaryKey) || '案件編號';
    const rows = table.rows.map(row => Object.fromEntries(headers.map(header => [header, row[header] ?? ''])));
    const scriptUrl = text(this.env.UPLOAD_APPS_SCRIPT_URL);
    const serviceKey = text(this.env.DATABASE_BACKUP_API_KEY);
    if (!scriptUrl || !serviceKey) throw new Error('尚未設定雲端試算表備份服務（UPLOAD_APPS_SCRIPT_URL／DATABASE_BACKUP_API_KEY）');
    let response: Response;
    try {
      response = await fetch(scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'backupDatabaseTableToSheet', serviceKey, headers, primaryKey, rows })
      });
    } catch (error) {
      throw new Error('無法連線雲端試算表備份服務：' + String((error as { message?: string })?.message || error));
    }
    let result: { success?: boolean; message?: string; matchedColumns?: number; updated?: number; appended?: number; sheetName?: string; updatedAt?: string };
    try {
      result = await response.json();
    } catch {
      throw new Error('雲端試算表備份服務回應格式錯誤');
    }
    if (!response.ok || !result.success) throw new Error(result.message || `雲端試算表備份失敗（HTTP ${response.status}）`);
    return {
      ok: true, action: 'backupDatabaseToSheet', rows: rows.length,
      matchedColumns: result.matchedColumns ?? 0, updated: result.updated ?? 0, appended: result.appended ?? 0,
      sheetName: result.sheetName || 'database', updatedAt: result.updatedAt || new Date().toISOString(),
      revision: database.revision
    };
  }

  /** 設計師回覆信裡用編輯器「上傳照片」加入的照片（NAS 路徑出問題時的替代做法）備份進修改紀錄。
   * 前端送來 base64，這裡轉給 Apps Script 既有的 uploadCaseDesignImages（跟 NAS 監控程式同一個入口、同一組
   * NAS_WATCHER_API_KEY），存進跟電腦上傳相同的 Drive 資料夾（設計師／客戶別／年度／月份／案件編號），再由
   * Apps Script 呼叫 addCaseDesignImages 寫入指定輪次。每張照片附上內容的 SHA-256 當防重鍵：同一張照片
   * 重送（例如排程後又直接寄出）會找到同一個 Drive 檔案、同一個網址，修改紀錄不會出現重複圖片。 */
  private async backupReplyInlineImages(payload: ApiPayload, database: DatabaseSnapshot): Promise<ApiResult> {
    const action = 'backupReplyInlineImages';
    const caseId = text(payload.caseId || payload.id);
    const round = Math.trunc(Number(payload.round));
    if (!caseId) throw new Error('缺少案件編號');
    if (!Number.isFinite(round) || round < 0) throw new Error('缺少修改輪次（0=初稿）');
    const caseRow = database.tables.database.rows.find(row => text(row['案件編號']) === caseId);
    if (!caseRow) throw new Error('找不到案件');
    const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
    const images = (Array.isArray(payload.images) ? payload.images : [])
      .map(item => asRow(item))
      .map(item => ({
        fileName: text(item.fileName) || '照片',
        mimeType: text(item.mimeType).toLowerCase(),
        base64: text(item.base64).replace(/^data:[^,]*,/, '').replace(/\s+/g, '')
      }))
      .filter(item => allowedTypes.has(item.mimeType) && item.base64);
    if (!images.length) return { ok: true, action, caseId, round, count: 0, imageUrls: [] };
    if (images.length > 20) throw new Error('一次最多備份 20 張照片');
    const scriptUrl = text(this.env.UPLOAD_APPS_SCRIPT_URL);
    const serviceKey = text(this.env.NAS_WATCHER_API_KEY);
    if (!scriptUrl || !serviceKey) throw new Error('尚未設定設計圖備份服務（UPLOAD_APPS_SCRIPT_URL／NAS_WATCHER_API_KEY）');
    const withDedupeKeys = await Promise.all(images.map(async image => {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(image.base64));
      const dedupeKey = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
      return { ...image, dedupeKey };
    }));
    const startMatch = text(caseRow['開始日期']).match(/(\d{4})\D+(\d{1,2})/);
    // Google 常常是「Apps Script 已經執行完、只是取回結果頁失敗」（2026-09-17 實測多數請求拿到「雲端硬碟
    // 找不到網頁」）。Apps Script 存完 Drive 後會回頭呼叫本 Worker 的 addCaseDesignImages 寫入修改紀錄，
    // 所以收到 302 的當下，這個 Durable Object 自己的資料就已經有這些圖片了：先比對送出前後這一輪每個
    // 檔名的筆數，確認寫入就直接回成功，不必等結果頁；確認不到才照舊去取結果（例如金鑰錯誤的訊息）。
    const roundFileCounts = (snapshot: DatabaseSnapshot): Map<string, number> => {
      const counts = new Map<string, number>();
      for (const row of snapshot.tables['修改統計表'].rows) {
        if (text(row['案件編號']) !== caseId || (Number(row['修改次數']) || 0) !== round) continue;
        for (const image of parseCaseDesignImages_(row)) counts.set(image.fileName, (counts.get(image.fileName) || 0) + 1);
      }
      return counts;
    };
    const baseline = roundFileCounts(database);
    const confirmRecorded = async (): Promise<ApiResult | null> => {
      const latest = (await this.snapshot()).database;
      const after = roundFileCounts(latest);
      const needed = new Map<string, number>();
      for (const image of images) needed.set(image.fileName, (needed.get(image.fileName) || 0) + 1);
      for (const [name, count] of needed) {
        if ((after.get(name) || 0) - (baseline.get(name) || 0) < count) return null;
      }
      const row = latest.tables['修改統計表'].rows.find(item => text(item['案件編號']) === caseId && (Number(item['修改次數']) || 0) === round);
      const imageUrls = row ? parseCaseDesignImages_(row).map(image => image.url).slice(-images.length) : [];
      return { ok: true, action, caseId, round, count: images.length, imageUrls, jsonRevision: latest.revision, confirmedByDatabase: true };
    };
    let response: Response;
    try {
      response = await fetch(scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        redirect: 'manual',
        body: JSON.stringify({
          action: 'uploadCaseDesignImages',
          serviceKey,
          caseId,
          round,
          designer: text(caseRow['設計負責人']),
          client: text(caseRow['客戶別']),
          year: startMatch ? startMatch[1] : '',
          month: startMatch ? startMatch[2].padStart(2, '0') : '',
          images: withDedupeKeys,
          source: 'mail-inline-upload'
        })
      });
      const location = response.headers.get('location');
      if (response.status >= 300 && response.status < 400 && location) {
        const confirmed = await confirmRecorded();
        if (confirmed) return confirmed;
        response = await fetch(location);
      }
    } catch (error) {
      throw new Error('無法連線設計圖備份服務：' + String((error as { message?: string })?.message || error));
    }
    let result: { success?: boolean; message?: string; count?: number; imageUrls?: string[]; jsonRevision?: number };
    try {
      result = await response.json();
    } catch {
      const confirmed = await confirmRecorded();
      if (confirmed) return confirmed;
      throw new Error('設計圖備份服務暫時沒有回應，請稍後在修改紀錄確認圖片是否已備份');
    }
    if (!response.ok || !result.success) throw new Error(result.message || `設計圖備份失敗（HTTP ${response.status}）`);
    const imageUrls = Array.isArray(result.imageUrls) ? result.imageUrls : [];
    return { ok: true, action, caseId, round, count: Number(result.count) || imageUrls.length, imageUrls, jsonRevision: Number(result.jsonRevision) || 0 };
  }

  /**
   * ERP 串接（規格 design-cases-api v0.1，2026-12-24）：ERP 伺服器用專用金鑰 ERP_API_KEY 打 POST /api/erp/cases，
   * 新編號建立、同編號更新；案件編號一律用 ERP 給的。沒設定 ERP_API_KEY 時整組關閉。
   * ERP 建的案件以 'ERP更新時間' 欄辨認，信件的 Message-ID 存在 'ERP信件代碼'。
   */
  async erpCases(token: string, body: ApiPayload): Promise<{ status: number; body: Row }> {
    const key = (this.env as unknown as { ERP_API_KEY?: string }).ERP_API_KEY;
    if (!key || !token || !(await secureEqual(token, key))) return { status: 401, body: { error: '金鑰錯誤' } };
    const list = body.cases;
    if (!Array.isArray(list) || !list.length || list.length > 50) return { status: 400, body: { error: 'cases 必須是 1～50 筆的陣列' } };
    let results: Row[] = [];
    const written = await this.mutate('erpCases', null, draft => {
      // mutate 遇到版本衝突會整個重跑，所以每次都從空的開始。
      results = [];
      const rotated: Record<string, string> = {};
      const touched = new Set<string>();
      for (const item of list) {
        const source = asRow(item);
        const caseNo = text(source.case_no);
        const outcome = this.erpApplyCase(draft, source, rotated, touched);
        results.push({ case_no: caseNo, ...outcome, ...(outcome.status === 'error' ? {} : { url: `https://emc-art.com/?case=${caseNo}` }) });
      }
      return { result: { ok: true, action: 'erpCases' }, changed: touched.size > 0, changedTables: [...touched] };
    });
    if (!written.ok) return { status: 503, body: { error: text(written.error) || '系統暫時無法寫入' } };
    this.erpNotifiedTable();
    for (const item of results) {
      if (item.status !== 'created') continue;
      this.ctx.storage.sql.exec('INSERT OR REPLACE INTO erp_notified(case_id, state) VALUES (?, ?)', text(item.case_no), `未開始|0||${text(asRow(item.designer).name)}`);
    }
    return { status: 200, body: { results } };
  }

  private erpNotifiedTable(): void {
    this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS erp_notified (case_id TEXT PRIMARY KEY, state TEXT NOT NULL)');
  }

  /** ERP 用的輪值名單：沒有公司信箱的帳號（例如設計測試組）收不到 ERP 的信，不列入。 */
  private erpRotationRows(database: DatabaseSnapshot, type: string): Row[] {
    return designerRowsForGroup(database, type).filter(row => text(row['帳號']).includes('@'));
  }

  /** ERP 查詢平面、影音目前輪到誰（只讀）。 */
  async erpRotation(token: string): Promise<{ status: number; body: Row }> {
    const key = (this.env as unknown as { ERP_API_KEY?: string }).ERP_API_KEY;
    if (!key || !token || !(await secureEqual(token, key))) return { status: 401, body: { error: '金鑰錯誤' } };
    const { database } = await this.snapshot();
    const rotation = Object.fromEntries(['平面', '影音'].map(type => {
      const order = this.erpRotationRows(database, type).map(row => ({ name: text(row['名字']), email: text(row['帳號']) }));
      return [type, { next: order[0] || null, order }];
    }));
    return { status: 200, body: { rotation } };
  }

  /** 處理一筆 ERP 案件。先驗證完才動 draft，單筆失敗不會留下半套資料。 */
  private erpApplyCase(draft: DatabaseSnapshot, source: Row, rotated: Record<string, string>, touched: Set<string>): Row {
    const fail = (code: string, message: string): Row => ({ status: 'error', error: { code, message } });
    const caseNo = text(source.case_no);
    const stamp = Date.parse(text(source.updated_at));
    const owner = asRow(source.owner);
    const quantity = Number(source.quantity);
    const isDate = (value: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(text(value)) && !Number.isNaN(Date.parse(text(value)));
    const bad: string[] = [];
    if (!/^\d{8}$/.test(caseNo)) bad.push('case_no 必須是 8 碼數字');
    if (Number.isNaN(stamp)) bad.push('updated_at 格式錯誤');
    const client = text(source.client), project = text(source.project_name);
    if (!client || client.length > 40) bad.push('client（品牌）必填且不超過 40 字');
    if (!project) bad.push('project_name 必填');
    if (!text(owner.name) && !text(owner.email)) bad.push('owner 必填');
    if (!Number.isInteger(quantity) || quantity < 1) bad.push('quantity 必須是 1 以上的整數');
    if (!isDate(source.start_date) || !isDate(source.end_date)) bad.push('start_date、end_date 必須是 YYYY-MM-DD');
    const dueTime = text(source.due_time);
    if (dueTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(dueTime)) bad.push('due_time 必須是 HH:mm');
    if (typeof source.new_project !== 'boolean') bad.push('new_project 必須是 true 或 false');
    const messageId = text(source.mail_message_id);
    if (messageId && !/^<[^<>\s]+@[^<>\s]+>$/.test(messageId)) bad.push('mail_message_id 必須是含角括號的 Message-ID');
    if (bad.length) return fail('INVALID_FIELD', bad.join('；'));

    const rows = draft.tables.database.rows;
    const index = rows.findIndex(row => text(row['案件編號']) === caseNo);
    const previous = index >= 0 ? rows[index]! : null;
    if (previous && !text(previous['ERP更新時間'])) return fail('INVALID_FIELD', `編號 ${caseNo} 已被設計系統原有案件使用，請換一個編號`);

    const settings = draft.tables['設定'].rows;
    const byEmail = (email: unknown) => canonicalAccount(email) ? settings.find(row => canonicalAccount(row['帳號']) === canonicalAccount(email)) : undefined;
    const designerView = (name: unknown) => {
      const profile = settings.find(row => text(row['名字']) === text(name));
      return { name: text(name), email: text(profile?.['帳號']) };
    };
    if (previous && stamp < Date.parse(text(previous['ERP更新時間']))) return { status: 'ignored', designer: designerView(previous['設計負責人']) };

    const stage = text(source.stage);
    const stages = new Set(weightRules(draft).filter(rule => text(rule['狀態']) !== '下架').map(rule => text(rule['階段'])));
    if (!stages.has(stage)) return fail('INVALID_STAGE', `沒有「${stage}」這個階段，可用：${[...stages].join('、')}`);

    let designer = '', type = '';
    if (!previous) {
      if (source.new_project) {
        type = text(source.design_type);
        if (type !== '平面' && type !== '影音') return fail('INVALID_FIELD', '新專案的 design_type 必須是「平面」或「影音」');
        const group = this.erpRotationRows(draft, type);
        if (!group.length) return fail('NO_ROTATION', `${type}輪值表沒有可指定的設計師`);
        // PM 指定設計師：必須在該種類的輪值表內。
        if (text(source.designer_email)) {
          const profile = byEmail(source.designer_email);
          if (!profile || !group.includes(profile)) return fail('DESIGNER_NOT_FOUND', `${type}輪值表裡找不到 ${text(source.designer_email)}，請確認公司信箱與設計種類`);
          designer = text(profile['名字']);
        }
      } else {
        const profile = byEmail(source.designer_email);
        if (!profile || !isDesignerSettingsRow(profile)) return fail('DESIGNER_NOT_FOUND', `找不到設計師 ${text(source.designer_email)}，請確認公司信箱`);
        designer = text(profile['名字']);
        type = text(profile['組別']);
      }
    }

    // 以上全部通過才開始寫入。
    const refs = asRow(source.refs);
    const ref = (name: string) => asRow(refs[name]);
    const otherNote = [text(ref('other').note), text(source.note)].filter(Boolean).join('\n');
    const fields: Row = {
      '客戶別': client, '專案名稱': project, '專案負責人': text(byEmail(owner.email)?.['名字']) || text(owner.name) || text(owner.email),
      '階段': stage, '數量': String(quantity), '開始日期': text(source.start_date), '結束日期': text(source.end_date), '收稿時間': dueTime,
      '使用平台': (Array.isArray(source.platforms) ? source.platforms : []).map(text).filter(Boolean).join(', '),
      '設計簡報說明': text(ref('brief').note), '設計簡報連結': text(ref('brief').url),
      '客戶素材說明': text(ref('asset').note), '客戶素材連結': text(ref('asset').url),
      '參考範例說明': text(ref('reference').note), '參考範例連結': text(ref('reference').url),
      '其他說明': otherNote, '其他連結': text(ref('other').url),
      'ERP更新時間': new Date(stamp).toISOString()
    };
    if (messageId) fields['ERP信件代碼'] = messageId;
    // ERP 的「專案編號-名稱」，只在後台顯示；沒帶就保留原值。
    if (text(source.erp_project)) fields['專案編號-名稱'] = text(source.erp_project);

    const customers = draft.tables['客戶別'];
    if (!customers.rows.some(row => text(row['客戶別']) === client)) {
      const defaults = newCustomerDefaults(draft, null);
      customers.rows.push({
        '客戶別': client, '排序': '', '專案負責人': JSON.stringify(defaults.ownerRules), '設計負責人': '[]',
        '部門組別': JSON.stringify(defaults.visibleUnits), '預設信箱': JSON.stringify(DEFAULT_CUSTOMER_CC_EMAILS),
        '更新時間': nowTaipei(), '更新者': 'ERP'
      });
      touched.add('客戶別');
    }

    if (!previous) {
      if (source.new_project) {
        // 同一批、同種類且指定對象相同的新專案只前進一次輪值。
        const slot = `${type}|${designer}`;
        if (rotated[slot]) designer = rotated[slot]!;
        else {
          const entry: Row = { type, client, project, owner: fields['專案負責人'], stage, qty: quantity, start: fields['開始日期'], end: fields['結束日期'], replacement: designer || text(this.erpRotationRows(draft, type)[0]?.['名字']), reason: 'ERP 指定' };
          for (const table of this.applyRotation(draft, entry)) touched.add(table);
          designer = rotated[slot] = text(entry.designer);
        }
        fields['新專案'] = 'v';
      }
      Object.assign(fields, { '案件編號': caseNo, '設計負責人': designer, '設計種類': type, '狀態': '未開始', '填單時間': nowTaipei().slice(0, 10).replace(/\//g, '-') });
    }
    if (source.cancelled === true && text(previous?.['狀態']) !== '已完成') fields['狀態'] = '暫停中';

    const row = toSheetRow(fields, previous || {}, weightRules(draft));
    const designerName = text(row['設計負責人']);
    if (!previous || JSON.stringify(row) !== JSON.stringify(previous)) {
      syncSupplementLinks(draft, row, '');
      if (previous) rows[index] = row; else rows.push(row);
      touched.add('database');
      touched.add('補充資料連結');
    }
    return { status: previous ? 'updated' : 'created', designer: designerView(designerName) };
  }

  /** ERP 寄出的信：用設計師自己的 Gmail 依 Message-ID 找到信件串並綁到案件上，之後沿用原本的「回信」。 */
  private async erpBindThreads(): Promise<number> {
    const { database } = await this.snapshot();
    // 新的案件先找；一次最多 20 筆，避免排程超時。
    const pending = database.tables.database.rows.filter(row => text(row['ERP信件代碼']) && !text(row['Gmail信件串ID']) && text(row['狀態']) !== '已完成').reverse().slice(0, 20);
    let bound = 0;
    for (const row of pending) {
      const caseId = text(row['案件編號']);
      const account = canonicalAccount(settingsRow(database, row['設計負責人'])?.['帳號']);
      if (!account || !this.getGmailTokens(account)) continue;
      try {
        const threadId = await findOwnMailboxThreadId(await this.getValidGmailAccessToken(account), text(row['ERP信件代碼']));
        if (!threadId) continue;
        await this.mutate('erpBindThread', null, draft => {
          const target = draft.tables.database.rows.find(item => text(item['案件編號']) === caseId);
          if (!target || text(target['Gmail信件串ID'])) return { result: { ok: true, action: 'erpBindThread' }, changed: false };
          target['Gmail信件串ID'] = threadId;
          target['Gmail寄件帳號'] = account;
          return { result: { ok: true, action: 'erpBindThread' }, changedTables: ['database'] };
        });
        bound += 1;
      } catch (error) { console.warn('erpBindThread failed', caseId, error); }
    }
    return bound;
  }

  /** 每分鐘排程：補綁信件串；有設定 ERP_WEBHOOK_URL 時，把狀態／修改輪次有變動的 ERP 案件通知出去（沒收到 2xx 下一分鐘重送）。 */
  async runErpSync(): Promise<{ bound: number; sent: number; failed: number }> {
    const done = { bound: 0, sent: 0, failed: 0 };
    const env = this.env as unknown as { ERP_API_KEY?: string; ERP_WEBHOOK_URL?: string };
    if (this.env.MAINTENANCE_MODE === 'on' || !env.ERP_API_KEY) return done;
    done.bound = await this.erpBindThreads();
    if (!env.ERP_WEBHOOK_URL) return done;
    this.erpNotifiedTable();
    const notified = new Map(this.ctx.storage.sql.exec<{ case_id: string; state: string }>('SELECT * FROM erp_notified').toArray().map(item => [item.case_id, item.state]));
    const { database } = await this.snapshot();
    // 2026-12-28 整批匯入 ERP 的舊案件（當時各月最後一號以內）：第一次只記下目前狀態、不送出，之後有變動才通知
    const imported = (row: Row) => { const id = text(row['案件編號']); return !text(row['ERP更新時間']) && [['26100001', '26100212'], ['26110001', '26110215'], ['26120001', '26120215']].some(([from, to]) => id >= from && id <= to); };
    for (const row of database.tables.database.rows.filter(item => text(item['ERP更新時間']) || imported(item))) {
      const caseId = text(row['案件編號']);
      const rounds = database.tables['修改統計表'].rows.filter(item => text(item['案件編號']) === caseId && (Number(item['修改次數']) || 0) > 0).length;
      const score = Number(row['加權']) > 0 ? Number(row['加權']) : null;
      const designer = { name: text(row['設計負責人']), email: text(settingsRow(database, row['設計負責人'])?.['帳號']) };
      const state = `${text(row['狀態'])}|${rounds}|${score ?? ''}|${designer.name}`;
      const before = notified.get(caseId) || '未開始|0||';
      if (imported(row) && !notified.has(caseId)) { this.ctx.storage.sql.exec('INSERT OR REPLACE INTO erp_notified(case_id, state) VALUES (?, ?)', caseId, state); continue; }
      if (state === before || done.sent + done.failed >= 20) continue;
      const body = JSON.stringify({ event: 'case.updated', sentAt: new Date().toISOString(), case_no: caseId, status: text(row['狀態']), previous_status: before.split('|')[0], revision_rounds: rounds, score, designer });
      const hmac = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.ERP_API_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const signature = [...new Uint8Array(await crypto.subtle.sign('HMAC', hmac, new TextEncoder().encode(body)))].map(byte => byte.toString(16).padStart(2, '0')).join('');
      let ok = false;
      try {
        ok = (await fetch(env.ERP_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Signature': `sha256=${signature}` }, body, signal: AbortSignal.timeout(10_000) }).then(res => { console.log('erp notify', caseId, text(row['狀態']), res.status); return res; })).ok;
      } catch (error) { console.log('erp notify', caseId, 'failed', String(error)); /* 下一分鐘重送 */ }
      if (ok) { this.ctx.storage.sql.exec('INSERT OR REPLACE INTO erp_notified(case_id, state) VALUES (?, ?)', caseId, state); done.sent += 1; }
      else done.failed += 1;
    }
    return done;
  }

  private async handleWriteAction(
    action: string,
    payload: ApiPayload,
    context: RequestContext,
    database: DatabaseSnapshot,
    session: SessionRecord | null,
    baseUrl: string
  ): Promise<ApiResult> {
    if (action === 'saveUserSettings') {
      const current = this.requireAccess(database, session, 'profile.edit');
      const account = canonicalAccount(payload.account || current.account);
      if (account !== canonicalAccount(current.account) && !hasCapability(database, current, 'database.manage')) throw new Error('不可修改其他帳號的個人設定');
      return this.mutate(action, current, draft => {
        const row = settingsRow(draft, account || current.user);
        if (!row) throw new Error('找不到個人設定資料');
        const before = JSON.stringify(row);
        const incoming = { ...asRow(payload.settings) };
        // 設計師的頭像與顯示名由管理者統一設定（像素辦公室與案件頭像都連動這兩欄），非管理者的設計師帳號即使送了也一律忽略。
        if (isDesignerSettingsRow(row) && !hasCapability(database, current, 'database.manage')) {
          for (const key of ['avatar', '頭像連結', 'displayName', '顯示名']) delete incoming[key];
        }
        updateSettingsRow(row, incoming);
        const result = { ok: true, action, account, settings: settingsResponse(row) };
        // 設定內容完全沒變（例如重新整理時送出一樣的篩選條件）就不提交到 GitHub——每一次提交都會觸發網站
        // 重新部署與歷史資料庫對齊流程，沒有實際變動的提交只會拖慢大家讀取前台。
        if (JSON.stringify(row) === before) return { result, changed: false };
        return { result, changedTables: ['設定'] };
      });
    }
    if (action === 'saveDesignerProfiles') {
      const current = this.requireAnyAccess(database, session, ['designer.settings', 'media.manage']);
      return this.mutate(action, current, draft => {
        for (const profile of asRows(payload.profiles)) {
          const row = draft.tables['設定'].rows.find(item => text(item['名字']) === text(profile.name));
          if (!row) continue;
          if ('avatar' in profile) row['頭像連結'] = text(profile.avatar);
          if ('poster' in profile) row['頭像大圖連結'] = text(profile.poster);
          if ('musicUrl' in profile) row['分享音樂'] = text(profile.musicUrl);
          if ('musicStartAt' in profile) row['音樂起始秒數'] = String(Math.max(0, Number(profile.musicStartAt) || 0));
          if ('skills' in profile) row['技能'] = (Array.isArray(profile.skills) ? profile.skills.map(text) : splitNames(profile.skills)).join(' , ');
          if ('quote' in profile) row['對話框'] = text(profile.quote);
          if ('replyTemplates' in profile) {
            const templates = normalizedReplyTemplates(profile.replyTemplates);
            row['回信範本設定'] = JSON.stringify(templates);
            row['預設回信範本'] = normalizedReplyTemplateDefault(profile.replyTemplateDefault, templates);
          }
          // 簽名檔跟個人設定共用同一組欄位（簽名檔清單／預設簽名檔），走同一套正規化，長度與筆數上限一致。
          if ('signaturePresets' in profile) {
            const presets = normalizeSignaturePresetsValue(profile.signaturePresets);
            row['簽名檔清單'] = JSON.stringify(presets);
            row['預設簽名檔'] = normalizeSignaturePresetDefaultValue(profile.signaturePresetDefault, presets);
          }
        }
        return { result: { ok: true, action }, changedTables: ['設定'] };
      });
    }
    if (action === 'toggleReelReaction') {
      const current = this.requireAccess(database, session, 'reel.interact');
      return this.mutate(action, current, draft => {
        const index = findReelIndex(draft.tables.reels.rows, payload);
        if (index < 0) throw new Error('找不到限時動態');
        const row = draft.tables.reels.rows[index];
        const reaction = text(payload.reaction || payload.type).toLowerCase();
        const userName = text(current.user || current.account.split('@')[0]);
        const likes = splitNames(row['按讚']), dislikes = splitNames(row['倒讚']);
        const target = reaction === 'dislike' ? dislikes : likes, other = reaction === 'dislike' ? likes : dislikes;
        const targetIndex = target.indexOf(userName);
        if (targetIndex >= 0) target.splice(targetIndex, 1); else target.push(userName);
        const otherIndex = other.indexOf(userName); if (otherIndex >= 0) other.splice(otherIndex, 1);
        row['按讚'] = unique(likes).join(' , '); row['倒讚'] = unique(dislikes).join(' , ');
        return { result: { ok: true, action, story: publicReel(row, index) }, changedTables: ['reels'] };
      });
    }
    if (action === 'addReelComment') {
      const current = this.requireAccess(database, session, 'reel.interact');
      const commentText = text(payload.comment || payload.text);
      if (!commentText || commentText.length > 300) throw new Error('留言必須為 1–300 字');
      return this.mutate(action, current, draft => {
        const index = findReelIndex(draft.tables.reels.rows, payload);
        if (index < 0) throw new Error('找不到限時動態');
        const row = draft.tables.reels.rows[index];
        const userRow = settingsRow(draft, current.account || current.user);
        const comments = parseCommentList(row['留言']);
        comments.push({ id: crypto.randomUUID(), name: current.user, account: current.account, avatar: text(userRow?.['頭像連結']), text: commentText, createdAt: new Date().toISOString() });
        row['留言'] = JSON.stringify(comments);
        return { result: { ok: true, action, story: publicReel(row, index) }, changedTables: ['reels'] };
      });
    }
    if (action === 'markReelViewed') {
      // 被動記錄「已讀」，前台在限動實際顯示給使用者看的那一刻呼叫，不是選單載入就算——
      // 失敗不該打斷瀏覽體驗，前端會靜默吞掉錯誤，這裡也不用額外做特殊處理。
      const current = this.requireAccess(database, session, 'reel.interact');
      return this.mutate(action, current, draft => {
        const index = findReelIndex(draft.tables.reels.rows, payload);
        if (index < 0) throw new Error('找不到限時動態');
        const row = draft.tables.reels.rows[index];
        const userName = text(current.user || current.account.split('@')[0]);
        const viewers = splitNames(row['已讀']);
        // 同一個人重複瀏覽不重複計算，也不需要真的寫入 GitHub——直接短路回傳，
        // 避免每次重新打開同一則限動都產生一次沒有意義的 commit。
        if (viewers.includes(userName)) return { result: { ok: true, action, story: publicReel(row, index) }, changed: false };
        viewers.push(userName);
        row['已讀'] = unique(viewers).join(' , ');
        return { result: { ok: true, action, story: publicReel(row, index) }, changedTables: ['reels'] };
      });
    }
    if (action === 'upsertDesignerStories') {
      const current = this.requireAccess(database, session, 'media.manage');
      const name = text(payload.name || payload.designer);
      if (!database.tables['設定'].rows.some(row => isDesignerSettingsRow(row) && text(row['名字']) === name)) throw new Error('找不到設計師');
      const fileIds = Array.isArray(payload.fileIds) ? payload.fileIds.map(text) : [];
      const imageUrls = Array.isArray(payload.imageUrls) ? payload.imageUrls.map(text) : [];
      const expiresAtMs = Math.max(0, Number(payload.expiresAt) || 0);
      if (!imageUrls.length || imageUrls.some(url => !isHttpUrl(url))) throw new Error('沒有可同步的限時動態');
      return this.mutate(action, current, draft => {
        const rows = draft.tables.reels.rows;
        const synced = imageUrls.map((url, index) => {
          const fileId = fileIds[index] || reelFileId(url);
          let row = rows.find(item => (fileId && reelFileId(item['限時動態連結']) === fileId) || text(item['限時動態連結']) === url);
          if (!row) { row = {}; rows.push(row); }
          Object.assign(row, {
            '名字': name,
            '限時動態連結': url,
            '保留期限': expiresAtMs ? '24小時' : '永久',
            '到期時間': expiresAtMs ? new Date(expiresAtMs).toISOString() : '',
            '按讚': row['按讚'] || '',
            '倒讚': row['倒讚'] || '',
            '留言': row['留言'] || '[]',
            // 重新設定成限時動態，等同重新上架——即使這張圖之前被下架／已過期。
            '狀態': ''
          });
          return publicReel(row, rows.indexOf(row));
        });
        return { result: { ok: true, action, designer: name, count: synced.length, reels: synced }, changedTables: ['reels'] };
      });
    }
    if (action === 'deleteDesignerStories') {
      const current = this.requireAccess(database, session, 'media.manage');
      const name = text(payload.name || payload.designer);
      const ids = new Set((Array.isArray(payload.fileIds) ? payload.fileIds : []).map(text).filter(Boolean));
      if (!name || !ids.size) throw new Error('缺少設計師或限時動態檔案');
      return this.mutate(action, current, draft => {
        // 「取消限時動態設定」改成下架（保留資料列、留言與按讚／倒讚紀錄，
        // 可透過重新設定限時動態或後台重新上架），不再整列刪除。
        let hidden = 0;
        draft.tables.reels.rows.forEach(row => {
          if (text(row['名字']) === name && ids.has(reelFileId(row['限時動態連結']))) { row['狀態'] = '下架'; hidden += 1; }
        });
        return { result: { ok: true, action, designer: name, deleted: hidden }, changedTables: ['reels'] };
      });
    }
    if (action === 'deleteDesignerMediaFiles') {
      const current = this.requireAccess(database, session, 'media.manage');
      const name = text(payload.name || payload.designer);
      const ids = new Set((Array.isArray(payload.fileIds) ? payload.fileIds : []).map(text).filter(Boolean));
      if (!name || !ids.size) throw new Error('缺少設計師或圖片檔案');
      return this.mutate(action, current, draft => {
        const profile = draft.tables['設定'].rows.find(row => text(row['名字']) === name);
        if (!profile) throw new Error('找不到設計師設定');
        const cleared: string[] = [];
        const mediaFields: Array<[string, string]> = [
          ['avatar', '頭像連結'],
          ['poster', '頭像大圖連結']
        ];
        for (const [kind, header] of mediaFields) {
          const value = text(profile[header]);
          if (value && [...ids].some(id => value.includes(id))) {
            profile[header] = '';
            cleared.push(kind);
          }
        }
        // 刪除圖片本身（連同 Drive 檔案一併丟到垃圾桶，Code.gs 已經處理）時，
        // 對應的限時動態資料列一樣改成下架，不整列刪除——留言與按讚／倒讚
        // 紀錄仍會保留在後台，只是圖片本身已經不在、無法重新上架。
        let deletedStories = 0;
        draft.tables.reels.rows.forEach(row => {
          if (text(row['名字']) === name && ids.has(reelFileId(row['限時動態連結']))) { row['狀態'] = '下架'; deletedStories += 1; }
        });
        const changedTables = [
          ...(cleared.length ? ['設定'] : []),
          ...(deletedStories ? ['reels'] : [])
        ];
        return {
          result: { ok: true, action, designer: name, fileIds: [...ids], cleared, deletedStories },
          changed: changedTables.length > 0,
          changedTables
        };
      });
    }
    if (action === 'deleteShortLinks') {
      const current = this.requireSession(session);
      const me = canonicalAccount(current.account || current.user);
      const codes = [...new Set((Array.isArray(payload.codes) ? payload.codes as unknown[] : []).map(text).filter(Boolean))];
      if (!codes.length) throw new Error('請先選取要刪除的短網址');
      if (codes.length > 500) throw new Error('一次最多刪除 500 筆');
      const result = await this.mutate(action, current, draft => {
        const rows = draft.tables['短連結'].rows;
        const manager = isManager(draft, current);
        const deleted: string[] = [], skipped: string[] = [];
        for (const code of codes) {
          const index = rows.findIndex(row => text(row['短碼']).toLowerCase() === code.toLowerCase());
          if (index < 0) { deleted.push(code); continue; }   // 已經不存在視同刪除成功
          if (!manager && canonicalAccount(rows[index]['建立者帳號']) !== me) { skipped.push(code); continue; }
          deleted.push(text(rows[index]['短碼']));
          rows.splice(index, 1);
        }
        return { result: { ok: true, action, deleted, skipped }, changed: deleted.length > 0, changedTables: deleted.length ? ['短連結'] : [] };
      });
      if (result.ok) for (const code of (result.deleted as string[]) || []) { this.ctx.storage.sql.exec('DELETE FROM short_link_clicks WHERE code = ?', code.toLowerCase()); this.ctx.storage.sql.exec('DELETE FROM short_link_visitors WHERE code = ?', code.toLowerCase()); }
      return result;
    }
    if (action === 'createShortLinksBatch') {
      const current = this.requireSession(session);
      const me = canonicalAccount(current.account || current.user);
      const items = Array.isArray(payload.items) ? payload.items as Array<Record<string, unknown>> : [];
      if (!items.length) throw new Error('請貼上至少一個網址');
      if (items.length > 200) throw new Error('一次最多 200 筆，請分批貼上');
      const project = text(payload.project).slice(0, 60), visibility = normalizeShortVisibility(payload.visibility), utm = shortUtm(payload);
      return this.mutate(action, current, draft => {
        const rows = draft.tables['短連結'].rows;
        const used = new Set(rows.map(row => text(row['短碼']).toLowerCase()));
        const time = nowTaipei();
        const created: Row[] = [], failed: Array<{ index: number; url: string; error: string }> = [];
        items.forEach((item, index) => {
          const url = text(item?.url);
          try {
            if (!isHttpUrl(url)) throw new Error('網址必須以 http:// 或 https:// 開頭');
            const wanted = text(item?.code);
            const code = wanted ? normalizeShortCode(wanted) : generateShortCode(used);
            if (used.has(code.toLowerCase())) throw new Error(`短碼「${code}」已經被使用`);
            used.add(code.toLowerCase());
            const row: Row = { '短碼': code, '原始網址': url, '名稱': text(item?.name).slice(0, 60), '專案': project, '可見範圍': visibility, 'UTM來源': utm.source, 'UTM媒介': utm.medium, 'UTM活動': utm.campaign, '建立者帳號': me, '建立者': text(current.user || me), '建立時間': time, '更新時間': time };
            rows.push(row);
            created.push({ code, url, name: text(row['名稱']), project, visibility, utmSource: utm.source, utmMedium: utm.medium, utmCampaign: utm.campaign, clicks: 0, owner: text(row['建立者']), createdAt: time, updatedAt: time, canEdit: true });
          } catch (error) {
            failed.push({ index, url, error: error instanceof Error ? error.message : String(error) });
          }
        });
        return { result: { ok: true, action, created, failed }, changed: created.length > 0, changedTables: created.length ? ['短連結'] : [] };
      });
    }
    if (action === 'createShortLink' || action === 'updateShortLink' || action === 'deleteShortLink') {
      const current = this.requireSession(session);
      const me = canonicalAccount(current.account || current.user);
      const oldCode = text(payload.code).toLowerCase();
      const result = await this.mutate(action, current, draft => {
        const rows = draft.tables['短連結'].rows;
        const find = (code: string) => rows.findIndex(row => text(row['短碼']).toLowerCase() === code.normalize('NFC').toLowerCase());
        const toLink = (row: Row) => ({ code: text(row['短碼']), url: text(row['原始網址']), name: text(row['名稱']), project: text(row['專案']), visibility: normalizeShortVisibility(row['可見範圍']), utmSource: text(row['UTM來源']), utmMedium: text(row['UTM媒介']), utmCampaign: text(row['UTM活動']), clicks: Number(this.ctx.storage.sql.exec<{ clicks: number }>('SELECT clicks FROM short_link_clicks WHERE code = ?', text(row['短碼']).toLowerCase()).toArray()[0]?.clicks || 0), uniqueClicks: Number(this.ctx.storage.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM short_link_visitors WHERE code = ?', text(row['短碼']).toLowerCase()).toArray()[0]?.n || 0), owner: text(row['建立者']), createdAt: text(row['建立時間']), updatedAt: text(row['更新時間']), canEdit: true });
        const time = nowTaipei();
        if (action === 'createShortLink') {
          const url = text(payload.url);
          if (!isHttpUrl(url)) throw new Error('請輸入以 http:// 或 https:// 開頭的完整網址');
          const wanted = text(payload.code);
          const code = wanted ? normalizeShortCode(wanted) : generateShortCode(new Set(rows.map(row => text(row['短碼']).toLowerCase())));
          if (find(code) >= 0) throw new Error(`短碼「${code}」已經被使用，請換一個`);
          const row: Row = { '短碼': code, '原始網址': url, '名稱': text(payload.name).slice(0, 60), '專案': text(payload.project).slice(0, 60), '可見範圍': normalizeShortVisibility(payload.visibility), 'UTM來源': shortUtm(payload).source, 'UTM媒介': shortUtm(payload).medium, 'UTM活動': shortUtm(payload).campaign, '建立者帳號': me, '建立者': text(current.user || me), '建立時間': time, '更新時間': time };
          rows.push(row);
          return { result: { ok: true, action, link: toLink(row) }, changedTables: ['短連結'] };
        }
        const index = find(text(payload.code));
        if (index < 0) throw new Error('找不到這個短連結');
        const row = rows[index];
        if (!isManager(draft, current) && canonicalAccount(row['建立者帳號']) !== me) throw new Error('只有建立者或管理者可以修改這個短連結');
        if (action === 'deleteShortLink') {
          rows.splice(index, 1);
          return { result: { ok: true, action, code: text(payload.code) }, changedTables: ['短連結'] };
        }
        if (payload.url !== undefined) {
          const url = text(payload.url);
          if (!isHttpUrl(url)) throw new Error('請輸入以 http:// 或 https:// 開頭的完整網址');
          row['原始網址'] = url;
        }
        if (payload.name !== undefined) row['名稱'] = text(payload.name).slice(0, 60);
        if (payload.project !== undefined) row['專案'] = text(payload.project).slice(0, 60);
        if (payload.visibility !== undefined) row['可見範圍'] = normalizeShortVisibility(payload.visibility);
        if (payload.utmSource !== undefined || payload.utmMedium !== undefined || payload.utmCampaign !== undefined) {
          const utm = shortUtm(payload);
          row['UTM來源'] = utm.source; row['UTM媒介'] = utm.medium; row['UTM活動'] = utm.campaign;
        }
        if (payload.newCode !== undefined && text(payload.newCode) && text(payload.newCode) !== text(row['短碼'])) {
          const next = normalizeShortCode(payload.newCode);
          const clash = find(next);
          if (clash >= 0 && clash !== index) throw new Error(`短碼「${next}」已經被使用，請換一個`);
          row['短碼'] = next;
        }
        row['更新時間'] = time;
        return { result: { ok: true, action, link: toLink(row) }, changedTables: ['短連結'] };
      });
      // 點擊數跟著短碼走：改短碼就搬過去，刪除就清掉。
      if (result.ok) {
        if (action === 'deleteShortLink') { this.ctx.storage.sql.exec('DELETE FROM short_link_clicks WHERE code = ?', oldCode); this.ctx.storage.sql.exec('DELETE FROM short_link_visitors WHERE code = ?', oldCode); }
        else if (action === 'updateShortLink') {
          const next = text((result.link as Row | undefined)?.code).toLowerCase();
          if (next && next !== oldCode) {
            this.ctx.storage.sql.exec('DELETE FROM short_link_clicks WHERE code = ?', next);
            this.ctx.storage.sql.exec('DELETE FROM short_link_visitors WHERE code = ?', next);
            this.ctx.storage.sql.exec('UPDATE short_link_visitors SET code = ? WHERE code = ?', next, oldCode);
            this.ctx.storage.sql.exec('UPDATE short_link_clicks SET code = ? WHERE code = ?', next, oldCode);
          }
        }
      }
      return result;
    }
    if (action === 'reportIssue') {
      this.requireAccess(database, session, 'issue.report');
      const report = asRow(payload.report || payload.row || payload.data || payload);
      const content = text(report.content || report['內容']), suggestion = text(report.suggestion || report['修改建議']);
      if (!content || content.length > 300 || suggestion.length > 300) throw new Error('問題內容必填，內容與修改建議不得超過 300 字');
      return this.mutate(action, session, draft => {
        const time = nowTaipei();
        const row = Object.fromEntries(TABLE_SCHEMAS.bug_report.headers.map((header: string) => [header, ''])) as Row;
        Object.assign(row, { '姓名': text(session?.user || report.name || report['姓名'] || report.reporter || '未登入'), '時間': time, '內容': content, '修改建議': suggestion, '狀態': '回報中', '狀態更改時間': time, '回報中': time });
        draft.tables.bug_report.rows.push(row);
        return { result: { ok: true, action, rowNumber: draft.tables.bug_report.rows.length + 1, row: issueRow(row, draft.tables.bug_report.rows.length - 1) }, changedTables: ['bug_report'] };
      });
    }
    if (action === 'updateIssueReportStatus') {
      const current = this.requireAccess(database, session, 'issue.manage');
      const rowNumber = Number(payload.rowNumber || payload.id), status = text(payload.status);
      if (!Number.isInteger(rowNumber) || rowNumber < 2 || !ISSUE_STATUSES.includes(status)) throw new Error('回報狀態或列號不正確');
      return this.mutate(action, current, draft => {
        const row = draft.tables.bug_report.rows[rowNumber - 2];
        if (!row) throw new Error('找不到要更新的回報');
        const time = nowTaipei(); row['狀態'] = status; row['狀態更改時間'] = time; row[status] = time;
        return { result: { ok: true, action, rowNumber, row: issueRow(row, rowNumber - 2) }, changedTables: ['bug_report'] };
      });
    }
    if (action === 'replyIssueReport') {
      const current = this.requireAccess(database, session, 'issue.manage');
      const rowNumber = Number(payload.rowNumber || payload.id), reply = text(payload.reply);
      if (!Number.isInteger(rowNumber) || rowNumber < 2 || reply.length > 500) throw new Error('回覆列號不正確或超過 500 字');
      return this.mutate(action, current, draft => {
        const row = draft.tables.bug_report.rows[rowNumber - 2];
        if (!row) throw new Error('找不到要回覆的回報');
        row['管理者回覆'] = reply; row['回覆時間'] = reply ? nowTaipei() : '';
        return { result: { ok: true, action, rowNumber, row: issueRow(row, rowNumber - 2) }, changedTables: ['bug_report'] };
      });
    }
    if (action === 'addModificationRecord') {
      const record = asRow(payload.record || payload.row || payload.data || payload);
      if (session) this.requireAccess(database, session, 'modification.create');
      const caseId = text(record.caseId || record.id || record['案件編號']);
      const modifyDate = text(record.modifyDate || record['修改日期']);
      const content = text(record.content || record['修改內容']);
      const modifier = text(session?.user || record.modifier || record.owner || record['修改人'] || record['專案負責人']);
      const targetImages = unique((Array.isArray(record.targetImages) ? record.targetImages : []).map(text).filter(Boolean));
      const contentLinks = modificationContentLinks(record.links, content);
      if (!caseId || !modifyDate || !content || !modifier) throw new Error('案件編號、修改日期、修改內容與修改人皆為必填');
      // draft:true＝建立「初稿」（第 0 輪）而不是下一輪修改。初稿平常是 NAS 自動備份第一批設計圖時
      // 順便建立的（見 addCaseDesignImages），但沒有走 NAS 的案件（例如設計師直接用電腦檔案上傳、或
      // 圖片還沒進來就想先補紀錄）原本永遠補不回來——既有流程一律是「目前最大輪次＋1」，第一次新增
      // 就會直接變成一修，案件因此永遠缺一筆初稿。這個旗標必須由呼叫端明確帶 true，不會被既有呼叫端誤觸。
      const wantsDraft = record.draft === true || payload.draft === true;
      const wantsBackfill = record.backfill === true || payload.backfill === true;
      return this.mutate(action, session, draft => {
        const rows = draft.tables['修改統計表'].rows;
        if (wantsDraft) {
          if (rows.some(row => text(row['案件編號']) === caseId && (Number(row['修改次數']) || 0) === 0)) throw new Error('這個案件已經有初稿紀錄');
          // 第 0 輪本身就代表「已完成」，不是一筆待處理的修改需求，跟 addCaseDesignImages 自動建立
          // 初稿時同一個做法：直接寫入確認修正日，避免被既有「待確認修改」的通知邏輯誤判。
          const draftRow = { '案件編號': caseId, '修改次數': '0', '建立日期': nowTaipei(), '修改日期': modifyDate, '修改內容': content, '修改內容連結': contentLinks, '修改人': modifier, '確認修正日': nowTaipei(), '待修改圖片': '' };
          rows.push(draftRow);
          recalculateDatabaseModificationCounts(draft);
          return { result: { ok: true, action, rowNumber: rows.length + 1, record: draftRow, count: 0 }, changedTables: ['修改統計表', 'database'] };
        }
        // 重複寫入防護：這個案件最新一輪（一修以上）內容跟這次完全相同、還沒被設計師確認、又是剛剛才建立的，
        // 就是同一封修改需求信被送出兩次（先排程、又立即送出；或按兩下），直接回傳既有那一輪，不新增。
        // 案件 26090053 就發生過：15:15:16 與 15:15:19 各寫入一筆內容完全相同的紀錄，一修變成二修、三修。
        const caseRows = rows.filter(row => text(row['案件編號']) === caseId);
        const latestRow = caseRows.reduce<Row | null>((best, row) => (best === null || (Number(row['修改次數']) || 0) > (Number(best['修改次數']) || 0) ? row : best), null);
        if (latestRow && (Number(latestRow['修改次數']) || 0) > 0 && !text(latestRow['確認修正日']) && text(latestRow['修改內容']) === content
          && Date.now() - taipeiStampToMs(text(latestRow['建立日期'])) < MODIFICATION_DUPLICATE_WINDOW_MS) {
          const existingCase = draft.tables.database.rows.find(item => text(item['案件編號']) === caseId);
          return {
            result: { ok: true, action, rowNumber: rows.indexOf(latestRow) + 2, record: latestRow, count: Number(latestRow['修改次數']) || 0, status: text(existingCase?.['狀態']), previousStatus: text(existingCase?.['狀態']), statusChanged: false, deduplicated: true },
            changed: false
          };
        }
        const count = caseRows.reduce((max, row) => Math.max(max, Number(row['修改次數']) || 0), 0) + 1;
        const row = { '案件編號': caseId, '修改次數': String(count), '建立日期': nowTaipei(), '修改日期': modifyDate, '修改內容': content, '修改內容連結': contentLinks, '修改人': modifier, '確認修正日': wantsBackfill ? nowTaipei() : '', '待修改圖片': targetImages.length ? JSON.stringify(targetImages) : '' };
        rows.push(row);
        recalculateDatabaseModificationCounts(draft);
        // 有新的修改需求（一修、二修…）時，案件狀態自動改成「修改中」，設計師回覆信寄出後會再改回過稿中。
        // 初稿（上面的 draft 分支）不是修改需求，不會走到這裡。已經是修改中就不重複改；暫停中（原「已取消」已併入）的案件
        // 不因為一筆修改紀錄就被救回來，維持原狀。
        const caseRow = draft.tables.database.rows.find(item => text(item['案件編號']) === caseId);
        const previousStatus = text(caseRow?.['狀態']);
        // backfill:true＝補登過去漏記的修改需求：設計師早已處理過，所以直接標成已確認，也不動案件現在的狀態。
        const statusChanged = !wantsBackfill && Boolean(caseRow) && !['修改中', '暫停中'].includes(previousStatus);
        if (caseRow && statusChanged) caseRow['狀態'] = '修改中';
        return {
          result: { ok: true, action, rowNumber: rows.length + 1, record: row, count, status: text(caseRow?.['狀態']), previousStatus, statusChanged },
          changedTables: ['修改統計表', 'database']
        };
      });
    }
    if (action === 'deleteModificationRecord') {
      // 刪掉整筆修改紀錄（含這一輪的圖片關聯）。權限沿用 media.manage——設計師在預設與正式站的角色
      // 範本裡都有這個權限，而且這已經是隔壁「從紀錄移除單張設計圖」(removeCaseDesignImage) 用的同一個
      // 權限，兩個破壞性操作用同一個門檻比較一致，也不需要為了新權限去改角色範本資料。
      const current = this.requireAccess(database, session, 'media.manage');
      const record = asRow(payload.record || payload);
      const caseId = text(record.caseId || record.id || record['案件編號']);
      const count = Math.trunc(Number(record.count ?? record.round ?? record['修改次數']));
      if (!caseId) throw new Error('缺少案件編號');
      if (!Number.isFinite(count) || count < 0) throw new Error('缺少要刪除的修改輪次');
      return this.mutate(action, current, draft => {
        const rows = draft.tables['修改統計表'].rows;
        const index = rows.findIndex(row => text(row['案件編號']) === caseId && (Number(row['修改次數']) || 0) === count);
        if (index < 0) throw new Error('找不到指定的修改紀錄');
        const [removed] = rows.splice(index, 1);
        // 刻意不把後面的輪次往前重編號：重編號會改寫其他紀錄的身分（一修變初稿…），也會跟 NAS 監控
        // 程式記在本機的 assignedRound 對不上、造成同一批圖片被重新歸類或重傳。中間被刪掉時就讓輪次
        // 留空號，維持每一筆紀錄自己的編號不變。
        recalculateDatabaseModificationCounts(draft);
        return { result: { ok: true, action, caseId, count, record: removed }, changedTables: ['修改統計表', 'database'] };
      });
    }
    if (action === 'updateModificationConfirm') {
      const current = this.requireAccess(database, session, 'modification.confirm');
      const record = asRow(payload.record || payload.row || payload.data || payload);
      const caseId = text(record.caseId || record.id || record['案件編號']), count = Number(record.count || record['修改次數']);
      return this.mutate(action, current, draft => {
        const index = draft.tables['修改統計表'].rows.findIndex(row => text(row['案件編號']) === caseId && Number(row['修改次數']) === count);
        if (index < 0) throw new Error('找不到指定的修改紀錄');
        const row = draft.tables['修改統計表'].rows[index];
        row['確認修正日'] = ('confirmedDate' in record || '確認修正日' in record) && !text(record.confirmedDate || record['確認修正日']) ? '' : nowTaipei();
        return { result: { ok: true, action, rowNumber: index + 2, record: row }, changedTables: ['修改統計表'] };
      });
    }
    if (action === 'addCaseDesignImages') {
      const apiKey = text(payload.serviceKey || payload.apiKey);
      const serviceAuthorized = Boolean(apiKey && this.env.NAS_WATCHER_API_KEY) && await secureEqual(apiKey, this.env.NAS_WATCHER_API_KEY);
      if (!serviceAuthorized) {
        if (!session) throw new Error('缺少服務金鑰或登入權限，無法寫入設計圖紀錄');
        this.requireAccess(database, session, 'media.manage');
      }
      const caseId = text(payload.caseId || payload.id || payload['案件編號']);
      const roundNumber = Math.trunc(Number(payload.round ?? payload['修改次數']));
      const images = (Array.isArray(payload.images) ? payload.images : [])
        .map(item => (item && typeof item === 'object' && !Array.isArray(item))
          ? { fileName: text((item as Row).fileName), url: text((item as Row).url) }
          : { fileName: '', url: text(item) })
        .filter(item => isHttpUrl(item.url));
      const source = text(payload.source) || (serviceAuthorized ? 'nas-watcher' : 'manual');
      if (!caseId) throw new Error('缺少案件編號');
      if (!Number.isFinite(roundNumber) || roundNumber < 0) throw new Error('缺少修改輪次（0=初稿）');
      if (!images.length) throw new Error('沒有可寫入的圖片網址');
      return this.mutate(action, session, draft => {
        if (!draft.tables.database.rows.some(row => text(row['案件編號']) === caseId)) throw new Error('找不到案件');
        const rows = draft.tables['修改統計表'].rows;
        let row = rows.find(item => text(item['案件編號']) === caseId && Number(item['修改次數']) === roundNumber);
        const now = nowTaipei();
        let createdRound = false;
        if (!row) {
          row = {
            '案件編號': caseId,
            '修改次數': String(roundNumber),
            '建立日期': now,
            '修改日期': roundNumber === 0 ? now : '',
            '修改內容': roundNumber === 0 ? (source === 'nas-watcher' ? '初稿完成（NAS 自動建立）' : (source === 'mail-inline-upload' ? '初稿完成（信件照片備份）' : '初稿完成')) : '',
            '修改人': source === 'nas-watcher' ? 'NAS 自動同步' : (source === 'mail-inline-upload' ? '信件照片備份' : text(session?.user || '系統')),
            // 第 0 輪（初稿）本身就代表「已完成」，不是一筆待處理的修改請求，
            // 直接標記確認修正日，避免被現有的「待確認修改」通知邏輯誤判成
            // 一筆還沒處理的修改需求。真正的修改請求（第 1 輪以後）維持空白，
            // 走原本「設計師確認修正完成」才寫入的流程。
            '確認修正日': roundNumber === 0 ? now : ''
          };
          rows.push(row);
          createdRound = true;
        }
        const existing = parseCaseDesignImages_(row);
        const seenUrls = new Set<string>();
        const seenNasFileNames = new Set(existing.map(item => text(item.fileName).toLocaleLowerCase()).filter(Boolean));
        const merged: CaseDesignImage[] = [];
        for (const item of existing) {
          if (seenUrls.has(item.url)) continue;
          seenUrls.add(item.url);
          merged.push(item);
        }
        let ignoredImages = 0;
        let addedImages = 0;
        const lockNasFileNames = serviceAuthorized && source === 'nas-watcher';
        // nas-refresh：設計師在回覆時按「沿用路徑／選資料夾」手動重新抓取，同檔名在 NAS 又存過新版時，
        // 用新版取代這一輪原本那張（原位置、不多出一張），不是排到下一輪。
        const refreshSameName = serviceAuthorized && source === 'nas-refresh';
        for (const item of images) {
          if (seenUrls.has(item.url)) {
            ignoredImages += 1;
            continue;
          }
          const fileNameKey = text(item.fileName).toLocaleLowerCase();
          if (refreshSameName && fileNameKey) {
            const at = merged.findIndex(old => text(old.fileName).toLocaleLowerCase() === fileNameKey);
            if (at >= 0) {
              merged[at] = item;
              seenUrls.add(item.url);
              addedImages += 1;
              continue;
            }
          }
          // NAS 自動同步只允許同一檔名在同一輪寫入一次。來源檔後續儲存出的
          // 新版本要由 watcher 留到下一修，不能在初稿／一修已完成後追加第二張。
          // 手動上傳維持原行為，讓有權限的使用者仍可明確補圖或更正。
          if (lockNasFileNames && fileNameKey && seenNasFileNames.has(fileNameKey)) {
            ignoredImages += 1;
            continue;
          }
          seenUrls.add(item.url);
          if (fileNameKey) seenNasFileNames.add(fileNameKey);
          merged.push(item);
          addedImages += 1;
        }
        row['圖片連結'] = JSON.stringify(merged);
        if (addedImages > 0 || createdRound) {
          row['圖片來源'] = source;
          row['圖片更新時間'] = now;
        }
        if (createdRound) recalculateDatabaseModificationCounts(draft);
        return { result: { ok: true, action, caseId, round: roundNumber, images: merged, ignoredImages, record: row }, changedTables: createdRound ? ['修改統計表', 'database'] : ['修改統計表'] };
      });
    }
    if (action === 'classifyCaseFiles') {
      // 合併信件的設計師回覆：把「哪個檔案屬於哪個專案」寫進後台（NAS 追蹤設定），之後回信、爬蟲就不會再亂分配。
      const current = this.requireAccess(database, session, 'media.manage');
      const caseId = text(payload.caseId || payload.id);
      const raw = asRow(payload.assignments);
      const assignments: Record<string, string> = {};
      for (const [fileName, target] of Object.entries(raw)) if (text(fileName) && text(target)) assignments[text(fileName)] = text(target);
      if (!caseId) throw new Error('缺少案件編號');
      if (!Object.keys(assignments).length) throw new Error('沒有指定分類');
      return this.mutate(action, current, draft => {
        const rows = draft.tables.database.rows;
        const self = rows.find(row => text(row['案件編號']) === caseId);
        if (!self) throw new Error('找不到案件');
        const thread = text(self['Gmail信件串ID']);
        const siblings = thread ? rows.filter(row => text(row['Gmail信件串ID']) === thread) : [];
        if (siblings.length < 2) return { result: { ok: true, action, caseId, applied: 0 }, changedTables: [] };
        const changed = applyFileClassification(siblings, assignments);
        return { result: { ok: true, action, caseId, applied: changed.length }, changedTables: changed.length ? ['database'] : [] };
      });
    }
    if (action === 'moveCaseDesignImages') {
      // 把已經備份好的設計圖改歸到別的修改輪次：初稿備份完才發現其中幾張其實屬於一修／二修時用。
      // 2026-10-02：新增 toCaseId，可以把圖搬到「另一個案件」的紀錄——合併信件一起寄出後，設計師回覆的
      // 圖片會全部記在其中一個案件，另一個案件的初稿就沒有紀錄，用這個把圖片搬過去。
      // 只動「修改統計表」的圖片清單（同一個 Drive 網址從來源那一輪搬到目標那一輪），Drive 上的檔案不動。
      const current = this.requireAccess(database, session, 'media.manage');
      const caseId = text(payload.caseId || payload.id);
      const toCaseId = text(payload.toCaseId) || caseId;
      const crossCase = toCaseId !== caseId;
      const toRound = Math.trunc(Number(payload.toRound ?? payload.round));
      const items = (Array.isArray(payload.images) ? payload.images : [])
        .map(item => asRow(item))
        .map(item => ({ round: Math.trunc(Number(item.round)), url: text(item.url) }))
        .filter(item => Number.isFinite(item.round) && item.round >= 0 && isHttpUrl(item.url));
      if (!caseId) throw new Error('缺少案件編號');
      if (!Number.isFinite(toRound) || toRound < 0) throw new Error('缺少目標修改輪次');
      if (!items.length) throw new Error('沒有指定要搬移的圖片');
      return this.mutate(action, current, draft => {
        const rows = draft.tables['修改統計表'].rows;
        if (!draft.tables.database.rows.some(row => text(row['案件編號']) === caseId)) throw new Error('找不到來源案件');
        if (crossCase && !draft.tables.database.rows.some(row => text(row['案件編號']) === toCaseId)) throw new Error(`找不到目標案件 ${toCaseId}`);
        let targetRow = rows.find(row => text(row['案件編號']) === toCaseId && (Number(row['修改次數']) || 0) === toRound);
        let createdRound = false;
        const targetMaxRound = rows.filter(row => text(row['案件編號']) === toCaseId).reduce((max, row) => Math.max(max, Number(row['修改次數']) || 0), -1);
        // 合併信件回覆時，設計師把檔案分給各專案：目標專案還沒有這一輪（剛好是下一輪）就自動建立，不然跨案件搬不過去。
        if (!targetRow && crossCase && toRound > 0 && toRound === targetMaxRound + 1) {
          const now = nowTaipei();
          targetRow = {
            '案件編號': toCaseId, '修改次數': String(toRound), '建立日期': now, '修改日期': now,
            '修改內容': '設計圖搬移（合併信件分類）', '修改人': text(current.user || '系統'), '確認修正日': now, '圖片連結': '[]'
          };
          rows.push(targetRow);
          createdRound = true;
        }
        if (!targetRow && crossCase && toRound === 0) {
          // 跨案件搬到「初稿」時，目標案件常常還沒有任何紀錄（這就是要搬過去的原因），自動建立初稿，
          // 做法跟 addCaseDesignImages 自動建立初稿一致（第 0 輪視為已完成，不會變成待確認的修改需求）。
          const now = nowTaipei();
          targetRow = {
            '案件編號': toCaseId, '修改次數': '0', '建立日期': now, '修改日期': now,
            '修改內容': '初稿完成（設計圖搬移）', '修改人': text(current.user || '系統'), '確認修正日': now, '圖片連結': '[]'
          };
          rows.push(targetRow);
          createdRound = true;
        }
        // 目標輪次必須已經存在（跨案件搬到初稿除外）：自動補一筆空的修改紀錄會讓輪次編號憑空多出來，跟 NAS 同步的輪次判斷對不上。
        if (!targetRow) throw new Error(`找不到${toCaseId === caseId ? '' : `案件 ${toCaseId} 的`}${toRound === 0 ? '初稿' : `第 ${toRound} 輪`}的修改紀錄，請先建立那一輪再搬移`);
        const targetImages = parseCaseDesignImages_(targetRow);
        const seenUrls = new Set(targetImages.map(item => item.url));
        let moved = 0;
        let skipped = 0;
        const movedNames: string[] = [];
        for (const item of items) {
          const sourceRow = (!crossCase && item.round === toRound)
            ? null
            : rows.find(row => text(row['案件編號']) === caseId && (Number(row['修改次數']) || 0) === item.round);
          if (!sourceRow) { skipped += 1; continue; }
          const sourceImages = parseCaseDesignImages_(sourceRow);
          const index = sourceImages.findIndex(image => image.url === item.url);
          if (index < 0) { skipped += 1; continue; }
          const [image] = sourceImages.splice(index, 1);
          sourceRow['圖片連結'] = JSON.stringify(sourceImages);
          if (seenUrls.has(image.url)) { skipped += 1; continue; }
          seenUrls.add(image.url);
          targetImages.push(image);
          moved += 1;
          movedNames.push(text((image as Row).fileName));
        }
        if (!moved) throw new Error('沒有任何圖片被搬移（可能已經在目標輪次，或來源紀錄剛好被更新過）');
        targetRow['圖片連結'] = JSON.stringify(targetImages);
        targetRow['圖片來源'] = 'manual-move';
        targetRow['圖片更新時間'] = nowTaipei();
        if (createdRound) recalculateDatabaseModificationCounts(draft);
        // 跨案件搬移：NAS 追蹤要跟著走。來源案件把這幾個檔名排除（不然爬蟲會因為「這輪沒有這張」又補回去），
        // 目標案件接手同一批 NAS 資料夾並釘選這幾個檔名，之後這幾張圖在 NAS 的修改版會歸到目標案件。
        let trackingMoved = false;
        if (crossCase) {
          const sourceCase = draft.tables.database.rows.find(row => text(row['案件編號']) === caseId);
          const targetCase = draft.tables.database.rows.find(row => text(row['案件編號']) === toCaseId);
          trackingMoved = Boolean(sourceCase && targetCase) && moveNasTracking(sourceCase as Row, targetCase as Row, movedNames);
        }
        // 跨案件搬到「初稿」＝目標案件收到初稿備份，案件進入過稿階段：狀態自動改成「過稿中」。
        // 已經是過稿中就不動；已完成／暫停中的案件不因為搬圖被改回來。
        let statusChanged = false;
        let targetStatus = '';
        // 2026-11-17：不只初稿——搬到修改輪次（合併信件的一修、二修）也一樣，圖片已交付就是過稿中。
        if (crossCase) {
          const targetCase = draft.tables.database.rows.find(row => text(row['案件編號']) === toCaseId);
          targetStatus = text(targetCase?.['狀態']);
          if (targetCase && !['過稿中', '已完成', '暫停中'].includes(targetStatus)) {
            targetCase['狀態'] = '過稿中';
            targetStatus = '過稿中';
            statusChanged = true;
          }
        }
        return { result: { ok: true, action, caseId, toCaseId, toRound, moved, skipped, images: targetImages, status: targetStatus, statusChanged }, changedTables: createdRound || statusChanged || trackingMoved ? ['修改統計表', 'database'] : ['修改統計表'] };
      });
    }
    if (action === 'removeCaseDesignImage') {
      const current = this.requireAccess(database, session, 'media.manage');
      const caseId = text(payload.caseId || payload.id || payload['案件編號']);
      const roundNumber = Math.trunc(Number(payload.round ?? payload['修改次數']));
      const url = text(payload.url);
      if (!caseId) throw new Error('缺少案件編號');
      if (!Number.isFinite(roundNumber) || roundNumber < 0) throw new Error('缺少修改輪次（0=初稿）');
      if (!url) throw new Error('缺少要刪除的圖片網址');
      return this.mutate(action, current, draft => {
        const row = draft.tables['修改統計表'].rows.find(item => text(item['案件編號']) === caseId && Number(item['修改次數']) === roundNumber);
        if (!row) throw new Error('找不到指定的修改紀錄');
        const existing = parseCaseDesignImages_(row);
        const filtered = existing.filter(item => item.url !== url);
        if (filtered.length === existing.length) throw new Error('找不到該張圖片');
        row['圖片連結'] = JSON.stringify(filtered);
        row['圖片更新時間'] = nowTaipei();
        return { result: { ok: true, action, caseId, round: roundNumber, images: filtered, record: row }, changedTables: ['修改統計表'] };
      });
    }
    if (action === 'markCaseDesignImagesUnsent') {
      const current = this.requireAccess(database, session, 'media.manage');
      const caseId = text(payload.caseId || payload.id || payload['案件編號']);
      const roundNumber = Math.trunc(Number(payload.round ?? payload['修改次數']));
      const unsent = Boolean(payload.unsent);
      const rawUrls = Array.isArray(payload.urls) ? payload.urls.map(text).filter(Boolean) : [];
      const urlSet = rawUrls.length ? new Set(rawUrls) : null;
      if (!caseId) throw new Error('缺少案件編號');
      if (!Number.isFinite(roundNumber) || roundNumber < 0) throw new Error('缺少修改輪次（0=初稿）');
      if (unsent && !urlSet) throw new Error('缺少要註記的圖片網址');
      return this.mutate(action, current, draft => {
        const row = draft.tables['修改統計表'].rows.find(item => text(item['案件編號']) === caseId && Number(item['修改次數']) === roundNumber);
        if (!row) return { result: { ok: true, action, caseId, round: roundNumber, updated: 0, images: [] }, changedTables: [], changed: false };
        const existing = parseCaseDesignImages_(row);
        let updated = 0;
        const next: CaseDesignImage[] = existing.map(item => {
          const match = !urlSet || urlSet.has(item.url);
          if (!match) return item;
          if (unsent) {
            if (!item.unsent) { updated += 1; return { fileName: item.fileName, url: item.url, unsent: true, unsentAt: new Date().toISOString() }; }
            return item;
          }
          if (item.unsent) { updated += 1; return { fileName: item.fileName, url: item.url }; }
          return item;
        });
        if (!updated) return { result: { ok: true, action, caseId, round: roundNumber, updated: 0, images: existing }, changedTables: [], changed: false };
        row['圖片連結'] = JSON.stringify(next);
        row['圖片更新時間'] = nowTaipei();
        return { result: { ok: true, action, caseId, round: roundNumber, updated, images: next, record: row }, changedTables: ['修改統計表'] };
      });
    }
    if (action === 'ownerConfirmCases') {
      // 專案負責人確認「過稿中」的案件客戶已確認完成：只允許把自己負責的、目前狀態為「過稿中」的案件改成
      // 「已完成」，並記下確認人與時間（設計師的系統內通知由這兩個欄位推導）。不走 request.status，
      // 因為那是設計師專屬能力；這裡的權限改看「案件的專案負責人就是登入者本人」（管理者例外）。
      const current = this.requireSession(session);
      const rawIds = Array.isArray(payload.caseIds) ? payload.caseIds : [payload.caseId || payload.id];
      const ids = unique(rawIds.map(text).filter(Boolean));
      if (!ids.length) throw new Error('請選擇要確認的案件');
      if (ids.length > 200) throw new Error('一次最多確認 200 筆案件');
      const manager = isManager(database, current);
      return this.mutate(action, current, draft => {
        const stamp = nowTaipei();
        const rows = draft.tables.database.rows;
        const updated: Row[] = [];
        const skipped: { id: string; reason: string }[] = [];
        for (const id of ids) {
          const index = rows.findIndex(row => text(row['案件編號']) === id);
          if (index < 0) { skipped.push({ id, reason: '找不到案件' }); continue; }
          const row = rows[index];
          if (!manager && !caseOwnerMatchesSession(row, current, text(settingsRow(database, current.account)?.['顯示名']))) { skipped.push({ id, reason: '只有這個案件的專案負責人可以確認' }); continue; }
          const status = text(row['狀態']);
          if (status !== '過稿中') { skipped.push({ id, reason: status === '已完成' ? '案件已經是已完成' : `案件目前是「${status || '未設定'}」，不是過稿中` }); continue; }
          row['狀態'] = '已完成';
          row['客戶確認人'] = current.user;
          row['客戶確認時間'] = stamp;
          updated.push(toApiRow(row, index));
        }
        return { result: { ok: true, action, count: updated.length, rows: updated, skipped, confirmedAt: stamp }, changedTables: updated.length ? ['database'] : [], changed: updated.length > 0 };
      });
    }
    if (action === 'createFlatProject') return this.createProject(payload, database, session);
    if (['append', 'create', 'add', 'submit', 'save'].includes(action)) return this.addRequests(action, payload, database, session, baseUrl, false);
    if (['batchAdd', 'batchAppend', 'addRows'].includes(action)) return this.addRequests(action, payload, database, session, baseUrl, true);
    if (action === 'update' || action === 'batchUpdate') return this.updateRequests(action, payload, database, session, baseUrl);
    if (action === 'delete') {
      const id = text(payload.id || payload.caseId);
      const existingRow = database.tables.database.rows.find(row => text(row['案件編號']) === id);
      const current = payload.accessContext === 'archive'
        ? this.requireAccess(database, session, 'archive.edit')
        : this.requireRowAccess(database, session, 'request.delete', existingRow);
      // 一般有刪除權限的人只能「申請刪除」：案件先隱藏，管理者（database.manage）審核後才真的刪除，避免誤刪。
      // 管理者自己刪除、或歷史資料庫管理的刪除，仍然直接刪。
      if (payload.accessContext !== 'archive' && !hasCapability(database, current, 'database.manage')) {
        if (!existingRow) throw new Error('找不到案件');
        return this.mutate(action, current, draft => {
          const requests = draft.tables['刪除申請'].rows;
          if (!requests.some(row => text(row['案件編號']) === id)) {
            const source = draft.tables.database.rows.find(row => text(row['案件編號']) === id);
            if (!source) throw new Error('找不到案件');
            requests.push({
              '案件編號': id, '申請人帳號': current.account, '申請人': text(current.user) || current.account,
              '申請時間': new Date().toISOString(),
              '案件摘要': `${text(source['客戶別'])}_${text(source['專案名稱'])}｜${text(source['設計負責人'])}｜${text(source['狀態'])}`
            });
          }
          return { result: { ok: true, action, id, pending: true }, changedTables: ['刪除申請'] };
        });
      }
      return this.mutate(action, current, draft => {
        const index = draft.tables.database.rows.findIndex(row => text(row['案件編號']) === id);
        if (index < 0) throw new Error('找不到案件');
        const [row] = draft.tables.database.rows.splice(index, 1);
        const removed = removeCaseDependentRows(draft, id);
        const requests = draft.tables['刪除申請'];
        const hadRequest = requests.rows.some(item => text(item['案件編號']) === id);
        requests.rows = requests.rows.filter(item => text(item['案件編號']) !== id);
        return {
          result: { ok: true, action, id, row: toApiRow(row), removedModificationRows: removed.modificationRows, removedSupplementRows: removed.supplementRows },
          changedTables: ['database', ...(hadRequest ? ['刪除申請'] : []), ...(removed.modificationRows ? ['修改統計表'] : []), ...(removed.supplementRows ? ['補充資料連結'] : [])]
        };
      });
    }
    if (action === 'confirmDeleteCases' || action === 'rejectDeleteCases') {
      const current = this.requireAccess(database, session, 'database.manage');
      const ids = [...new Set((Array.isArray(payload.ids) ? payload.ids : [payload.id]).map(value => text(value)).filter(Boolean))];
      if (!ids.length) throw new Error('沒有選擇案件');
      return this.mutate(action, current, draft => {
        const requests = draft.tables['刪除申請'];
        const pending = new Set(requests.rows.map(row => text(row['案件編號'])));
        const targets = ids.filter(id => pending.has(id));
        if (!targets.length) throw new Error('沒有可處理的刪除申請');
        const changed = new Set<string>(['刪除申請']);
        let deleted = 0;
        if (action === 'confirmDeleteCases') {
          for (const id of targets) {
            const index = draft.tables.database.rows.findIndex(row => text(row['案件編號']) === id);
            if (index >= 0) { draft.tables.database.rows.splice(index, 1); deleted += 1; changed.add('database'); }
            const removed = removeCaseDependentRows(draft, id);
            if (removed.modificationRows) changed.add('修改統計表');
            if (removed.supplementRows) changed.add('補充資料連結');
          }
        }
        requests.rows = requests.rows.filter(row => !targets.includes(text(row['案件編號'])));
        return { result: { ok: true, action, ids: targets, deleted, restored: action === 'rejectDeleteCases' ? targets.length : 0 }, changedTables: [...changed] };
      });
    }
    if (action === 'adminAccountSave') return this.adminAccountSave(payload, database, session);
    if (action === 'adminAccountDelete') return this.adminAccountDelete(payload, database, session);
    if (action === 'adminAccountBulkImport') return this.adminAccountBulkImport(payload, database, session);
    if (action === 'adminDesignerSave') return this.adminDesignerSave(payload, database, session);
    if (action === 'adminDesignerRemove') return this.adminDesignerRemove(payload, database, session);
    if (action === 'adminOrganizationOptionSave') return this.adminOrganizationOptionSave(payload, database, session);
    if (action === 'adminOrganizationOptionDelete') return this.adminOrganizationOptionDelete(payload, database, session);
    if (action === 'adminWeightScopeSave' || action === 'adminWeightScopeDelete') {
      const current = this.requireAccess(database, session, 'database.manage');
      const type = text(payload.type || payload['設計種類']);
      const stage = text(payload.stage || payload['階段']);
      const detail = text(payload.detail || payload['項目細節']);
      if (!type || !stage) throw new Error('缺少設計種類或階段');
      if (action === 'adminWeightScopeDelete') {
        return this.mutate(action, current, draft => {
          const table = draft.tables['加權計分標準'];
          const removing = new Set(weightScopeRuleRows(draft, type, stage, detail));
          if (!removing.size) throw new Error('找不到要刪除的加權設定');
          const affectedCases = countCasesUsingWeightScope(draft, type, stage, detail);
          table.rows = table.rows.filter(row => !removing.has(row));
          // 規則沒了，用到它的舊案件就會算不到分數（歸零）——這是刪除本來就會有的後果，
          // 前台已經在確認框把影響筆數講清楚，這裡照實重算即可。
          recalculateDatabaseWeights(draft);
          return {
            result: { ok: true, action, type, stage, detail, removedRules: removing.size, affectedCases },
            changedTables: ['加權計分標準', 'database']
          };
        });
      }
      const newStage = text(payload.newStage);
      const newDetail = text(payload.newDetail);
      const hasStatus = payload.status !== undefined;
      const status = text(payload.status);
      if (hasStatus && status && status !== '下架') throw new Error('狀態只能是空白（啟用）或「下架」');
      if (!newStage && !newDetail && !hasStatus) throw new Error('沒有要更新的內容');
      if (newDetail && !detail) throw new Error('要改項目細節名稱時必須指定原本的項目細節');
      return this.mutate(action, current, draft => {
        const targets = weightScopeRuleRows(draft, type, stage, detail);
        if (!targets.length) throw new Error('找不到要修改的加權設定');
        if (newStage && newStage !== stage && weightScopeRuleRows(draft, type, newStage, '').length) {
          throw new Error(`「${type}」底下已經有「${newStage}」這個階段了`);
        }
        if (newDetail && newDetail !== detail && weightScopeRuleRows(draft, type, newStage || stage, newDetail).length) {
          throw new Error(`「${newStage || stage}」底下已經有「${newDetail}」這個項目細節了`);
        }
        // 先換案件資料再換規則：換規則之後就找不到舊名稱的案件了。
        const renamedCases = payload.renameCases === false ? 0 : renameWeightScopeInCases(draft, type, stage, detail, newStage, newDetail);
        for (const row of targets) {
          if (newStage) row['階段'] = newStage;
          if (newDetail) row['項目細節'] = newDetail;
          if (hasStatus) row['狀態'] = status;
        }
        recalculateDatabaseWeights(draft);
        return {
          result: { ok: true, action, type, stage, detail, newStage, newDetail, status, updatedRules: targets.length, renamedCases },
          changedTables: ['加權計分標準', 'database']
        };
      });
    }
    if (['adminTableUpdate', 'adminTableDelete', 'adminTableInsert'].includes(action)) return this.adminMutation(action, payload, database, session);
    if (action === 'detailOptions' || action === 'options') return { ok: true, action, types: [], stages: [], details: {} };
    if (['uploadDesignerImage', 'uploadUserAvatar', 'deleteDesignerMedia', 'listDesignerMedia'].includes(action)) return { ok: false, action, error: '圖片檔案仍由獨立上傳服務處理，請從系統圖片視窗操作' };
    return { ok: false, action, error: 'Unknown action' };
  }

  private async addRequests(action: string, payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null, baseUrl: string, batch: boolean): Promise<ApiResult> {
    if (session) this.requireAccess(database, session, 'request.create');
    const sources = batch ? asRows(payload.rows || payload.data) : [asRow(payload.row || payload.data || payload)];
    if (!sources.length) throw new Error('沒有可新增的資料');
    const requestId = text(payload.requestId);
    return this.mutate(action, session, draft => {
      if (requestId && draft.internal.idempotency[requestId]) return { result: { ...draft.internal.idempotency[requestId], ok: true, deduplicated: true }, changed: false };
      const created: Row[] = [], rowNumbers: number[] = [];
      const touched = new Set<string>(['database', '補充資料連結']);
      for (const source of sources) {
        // 輪替：前台送 expectedDesigner（＝輪替順位第一）時，由伺服器依當下輪替表重算並登記到「平面／影音新開專案」。
        const isNewProject = Boolean(text(source.expectedDesigner));
        if (isNewProject) for (const table of this.applyRotation(draft, source)) touched.add(table);
        const row = toSheetRow(source, {}, weightRules(draft));
        if (isNewProject) row['新專案'] = 'v';
        row['案件編號'] ||= nextCaseId(draft.tables.database.rows);
        row['填單時間'] ||= nowTaipei().slice(0, 10).replace(/\//g, '-');
        row['月份'] ||= monthFromDate(row['開始日期']);
        syncSupplementLinks(draft, row, baseUrl);
        draft.tables.database.rows.push(row);
        rowNumbers.push(draft.tables.database.rows.length + 1);
        created.push(toApiRow(row, draft.tables.database.rows.length - 1));
      }
      const result: ApiResult = batch
        ? { ok: true, action: 'batchAdd', count: created.length, rowNumbers, rows: created }
        : { ok: true, action: 'append', rowNumber: rowNumbers[0], row: created[0] };
      if (requestId) draft.internal.idempotency[requestId] = { ...result };
      return { result, changedTables: [...touched] };
    });
  }

  /** 新案件的輪替登記：決定負責人（輪替第一位或替代設計師）、寫一列「新開專案」紀錄、把實際接案的人排到輪替最後。 */
  private applyRotation(draft: DatabaseSnapshot, source: Row): string[] {
    const type = text(source.type);
    const group = type === '影音' ? '影音' : '平面';
    const names = designerRowsForGroup(draft, group).map(row => text(row['名字']));
    if (!names.length) return [];
    const expected = names[0];
    const replacement = text(source.replacement);
    if (replacement && replacement !== expected) {
      if (!names.includes(replacement)) throw new Error('替代設計師必須是同一輪替組別的設計師');
      if (text(source.reason).length < 2) throw new Error('有替代設計師時，請填寫替代原因');
    }
    const designer = replacement && replacement !== expected ? replacement : expected;
    source.designer = designer;
    const projectTable = draft.tables[`${group}新開專案`];
    if (projectTable) {
      projectTable.rows.push({
        '客戶別': text(source.client), '專案名稱': text(source.project), '專案負責人': text(source.owner),
        '專案類型': text(source.stage), '數量': text(source.qty), '開始時間': text(source.start), '結束時間': text(source.end),
        '預計設計師': expected, '替換(選填)': designer !== expected ? designer : '', '調整原因(選填)': designer !== expected ? text(source.reason) : ''
      });
    }
    const settingsRows = draft.tables['設定'].rows;
    const ranked = names.map((name, index) => ({ settings: settingsRows.find(item => text(item['名字']) === name), name, index }));
    const consumed = ranked.findIndex(item => item.name === designer);
    const reordered = [...ranked.slice(0, consumed), ...ranked.slice(consumed + 1), ranked[consumed]];
    reordered.forEach((item, index) => { if (item.settings) item.settings['新專案輪值'] = String(index + 1); });
    return projectTable ? [`${group}新開專案`, '設定'] : ['設定'];
  }

  private async updateRequests(action: string, payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null, baseUrl: string): Promise<ApiResult> {
    const changes = asRow(payload.row || payload.changes || payload);
    const writeHeaders = [...(Array.isArray(payload.writeHeaders) ? payload.writeHeaders.map(text) : []), ...(Array.isArray(payload.forceHeaders) ? payload.forceHeaders.map(text) : [])];
    // 「已取消」狀態已併入「暫停中」：舊頁面（legacy）還在送已取消時，一律當成暫停中處理。
    for (const key of ['status', '狀態', '案件狀態']) if (text(changes[key]) === '已取消') changes[key] = '暫停中';
    const touchesProtected = writeHeaders.some(header => ['案件狀態', '狀態', '項目細節'].includes(header)) || ['status', 'details'].some(key => changes[key] !== undefined);
    if (touchesProtected && !session && text(changes.status || changes['狀態'] || changes['案件狀態']) !== '暫停中') throw new Error('請先登入後再修改狀態或項目細節');
    const changedKeys = Object.keys(changes).filter(key => key !== 'id');
    // 「設計圖資料夾連結」與「設計圖檔名關鍵字」是同一組操作（設計師在 NAS 資料夾選擇器
    // 裡一起填），一起寫入時一樣只需要 media.manage、不需要完整的 request.edit——理由跟
    // 只改資料夾連結時一致：這幾個欄位不影響案件的其他業務欄位，只是控制自動追蹤設計圖
    // 的來源與篩選條件。只要這次送出的欄位/表頭完全落在這幾者範圍內，就套用這個放寬。
    // 「設計圖資料夾清單」是 2026-09 新增的多資料夾支援（一個案件可以對應多個 NAS 來源
    // 資料夾，各自有獨立關鍵字，JSON 陣列存放）；designImageFolderUrl／Keyword 兩個舊欄位
    // 繼續當作「目前使用中的第一組」保留字串型別相容既有讀取點，三個欄位一起送出時比照
    // 舊行為，一樣只需要 media.manage。
    const DESIGN_IMAGE_FOLDER_KEYS = ['designImageFolderUrl', 'designImageFolderKeyword', 'designImageFolders'];
    const DESIGN_IMAGE_FOLDER_HEADERS = ['設計圖資料夾連結', '設計圖檔名關鍵字', '設計圖資料夾清單'];
    const onlyDesignImageFolderLink = !touchesProtected && changedKeys.length > 0 && changedKeys.every(key => DESIGN_IMAGE_FOLDER_KEYS.includes(key))
      && writeHeaders.every(header => DESIGN_IMAGE_FOLDER_HEADERS.includes(header));
    if (session) {
      const capability = payload.accessContext === 'archive' ? 'archive.edit'
        : touchesProtected ? 'request.status' : onlyDesignImageFolderLink ? 'media.manage' : 'request.edit';
      // 單筆更新且落在預設的 request.edit 分支時，額外接受「客戶別專案負責人編輯自己案件」這條路徑
      // （見 requireRowAccess／model.ts 的 hasRowCapability）；batchUpdate 與其餘分支維持原本的角色權限判斷，不擴大範圍。
      if (action === 'update' && capability === 'request.edit') {
        const id = text(payload.id || payload.caseId || changes.id);
        const existingRow = database.tables.database.rows.find(row => text(row['案件編號']) === id);
        this.requireRowAccess(database, session, capability, existingRow);
      } else {
        this.requireAccess(database, session, capability);
      }
    }
    const items = action === 'batchUpdate' ? asRows(payload.rows) : [{ id: payload.id || payload.caseId || changes.id, row: changes }];
    return this.mutate(action, session, draft => {
      const updated: Row[] = [];
      for (const item of items) {
        const id = text(item.id || item.caseId || asRow(item.row).id || changes.id);
        const index = draft.tables.database.rows.findIndex(row => text(row['案件編號']) === id);
        if (index < 0) throw new Error(`找不到案件：${id}`);
        const previous = draft.tables.database.rows[index];
        const patch = { ...(action === 'batchUpdate' ? changes : {}), ...asRow(item.row || item.changes) };
        const row = toSheetRow(patch, previous, weightRules(draft));
        row['案件編號'] = id;
        syncSupplementLinks(draft, row, baseUrl);
        draft.tables.database.rows[index] = row;
        updated.push(toApiRow(row, index));
      }
      const result: ApiResult = action === 'batchUpdate'
        ? { ok: true, action, count: updated.length, rows: updated, updated: writeHeaders }
        : { ok: true, action, id: updated[0].id, row: updated[0], updated: writeHeaders };
      return { result, changedTables: ['database', '補充資料連結'] };
    });
  }

  private async createProject(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireAccess(database, session, 'project.create');
    const source = asRow(payload.row || payload.data);
    const expected = text(source.expectedDesigner || source['預計設計師']);
    const groupEntry = ['平面', '影音'].map(group => [group, { designers: designerRowsForGroup(database, group).map(row => text(row['名字'])), type: group }] as const).find(([, config]) => config.designers.includes(expected));
    if (!groupEntry) throw new Error('預計設計師必須為平面組或影音組輪值名單');
    const [projectKind, config] = groupEntry;
    const replacement = text(source.replacement || source['替換(選填)']);
    const designer = replacement && replacement !== expected ? replacement : expected;
    if (!config.designers.includes(designer)) throw new Error('替換設計師不在同一輪值組別');
    if (designer !== expected && !text(source.reason || source['調整原因(選填)'])) throw new Error('有替換設計師時，請填寫調整原因');
    return this.mutate('createFlatProject', current, draft => {
      const projectRow: Row = {
        '客戶別': text(source.client || source['客戶別']), '專案名稱': text(source.project || source['專案名稱']),
        '專案負責人': text(source.owner || source['專案負責人']), '專案類型': text(source.projectType || source['專案類型']),
        '數量': text(source.qty || source['數量']), '開始時間': text(source.start || source['開始時間']),
        '結束時間': text(source.end || source['結束時間']), '預計設計師': expected,
        '替換(選填)': designer !== expected ? designer : '', '調整原因(選填)': designer !== expected ? text(source.reason || source['調整原因(選填)']) : ''
      };
      for (const header of ['客戶別', '專案名稱', '專案負責人', '專案類型', '數量', '開始時間', '結束時間', '預計設計師']) if (!text(projectRow[header])) throw new Error(`請填寫「${header}」`);
      const projectTable = draft.tables[`${projectKind}新開專案`];
      if (!projectTable) throw new Error(`JSON 資料庫缺少「${projectKind}新開專案」資料表`);
      projectTable.rows.push(projectRow);
      const row = toSheetRow({
        client: source.client, project: source.project, owner: source.owner, type: config.type,
        stage: projectKind === '影音' && text(source.projectType).includes('拍攝') ? '拍攝' : '後製',
        qty: source.qty, start: source.start, end: source.end, designer, status: '未開始'
      }, {}, weightRules(draft));
      for (const header of ['客戶別', '專案名稱', '專案負責人', '數量', '開始日期', '結束日期']) if (!text(row[header])) throw new Error(`請填寫「${header}」`);
      row['案件編號'] = nextCaseId(draft.tables.database.rows);
      row['填單時間'] = nowTaipei().slice(0, 10).replace(/\//g, '-');
      row['月份'] = monthFromDate(row['開始日期']);
      draft.tables.database.rows.push(row);
      const settingsRows = draft.tables['設定'].rows;
      const ranked = config.designers.map((name, index) => ({ name, settings: settingsRows.find(item => text(item['名字']) === name), rotation: Number(settingsRows.find(item => text(item['名字']) === name)?.['新專案輪值']) || index + 1 })).sort((a, b) => a.rotation - b.rotation || config.designers.indexOf(a.name) - config.designers.indexOf(b.name));
      const consumedIndex = ranked.findIndex(item => item.name === designer);
      const reordered = [...ranked.slice(0, consumedIndex), ...ranked.slice(consumedIndex + 1), ranked[consumedIndex]];
      reordered.forEach((item, index) => { if (item.settings) item.settings['新專案輪值'] = String(index + 1); });
      return {
        result: { ok: true, action: 'createFlatProject', projectKind, rowNumber: projectTable.rows.length + 1, row: projectRow, databaseRowNumber: draft.tables.database.rows.length + 1, databaseRow: toApiRow(row, draft.tables.database.rows.length - 1), user: current.user },
        changedTables: [`${projectKind}新開專案`, 'database', '設定']
      };
    });
  }

  private async adminAccountSave(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireAccess(database, session, 'database.manage');
    const requestedSettings = asRow(payload.settingsRow || payload.settings);
    const requestedPermission = asRow(payload.permissionRow || payload.permission);
    const expectedSettings = asRow(payload.expectedSettingsRow);
    const expectedPermission = asRow(payload.expectedPermissionRow);
    const loginMethod = text(requestedPermission['登入方式']) || '公司信箱';
    if (!['公司信箱', '密碼'].includes(loginMethod)) throw new Error('登入方式格式不正確');
    const requestedAccount = text(payload.account || requestedSettings['帳號'] || requestedPermission['帳號']);
    const account = canonicalAccount(requestedAccount || (loginMethod === '密碼' ? `local:${crypto.randomUUID()}` : ''));
    if (loginMethod === '公司信箱' && (!account || !isAllowedLoginAccount(account))) throw new Error('帳號必須使用 @emctaipei.com 公司信箱（呈鈺顧問為 @jadeit.cc）');
    if (loginMethod === '密碼' && !account) throw new Error('無法建立密碼登入帳號');
    const loginPassword = text(payload.loginPassword);
    if (loginPassword && (loginPassword.length < 4 || loginPassword.length > 128)) throw new Error('登入密碼長度必須是 4–128 個字');
    if (loginPassword && isReservedShortcutPassword(loginPassword)) throw new Error('這組密碼與內建測試密碼保留格式重複，請改用其他密碼');
    if (loginPassword && await secureEqual(loginPassword, this.env.ADMIN_LOGIN_PASSWORD)) throw new Error('這組密碼與系統管理者密碼重複，請改用其他密碼');

    const existingPrivateHash = this.localPasswordHash(account);
    let preparedHash = existingPrivateHash;
    if (loginMethod === '密碼') {
      const legacyPermission = database.tables['帳號權限'].rows.find(row => canonicalAccount(row['帳號']) === account);
      preparedHash ||= text(legacyPermission?.['密碼雜湊']);
      if (!loginPassword && !preparedHash) throw new Error('這個帳號尚未設定登入密碼，請輸入新密碼');
      if (loginPassword) {
        for (const other of database.tables['帳號權限'].rows) {
          const otherAccount = canonicalAccount(other['帳號']);
          if (!otherAccount || otherAccount === account) continue;
          const otherHash = this.localPasswordHash(otherAccount) || text(other['密碼雜湊']);
          if (otherHash && await verifyLocalPassword(loginPassword, otherHash)) throw new Error('這組登入密碼已由其他帳號使用，請改用不同密碼');
        }
        preparedHash = await hashLocalPassword(loginPassword);
      }
    }

    const result = await this.mutate('adminAccountSave', current, draft => {
      const settingsTable = draft.tables['設定'];
      const permissionTable = draft.tables['帳號權限'];
      let settingsIndex = settingsTable.rows.findIndex(row => canonicalAccount(row['帳號']) === account);
      let permissionIndex = permissionTable.rows.findIndex(row => canonicalAccount(row['帳號']) === account);

      if (Object.keys(expectedSettings).length) {
        if (settingsIndex < 0 || rowsDiffer(settingsTable.headers, expectedSettings, settingsTable.rows[settingsIndex])) throw new Error('個人設定已被其他人更新，請重新讀取後再操作');
      } else if (payload.expectSettingsMissing === true && settingsIndex >= 0) throw new Error('這個帳號已經存在，請重新讀取後再操作');
      if (Object.keys(expectedPermission).length) {
        if (permissionIndex < 0 || rowsDiffer(permissionTable.headers, expectedPermission, permissionTable.rows[permissionIndex])) throw new Error('帳號權限已被其他人更新，請重新讀取後再操作');
      } else if (payload.expectPermissionMissing === true && permissionIndex >= 0) throw new Error('帳號權限已被其他人建立，請重新讀取後再操作');

      const settings = normalizedTableRow(settingsTable.headers, requestedSettings);
      settings['帳號'] = account;
      if (!text(settings['名字'])) throw new Error('請填寫帳號姓名');
      if (text(settings['名字']).length > 60 || text(settings['顯示名']).length > 60) throw new Error('姓名與顯示名不得超過 60 個字');
      settings['顯示名'] ||= settings['名字'];
      for (const header of ['頭像連結', '頭像大圖連結', '分享音樂']) {
        if (text(settings[header]) && !isHttpUrl(settings[header])) throw new Error(`「${header}」必須是 http 或 https 網址`);
      }
      if (text(settings['音樂起始秒數'])) settings['音樂起始秒數'] = String(Math.max(0, Math.floor(Number(settings['音樂起始秒數']) || 0)));
      if (text(settings['新專案輪值'])) {
        const rotation = Number(settings['新專案輪值']);
        if (!Number.isInteger(rotation) || rotation < 1 || rotation > 99) throw new Error('新專案輪值必須是 1–99 的整數');
        settings['新專案輪值'] = String(rotation);
      }
      settings['技能'] = splitNames(settings['技能']).join(' , ');
      if (text(settings['對話框']).length > 120) throw new Error('對話框不得超過 120 個字');
      if (text(settings['深淺模式']) && !['淺色', '深色'].includes(text(settings['深淺模式']))) throw new Error('深淺模式格式不正確');

      const permission = normalizedTableRow(permissionTable.headers, requestedPermission);
      permission['帳號'] = account;
      permission['登入方式'] = loginMethod;
      const roles = ['管理者', '設計師', '一般使用者', '唯讀', '自訂'];
      if (!roles.includes(text(permission['角色範本']))) throw new Error('角色範本格式不正確');
      if (!['啟用', '停用'].includes(text(permission['狀態']))) throw new Error('帳號狀態格式不正確');
      const manager = permission['角色範本'] === '管理者';
      permission['頁面權限'] = JSON.stringify(manager ? ACCESS_PAGES : normalizedAccessList(permission['頁面權限'], ACCESS_PAGES));
      permission['功能權限'] = JSON.stringify(manager ? ACCESS_CAPABILITIES : normalizedAccessList(permission['功能權限'], ACCESS_CAPABILITIES));
      permission['更新時間'] ||= nowTaipei();
      permission['更新者'] ||= current.user || current.account;

      const settingsChanged = settingsIndex < 0 || rowsDiffer(settingsTable.headers, settingsTable.rows[settingsIndex], settings);
      const permissionChanged = permissionIndex < 0 || rowsDiffer(permissionTable.headers, permissionTable.rows[permissionIndex], permission);
      if (settingsIndex < 0) { settingsTable.rows.push(settings); settingsIndex = settingsTable.rows.length - 1; }
      else if (settingsChanged) settingsTable.rows[settingsIndex] = settings;
      if (permissionIndex < 0) { permissionTable.rows.push(permission); permissionIndex = permissionTable.rows.length - 1; }
      else if (permissionChanged) permissionTable.rows[permissionIndex] = permission;

      return {
        result: {
          ok: true,
          action: 'adminAccountSave',
          account,
          settingsRow: { _rowNumber: settingsIndex + 2, ...settings },
          permissionRow: { _rowNumber: permissionIndex + 2, ...permission, _credentialConfigured: loginMethod === '密碼' }
        },
        changed: settingsChanged || permissionChanged,
        changedTables: [settingsChanged ? '設定' : '', permissionChanged ? '帳號權限' : ''].filter(Boolean)
      };
    });
    if (!result.ok) return result;
    if (loginMethod === '密碼' && preparedHash) this.setLocalPasswordHash(account, preparedHash);
    else if (loginMethod !== '密碼') this.ctx.storage.sql.exec('DELETE FROM local_password_accounts WHERE account = ?', account);
    return result;
  }

  private async adminAccountDelete(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireAccess(database, session, 'database.manage');
    const account = canonicalAccount(payload.account);
    if (!account) throw new Error('缺少要刪除的帳號');
    if (account === canonicalAccount(current.account)) throw new Error('不可刪除目前登入中的管理帳號');
    if (account === SHORTCUT_ADMIN_ACCOUNT) throw new Error('系統管理者帳號不可刪除');
    const permission = database.tables['帳號權限'].rows.find(row => canonicalAccount(row['帳號']) === account);
    if (text(permission?.['角色範本']) === '管理者') throw new Error('管理者帳號不可直接刪除，請先調整角色');
    const expectedSettings = asRow(payload.expectedSettingsRow);
    const expectedPermission = asRow(payload.expectedPermissionRow);
    const result = await this.mutate('adminAccountDelete', current, draft => {
      const settingsTable = draft.tables['設定'];
      const permissionTable = draft.tables['帳號權限'];
      const settingsIndex = settingsTable.rows.findIndex(row => canonicalAccount(row['帳號']) === account);
      const permissionIndex = permissionTable.rows.findIndex(row => canonicalAccount(row['帳號']) === account);
      if (settingsIndex < 0 && permissionIndex < 0) throw new Error('找不到要刪除的帳號');
      if (Object.keys(expectedSettings).length && (settingsIndex < 0 || rowsDiffer(settingsTable.headers, expectedSettings, settingsTable.rows[settingsIndex]))) throw new Error('個人設定已被其他人更新，請重新讀取後再操作');
      if (Object.keys(expectedPermission).length && (permissionIndex < 0 || rowsDiffer(permissionTable.headers, expectedPermission, permissionTable.rows[permissionIndex]))) throw new Error('帳號權限已被其他人更新，請重新讀取後再操作');
      const names = new Set<string>();
      if (settingsIndex >= 0) names.add(text(settingsTable.rows[settingsIndex]['名字']));
      if (settingsIndex >= 0) settingsTable.rows.splice(settingsIndex, 1);
      if (permissionIndex >= 0) permissionTable.rows.splice(permissionIndex, 1);
      const reelsBefore = draft.tables.reels.rows.length;
      draft.tables.reels.rows = draft.tables.reels.rows.filter(row => !names.has(text(row['名字'])));
      const deletedReels = reelsBefore - draft.tables.reels.rows.length;
      return {
        result: { ok: true, action: 'adminAccountDelete', account, deletedReels },
        changedTables: ['設定', '帳號權限', ...(deletedReels ? ['reels'] : [])]
      };
    });
    if (!result.ok) return result;
    this.deleteAccountPrivateState(account);
    return result;
  }

  // 從 Excel 名冊批次建立帳號：整批只用同一個角色範本，帳號／姓名格式不對或已存在的
  // 那幾筆直接略過（不覆蓋既有帳號的個人化設定），整批成功的部分只送出一次 commit。
  private async adminAccountBulkImport(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireAccess(database, session, 'database.manage');
    const employees = asRows(payload.employees);
    if (!employees.length) throw new Error('沒有可匯入的名單');
    if (employees.length > 200) throw new Error('單次匯入最多 200 筆');
    const role = text(payload.role) || '一般使用者';
    const template = ACCESS_ROLE_TEMPLATES[role];
    if (!template) throw new Error('角色範本格式不正確');

    return this.mutate('adminAccountBulkImport', current, draft => {
      const settingsTable = draft.tables['設定'];
      const permissionTable = draft.tables['帳號權限'];
      const existing = new Set(
        [...settingsTable.rows, ...permissionTable.rows].map(row => canonicalAccount(row['帳號'])).filter(Boolean)
      );
      const created: string[] = [];
      const skipped: { account: string; name: string; reason: string }[] = [];

      for (const item of employees) {
        const name = text(item['名字'] ?? item.name);
        const rawAccount = text(item['帳號'] ?? item.account ?? item.email);
        const account = canonicalAccount(rawAccount);
        if (!account || !isAllowedLoginAccount(account)) { skipped.push({ account: rawAccount, name, reason: '帳號必須使用 @emctaipei.com 公司信箱（呈鈺顧問為 @jadeit.cc）' }); continue; }
        if (!name) { skipped.push({ account, name, reason: '缺少姓名' }); continue; }
        if (name.length > 60) { skipped.push({ account, name, reason: '姓名不得超過 60 個字' }); continue; }
        if (existing.has(account)) { skipped.push({ account, name, reason: '帳號已存在，略過' }); continue; }
        existing.add(account);

        const settings = normalizedTableRow(settingsTable.headers, {});
        settings['帳號'] = account;
        settings['名字'] = name;
        settings['顯示名'] = name;
        settings['部門'] = normalizeDepartmentName(item['部門'] ?? item.department);
        settings['組別'] = text(item['組別'] ?? item.group);
        settingsTable.rows.push(settings);

        const permission = normalizedTableRow(permissionTable.headers, {});
        permission['帳號'] = account;
        permission['登入方式'] = '公司信箱';
        permission['角色範本'] = role;
        permission['狀態'] = '啟用';
        permission['頁面權限'] = JSON.stringify(template.pages);
        permission['功能權限'] = JSON.stringify(template.capabilities);
        permission['更新時間'] = nowTaipei();
        permission['更新者'] = current.user || current.account;
        permissionTable.rows.push(permission);

        created.push(account);
      }

      const result = { ok: true, action: 'adminAccountBulkImport', created, skipped };
      if (!created.length) return { result, changed: false };
      return { result, changedTables: ['設定', '帳號權限'] };
    });
  }

  private async adminDesignerSave(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireAccess(database, session, 'database.manage');
    const account = canonicalAccount(payload.account);
    const profile = asRow(payload.profile || payload.settings);
    const expected = asRow(payload.expectedSettingsRow);
    const group = text(profile.group || profile.designType || profile['組別']);
    if (!account) throw new Error('請選擇設計師帳號');
    if (!['平面', '影音'].includes(group)) throw new Error('設計師組別必須是平面或影音');
    const mappings = normalizedSkillMappings(profile.skillMappings || profile['技能表單設定']);
    if (!mappings.length) mappings.push({ name: '平面', type: '平面', stage: '後製' });
    if (mappings.some(item => item.name.length > 40 || item.type.length > 40 || item.stage.length > 40)) throw new Error('技能、設計種類與階段不得超過 40 個字');
    for (const [key, label] of [['avatar', '頭像連結'], ['poster', '頭像大圖連結'], ['musicUrl', '分享音樂']] as const) {
      if (text(profile[key]) && !isHttpUrl(profile[key])) throw new Error(`「${label}」必須是 http 或 https 網址`);
    }
    if (text(profile.quote).length > 120) throw new Error('對話框不得超過 120 個字');
    return this.mutate('adminDesignerSave', current, draft => {
      const table = draft.tables['設定'];
      const row = table.rows.find(item => canonicalAccount(item['帳號']) === account);
      if (!row) throw new Error('找不到此帳號；請先在帳號設定建立帳號');
      if (Object.keys(expected).length && rowsDiffer(table.headers, expected, row)) throw new Error('設計師資料已被其他人更新，請重新讀取後再操作');
      row['組別'] = group;
      row['設計師顯示'] = 'v';
      row['頭像連結'] = text(profile.avatar);
      row['頭像大圖連結'] = text(profile.poster);
      row['分享音樂'] = text(profile.musicUrl);
      row['音樂起始秒數'] = String(Math.max(0, Math.floor(Number(profile.musicStartAt) || 0)));
      row['技能'] = mappings.map(item => item.name).join(' , ');
      row['技能表單設定'] = JSON.stringify(mappings);
      row['對話框'] = text(profile.quote);
      if ('replyTemplates' in profile) {
        const templates = normalizedReplyTemplates(profile.replyTemplates);
        row['回信範本設定'] = JSON.stringify(templates);
        row['預設回信範本'] = normalizedReplyTemplateDefault(profile.replyTemplateDefault, templates);
      }
      if ('nicknameMap' in profile) {
        row['稱呼對照'] = JSON.stringify(normalizeNicknameMapValue(profile.nicknameMap));
      }
      if ('signaturePresets' in profile) {
        const presets = normalizeSignaturePresetsValue(profile.signaturePresets);
        row['簽名檔清單'] = JSON.stringify(presets);
        row['預設簽名檔'] = normalizeSignaturePresetDefaultValue(profile.signaturePresetDefault, presets);
      }
      row['新專案輪值'] = String(Math.max(1, Math.floor(Number(profile.rotation) || 99)));
      designerRowsForGroup(draft, group).forEach((item, index) => { item['新專案輪值'] = String(index + 1); });
      return {
        result: { ok: true, action: 'adminDesignerSave', account, settingsRow: { ...row }, changedTables: ['設定'] },
        changedTables: ['設定']
      };
    });
  }

  private async adminDesignerRemove(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireAccess(database, session, 'database.manage');
    const account = canonicalAccount(payload.account);
    const expected = asRow(payload.expectedSettingsRow);
    if (!account) throw new Error('缺少要移除的設計師帳號');
    return this.mutate('adminDesignerRemove', current, draft => {
      const table = draft.tables['設定'];
      const row = table.rows.find(item => canonicalAccount(item['帳號']) === account);
      if (!row || !isDesignerSettingsRow(row)) throw new Error('找不到啟用中的設計師');
      if (Object.keys(expected).length && rowsDiffer(table.headers, expected, row)) throw new Error('設計師資料已被其他人更新，請重新讀取後再操作');
      const group = text(row['組別']);
      row['設計師顯示'] = 'x';
      row['新專案輪值'] = '';
      designerRowsForGroup(draft, group).forEach((item, index) => { item['新專案輪值'] = String(index + 1); });
      return {
        result: { ok: true, action: 'adminDesignerRemove', account, name: text(row['名字']), changedTables: ['設定'] },
        changedTables: ['設定']
      };
    });
  }

  private organizationKind(value: unknown): '部門' | '組別' {
    const kind = text(value);
    if (kind !== '部門' && kind !== '組別') throw new Error('組織選項種類格式不正確');
    return kind;
  }

  private async adminOrganizationOptionSave(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireAccess(database, session, 'database.manage');
    const kind = this.organizationKind(payload.kind || payload['種類']);
    const oldName = text(payload.oldName);
    const name = text(payload.name || payload['名稱']);
    if (!name) throw new Error(`請輸入${kind}名稱`);
    if (name.length > 40) throw new Error(`${kind}名稱不得超過 40 個字`);
    return this.mutate('adminOrganizationOptionSave', current, draft => {
      const options = draft.tables['組織選項'];
      const duplicate = options.rows.find(row => text(row['種類']) === kind && text(row['名稱']) === name && text(row['名稱']) !== oldName);
      if (duplicate) throw new Error(`這個${kind}名稱已經存在`);
      let option = options.rows.find(row => text(row['種類']) === kind && text(row['名稱']) === oldName);
      if (!option) {
        option = Object.fromEntries(options.headers.map(header => [header, ''])) as Row;
        option['代碼'] = `${kind}:${crypto.randomUUID()}`;
        option['種類'] = kind;
        option['排序'] = String(options.rows.filter(row => text(row['種類']) === kind).length + 1);
        options.rows.push(option);
      }
      option['名稱'] = name;
      let affectedAccounts = 0;
      if (oldName && oldName !== name) {
        for (const row of draft.tables['設定'].rows) {
          if (text(row[kind]) === oldName) { row[kind] = name; affectedAccounts += 1; }
        }
      }
      return { result: { ok: true, action: 'adminOrganizationOptionSave', kind, oldName, name, affectedAccounts, option }, changedTables: ['組織選項', ...(affectedAccounts ? ['設定'] : [])] };
    });
  }

  private async adminOrganizationOptionDelete(payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireAccess(database, session, 'database.manage');
    const kind = this.organizationKind(payload.kind || payload['種類']);
    const name = text(payload.name || payload['名稱']);
    if (!name) throw new Error(`缺少要刪除的${kind}名稱`);
    return this.mutate('adminOrganizationOptionDelete', current, draft => {
      const options = draft.tables['組織選項'];
      const before = options.rows.length;
      options.rows = options.rows.filter(row => !(text(row['種類']) === kind && text(row['名稱']) === name));
      let affectedAccounts = 0;
      for (const row of draft.tables['設定'].rows) {
        if (text(row[kind]) === name) { row[kind] = ''; affectedAccounts += 1; }
      }
      if (before === options.rows.length && !affectedAccounts) throw new Error(`找不到這個${kind}名稱`);
      return { result: { ok: true, action: 'adminOrganizationOptionDelete', kind, name, affectedAccounts }, changedTables: ['組織選項', ...(affectedAccounts ? ['設定'] : [])] };
    });
  }

  private async adminMutation(action: string, payload: ApiPayload, database: DatabaseSnapshot, session: SessionRecord | null): Promise<ApiResult> {
    const current = this.requireAccess(database, session, 'database.manage');
    const tableName = text(payload.table);
    const table = database.tables[tableName];
    if (!table || !ADMIN_TABLE_ORDER.includes(tableName)) throw new Error(`未知資料表：${tableName}`);
    if (action === 'adminTableInsert' && tableName === 'database') throw new Error('請使用「填寫設計需求」表單新增案件');
    const incoming = asRow(payload.row);
    const expected = asRow(payload.expectedRow);
    return this.mutate(action, current, draft => {
      const target = draft.tables[tableName];
      const primaryKey = target.primaryKey;
      let index = -1;
      if (action !== 'adminTableInsert') {
        if (primaryKey) {
          const key = text(expected[primaryKey] || incoming[primaryKey] || payload.key);
          index = target.rows.findIndex(row => text(row[primaryKey]) === key);
        } else index = Number(payload.rowNumber || expected._rowNumber || payload.key) - 2;
        if (!Number.isInteger(index) || index < 0 || index >= target.rows.length) throw new Error(`找不到要${action === 'adminTableDelete' ? '刪除' : '編輯'}的資料`);
        if (Object.keys(expected).length) {
          const currentRow = target.rows[index];
          const changed = target.headers.some(header => text(expected[header]) !== text(currentRow[header]));
          if (changed) throw new Error('資料已被其他人更新，請重新讀取後再操作');
        }
      }
      if (action === 'adminTableDelete') {
        const [deleted] = target.rows.splice(index, 1);
        if (tableName === '加權計分標準') recalculateDatabaseWeights(draft);
        if (tableName === '修改統計表') recalculateDatabaseModificationCounts(draft);
        // 後台直接刪掉 database 的案件列時，附屬資料也要一起清掉，理由跟前台刪除案件完全相同
        // （見 removeCaseDependentRows 的說明），否則同樣會留下孤兒資料等著被下一個同編號的新案件撿走。
        const removedForCase = tableName === 'database'
          ? removeCaseDependentRows(draft, text(deleted['案件編號']))
          : { modificationRows: 0, supplementRows: 0 };
        const syncsDatabase = tableName === '加權計分標準' || tableName === '修改統計表';
        const changedTables = syncsDatabase
          ? [tableName, 'database']
          : [tableName, ...(removedForCase.modificationRows ? ['修改統計表'] : []), ...(removedForCase.supplementRows ? ['補充資料連結'] : [])];
        return { result: { ok: true, action, table: tableName, rowNumber: index + 2, deleted: { _rowNumber: index + 2, ...deleted }, removedModificationRows: removedForCase.modificationRows, removedSupplementRows: removedForCase.supplementRows }, changedTables };
      }
      const normalized = Object.fromEntries(target.headers.map(header => [header, text(incoming[header])])) as Row;
      if (primaryKey && !text(normalized[primaryKey])) throw new Error(`「${primaryKey}」不得空白`);
      if (primaryKey) {
        const duplicate = target.rows.findIndex((row, rowIndex) => rowIndex !== index && text(row[primaryKey]) === text(normalized[primaryKey]));
        if (duplicate >= 0) throw new Error(`「${primaryKey}」不可重複`);
      }
      if (action === 'adminTableInsert') {
        // 後台「+ 新增客戶別」走的是這條通用插入路徑，不是 addCustomer。預設名單只在欄位留空時補上，
        // 使用者如果在新增時就明確指定了名單，一律以他指定的為準（空字串代表「沒填」，不是「刻意清空」
        // ——真的要清空是在編輯器裡取消勾選後儲存，那走的是 adminTableUpdate）。
        if (tableName === '客戶別') {
          const defaults = newCustomerDefaults(draft, current);
          if (!accessList(normalized['部門組別']).length) normalized['部門組別'] = JSON.stringify(defaults.visibleUnits);
          if (!accessList(normalized['專案負責人']).length) normalized['專案負責人'] = JSON.stringify(defaults.ownerRules);
          if (!accessList(normalized['預設信箱']).length) normalized['預設信箱'] = JSON.stringify(DEFAULT_CUSTOMER_CC_EMAILS);
        }
        target.rows.push(normalized);
        index = target.rows.length - 1;
      } else {
        const unchanged = target.headers.every(header => text(target.rows[index][header]) === text(normalized[header]));
        if (unchanged) return { result: { ok: true, action, table: tableName, rowNumber: index + 2, row: { _rowNumber: index + 2, ...normalized } }, changed: false };
        target.rows[index] = normalized;
      }
      if (tableName === '加權計分標準') recalculateDatabaseWeights(draft);
      if (tableName === '修改統計表') recalculateDatabaseModificationCounts(draft);
      const syncsDatabase = tableName === '加權計分標準' || tableName === '修改統計表';
      return { result: { ok: true, action, table: tableName, rowNumber: index + 2, row: { _rowNumber: index + 2, ...normalized } }, changedTables: syncsDatabase ? [tableName, 'database'] : [tableName] };
    });
  }
}
