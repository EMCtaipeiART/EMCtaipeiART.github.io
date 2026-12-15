CREATE TABLE IF NOT EXISTS images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mime TEXT NOT NULL,
  data BLOB NOT NULL,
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
