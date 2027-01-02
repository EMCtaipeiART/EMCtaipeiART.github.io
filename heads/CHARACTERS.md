# 頭頭是道：26 個角色完整資料

這份檔案由 `node heads/tools/char-doc.mjs` 從程式產生，**不要直接改這裡**：改下面指到的程式或圖檔，再重跑一次。
遊戲：https://emc-art.com/heads/　整體說明見 [README.md](README.md)，招式設計原意見 [SKILLS-V2.md](SKILLS-V2.md)（舊企劃，實際以程式為準）。

## 修改前必讀
- 數值與招式文字在 [logic.js](logic.js) 的 `CHARS`；Lv1→Lv10 的成長用 `L／Li／G` 三個函式（檔案開頭有說明）。
- 招式操作與動畫在 [acts.js](acts.js)（`ACTS` 對照 kind → class），盤面效果在 [game.js](game.js)。
- 改完跑 `node heads/test.mjs`（含技能平衡模擬）；地獄難度的血量以真人結算畫面為準，不要只看模擬。
- 改了 js／css／圖檔要把引用處的 `?v=` 版本號加一（同一個模組各處版本要一致），否則手機會讀到舊檔。
- 介面風格：按鈕與面板是立體胖圓、深綠／淺綠、主按鈕黃色；零件用生圖，不要用 CSS 硬畫，不要緞帶與彩帶罐頭特效。
- 修改後在根目錄 `MAINTENANCE_LOG.md` 檔尾記一段；不要發公告、標題不加【同仁】。
- 生圖、配樂會花點數，先取得使用者同意。

## 角色索引
| # | 角色 | 分組 | 招式 | 類型 |
| --- | --- | --- | --- | --- |
| 1 | Machi | 設計部 | 拍板定案 | 消除 |
| 2 | Amber | 設計部 | 提案大成功 | 資源 |
| 3 | Anna | 設計部 | 改稿魔法 | 輔助 |
| 4 | Leona | 設計部 | 清點盤查 | 消除 |
| 5 | Noise | 設計部 | 系統備援 | 時間 |
| 6 | 廖秦葦 | 企劃部／專案部 | 時程凍結 | 時間 |
| 7 | 李明庭 | 企劃部／專案部 | 需求一次到位 | 消除 |
| 8 | 鄭筱舢 | 企劃部／專案部 | 會議召集 | 輔助 |
| 9 | 吳冠賢 | 企劃部／專案部 | 跨部門串連 | 輔助 |
| 10 | 余采馨 | 企劃部／專案部 | 連環催稿 | 分數 |
| 11 | 黎子瑄 | 企劃部／專案部 | 大筆預算 | 消除 |
| 12 | 王藍庭 | 企劃部／專案部 | 進度追蹤 | 消除 |
| 13 | 陳雅筠 | 同仁 | 點名時間 | 消除 |
| 14 | 謝榕 | 同仁 | 午茶時間 | 分數 |
| 15 | 傅思凱 | 同仁 | 加班衝刺 | 分數 |
| 16 | 古晟如 | 同仁 | 整理桌面 | 輔助 |
| 17 | 周鈴真 | 同仁 | 便利貼標記 | 分數 |
| 18 | 朱祖翎 | 同仁 | 影印機連發 | 消除 |
| 19 | 王穗紜 | 同仁 | 斜線支援 | 消除 |
| 20 | 邱品豪 | 同仁 | 經驗分享 | 資源 |
| 21 | 蔡宜君 | 同仁 | 花開報到 | 消除 |
| 22 | 坂本龍喵 | 寵物 | 午睡貓掌 | 消除 |
| 23 | 咪咪喵 | 寵物 | 伸懶腰 | 消除 |
| 24 | 腸汪 | 寵物 | 搖尾巴 | 輔助 |
| 25 | 北泡泡 | 寵物 | 笑咪咪泡泡 | 消除 |
| 26 | 透明人 | 補位 | — | — |

