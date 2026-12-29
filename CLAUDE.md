# CLAUDE.md — 給在任何一台電腦上接手這個專案的 Claude

> 這份是「對話裡才知道的事」的備份：使用者（Machi）和 Claude 在某一台電腦的對話不會跟著 Git 走，
> 所以決定、原因、慣例、地雷都寫在這裡。架構總覽看 `AGENT.md`，逐次修改看 `MAINTENANCE_LOG.md`。
> 開始工作前先讀完這份。**不要把密碼、token、API 金鑰寫進任何檔案。**

## 使用者與溝通
- 使用者用**繁體中文**，語氣口語、直接下指令（「請…」「改成…」）；回覆也用繁體中文，先講結果再講細節，不要長篇鋪陳。
- 使用者看畫面判斷，常用截圖回報；他說「看起來怪」就是視覺要調，不是要討論。
- 使用者要求 **commit 後直接 push，不用再問**（不 force push、不改寫歷史）。要下載檔案、動到金流／帳號／權限這類事照常先問。
- 修改後一定在 `MAINTENANCE_LOG.md` 檔尾加一段（日期＋標題＋做了什麼、為什麼）。

## 專案
- EMC 台北設計需求系統：靜態站（GitHub Pages，repo `EMCtaipeiART/EMCtaipeiART.github.io`，網址 https://emc-art.com）＋ Cloudflare Worker／Durable Object（`worker/`，API `https://machi-design-api.machi-chen.workers.dev/api`）。
- 前台：`index.html`（殼）＋ `site.js`（一個大 IIFE，`show(view)` 切頁）＋ `site.css`。改完前端要跑 `node tools/stamp.cjs`（更新 index.html 裡 site.js 的版本雜湊，只認 16 進位），並把 `index.html` 一起 commit。
- 元宇宙（**現行為 3D 版**）：`pixel-plaza/index.html`（單檔、three.js）。**改之前必讀 `pixel-plaza/MAINTENANCE.md` 與 `pixel-plaza/UI-SPEC.md`**（見檔尾「3D 版」一節）。舊 2D 版已封存到 `archive/EMC-ART-Pixel-Office-2D/`，不要再改它、也不要把舊路徑 `EMC-ART-Pixel-Office/` 寫進新程式。
- 出氣擂台：`vent-arena/`（Codex 的遊戲，我們加了 `scenes.js`、`dark.css`、`overrides.css`）。
- Worker 後端改了要部署：推到 `main` 由 GitHub Actions 自動跑 `cf deploy`；手動則 `cd worker && pnpm deploy`（＝`cf deploy`）。2026-12-14 起改用 **cf CLI 1.0**，部署設定在 `worker/cloudflare.config.ts`（`wrangler.jsonc` 只留給測試與 `wrangler secret`，兩邊要一致）。

## 工作流程（避免互相蓋掉）
- **從 `origin/main` 開臨時 worktree 工作**：`git fetch origin && git worktree add --detach <路徑> origin/main`，`node_modules` 用 junction 指回主目錄（Windows：`mklink /J`），改完 `git push origin HEAD:main`，再移除 worktree。主目錄常停在 `codex/character-studio-backup`、還有 Codex 沒提交的檔案（`AGENT.md` 修改、`vent-arena/` 預覽圖、`character-studio/`），**不要動、不要 commit 它們**。
- `main` 會有自動的 `data: audit log`／`data: encrypted backup` commit，push 被拒就 `git pull --rebase` 再推。
- push 前會自動跑瀏覽器煙霧測試（要有 node_modules）。
- 測試：`npm test`（Windows 換行造成約 30～60 個無關失敗，比較「前後失敗清單」而不是看總數）；Worker：`cd worker && node node_modules/vitest/vitest.mjs run`、`node node_modules/typescript/bin/tsc --noEmit`。已知既有失敗：「頭像與服裝換成 2026-10-02 的新版比例」（與近期改動無關）。
- 驗證畫面用 headless Chrome（`puppeteer-core`，路徑 `C:/Program Files/Google/Chrome/Application/chrome.exe`），本機起靜態伺服器載 `EMC-ART-Pixel-Office/dist/?clean=1&cs=.6`；**攔掉 `pixelOfficeUpdate` 之類的寫入請求**，否則測試會改到線上資料（曾經不小心動到 Anna 的位置）。想模擬時間就在頁面載入前覆寫 `Date`。

