# 3D 辦公室｜維護手冊（改程式前先看）

> 介面與視覺規範請看 [`UI-SPEC.md`](UI-SPEC.md)；這份講**結構、座標、資料、後端欄位、部署、排錯**。
> 最後更新：2026-11-18。

## 1. 檔案

| 位置 | 內容 |
| --- | --- |
| `pixel-plaza/index.html` | 整個 3D 版（HTML＋CSS＋一支 `<script type="module">`，three.js 從 `../character-studio/vendor/` 載入）。**所有功能都在這一個檔案**，改完要保持 `node --check` 通過 |
| `pixel-plaza/xmas.js` | 聖誕節佈置（積雪、飄雪、聖誕樹、串燈等），規格見 UI-SPEC §7.5 |
| `pixel-plaza/assets/` | 2D 版移過來的圖：`icons-v3.webp`、`icons-status-v4.webp`、`office-fun-v1/v2.webp/json`、`props2/elevator.png` |
| `pixel-plaza/snacks/` | 保留舊八款零食像素圖；現行櫃面改由 `snackDisplay()` 生成共用直立 Canvas 展示，不載入此處圖片 |
| `pixel-plaza/fridge/office-foods-v1.webp` | 冰箱食物圖集（28px 一格，順序見 `FOOD_IDX`） |
| `pixel-plaza/sprites-hd/`、`sprites/` | 人物 12 面向圖集（`<名字>.png`，240／60px 一格） |
| `pixel-plaza/ai-views/`、`bake.html`、`bake.mjs` | 人物圖集的來源與烘焙（**不上線**，線上只放 sprites） |
| 雲端人物圖集 | **角色工坊**（服裝生成器網站 `emc-ai-stage-classifier`，原始碼在獨立 repo）發佈的 12 視角圖集存在它的 KV；`index.html` 啟動時讀 `…/api/public/characters`（`{characters:{名字:版本}}`），有的人改用 `…/characters/<名字>/atlas(-hd).png?v=版本`，沒有或載入失敗就退回本機 `sprites*/`。開發時 `localStorage.noCloudChars='1'` 可關掉雲端 |
| `archive/EMC-ART-Pixel-Office-2D/` | **封存的 2D 版**（不要刪：Worker 的小遊戲驗證、網站首頁隱藏的頭像橋接、相關測試還在用） |
| `worker/src/database-coordinator.ts` | 後端 Durable Object；像素辦公室相關動作在 `pixelOffice*` |

本機預覽：`node serve.mjs`（任何靜態伺服器都行，根目錄＝repo 根），開 `http://localhost:4190/pixel-plaza/index.html?as=Machi`。`?as=名字` **只在 localhost 有效**；沒帶就是訪客。

## 2. 座標與單位

- 版面圖 px → 世界單位：`× U`（`U = 0.03`）。人物高 `WORLD_H = 2.04`。碰撞用世界單位。
- 五樓：x 0–1201 px、z 0–1526 px。四樓：整層加 `FX4 = 3600` px 的 x 偏移；本機座標 x∈[-100, 1430]、z∈[-100, 1700]。樓層判斷 `floorOf(c)`（`x > (FX4-100)*U` 就是四樓）。
- 四樓版面取自 2D 版 `floor4.js`，座標 ×0.5；所有四樓幾何寫在 `const F4 = {...}`，玻璃牆由 `glassWalls()` 寫進 `WALLS`，家具在 `buildFloor4()`。
- **五樓分區位移**：為了拓寬走道，`index.html` 把五樓北邊（z < 310 px：廁所、會議室 A、電梯）上移 67px、南邊（z > 1000 px：會議室 B/C/D、茶水間）下移 33px。**不要直接改這些區域建模用的原始座標去「搬位置」**——原始座標照舊（`buildOffice` 裡的數字），`reflow5F()` 在建好後統一位移；資料表（`WALLS`、`LABELS`、`ROOMS`、`PROJ_POS`、`NOTE_TABLES`）用 `zN()` 在定義時位移；程式裡直接寫死的位置（`elevSpot`、`inSlideZone`、`isMeetSeat`、`roomOf`、邊界）已手動更新。五樓可走範圍現在是 z∈[-100, 1560] px。
- 座位：`SEATS`（五樓：`[桌組, 排, 欄, 'top'|'bottom']`）、`SEATS4`（四樓：`[桌子群 0–4, 座位 1–8]`，1–4 上排、5–8 下排）。**改座位只改這兩張表**，四樓的人在 `SEATS` 裡要放一筆 `['f4',0,0,'top'|'bottom']` 佔位。

## 3. 資料與後端（Worker：`https://machi-design-api.machi-chen.workers.dev/api`，POST `text/plain` JSON）

| 用途 | 動作 / 欄位 |
| --- | --- |
| 讀全部狀態 | `pixelOfficeState {since}` → `people[]`（status、mood、message、music、meetingRoom、statusSource、floor4At/f4x/f4y/f4dir…）、`hours{force}`、`stories`、`funClaims` |
| 改自己 | `pixelOfficeUpdate {name, patch}`：`status`（含 `'auto'`＝交還電腦）、`mood`、`message`、`music`、`floor/fx/fy/fdir`（位置，見下） |
| 共用「已處理」紀錄 | `pixelOfficeFun {id, v, token}`；id 格式 `^[a-z]:[A-Za-z0-9:._-]{1,70}$`：`d:`掉落物、`n:`遺落物、`p:`便便、`j:`投影機（v=0 關、1–99 開且畫面編號） |
| **個人進度（雲端存檔）** | `pixelOfficeProgress {name, op:'get'|'save', progress:{dex:{d:[],n:[]}, stat:{flush,found,notes}}}`；存在 DO 的 `pixel_office_settings` key `progress:<名字>`，**圖鑑取聯集、次數取較大值**，不寫 GitHub；另外存 `last:{x,z,at}`（最後停留位置，px，取較新的），前端只採用 24 小時內的（`LAST_TTL`）。**這個動作是新加的，Worker 要部署才有效**（沒部署時前端會提示「雲端存檔尚未啟用」並暫存本機） |
| 聖誕節場景開關 | `pixelOfficeXmas {on, token}`（database.manage）；`pixelOfficeState` 回 `xmas`（布林，沒設定過＝true），存 `pixel_office_settings` 的 `xmasScene` |
| 管理者 | `pixelOfficeAllWork {mode}`、`getPixelHours`／`savePixelHours`、`pixelOfficePunish`（帶 `editorToken`／`token`） |
| 冰箱 | `GET /minigames/fridge?floor=5|4&since=` 、`POST /minigames/fridge {action:'open'|'take'|'box', slot, nick, floor}`（和 2D 版同一份庫存） |
| 限時動態 | `pixelOfficeStoryAdd／Comment／React／View／Remove` |
| 即時推送 | WebSocket `wss://…/ws`：後端每次寫入送 `{type:'pixel'}`，前端收到就重讀（`pollNow()`）；每 25 秒送 `ping` |

