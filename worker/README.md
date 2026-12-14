# Machi Design API Worker

正式站的登入、session、權限與 GitHub JSON 寫入 API。單一 SQLite Durable Object `primary` 負責序列化 `backend/data/db.json` 的讀寫，避免多人同時修改造成 lost update。

## 本機驗證

```bash
pnpm install
pnpm test
pnpm check
pnpm deploy:dry
```

## Secret

下列值只存在 Cloudflare Worker Secret，不可寫入 `.dev.vars` 以外的本機檔案，也不可提交 Git：

- `GITHUB_TOKEN`：僅限 `EMCtaipeiART/EMCtaipeiART.github.io`、Contents 讀寫。
- `ERP_CLIENT_SECRET`：ERP OAuth code exchange。
- `ADMIN_LOGIN_PASSWORD`：管理者密碼登入；Google 公司帳號登入不使用此密碼。
- `NAS_WATCHER_API_KEY`：NAS 設計圖檔監控程式（`scripts/nas_design_image_watcher.mjs`）呼叫 `addCaseDesignImages` 寫入設計圖紀錄用的獨立服務金鑰。**跟 `ADMIN_LOGIN_PASSWORD` 是兩把完全不同的鑰匙**——刻意不共用同一把，避免監控程式的設定檔外流時連帶洩漏管理者密碼。建議用一串隨機字串（例如 `openssl rand -hex 32`），設定完之後要同一組字串填進監控程式那邊的設定檔（不要進 git）。

設定方式：

```bash
pnpm exec cf auth login   # 第一次使用 cf 要先登入
pnpm exec cf workers secrets update GITHUB_TOKEN --worker machi-design-api
pnpm exec cf workers secrets update ERP_CLIENT_SECRET --worker machi-design-api
pnpm exec cf workers secrets update ADMIN_LOGIN_PASSWORD --worker machi-design-api
pnpm exec cf workers secrets update NAS_WATCHER_API_KEY --worker machi-design-api
```

`cf` 會在終端機提示輸入值（不顯示、不留在指令紀錄）。舊的 `pnpm exec wrangler secret put <名稱>` 仍可用。

## 部署

推到 `main` 時 GitHub Actions（`.github/workflows/deploy-worker.yml`）會自動 `cf build` → `cf deploy --prebuilt`。手動部署：

```bash
pnpm deploy        # = cf deploy
```

### 設定檔（2026-12-14 起改用 cf CLI 1.0）

- 部署設定在 `cloudflare.config.ts`（Worker 名稱、相容性日期、網域與路由、cron、vars、secrets 清單、Durable Object）。`cf` 會忽略 `wrangler.jsonc`。
- `wrangler.jsonc` 仍保留，因為 `@cloudflare/vitest-pool-workers`（`pnpm test`）與 `wrangler secret` 等指令只讀它。改 binding／vars／路由／cron 時兩個檔都要改。
- `cf build` 仍委派 wrangler 打包，所以 `wrangler` 要 ≥ 4.163.0。
- 型別：`worker-configuration.d.ts` 照舊提交在 Git；`pnpm types`（`cf workers types`）會另外產生 `.cloudflare/types/`（不進 Git），目前 tsconfig 尚未切換過去。

正式 API：`https://machi-design-api.machi-chen.workers.dev/api`

部署後先測 `ping` 與 CORS，再以公司 Google 帳號驗證登入；管理寫入只做無變更更新或 disposable 測試列。上傳圖片仍由 `upload/` Apps Script 處理，但它必須向 Worker 驗證 token 並透過 Worker 同步 metadata。