## 地雷（踩過的）
- Bash heredoc／`sed` 會吃掉反斜線：寫含 regex 的程式碼用 `String.fromCharCode(92)` 組，或在 Node 腳本裡用 `split/join`、`includes` 判斷；`node --check` 驗語法。
- 檔案有 CRLF／LF 混用（git autocrlf）：用字串取代前先確認換行（`s.includes('\r\n')`），取代時用函式 `()=>` 避免 `$&` 之類特殊字元。
- PowerShell 不能 `&&`、`npx.ps1` 被擋：用 `npx.cmd`，或直接 `node node_modules/<pkg>/bin/...`。
- 不要印出 `CLOUDFLARE_*` 之類環境變數的值（曾經 token 被貼到錯的變數而洩漏，已請使用者換掉）。
- 像素辦公室的位置：後端存的 x 不含左側新桌子群的寬度（前端 `LX`，非首頁小框為 320），`pushChange` 會減掉 `LX`、`applyRemote` 會加回來。人物在會議室的位置只是畫面排的，**不能寫回後端**（曾造成散會後人留在會議室）。

## 元宇宙規則（使用者決定的，別擅自改；以下多為 2D 版時期訂的，業務規則（上下班、全員上班、權限、會議室）3D 版沿用，視覺與座標細節以 3D 規範為準）
- **上下班時間**：平日 08:00–19:00 為上班（2026-11-02 起）（企劃部／專案部同仁、他們的桌子群、沒人坐的空桌、左側新桌子群都一樣）；19:00 之後、09:00 之前、週末與國定假日為下班，設計師有電腦心跳就套加班濾鏡。時段可在「上下班設定」改（後端 `pixelHours`，預設 dayStart 9／lunch 12–14／workEnd 19／overtimeStart 19，加班固定到隔天 06:00）。前端從 `pixelOfficeState.hours` 讀。
- **手動改狀態**（2026-11-02）：手動改過的狀態（在座／加班／用餐／廁所／下班）暫停電腦自動判斷，直到兩小時沒再改狀態才回到電腦判斷（例如假日手動在座，閒置兩小時後自動回下班）。後端常數 `PIXEL_OFFICE_MANUAL_HOLD_MS`；休假／出國／公出不受影響。
- **全員上班／全員下班**：頁面上是一顆切換鈕；全員上班＝所有人「在座」（不是加班）、畫面當成平日中午，到台北當天 24:00 時間規則暫停，仍可個別手動切換；休假、出國不動。後端 `pixelAllWorkUntil`，hours 帶 `allWorkUntil`。
- **權限**：只有管理者與 Machi（`monitor`）能操控別人的人物；其他人只能操控自己。走路按鍵／拖動只有在「沒選任何人」時才自動選自己。
- **未登入人物**：沒人坐的辦公桌（不含會議室、廁所、無椅的大桌）平日上班時間坐一個半透明「未登入」人物（`vent-arena/assets/ghost_unknown_front/back.png`；上排用正面、下排與長桌用背面），名牌寫「未登入」；約四分之一會隨機起身走動（同時最多 3 位，每個瀏覽器各自隨機，不同步）。
- **會議室**：行事曆會議若受邀者有 `meetingrooma～d.emc@gmail.com`（信箱字母＝會議室 A～D），或地點／標題／說明寫「會議室 X」，設計師就依會議室入座（同一場會議用 iCalUID 共用，因為有些人看得到活動卻看不到受邀者名單）。入座時原本的桌子清空、灰階。「上下班設定」有開關。行事曆頁也會顯示會議室。
- **視覺**：像素遊戲風、**3 px 純黑外框**、短斜視角（看得到頂面與正面）。使用者不喜歡細線、不喜歡太平的側視圖。地板有 64 px 淡灰格線。廁所由上而下 馬桶＞馬桶＞洗手台、全部朝右（目前直接用使用者畫的圖 `assets/office-toilet-v10.webp`）；書櫃、窄書櫃、深紅工具箱用 `assets/office-props-v8`。素材需求說明在 `EMC-ART-Pixel-Office/ASSET_REQUESTS.md`（Codex 負責畫圖，替換同檔名即可）。
- 設計部人物頭像快照：管理者或 Machi 進元宇宙時，系統會把「快照與目前造型不一致」的人更新（首頁圓形頭像框靠這個）。