- **位置同步協定**（沿用 2D 版的四樓欄位，不用改後端）：自己走動時 `pixelOfficeUpdate {floor:4, fx, fy, fdir}`。`fx < 3000`＝五樓（`fx=x px`、`fy=z px`）；`fx ≥ 3000`＝四樓（`fx = 3000 + 本機x + 100`、`fy = z + 100`）。後端記成 `floor4At`（最後回報時間）、`f4x`、`f4y`、`f4dir`。其他人看到 `floor4At` 在 3 分鐘內就依這個位置擺人，過期就回到依狀態擺放。**人坐在自己座位上不回報**（回報一次 `{floor:5}` 清除），避免舊位置殘留。
- 後端只放行 `https://emc-art.com`、`https://emctaipeiart.github.io`、`localhost:8787`（`ALLOWED_ORIGINS`）。別的網址（例如 4190）寫入會失敗，**測試寫入請用模擬後端，不要打真實後端**。
- 全員上班／下班（`hours.force`）：`'off'`＝全部顯示下班（**已進辦公室的人除外**），`'work'`＝下班的顯示在座，`''`＝依時段。

## 4. 程式結構（`index.html` 內，大致由上到下）

1. CSS（`:root` 色票、`.hp-*` HUD、`.cp-*` 角色頁面、`.cui-*` 頭上資訊、`#swheel` 輪盤、`#elevFx`、`#fridgeP`、`.sv-*` 動態檢視器、手機 `@media (max-width:640px)`）。
2. 常數與版面表：`PROPS`、`TABLES`、`WALLS`、`LABELS`、`F4`、`ROOMS`、`SEATS`、`SEATS4`、`STATUS`、`MOOD`、`AWAY`。
3. 場景：地板、`blocked()`／`rects`（碰撞）、`buildOffice()`（家具、椅子、廁所、冰箱、茶水間、`buildFloor4()`，**最後才 `startGameplay()`**）。
   - 地板外的背景是 `multiverse`（天空貼圖＋小島，深淺模式由 `applyTheme` 呼叫 `multiverse.theme`）；門口是 `DOORS`＋`doors3d()`，規格見 UI-SPEC §7.2。新增隔間門要補進 `DOORS`。
4. 趣味系統：`dropsNow/notesNow/poopsNow`、`syncFun`、`collect*`、投影機（`projectorRig`、`projState`、`toggleProjector`）、`fnClaim/applyFunClaims`。
5. 角色：`addChar`、`applyStatus`、`sitDown/standUp`、`remoteFromState/remoteStep`（別人的位置）、`pushPosition`（自己的位置）、`stationFx`（座位現場）。
6. 互動：`pointerdown → onPick`、`wheelOpen`（狀態輪盤）、`updatePlate`（名牌）、`findPath`（A\*）、`elevInteract/elevGo/elevCover`、`fridge*`。
7. 角色頁面：`renderCharPage`、`renderAdmin`、`setOwn*`、音樂（`musicInfo`…）、限時動態（`openStory`…）、`progLoad/progSave`（雲端進度）。
8. HUD：按鈕圖示 `SVG_ICONS`／`svgIcon()`、`startGame()`（綁帳號）、`updateHud`。
9. 主迴圈 `tick()`：移動、遠端人物、攝影機、`updateTags/Fridge/Elev`、`pushPosition`。

## 5. 改東西的做法（避免錯亂）

- **一次只改一類東西**，改完先 `node --check`（把 `<script type="module">` 內容存成 .mjs 檢查），再用 puppeteer 截圖看。
- **新增家具**：`pbox`/`table3d`/`chair3d`/`officeChair3d` 建模＋ **登記 `rects` 碰撞** ＋ 黑色外框；樓層加在 `buildOffice()`（五樓）或 `buildFloor4()`（四樓）。通道 ≥ 1.2 單位，不然會卡住（A\* 也走不過）。
- **辦公室細緻化（2026-11-18）**：共用色票與材質走 `OFFICE`、`officeParts()`、`officeDecal()`；長桌與茶水／廁所／電梯的重複小零件優先合併或共用幾何。藍色辦公桌面 `#1d4ba0` 是指定色，禁止改色。四樓茶水間盆栽是 `plant3d()`，依 2D 原始位置放置且無碰撞；其餘既有家具只補視覺，不改 `SEATS`／`SEATS4`、`rects`、pick kind 或 `rng()`。
- **茶水櫃零食展示（2026-11-18）**：`SNACKS` → `snackDisplay()` 產生一張 768×512 正面 Canvas，快取鍵 `snack-display-front`；`pantry3d()` 在兩樓櫃面後緣放相同 2.45×1.38 的兩層四格直立展示，每座 3 個 mesh。外殼最低點 y=.962（櫃面 .95＋.012），貼圖 z 偏移為背板半厚 .04＋`OUT_T`＋.012。包裝、層板與分格都在同一面，避免恢復成平貼櫃面或逐品 billboard；完整規格見 UI-SPEC §7.8。電梯鋁合金雙開門維持 `elevator3d()`，見 §7.7。
- **新增隨機物件**：一定用 `rng(id)`＋時段；**不可依賴載入順序**（碰撞必須在場景蓋完才算）；寫入共用紀錄用 `fnClaim`。
- **新增按鈕**：在 `SVG_ICONS` 加一個 24×24 單線條圖示（簡單、不塞滿），HTML 寫 `<i data-px="名稱"></i>`，class 選 `pk-*`（或新增一個 `--ac` 強調色）；手機要看過。
- **新增要跨裝置保存的資料**：不要只放 `localStorage`；放後端（見 `pixelOfficeProgress` 的做法：取聯集／取較大值，才不會被舊裝置覆蓋）。
- **改座位**：只動 `SEATS`／`SEATS4`；舊分頁會殘留舊座位位置（已改成坐在自己座位不回報；另外頁面會自動偵測新版重新載入）。
- 不要把 `EMC-ART-Pixel-Office/` 這個舊路徑寫進新程式（已封存到 `archive/EMC-ART-Pixel-Office-2D/`）。

