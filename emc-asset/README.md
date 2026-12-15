# EMC Asset｜凱曜網路資產管理系統

React（Vite）前端 `web/` ＋ Cloudflare Worker `src/index.js` ＋ D1（`emc-asset`，圖片也存在 D1 的 `images` 表）。網址 https://asset.emc-art.com 。

## 登入（必做，否則所有 API 一律拒絕）
密碼不放在程式或 repo，用 secret 設定（部署後在有 Cloudflare 登入的電腦執行）：
```bash
cd emc-asset && npm install
npx cf workers secrets update SESSION_SECRET --worker emc-asset   # 任意長亂數字串（簽 cookie 用）
npx cf workers secrets update ADMIN_PASSWORD --worker emc-asset   # 管理部：可匯入、編輯
npx cf workers secrets update STAFF_PASSWORD --worker emc-asset   # 同仁：只能檢視（可不設）
```
（或 `npx wrangler secret put <名稱>`）。登入 cookie 12 小時有效。

## 匯入資產清冊（管理部）
登入後左側「匯入清冊」→ 選 .xlsx → 勾要匯入的分頁 → 開始匯入。
- 檔案在**瀏覽器**內解析（`web/src/xlsx.js`），圖片縮到最長邊 900px 後傳給 Worker 存 D1；資料不經過 repo。
- 自動辨識表頭（編號／品名／項目／設備／品牌／型號／數量／採購單位／採購日期／金額／保固／位置／保管人／部門／備註…），其餘欄位收進「規格」。分頁名稱含「報廢」→ 狀態「已報廢」；借出登記表、編列代碼、暫存清單預設略過。
- 重複上傳同規格檔案：以「類別|編號」（沒編號則「分頁#列」）比對，已存在的只更新資料，**不覆蓋人工改過的狀態、保管人、位置**。
- 測試解析（真實檔案不放進 repo）：`cd web && node test/parse.test.mjs <xlsx…>`。

## 開發／部署
- 本機：`cd emc-asset && npm run dev`（先建前端再 `wrangler dev`；`.dev.vars` 放測試密碼，已在 .gitignore）。
- 推 `main` 且 `emc-asset/**` 有變動 → `deploy-emc-asset.yml` 建前端 → `cf build` → `cf deploy`。
- D1 資料表結構見 `schema.sql`（已套用；改結構要另外套用到正式庫）。

## 目前功能與待做
- 已有：登入、資產列表（搜尋／類別／狀態篩選／分頁）、詳情（含圖片、異動紀錄）、管理者編輯（名稱、品牌、位置、保管人、狀態、備註）、匯入。
- 待做：領用與歸還、盤點、維修、報廢流程、QR 標籤、借用、報表（舊預覽版有 QR／領歸介面，重建版尚未移植）。