## 還沒結案的事
- Amber 的服裝「秋天1」頭部縮放是 0.7（在獨立 repo `EMCtaipeiART/emc-ai-stage-classifier` 的服裝生成器裡改，本機沒有這份程式）；Amber 的新頭像（對位基準是 Leona 的格子）已能使用。
- 元宇宙畫面底部偶爾出現白塊：本機與線上都無法重現，缺螢幕縮放比例等資訊。
- 像素辦公室的位置更新 API（`pixelOfficeUpdate`）不驗證身分，只擋了畫面上的操作；後端尚未補身分檢查。
- 行事曆同步需要 Google 授權能讀活動內容；會議室行事曆（meetingrooma～d）若分享給主帳號，會議室判斷會更準。
- 「推到 Claude cloud」：等使用者決定 Codex 未提交檔案的處理方式。

## 元宇宙已改為 3D 版（2026-10-31）
- 網站的「元宇宙」入口、設計師面板內嵌小視窗（`?embed=1`）、出氣擂台返回連結都已指向 `pixel-plaza/`（three.js 3D 版，UI 規範在 `pixel-plaza/UI-SPEC.md`）。
- 2D 版整包封存在 `archive/EMC-ART-Pixel-Office-2D/`（原路徑 `EMC-ART-Pixel-Office/` 已不存在），git tag `pixel-office-2d-final` 也保存了封存前的最後狀態。封存版仍有檔案供首頁隱藏的頭像橋接 iframe（`?avatars=1`）與相關測試使用，不要刪。
- 3D 版自己的素材放在 `pixel-plaza/assets/`、`pixel-plaza/snacks/`、`pixel-plaza/fridge/`，不依賴封存資料夾。

## 3D 版修改守則（讀完 `pixel-plaza/MAINTENANCE.md`、`UI-SPEC.md` 再動手）
- 所有功能在 `pixel-plaza/index.html` 一個檔案；改完把 `<script type="module">` 內容存成 .mjs 跑 `node --check`，再用 puppeteer 截圖看。一次只改一類東西。
- 座標：1 px＝0.03 世界單位（`U`）；五樓北邊（z<310）上移 67px、南邊（z>1000）下移 33px，由 `reflow5F()`／`zN()` 統一處理——**新增物件照原始座標寫，不要自己再位移**。四樓 x 偏移 `FX4=3600`。
- 新增家具：`pbox/table3d/chair3d` 建模＋登記 `rects` 碰撞＋黑色外框，通道 ≥ 1.2 單位；相鄰物件留 1–2px 縫。改座位只動 `SEATS`／`SEATS4`。
- 隨機物件用 `rng(id)`＋時段，等 `buildOffice()` 蓋完才 `startGameplay()`，不然各人看到不同。
- UI：綠色主色、HUD 按鈕用 `pk-*` 厚邊漸層＋細線 SVG 圖示、面板關閉鈕一律 `.px-x`；不要用 emoji 當功能圖示、不要混第三種像素圖示風格。
- 後端：位置沿用 `pixelOfficeUpdate` 的 floor/fx/fy/fdir 協定；個人進度走 `pixelOfficeProgress`（Worker 要另外部署，`pnpm deploy`／推 main 自動部署）。後端只放行 emc-art.com／github.io／localhost:8787，**測試寫入用模擬後端，別打真實後端**。本機預覽要加 `?as=名字`（僅 localhost 有效）。
- 部署：只把 `pixel-plaza/`（不含 `ai-views/`、`*.mjs`）與 `character-studio/vendor/` 放到 `main`；Pages 工作流程的路徑過濾要涵蓋新資料夾。改完同步更新 `UI-SPEC.md`／`MAINTENANCE.md`，並在 `MAINTENANCE_LOG.md` 檔尾記一段。
- 本機 `EMC-ART-Pixel-Office/` 資料夾只是 2D 時期遺留的未追蹤殘檔（`dist/assets`、`cdn`、`source-history.bundle`），已不屬於 Git，別當成現行版本。