## 6. 部署

1. 在工作分支（目前 `codex/character-studio-backup`）改好、commit、push。
2. **上線只放需要的檔案到 `main`**（不要整個分支合併，分支和 main 差很多）：`pixel-plaza/`（不含 `ai-views/`、`*.mjs`）、`character-studio/vendor/`。做法：從 `origin/main` 開一個暫存 worktree，把檔案複製過去，commit，`git push origin HEAD:main`（pre-push 會跑瀏覽器煙霧測試，worktree 需要 `node_modules` 的 junction）。
3. GitHub Pages 由 `.github/workflows/update-database-archive.yml` 發布，**路徑過濾包含 `pixel-plaza/**`、`character-studio/vendor/**`、`archive/**`**；新增別的資料夾要一起加進去。
4. 發布後約 1–3 分鐘生效（Pages 快取最長 10 分鐘），開著的舊頁面約 1 分鐘內自動重新載入。
5. **Worker（後端）要另外部署**（`worker/`，`wrangler deploy`，需要 Cloudflare 權限）：新增的 `pixelOfficeProgress`（雲端存檔）必須部署才有效。Worker 的小遊戲檔案已改指向 `archive/EMC-ART-Pixel-Office-2D/`。

## 7. 常見問題

| 現象 | 原因／處理 |
| --- | --- |
| 有人一直被拉回舊座位／舊位置 | 有人開著舊版分頁在回報位置 → 請他重新整理（新版會自動重載） |
| 道具、投影機各人看到不同 | 隨機在場景蓋完前就算了（`startGameplay` 要在 `buildOffice` 最後）；或種子／時段常數被改 |
| 圖鑑、等級換電腦不見 | `pixelOfficeProgress` 還沒部署到 Worker，或帳號沒綁到人物（訪客不存） |
| 寫入失敗 `Failed to fetch` | 網址不在 `ALLOWED_ORIGINS`（例如本機 4190）；請用 `localhost:8787` 或正式網址 |
| 畫面太亮／太暗、陰影怪 | 看 `index.html` 的 `HemisphereLight`、`DirectionalLight`（`sun`）、`scene.environmentIntensity` 三個亮度；`?flat=1` 可關掉材質與陰影比對 |
| 人物卡牆 | 先看碰撞矩形有沒有登記、通道寬度；`unstick` 會把卡進去的人推出來；A\* 走不通會直接走直線 |
| 狀態一直是下班 | 週末／下班時段後端自動判斷成下班；進入辦公室會自動改在座。管理者的「全員下班」開著時，沒進來的人仍顯示下班 |
| 手機版面重疊 | 看 `@media (max-width:640px)` 區塊（玩家卡、時鐘、按鈕） |

## 8. 還沒做／已知限制

- 四樓固定座位只有 2D 版指定的四位；其他同事不會坐在四樓桌子群。
- 位置同步靠後端欄位，延遲約 0.3–0.5 秒；要更即時需要新增 WebSocket 轉發（要改 Worker）。
- 雲端存檔、位置同步在真實後端的行為，開發時只用模擬後端測過。

## 9. 人物圖集來源（2026-11-02 起）

- 圖集規格不變：12 格橫排（每 30°；0 正面、90 朝右側面、180 背面、270 為 90 的鏡像），`sprites/` 每格 60px、`sprites-hd/` 每格 240px，人物高 224（HD）、腳底離格底 6。
- 新角色走「角色工坊」：照片＋提示詞 → AI 三視圖 → 自動對位（使用者確認）→ AI 補 8 個角度（30/60/120/150/210/240/300/330）→ 轉盤檢查 → 瀏覽器烘焙圖集 → 發佈到雲端。帽子、眼鏡已下架（直接畫進角色，不再單獨做配件）。
- 目前只有 `NAMES` 裡的 12 人會出現在 3D 辦公室；雲端圖集可覆蓋這 12 人的外觀。新增人物還需要座位（`SEATS`）與人物清單。

## 10. 額外人物與指定座位（2026-11-02）

- `…/api/public/characters` 回傳 `{characters:{名字:版本}, seats:{名字:座位編號}}`。名字不在 `NAMES` 的就是「額外人物」：`index.html` 的 `bootChars` 會替他們呼叫 `addChar`，並用 `cloudSeatFor` 把座位寫進 `SEATS`／`SEATS4`；沒有座位的在辦公室自由走動（`applyStatus` 會幫沒有 `home` 的人開 `wander`）。
- 額外人物沒有後端狀態：上下班用 `syncExtraStatus`（時間規則＋全員上班／下班）；不能登入操控。
- 座位編號 `S:x:z:t|b`＝椅子的版面 px（四樓含 3600 偏移）；`t` 坐桌後面向鏡頭、`b` 坐桌前背對鏡頭。可選座位只有辦公桌的椅子（五樓 43 個含左側新桌子群，四樓 56 個含右側兩間辦公室），會議室、茶水間、長桌、廁所不算。**清單在服裝生成器 repo 的 `lib/seat-layout.ts`（量自執行時的 `__plaza.seats`），改了辦公室家具或座位要重新量並兩邊一起改；固定 12 人的座位也在那裡（`FIXED_SEATS`）。** 3D 辦公室收到 `S:` 座位就把人放到那個座標、`sitDown` 坐最近的椅子。
- 本機測試：`?charApi=http://localhost:<port>/characters` 只在 localhost 有效，可指到假的雲端清單。

