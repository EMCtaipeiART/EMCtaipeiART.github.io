# EMC Asset｜凱曜網路資產管理系統

第一階段預覽版（2026-12-15 由使用者提供的 `emc-asset-cloudflare.zip` 匯入）。

## 現況
- `public/` ＝ 已建置好的前端（React + Vite + PGlite）。**只有編譯後的檔案，沒有原始碼**；資料存在使用者瀏覽器（OPFS／PGlite），沒有後端、換瀏覽器看不到同一份資料。
- 功能：資產清單、單筆入庫＋QR 標籤、領用與歸還；三欄式後台（左導覽／中清單或表單／右詳情），品牌綠 `#00875A`。
- `public/_headers`：noindex、禁 iframe、`/assets/*` 長快取；`public/robots.txt` 全擋；`public/_redirects` 為 SPA 回退。
- 尚未設網域、尚未部署、**沒有自動部署 workflow**（避免未確認就上線）。

## 本機預覽
```bash
cd emc-asset && npm install && npm run dev   # = cf dev
```

## 部署（需要時再做）
```bash
cd emc-asset && npm install && npm run deploy:dry && npm run deploy
```
要綁網域就在 `cloudflare.config.ts` 加 `domains: ["asset.emc-art.com"]`（網域待使用者決定）。

## 下一步（待決定）
1. 取得前端原始碼（zip 內只有編譯檔，要繼續改畫面必須有原始碼，或改為在此重建）。
2. 第二階段後端：Worker + D1（資產、領用紀錄、使用者），比照 `lens-shop/` 的結構；登入方式（Google／密碼）待定。
3. 其餘模組：盤點、維修、報廢、折舊、匯入匯出、權限。