## 小遊戲色彩與手機規範（2026-11-13 使用者定的，之後新做的小遊戲都照這個）
- 適用：`expedition/`、`deadline/`、`hoops3d/`、`heads/`（頭頭是道，2026-12-17）以及之後新增的小遊戲頁面。
- **例外 `kart/`（辦公椅甩尾王，2026-12-08 使用者定的）**：不要綠底、不要黑框按鈕；改用白色圓角按鈕浮在場景上、一顆莓果粉主按鈕、深藍紫字，深色模式用深藍紫；首頁標題是粗圓體。
- **例外 `fps/`（椅戰到底，2026-12-12 使用者定的）**：介面按鈕等 UI 參考辦公椅甩尾王，同一套白色圓角膠囊＋莓果粉主按鈕＋深藍紫字（樣式在 `fps/tps-kart.css`，疊在 `tps.css` 後面）。
- **例外 `heads/`（頭頭是道，2026-12-17 使用者定的）**：按鈕與面板要「立體胖圓」：底下深色唇邊＋上方亮面高光＋白色厚邊，按下會往下沉（不適用「按鈕不要厚邊／厚陰影」）；色系仍是深綠／淺綠，主按鈕黃色；標題用 Higgsfield 生成的立體字圖 `heads/logo.webp`。
- **深淺模式跟網站左側「深色／淺色」按鈕**（localStorage `designRequestThemeV1`；`<head>` 先設 `data-theme`，並監聽 `storage`／`pixelOfficeTheme` 訊息；不要再做各遊戲自己的切換鈕）。
- **深色＝深綠**（以遠征隊為準）：背景 `#0b1d15`、面板 `#163a2a`／`#1d4a36`、邊 `#2f6b4f`／`#4f9a74`、字 `#eafff2`、次要字 `#9cc5ae`、強調 `#5fe08a`、金色 `#ffd166`。3D 場景背景約 `0x1f4a35`（要亮到線條看得清楚，別用太暗的）。
- **淺色＝淺綠**：背景 `#eaf5ee`、面板 `#d0e8da`、邊 `#86bfa0`、字 `#0d2a1c`、次要字 `#4a7660`、強調 `#1c9a52`；淺色底上的金色字一律用深琥珀 `#8a5300`（亮金色在淺底看不清楚）。3D 場景背景約 `0xcfeadb`。
- 按鈕不要厚邊／厚陰影；手機（≤700px）按鈕縮小（字 12px、邊 2px）。同權重的 CSS 規則後面的會蓋前面的，手機規則要放在最後。
- 手機防誤放大：viewport 加 `maximum-scale=1,user-scalable=no`、`touch-action:manipulation`、擋 `gesturestart`；**不要攔 `touchend`**（會吃掉連點）。
- **省電（2026-12-29）**：每款小遊戲 `<head>` 最前面載入 `../assets/game-power.js`，並用 `window.emcPower?.rate(() => 沒在玩 ? 30 : 60)` 讓選單、暫停、結算半速；用掉幀判斷降畫質的地方要先排除 `emcPower.slowed`。
- 遠征隊的 `expedition/index.html` 是由部署腳本產生，改樣式要連同產生來源一起改，否則下次部署會被蓋掉。

## 小幫手（2026-11-19）
- 小幫手的問答紀錄與額度**只能存在 Durable Object storage（`this.ctx.storage`）**，不可寫進 JSON 快照（會產生 GitHub commit）。詳見 `MAINTENANCE_LOG.md` 的「設計部小幫手（第一期）」。
- 後端沒有「依登入者過濾可見案件」的函式（前台 `canViewCustomerCases` 才有）；小幫手在 `worker/src/assistant.ts` 移植了一份，前台規則改了要一併改。
- 部署需要使用者自己執行：設定 secret `ANTHROPIC_API_KEY`（`pnpm exec cf workers secrets update <名稱> --worker machi-design-api`（會提示輸入、不顯示），或 `pnpm exec wrangler secret put ANTHROPIC_API_KEY`）、`pnpm deploy`。

## 系統改動要讓小黃第一時間知道（2026-11-19）
- 小黃有兩個知識來源：①**系統公告欄**（工具 `getRecentUpdates`，管理者發公告即生效、不必部署）②**內建知識庫** `worker/src/assistant-knowledge.ts`（工具 `getSystemHelp`，要改程式並 `wrangler deploy`）。
- 改了使用者看得到的功能時：請使用者（或 Machi）在後台發一則系統公告；若是長期成立的規則／入口／玩法，**同時更新 `assistant-knowledge.ts` 對應主題並部署 Worker**，並在 `MAINTENANCE_LOG.md` 記一筆。兩者衝突時小黃以公告為準。