- 自由走動（沒選座位）的額外人物：`wanderStep` 只在辦公桌區走動（`WALK_AREA`：五樓 x6–1195／z300–1040；四樓本地 x-80–1400／z380–1540，不取點在會議室 H、F/G），用 `findPath` 走路；每 40–120 秒走到電梯、隱藏 3–7 秒後出現在另一層。同一人同一時間只在一層，每個瀏覽器各自隨機、不同步。

## 11. 辦公室流浪貓「橘子」（2026-11-03）

> 完整的寵物規範（角色繪製、機制、功能、同步、後端、做第二隻寵物與狗的差異）見 `PET-SPEC.md`。下面是逐次維護筆記。

- **只住五樓**，一隻、全員共養。程式在 `index.html` 的「辦公室流浪貓」區塊（`catInit/catPlan/catAt/updateCat/catAct/catCare`，緊接在 `tick()` 之前）；`tick()` 呼叫 `updateCat(dt)`，`startGameplay` 後的 `.then` 裡呼叫 `catInit()`。除錯用 `window.__cat`（`at(ms)`、`plan(slot)`、`state()`、`set({belong})`、`give('treat',2)`、`act('treat')`、`click()`）。
- **位置不靠後端同步**：每 75 秒一個時段（`CAT.slot`），`rng('cat:'+時段)`＋台北時段／星期決定去哪（早上門口、午餐茶水間、其餘睡紙箱／空椅子／沒人的桌子／散步，夜間與週末睡紙箱），所有人算出來一樣（和掉落物同一套做法）。路線用 `findPath`（A\*）串起來並快取；約 12%（家貓等級 24%）的時段會「暴衝」：跑兩個點再跑回來、坐下理毛。**改 `catPlan` 的權重或 `CAT.slot` 會讓新舊版本的貓位置不同**，改了請讓使用者重新整理。
- **空椅子／空桌**＝`catInit` 當下沒有人物 `home` 的辦公桌椅（`desks` 取 `deskCells` 中沒人用的）；額外人物（雲端座位）在 `catInit` 之前已載入。茶水檯前新增共用貓碗（`catBowlBuild`）與紙箱（`catBoxBuild`，有碰撞），位置在 `catInit` 用 `blocked()` 從候選點挑第一個空的。
- **本機互動覆蓋（`catLocal`）**：叫牠、餵點心、逗貓棒、蹭腳、被吵醒走開，都只在做互動的那個人畫面上播（貓走向你再走回大家看到的位置）；其他人看到的還是時間表上的貓。
- **兩條進度**：歸屬感（全員共用，決定活動範圍：路過→常客（空椅子、散步）→室友（空桌）→家貓（更常暴衝），門檻 `CAT_LV_AT = [0,30,80,160]`）與個人信任度（陌生／好奇／熟悉／親近，門檻 `TRUST_AT = [0,10,25,50]`，決定叫牠會不會來、會不會玩、登入後會不會走來蹭你）。每天每種互動只有前幾次增加進度（`CAT_GAIN` 的 `cap`，前端與 Worker 兩邊要同步改）；吃飽（點心當天滿 3 次）會拒絕；睡覺時一直摸牠會走開 60 秒；週末碗視為滿（自動餵食器）。沒有「最愛誰」排行榜。
- **後端**：`pixelOfficeCat {name, op:'get'|'care', kind:'feed|treat|play|company|pet', effect:'food|water'}`，存 `pixel_office_settings` 的 `cat:<名字>`（信任、當天次數）與 `cat:office`（歸屬感、碗最後補充時間）；進度只增不減，前端取較大值合併。**這個動作是新加的，Worker 要 `wrangler deploy` 才有效**；沒部署時前端用 localStorage（`pixelCat:<名字>`）暫存，面板會註明「雲端存檔尚未啟用」。
- **道具**：不需要從冰箱拿東西（2026-11-04 起冰箱的「貓咪專用區」與 `catInv` 道具庫存已移除）。點碗：飼料空了就直接加飼料、否則換水（都算「餵食」）；逗貓棒會在玩家手上出現棒子並甩動紅球、玩家面向貓；貓碗為圓形。點心與逗貓棒直接在貓面板按，只受每日次數上限（`CAT_GAIN.cap`）限制，按鈕右上角數字＝今天剩餘次數。
- 還沒做：陽光／安靜程度／桌面擺設影響睡哪張桌子、四樓、貓的專屬圖鑑。

