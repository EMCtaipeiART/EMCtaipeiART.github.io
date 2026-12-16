CREATE TABLE IF NOT EXISTS images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mime TEXT NOT NULL,
  data BLOB NOT NULL,
  thumb BLOB,                        -- 列表用縮圖（200px）
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,          -- 匯入比對鍵：編號，沒有編號則「分頁#列」
  asset_no TEXT,
  category TEXT,                     -- 來源分頁／類別
  name TEXT NOT NULL,
  brand TEXT,
  model TEXT,
  qty TEXT,
  vendor TEXT,
  purchase_date TEXT,
  price TEXT,
  warranty TEXT,
  location TEXT,
  custodian TEXT,
  department TEXT,
  status TEXT NOT NULL DEFAULT 'in_use',  -- in_use / in_stock / repair / disposed
  note TEXT,
  spec TEXT,                         -- 其他欄位（JSON）
  image_id INTEGER,
  source TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_assets_cat ON assets(category);
CREATE INDEX IF NOT EXISTS idx_assets_status ON assets(status);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL,
  action TEXT NOT NULL,
  detail TEXT,
  actor TEXT,
  at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_events_asset ON events(asset_id);
-- 第二、三階段：借用／維修／盤點／報廢共用一張紀錄表
CREATE TABLE IF NOT EXISTS records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,                -- loan / repair / disposal / audit / audit_item
  asset_id INTEGER,                  -- audit 任務本身沒有資產
  ref INTEGER,                       -- audit_item 指向 audit 任務
  status TEXT NOT NULL DEFAULT 'open', -- open / closed / rejected；audit_item：pending / found / missing
  who TEXT,                          -- 借用人／維修廠商／申請人
  a TEXT,                            -- loan 預計歸還日／repair 故障說明／disposal 原因／audit 任務名稱
  b TEXT,                            -- repair 費用／audit 範圍（類別）
  note TEXT,
  prev TEXT,                         -- loan／repair 開始前的資產狀態（結案時還原用）
  actor TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  closed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_rec_kind ON records(kind, status);
CREATE INDEX IF NOT EXISTS idx_rec_asset ON records(asset_id);
CREATE INDEX IF NOT EXISTS idx_rec_ref ON records(ref);
CREATE INDEX IF NOT EXISTS idx_assets_image ON assets(image_id);

-- 公司通訊錄（借用人／領用人下拉；資料由管理者匯入，不放進 Git）
CREATE TABLE IF NOT EXISTS staff (emp_no TEXT PRIMARY KEY, name TEXT NOT NULL, dept TEXT, team TEXT, title TEXT, en TEXT);

-- 資料待補規則、套組、整組借用
CREATE TABLE IF NOT EXISTS cat_rules (category TEXT PRIMARY KEY, need_location INTEGER NOT NULL DEFAULT 1, need_custodian INTEGER NOT NULL DEFAULT 0, need_warranty INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS kits (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, note TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS kit_items (kit_id INTEGER NOT NULL, asset_id INTEGER NOT NULL, PRIMARY KEY (kit_id, asset_id));
CREATE TABLE IF NOT EXISTS loan_sets (id INTEGER PRIMARY KEY AUTOINCREMENT, kit_id INTEGER, name TEXT, who TEXT, due TEXT, actor TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