## 小黃完整手冊（2026-11-19）
- 小黃（設計部代班小幫手）的全套機制、檔案地圖、部署與換角色步驟都在 **`ASSISTANT.md`**，改小黃之前先讀。
- 小黃會自動讀 GitHub 的 `MAINTENANCE_LOG.md` 檔尾與最近 commit（30 分鐘內生效），所以**每次修改都要在 `MAINTENANCE_LOG.md` 檔尾記一段，寫給人看得懂的話**；長期成立的規則再補 `assistant-knowledge.ts` 並部署 Worker。

## 小黃知識庫要「走訪過才寫」（2026-11-19）
- 新增或大改使用者看得到的功能後，除了發公告與記 `MAINTENANCE_LOG.md`，要**實際操作過一遍**再更新 `worker/src/assistant-knowledge*.ts`（只看不改正式資料；不要抽籤、送出表單、生成角色），然後部署 Worker。小黃答不出來的問題會集中在後台「問題回報 › 小黃（機器人）› 待補的問題」，優先補那裡的。
- 使用者可在個人設定關閉小黃（設定表「小幫手」欄）；新增右下角類浮動元件時要避開它的位置，並尊重這個開關。

## 教小黃（2026-11-19）
- 管理者在後台「問題回報 › 小黃（機器人）› 教小黃」補說明，存好立刻生效（資料在 DO storage `assistantNotes`，不在 Git）；長期穩定的內容仍要寫進 `assistant-knowledge*.ts` 才有版本控管。補充內容會被小黃當資料引用，**不要寫密碼、金鑰或個人資料**。

## 小黃不講後台（2026-11-19）
- 後台與管理者專屬的功能／更動，小黃不呈現也不說明（`assistant-changes.ts` 的 `ADMIN_ONLY` 過濾＋知識庫不收錄＋prompt 規則）。寫 `MAINTENANCE_LOG.md` 時，同仁看得到的功能請獨立成一段、標題避開「後台、管理者、部署、測試…」等字，否則不會出現在小黃的「系統更新」。

## 後台啟動速度（2026-11-19）
- `json_database_admin.html` 的 `start()` 已改成「強制重新整理在背景、先畫表格」；改啟動流程後請用 `node tools/admin-startup-bench.mjs`（可 `--root=` 與 origin/main 的乾淨 worktree 比較）量前後差異，細節與還能優化的方向見 `MAINTENANCE_LOG.md` 的「資料庫後台啟動速度優化」。

## 新功能要用「試問」驗證小黃答得出來（2026-11-20）
- 新增同仁會用到的功能（尤其是小黃自己的設定）後，除了知識庫與公告，請到後台「小黃（機器人）」用**試問框**問一次相關問題，確認他答得出來、不會答「沒權限／找管理者」。小黃自己的設定直接寫進 `ASSISTANT_SYSTEM_PROMPT` 的「關於你自己的設定」段。

## 小幫手角色不是永久的（2026-11-20）
- 小黃是暫時代班的角色，之後會換。**角色名字、上架日、id 只放在 `worker/src/assistant-character.ts` 與 `site.js` 的 `ASSISTANT_CHARACTER`**，其他地方不要再寫死「小黃」（提示詞、知識庫請用該常數；後台頁面用通用的「小幫手」）。新角色上架改 `id`＋`launched`，頭像旁 NEW 標籤就會對每位同事顯示約兩週，完整步驟見 `ASSISTANT.md` 的「換角色」。

## 小黃的「系統更新」是白名單（2026-11-20）
- **修改一律不公告**（2026-11-28 使用者定的，取代先前「加【同仁】前先問」）：不發系統公告、紀錄與 commit 標題不加「【同仁】」，上線時也**不要詢問**要不要公告；只有使用者明說要公告才做。本條優先於本節與其他段落「自行加註」「先詢問」的寫法。
- **人物改動（新造型、外型修正）不推播公告**（2026-11-26 使用者定的）：紀錄標題與 commit 標題都不要加「【同仁】」，也不要建議發系統公告。
- 小黃只會把 `MAINTENANCE_LOG.md` 裡**標題帶「【同仁】」**的段落（以及 commit 標題帶【同仁】的）當成系統更新告訴同仁，沒標記的一律不說。內部調整、小黃自己的機制、其他公司系統（lens-shop）、後台、部署、重構、修錯字等**都不要加**；只有同仁用得到的新功能才加，標題與內文用同仁看得懂的話，不寫程式做法。