### 貼圖版（2026-11-03）
- 貓不再是方塊模型：`catBuild()` 建一片垂直平面，貼 `assets/cat/cat-atlas.webp`（`cat-atlas.json` 記格子大小）。圖集 3 欄（正面／右側／背面）× 10 列（`CAT_POSES`：stand、walkA、walkB、sit、loaf、sleep、eat、run、groom、belly），每格 391x253（尺寸與 `foot` 見 `cat-atlas.json`，index.html 的 `CAT_CW／CAT_CH／CAT_FOOT` 要同步）、每張圖外圍有腳本加上的 7 px 黑色粗輪廓（`OUT`，改粗細就改 `tools/build-cat-atlas.py` 的 `OUT` 後重跑並同步常數）、腳底離格底 11 px。
- `catPose(a, now)` 負責挑格子：貓的朝向和鏡頭的相對角度 → 5 個視角（0 正面、1 前斜 45°、2 側面、3 後斜 45°、4 背面；以 atan2(|sin|,cos) 四捨五入到 45° 一格，sin<0 時 `scale.x=-1` 鏡像）；pose 對應：walk／rub 以 4.5 Hz 交替 walkA／walkB，run 單張加彈跳，`loaf`（共享狀態「睡覺」）在紙箱（y<.3）用 sleep、椅子／桌上用 loaf，其餘同名。呼吸、吃東西用 `scale.y` 小幅抖動。
- 圖集由 `python3 tools/build-cat-atlas.py` 產生，來源是 `pixel-plaza/ai-views/cat-sheets/*-sheet.webp`（正／側／背）與 `*-q.png`（右前斜、右後斜 45°，同樣由 ChatGPT 依三視圖補畫，高度對齊相鄰視角平均；圖集 5 欄：正、前斜、側、後斜、背）（ChatGPT 網頁版生成的三視圖，藍底 #0066FF；stand 是米底。**只存在本機、不進 Git**，不見了就請 ChatGPT 依三視圖設定稿重畫）。要換圖：換來源 → 跑腳本 → 圖集與 json 一起 commit。
- 除錯：`window.__cat.force({pose, face, y})` 固定姿勢與朝向（face 0＝面向鏡頭、π/2＝朝畫面右），`force(null)` 取消。沒登入時改 `window.__plaza.guestAt` 的 x、z 就能把鏡頭移到貓旁邊。
- 外觀是三花貓（粉色項圈＋鈴鐺），名字目前仍叫「橘子」；要改名改 `CAT.name` 與文案（Worker 的儲存 key 是 `cat:<人名>`／`cat:office`，不含貓名）。

- 貓的面板：叉叉鈕 34×34 正圓靠右上角；點面板外面、按 Esc、人走出 7 單位外都會自動收起來。

### 取名投票（2026-11-03）
- 貓還沒有名字時暫稱「無名小貓」（`CAT.name`）；任何同仁可在貓的面板「幫牠取名字」提名（每人最多 2 個、1～8 字）、投票（每人 1 票，再點一次收回、點別的改投）。投票期從第一次有人打開起 7 天，到期票數最高的名字定案成為貓的名字（同票取較早提名的；到期時完全沒票就再延 3 天）。管理者（名字是 Machi）可移除不當提名、提前結算。
- 後端：`pixelOfficeCat` 的 op `nameGet`（含訪客可讀）／`namePropose`（arg＝名字）／`nameVote`（arg＝提名 id）／`nameClose`／`nameRemove`（arg＝id）。純邏輯在 `worker/src/cat-naming.ts`（測試 `worker/test/cat-naming.test.ts`），整份狀態存 `pixel_office_settings` 的 `cat:name`，有變動才寫。**要 `cd worker && npx wrangler deploy` 才會生效**；沒部署時面板顯示「取名投票還沒開放」。管理者身分由後端驗證登入憑證。
- 前端：`catNameLoad`（啟動與每 90 秒讀一次）、`catNameApply`（定案後 `CAT.name` 換成得標名字，並跳一次「投票結果出爐」）、`catNameHtml／catNameBind`（面板區塊）。在輸入框打字時 `keydown` 不再驅動走路。除錯：`__cat.naming()`、`__cat.nameLoad()`；本機沒有後端時可在頁面裡覆寫 `fetch` 模擬 Worker。

## 倉庫＝設計部遠征隊入口（2026-11-13）
- 五樓倉庫（ROOMS 的 B）中央走進去會收黑並開啟 `expedition/`（內嵌 iframe，`#expFrame`／`#expFade`），邏輯在 `updateTheater()`。觸發範圍 `THEATER`（px，z 已過 `zN`）。遊戲本身是獨立單檔 `expedition/index.html`，不碰後端；離開用 postMessage `expeditionExit`。

## 遊戲風介面（2026-11-15）
- 新增 `pixel-plaza/gameui.css`、`gameui.js`（見 UI-SPEC §11）：單一「選單」整合角色／圖鑑／說明／切換人物／音樂／離開，進場轉場與面板動畫。`index.html` 只多兩行載入（`<link>` 與 `<script src>`，`?v=` 版本號要跟著改，否則 Pages 快取最長 10 分鐘）。
- 舊的彩色按鈕列沒刪，只被隱藏；選單按鈕是轉呼叫它們，所以 `#bWheel/#bDex/#bHelp/#bPeople/#bClose` 的 id 與邏輯不能刪。
- `bgmUI` 的音樂控制條由 `gameui.js` 在載入後搬進選單（輪詢最多 20 秒）。

## 精靈疊層（sprite stacking）樣品（2026-11-24）
- 茶水間「快快乖」是樣品：`snacks/stack_kuaikuai.png`（80 層 56×22 px 的水平薄片，左＝地面）由四視角圖經 https://github.com/danielwh2/sprite-stacking（MIT）的 `views_to_slices.py` 切出；`snackStack3d()` 把每層做成一片水平平面往上疊（每層加一片半層高的複本填縫），轉鏡頭就有真的厚度。其他零食仍是朝向鏡頭的平面圖。
- 其他物件要做：準備 4 視角圖（頂、側、正、背）→ 切片 → 放進 `snacks/` → 呼叫 `snackStack3d(parent, 檔名, 層數, 寬px, 深px, 高度, x, z, y)`。

## 面重疊閃動（z-fighting）守則（2026-11-25）
- 兩個面不可落在同一平面；貼圖（officeDecal）離底面至少 .01，收邊條要比底座高／凸出 .008 以上。
- 投影畫面高度上限 2.0（中心 y 1.2），不可超過牆高 2.3。

## 3D 人物（Machi、Noise、Leona、Amber、Anna）
- 清單 `MODEL3D`（模型網址＋對應的角色工坊造型版本 `atlas`）；`attach3d(c)` 載入後掛在 `c.holder`，原本的 2D 平面圖只保留點選範圍。載入失敗、`?px=1`、或本人發佈了比 `atlas` 新的造型時維持 2D。
- 模型：`MACHI_LITE=1 blender --background --factory-startup --python models/machi/build_machi.py`；節點名稱 `machi_<head|body|armL|armR|legL|legR>__<材質>[_n]`。改模型後把 `?v=` 加一；改關節位置要同步 `PIVOT3D`。
- 動作都在 `c.m3d.update()`：步伐相位跟移動距離走（腳不打滑）、`c.moving > 3.5` 為跑步、`c.sitting` 為坐姿（辦公椅上手會打字）。外框粗細 `INK3D`。
- 髮殼外框：`solidPart()` 只保留貼圖上不透明的三角形做實心描邊（用透明遮罩描邊會在近看時出現虛線）。

