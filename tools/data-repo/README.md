# 私有資料 repo 搬移準備

此目錄是範本；目前公開 repo 的 workflow 不受影響。兩個 workflow 必須放在私有資料 repo 的 `.github/workflows/`，並確認程式 repo 與 ref 仍正確。私有 repo 的 Actions 需允許 `contents: write`，程式 repo 必須可供 runner 讀取。兩個 workflow 共用 concurrency，推送衝突時從預設分支重新計算；手動歸檔預設 dry run。快照每小時也會補算，沒有 Pages 部署。

## 切換

1. 安排寫入暫停，先備份最新資料及私有 repo 預設分支；確認沒有其他寫入者。執行 `node tools/data-repo/migrate.mjs <空的目標資料夾>`，會複製 `backend/data` 和 `data`，逐檔 SHA-256 驗證，不覆寫既有檔案。搬移前後需保持來源不變；中途失敗請清理目標後重新執行。
2. 將複製結果及兩個資料 workflow 範本放入私有 repo，保留原有路徑，先不要啟用寫入排程。檢查 repo、分支及 Actions 權限。將 `site-pages.yml` 放入公開程式 repo 的 `.github/workflows/`，啟用後以 workflow_dispatch 測試 Pages，確認網站發布成功及產物沒有 `backend/data`、`data`、`backups`。確認新發布正常後，停用公開 repo 的 `update-database-archive.yml` 與 `archive-old-cases.yml`，避免舊流程繼續發布或寫入；再啟用私有 repo 的兩個資料 workflow。切換期間避免同時執行兩個 Pages 發布流程。
3. Worker 的 `GITHUB_OWNER`、`GITHUB_REPO`、`GITHUB_BRANCH` 指向私有資料 repo 和分支；`GITHUB_DATABASE_PATH` 保持 `backend/data/db.json`（若目標路徑不同則調整）。`CODE_GITHUB_OWNER`、`CODE_GITHUB_REPO`、`CODE_GITHUB_BRANCH` 保持公開程式 repo。設定有私有資料 repo Contents 讀寫權限的 `GITHUB_TOKEN`；確認既有程式 repo commit API 存取也可用。按既有程序部署設定並恢復寫入。
4. 執行私有 repo 歸檔 workflow 的 dry run，驗證手動快照及排程、提交與推送；檢查最新資料庫、歷史查詢、授權資料檔、稽核及備份讀寫。確認 revision 和檔案雜湊，以及網站更新紀錄仍來自程式 repo。

## 回復

再次暫停寫入與私有 repo 排程，備份私有 repo 的最新狀態，先將最新資料安全同步回原資料來源並驗證，再還原 Worker 的 `GITHUB_*` 與憑證。若必須恢復舊發布流程，先停用 `site-pages` 並等待執行結束，再啟用原本的快照及歸檔 workflow；舊流程會重新發布資料，必須先評估公開風險。確認資料、讀寫及 Pages 後恢復服務。切勿直接切回過期資料。

## 限制

指定 commit 的管理頁讀取經 Worker 存取資料 repo，必須具有 `database.manage`。頁面中的 commit 來自寫入回應與分頁刷新訊息，沒有獨立的 commit 清單。公開 repo／Pages 上既有資料及 Git 歷史不會因切換而消失，須另行規劃清理及存取；NAS 與其他外部直接讀取者也須逐一盤點。

新 Pages 產物移除全部三個資料目錄，不保留例外。封存版 2D 辦公室直接讀取公開歷史資料庫，移除後無法更新歷史案件衍生的等級、稱號、EXP、進度與人物卡案件資料。首頁等級和作品牆、歷史統計目前走登入後的 Worker 讀取，404 補充資料連結走 Worker 解析；這些功能依賴 Worker、登入及私有 repo 正確設定。目錄中的三個追蹤檔案是歷史資料、等級及作品索引，未發現網站直接使用其中圖片；其他直接存取這些路徑的外部使用者會失效。動態儲存的圖片網址仍需切換前逐項驗證，不可因此直接公開含個資的資料。
