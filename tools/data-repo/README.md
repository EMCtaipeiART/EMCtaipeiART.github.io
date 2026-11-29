# 私有資料 repo 搬移準備

此目錄是範本；目前公開 repo 的 workflow 不受影響。兩個 workflow 必須放在私有資料 repo 的 `.github/workflows/`，並確認程式 repo 與 ref 仍正確。私有 repo 的 Actions 需允許 `contents: write`，程式 repo 必須可供 runner 讀取。兩個 workflow 共用 concurrency，推送衝突時從預設分支重新計算；手動歸檔預設 dry run。快照每小時也會補算，沒有 Pages 部署。

## 切換

1. 安排寫入暫停，先備份最新資料及私有 repo 預設分支；確認沒有其他寫入者。執行 `node tools/data-repo/migrate.mjs <空的目標資料夾>`，會複製 `backend/data` 和 `data`，逐檔 SHA-256 驗證，不覆寫既有檔案。搬移前後需保持來源不變；中途失敗請清理目標後重新執行。
2. 將複製結果及兩個 workflow 範本放入私有 repo，保留原有路徑。自行檢查私有 repo、分支、Actions 權限及公開程式 repo 的 branch。停用舊 repo 的資料歸檔／快照排程，避免雙方各自寫入；原 workflow 也負責 Pages，停用前須另行安排網站發布。
3. Worker 的 `GITHUB_OWNER`、`GITHUB_REPO`、`GITHUB_BRANCH` 指向私有資料 repo 和分支；`GITHUB_DATABASE_PATH` 保持 `backend/data/db.json`（若目標路徑不同則調整）。`CODE_GITHUB_OWNER`、`CODE_GITHUB_REPO`、`CODE_GITHUB_BRANCH` 保持公開程式 repo。設定有私有資料 repo Contents 讀寫權限的 `GITHUB_TOKEN`；確認既有程式 repo commit API 存取也可用。按既有程序部署設定並恢復寫入。
4. 執行私有 repo 歸檔 workflow 的 dry run，驗證手動快照及排程、提交與推送；檢查最新資料庫、歷史查詢、授權資料檔、稽核及備份讀寫。確認 revision 和檔案雜湊，以及網站更新紀錄仍來自程式 repo。

## 回復

再次暫停寫入與兩邊排程，備份私有 repo 的最新狀態，先將最新資料安全同步回原資料來源並驗證，再還原 Worker 的 `GITHUB_*`、憑證及原本 workflow／Pages 設定；確認資料與讀寫後恢復服務。切勿直接切回過期資料。

## 限制

管理頁以指定 commit 查舊版資料庫仍硬編碼公開 repo；切換後該功能不會自動查私有 repo。公開 repo／Pages 上既有資料及 Git 歷史不會因切換而消失，須另行規劃清理及存取；NAS 與其他外部直接讀取者也須逐一盤點。這些都不在本次變更範圍。
