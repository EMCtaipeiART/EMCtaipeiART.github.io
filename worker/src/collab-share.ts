// 合作統計的唯讀分享連結：拿到連結的人不用登入，但只拿得到這一頁畫面需要的欄位。
// 限定客戶的連結在這裡就把其他客戶濾掉，前端拿不到。
type Row = Record<string, unknown>;

export type CollabShare = { id: string; label: string; client: string; clients?: string[]; createdAt: string; createdBy: string; expiresAt: number };

export const COLLAB_SHARE_PREFIX = 'collabShare:';

const CASE_FIELDS = ['案件編號', '客戶別', '專案名稱', '專案負責人', '設計種類', '階段', '項目細節', '項目數量', '數量', '開始日期', '結束日期', '填單時間', '時間標記', '設計負責人', '狀態', '加權', '修改次數'];
const SETTING_FIELDS = ['名字', '原始名字', '顯示名', '部門', '組別', '隱藏人物', '設計師顯示', '新專案輪值'];

const str = (value: unknown) => String(value ?? '').trim();
const pick = (row: Row, fields: string[]): Row => Object.fromEntries(fields.filter(field => row[field] !== undefined).map(field => [field, row[field]]));

function mergeCases(history: Row[], current: Row[]): Row[] {
  const rows = [...history];
  const index = new Map<string, number>();
  const seenHistory = new Map<string, number>();
  rows.forEach((row, i) => {
    const id = str(row['案件編號']);
    if (!id) return;
    const n = (seenHistory.get(id) || 0) + 1;
    seenHistory.set(id, n);
    index.set(`${id}#${n}`, i);
  });
  const seen = new Map<string, number>();
  for (const row of current) {
    const id = str(row['案件編號']);
    const n = (seen.get(id) || 0) + 1;
    seen.set(id, n);
    const at = index.get(`${id}#${n}`);
    if (at === undefined) rows.push(row);
    else rows[at] = { ...rows[at], ...row };
  }
  return rows;
}

function sentImages(value: unknown): string {
  try {
    const list = JSON.parse(str(value) || '[]');
    if (!Array.isArray(list)) return '[]';
    return JSON.stringify(list
      .filter(item => !item?.unsent)
      .map(item => ({ url: str(item?.url ?? item), fileName: str(item?.fileName) }))
      .filter(item => /^https?:\/\//.test(item.url)));
  } catch { return '[]'; }
}

export function collabShareData(options: { clients: string[]; history: Row[]; current: Row[]; settings: Row[]; modifications: Row[]; minYear: number }) {
  const { minYear } = options;
  const allowed = new Set(options.clients);
  const rows = mergeCases(options.history, options.current)
    .filter(row => !allowed.size || allowed.has(str(row['客戶別'])))
    .filter(row => {
      const year = Number(str(row['開始日期'] || row['填單時間'] || row['時間標記']).match(/\d{4}/)?.[0] || 0);
      return year >= minYear;
    })
    .map(row => {
      const next = pick(row, CASE_FIELDS);
      // 負責人欄位有時帶信箱，只留名字
      next['專案負責人'] = str(next['專案負責人']).replace(/<[^>]*>/g, '').replace(/@[^\s,，、]+/g, '').trim();
      return next;
    });
  const ids = new Set(rows.map(row => str(row['案件編號'])));
  const images = options.modifications
    .filter(record => ids.has(str(record['案件編號'])))
    .map(record => ({ '案件編號': record['案件編號'], '修改次數': record['修改次數'], '圖片連結': sentImages(record['圖片連結']) }))
    .filter(record => record['圖片連結'] !== '[]');
  const settings = options.settings.map(row => ({ ...pick(row, SETTING_FIELDS), '帳號': str(row['帳號']).replace(/@.*$/, '') }));
  return { rows, settings, images };
}
