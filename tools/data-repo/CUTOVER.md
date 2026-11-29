# 切換手冊：資料搬到私有儲存庫（emc-design-data）

挑沒人使用的時段，預留 1 小時。每一步驗收通過才做下一步。指令在 Windows PowerShell 執行。
分支 `prep/cutover-private-data` 已含：維護模式、`verify.mjs`、兩份修補檔、本手冊。

## 0. 前提（不成立就停）

- iMac 已執行 `node scripts/publish_nas_update.mjs`，GitHub 上出現 `release: NAS 爬蟲更新` commit。
- 發布 10 分鐘後，每台電腦的 `~/Library/Logs/machi-nas-watcher.log` 沒有「暫時退回舊資料來源」警告，圖片備份正常。很舊的安裝要重跑安裝程式；iMac 主機要 `git pull`。
- 沒有其他程式直接讀 `db.json`（例如獨立儲存庫 `emc-ai-stage-classifier`，需先查看）。

## 1. 合併準備分支並部署（行為不變）

```powershell
git fetch origin; git worktree add --detach C:\emc-cutover origin/main
```
在該資料夾 `git merge origin/prep/cutover-private-data`，依 CLAUDE.md 連結 `node_modules`，跑 `worker` 測試，`git push origin HEAD:main`，再到 `worker` 執行：

```powershell
node node_modules/wrangler/bin/wrangler.js deploy
```
驗收：網站可登入、存檔正常。回復：revert 合併後重新部署。

## 2. 凍結寫入

1. GitHub 網站 → Actions → 停用（Disable workflow）`Sync history database…` 與 `archive-old-cases`。它們會自己提交資料；前者也是目前的網站發布流程。
2. 開維護模式（在 `worker` 資料夾）：
```powershell
node node_modules/wrangler/bin/wrangler.js deploy --var MAINTENANCE_MODE:on
```
驗收：改任一案件出現「系統維護中」；查看仍正常。等 2 分鐘後確認 main 沒有新的 `data:` commit。
回復：不帶 `--var` 重新部署，啟用兩個 workflow。

## 3. 複製、比對、推到私有儲存庫

```powershell
git -C C:\emc-cutover pull --rebase origin main
```
```powershell
node C:\emc-cutover\tools\data-repo\migrate.mjs C:\emc-data
```
```powershell
node C:\emc-cutover\tools\data-repo\verify.mjs C:\emc-cutover C:\emc-data
```
必須顯示 `"ok": true` 且兩邊 revision 相同。接著把 `tools\data-repo\update-database-archive.yml`、`archive-old-cases.yml` 複製到 `C:\emc-data\.github\workflows\`，檢查裡面的程式儲存庫與分支名稱，然後：

```powershell
git -C C:\emc-data init -b main; git -C C:\emc-data add -A; git -C C:\emc-data commit -m "搬移資料"
```
```powershell
git -C C:\emc-data remote add origin https://github.com/EMCtaipeiART/emc-design-data.git; git -C C:\emc-data push -u origin main
```
私有儲存庫 Settings → Actions → General → Workflow permissions 選 Read and write（由擁有者操作）。
驗收：GitHub 上看得到檔案且標示 Private。回復：停在這步不影響網站（照步驟 2 回復）。

## 4. 切換

在 `C:\emc-cutover`：
```powershell
git apply tools/data-repo/patches/01-switch-data-repo.patch
```
跑 `worker` 測試（應全部通過），commit、push 到 main（會觸發新的 `site-pages` 發布網站），再部署 Worker（**不帶** `--var`，維護模式隨之關閉）。

驗收清單：
- Actions 的「Deploy website to GitHub Pages」成功，網站正常。
- `https://emc-art.com/backend/data/db.json` 回 404。
- 登入首頁、儀表板、歷史資料庫管理、資料庫後台，資料正確。
- 改一筆案件 → 私有儲存庫出現新 commit，公開儲存庫沒有新的 `data:` commit。
- 小幫手查得到舊案件；NAS 備份一張圖成功。
- 私有儲存庫手動執行歸檔 workflow（dry run）成功。

回復：
- 私有儲存庫**還沒有**新資料：revert 切換 commit、部署 Worker、啟用舊 workflow。
- **已有**新資料：先開維護模式，把私有儲存庫的 `backend/data`、`data` 複製回公開儲存庫並用 `verify.mjs` 比對，再做上一行。不可直接切回舊資料。

## 5. 觀察至少一天後：關閉剩下的公開讀取

```powershell
git apply tools/data-repo/patches/02-close-public.patch
```
```powershell
git rm -r backend/data data
```
跑 `npm run smoke` 與 `worker` 測試，commit、push、部署 Worker。
驗收：不登入呼叫 `bundle`、`listModificationRecords` 被拒；NAS 仍正常；公開儲存庫目前版本已無資料檔。
回復：只修受保護路徑，不重新公開資料。

## 6. 尚未處理

- 公開儲存庫的 **Git 歷史仍含舊資料**（建議換新公開儲存庫，另行規劃）；已被下載的副本無法收回。
- 作品索引腳本（`scripts/works_*.mjs`）寫入 `data/`，搬走後要指到私有儲存庫的本機複本。
- 後台以舊 commit 查詢，只查得到私有儲存庫建立之後的版本。
- 封存 2D 版依歷史資料計算的等級不再更新。
- NAS 程式裡的舊來源退回分支可在下一次發布移除。