## 3D 寵物（2026-11-25）
- `pets3d.js`（舊版程式建模，遊戲裡只在生成版沒有收錄時使用）：寵物的模型與動作：外形依原圖站姿三視圖逐段量尺寸（`SHAPE`，座標＝三視圖縮成 1600 px 寬的像素，200 px＝1 單位），花紋與五官直接貼原圖。
- 貼圖 `assets/pets3d/<id>.webp` 由 `python3 models/pets/build_pet_textures.py` 產生（需要本機的 `ai-views/` 原圖）；版面＝正面／側面／背面（去外框、塗掉眼睛）＋正面原圖（眼睛、口鼻貼片用）。腳本的座標常數要和 `pets3d.js` 的 `REF` 一致。
- 身體材質依各面朝向混合三視圖（權重在 `paint(骨頭, 幾何, [正,側,背])`）；臘腸狗尾巴與項圈、鈴鐺、珠子用單色漸層。外框粗細 `REF.line`，並用 `sink` 往後退一點避免蓬毛交疊處出現雜線。
- 姿勢是各骨頭的偏移量（stand／walk／run／sit／loaf／down／sleep／eat／groom／wag／belly），切換時自動平滑。`catBuild()` 建立、`catPose()` 餵姿勢與移動距離；貼圖載入完成才隱藏 2D 平面圖，載入失敗或 `?px=1` 維持 2D（平面圖也保留當點選範圍）。改 `pets3d.js` 或貼圖後要把對應的 `?v=` 加一。

## 外框粗細（2026-11-25）
- 人物與寵物的黑外框統一為 `EDGE_W`（世界單位，以兩隻狗為準）。立體 Machi 用 `INK3D`（由 `EDGE_W` 換算）；平面人物用 `thickEdge()` 在圖上原有外框（約 `EDGE_BAKED`）外再描一圈；寵物在 `pets3d.js` 的 `REF.line`（px）× `scale` ÷ 200，改 `EDGE_W` 時要一起改。
- 外框「往後退」要沿視線方向推（透視鏡頭只改 z 會讓外框偏向一邊）；寵物預覽請用透視鏡頭檢查。
- 貓的比例以原圖量測值（`SHAPE`）為準；不要整隻拉寬、壓扁做變形（2026-11-25 試過，臉和身體都會變扁，已還原）。改體型先給使用者看預覽再上線。
- 身體、胸毛的零件不能取到原圖的臉或項圈（趴下頭移開就會看到第二張臉）：用 `paint` 的 `map` 限制取樣高度，或在貼圖腳本塗掉；改完用「把頭藏起來」的方式檢查。

## 3D 角色展示間（`viewer.html`）
- 網址 `pixel-plaza/viewer.html`（參數 `who`、`pose`、`yaw`、`ver=live`）。Machi＋四隻寵物，可旋轉縮放、切動作、白膜、平面投影、並排看本機參考圖。
- Machi 的綁定程式是直接從 `index.html` 的 `const MODEL3D` 到 `async function addChar(` 之間取出執行，這兩個標記不要改名，中間新增的外部相依要同步補到 viewer。
- 改寵物造型先改 `pets3d-draft.js`（只有展示間會載入），使用者在展示間同意後再覆蓋 `pets3d.js` 並更新版本參數。
- 兩隻貓的白膜版造型由 `models/pets/white_cat.py` 產生（量測值＝使用者提供的白膜三視圖，圖在本機 `pixel-plaza/ai-views/cat-white/`）：從專案根目錄執行，讀線上版 `pets3d.js`、輸出 `pets3d-draft.js`；調造型改腳本裡的數值，不要手改 draft。上線覆蓋 `pets3d.js` 之後這支腳本即停用。
- 貓臉的鼻子、嘴巴、鬍鬚一律用原圖畫好的（頭部花紋照原圖座標、`faceMap` 分段對位高度），不要另外建鼻子或嘴線。側臉輪廓靠幾何調整（眼睛兩側內收、鼻頭挺出），正面看不受影響。
- `build_pet_textures.py` 清串珠／項圈的範圍不可往上蓋到臉（虎斑貓的鼻嘴曾因此被抹糊）。
- 試作版貓眼睛：貼齊頭面（只高出約 0.014，更高會被說太凸、挖低會被說凹），改完要看 0／40／65／90 度；貼片半徑是眼睛的 1.2 倍（貼圖清眼睛的範圍要比它小）。不要挖眼窩或壓平臉面、不要依視角切換貼片、不要另畫側面笑嘴（使用者都退回過）。