## 項目數量計分規範（2026-11-23，改計分或項目細節前必讀）
- 資料欄「項目數量」（`database` 表，JSON，例如 `{"廣告素材":4,"影音包框":1}`）。計分唯一入口是 `backend/weighting.mjs` 的 `resolveDetailQuantities`／`calculateWeight`，Worker、舊後端、匯入程式都走它；儀表板另有 `detailQty()` 只用來統計各項目件數（分數仍讀已存的「加權」）。
- 公式：加權 ＝ Σ（項目件數 × 項目權重）× 急件倍數（急件不算項目）。
- 規則：①只勾 1 項（急件不算）→ 件數＝案件總數量，項目數量被忽略；②勾 2 項以上 → 每個勾選項目都有填才採用，各項件數加總應等於總數量（前台下拉會自動維持：改一項，其他項自動補齊，每項至少 1），加總不等於時系統等比例縮放；③缺項／壞掉的 JSON／合計 0 → 視為沒填，每個項目都乘總數量（舊案件行為，不會被追溯改變）。
- 改「項目細節」但沒帶「項目數量」的寫入（後台直接改、舊 legacy 頁面、API）→ `toSheetRow` 會清空項目數量，避免對不上；改「數量」不清空（靠規則②縮放）。
- 後台改「加權計分標準」會整批重算：有項目數量的案件按上述規則重算；舊案件（沒有項目數量）維持每項乘總數量。
- 手動在資料庫後台改這欄時請維持：JSON、件數為正整數、加總＝數量；格式錯誤系統會當成沒填。
- 「每個項目都做了全部件數」（同一批件數重複施作，例如 26110098 印刷：前置設計＋輸出完稿各做 37 件＝74 分）：項目數量欄**留空**即可，計分就是每項都乘總數量。前台項目細節選單勾兩項以上時有「每個項目都做了全部」勾選；舊案件（沒有項目數量）打開選單時預設就是勾選，不會被改成分開件數。不同成品混在一案（例如 4 張廣告素材＋1 支影音包框）才取消勾選，用下拉分配件數。

## 填單的設計種類是自動的（2026-11-23）
- 新增案件表單（非編輯）不顯示「設計種類」；`syncTypeFromDesigner`／`typeOfDesigner` 依設計負責人在「設定」表的「組別」決定種類（平面／影音），選了設計負責人若種類改變會重畫、階段選項跟著換。編輯既有案件（key=edit）仍顯示設計種類。新專案輪替（newProj）時改顯示「輪替組別」，因為後端 applyRotation 要求替代設計師必須同組。新增設計師時務必設好「組別」，否則種類會停在預設（平面）。
- 教學影片：`tutorial/item-qty.html`（自動播放教學頁）＋ `tutorial/item-qty.webm`（旁白＋背景音樂）。重做流程：`node tools/tutorial-item-qty-voice.mjs <暫存資料夾>`（產生旁白與 item-qty-voice.json）→ `node tools/build-tutorial-item-qty.mjs` → `node tools/record-tutorial-item-qty.mjs`（約 3 分鐘，不需要 ffmpeg，需 macOS 的 say 與 Chrome）。

## 辦公室翻身記（合成遊戲，2026-11-28 上線）
- 資料夾 `office-merge/`（https://emc-art.com/office-merge/）。**改之前先讀 `office-merge/README.md`**：換電腦步驟、檔案地圖、使用者定的畫風與數值、後端與部署、未完成事項都在那裡。
- 本機預覽 `node office-merge/serve.mjs`（含假後端）；改規則跑 `node office-merge/test.mjs`。
- 平台幣扣款與撿道具回饋在 Worker（`officeMergeEnergy`、`pixelOfficeFun`），改了要部署 Worker（`pnpm deploy` 或推 main）；本機測試用假後端，別打正式後端。
- Higgsfield 生圖／配樂會花點數，先報價取得同意。
- 已知與這個遊戲無關的既有測試失敗（2026-11-28 凌晨，Windows）：`node --test backend/test/*.test.mjs` 35 項、Worker 的「Pixel Office shared state」3 項（跟執行時間有關）。比較前後失敗清單，不要看總數。


## 「對齊」（2026-11-30 使用者交代的指令）