## 共用規則
- 清單以外、自己做好角色的新同事會自動加入（[logic.js:93](logic.js#L93)），招式從五種入門招式依名字固定分配：新人報到（消除）、準時打卡（時間）、熱血新鮮人（輔助）、自我介紹（分數）、見面禮（資源）。
- 技能最高 Lv10、角色等級最高 Lv30；寵物親密度門檻 0／4／12／28／52。
- 合體技依主角招式類型加成：消除＝再多清一大片、時間＝再多 4 秒、輔助＝6 秒內傷害與分數 ×1.5、分數＝Fever 條直接加一半、資源＝多拿 40 遊戲幣。
- 離職下架名單來自元宇宙管理者工具，程式裡的預設值只是連不上時用。

## 1. Machi

- 分組：設計部　代表色：`#ff8fb1`
- 招式：**拍板定案**（消除，kind＝`clearMost`）
- 資料定義：[logic.js:40](logic.js#L40)
- 程式：操作與動畫 [acts.js:77](acts.js#L77)（class Stamp）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#ff9d1f`、副色 `#c81e2e`、進場 `drop`、底紋 `rays`、粒子 `chip`、前景起點 0.72
- 圖檔：玩偶大頭 [plush/Machi.webp](plush/Machi.webp)、開場逐格特效 [fx/cut/Machi.webp](fx/cut/Machi.webp)、人物頭像 [who/Machi.webp](who/Machi.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/Machi.webp](../pixel-plaza/sprites-hd/Machi.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 點一種頭，大印章蓋下去全部消掉，怪物嚇呆 2 秒 | 24 | `0` |
| Lv6 | 點一種頭，大印章蓋下去全部消掉，再消掉另一種的 50%，怪物嚇呆 4 秒 | 20 | `0.5` |
| Lv10 | 點一種頭，大印章蓋下去全部消掉，再消掉另一種的 75%，怪物嚇呆 5 秒 | 19 | `0.75` |

## 2. Amber

- 分組：設計部　代表色：`#ffb44d`
- 招式：**提案大成功**（資源，kind＝`coinRain`）
- 資料定義：[logic.js:42](logic.js#L42)
- 程式：操作與動畫 [acts.js:118](acts.js#L118)（class Slot）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#ffc21f`、副色 `#8a1030`、進場 `spin`、底紋 `dots`、粒子 `coin`、前景起點 0.9
- 圖檔：玩偶大頭 [plush/Amber.webp](plush/Amber.webp)、開場逐格特效 [fx/cut/Amber.webp](fx/cut/Amber.webp)、人物頭像 [who/Amber.webp](who/Amber.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/Amber.webp](../pixel-plaza/sprites-hd/Amber.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 三格拉霸，點一下停一格，圖案一樣越多消越多；5.0 秒內每消一顆多掉 3～5 倍金幣、對怪物傷害 +30% | 16 | `{"sec":5,"mult":3}` |
| Lv6 | 三格拉霸，點一下停一格，圖案一樣越多消越多；8.0 秒內每消一顆多掉 4～6 倍金幣、對怪物傷害 +30% | 12 | `{"sec":8,"mult":4}` |
| Lv10 | 三格拉霸，點一下停一格，圖案一樣越多消越多；9.5 秒內每消一顆多掉 5～7 倍金幣、對怪物傷害 +30% | 11 | `{"sec":9.5,"mult":5}` |

## 3. Anna

- 分組：設計部　代表色：`#c99bff`
- 招式：**改稿魔法**（輔助，kind＝`convert`）
- 資料定義：[logic.js:44](logic.js#L44)
- 程式：操作與動畫 [acts.js:150](acts.js#L150)（class Ink）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#b06bff`、副色 `#3a1a78`、進場 `swing`、底紋 `waves`、粒子 `ink`、前景起點 0.64
- 圖檔：玩偶大頭 [plush/Anna.webp](plush/Anna.webp)、開場逐格特效 [fx/cut/Anna.webp](fx/cut/Anna.webp)、人物頭像 [who/Anna.webp](who/Anna.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/Anna.webp](../pixel-plaza/sprites-hd/Anna.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 在盤面畫一筆，畫到的最多 11 顆變成 Anna，封印也會解開 | 20 | `11` |
| Lv6 | 在盤面畫一筆，畫到的最多 18 顆變成 Anna，封印也會解開 | 16 | `18` |
| Lv10 | 在盤面畫一筆，畫到的最多 22 顆變成 Anna，封印也會解開 | 15 | `22` |

## 4. Leona

- 分組：設計部　代表色：`#6fd3ff`
- 招式：**清點盤查**（消除，kind＝`rows`）
- 資料定義：[logic.js:46](logic.js#L46)
- 程式：操作與動畫 [acts.js:171](acts.js#L171)（class Scan）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#1fd8c4`、副色 `#063a4a`、進場 `scan`、底紋 `grid`、粒子 `beam`、前景起點 0.72
- 圖檔：玩偶大頭 [plush/Leona.webp](plush/Leona.webp)、開場逐格特效 [fx/cut/Leona.webp](fx/cut/Leona.webp)、人物頭像 [who/Leona.webp](who/Leona.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/Leona.webp](../pixel-plaza/sprites-hd/Leona.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 掃描線上下跑，看準點一下，消掉那 一橫排（對怪物傷害 ×2） | 14 | `1` |
| Lv6 | 掃描線上下跑，看準點一下，消掉那 三橫排（對怪物傷害 ×2） | 10 | `3` |
| Lv10 | 掃描線上下跑，看準點一下，消掉那 四橫排（對怪物傷害 ×2） | 9 | `4` |

## 5. Noise

- 分組：設計部　代表色：`#7be39a`
- 招式：**系統備援**（時間，kind＝`timeBurst`）
- 資料定義：[logic.js:48](logic.js#L48)
- 程式：操作與動畫 [acts.js:185](acts.js#L185)（class Rewind）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#2f6bff`、副色 `#062a18`、進場 `glitch`、底紋 `grid`、粒子 `pixel`、前景起點 1
- 圖檔：玩偶大頭 [plush/Noise.webp](plush/Noise.webp)、開場逐格特效 [fx/cut/Noise.webp](fx/cut/Noise.webp)、人物頭像 [who/Noise.webp](who/Noise.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/Noise.webp](../pixel-plaza/sprites-hd/Noise.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 畫面倒帶再重新開機：時間 +2 秒（一局最多 18 秒），消掉怪物旁（或中央）一圈，並清光廢紙與封印 | 26 | `{"sec":2,"r":70}` |
| Lv6 | 畫面倒帶再重新開機：時間 +4 秒（一局最多 18 秒），消掉怪物旁（或中央）一圈，並清光廢紙與封印 | 22 | `{"sec":4,"r":110}` |
| Lv10 | 畫面倒帶再重新開機：時間 +5 秒（一局最多 18 秒），消掉怪物旁（或中央）一圈，並清光廢紙與封印 | 21 | `{"sec":5,"r":130}` |

## 6. 廖秦葦

- 分組：企劃部／專案部　代表色：`#ffd166`
- 招式：**時程凍結**（時間，kind＝`freeze`）
- 資料定義：[logic.js:50](logic.js#L50)
- 程式：結算 [game.js:443](game.js#L443)
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#8fdcff`、副色 `#1f5fae`、進場 `freeze`、底紋 `shard`、粒子 `ice`、前景起點 0.8
- 圖檔：玩偶大頭 [plush/廖秦葦.webp](plush/%E5%BB%96%E7%A7%A6%E8%91%A6.webp)、開場逐格特效 [fx/cut/廖秦葦.webp](fx/cut/%E5%BB%96%E7%A7%A6%E8%91%A6.webp)、人物頭像 [who/廖秦葦.webp](who/%E5%BB%96%E7%A7%A6%E8%91%A6.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/廖秦葦.webp](../pixel-plaza/sprites-hd/%E5%BB%96%E7%A7%A6%E8%91%A6.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 時間凍結 3.2 秒，期間連到的頭先結冰，結束時一條一條碎開、連擊一路往上加 | 23 | `3.2` |
| Lv6 | 時間凍結 5.6 秒，期間連到的頭先結冰，結束時一條一條碎開、連擊一路往上加 | 19 | `5.6` |
| Lv10 | 時間凍結 6.8 秒，期間連到的頭先結冰，結束時一條一條碎開、連擊一路往上加 | 18 | `6.8` |

## 7. 李明庭

- 分組：企劃部／專案部　代表色：`#ff9f80`
- 招式：**需求一次到位**（消除，kind＝`bubbles`）
- 資料定義：[logic.js:52](logic.js#L52)
- 程式：操作與動畫 [acts.js:200](acts.js#L200)（class Blow）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#ffb8cf`、副色 `#e0709f`、進場 `puff`、底紋 `dots`、粒子 `bubble`、前景起點 0.8
- 圖檔：玩偶大頭 [plush/李明庭.webp](plush/%E6%9D%8E%E6%98%8E%E5%BA%AD.webp)、開場逐格特效 [fx/cut/李明庭.webp](fx/cut/%E6%9D%8E%E6%98%8E%E5%BA%AD.webp)、人物頭像 [who/李明庭.webp](who/%E6%9D%8E%E6%98%8E%E5%BA%AD.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/李明庭.webp](../pixel-plaza/sprites-hd/%E6%9D%8E%E6%98%8E%E5%BA%AD.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 按住吹泡泡，吹到綠圈再放開，最多變出 5 顆大泡泡，戳破一顆旁邊的會連環爆；吹太久會破 | 10 | `5` |
| Lv6 | 按住吹泡泡，吹到綠圈再放開，最多變出 7 顆大泡泡，戳破一顆旁邊的會連環爆；吹太久會破 | 6 | `7` |
| Lv10 | 按住吹泡泡，吹到綠圈再放開，最多變出 8 顆大泡泡，戳破一顆旁邊的會連環爆；吹太久會破 | 5 | `8` |

## 8. 鄭筱舢

- 分組：企劃部／專案部　代表色：`#9ad0ff`
- 招式：**會議召集**（輔助，kind＝`gather`）
- 資料定義：[logic.js:54](logic.js#L54)
- 程式：操作與動畫 [acts.js:214](acts.js#L214)（class Gather）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#ffcf2f`、副色 `#e05a10`、進場 `shout`、底紋 `rings`、粒子 `bolt`、前景起點 1
- 圖檔：玩偶大頭 [plush/鄭筱舢.webp](plush/%E9%84%AD%E7%AD%B1%E8%88%A2.webp)、開場逐格特效 [fx/cut/鄭筱舢.webp](fx/cut/%E9%84%AD%E7%AD%B1%E8%88%A2.webp)、人物頭像 [who/鄭筱舢.webp](who/%E9%84%AD%E7%AD%B1%E8%88%A2.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/鄭筱舢.webp](../pixel-plaza/sprites-hd/%E9%84%AD%E7%AD%B1%E8%88%A2.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 按住一種頭喊集合，16 顆同伴會跟著手指聚過來，最先到的一顆變成特大頭 | 10 | `16` |
| Lv6 | 按住一種頭喊集合，24 顆同伴會跟著手指聚過來，最先到的兩顆變成特大頭 | 6 | `24` |
| Lv10 | 按住一種頭喊集合，28 顆同伴會跟著手指聚過來，最先到的兩顆變成特大頭 | 5 | `28` |

## 9. 吳冠賢

- 分組：企劃部／專案部　代表色：`#8fe3d0`
- 招式：**跨部門串連**（輔助，kind＝`wild`）
- 資料定義：[logic.js:56](logic.js#L56)
- 程式：結算 [game.js:444](game.js#L444)
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#ff5a5a`、副色 `#1f2a5a`、進場 `swing`、底紋 `cross`、粒子 `bolt`、前景起點 1
- 圖檔：玩偶大頭 [plush/吳冠賢.webp](plush/%E5%90%B3%E5%86%A0%E8%B3%A2.webp)、開場逐格特效 [fx/cut/吳冠賢.webp](fx/cut/%E5%90%B3%E5%86%A0%E8%B3%A2.webp)、人物頭像 [who/吳冠賢.webp](who/%E5%90%B3%E5%86%A0%E8%B3%A2.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/吳冠賢.webp](../pixel-plaza/sprites-hd/%E5%90%B3%E5%86%A0%E8%B3%A2.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 4.0 秒內紅線牽起不同人的頭，放開還會通電、把旁邊的也消掉 | 20 | `4` |
| Lv6 | 6.5 秒內紅線牽起不同人的頭，放開還會通電、把旁邊的也消掉 | 16 | `6.5` |
| Lv10 | 7.8 秒內紅線牽起不同人的頭，放開還會通電、把旁邊的也消掉 | 15 | `7.75` |

## 10. 余采馨

- 分組：企劃部／專案部　代表色：`#ffa8d8`
- 招式：**連環催稿**（分數，kind＝`combo`）
- 資料定義：[logic.js:58](logic.js#L58)
- 程式：操作與動畫 [acts.js:224](acts.js#L224)（class Rhythm）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#ff5ab5`、副色 `#3a1080`、進場 `beat`、底紋 `rings`、粒子 `note`、前景起點 1
- 圖檔：玩偶大頭 [plush/余采馨.webp](plush/%E4%BD%99%E9%87%87%E9%A6%A8.webp)、開場逐格特效 [fx/cut/余采馨.webp](fx/cut/%E4%BD%99%E9%87%87%E9%A6%A8.webp)、人物頭像 [who/余采馨.webp](who/%E4%BD%99%E9%87%87%E9%A6%A8.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/余采馨.webp](../pixel-plaza/sprites-hd/%E4%BD%99%E9%87%87%E9%A6%A8.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 跟著拍子點左右圈圈，打中就消、全中有大獎；之後 10 秒連擊不中斷，每段加成 3.0% | 16 | `{"sec":10,"add":3}` |
| Lv6 | 跟著拍子點左右圈圈，打中就消、全中有大獎；之後 15 秒連擊不中斷，每段加成 4.5% | 12 | `{"sec":15,"add":4.5}` |
| Lv10 | 跟著拍子點左右圈圈，打中就消、全中有大獎；之後 18 秒連擊不中斷，每段加成 5.3% | 11 | `{"sec":17.5,"add":5.25}` |

## 11. 黎子瑄

- 分組：企劃部／專案部　代表色：`#b8e07a`
- 招式：**大筆預算**（消除，kind＝`bigHead`）
- 資料定義：[logic.js:60](logic.js#L60)
- 程式：操作與動畫 [acts.js:238](acts.js#L238)（class Pump）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#8fd84a`、副色 `#a87a00`、進場 `puff`、底紋 `rays`、粒子 `coin`、前景起點 0.8
- 圖檔：玩偶大頭 [plush/黎子瑄.webp](plush/%E9%BB%8E%E5%AD%90%E7%91%84.webp)、開場逐格特效 [fx/cut/黎子瑄.webp](fx/cut/%E9%BB%8E%E5%AD%90%E7%91%84.webp)、人物頭像 [who/黎子瑄.webp](who/%E9%BB%8E%E5%AD%90%E7%91%84.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/黎子瑄.webp](../pixel-plaza/sprites-hd/%E9%BB%8E%E5%AD%90%E7%91%84.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 狂點把自己吹大再爆開，留下 1 顆特大黎子瑄，連到算 5 顆 | 25 | `1` |
| Lv6 | 狂點把自己吹大再爆開，留下 3 顆特大黎子瑄，連到算 5 顆 | 21 | `3` |
| Lv10 | 狂點把自己吹大再爆開，留下 4 顆特大黎子瑄，連到算 5 顆 | 20 | `4` |

## 12. 王藍庭

- 分組：企劃部／專案部　代表色：`#7fa8ff`
- 招式：**進度追蹤**（消除，kind＝`cross`）
- 資料定義：[logic.js:62](logic.js#L62)
- 程式：操作與動畫 [acts.js:248](acts.js#L248)（class Train）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#3f8cff`、副色 `#0f2a78`、進場 `rush`、底紋 `track`、粒子 `steam`、前景起點 1
- 圖檔：玩偶大頭 [plush/王藍庭.webp](plush/%E7%8E%8B%E8%97%8D%E5%BA%AD.webp)、開場逐格特效 [fx/cut/王藍庭.webp](fx/cut/%E7%8E%8B%E8%97%8D%E5%BA%AD.webp)、人物頭像 [who/王藍庭.webp](who/%E7%8E%8B%E8%97%8D%E5%BA%AD.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/王藍庭.webp](../pixel-plaza/sprites-hd/%E7%8E%8B%E8%97%8D%E5%BA%AD.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 手指畫一條軌道，火車沿路開過去，載走路上的頭（寬 46） | 15 | `46` |
| Lv6 | 手指畫一條軌道，火車沿路開過去，載走路上的頭（寬 70） | 11 | `70` |
| Lv10 | 手指畫一條軌道，火車沿路開過去，載走路上的頭（寬 82） | 10 | `82` |

## 13. 陳雅筠

- 分組：同仁　代表色：`#ffbe8a`
- 招式：**點名時間**（消除，kind＝`taps`）
- 資料定義：[logic.js:64](logic.js#L64)
- 程式：操作與動畫 [acts.js:263](acts.js#L263)（class Bike）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#a35cff`、副色 `#ff9a3c`、進場 `rush`、底紋 `speed`、粒子 `slash`、前景起點 1
- 圖檔：玩偶大頭 [plush/陳雅筠.webp](plush/%E9%99%B3%E9%9B%85%E7%AD%A0.webp)、開場逐格特效 [fx/cut/陳雅筠.webp](fx/cut/%E9%99%B3%E9%9B%85%E7%AD%A0.webp)、人物頭像 [who/陳雅筠.webp](who/%E9%99%B3%E9%9B%85%E7%AD%A0.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/陳雅筠.webp](../pixel-plaza/sprites-hd/%E9%99%B3%E9%9B%85%E7%AD%A0.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 左右滑動騎單車衝 2 趟，撞到的都消掉，小心三角錐 | 16 | `2` |
| Lv6 | 左右滑動騎單車衝 3 趟，撞到的都消掉，小心三角錐 | 12 | `5` |
| Lv10 | 左右滑動騎單車衝 3 趟，撞到的都消掉，小心三角錐 | 11 | `7` |

## 14. 謝榕

- 分組：同仁　代表色：`#f5a3a3`
- 招式：**午茶時間**（分數，kind＝`fever`）
- 資料定義：[logic.js:66](logic.js#L66)
- 程式：操作與動畫 [acts.js:278](acts.js#L278)（class Tea）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#e8c48a`、副色 `#7a9a6a`、進場 `pour`、底紋 `waves`、粒子 `tea`、前景起點 0.68
- 圖檔：玩偶大頭 [plush/謝榕.webp](plush/%E8%AC%9D%E6%A6%95.webp)、開場逐格特效 [fx/cut/謝榕.webp](fx/cut/%E8%AC%9D%E6%A6%95.webp)、人物頭像 [who/謝榕.webp](who/%E8%AC%9D%E6%A6%95.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/謝榕.webp](../pixel-plaza/sprites-hd/%E8%AC%9D%E6%A6%95.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 按住倒茶，倒到金線就放開，越準消越多、Fever 槽加越多（基本 +40%） | 25 | `0.4` |
| Lv6 | 按住倒茶，倒到金線就放開，越準消越多、Fever 槽加越多（基本 +100%） | 21 | `1` |
| Lv10 | 按住倒茶，倒到金線就放開，越準消越多、Fever 槽加越多（基本 +130%） | 20 | `1.3` |

## 15. 傅思凱

- 分組：同仁　代表色：`#a0e0ff`
- 招式：**加班衝刺**（分數，kind＝`scoreBoost`）
- 資料定義：[logic.js:68](logic.js#L68)
- 程式：操作與動畫 [acts.js:293](acts.js#L293)（class Rage）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#ff6a1f`、副色 `#8a0a10`、進場 `shout`、底紋 `speed`、粒子 `fire`、前景起點 0.85
- 圖檔：玩偶大頭 [plush/傅思凱.webp](plush/%E5%82%85%E6%80%9D%E5%87%B1.webp)、開場逐格特效 [fx/cut/傅思凱.webp](fx/cut/%E5%82%85%E6%80%9D%E5%87%B1.webp)、人物頭像 [who/傅思凱.webp](who/%E5%82%85%E6%80%9D%E5%87%B1.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/傅思凱.webp](../pixel-plaza/sprites-hd/%E5%82%85%E6%80%9D%E5%87%B1.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 左右輪流狂點集怒氣，變火球到處衝撞；接著 5.0 秒分數與傷害最高 ×1.24 | 24 | `{"sec":5,"mult":1.28}` |
| Lv6 | 左右輪流狂點集怒氣，變火球到處衝撞；接著 8.0 秒分數與傷害最高 ×1.43 | 20 | `{"sec":8,"mult":1.5}` |
| Lv10 | 左右輪流狂點集怒氣，變火球到處衝撞；接著 9.5 秒分數與傷害最高 ×1.52 | 19 | `{"sec":9.5,"mult":1.61}` |

## 16. 古晟如

- 分組：同仁　代表色：`#d9b8ff`
- 招式：**整理桌面**（輔助，kind＝`sort`）
- 資料定義：[logic.js:70](logic.js#L70)
- 程式：操作與動畫 [acts.js:307](acts.js#L307)（class Equal）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#b48aff`、副色 `#2a1060`、進場 `beat`、底紋 `bars`、粒子 `note`、前景起點 1
- 圖檔：玩偶大頭 [plush/古晟如.webp](plush/%E5%8F%A4%E6%99%9F%E5%A6%82.webp)、開場逐格特效 [fx/cut/古晟如.webp](fx/cut/%E5%8F%A4%E6%99%9F%E5%A6%82.webp)、人物頭像 [who/古晟如.webp](who/%E5%8F%A4%E6%99%9F%E5%A6%82.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/古晟如.webp](../pixel-plaza/sprites-hd/%E5%8F%A4%E6%99%9F%E5%A6%82.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 把同一種頭排成一欄一欄，點一欄高歌消掉，順便丟掉廢紙 | 28 | `0` |
| Lv6 | 把同一種頭排成一欄一欄，點一欄高歌消掉，再加上別欄的一部分，順便丟掉廢紙 | 24 | `1` |
| Lv10 | 把同一種頭排成一欄一欄，點一欄高歌消掉，再加上別欄的一部分，順便丟掉廢紙 | 23 | `1.5` |

## 17. 周鈴真

- 分組：同仁　代表色：`#ffe066`
- 招式：**便利貼標記**（分數，kind＝`stickers`）
- 資料定義：[logic.js:72](logic.js#L72)
- 程式：操作與動畫 [acts.js:321](acts.js#L321)（class Notes）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#ffe066`、副色 `#ff7ab6`、進場 `swing`、底紋 `dots`、粒子 `petal`、前景起點 0.8
- 圖檔：玩偶大頭 [plush/周鈴真.webp](plush/%E5%91%A8%E9%88%B4%E7%9C%9F.webp)、開場逐格特效 [fx/cut/周鈴真.webp](fx/cut/%E5%91%A8%E9%88%B4%E7%9C%9F.webp)、人物頭像 [who/周鈴真.webp](who/%E5%91%A8%E9%88%B4%E7%9C%9F.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/周鈴真.webp](../pixel-plaza/sprites-hd/%E5%91%A8%E9%88%B4%E7%9C%9F.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 便利貼變蝴蝶飛到 6 顆頭上，貼到的不管是誰都能互相連，那條分數與傷害 ×2 | 17 | `{"n":6,"mult":2}` |
| Lv6 | 便利貼變蝴蝶飛到 10 顆頭上，貼到的不管是誰都能互相連，那條分數與傷害 ×3 | 13 | `{"n":10,"mult":3}` |
| Lv10 | 便利貼變蝴蝶飛到 12 顆頭上，貼到的不管是誰都能互相連，那條分數與傷害 ×3 | 12 | `{"n":12,"mult":3}` |

## 18. 朱祖翎

- 分組：同仁　代表色：`#c4c4ff`
- 招式：**影印機連發**（消除，kind＝`copier`）
- 資料定義：[logic.js:74](logic.js#L74)
- 程式：操作與動畫 [acts.js:328](acts.js#L328)（class Copier）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#c4b8ff`、副色 `#4a3aa0`、進場 `copy`、底紋 `bars`、粒子 `paper`、前景起點 0.76
- 圖檔：玩偶大頭 [plush/朱祖翎.webp](plush/%E6%9C%B1%E7%A5%96%E7%BF%8E.webp)、開場逐格特效 [fx/cut/朱祖翎.webp](fx/cut/%E6%9C%B1%E7%A5%96%E7%BF%8E.webp)、人物頭像 [who/朱祖翎.webp](who/%E6%9C%B1%E7%A5%96%E7%BF%8E.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/朱祖翎.webp](../pixel-plaza/sprites-hd/%E6%9C%B1%E7%A5%96%E7%BF%8E.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 點一個地方掃描，影印貼到對稱的另外三處，四塊一起消掉（約 13 顆） | 15 | `13` |
| Lv6 | 點一個地方掃描，影印貼到對稱的另外三處，四塊一起消掉（約 24 顆） | 11 | `24` |
| Lv10 | 點一個地方掃描，影印貼到對稱的另外三處，四塊一起消掉（約 30 顆） | 10 | `30` |

## 19. 王穗紜

- 分組：同仁　代表色：`#8ee6b0`
- 招式：**斜線支援**（消除，kind＝`xclear`）
- 資料定義：[logic.js:76](logic.js#L76)
- 程式：操作與動畫 [acts.js:345](acts.js#L345)（class Shuriken）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#e0303a`、副色 `#14141c`、進場 `slash`、底紋 `cross`、粒子 `slash`、前景起點 1
- 圖檔：玩偶大頭 [plush/王穗紜.webp](plush/%E7%8E%8B%E7%A9%97%E7%B4%9C.webp)、開場逐格特效 [fx/cut/王穗紜.webp](fx/cut/%E7%8E%8B%E7%A9%97%E7%B4%9C.webp)、人物頭像 [who/王穗紜.webp](who/%E7%8E%8B%E7%A9%97%E7%B4%9C.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/王穗紜.webp](../pixel-plaza/sprites-hd/%E7%8E%8B%E7%A9%97%E7%B4%9C.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 往任一方向甩出飛鏢，撞牆會反彈，切過的慢一拍一起裂開 | 16 | `{"w":34,"sec":0}` |
| Lv6 | 往任一方向甩出飛鏢，撞牆會反彈，切過的慢一拍一起裂開，再 +1 秒 | 12 | `{"w":54,"sec":1}` |
| Lv10 | 往任一方向甩出飛鏢，撞牆會反彈，切過的慢一拍一起裂開，再 +1 秒 | 11 | `{"w":64,"sec":1}` |

## 20. 邱品豪

- 分組：同仁　代表色：`#ffc6a0`　**已下架（離職名單預設值）**
- 招式：**經驗分享**（資源，kind＝`exp`）
- 資料定義：[logic.js:78](logic.js#L78)
- 程式：結算 [game.js:451](game.js#L451)

- 圖檔：玩偶大頭 [plush/邱品豪.webp](plush/%E9%82%B1%E5%93%81%E8%B1%AA.webp)、開場逐格特效 無、人物頭像 [who/邱品豪.webp](who/%E9%82%B1%E5%93%81%E8%B1%AA.webp)、元宇宙造型圖集 無

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 一針見血：直接打掉怪物 6% 血量，這局經驗 ×1.5，並隨機消掉 6 顆 | 14 | `{"mult":1.5,"n":6,"hit":0.06}` |
| Lv6 | 一針見血：直接打掉怪物 12% 血量，這局經驗 ×2.0，並隨機消掉 12 顆 | 10 | `{"mult":2,"n":12,"hit":0.12}` |
| Lv10 | 一針見血：直接打掉怪物 15% 血量，這局經驗 ×2.3，並隨機消掉 15 顆 | 9 | `{"mult":2.25,"n":15,"hit":0.15}` |

## 21. 蔡宜君

- 分組：同仁　代表色：`#bfe3ff`
- 招式：**花開報到**（消除，kind＝`seeds`）
- 資料定義：[logic.js:80](logic.js#L80)
- 程式：操作與動畫 [acts.js:359](acts.js#L359)（class Seeds）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#9be07a`、副色 `#2f8a4a`、進場 `grow`、底紋 `rings`、粒子 `petal`、前景起點 0.74
- 圖檔：玩偶大頭 [plush/蔡宜君.webp](plush/%E8%94%A1%E5%AE%9C%E5%90%9B.webp)、開場逐格特效 [fx/cut/蔡宜君.webp](fx/cut/%E8%94%A1%E5%AE%9C%E5%90%9B.webp)、人物頭像 [who/蔡宜君.webp](who/%E8%94%A1%E5%AE%9C%E5%90%9B.webp)、元宇宙造型圖集 無

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 種下 4 顆種子，在旁邊消除兩次就會開花，把周圍一起消掉；放著不管 11 秒後也會開 | 15 | `4` |
| Lv6 | 種下 7 顆種子，在旁邊消除兩次就會開花，把周圍一起消掉；放著不管 11 秒後也會開 | 11 | `7` |
| Lv10 | 種下 9 顆種子，在旁邊消除兩次就會開花，把周圍一起消掉；放著不管 11 秒後也會開 | 10 | `9` |

## 22. 坂本龍喵

- 分組：寵物　代表色：`#ffcf8a`
- 招式：**午睡貓掌**（消除，kind＝`paw`）
- 資料定義：[logic.js:82](logic.js#L82)
- 程式：操作與動畫 [acts.js:366](acts.js#L366)（class Paw）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#3a4a9a`、副色 `#ff9f4a`、進場 `drop`、底紋 `dots`、粒子 `steam`、前景起點 0.76
- 圖檔：玩偶大頭 [plush/坂本龍喵.webp](plush/%E5%9D%82%E6%9C%AC%E9%BE%8D%E5%96%B5.webp)、開場逐格特效 [fx/cut/坂本龍喵.webp](fx/cut/%E5%9D%82%E6%9C%AC%E9%BE%8D%E5%96%B5.webp)、人物頭像 無、元宇宙造型圖集 [assets/xiaohua.webp](../assets/xiaohua.webp)
- 寵物夥伴（第 1 號，[logic.js:195](logic.js#L195)、行為在 [pal.js](pal.js)）：定位「打斷」、動作「貓掌拍怪」、剋 `redo` `boss`；基本：跳上去一掌拍下去，一定打斷，怪物暈 3 秒；Lv3：再補一掌，怪物暈更久，附近的頭一起拍掉。頭像 [ui/pal-1.webp](ui/pal-1.webp)，動作圖 [fx/pals.webp](fx/pals.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 點三下拍三掌，每掌消一圈（半徑 66），怪物被拍暈 | 20 | `110` |
| Lv6 | 點三下拍三掌，每掌消一圈（半徑 96），怪物被拍暈 | 16 | `160` |
| Lv10 | 點三下拍三掌，每掌消一圈（半徑 111），怪物被拍暈 | 15 | `185` |

## 23. 咪咪喵

- 分組：寵物　代表色：`#f2d3a6`
- 招式：**伸懶腰**（消除，kind＝`bottom`）
- 資料定義：[logic.js:84](logic.js#L84)
- 程式：操作與動畫 [acts.js:377](acts.js#L377)（class Stretch）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#ffb86a`、副色 `#d9702a`、進場 `stretch`、底紋 `stripe`、粒子 `bead`、前景起點 0.78
- 圖檔：玩偶大頭 [plush/咪咪喵.webp](plush/%E5%92%AA%E5%92%AA%E5%96%B5.webp)、開場逐格特效 [fx/cut/咪咪喵.webp](fx/cut/%E5%92%AA%E5%92%AA%E5%96%B5.webp)、人物頭像 無、元宇宙造型圖集 [assets/xiaomai.webp](../assets/xiaomai.webp)
- 寵物夥伴（第 2 號，[logic.js:196](logic.js#L196)、行為在 [pal.js](pal.js)）：定位「清場」、動作「伸懶腰」、剋 `copier` `kpi`；基本：伸一個超長懶腰，清掉一整排；Lv3：翻身再伸一次，多清一排。頭像 [ui/pal-2.webp](ui/pal-2.webp)，動作圖 [fx/pals.webp](fx/pals.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 選左邊或右邊，身體越伸越長繞著盤面走，碰到的都消掉 | 17 | `1.7` |
| Lv6 | 選左邊或右邊，身體越伸越長繞著盤面走，碰到的都消掉 | 13 | `2.7` |
| Lv10 | 選左邊或右邊，身體越伸越長繞著盤面走，碰到的都消掉 | 12 | `3.2` |

## 24. 腸汪

- 分組：寵物　代表色：`#e0a26a`
- 招式：**搖尾巴**（輔助，kind＝`wag`）
- 資料定義：[logic.js:86](logic.js#L86)
- 程式：操作與動畫 [acts.js:388](acts.js#L388)（class Snake）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#d98f4a`、副色 `#7a3a14`、進場 `hop`、底紋 `stripe`、粒子 `crumb`、前景起點 0.62
- 圖檔：玩偶大頭 [plush/腸汪.webp](plush/%E8%85%B8%E6%B1%AA.webp)、開場逐格特效 [fx/cut/腸汪.webp](fx/cut/%E8%85%B8%E6%B1%AA.webp)、人物頭像 無、元宇宙造型圖集 [assets/xiaozong.webp](../assets/xiaozong.webp)
- 寵物夥伴（第 3 號，[logic.js:197](logic.js#L197)、行為在 [pal.js](pal.js)）：定位「救援」、動作「咬開救人」、剋 `octo` `sheet` `dragon` `bug`；基本：跑過盤面，被纏住、鎖住、燒焦的頭全部咬開，再叼來一顆泡泡；Lv3：叼來的變成威力更大的星星泡泡。頭像 [ui/pal-3.webp](ui/pal-3.webp)，動作圖 [fx/pals.webp](fx/pals.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 滑動帶路，像貪食蛇一樣吃頭變長，最多吃 16 顆，封印也會甩掉 | 16 | `5` |
| Lv6 | 滑動帶路，像貪食蛇一樣吃頭變長，最多吃 25 顆，封印也會甩掉 | 12 | `10` |
| Lv10 | 滑動帶路，像貪食蛇一樣吃頭變長，最多吃 30 顆，封印也會甩掉 | 11 | `13` |

## 25. 北泡泡

- 分組：寵物　代表色：`#e8f4ff`
- 招式：**笑咪咪泡泡**（消除，kind＝`puff`）
- 資料定義：[logic.js:88](logic.js#L88)
- 程式：操作與動畫 [acts.js:397](acts.js#L397)（class Puff）
- 開場特寫參數（main.js 的 `CUT`／`FRONT`）：主色 `#cfeaff`、副色 `#6aa8e0`、進場 `puff`、底紋 `shard`、粒子 `snow`、前景起點 0.72
- 圖檔：玩偶大頭 [plush/北泡泡.webp](plush/%E5%8C%97%E6%B3%A1%E6%B3%A1.webp)、開場逐格特效 [fx/cut/北泡泡.webp](fx/cut/%E5%8C%97%E6%B3%A1%E6%B3%A1.webp)、人物頭像 無、元宇宙造型圖集 [assets/xiaoxue.webp](../assets/xiaoxue.webp)
- 寵物夥伴（第 4 號，[logic.js:198](logic.js#L198)、行為在 [pal.js](pal.js)）：定位「保護」、動作「雲朵護盾」、剋 `clock` `ghost`；基本：用雲包住盤面 6 秒，擋下一招並讓怪物暈一下，時間停 3 秒；Lv3：雲多撐 3 秒，可以擋兩招。頭像 [ui/pal-4.webp](ui/pal-4.webp)，動作圖 [fx/pals.webp](fx/pals.webp)

| 等級 | 招式說明（遊戲內文字） | 集氣量 | 數值 |
| --- | --- | --- | --- |
| Lv1 | 盤面上的北泡泡全部膨起來，碰在一起就合成一大團雲，再噗一聲散開 | 18 | `36` |
| Lv6 | 盤面上的北泡泡全部膨起來，碰在一起就合成一大團雲，再噗一聲散開 | 14 | `56` |
| Lv10 | 盤面上的北泡泡全部膨起來，碰在一起就合成一大團雲，再噗一聲散開 | 13 | `66` |

## 26. 透明人

- 不是可以抽到或當主角的角色：盤面上人數不夠時拿來補位的頭，也是沒有圖時的預設頭像。沒有招式與數值。
- 定義：[logic.js:17](logic.js#L17)；用法：[chars.js:110](chars.js#L110)（透明人、透明人2…用同一張圖、不同外框色）
- 圖檔：玩偶大頭 [plush/透明人.webp](plush/%E9%80%8F%E6%98%8E%E4%BA%BA.webp)、人物頭像 [who/透明人.webp](who/%E9%80%8F%E6%98%8E%E4%BA%BA.webp)、元宇宙造型圖集 [pixel-plaza/sprites-hd/透明人.webp](../pixel-plaza/sprites-hd/%E9%80%8F%E6%98%8E%E4%BA%BA.webp)
