# 辦公室槍戰（打怪版）

網址 https://emc-art.com/fps/ 。2026-12-01 整個重寫：原本的英雄搶點射擊改成打怪賺金幣（舊版在 git 歷史，commit c308955c8 以前）。

## 檔案
| 檔案 | 內容 |
|---|---|
| `index.html` | 畫面介面與樣式（深淺色跟網站按鈕） |
| `game.js` | 主程式：輸入、玩家、技能、商店、連線合作 |
| `data.js` | **所有數值**：武器、技能包、怪物、波數、金幣、紀錄規則 |
| `sim.js` | 怪物與波數（房主計算）、開槍命中 |
| `view.js` | three.js 畫面（俯視角與第一人稱共用一個場景） |
| `audio.js`／`store.js`／`net.js` | 聲音、紀錄、連線 |
| `voice/` | 語音播報音檔（賽車與足球也在用，不要刪） |

## 改數值
改 `data.js`，然後跑 `node fps/test.mjs`（含平衡模擬）。技能的實際效果分兩邊：打怪的部分在 `sim.js` 的 `cast()`，作用在玩家身上的在 `game.js` 的 `selfSkill()`／`applyCast()`。新增技能包要三處一起加。

## 紀錄
- 只記「累計賺到的金幣」和擁有的東西，目前金幣＝累計－花掉的；合併兩台裝置時數字取大、買過的都算。
- 本機鍵 `emcFpsSaveV3:帳號名`（沒登入是 `_guest`，登入後併入一次）。
- 雲端：Worker `POST /minigames/fpssave`（登入 token 驗證帳號）、`GET` 排行榜；資料表 `fps_save` 在 `MinigameBoard` 的 `fps` 實例。**改後端要部署 Worker**。

## 連線
沿用辦公室對決的中繼房間 `/duel`（最多 4 人，開打後鎖房）。房主計算怪物，每秒約 10 次把狀態傳給訪客；每個人自己算開槍命中與自己受的傷害。訊息格式版本 `v:2`（見 `game.js` 的 `onMessage`）。

## 本機測試
中繼只放行 `localhost:8787`；本機另開 `wrangler dev` 時用網址參數指過去（只在 localhost 有效）：
`?as=名字&api=http://localhost:埠&ws=ws://localhost:埠/duel`。
`?view=top|fps` 強制視角；`?debug=1` 開啟 `window.FPS`（`FPS.run(秒)` 快轉）。**不要用測試資料打正式後端。**