## 生成版 3D 貓（遊戲裡的兩隻貓）
- `update()` 在模型載入前就會被呼叫：`makePet` 建立 `Skeleton` 之前一定要把骨頭歸回 `userData.rest`（位置、旋轉、縮放），拿掉會出現走路身體變形。
- `pets3d-gen.js`（遊戲 `index.html` 的 `catBuild` 與 `viewer.html` 共用；狗仍用 `pets3d.js`）＋`assets/pets3d-gen/`。遊戲裡縮放 .485、外框 .055；改模組要同時更新 `index.html` import 的 `?v=`。
- 重建貼圖要帶 id：`gen_cat_texture.py cat|cat2`；虎斑貓的模型另加 `whiskers` 旗標清掉生成出來的鬍鬚管。每隻貓的骨架、脖子線、鈴鐺、尾巴參數在 `IDS`。虎斑貓臉較平，正 90 度只看得到眼睛邊緣；不要改成另外投一顆側面眼睛（斜面會出現四顆眼）。
- 重建：`models/pets/gen_cat_model.py`（Blender，原始 GLB 在本機 `ai-views/cat-glb/`）→ `models/pets/gen_cat_texture.py`；改貼圖要更新 `pets3d-gen.js` 的 `?v=`。
- 貼圖是正交三視圖（寬高 2.6、中心高 1.1）；對位靠腳本裡的特徵點，換模型要重量。
- 圖生 3D 的空間匿名可用的 GPU 時間很短：只能呼叫 `/shape_generation`（上色那支會超時或報錯）。
- 動作：骨架與權重在 `pets3d-gen.js` 的 `IDS`／`weigh()`（脖子斜線、背線、腿高度是照這顆模型量的）；姿勢數值抄自 `pets3d-draft.js`，理毛、吃、趴睡有針對一體成形的網格調小。項圈和鈴鐺跟著頭。
- 兩隻狗 2026-11-26 起遊戲都用生成版（`catBuild` 縮放 臘腸 .54／薩摩耶 .62、外框 .062／.054，高度對齊舊版）。改模型或貼圖要同時更新 `pets3d-gen.js` 內的 `v` 與 `index.html` import 的 `?v=`。
- 狗的原始模型是本機生成（`~/hunyuan3d-local`，`venv/bin/python gen.py <輸入資料夾> <id> out/<id>.glb`，一隻約 15 分鐘，不進 Git）。清理：`gen_cat_model.py ... span=3.8`（臘腸身體長）／`beadeyes backears`（薩摩耶：眼睛壓平、切掉生成出來的後面那對耳朵；兩個旗標都要帶）；貼圖 `gen_cat_texture.py dog1|dog2`。鼻頭是 shader 畫在立體上（`nose`），不要改回貼圖投影（側面會出現黑圈）。
- 薩摩耶（`crisp`）：深色與粉紅色只允許出現在眼睛、口鼻、腮紅、內耳的範圍，其他一律蓋成毛色；白毛立體感照模型法線打淡影，不用原圖陰影線。立耳只在最前面那層上內耳色（`earFront`）。外框要退得比較深（`sink`，口鼻另加 `aSink`），否則皺褶會穿出黑色碎線。

## 設計部立體人物（手工建模，2026-11-26 起用在遊戲）
- 做法同 Machi：models/people/<名字>.py（共用工具 models/people/kit.py），逐段放樣＋原畫貼圖；預設不要用圖片生成立體模型（使用者比較過，明顯較差；Eric 的混合做法例外，見下一條）。
- Eric（傅思凱）是混合版：頭、頭髮、臉、眼鏡用本機 AI（~/hunyuan3d-local，輸出 eric.glb 不在 Git）生成外型後重畫貼圖（eric_ai.py），身體、手、腳用手工版（eric.py），最後用 eric_combine.py 合併（指令寫在檔頭）。AI 模型的手臂與身體黏在一起，直接切肢體會破洞，不要走回那條路。同名節點被加 .001 時遊戲認不出結尾的 _n，編號要放在 _n 前面。
- 跳舞：舞步在 danceMove()（月球漫步、週末夜狂熱、扭扭舞、合體舞、龜派氣功，每段 8 拍），c.dancing 開關；MODEL3D 加 dance:true 的人才開放（先只有 Machi，其他人要先在展示間「跳舞」檢查穿模）。選單「跳舞」呼叫 HUD 的隱藏按鈕 bDance，快捷鍵 F。同步：WebSocket {t:'dance', on, beat}（pushDance／remoteDance，Worker 在 pixel-ws.ts 的 parseDance）；只有走得了即時通道的本人（登入帳號＝角色名）送得出去，訪客看得到。
- viewer.html 用 new Function 借遊戲的 attach3d：attach3d 新增用到的全域常數時，viewer 的參數列要一起補。
- 產出 assets/people3d/<名字小寫>.glb，節點名沿用 machi_<部位>__<材質>，index.html 的 attach3d 直接套動作。遊戲在 index.html 的 MODEL3D、展示間在 viewer.html 的 PEOPLE 登記，換檔兩邊的 ?v= 都要改。
- 重建：Blender --background --factory-startup --python models/people/noise.py -- <預覽圖資料夾>。
- MODEL3D 的 atlas＝上線當時角色工坊發佈的版本（Leona 8、Anna 3；Noise、Amber 沒發佈過填 0）。本人之後發佈更新的造型，遊戲會自動改回 2D。
- 肩前髮束與耳朵直接剪原畫：kit.py 的 art_panel（Amber、Anna 髮束）、art_ear（Noise、Anna 耳朵）；座標用 expedition/story/<名字>_neutral.webp 的像素。
- 凹形輪廓的立體小物（布丁狗、抱東西的手、蝴蝶結、Amber 耳朵）用 art_puff（格子網格＋透明裁切）；art_ear 只適合接近圓形的輪廓，凹形會折出黑線破面。
- 要做厚的立體物用 art_puff 的 plump=True（充氣式厚度、邊緣融成背面底色），再配 inset、line。
- 改臉型／耳朵／髮際線要做「原圖與模型同尺寸疊圖」核對：正面算圖用環境變數 TILT=0（算圖 3 px＝原圖 12 角度圖的 1 px），MACHI_VIEWS 指定角度。Noise 的 12 角度圖第 1～3 格都是 30～50 度的斜角，不是正側面。

## Machi 立體模型改用本機 AI 生成（2026-11-28）
- `assets/machi3d/machi.glb` 由公司電腦 `E:\AI\Hunyuan3D` 的流程產生，不在 Git：`mv4.py`（四視角白模，來源 `sprites-hd/Machi.png` 第 0/3/6/9 格）→ `paint.py` → `face_fix.py`（臉直接投影原圖）→ `blender_outline.py` → `rig_anim.py`（`FACES=12000`，切開肢體、重做手臂）→ `to_game.py`。
- 節點名 `machi_<部位>__<材質>_n`（輪廓線是模型自帶的反向外殼，所以全部 `_n`，遊戲不另外描邊）；關節位置寫在 `MODEL3D.Machi.pivot`。換模型要一起改 pivot 與 `?v=`。
- 舊的手工建模版仍可用 `models/machi/build_machi.py` 重建；要換回去：還原 glb、拿掉 pivot、`?v=` 加一。
- Hunyuan3D 社群授權不含歐盟、英國、南韓。

