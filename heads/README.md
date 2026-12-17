# 頭頭是道（辦公室大頭連連消）

https://emc-art.com/heads/ ・元宇宙右上「小遊戲」面板也有入口（`pixel-plaza/index.html` 的 `EXP_GAMES.heads`）。
企劃書（完整一年規劃）：https://claude.ai/artifact/6mr9BaJ8kGqWsmwXAwA1Eq

## 現在做到哪（第一階段：可玩原型，2026-12-17）
- 一局 60 秒：手指／滑鼠拖過相鄰、同一張臉的大頭，放開就消除；連 7／10／13 顆以上生出小／大／星星泡泡，點破炸一圈。
- 消 120 顆進 Fever（10 秒、分數 ×3、計時器停 3 秒）；兩秒內接著消算連擊。
- 24 位角色＝`office-merge/logic.js` 的 20 位同事＋小幫手的 4 隻寵物（坂本龍喵、咪咪喵、腸汪、北泡泡），每位一個技能（`logic.js` 的 `CHARS`）。
- 開局送 5 次免費轉蛋（保證新角色），之後一次 3,000 遊戲幣；轉到重複的技能 +1（最多 Lv6），滿了退 500。
- 角色等級（Lv1～30，加基礎分）、開局道具 4 種（遊戲幣）、最高分與本週最高（本機）。
- 遊戲幣＝跨遊戲共用錢包（`assets/game-gold.js`、Worker `gameGold` 的 `sync`，game＝`heads`），算進每日 5,000 上限，不併入舊餘額。訪客只存本機。
- 還沒做：雲端存檔、排行榜、每日／每週任務、每月活動、平台幣快捷付款、咖啡體力（見企劃書第二～四階段）。

## 檔案
| 檔案 | 內容 |
| --- | --- |
| `logic.js` | 角色、技能數值、分數、轉蛋、存檔格式（純函式） |
| `game.js` | 一局：圓形物理、連線、技能效果、Canvas 畫面 |
| `chars.js` | 大頭圖：元宇宙角色圖集（雲端→`pixel-plaza/sprites-hd`），寵物用 `assets/xiao*.webp`；烘成圓形 |
| `main.js` | 首頁、角色、轉蛋、道具、結算、遊戲幣同步、深淺色 |
| `audio.js` | WebAudio 即時合成音效 |
| `style.css` | 深綠／淺綠＋胖圓角、彈跳動畫；手機規則在檔尾 |
| `test.mjs` | `node heads/test.mjs` |

## 規則
- 改存檔格式要把 `SAVE_VERSION` 加 1（舊存檔會重來，正式上雲端後要改成搬移）。
- 技能數值改了要跑平衡模擬：本機 `python3 -m http.server 8787` 在 repo 根目錄，用 Playwright 開 `http://localhost:8787/heads/?as=Machi`，在頁面裡 `import('/heads/game.js')`，`paused=true` 後手動呼叫 `step(1/120)`，機器人每 0.45 秒連最長的一條、技能好了就放，每位跑 10 局比平均分。2026-12-17 的結果大多在平均 ±15% 內；李明庭（泡泡）與吳冠賢（萬用連）機器人不會善用，實際玩起來比模擬強。
- 本機（localhost）不打正式後端，`?as=名字` 可以指定身分；`window.__heads` 看存檔與遊戲狀態。
- 色彩照根目錄 `CLAUDE.md` 的小遊戲規範（深色＝深綠、淺色＝淺綠，跟網站深淺色按鈕）。