> **2026-11-30 已全部完成（含第 5 步收尾）。** 之後只需照常同步雲端，不要重做下列步驟；公開儲存庫已沒有資料檔。

使用者進公司後只要說「對齊」，就照下面順序把資料補齊並完成收尾。先看 `tools/data-repo/CUTOVER.md`。每一步先查證實際狀態再動作，前提不成立就停下來回報。

背景：2026-11-30 凌晨主資料已改存私有儲存庫 `emc-design-data`，公開儲存庫的資料檔是切換前的舊版，**不要再拿它當來源，也不要覆蓋私有儲存庫**。切換時 NAS 新版尚未發布，NAS 備份在發布前停擺。

1. **NAS 發布**：`scripts/nas_watcher_release.json` 的雜湊要和目前五個 NAS 檔案相符。還沒發布且現在就在公司 iMac：`git pull` 後執行 `node scripts/publish_nas_update.mjs`（測試沒過不可跳過）。不在 iMac 就請使用者執行。
2. **確認各電腦**：約 10 分鐘後看 `~/Library/Logs/machi-nas-watcher.log`，沒有「暫時退回舊資料來源」警告且能備份圖片。很舊的安裝要重跑安裝程式。直接跑 Git 工作目錄的主機 `git pull` 即可。看不到的電腦請使用者確認，不可假設完成。
3. **補齊停擺期間的備份**：監看程式每輪會掃所有過稿中／修改中案件，恢復後會自動補。核對夜間到早上有異動的案件，設計圖是否都有紀錄；缺的列給使用者。
4. **核對資料**：私有儲存庫有今天的寫入 commit、快照流程（每小時）成功、歷史查詢看得到昨天以後的案件；公開儲存庫沒有新的 `data:` commit；公開網址的資料檔仍回 404。
5. **收尾**（第 1、2 步確認後）：照 CUTOVER.md 第 5 步套第二份修補檔並移除公開儲存庫的舊資料檔，跑測試、推送、部署 Worker。使用者說「對齊」即包含這一步；任何一台電腦未確認就先不做並回報。
6. 回報完成與未完成的項目。公開儲存庫的 Git 歷史清理不在「對齊」範圍，另外討論。

部署 Worker 需要已登入 Cloudflare 的電腦（目前是 Windows 那台）；在沒有登入的電腦上做不了第 5 步的部署就明說。

## 雲端與本機分工（2026-12-02 使用者定的）
- 以**雲端（claude.ai/code，手機即可）為主、本機為備援**。雲端工作階段不需要使用者的電腦開著。
- 網站與 Worker 都是「推到 `main` 就自動上線」：Pages 由 `site-pages.yml` 部署，Worker 由 `.github/workflows/deploy-worker.yml`（`worker/` 有變動就型別檢查後 `cf build` → `cf deploy --prebuilt --dry-run` → `cf deploy --prebuilt`，也可在 Actions 頁手動觸發）。需要 GitHub Secrets `CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`（已設定、手動部署成功）。**不要把這兩個值寫進任何檔案或對話。**
- 雲端可做：前台、元宇宙、小遊戲、Worker 程式、文件、一般測試、記 `MAINTENANCE_LOG.md`。改 Worker 先跑 `cd worker && node node_modules/vitest/vitest.mjs run` 與 `tsc --noEmit` 再推，因為自動部署沒有人工確認步驟。
- 仍要在本機／公司 iMac 做：NAS 監看程式發布（`node scripts/publish_nas_update.mjs`）、真機觸控與縮放實測、Higgsfield／Codex 畫圖、設定 Worker secret（`cf workers secrets update` 或 `wrangler secret put`，雲端沒有 Cloudflare 登入）、私有資料庫 `emc-design-data`（雲端環境要先加入該 repo 才能碰）。
- 避免兩邊互蓋：開工前先 `git pull`（或 fetch 後從 `origin/main` 工作），收工前一定 push；本機主目錄停在 `codex/character-studio-backup` 時不要直接在那裡改 `main` 的東西。有大改動時回本機 `git pull` 一次確認沒有衝突。
- 雲端工作階段的容器閒置會被回收，改完要 commit＋push 才不會遺失。雲端的開發分支（`claude/...`）只是暫存，上線要推 `main`；使用者已授權照「commit 後直接 push」處理，仍不 force push。