## Noise／Leona／Amber／Anna 也改用本機 AI 生成（2026-11-28）
- 流程在公司電腦 `E:\AI\Hunyuan3D`：`mv4.py` → `paint.py` → `face_clean.py`（臉＝單一膚色＋立繪五官）→ `plush.py`（只有 Leona 的布丁狗，用遠征隊高解析立繪）→ `build4.py` → `rig4.py` → `assets/people3d/<名字>.glb`。
- 每人的關節位置寫在 `MODEL3D.<名字>.pivot`，換模型要一起改 pivot 與 `?v=`（`index.html` 與 `viewer.html`）。傅思凱（eric.glb）仍是手工建模版。
- 長髮三位沒有獨立的頭部零件（整個上身一起動）；Anna 背包那側、Leona 抱布丁狗那隻手不會擺動。
- 舊手工建模版在 git 歷史，腳本在 `models/people/`；要換回去：還原 glb、拿掉 pivot、`?v=` 加一。

## 圖鑑與合成遊戲連動（2026-11-28）

- 「辦公室翻身記」拿到的物件用 `pixelOfficeProgress`（`from:'merge'`）解鎖本圖鑑；後端回 `progress.fresh`，`dexBadge()` 在 `#bDex` 掛 `has-new`（`gameui.js` 同步到「選單」鈕與選單列），格子右上顯示 NEW。關閉圖鑑面板後以 `seen` 回報清除。對照表在 `office-merge/dexmap.js`：`DEX_FLOOR`／`DEX_MEET` 只能接在最後面。

### 元宇宙後端驗證

`pixelOfficeUpdate`、`pixelOfficeStaffBack`、限時動態新增與刪除、`pixelOfficeProgress`（含讀取）、寵物互動與取名寫入，以及小遊戲排行榜儲存都需要有效的 `editorToken`；原則上只能操作自己的名字，管理者可操作其他人，但排行榜儲存仍只能操作自己。`pixelOfficeFun` 共用道具任何登入者可寫，等級稱號更新僅管理者可寫。狀態、排行榜列表及寵物讀取仍可匿名觀看。憑證失效回傳 `TOKEN_EXPIRED`，前端停止自動同步並保留本機進度。

## 即時同步的兩條連線（2026-12-01）

- `/ws`（主資料物件，亞洲）：只用來通知「有新版本」，收到就重讀 `pixelOfficeState`。
- `/relay`（`worker/src/pixel-relay.ts`，Durable Object `pixel-wnam`）：位置、跳舞、升級特效，只轉發不寫資料。放在美西是因為台灣連線入口常在聖荷西（`/cdn-cgi/trace` 的 `colo=SJC`），放亞洲要多跑兩趟太平洋。若公司網路改成從亞洲入口進來（colo=TPE／HKG 等），要把轉送站改回亞洲（換一個物件名稱＋`locationHint:'apac'`）。
- 身分：hello 帶登入 token，由 `pixelRelayIdentify` 確認（帳號、姓名、顯示名、座位帳號任一相符）。沒通過就退回 HTTP（延遲約 1 秒以上）。


## 柔和圓潤風預覽 `?style=soft`（2026-12-03）
- 網址加 `?style=soft`（可與 `?as=名字` 併用）開啟：外框改咖啡色 `0x7a5333`（`outlineMat`）、地板換暖奶油色、燈光偏暖、方塊倒角放大（`roundedGeo`）、鏡頭改等角（`camYaw` 預設 45°、窄視角 24°、拉遠，見 `camOff`；按 R 回到 45°）。預設畫風完全不變。旗標常數 `SOFT`。
- 目前只是第一步：藍色辦公桌（指定色）、人物／寵物自帶的描邊、聖誕積雪都還沒改。要正式改版再逐項處理並同步 `UI-SPEC.md`。

### 柔和風：AI 手繪家具圖片（2026-12-03）
- `?style=soft` 下，辦公桌改成 `assets/soft/*.webp` 的手繪圖（Higgsfield GPT Image 2.6 生成，透明背景、咖啡色線條、藍色桌）；地板也換成 `floor.webp`。鏡頭鎖定等角 45°（`updateBillboards` 內強制 `camYaw`），圖片直立朝向鏡頭（`softSprite()`、`softSprites[]`、`SOFT_STRETCH` 抵消俯視縮短），`alphaTest` 讓人物仍會被正確遮住。
- 實作：**桌子本身沿用 3D 方塊**（尺寸與背靠背對齊精準；手繪桌面圖的比例對不上場景尺寸、整組會歪，已放棄）。`deskBlock3d` 在柔和風下、**只有深藍 `0x1d4ba0` 的桌組**把桌上原本的 3D 螢幕、鍵盤、筆電移除（`softDevice()`），改放手繪電腦圖貼在桌面中心（y=.95）：上排（螢幕朝北）放機背 `imac_back`／`laptop_back`，下排放 `*_off`，椅子上有人時 `syncSoftScreens()` 換成 `*_on`；這些圖也加進 `cell.items`，所以離席／空桌會跟著收起。設計部前面 3×2 那組是 iMac（`kind==='imac'`），其餘筆電。米色／木色桌（四樓、倉庫）先維持原 3D。鏡頭仰角 30°（2:1 等角，`camOff`／`SOFT_STRETCH`）。地板 `floor.webp` 是灰階（`#c8cfd8`～`#e8ecf1`）。`chair/plant/shelf/cabinet/fence` 圖已生成，尚未接進場景。顏色必須沿用 3D 配色：桌面 `#1d4ba0`、桌腳 `#8c98ad`、iMac `#f4f1ea`、筆電 `#2b2f36`／鍵盤 `#3b3f47`。
- 圖片是第一批試做（8 張，花約 14 點）；之後新增家具都用同樣風格提示詞（等角 2:1、柔和手繪、咖啡色 `#7a5333` 線條、透明背景）。
