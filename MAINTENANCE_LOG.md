# 維護紀錄

> 每次修改網站後在最上面補一筆（新的在上）。AGENT.md 要求的修改紀錄放這裡。

## 2026-12-14 隱眼團購：全部團購頁分享按鈕加有效期限
- 詳見 lens-group-buy/MAINTENANCE.md（版本 169cd6e8）；協調紀錄，不公告。

## 2026-12-14 隱眼團購：客戶回饋調整（個人訂購狀態、已下載標記、連結有效期限、度數規則等）
- 詳見 lens-group-buy/MAINTENANCE.md（版本 3fab4776）；此為協調紀錄，不公告。

## 2026-12-09 lens-group-buy（非本站）零團購時也能進設定分頁（公司 iMac）
- 版本 1d7f50bb（退回 29c51ad8）。

## 2026-12-09 lens-group-buy（非本站）沒報價的個人團用連結進入卡住修正（公司 iMac）
- 版本 29c51ad8（退回 ce59b70e）。另外依使用者要求清空了正式站訂單（已備份）。

## 2026-12-07 lens-group-buy（非本站）後台「設定」分頁（公司 iMac）
- 收單信箱、官方 LINE、管理者密碼移到新的「設定」分頁。版本 ce59b70e（退回 9aef044b）。

## 2026-12-07 lens-group-buy（非本站）個人訂購清單狀態修正（公司 iMac）
- 個人訂購不再因舊的結單／截止設定被列為已結束。版本 9aef044b（退回 4e2323c1）。

## 2026-12-07 lens-group-buy（非本站）管理者多組密碼（公司 iMac）
- 後台總覽新增「管理者密碼」：主密碼可新增／停用其他管理者密碼，權限相同但不能管理密碼。版本 4e2323c1（退回 e7a8a644）。細節見該專案 MAINTENANCE.md。

## 2026-12-07 lens-group-buy（非本站）總覽雙數筆灰色再調淺（公司 iMac）
- 上線版本 `e7a8a644-f422-4838-b604-c81df4bfe4cc`（上一版 `91d537d8`）。其他電腦開工前請抓線上最新版。

## 2026-12-07 lens-group-buy（非本站）後台總覽雙數筆改淺灰（公司 iMac）
- iMac 先抓雲端版 `efdfd38c` 覆蓋本機舊檔、建置比對一致後才改。
- 後台總覽清單雙數筆底色由淺藍改淺灰，滑過仍是藍色。只改畫面樣式。
- 上線版本 `91d537d8-5d53-4622-89a5-83e3d4768e2b`（退回上一版：`npx wrangler rollback efdfd38c-acfa-4ae5-9c37-13a2c3938967`）。其他電腦開工前請抓這版。

## 2026-12-04 lens-group-buy（非本站）收款狀態只給團主
- 上線版本 `efdfd38c-acfa-4ae5-9c37-13a2c3938967`（退回上一版：`npx wrangler rollback 09200211-53d7-47b5-a5d3-ad9c19a64ed8`）。部署前 D1 還原點 `0000041c-00000000-00005137-7299a48df677717b85b1a132cb01570e`。
- 總管理者在團購的總覽、單團後台、訂單列表、單筆訂單、整包 PDF 不顯示收款狀態、匯款回報與確認收款；單團後台改顯示訂購人數與商品總數；總覽改顯示達標金額、達標進度與待下單團數。
- 團主、團員畫面不變；個人訂購仍由總管理者確認收款。只改畫面，後端權限未動。

## 2026-12-04 lens-group-buy（非本站）恢復下單進度與雙數筆底色
- 上線版本 `09200211-53d7-47b5-a5d3-ad9c19a64ed8`（退回上一版：`npx wrangler rollback 391d1a05-1a19-47f6-bab8-4b6fffbdaa72`）。部署前 D1 還原點 `0000041a-00000000-00005137-fae9aac17b12ef0f8163e91e4e9c1caa`。
- 把 11/27 的整團下單進度（待下單／已下單／已到貨）、個人訂單逐筆進度與總覽雙數筆底色移植到現行版。已下單的個人訂單不自動取消。
- 同日另修：規格表搜「散光」不再列出只有老花度的多焦產品；官方 LINE 按鈕間距。
- 公司電腦開工前請先抓線上最新版，否則會再蓋掉。

## 2026-12-04 lens-group-buy（非本站）依客戶 12/04 反饋修正
- 上線版本 `391d1a05-1a19-47f6-bab8-4b6fffbdaa72`（退回上一版：`npx wrangler rollback 9be33042-47e9-4785-bf20-1ccd66b78330`）。部署前 D1 還原點 `00000418-00000000-00005137-9c779ec23a26cc7e9f707d4e5a62b56c`。
- 個人訂購：訂單列表可顯示官方 LINE 按鈕（管理者總覽填連結）；備註在後台、訂單頁、確認信都看得到；下單滿 3 天未回報匯款自動取消並寄信（只處理本次上線後的訂單）。
- 團主：不能編輯商品、不能用「商品無法下單」與編輯訂單；結單後不能改配送地點；後台可依配送地點篩選；結單後顯示匯整 Excel 提醒；設定入口改為「團主基本設定」；首次進入顯示開團步驟。
- 共同：規格表可搜散光／多焦／老花／雙週；全台獨家活動改左文右圖；散光商品只收負度數且散光度數、角度必填；LINE QR 與分享開團權限加說明。
- 待確認：12/01 的四次部署以較舊版本為底，11/27 的下單進度（待下單／已下單／已到貨）與雙數筆底色目前不在線上；資料庫欄位仍在。本次以線上版為底，未加回。

## 2026-11-30

### 元宇宙：修正貓走路時身體變形
- 原因：3D 模型還在載入時，遊戲就已經在擺姿勢；若當時貓在趴睡或坐著，骨架會綁在那個姿勢上，之後走路身體、腿被拉長變形。
- 修正：`pets3d-gen.js` 綁定骨架前先歸回站姿（四隻寵物都適用）；模型、貼圖與聖誕裝不變。

## 2026-11-28

### 元宇宙：麋鹿四腳奔跑拉雪橇、聖誕場景管理者一鍵開關
- 麋鹿改成兩節腿的四腳奔跑；兩層露台各有兩隊「兩隻麋鹿拉一台雪橇」（載禮物、有韁繩）。
- 管理者：角色頁面 →「管理者工具」→「聖誕節場景」一鍵開啟／關閉，全員生效；開著的畫面約幾秒後自動重新整理套用（包含積雪、裝飾、Eric 與寵物服裝）。
- 後端新增 `pixelOfficeXmas`（需 database.manage），`pixelOfficeState` 多回 `xmas`；需部署 Worker。

### 小幫手：聖誕更新的三筆 commit 不列入系統更新
- 使用者決定元宇宙聖誕更新不通知同仁；已推送的 commit 標題帶記號、不改寫歷史，改由 `assistant-changes.ts` 的 `HIDDEN_COMMITS` 擋掉，快取鍵升版讓舊結果立即失效。需部署 Worker。

### 元宇宙：四隻寵物換上聖誕裝，薑餅人改成扁餅乾
- 五樓三花貓：聖誕帽＋紅披風；四樓虎斑貓：小精靈尖帽＋三角領；四樓臘腸狗：鹿角、紅鼻子、條紋毛衣；五樓薩摩耶：紅白毛帽＋圍巾。
- 薑餅人改成扁扁的餅乾造型，側面看是薄片。

### 元宇宙：Eric 變身聖誕老人，薑餅人散步、麋鹿滑行
- 傅思凱（Eric）的立體造型換上聖誕帽、白鬍子、紅衣紅褲與金腰帶扣（只在聖誕版；改發佈新造型而回到 2D 時不套用）。
- 新增會擺動的鈴鐺、聖誕襪、拐杖糖；薑餅人沿走道散步，麋鹿在走道與露台滑行（只是外觀，不會擋路，靠近時會讓開）。

### 元宇宙：四樓、五樓換上聖誕節造型
- 整層辦公室鋪滿高低起伏的積雪（牆邊、桌下堆得高），走道只零星清出幾塊地板；雪只是外觀，哪裡都照常走得到。室內外飄雪。
- 聖誕樹整棵掛霓虹串燈輪流閃爍；玻璃隔間、露台柵欄掛串燈；新增雪人、禮物盒、柱子花圈、櫃頂小樹。
- 十棵室內聖誕樹旁有碰撞（走道寬度與可坐的位子不受影響）。手機雪花數量較少；系統開「減少動態效果」時不飄雪、燈不閃。
- 暫時關閉：網址加 `?xmas=0`。節後撤掉：移除 `pixel-plaza/index.html` 的 `createXmas()` 呼叫（程式都在 `pixel-plaza/xmas.js`）。

## 2026-11-25

### 【同仁】案件只填英文名時，卡牌也能顯示個人形象頭像
- 原因：專案負責人填「Emily」「Andrea」這種簡稱時，和帳號資料的全名（Emily Chen、Andrea Chou）對不起來，只顯示字首。
- 現在簡稱在全公司只有一位對得上時，就會顯示該同仁的頭像。
- 另外修正：剛進站時卡牌比頭像清單先畫好、之後沒重畫，頭像一直停在字首；清單到了會自動換上。

## 2026-11-24

### 看卡牌往下滑時不再被刷新回頂端
- 原因：背景同步到新資料時會整區重畫卡牌，重畫後沒還原捲動位置，滑到一半就被拉回頂端。
- 作法：重畫前記住整頁與各欄的捲動位置、重畫後還原（`keepScroll`）；正在滑動的 1.2 秒內先延後重畫。

## 2026-11-22（十）

### 射擊：修正開場倒數時畫面閃爍
- 原因：重生保護的「無敵」被當成狀態特效，倒數時每個角色身上不停冒出大片白光。現在「無敵」只在 Leona 的瞬移無敵顯示，護甲／無敵光暈也縮小。

$1（九）

### 射擊：移除全畫面閃爍、Leona 多人連線
- 移除全畫面閃光（大招／復活閃光關閉），低血量紅暈不再脈動閃爍。
- Leona 左鍵／右鍵一次牽到附近所有隊友（20 公尺內、無遮擋、最多 4 位），每條線各自補血或加傷，光束同步給其他玩家。

$1（八）

### 射擊：輸出攻擊力微降
- Noise 釘槍每發 16→14；Anna 狙擊每發 100→90。

$1（七）

### 射擊：降低閃光、血量再調
- 畫面閃光全部減弱（受傷紅暈、補血綠暈、大招／復活閃光、爆炸與槍口光），移除復活的白光。
- 輸出（Noise／Anna）血量 400，支援（Amber／Leona）血量 350。

$1（六）

### 射擊：輸出與支援血量提升
- Noise／Anna 260→320；Amber／Leona 150→220。

$1（五）

### 射擊：Leona 連線敵人也看得到、狀態標示
- 修正 Leona 連線只傳給被連線的人（relay 的 to 欄位是單點傳送），改用 tg 欄位，現在所有玩家（含敵人）都看得到。
- 角色頭上新增狀態標籤（傷害提升、加速、被標記、護甲、暈眩、無敵、治療中、吸收盾），敵我都顯示，並配合各狀態的光點／圈特效；狀態旗標也同步給連線玩家。
- 語音「大招準備好了」本來就只針對自己的大招（別人的大招不會觸發）。

$1（四）

### 射擊：補血／復活／施放技能特效更明顯
- 被補血：腳下綠圈、身上飄綠色光點與光暈，自己畫面邊緣泛綠。
- 被復活：光柱、三圈擴散、光點爆發、頭上「✨ 復活！」，自己畫面閃光；其他玩家也看得到。
- 施放技能：腳下顏色圈與光點（大招更大、更多）。

$1（三）

### 射擊：移除倒地、加強兩位補師
- 移除「倒地」機制，血量歸零直接陣亡。
- Leona 補血線每秒 100（對方血量 <40% 時 150）；Amber 打隊友補血量約 ×1.9（約每秒 130）、治療光環每秒 70。

$1（二）

### 射擊：隊友不要太快倒下（A～E）＋ Machi 右鍵吸收盾
- A 受傷後 0.6 秒喘息減傷 25%（之後 4.5 秒內不再觸發）。B Leona 補血線 60/秒（對方血量 <40% 時 90）、Amber 打隊友補血量 +33%。C 突擊／狙擊血量 230→260，困難電腦傷害 −10%。D 被復活者血量 80%、無敵 3 秒。
- E 倒地：血量歸零先倒地 7 秒（30 血，只能慢爬），隊友靠近 2 秒扶起、或被補血到半血即站起，否則流血陣亡。
- Machi 右鍵吸收盾：按住身邊轉出三面小盾，受傷降為個位數（不能開槍、移速 ×0.6）；進度條隨使用填滿，滿了過熱、要退回 0 才能再用，退條期間仍可使用。其他玩家看得到盾與倒地標記。

$1

### 射擊：Amber／Leona 技能組改版
- Amber：移除右鍵補血光束；左鍵手槍打到隊友＝補血（約 53/秒）、打到敵人＝傷害。
- Leona 連線改成一條穩定的光線（綠＝補血、橘＝攻擊），並同步給其他玩家看到。
- Leona：左鍵按住對準隊友＝補血連線（每秒 40）；右鍵按住＝攻擊連線（隊友傷害 +30%，連線時同步給連線對象）；Shift（CD 5 秒）＝瞬移到隊友旁，2.5 秒無敵、免暈眩、每秒回血 35；E＝對瞄準敵人 100 傷害＋3 波追蹤彈（各 40）。電腦 Leona 自動判斷連線。

$126-10-30

### 首頁卡牌往上捲時同一排改成 3、2、1 順序
- 從上方滑回來的卡牌，同一排的出現順序反過來（最右邊先、最左邊最後）。

### 首頁往下捲自動載入時畫面跳動
- 首頁（與列表）捲到底自動載入下一批會整頁重畫，捲動位置被重設，畫面突然跳回上方（實測從約 3120 跳到 1710）。現在載入前記住捲動位置、重畫後還原。

### 首頁卡牌同一排依序出現
- 首頁捲動進場時，同一排的卡牌依欄位順序 1、2、3… 每張晚 150ms 出現，不再整排一起彈出。

### 首頁卡牌與列表也有進場動態
- 首頁最新案件的卡牌網格與列表，套用專案頁同一套動態：進頁依序滑入（含掃光）、捲動時離開視窗的卡牌／列沉回原側、靠近再滑回來（由小到大、快進慢收）。

### 專案頁列表模式也有進場動態
- 進頁時前 16 列依序滑入；往下捲時，離開視窗的列沉回原來那一側，靠近再由上／下滑回來（由小到大、快進慢收），跟卡牌同一套；時間軸欄位不動。

### 專案頁欄底「還有卡牌」提示改成小箭頭
- 欄底還有沒看到的卡牌時，顯示一顆輕輕浮動的小箭頭圓鈕（不再顯示張數），點一下往下捲；捲到底自動消失。

### 專案頁欄底空白縮小
- 欄內捲動區為了留陰影加了下內距（36px），讓卡牌少的欄底下多出一塊空白；現在用負邊界抵銷，欄底只留一般的內距，陰影仍有空間不被截斷。

### 專案頁卡牌加「由小到大」
- 捲動進場與進頁動畫的起始縮放改成約 84–88%，卡牌滑進來的同時從小放大到原尺寸（快進慢收）。

### 專案頁欄內卡牌：往回捲也有進場、修陰影蓋到鄰居
- 離開欄視窗的卡牌（不論上方或下方）都先沉到原來那一側，往回捲靠近時由上／下滑回來（快進慢收、依序延遲）。
- 每次捲動都會重播（卡牌離開欄視窗就重新沉到原來那一側，下次靠近再滑回來），不再是只播一次；欄高度定下來後（equalize 後）才建立 observer。
- 進場中的卡牌 z-index 壓在正常卡牌下面，並移除 perspective／will-change，修掉剛出現的卡牌陰影短暫蓋到下一張卡牌的現象。

### 專案頁欄內卡牌：捲到快出現時由下往上滑入
- 每欄還沒捲到的卡牌先沉在下方（位移＋輕微 rotateX、透明），捲動到距離欄底約 70px 時由下往上滑入（0.95s、expo-out 快進慢收，同時進來的依序延遲 80ms）；用 IntersectionObserver，重畫看板後重建。減少動態效果時直接顯示。

### 專案頁網格：陰影不被截斷、改成捲動載入
- 欄內捲動區的內距加大（上 12／左右 22／下 36 px，並用負邊界抵銷），卡牌陰影不再被欄邊切掉。
- 移除「↓ 還有 N 張」小膠囊與「顯示更多（還有 N 筆）」按鈕（網格模式）；往下捲到離底部 140px 內自動載入下一批，新載入的卡牌依序淡入上浮（後來改成下一條的「翻頁」）。列表模式與首頁最新案件仍保留原本的「顯示更多」。

### 專案頁卡牌進場效果
- 從別頁進入專案頁時，卡牌依序淡入上浮並掃過一道淡光（約 1.7 秒，之後移除動畫類別）；只在進頁播一次，篩選／拖移／背景更新不重播；系統設定「減少動態效果」時不播。

### 網站連結預覽加 1200×630 圖
- 新增 assets/og-preview.png（綠底、logo、系統名稱與功能標籤），index.html 加 og:image／twitter:card，LINE、社群貼連結會帶大圖。圖要換就直接換同檔名，並換個網址測試（LINE 有快取）。

### 網站連結預覽（LINE／社群）的說明文字
- index.html 加 meta description 與 og:title／og:description／og:url，LINE 等貼連結時的小字改成系統介紹（文案：EMC 設計部的需求系統…）（原本沒設，LINE 抓頁面文字）。LINE 有快取，已貼過的連結要換個網址（例如加 ?v=2）才會看到新的。

### 修改需求信加「預計收到日」，修改中改用它倒數
- 填修改需求信（回覆案件）多一欄「預計收到日」（預設下一個上班日、必填），寄出後寫進這一輪修改紀錄的修改日期；以前一律寫成當天，所以每次都馬上算逾期。
- 案件狀態為「修改中」時，倒數／逾期改以最新一輪未確認修改的預計收到日為準，不再拿原本的結束日。

### 修正：企劃編輯自己填的案件跳「沒有 request.status 權限」
- 原因：急件自動寫項目細節時，payloadRow 在天數 <3 會帶 details，編輯儲存也沿用，後端把它當成修改項目細節而要求 request.status。編輯儲存現在不送 details（也避免覆蓋設計師已選的項目細節）。

### 篩選月份預設全選
- 首頁與專案頁的月份篩選預設不再只勾當月，而是全部月份都勾選（＝不篩月份）；點某個月份取消勾選，行為跟狀態／設計人篩選一樣。一次性把每個人本機與雲端存的月份篩選清掉（`v5FiltersV` 改 3），避免舊的「只看當月」殘留。

### 記事本最上方加公司資訊（改成一般記事本卡片）
- 凱曜網路、承揚兩家公司的電話／傳真／地址／統編，當成記事本的「公司資訊」分類卡片，排在最前面，跟其他卡片一樣能複製、編輯、搜尋、刪除。Worker 第一次讀記事本時一次性寫入（`notebookCompanySeeded` 標記），之後不再重複。

### 手機版行事曆時段行程看不到內容
- 月曆格的手機縮成色條規則誤套到時段行程，導致文字被隱藏；時段行程改回正常大小文字、可換行，時間放第二行。

### 行事曆當天明細合併成一塊
- 「行程與請假」模式只顯示「時段行程」一塊（標題帶假日名稱，雙週會值日生資訊放最上面，整天事件在「整天」列）；「案件交期」模式只顯示當天案件清單，不再出現時段行程。

### 專案列表加 ChatGPT、Magnific 快捷圖示
- 專案列表右上角在 Gmail／行事曆旁多兩個小圖示，新開分頁前往 https://chatgpt.com 與 https://www.magnific.com/app（行事曆頁不加）。

### 專案列表／行事曆右上角加 Gmail、Google 行事曆小圖示
- 兩頁右上角各放一組小圖示，點了新開分頁；已登入的 Google 帳號會帶 authuser 直接開對應帳號。

### 管理者回覆也通知回報人
- 回報人（姓名對得上登入者）在前台背景檢查時，若自己的回報有新的管理者回覆，跳「管理者回覆了你的問題回報」並可發系統通知；進問題頁即視為已讀。第一次只記錄現有的回覆，不會一次跳舊的。

### 一次性修正：項目細節「急急件」改回「急件」
- Worker 排程第一次跑時掃 database，把項目細節的「急急件」換成「急件」（去重）並重算加權；完成後在 `_sql_schema_migrations` 記版本 100，不會重複執行。目前只有 26100206 受影響。

### 急急件的項目細節只寫「急件」
- 急急件只是標籤／信件標題的分級，項目細節一律只寫「急件」（急急件也是）。

### 急急件的項目細節同時帶「急件」
- 急急件案件填單／拖到執行中時，項目細節寫「急急件, 急件」，加權的 ×3 急件倍數就會套用。

### 問題回報：管理者回覆＋新回報提示
- `bug_report` 新增「管理者回覆」「回覆時間」欄；新 action `replyIssueReport`（需 issue.manage，500 字內）。列表：管理者可編輯並儲存回覆，其他人看得到回覆。
- 管理者／Machi 每 3 分鐘（隨案件資料更新時）背景檢查有沒有新的「回報中」，有就跳提示（點了進問題頁）；分頁在背景且開了系統通知時也會跳。第一次只記錄現有的，不會把舊回報一次跳出來。

### 急急件
- 工作天不到 1 天（≤1 個上班日）的案件：標籤「急急件🔥🔥」、信件標題 `🔥🔥急急件`、項目細節寫「急急件」；2 天內仍是「急件🔥」。信件內文的項目細節不顯示這兩個詞。

### 急件自動寫入項目細節
- 填單時開始～結束工作天 < 3 的案件，送出時自動帶 `項目細節=急件`；之後拖到「執行中」選細節時也會自動補上「急件」（不重複）。注意：急件在加權計分是 ×3，所以加權會跟著變。

- 信件標題也帶標籤：`site.js` 的 `mailSubjectTags()`，格式「【案件編號】✨新專案 🔥急件｜客戶別_專案名稱」（沒有符合就不加；多筆合併寄信，任一筆符合就帶；回信維持原標題不加）。新建案件的信稿也會帶，因為填單時本機案件資料多了「新專案」欄。測試補在 `v5-new-project.test.mjs`。已 stamp。

- 「新專案」小標籤與填單開關的圖示由 🆕 改成 ✨（🆕 在淡綠底上對比差、看不清楚）。已 stamp。

- 新專案填單規格：①填單頁最上方多一個「這是新專案」開關（`site.js` 的 `r.newProj`，每一列各自決定）：從首頁「新專案找我」標籤進來、或客戶別是剛新增的，預設打開；打開後階段預設「提案」、設計負責人依輪替順位第一自動指定（灰階不可改），可選「替代設計師」並必填原因（附出國／休假／繁忙／支援其他專案快選）；關掉就是原本的自選設計負責人。②送出帶 `newProject:true`＋`expectedDesigner`，Worker `addRequests` 套用輪替（實際接案的人排到「新專案輪值」最後、其他順位往前一位，並寫進「平面／影音新開專案」表），並在案件新增欄位「新專案」＝v（`backend/schema.mjs` 的 `DATABASE_HEADERS`）。③列表、卡牌、案件詳情的專案名稱最前面加極小標籤：「新專案」（案件有「新專案」欄）與「急件」（開始至結束的上班天數少於 3 天，扣週末與國定假日；已完成／暫停中不顯示急件）。測試 `backend/test/v5-new-project.test.mjs`，並更新 2 項釘死舊寫法的測試。已 stamp、Worker 已部署。

## 2026-10-30

- 首頁設計師頭像新增「新專案找我」入口（`site.js`、`site.css`）：由 `renderTeam()` 只對 `DESIGNERS[0]` 輸出具 aria-label 的獨立 button，輪值重排後隨渲染移動，休假／出國／下班仍保留。標籤置於頭像左上緣（top -14px、右緣為中心右側 8px），品牌綠 #159E31 細邊、主站深淺色變數、10px 圓角、6px 小尾巴與柔陰影；約 69×26px（手機約 62×26px）。桌面輕移 2px、2 秒共 2 次；720px 以下、觸控與減少動態偏好皆停用動畫，未加入 backdrop-filter，未改頭像本身樣式。
- 點標籤先停止事件冒泡並收起名片，再沿用登入／request.create 權限檢查；可用時開啟客戶選單並平滑捲到 promptSlot（減少動態時立即捲動），搜尋欄聚焦不干擾捲動。現有一般選單選完既有客戶仍需按「開始填寫」，因此僅標籤入口啟用選完即 requestSubmit；取消會清除該狀態，新增客戶沿用既有 change 流程，不重複送出。負責人與輪替規則沿用原填單流程。
- 新增 `backend/test/v5-new-project-tag.test.mjs` 6 項測試：實際執行 renderTeam 檢查輪值／離線／按鈕語意與徽章、點擊冒泡／登入／權限／捲動、選單選取及取消、CSS 手機與減少動態規則。未刪改既有測試。`node --check site.js`、`git diff --check` 通過，site.js 維持 LF；已執行 `node tools/stamp.cjs` 更新 `index.html` 快取版本。完整 `node --test backend/test/*.test.mjs` 共 292 項：272 通過、20 項均因環境禁止本機監聽（listen EPERM）失敗，新增 6 項全過，尚未達成全套通過。
- 預覽 `node .claude/static-server.mjs`（8765）同樣遭 EPERM；離線 Chrome pipe 渲染啟動失敗（Target closed），未取得截圖。需人工確認手機／深色／同時有對話、限動及加班徽章的排版，以及實際登入後選客戶進入填單。未改後端、像素辦公室或其他頁面，未 commit／push／部署；工作區原有變動保留。

## 2026-10-27

- GitHub 瀏覽器煙霧測試偶發失敗（actions run 40448046505）：04:08 那次是 runner 上 Chrome 啟動逾時（TimeoutError: WS endpoint，30 秒），跟網站程式無關，之後的執行都通過。`tests/smoke/smoke.mjs` 啟動 Chrome 改成逾時 90 秒、加容器用參數（`--disable-dev-shm-usage` 等），失敗自動重試最多 3 次，真的起不來才算失敗。本機煙霧測試通過。

- 修 GitHub 測試失敗（actions run 40427127496）：①`EMC-ART-Pixel-Office/dist/app.js` 被別台電腦以 CRLF 換行提交（2365 行全變），讓用 `\n` 比對原始碼的測試失效 → 轉回 LF，並新增 `.gitattributes`（`app.js text eol=lf`），之後不論哪台電腦提交都會正規化；②`staff-seat-assignment.test.mjs` 兩項釘死舊寫法的測試更新到新寫法（四樓 `viewY=FLOOR4?…`、`pixelOfficeState` 的 hours 多了 `force`），保留檢查意圖。完整測試 281 項全過。

## 2026-10-23

- 新增部門「呈鈺顧問」（外部顧問公司，Google 信箱網域 `jadeit.cc`），運作方式比照專案部：①Worker `model.ts` 新增 `ALLOWED_LOGIN_DOMAINS`／`isAllowedLoginAccount()`（`@emctaipei.com`、`@jadeit.cc`）、`PROJECT_LIKE_DEPARTMENTS=['專案部','呈鈺顧問']`；Google 登入、後台新增帳號、匯入帳號改用這個網域判斷（ERP 登入仍只限公司）；②寫死「企劃部|專案部」的地方（平台幣、元宇宙座位／服裝、客戶設定、刪除申請、前台 `site.js`）都加上呈鈺顧問；平台幣餘額多一個「呈鈺顧問」組；③資料庫後台新增帳號的網域檢查放行 jadeit.cc；④新增人員 Carrie Yeh（`carrieyeh@jadeit.cc`，部門／組別「呈鈺顧問」，一般使用者權限同專案部）。測試 `worker/test/login-domains.test.ts`。注意：Google OAuth 若是「僅限組織內部」，外部網域帳號會被 Google 擋下（需在 Google Cloud 主控台改外部或加測試使用者）。

## 2026-10-22

- v5.0 修改紀錄的刪除：移除剛加的「卡牌右下角刪除整個案件」圖示（使用者要的是刪除修改紀錄，不是整案）；改成在展開卡牌／案件詳情的「修改紀錄」每一輪標頭加刪除（純圖示的紅色圓形垃圾桶，無文字）（`site.js` 的 `data-rev-del`，設計師與管理者、含 Machi），只刪那一輪的文字與圖片關聯，案件本身不動、其他輪次編號不變；修改紀錄視窗裡同樣有。已 stamp。

- v5.0 修改紀錄視窗：設計師與管理者（含 Machi）都可以新增修改紀錄、補圖、移動／刪除圖片，並新增每一輪的「刪除」按鈕（`site.js` 的 `canModEdit()`、`data-rev-del`，呼叫 Worker 的 `deleteModificationRecord`，權限 media.manage；刪除後其他輪次編號不變，Drive 原始檔不動）。「確認修正完成」仍只有設計師。`site.css` 補 `.rev-del`。已 stamp。

- 修正展開卡牌跑版：補充資料裡很長的路徑／網址（例如參考範例的 NAS 長路徑）沒有換行，把「補充資料」那幾列撐出卡牌右緣。`site.css` 讓補充資料文字欄可縮（min-width:0）並任意位置換行、卡牌詳情不超出卡牌寬度。已 stamp。

## 2026-10-16

- v5.0 首頁「最新案件列表」與專案頁網格卡牌的負責人標示（`site.js`、`site.css`）：沿用 `faceHtml()`，改成不重疊的「頭像＋專案／設計＋姓名」細邊圓角膠囊；空白不顯示，同人兼任合併為「專案＋設計」，多人支援逗號／全形逗號／頓號並去重。姓名單行省略、title 保留完整姓名，配色使用主站深淺色變數；左側可用寬度大於 260px 時並排，窄版上下兩列保留角色，可用寬度不超過 160px 時膠囊內角色與姓名分成上下兩行，右側數量／修改紀錄不縮小。列表模式未改。新增 `backend/test/v5-card-people.test.mjs` 6 項測試（兩角色與原頭像、空值、同人兼任、多人去重、長名與 HTML 跳脫、首頁／專案卡牌含數量與修改紀錄），未刪改既有檢查。已執行 `node tools/stamp.cjs` 更新 `index.html` 快取版本；`node --check site.js`、`git diff --check` 通過；`node --test backend/test/*.test.mjs` 共 271 項，251 通過、20 項因環境禁止本機監聽（`listen EPERM 127.0.0.1`）失敗，新增 6 項全數通過。本機預覽伺服器同樣遭 `EPERM` 阻擋，瀏覽器亦禁止 `file:` 預覽，未完成截圖／實際渲染驗證；需人工確認四欄、手機與深色模式。未 commit、push 或部署。

## 2026-10-19

- 修正：從元宇宙回首頁，Machi 的頭像快照退回舊造型（進元宇宙又是新造型）。原因：關閉元宇宙時，遊戲用瀏覽器本機的記憶（`pixelSnap:<名字>`）判斷「這個造型已存過」就不再回報，但後端的「目前頭像」可能被別台裝置／別的分頁改回舊造型，本機因此一直不再更正。改法：`EMC-ART-Pixel-Office/dist/app.js` 不再用本機記憶略過，每次都把造型代碼交給外層；外層先問後端（不帶圖片的小請求），後端（`pixelOfficeAvatarSnapshot`）新增「目前指向的就是這個造型就什麼都不做、不推動版本號」，不同才更新、沒有這個造型才補傳圖片。`app.js` 版本 v=227、元宇宙 iframe 參數 v=118，已 stamp，Worker 已部署。

## 2026-10-15

- Cloudflare 通知 Durable Objects 免費額度 rows_read 已用 90%（每日 500 萬列，台北 08:00 重置）。減量：①Worker 新增 SQL 遷移 18：`pixel_office_*` 六張表的 `updated_at`／`expires_at`／`joined_at` 加索引，`pixelOfficeVersion()` 的 `MAX()` 不再整表掃描（行為不變，全天生效）；②夜間減量時段（台北 20:00～隔天 08:00，`isQuietHours()`）：`pixelOfficeVersion()` 結果快取 120 秒、電腦心跳不再立刻比對版本推送、每分鐘排程的 `runPixelPush` 改每 5 分鐘一次；③前台 `site.js`（`quietHours()`）：夜間案件資料背景輪詢由 8／24 秒改 40／120 秒（即時推送連著時 120 秒）、像素辦公室輪詢每 5 分鐘。白天維持原樣。測試：`worker/test/quiet-hours.test.ts`，`index.test.ts` 的遷移版本清單補 18。已 stamp、Worker 已部署。

## 2026-10-12

- v5.0 專案頁「顯示的狀態欄位」從欄位選單搬進篩選器（`site.js`）：網格與列表共用（列表也會依勾選隱藏該狀態的案件），篩選鈕的數字包含被隱藏的狀態欄位數，「恢復預設」一併恢復；欄位選單在網格模式只剩「每列顯示幾欄」。已 stamp。

- v5.0 專案頁篩選也跟著帳號跨裝置同步：帳號設定多存一份 `projectFilters`（設定表新增欄位「專案篩選月份／專案篩選狀態／專案篩選姓名」，`backend/schema.mjs`、`worker/src/model.ts`、`backend/app.mjs`），首頁那份仍是 `filters`。前台 `site.js` 的 `FILT.home`／`FILT.projects` 各自同步（各自的 synced 快照、只上傳有變動的那份）。已 stamp、Worker 已部署。

- v5.0 篩選器下拉：沒勾選的小膠囊一律灰階，勾選了才顯示各自的顏色（`site.css` 的 `.filter-pop .chips label:not(:has(input:checked))`）。已 stamp。

- v5.0 篩選器（月份／狀態／設計人）：首頁「最新案件列表」與專案頁各自一份，不再連動（`site.js` 的 `state.filtersHome`／`state.filtersProjects`，`state.filters` 依目前頁面取其一）。雲端帳號同步維持只綁首頁那份（localStorage `v5Filters`）；專案頁那份只存在該瀏覽器（`v5FiltersProjects`），第一次會複製首頁當時的條件。已 stamp。

- v5.0 篩選器／欄位選單：兩個下拉不再同時開啟（開一個會關另一個，外部點擊只認各自的外框）；選單小膠囊加上顏色（狀態沿用狀態色、設計人用設計師色、月份淡藍）。`site.js`／`site.css`，已 stamp。

- v5.0：首頁「最新案件列表」與「專案列表」的網格／列表切換改成各自記住（`site.js` 的 `state.layouts`，localStorage 鍵 `v5LayoutHome`／`v5LayoutProjects`；`state.layout` 依目前頁面讀寫對應那一份）。舊的單一鍵 `v5Layout` 只當兩邊的初始值，不再寫入。已用 `node tools/stamp.cjs` 更新 `index.html` 的快取版本號。

## 2026-10-06

- 資料庫後台「修改列表」圖片：縮圖網址改 `=w150`（原圖連結不變），每輪圖片收進「顯示圖片（N）」摺疊區、展開才載入（`json_database_admin.html` 的 `modificationThumbUrl()`＋`toggle` 監聽）；純前端，未做瀏覽器實測。

## 2026-10-04

- v5.0 編輯流程：從列表／卡牌按「編輯」進入編輯頁，取消或儲存後直接回到原本的列表（`state.editFrom`），不再先落到案件詳情頁；從詳情頁（頂部「編輯案件」或底部「編輯」）進入的仍回到詳情頁。

- v5.0 卡牌右上角按鈕改成純圖示的圓形（28px，滑過顯示文字提示），只保留信件（發信／串接／回信）與編輯，移除刪除（刪除仍在列表與詳情頁）。

- v5.0：信件串內文改 13px；簽名檔裡的電話／手機／地址不再強制藍色（改回黑色、無底線）；卡牌右上角加入信件（發信／串接／回信）、編輯、刪除（設計師）按鈕，與列表同一套處理流程（卡牌外層改成 div，避免按鈕巢狀）。

- v5.0 案件詳情頁最下方加回操作列：信件（發信／串接／回信，邏輯同列表）、編輯、刪除（設計師）；沿用列表的按鈕與處理流程，刪除後自動回到列表。

- v5.0 信件串改成舊網站呈現：每封信一張圓角卡，頂列「寄件人：／收件人：／副本人：」顯示姓名（點線底線，滑過顯示信箱）＋日期，右側「收合／展開」，預設展開最後一封（讀信模式展開首封）；信件編輯器補回「選擇聯絡人」按鈕（收件人、副本各一，彈窗依單位分組、搜尋、全選，勾選即時加入／移除標籤）；副本標籤超過 3 個時收成「+N 位」。

- v5.0 信件欄邏輯比照舊網站：沒有 Gmail 信件串時，專案端＝「發信」、設計部＝「串接」（彈窗用 `searchGmailThreads` 以案件編號搜尋、點選串接，或手動貼 Message-ID，Worker `bindExistingThread`）；已有信件串＝「回信」→回信方式四選一：填寫修改需求信（寄出後自動 `addModificationRecord` 記入修改紀錄）、設計師回覆信（帶入預設範本與這輪設計圖連結；未移植 NAS 資料夾選擇／上傳）、一般回信、直接讀信（唯讀，預設展開首封）；回信編輯器上方顯示信件串（`getCaseMailThread`，內容經白名單過濾，收件人／副本帶入建議值）。信件／內容欄按鈕改成與列表小膠囊同高（26px）同字級（12px）。

- v5.0 工具列調整：移除「新到舊／舊到新」按鈕，排序改到列表表頭（點欄位標題 ▲升冪→▼降冪→還原，每欄各別排序，數字／日期／狀態依實際值排）；網格排列／列表排列／欄位三顆只留圖示、合成同一組（欄位只在列表排列出現）；網格與看板一律新到舊。

- v5.0 卡牌與詳情頁：狀態「修改中」也顯示進度條（與執行中同一套倒數進度與漸層）。

- v5.0 簽名檔／編輯器內的連結（電話、信箱、地址）改回藍色：全站 `a{color:inherit}` 讓它們變黑，已對 `.signature／.editor／.mini-editor` 內的連結強制藍色。

- v5.0 編輯器介面還原舊網站樣式（信件編輯器與設定頁的範本／簽名檔共用同一個工具列產生器 `barHtml`）：圓角白底工具列、圖示按鈕（復原／重做、文字大小 tT、字型 字、粗斜體底線、對齊、黑色圓點文字顏色、連結）、範本工具列內的「插入收件人名／插入項目細節」、圓角編輯區、「設為預設」綠色圓鈕、紅色圓形刪除鈕、綠色膠囊「新增／儲存」；文字大小與字型選單已接上。

- v5.0 左側「設定」改為站內設定頁，移植舊網站個人設定：①個人設定（顯示名，設計部同仁鎖定；Worker `saveUserSettings`）②信件範本（多筆、預設、富文字、插入 {收件人名}／{項目細節}）③簽名檔設定（命名多組、預設）④客戶設定（管理者／Machi／企劃部／專案部；權限設定組織樹＋全選規則、預設信箱、喜愛設計師；Worker `saveCustomerSettings`，只送有變動的欄位、自己固定勾選）。資料讀自 `getUserSettings`，與舊系統同一份。信件編輯器同步接上：新增「範本」按鈕（套用 {收件人名}／{項目細節}）、預設簽名檔自動帶入、多組簽名檔可挑選。未移植：更換頭像（需上傳頁）、設計師設定。

- v5.0 信件編輯器改為舊系統功能版：收件人／副本標籤（Enter／逗號新增、Backspace／× 移除、驗證信箱）、工具列（復原／重做、粗斜體底線刪除線、項目符號／編號、對齊、文字顏色、超連結、清除格式）、插入照片（內嵌 cid，含貼上圖片，單張 8MB）、附加檔案（合計 15MB）、插入簽名檔（放進內文指定位置，避免重複附上）、指定排程時間（Worker `scheduleCaseMail`／`scheduleCaseReply`）、合併信件（多筆案件併成一封，專案名稱併列、數量加總，可取消合併）、上一封／下一封。未移植：信件範本、NAS 路徑、串接既有信件串、已排程信的修改／取消。

- v5.0 修復圖片快速瀏覽：先前調整編輯小視窗樣式時，誤把「設計圖停留放大預覽／放大圖示」與詳情頁膠囊排列的 CSS 一起刪掉，預覽因此不會浮出來；已補回，並改放在樣式表最後面，避免再被區段取代誤刪。

- v5.0 修改欄「＋」改成白底正圓（28×28，同「初稿」膠囊色）；修改紀錄視窗每一輪補上備份設計圖縮圖（停留放大預覽、點擊開原圖）。

- v5.0：列表／詳情用膠囊選了項目細節且案件還是「未執行」時，狀態自動改為「執行中」（同一次 `update` 寫入）；列表「修改」欄對設計師加回「＋」（沒有紀錄）與可點的修改膠囊，開啟修改紀錄視窗：列出各輪紀錄、填修改日期＋內容新增下一輪（Worker `addModificationRecord`，狀態變更依回傳同步）。未移植：指定修改圖片、初稿建立、確認修正。

- v5.0 卡牌：日期後面加入項目細節小膠囊（白底細邊，每個細節一顆）。

- v5.0 列表排列加回「信件」「內容」欄與欄寬調整：信件欄（有 Gmail 信件串＝綠色「回信」→站內信件頁，走 Worker `replyCaseMail`；沒有＝「發信」走 `sendCaseMail`）、內容欄（黃色「編輯」→詳情編輯、設計師才有紅色「刪除」→確認後 Worker `delete`，失敗還原）；表頭右側邊線可拖曳調整欄寬（存 localStorage `v5ListCols.widths`）。未移植舊版「串接既有信件串」。

- v5.0 膠囊編輯小視窗改成舊網站的「膠囊清單」呈現：選項是自動換行的小膠囊（已選＝淺綠底綠字／狀態打勾）、狀態含暫停中（紫）、項目細節為可複選膠囊＋「關閉／套用」（套用為綠色實心按鈕）。
- **舊系統不再自動整頁重新整理**：`index.html` 的自動更新偵測到新版時，原本會在使用者閒置時自己 `location.reload()`，現在只在畫面下方顯示「有新版本了／立即更新」，由使用者自己按；像素辦公室（`EMC-ART-Pixel-Office/dist/app.js`）的自動重新載入也移除（app.js ?v=103、iframe ?v=56 讓瀏覽器拿到新版）。對應測試已更新。

## 2026-10-03

- v5.0 登入頁：Google 改用頁面內的 Google 按鈕（GSI，不再跳到舊網站；彈出視窗登入保留為備援）；密碼登入只要輸入密碼（沿用舊版管理者密碼：帳號固定 machi.chen@emctaipei.com，Worker `login`）；登入資料另存一份 `v5SessionBackup`，若被清掉（非明確登出）會在載入時還原，登出會一併清除。
- v5.0 修改紀錄設計圖改回舊網站的快速瀏覽：滑鼠停留浮出放大預覽卡（含檔名、跟著游標），縮圖中央顯示放大圖示，點擊另開原圖（取代先前的站內燈箱）。同時補回被誤刪的 dp-wrap／詳情頁狀態對齊樣式。
- v5.0 膠囊編輯小視窗改成舊網站樣式（白底圓角卡、標題、整列選項、已選打勾；狀態為舊版配色膠囊、項目細節為勾選＋關閉／套用）；設計師可改設計類型（若原階段不屬於新類型，自動改為該類型預設階段）；膠囊滑過不再出現綠色外框。
- v5.0 列表排列：只有案件編號、客戶別、專案名稱三欄可點選進入詳情（整列不再可點，其他欄位點了不會跳轉）。
- v5.0 案件詳情：「修改輪數」改成「項目細節」膠囊、種類／階段改成列表同款配色膠囊、狀態膠囊與按鈕垂直對齊、移除底部「到現行系統處理」按鈕；設計師可直接點 狀態／項目細節／階段 編輯；修改紀錄圖片改成站內燈箱快速瀏覽（上一張／下一張、方向鍵、Esc、開啟原圖）；從專案列表進詳情時不顯示首頁綠色主視覺。
- v5.0 進度條漸層改為全站一致：漸層鋪在整條軌道上（同進度同顏色），逾期不再另用紅色漸層。
- v5.0 卡牌進度條改漸層（萊姆→黃→橘；逾期為橘→紅漸層）。
- v5.0 卡牌：種類／階段與日期膠囊移到專案名稱下方（靠左），數量留在右下角改為純文字（無膠囊）。
- v5.0 列表排列加回舊版功能：表頭可拖移調整欄位順序、右上「欄位」可開關欄位（含預設隱藏的月份，順序與顯示存 localStorage `v5ListCols`、可還原預設）、整張列表可按住左鍵拖拉（橫向捲動列表＋縱向捲動頁面，拖拉後不會誤觸開詳情）、設計師可直接點膠囊編輯 狀態／項目細節（可複選）／階段／設計負責人（Worker `update`；改成執行中仍會先跳項目細節選擇；失敗還原）。首頁最新案件與專案列表共用。
- v5.0 最新案件卡牌右上角不再顯示狀態膠囊（逾期標籤保留）。
- v5.0 列表排列改回舊版樣式：欄位順序（案件編號、客戶別、專案名稱、數量、設計負責人、狀態、項目細節、修改、專案負責人、設計類型、階段、開始、結束），人名灰膠囊、狀態／設計類型（平面粉、影音藍）／階段沿用舊版配色，項目細節白底膠囊，修改顯示 初稿／一修…；首頁最新案件與專案列表共用。
- v5.0 卡牌版型：第一行＝案件編號＋客戶別膠囊（＋狀態／逾期）；專案名稱獨立一行；階段／日期／數量三個膠囊移到右下角（與設計師頭像同一列，窄時換行靠右）。
- v5.0 卡牌：客戶別膠囊改固定寬 72px（置中、過長省略），標題改 flex 排版，專案名稱各卡牌左緣對齊且首行與膠囊同高。
- v5.0 卡牌：客戶別灰色膠囊移到專案名稱前面（右下角移除）；專案列表網格改為第一排 未執行／執行中／修改中 三欄、第二排 過稿中／已完成 兩欄（窄螢幕自動 2 欄／1 欄）。
- v5.0 首頁：固定的下拉列後方加綠色橫幅（`#stickBand`）；種類／階段膠囊依「種類＋新製／再製」四色區分（平面新製靛、平面再製天藍、影音新製粉紅、影音再製紫）。
- v5.0 首頁：客戶別小膠囊改灰階；往下滾動時客戶別下拉列固定在視窗上方（`#promptSlot` 佔位＋JS 切換 `.is-stuck`）。
- v5.0 卡牌：右下角倒數移除，客戶別從左上移到右下並改成淺藍小膠囊（沿用倒數膠囊的版型）；倒數天數仍在詳情頁。
- v5.0 專案頁標題改「專案列表」，右上加入網格／列表排列與新到舊／舊到新排序（和最新案件同一組控制）；網格＝五欄看板（可拖移），列表＝表格（每次 50 筆）。
- v5.0 卡牌：影音（粉紅）與平面（藍紫）種類膠囊顏色區隔；倒數天數改成膠囊並依剩餘天數配色（逾期紅／今天橘／剩 1–2 天黃／其餘綠；過稿中、已完成不上色）。專案頁與首頁共用同一個卡牌樣式。
- v5.0 首頁：往下滾動收合設計師頭像、往上展開；「多元凱躍宇宙」改名「凱躍多元宇宙」；卡牌種類／階段、日期、數量改成三色小膠囊（藍紫／琥珀／青綠），倒數字樣縮小（順手修掉先前壞掉的 .card-meta CSS）。
- **v5.0 首頁第四版：專案頁（拖移改狀態）、卡牌資訊、站內登入頁**
  - 卡牌專案名稱下方新增「設計種類／階段」「起迄時間」「數量」，移除右下角數量。首頁不再放狀態欄。
  - 左側「專案」改為站內頁：未執行／執行中／過稿中／修改中／已完成五欄；設計師（組別平面／影音或名字為 Machi／Anna／Amber／Leona／Noise）可拖移卡牌改狀態（Worker `update`，status）；拖到「執行中」先彈出項目細節複選（選項取自加權計分標準，同種類＋階段），確認後一併寫入 `項目細節`；失敗會還原。
  - 登入改為站內登入頁（不再跳舊版網站）：Google 登入（彈窗，沿用 index.html 根網址的 redirect 與 BroadcastChannel `machi-google-oauth-v1`，只能在正式網址使用）＋帳號密碼登入（Worker `login`）。ERP 登入未移植。
- **v5.0 首頁第三版：登入、AI 判斷、批次完整欄位、排列／篩選／排序、案件編輯**
  - 左側欄最下方新增登入頭像：未登入點擊會開新視窗到 `index.html?v5login=1`（沿用現行登入：Google／ERP／密碼），登入成功自動關窗並通知 v5；已登入顯示頭像與登出選單。`index.html` 末尾新增橋接 script（只在 `?v5login=1` 時作用）。
  - 「開始填寫」需登入；下拉感應區含「＋」；下拉最下方「＋ 新增客戶別」（prompt 輸入名稱 → Worker `addCustomer`，同現行系統）。
  - 階段預設「新製」；階段選單同時有新製／再製時加回「AI判斷(beta)」（呼叫 emc-ai-stage-classifier Worker，彈窗上傳截圖→填入階段）。
  - 批次新增每一筆都有完整欄位（客戶別、專案、負責人、種類、階段、數量、起迄日、設計負責人、平台、補充資料），`往下套用`＝複製最後一筆。
  - 卡牌移除左側色條、編號改淺綠底綠字；移除「最新案件 由最新到最舊，共 N 筆」標題；右上新增網格／列表排列、篩選（月份／狀態／設計人，可複選）、排序（新到舊／舊到新）；最新案件先 12 筆。
  - 案件詳情新增「編輯案件」（Worker `update`，欄位同 formWriteKeys，可改狀態），儲存後本機先保留 10 分鐘直到 db.json 更新。
- **v5.0 首頁（`v5.html`）第二版：新增案件流程與看板改版**
  - 首頁搜尋框改成「＋ 客戶別下拉＋開始填寫」；選客戶別後下方列表換成內嵌填寫頁（不用彈窗）：客戶別、專案名稱、專案負責人（自動帶登入者名稱）、設計種類、階段（依種類從加權表帶）、數量、設計負責人（依客戶別「設計負責人」設定帶第一位，切換客戶別會重帶）、開始／結束（雙月區間行事曆，預設開始日 18:00 後算隔天）、使用平台（可複選）、補充資料（選填）、批次新增（共用欄位＋多筆專案）。
  - 送出走 Worker `add`／`batchAdd`（欄位 key 同現行系統 formCreateRow），成功後直接進內嵌信件編輯頁（收件人＝設計負責人、副本＝客戶別預設信箱並排除收件人、主旨 `【編號】客戶_專案`、內文同現行範本，簽名檔寄出時附上，走 `sendCaseMail`），批次時依序一封一封寄；寄完回列表。需要登入（與 `index.html` 共用 `designRequestEditor*`）與已連接 Gmail；未連接時提示並可略過。新案件先暫存在本機（db.json 要 1～3 分鐘才更新）。
  - 看板：頂部「最新案件」三欄合併區（全部狀態，新到舊，先 18 筆可顯示更多），下方依狀態四欄（未執行／執行中／過稿中／修改中）；配色沿用現行系統（未開始紅、執行中黃、過稿中藍、修改中橘、已完成綠）；卡片編號為綠色膠囊、客戶別灰字；點卡片在頁面內展開案件詳情（資訊、補充資料、修改紀錄與縮圖）。搜尋移到列表標題右側。
  - 限制：信件編輯器是簡化版（粗斜體底線、連結；沒有圖片／附件／排程／合併信件），要完整功能仍用現行系統。
- **v5.0 新版首頁試作 `v5.html`**（現行 `index.html` 不動）：左側窄欄（首頁／專案／設定，後兩者先連到現行系統）、綠色主視覺＋標題「你今天想設計些什麼呢？」＋搜尋列（即時篩選下方案件）、五位設計師像素大頭（`assets/v5/heads/`，從 `wardrobe-heads.webp` 裁切，只有頭）＋第六格「多元凱躍宇宙」（彈窗開舊版像素辦公室）。頭像依像素辦公室狀態切換：離席類狀態換成狀態圖示（`assets/v5/status/`），加班加月亮徽章；滑鼠停留顯示等級（算法同像素辦公室，第一次停留才載 `data/database_archive.json`）與案量。下方「最新案件列表」三欄看板：未執行（未開始）、執行中（含修改中）、過稿中；卡片有案件編號、客戶別、專案名稱、專案負責人／設計負責人頭像、倒數天數與數量，執行中多進度條（最後一天 99%、逾期標紅）。資料：`backend/data/db.json`（案件、`設定`頭像連結）＋ Worker `pixelOfficeState`（只允許正式網址，本機測試會被 CORS 擋，畫面會改顯示「狀態讀取中」而不是假裝在座）。設計師頭像改版時要重新裁切 `assets/v5/heads/`。
- **「您的案件進度」每筆新增「查看詳情」**：開案件詳情頁（進度清單先收起，因為兩個彈窗疊在同一層），詳情頁左上「返回」回到清單；從詳情按 X 關閉則不再跳回清單。
- **修好 CI「Test JSON backend」失敗**（`backend/test` 的原始碼對照測試被這幾天的修改弄壞）：app.js 版本號 `?v=102`、側身帽子 `WD_SIDE_CAP_BACK`、耳機帽子 `act.hx`、`PIXEL_OFFICE_ACTIONS` 加 `kick`、修改紀錄搬移測試補 `publishDatabaseRefresh` 等沙盒函式並新增「搬到初稿→目標案件過稿中」斷言。注意：這類測試把程式碼寫死，之後改 `EMC-ART-Pixel-Office/dist/app.js`、`index.html` 的對應行要一起改測試。Windows 本機另有 3 個 NAS 路徑測試會失敗（Mac 路徑／`::` 檔名），CI（Linux）不受影響。
- **修改紀錄「移到其他案件（初稿）」**：搬移時選取的圖片本來就會從來源案件 A 的紀錄移除（只動紀錄，Drive 檔案不動，確認視窗現在也寫明）；新增：目標案件 B 收到初稿（`toRound=0`）後，狀態自動改為「過稿中」（已是過稿中、已完成、已取消的不動）。Worker `moveCaseDesignImages` 回傳 `status`／`statusChanged`，前台立即同步 B 的狀態。Worker 已部署 `a14ca793`，測試在 `worker/test/index.test.ts`。
- **專案負責人確認「過稿中」案件完成（您的案件進度）**
  - 前台：每天第一次進站（台北日期），專案負責人名下有狀態「過稿中」的案件就跳出「您的案件進度」；每筆可勾「客戶已確認完成」，按「確認送出」直接改為已完成，設計師不用再確認。也可按「稍後再說」（今天不再跳）或「需要修改」（開既有的「填寫修改需求信」，內容記進修改紀錄、狀態轉修改中）。個人下拉選單新增「您的案件進度」，隨時可開，名下有過稿中案件時會顯示數量。
  - 設計師通知：案件被確認完成後，該案件的設計負責人在鈴鐺提醒收到「客戶已確認完成」（顯示確認人與時間，保留 14 天）。
  - 後端（Worker，已部署 `23a16dd9`）：新增動作 `ownerConfirmCases`——只允許「專案負責人本人（或管理者）」把「過稿中」的案件改為「已完成」，其餘狀態、他人案件一律略過並回報原因；資料表 `database` 新增欄位 `客戶確認人`、`客戶確認時間`（`backend/schema.mjs`、`worker/src/model.ts`）。測試：`worker/test/index.test.ts` 的 `ownerConfirmCases`。
  - 前台部署順序：先部署 Worker 再推前台。
- 填需求的「開始／結束時間」預設：台北時間 18:00 以後算隔天（`requestDefaultDateValue()`）。
- 進站載入動畫：綠底＋設計部 logo 彈跳＋白色進度條，進度條下方輪播設計師語錄（語錄清單移到 `window.emcQuotes`，送出遮罩與 AI 等待畫面共用）。
- 像素辦公室：Machi 新增動作「浪子踢球」（需部署 Worker，已部署）；閃身步、狗熊哆嗦毛、浪子踢球皆不限時；狗熊哆嗦毛加頭部左右橫移；側身帽子後緣往前；造型區移除提示文字。詳見 `EMC-ART-Pixel-Office/docs/HANDOFF.md`。

- v5.0: thread text 11px; signature tables no longer wrap/break; phone/mobile/address links unwrapped to plain black text.

- v5.0: thread body text bold 12px (signature table unchanged).

- v5.0: revision pill gets red border when a modification round is unconfirmed; modification records render links (修改內容連結 + plain URLs).

- v5.0: modification record modal — "確認修正完成" check button (updateModificationConfirm), add-record form collapsed behind a "＋ 新增修改紀錄" button.
- v5.0: designer reply — choose source first (同上次路徑 / NAS 資料夾 / 電腦檔案上傳, 不同步圖片 option), editor opens straight away with NAS path/images/video-path blocks filled in when backup finishes; NAS picker popup + upload iframe via postMessage as in legacy; after sending: backup inline photos, auto-confirm round, status → 過稿中; toolbar "插入 NAS 路徑"; reply-editor thread cards default collapsed.

- v5.0: 過稿中 cards get a quick-view revision pill before quantity; revision record modal has a close button and green confirmed meta line; grid layout gets a field show/hide menu (card parts, multi-select, remembered); fixed detail-pill split regex.

- v5.0: grid 欄位 menu now selects which case statuses to show (multi-select, remembered, 全部顯示 resets); replaces the card-field toggle menu.

- v5.0: 專案列表 grid layout 欄位 menu now hides/shows whole status columns (multi-select); removed the board status filter added earlier.

- v5.0: modification record text 12px and signature (from "--" line) not shown/saved.

- v5.0: 已完成 cards show a round "+score" badge (加權) before the mail button.

- v5.0: list layout gets the legacy timeline (甘特式時間表) on the right: day scale with weekday, weekend/holiday and today bands, status-colored bars with 🔥/⚠️, click opens detail, drag to scroll, draggable divider, toggle button (remembered).

- v5.0: 專案列表 grid: when fewer than 5 status columns are shown, columns share the full width and cards in a column flow into several sub-columns to the right (>=1181px).

- v5.0: 專案列表 grid: all cards in a view share one width (5 columns = 3-wide grid with equal columns; fewer columns split into equal sub-columns).

- v5.0: timeline bars use the same status colors as the pills/cards.

- v5.0: timeline bar colors set to the approved solid palette (pink/yellow/blue...).

- v5.0: timeline only on 專案列表 list layout (removed from 最新案件列表, incl. its toggle).

- v5.0: timeline default scroll puts today at 1/4 of the panel width; reset on each page switch.

- v5.0: timeline divider default snaps right after the column titles (table width, capped at 60% of the width); dragged position is remembered.

- v5.0: timeline divider snaps exactly to the end of the list columns (timeline keeps at least 300px).

- v5.0: timeline bars thinner (26px).

- v5.0: filters (month/status/designer) remembered across refresh; grid status menu gets 全部隱藏; timeline bars 33px.

- v5.0: login page — password 登入 button no longer disabled by a stuck Google "busy" state (separate pwBusy; popup-closed watcher resets Google busy; startLogin resets).

- v5.0: permissions follow the legacy system — loads assets/access-control.js (帳號權限/角色範本 via Worker verifyToken); 客戶別 部門組別 controls which cases are visible, 客戶別 專案負責人 rules (or request.edit/delete/mail/status) control edit/delete/mail/inline-edit per case, modification.create/confirm and media.manage gate the related buttons; refreshed on login/logout.

- v5.0: left rail gets 設計儀表板 (designers), 歷史資料庫管理 and 資料庫後台 (admins/Machi, by page.* + capability); settings entry follows profile.edit; request.create gate on 開始填寫.

- v5.0: 您的案件進度 restored (owner confirms 過稿中 cases → ownerConfirmCases; 查看詳情 returns to the list; 需要修改 → modification reply; daily auto popup; account-menu entry with count). Owners always see their own cases even if the customer visibility rule would hide them.

- v5.0: legacy entry splash (green screen, hopping logo, progress bar, designer quotes) added; it fades out once the page and case data are loaded.

- v5.0: 您的案件進度 moved from the avatar menu to a left-rail "進度" button with a red count badge.

- v5.0: settings rail button moved to the bottom; in-page Gmail connect (串接 Gmail button in mail notice, thread error, account menu and settings page; popup OAuth + gmailOauthConnect) replacing the broken link to index.html.

- v5.0: background data refresh like the legacy site — polls db.json every 6s (304 when unchanged; ignores older revisions), redraws only on a new revision and defers while typing / modal or popover open / editing / tab hidden.

- Worker: ownerConfirmCases now also matches the case owner against the account 顯示名 (設定 table), not just session.user/account — e.g. 26100013 owner "一般測試員" (user 測試使用者) could not be confirmed. Deployed (version 35c115ce).

- v5.0: 進度 is now a full page (rail button); the popup is kept only for the first-visit-of-the-day reminder (with a button to the page). Added 問題 rail button + full 問題回報 page (list with status pills, managers change status via updateIssueReportStatus, report form via reportIssue).

- v5.0: designer hover card counts use the shared status colors (5 tiles incl. 已完成, same order as the project columns).

- v5.0: 問題 rail button sits directly above 設定 at the bottom group.

## 2026-10-04 新舊網站切換
- 新版首頁 v5.html 改名為 index.html 上線；舊版 index.html 改名為 legacy.html 保留；v5.html 改為導向 index.html 的短檔。
- 新版開頭加入 OAuth 返回處理（Google 登入／Gmail 連接彈出視窗廣播結果並關閉；其他舊流程轉交 legacy.html）。
- 測試檔改讀 legacy.html；workflow 路徑同時監看 index.html 與 legacy.html。npm test 的 59 個既有失敗（Windows 路徑／舊測試）切換前後相同，沒有新增。

- Mobile (<=720px) fixes: bottom nav scrolls horizontally with the active item centered; "+" in the start bar aligned to its first row, and a compact one-row sticky bar; designer hover card becomes a bottom sheet; toast above the nav; non-home pages hide the big hero so forms/mail/detail start at the top; audited 375px width for horizontal overflow on home, list, projects, settings, issues, owner, form, detail, mail (none).

## 2026-10-04 手機修正
- 手機版篩選/欄位下拉改為固定置中（不再被左側裁切）；案件進度列文字不再被按鈕擠成直排。

- 篩選條件（月份/狀態/設計人）同步到雲端設定表，手機與電腦共用。

- 手機版登入選單（含登出）固定顯示在底部選單上方，不再被遮住。

- 個人設定加回「上傳／更換頭像」（沿用舊版上傳頁）；設計師（設計部或有設計師權限，管理者/Machi 除外）不能更換頭像與顯示名。

- 專案通知：設計師的新案件／新修改需求、提出需求者收到設計師回覆（過稿中）時，左側「專案」顯示紅點數字，點開後標出該案件並捲動過去。已讀記錄存在各裝置 localStorage。

- 專案通知：標籤改排在案件編號前；點開案件後紅框消失；加回右上角新通知提示卡（點擊前往專案）。

- 凱躍多元宇宙改為完整一頁（不再彈窗），設計師／管理者／Machi 有「編輯」按鈕（切到可編輯的像素辦公室）。

- 多元宇宙改成保留首頁上方綠底，只把下方最新列表換成像素辦公室（編輯鈕可操作人物）。

- 多元宇宙頁面滿版（移除邊界與綠底），比例改 16:9 並限制高度。

- 多元宇宙畫面置中、縮小 10%。

- 多元宇宙：移除另開分頁；畫面依首頁內容區寬度置中並再縮小 10%。

- 多元宇宙：六張桌子依首頁內容欄置中，場景縮小約 10%（像素辦公室 app.js 新增 ?pad= 參數，v=104）。

- 多元宇宙：標題與場景同一條垂直中心線。

- 多元宇宙：場景寬度與「開始填寫」列同寬(720px)，桌子左右切齊（app.js v=105）。

- 多元宇宙場景再縮小 10%（pad=.9）。

- 多元宇宙：上方綠底自動收合，只留下拉選單與綠底。

- 多元宇宙：綠底收合加動畫；編輯模式畫面加寬(1280px)讓人物資訊框出現在右側。

- 多元宇宙編輯模式：?clean=1 移除品牌列/標題/邊框/底部說明，六張桌子放大佔滿寬度（app.js v=107, style.css v=44）。

- 多元宇宙桌子再縮小20%（pad=.72），編輯版本同比例（?cs=.833），編輯版背景透明。

- 多元宇宙編輯：隱藏設計師名單；等級一覽表移到右側選單（可收合，單欄）。

- 多元宇宙編輯：角色工具欄移除「現在的心情」，順序：目前狀態>造型>動作>分享音樂>限時動態>想說的話。

- 首頁頭像框：用隱藏的像素辦公室小視窗取得造型/耳機頭像，並顯示對話框與分享音樂框。

- 首頁頭像：對話框/音樂框移到頭像上方；音樂框可點播放/暫停（播放器在隱藏的像素辦公室視窗），歌名過長以走馬燈呈現。

- 首頁頭像：對話氣泡半透明＋走馬燈；音樂框改放頭像下方；播放鈕改 SVG 置中；播放中/載入中狀態；多元宇宙新增關閉鈕；隱藏播放視窗移入可視範圍。

- 篩選預設：月份=本月、案件狀態與設計人=全選；案件狀態加上對應配色小膠囊。

- 首頁頭像：氣泡/音樂框寬度對齊頭像框(84px)並置中，半透明玻璃感，超出文字走馬燈。

- 首頁頭像：氣泡尖角與本體合為一體、寬度依文字（最多頭像寬）、多元宇宙頭像框對齊。

- 多元宇宙進出時捲回頁面頂端（關閉後頭像列不會被捲到畫面外）。

- 捲動收合頭像列時，綠底（標題與上下留白）一起收合。

- 音樂框預設為圓形播放鈕，滑鼠移上去才展開（走馬燈）。

- 首頁頭像以頭部實際範圍置中（Anna/Leona 偏左修正）。

- 多元宇宙編輯畫面：上緣依帽子與對話框動態保留，不再裁切（app.js v=116）。

- 多元宇宙編輯畫面：手機縮放不超過可用寬度（app.js v=117）。

- 多元宇宙手機編輯：場景改為整個可走動範圍放進寬度，搖桿搬進場景右下角（app.js v=118, style.css v=47）。

- 首頁頭像：頭像框內大頭縮小(裁切 100)；音樂框移到頭像正下方並稍微疊加。

- 首頁頭像右上角：限時動態氣泡（有未讀顯示綠點），點擊進多元宇宙並開啟該人的限時動態（app.js v=120）。

- 首頁頭像：肖像畫布加高，戴帽子不再被裁平；裁切依頭頂與左右範圍追蹤（app.js v=121）。

- 首頁頭像：配件圖載好才送出頭像，避免先出現光頭（app.js v=122）。

- 首頁頭像：下巴統一高度；音樂框絕對定位在頭像下緣(名字位置統一)、點歌名開網址、點圓形播放；限時動態直接在首頁彈出可按讚留言（app.js v=123）。

- 頭像框一律不戴帽子；案件卡片設計師頭像與左下角登入頭像連動像素辦公室造型頭像（app.js v=125）。

- 篩選器：舊的已存條件一次性重設為預設（月份=當月、狀態/設計人=全選），「清除篩選」改為「恢復預設」。

- 案件卡片頭像縮小留白，不再切到頭髮。

- 案件卡牌：點擊改為卡牌往下展開顯示詳細內容（含修改紀錄），再點收起；頭像列與數量對齊。

- 展開卡牌僅顯示補充資料與修改紀錄；備份圖單排橫向捲動；點展開內容空白處可收合。

- 最新案件卡牌：同一排統一高度（依最高者），下排靠底對齊；展開中的卡牌不參與。

- 卡牌展開改為一次只展開一張。

- 音樂框：點歌名第一下播放，第二下才開連結。

- 新增需求/寫信頁：上方綠底收合成只剩客戶別列，並回到頂端。

- 新增需求：專案負責人固定為登入者本人（唯讀），管理者/Machi/設計部人員可自行填寫。

- 回到首頁時展開頭像列（清除捲動收合狀態）並回到頂端。

- 回首頁：綠底收成只剩下拉列，畫面停在「最新案件列表」標題。

- 捲動/回首頁收合後的綠底與固定下拉列同高，不再出現兩層綠底。

- 2026-10-04: Mobile heat/lag fix: hidden avatar bridge iframe no longer redraws the pixel-office scene at 60fps (only when story viewer is open); avatar refresh 10s and paused when tab hidden; backdrop blur off on touch devices. app.js v=126, bridge v=13.

- 2026-10-04: Card expand shows 項目細節 row: designers get "＋ 新增項目細節" (未執行) / "編輯" (other statuses) using the existing details popover.

- 2026-10-04: Home avatars cached in localStorage (v5PixAvCache) so the last pixel-office heads show immediately on load.

- 2026-10-04: Health check: background timers skip while tab hidden (rail, office state), office state re-renders only when changed, db poll 6s->8s.

- 2026-10-04: Reply/modification/plain reply now apply the default 信件範本 from personal settings (settings loaded first if needed).

- 2026-10-04: HOTFIX: v5PixAvCache regex had an unescaped slash that broke the whole page script (site would not load data); fixed.

- 2026-10-04: Mail send: plain reply on 執行中 -> 過稿中 (designer reply already did); modification reply -> 修改中 (backend + client fallback). Scheduled sends do not change status.

- 2026-10-04: Plain reply on 修改中 also -> 過稿中.

- 2026-10-04: Plain reply from 修改中 now marks the latest unconfirmed modification round as done (setConfirm) before moving to 過稿中.

- 2026-10-04: Story badge (avatar top-right) restyled: solid green bubble with white outline, red when unread, yellow dot; stronger shadow.

- 2026-10-04: Unread story badge now bright green with gentle pulse (no red).

- 2026-10-04: Home bubbles/music/story badges now filled from the home page own pixelOfficeState (mergeOfficeIntoAvatars) instead of waiting for the hidden bridge iframe.

- 2026-10-04: Avatar bridge (avatars=1) no longer downloads the 4MB database_archive.json (ensureLevels skipped). app.js v=127, bridge v=14.

- 2026-10-04: CI fix: designer-panel-embed test regex for ensureLevels allows the avatars-mode guard. Workflow: compare failing tests vs last green commit before pushing.

- 2026-10-04: Pixel office speed: non-embed (edit/clean) canvas scale cap 3->2 and redraw throttled to ~30fps when idle. app.js v=128; host iframes embed v=63, clean v=66, bridge v=15.

- 2026-10-04: Story badge: white bubble, green outline, green dots; unread keeps yellow dot (no pulse/colour change).

- 2026-10-04: Story badge: removed green outline (white bubble + green dots, shadow only).

- 2026-10-04: Avatar hover card no longer shows the 已完成 count.

- 2026-10-04: Hover card counts grid 5 -> 4 columns after removing 已完成.

- 2026-10-04: Audit log (worker): new worker/src/audit.ts + github-store append; mutate() diffs cases/permissions into 狀態變更/欄位修改/案件新增·刪除/權限變更; logins, login failures and mail sends logged; queue in DO storage, flushed by cron to backend/data/audit-log.json (batched >=50 entries or >=5 min); admin action listAuditLog; test workflow ignores audit-log.json. Needs `wrangler deploy` to go live.

- 2026-10-04: json_database_admin.html: new 稽核 > 操作紀錄 sidebar view (listAuditLog; type filter, search, newest first, 500 rows shown).

- 2026-10-04: Modification record from reply strips the leading "Hi 名字" greeting (stripGreeting) and stores only the body.

- 2026-10-04: Settings: designers see the pixel-office avatar in 個人設定; Worker saveUserSettings now ignores avatar/displayName from non-admin designer accounts. Worker redeployed.

- 2026-10-04: Home designer avatars ordered by 設計列表 輪值 (rotation, 平面 before 影音 on ties): Anna, Noise, Amber, Machi, Leona; applyDesignerOrder() re-sorts after db load.

- 2026-10-04: Universe page: loading overlay (spinner + 正在進入凱曜多元宇宙) over the iframe until the pixel office is ready (max 10s).

- 2026-10-04: Logged-out users no longer see 編輯/發信/回信 buttons in cards or list (mail+actions cells empty, list columns hidden).

- 2026-10-04: 補充資料 in card/detail only for 設計部/企劃部/admin, the case 專案負責人 and members of the owner group (canSeeSupp). UI-only: db.json stays public.

- 2026-10-04: 作品牆: left-rail button, Pinterest-style masonry (random order, lazy 36/page, designer filter, shuffle), click opens modal with case details + 查看案件; images from 修改統計表 圖片連結 (lh3 googleusercontent, image files only).

- 2026-10-04: 作品牆 placeholder aspect-ratio 4/5 so columns balance before images load.

- 2026-10-04: 用餐中 (lunch) status icon in avatar +10% (66% -> 72.6%).

- 2026-10-04: lunch status icon nudged 5% right.

- 2026-10-04: lunch status icon nudged another 5px right.

- 2026-10-04: Realtime push: Worker DO accepts WebSocket at /ws (hibernation API, ping auto-response), broadcasts {type:pixel,v} when pixel-office version changes (after pixelOffice* actions and every cron minute); front-end reconnects with backoff and reloads office state on push; fallback poll 60s -> 5min while connected. Worker redeployed.

- 2026-10-04: lunch icon moved 5px back left (net 5% right of centre).

- 2026-10-04: Case data push: Worker action publicDatabase (db.json content from the DO snapshot, supports since=revision) + WebSocket {type:db,rev} after every committed write; front-end loadDatabase(background,viaWorker) fetches from the Worker on push and falls back to db.json; GitHub Pages poll slowed to ~24s while push is connected.

- 2026-10-04: Pixel office app (embed/clean/avatars bridge) now also uses the WebSocket push: syncNow() on {type:pixel}; polling falls back to 60s while connected (3s otherwise). app.js v=129, iframes embed v=64, clean v=67, bridge v=16.

- 2026-10-04: Universe opens directly in edit mode for designer/admin accounts (openUniverse sets uniEdit=canEditUniverse()); others still view-only.

- 2026-10-04: Removed the 編輯/完成編輯 toggle button from the universe page (designers always open in edit mode).

- 2026-10-04: 專案頁狀態欄可拖曳排序（設計師）；順序存 localStorage v5ColOrder 與帳號設定新欄位「專案欄位順序」(schema + settingsResponse.columnOrder + updateSettingsRow). Worker redeployed.

- 2026-10-04: afterDesignerSend now moves the case to 過稿中 first (parallel with image backup/confirm); 您的案件進度 page has a search box (編號/客戶/專案/設計師/日期).

- 2026-10-04: Card: top-right now a coloured status pill (lt-status); 發信/回信/串接/編輯/刪除 buttons moved under 項目細節 in the expanded card with Chinese labels (cardActsHtml).

- 2026-10-04: Case detail page: removed top-right 編輯案件 button; bottom-left 回信/編輯/刪除 buttons enlarged to the same size (36px, 14px font).

- 2026-10-04: Case detail page: 回信/編輯/刪除 buttons moved from bottom-left to the top-right (where 編輯案件 was, same 36px size); 編輯案件 button removed.

- 2026-10-04: Dark mode: rail toggle button (themeBtn) with localStorage + account sync (深淺模式); dark tweaks for access-denied gate, list timeline header, issue selects, wall placeholders. Existing html[data-theme=dark] stylesheet reused.

- 2026-10-04: Dark mode: darker hero/stick band/prompt/avatar frames, status pills via --st-* vars, dark 回信/編輯/刪除 buttons, dark cell-pop popovers.

- 2026-10-04: Mail/signature editor colour palette restored to the old Gmail-style 64-colour grid with separate 背景顏色 (hiliteColor) and 文字顏色 groups; colour application splits around contenteditable=false blocks like the legacy site.

- 2026-10-08: 記事本: left-rail button (設計部/管理者), Worker action getNotebook reads the 設計部資源 Google Sheet (2 tabs) server-side after auth, 60s cache; page renders tabs as grids, 密碼 cells masked with eye/copy. Sheet is NOT copied into the repo. Worker redeployed.

- 2026-10-08: 記事本 redesigned: card UI, add/edit/delete/reorder, search, categories; data now lives in the Worker DO (notebook_items, one-time import from the old Google Sheet, no sheet link). Actions getNotebook/saveNotebookItem/deleteNotebookItem/moveNotebookItem (designer/admin only); audit logs card title+action only, never values. Worker redeployed.

- 2026-10-08: 記事本: category tabs drag-reorder (shared, saved via saveNotebookCategoryOrder in the DO), cards fixed to 3 columns (2 <=1100px, 1 <=720px), titles single line with ellipsis + tooltip, tools overlay on hover. Worker redeployed.

- 2026-10-08: 行事曆: 值日生輪值（Leona→Anna→Machi→Noise→Amber 循環，2026/10=Leona）: banner with this month duty + next 5 months, tags on the 2nd/4th Wednesday, detail block, and a 1st-of-month reminder modal for the duty person (reminds to schedule 【設計部雙週會】N月上/下_案例分享, Wed 14:00-15:00, BOOKING room H, TAG six people). Reminder only; no calendar events are created automatically.

- 2026-10-09: 值日生自動預約: Worker duty.ts + dutyBook (uses the duty person own Google connection to create the 2nd/4th Wednesday 14:00-15:00 meetings on their primary calendar, inviting room H meetingroomh.emc@gmail.com + six people, dedupe by title, room decline check); actions getDutyBooking/bookDutyMeetings; cron runDutyBooking (1st-3rd, 09:00+, retry every 30 min); requires calendar.events write scope (incremental consent via startGmailConnect(true)). UI: booking status in calendar duty bar + reminder modal, manual 立即預約 button. Worker redeployed.

- 2026-10-09: Duty text changed to "14:00–15:00・會議室 H・ Eric、Machi、Anna、Noise、Amber、Leona".

- 2026-10-09: 值日生手動替換: Worker dutyOverrides in DO storage (actions getDutyOverrides/saveDutyOverride, allowed for the current duty person or admin, audited), front-end dutyWho() uses overrides; swap row in the calendar duty bar (替換/恢復輪值); swapped-in person gets the reminder once; cron/booking use the effective duty person. Worker redeployed.

- 2026-10-09: Duty swap can also be undone by the original rotation person.

- 2026-10-09: Both bi-weekly meetings get a description (會議摘要: 1 摘要工作指標(量體/事件) 2 作品案例討論 3 提案討論 4 週會回饋): in the auto-created Google event and shown in the calendar duty bar/detail. Worker redeployed.

- 2026-10-09: Calendar page no longer shows the meeting agenda (kept in the Google event description only).
- 2026-10-10 行事曆值日生：移除下拉選單，輪值小膠囊移到標題下，點人名直接替換本月值日生
- 2026-10-10 新增「專案分配」頁（左側欄「分配」）：客戶別分配表，依設計師／依客戶檢視、搜尋、新增編輯刪除；資料首次從 Google 試算表匯入，存在 Worker 資料庫（getAssignments/saveAssignment/deleteAssignment）；換負責人寫入操作紀錄
- 2026-10-10 專案分配頁改成矩陣表：客戶別 × 專案負責人／組別 × 各設計師每月維運；負責人取自系統客戶別設定；移除外發；社群歸為「社群貼文」
- 2026-10-10 專案分配：暱稱對照 David→廖秦葦、Allen→李明庭；移除（試算表）字樣；格子加編輯／刪除鈕
- 2026-10-10 專案分配：客戶別列可編輯／刪除；格子只顯示●負責並縮窄；負責人欄變窄
- 2026-10-10 專案分配：表格滿版等寬、單行等高、客戶別字母排序、搜尋框比照系統
- 2026-10-10 專案分配：客戶別／專案負責人與組別改為手動選擇對應系統；移除「系統無此客戶別」
- 2026-10-10 手機省電：金句輪播在背景分頁暫停、觸控裝置放慢；右側欄 10s→30s；WebSocket 心跳背景不送；觸控裝置關閉跑馬燈動畫
- 2026-10-10 專案分配：客戶別列「刪除」改為可從表中移除（含系統客戶別，只隱藏不刪系統設定）
- 2026-10-10 重新整理後停留在原本頁面（專案、行事曆、分配、記事本、作品牆、問題回報；以分頁為單位記住）
- 2026-10-10 重新整理後多元宇宙也停在原頁
- 2026-10-10 首頁頭像快速展開卡加入「工作負載」：進行中案件加權加總 vs 設計部平均，標示空檔/輕鬆/適中/偏高/滿載
- 2026-10-11 工作負載：平面組與影音組（Noise）分開比較；影音組只有一人，用固定參考值（加權≤6輕鬆、≤14適中、≤22偏高、其上滿載）
- 2026-10-11 專案分配：欄位標題顯示各設計師目前負載，並提示新進平面案建議先找負載最低者
- 2026-10-11 設定頁新增「系統通知」開關：新案／修改需求／回信時，分頁在背景會跳瀏覽器系統通知
- 2026-10-11 後台新增「權限總覽」：每個帳號實際生效的頁面／功能權限矩陣（Worker action listPermissionOverview，限 database.manage）
- 2026-10-11 效能：index.html 的樣式與程式拆成 site.css / site.js（帶內容雜湊版本，可被瀏覽器快取，回訪不再重抓約 175KB）；commit 前自動更新版本（.git/hooks/pre-commit + tools/stamp.cjs）；測試改讀三檔合併（backend/test/site-source.mjs）。若在別台電腦改 site.js/site.css，請先執行 node tools/stamp.cjs 再 commit
- 2026-10-11 首頁：頭像點擊在觸控裝置第二下進多元宇宙、名片加「進入多元宇宙」按鈕；最新列表／專案列表捲到底自動載入更多
- 2026-10-11 專案分配：長客戶別名稱不再把編輯／刪除鈕擠出欄位
- 2026-10-11 新增瀏覽器煙霧測試（tests/smoke/smoke.mjs，puppeteer-core + 本機 Chrome，假後端資料）：首頁/專案/行事曆/專案分配/記事本/作品牆；npm run smoke；CI 與本機 pre-push 都會跑
- 2026-10-11 安全：記事本欄位改以 AES-GCM 加密存放（Worker Secret NOTEBOOK_KEY；金鑰備份在本機 C:\Users\pcc10\.emc-notebook-key.txt，請另存密碼管理器）；每週自動把 DO 內資料（記事本、專案分配、值日替換）加密備份到 backend/data/do-backup.enc.json；後台 action backupNow / restoreBackup（restore 需 confirm:true）
- 2026-10-11 後台新增「備份與還原」頁：立即備份、從最近一次備份還原（需輸入「還原」確認）
- 2026-10-11 專案分配手機版：改成卡片清單（客戶別＋負責人＋設計師膠囊，可編輯／刪除／分配）
- 2026-10-11 專案分配：修改負責設計師會同步寫回系統客戶別設定的「設計負責人」（修正欣格家居這類來自系統設定的設計師改不掉）
- 2026-10-11 像素辦公室：行事曆讀不到某人且他的「休假／會議」是行事曆設的超過 12 小時時，自動交還給電腦判斷（修正休假狀態卡住）
- 2026-10-11 後台新增「狀態來源診斷」：每位設計師目前狀態、設定來源（行事曆／人資假單／手動）、最近一次行事曆同步判斷、人資假單時段、電腦心跳（Worker action pixelOfficeDiagnose，限 database.manage，不含事件標題）
- 2026-10-11 資料庫後台：移除「備份至雲端試算表」按鈕與函式
- 2026-10-11 資料庫後台：清除「備份至試算表」相關參數 spreadsheetBackupOptions
- 2026-10-11 資料庫後台手機版：統計卡縮成一排三格、工具頁（操作紀錄/權限總覽/備份/診斷）隱藏統計卡與匯入/新增鈕、側邊按鈕縮小、說明框排版修正
- 2026-10-11 像素辦公室：假日（含國定假日）沒心跳超過 5 分鐘一律顯示下班（含手動點的在座、從沒心跳的人）
- 2026-10-11 首頁綠底漸層可編輯：hero 右上「編輯背景」→ 6 組預設配色＋自訂三色（中心／中間／邊緣），記在本機與帳號（設定表新欄位「首頁背景」，Worker settings.heroBg）；深色模式不套用；煙霧測試加入編輯器開啟／套用／取消檢查
- 2026-10-11 首頁背景加入節慶主題：萬聖節（黑紫＋蜘蛛網／南瓜／蝙蝠／吊蜘蛛）、聖誕節（紅＋飄雪／雪人／聖誕樹）、新年（紅金＋燈籠／花紋）、情人節（粉＋愛心）；裝飾為 assets/festival/*.svg，手機靜態、只有電腦版聖誕飄雪會動；Worker 首頁背景欄位允許第 4 段節慶代碼
- 2026-10-11 首頁背景改為全站共用：依節慶日期自動切換（萬聖節10/1–11/1、聖誕12/1–12/26、新年農曆年前後約兩週、情人節2/7–2/14），也可固定一組；只有管理者與 Machi 看得到「編輯背景」並能儲存（Worker getHeroConfig 公開、saveHeroConfig 限 database.manage）；移除先前個人帳號版的背景設定
- 2026-10-11 萬聖節主題改為「鬼魅綠」（配色參考 bedimcode/responsive-halloween-website：橄欖綠→卡其漸層＋橘色重點；圖案自繪：月亮蝙蝠、幽靈、女巫帽、發亮南瓜、冒泡大鍋），原黑紫版保留為「萬聖節·黑夜」（固定主題可選）
- 2026-10-11 首頁節慶背景只保留一週：萬聖節10/25–10/31、聖誕12/19–12/25、新年除夕到初五、情人節2/8–2/14
- 2026-10-11 萬聖節（鬼魅綠）改用 Microsoft Fluent Emoji 3D（MIT 授權；assets/festival/fluent/，含授權檔）：滿月、蝙蝠、蜘蛛網、蜘蛛、幽靈、南瓜燈、糖果，配色維持橄欖綠→卡其漸層；移除自繪的 hw-*.svg
- 2026-10-11 編輯背景：「自動依日期」與「手動指定主題」改成兩個明確選項（手動立刻生效、不看日期）；煙霧測試加入手動選聖誕預覽與取消還原
- 2026-10-11 萬聖節（鬼魅綠）改用使用者提供的 3D 圖片（assets/festival/hw3d/，已壓成 webp 約 120KB）：月亮蝙蝠、幽靈、女巫帽、吊蜘蛛（擺動）、南瓜、鬼屋、糖果、發光南瓜；電腦版有漂浮／擺動／發光／薄霧動畫與滑鼠視差（transform/opacity，省電），手機靜態且只留 4 個；移除先前下載的 Fluent Emoji 檔案
- 2026-10-11 移除黑色版萬聖節（halloweennight）及其自繪圖檔
- 2026-10-11 聖誕／新年／情人節改用 Microsoft Fluent Emoji 3D（MIT，assets/festival/fluent3d/ 共 17 張 webp 約 120KB，含授權檔），資料驅動場景（HX_SCENES）：聖誕＝樹／雪人／禮物／鈴鐺擺動／旋轉雪花；新年＝四盞擺動燈籠／紅包／錢袋／鞭炮／金幣；情人節＝愛心／箭／情書／巧克力／玫瑰／小熊／上升愛心；電腦版有動畫與視差，手機靜態精簡；移除舊自繪 SVG
- 2026-10-11 新增端午節（綠色：龍／龍臉／粽子／龍舟／鼓／艾草擺動）與中秋節（深藍夜空：滿月／玉兔／月餅／茶具／燈籠／梨／閃爍星星），Fluent Emoji 3D（MIT）21 張 webp 約 140KB；日期內建 2026–2035，各保留一週（節日前 5 天到後 1 天）
- 2026-10-11 情人節移除白色愛心浮水印（保留 3D 圖案）

## 2026-10-11 節慶場景加強前後層次
- 聖誕／新年／端午／中秋／情人節各加「遠景」（小、淡、微模糊、低視差）與「近景」（超大、陰影重、高視差）物件，大小與前後層次更明顯。

## 2026-10-11 萬聖節加遠景／近景
- 萬聖節場景加小而淡的遠景（小鬼、糖果、蜘蛛、南瓜、帽子）與超大近景（南瓜、鬼），手機隱藏遠景與大鬼。

## 2026-10-13 修正：18:00 後沒心跳仍掛廁所
- pixelOfficeApplyOffline 的「廁所保留 1 小時」判斷繞過了 18:00 規則，已移除，統一交給 pixelOfficeOfflineStatus：18:00 後沒心跳直接下班。

## 2026-10-13 像素辦公室：下排「加班中」標籤移離臉部
- 下排座位的加班中標籤原本壓在人物臉上，往下移到胸口位置（drawOvertimeBadge）。

## 2026-10-13 像素辦公室：音樂與對話合併成同位置分頁，對話加清除鈕
- 音樂分享與「想說的話」合併為「音樂與對話」一區，頁籤切換；環形選單也合併成一個圖示。
- 想說的話加「清除」鈕（清空並移除人物上方對話）。

## 2026-10-13 像素辦公室：泡泡框輪流顯示（更正上一則）
- 還原「音樂與對話」合併頁籤；改成同時有音樂跑馬燈與對話時，兩個泡泡放同一位置、每 6 秒輪流顯示。想說的話保留「清除」鈕。

## 2026-10-13 像素辦公室：名牌改成「名字 (狀態)」小膠囊
- 移除人名牌與桌面上的狀態文字膠囊／加班標籤，改成每人一個「Machi (加班中)」小膠囊（在座也顯示）。狀態圖示保留。

- 在座時膠囊只顯示名字。

- 小膠囊位置：上排在座壓在電腦中間、不在座（開會／廁所…）放圖示上方；下排放桌子下緣；字級縮小。

- 下排座位：椅子改回背面圖並畫在人物上層。

- 下排在座：膠囊移到頭頂上方；椅子改回正面圖並在人物下層；膠囊字型回到 13px/高 22/半徑 11，並依狀態上色。

- 下排在座膠囊再往上移，確實放在頭頂上方。

- 多元宇宙 iframe 網址加 5 分鐘時間戳，避免 Ctrl+F5 刷不到新版像素辦公室（iframe 會吃舊快取）。

- 下排膠囊改為固定在座位上（不再隨人物走動飄移）。
- 2026-10-16: 短網址 restored in the left rail (短網址): new table 短連結 (短碼/原始網址/名稱/建立者帳號/建立者/建立時間/更新時間); Worker actions listShortLinks/createShortLink/updateShortLink/deleteShortLink/resolveShortLink + GET /<code> redirect; codes are custom or auto 6 chars, English+digits 3-32, case-insensitive unique, reserved words blocked; any logged-in account can create, owner/管理者 can edit/rename/re-target/delete; 404.html resolves via API (no static index). Worker redeployed.
- 2026-10-16: 短網址 v2: links now point at the Worker (`https://machi-design-api.machi-chen.workers.dev/<code>`) which answers a real 302 (no interstitial, Cache-Control no-store); click counts live in DO SQLite table short_link_clicks (moved on rename, cleared on delete); new 專案 column for project categories + project filter in the list; 404.html redirects short codes silently. Worker redeployed.
- 2026-10-16: 短網址 base kept as https://emctaipeiart.github.io/<code> (404.html resolves via Worker API with count:true; page stays hidden until it fails, so no interstitial).

- 2026-10-16: 重新設計短網址頁面：建立／編輯改用專案分類下拉與新增分類欄位，重繪保留分類與草稿；統一篩選、短碼前綴、卡片、點擊數與標籤，複製／編輯／刪除採綠／藍／紅並支援深色及手機排版。node --check 通過，27 項 Node VM 功能檢查通過；npm test 252 通過、20 項僅因沙盒 listen EPERM 未通過；已更新資源戳記，瀏覽器視覺驗證受環境限制未完成。
- 2026-10-16: 短網址 v3: Worker now owns custom domain go.emc-art.com (moved from the empty emc-shortener Worker; its KV had 0 keys) so https://go.emc-art.com/<code> is a real 302 + click count, root redirects to emc-art.com; links list is private by 組別 (viewer sees own links + links whose creator's current 設定.組別 equals theirs; 管理者 sees all; redirect itself stays public). Old emc-art.com/<code> still resolved by 404.html. Worker redeployed. Tests: Gmail redirectUri in worker tests aligned to emc-art.com.
- 2026-10-16: 短網址 v4: display base is https://emc-art.com/<code> (no go.). Worker route emc-art.com/* added: single-segment known codes -> 302 + click count, everything else passes through to GitHub Pages (fail-open). Takes effect only while the emc-art.com DNS record is Proxied (orange); while DNS-only (grey) 404.html still resolves the code. go.emc-art.com kept for old links. Worker redeployed.
- 2026-10-16: 短網址 隱私分類: new column 可見範圍 (同組=default/全部/僅自己) chosen per link in create/edit forms; list visibility = owner + 管理者 always, 全部 -> every logged-in user, 同組 -> same 設定.組別 as creator, 僅自己 -> nobody else; badge on each card; redirect itself stays public. Worker redeployed.
- 2026-10-16: 短網址 批次建立: collapsible box above the list; paste up to 200 URLs (one per line, optional name before/after URL), shared 專案/可見範圍; Worker action createShortLinksBatch (one commit, per-line failures reported, failed lines stay in the box); all new short URLs auto-copied. Worker redeployed.
- 2026-10-16: 短網址 delete UX: optimistic delete (row disappears at once, restored with a toast if the write fails); per-card checkbox (own links / 管理者 all) + 全選 bar + 刪除選取; Worker action deleteShortLinks (one commit, skips links you don't own and reports them). Worker redeployed.

## 2026-10-17 手機多元宇宙：拖動畫面走路
- 手機（窄螢幕）在畫面任何位置按住拖動＝自己的人物往該方向走（浮動搖桿），鏡頭固定跟著自己，不再平移；開始走動時環形選單收起。輕點照舊選人。原本的搖桿在手機隱藏。

## 2026-10-17 手機多元宇宙改開新分頁、拖動更靈敏
- 手機（窄螢幕＋觸控）進多元宇宙改開新分頁（全螢幕），新分頁用 window.opener 向主站取登入身分；彈出視窗被擋就退回站內顯示。重新整理不再自動回站內多元宇宙。
- 拖動走路：觸發距離 10→4、停止距離 12→5、方向門檻 .38→.3，手機走路速度 210→290。

## 2026-10-17 上下班時段設定（管理者與 Machi）
- 多元宇宙頁新增「上下班設定」按鈕：可關閉整組時間規則（假日／下班／加班／沒心跳自動下班都不套用，手動狀態保留，測試用），並可設定上班開始、午休、下班、加班開始的整點。
- Worker：getPixelHours（公開讀）／savePixelHours（database.manage），設定存 DO pixelHours；測試已補。

- 全員上班：多元宇宙頁新增「全員上班」按鈕（管理者與 Machi），一次把所有設計師設成在座（晚上加班），休假／出國的人不動。Worker 動作 pixelOfficeAllWork（database.manage），測試已補。

- 修正：全員上班與時間規則衝突。按下後到台北時間當天 24:00 為止，時間規則（假日、下班、沒心跳自動下班）暫時不套用（DO pixelAllWorkUntil）。

## 2026-10-17 手機多元宇宙：縮放與畫面殘影修正
- 手機新增兩指縮放與右下角＋／－按鈕，縮放範圍鎖在 0.3～0.95（偏好存 localStorage pixelZoom）。縮放時暫停拖動走路。
- 畫面殘影：每幀整張畫布清除後再畫，鏡頭位移對齊到整數像素（避免像素圖在小數位置閃爍／殘影感）。

- 手機縮放改為只用兩指捏合（pointer events，與拖動走路同一套）、移除＋／－按鈕；還原畫面清除與鏡頭取整的改動（無法確認有效，且懷疑影響走路）。

- 手機新分頁拿不到 window.opener 時（登入身分沒傳過去，導致鏡頭不鎖人物、拖動不走路）：主站開分頁前把登入交接資料存 localStorage pixelViewerHandoff，像素辦公室讀取（10 分鐘內有效）。

## 2026-10-17 手機發熱優化
- 靜止時改為按需喚醒（無動畫時不再每幀空轉；markDirty 與按鍵會立刻喚醒）。
- 只有加班特效在動時降到約 10fps；走路／操作最多約 60fps。
- 手機畫布解析度上限 2 倍 → 1.5 倍（像素約少 44
## 2026-10-17 手機發熱優化
- 靜止時改為按需喚醒（無動畫時不再每幀空轉；markDirty 與按鍵會立刻喚醒）。
- 只有加班特效在動時降到約 10fps；走路／操作最多約 60fps。
- 手機畫布解析度上限 2 倍改為 1.5 倍（像素約少 44 趴）。

## 2026-10-17 多元宇宙預設大小還原
- 縮放（手機兩指、桌機＋／－）不再記在 localStorage，每次進入都回預設大小，並清掉舊的記憶值。
- 直接開像素辦公室網址（沒帶參數）的預設場景比例由 .78 還原為 1.2（站內多元宇宙頁維持 .78）。

## 2026-10-17 多元宇宙頁鎖定一個畫面＋滑鼠拖曳平移
- 還原前一版「iframe 長高＋外層捲動」；改成電腦版站內多元宇宙整頁鎖定在一個畫面（iframe 高度＝視窗剩餘高度，標題、右上按鈕、右下 ＋／－ 一直看得到）。
- 場景不再用滾輪捲動（攔截滾輪），改成空白處按住滑鼠拖曳平移；點人物照舊。

- 多元宇宙 iframe 大小改變時重新對到自己的座位。

- 多元宇宙頁：iframe 一路拉到視窗底（載入後多次重算高度、去掉底部留白）；點人物開圓形選單時，自動把人物捲到視窗正中央，選單不再被邊緣擠歪。

- 手機走路更順：走路時重畫上限由約 30～60fps 提高到跟螢幕更新率（最高約 120fps），鏡頭跟隨改成依時間計算（不同幀率速度一致）。靜止時仍不重畫。

- 手機多元宇宙身分掉失修正：登入交接資料有效期 10 分鐘→24 小時，且主站登入狀態下每次載入與每 20 分鐘重寫一次；手機分頁拿不到身分時 4 秒後提示。

- 電腦版新增 W／A／S／D 走路（跟方向鍵一樣，不必先點人物，會自動選自己的角色）；手機版走路速度 290→400。

## 2026-10-17 網格／列表「填寫修改」與修改紀錄標示
- 網格卡片與列表（信件欄）新增「填寫修改」按鈕：專案部／企劃部、案件專案負責人、管理者在「過稿中／修改中」的案件可直接填修改需求（沿用「填寫修改需求信」流程，記錄進修改紀錄並寄給設計師）。
- 修改紀錄標示：「日期｜李明庭（填寫）」表示填寫人，後面獨立顯示「✓ 設計師已確認修正 時間」，不再看起來像填寫人做的確認。

- 「填寫修改」放寬：所有登入且有回信權限的人都看得到（過稿中／修改中）；設計部與管理者／Machi 顯示「新增修改」，直接開修改紀錄表單、不寄信；其他人沿用「填寫修改需求信」（寄信給設計師）。

- 列表：「填寫修改／新增修改」移到「內容」欄，與編輯、刪除同一欄（原本被擠在信件欄被截掉）；列表的修改輪次（初稿／一修…）不再鎖權限，看得到案件的人都能點開查看修改紀錄（新增仍受權限控制）。

## 2026-10-17 造型：進元宇宙不再先跳舊造型、選完造型就存頭像快照
- 像素辦公室本機快取現在也還原「造型 look」，第一幀就是上次選的服裝／帽子／眼鏡，不用等伺服器狀態到了才切換。
- 選完造型（或恢復預設）0.8 秒後通知外層，外層 0.6 秒後請遊戲產生頭像快照並上傳（沿用既有 pixelOfficeAvatarSnapshot、lookKey 相同不重傳），不必等關閉多元宇宙。

- 首頁隱藏小視窗（avatars 模式）：頭像圖只在造型或音樂狀態變了才重畫，其餘沿用上次的圖（以前每 10 秒全部重畫）。

- 音樂分享泡泡寬度 190→140，左右縮短約四分之一。

- 卡片展開區的操作列不再重複放「新增修改／填寫修改」，只保留卡片右下那一顆（列表內容欄不受影響）。

## 2026-10-17 手機底部選單避開 iPhone 底部手勢＋滑動切頁
- 手機（≤720px）底部選單改為多排格狀（每排 7 個），不能橫向滑動，整排抬高並加 safe-area 底部留白（viewport 加 viewport-fit=cover）。iPhone 螢幕最底部左右滑會切換／關閉 App，原本可橫向捲動的選單一滑就誤觸。
- 手機左右滑動切換主要頁面（順序同選單）：避開輸入框、橫向可捲動區域、地圖／iframe、彈出視窗與螢幕左右邊緣 28px；html/body 加 overscroll-behavior-x:none。

- 手機底部選單改回單排可左右滑動（兩排太醜）：按鈕放大（74px 寬、約 77px 高）、整排抬高並在底部留 16px＋safe-area 空白避開 iPhone 底部手勢區。

## 2026-10-17 主畫面 App 登入修正、底部選單空白縮小
- 加到主畫面的 App（standalone）改用整頁跳轉登入 Google（彈出視窗在 iOS 會跑到另一個瀏覽環境，結果傳不回來，要重試好幾次、最後 401）；回到 index.html 時由 site.js 驗證 state 後完成登入，不再轉去 legacy.html。standalone 只顯示自己的「使用 Google 帳號登入」按鈕。
- 手機底部選單下方空白縮小（safe-area 只取 60 趴＋6px）。

- 主畫面 App 登入頁：Google 按鈕改為直接寫在頁面裡的固定按鈕（原本事後塞進容器，iOS 第一次進入會畫成破圖、重新整理才好）。

- 手機單獨開啟的多元宇宙（新分頁／主畫面 App）左上角新增「返回系統」鈕：有 opener 先 window.close，沒有（或關不掉）就回網站首頁。

## 2026-10-18 出氣擂台改在原視窗內執行
- 元宇宙頁的「出氣擂台」按鈕原本是開新分頁（a target=_blank）；改成在原視窗內嵌 vent-arena 遊戲（左側功能列保留），上方有「返回元宇宙」，iframe 高度依視窗自動調整。

## 2026-10-18 出氣擂台：預設陪練李明庭、角色圖改用即時造型快照
- 預設陪練改為李明庭（vent-arena/arena.js 的 state.target 4→7）。
- 角色全身圖改用即時造型：首頁隱藏的像素辦公室小視窗為每個人畫目前造型的全身正面圖（只在造型變了才重畫），經主站轉給出氣擂台，遊戲收到就取代內建圖；沒有快照或獨立開啟時沿用 assets 內建圖。

## 2026-10-18 出氣擂台：我的角色綁定帳號、四個新場景
- 我的角色綁定登入帳號（vent-arena 向主站要登入者名字；對應到 11 位名單就鎖定為該角色，不能改選；沒登入或不在名單內預設 Amber）。
- 場景改為 辦公室／擂台場／練舞室／垃圾場，重新繪製（漸層、燈光、道具、透視地板；新增 vent-arena/scenes.js，畫一次快取）。

## 2026-10-18 出氣擂台電腦版滿版
- 進出氣擂台時移除上方綠色列、外層標題與「返回元宇宙」按鈕、外框與陰影，遊戲滿版；保留遊戲內左上的「返回元宇宙」（內嵌時改由主站切回元宇宙頁，不會在 iframe 裡再開一份）。

## 2026-10-18 修正：出氣擂台改版沒生效（快取）
- 原因：index.html 的 site.js 版本寫成手動字串（vent-arena-20261018），stamp 工具認不得（只認十六進位雜湊），之前幾次推送都沒換版本號，瀏覽器一直用舊的 site.js。改回雜湊版本。
- vent-arena 的 css／js 加上版本參數、內嵌網址加 5 分鐘時間戳，之後更新不會被快取卡住。

## 2026-10-18 修正：首次連線（無痕）出現頭身不合的即時快照
- 原因：自訂造型清單／圖還沒載好時，隱藏小視窗就先畫全身快照，造型被當成無效而退回預設，畫出「Machi 的頭接在 Leona 身體」這種半成品，還依造型代碼被快取住。
- 修正：全身快照要等 (1) 自訂清單已回來 (2) 伺服器記的造型沒被退回預設 (3) 用到的自訂圖都載好 才畫；沒準備好就先用遊戲內建的靜態圖。

- 出氣擂台：攻擊範圍鎖住右鍵／長按選單、文字與圖片選取、拖曳、雙擊縮放與手勢（輸入框除外），手機長時間連點不會變成選取狀態。

- 修正：GitHub Pages 發布流程的觸發檔案清單漏了 vent-arena/**，只改遊戲檔案的推送不會上線（Codex 的拳頭圖示與我的「鎖住右鍵／選取」都因此沒發布）。已補上；這次推送改到流程檔本身，會觸發一次完整發布。

- 修正：出氣擂台按重新整理會跳回首頁。原因是「記住目前頁面」的清單（KEEP_VIEWS）沒有 arena；補上後重新整理會停在出氣擂台。

## 2026-10-18 出氣擂台深色模式
- 新增 vent-arena/dark.css：整頁反相＋色相轉回，畫布／角色圖／圖示再反相還原原色；arena.js 依 ?theme=dark、主站訊息（pixelOfficeTheme）或獨立開啟時的系統深色設定切換。主站內嵌時跟著網站的深淺色切換鈕（broadcastTheme 加入 arenaFrame）。

## 2026-10-18 元宇宙辦公室：設計部左側新增三組桌子群
- 設計部左側新增三組桌子群，每組 4 張（2×2、兩兩合併、先空著），與設計部／同仁桌的三個上下層對齊；只在整頁／編輯版出現（首頁小框不變）。
- 世界座標整體右移 LX=200（整頁／編輯版），伺服器仍存舊座標（讀入 +LX、送出 -LX）；本機快取版號 5→6（舊的位置快取作廢一次）。整頁預設縮放因場景變寬略小，可用右下 ＋／－ 放大。

- 出氣擂台：陪練血量區塊移除白色底框（新增 vent-arena/overrides.css）。
- 修正：即時全身快照要等伺服器狀態同步完（syncVersion>0）才畫，否則造型是空的會被當成預設（例如吳冠賢的白衣服）。

- 設計部桌子群左側桌沿拉直（含往上複製的兩組）：左端兩張桌子改用「同仁左端」的直邊素材（type 12/13、empty 14），與左側新桌子群的右端直邊對齊。

## 2026-10-18 出氣擂台：共用排行榜、未登入使用者
- 排行榜改存 Worker（ventArenaScore／ventArenaRanking，DO 儲存）：全站共用、關掉再回來還在；登入的人每種模式只留最高分，沒登入顯示「未登入使用者」；回傳前 10 名。遊戲內仍保留本機紀錄當備援。
- 排行榜與本機紀錄的名字改用登入者名字（沒登入＝未登入使用者），不再顯示預設角色名（Amber）。

- 出氣擂台預設淺色：不再跟系統深色設定；只有網站本身（主畫面）選了深色模式才變深（內嵌時由主站傳主題，單獨開啟時讀網站的深色設定）。

- 出氣擂台排行榜移除「本機」「此瀏覽器」字樣：標題「排行榜」、說明「前十名紀錄」、成績欄「最高分」。

- 出氣擂台 K.O. 大字比照狀聲詞（POW!／SUPER!!）：粗斜體、深紫粗外框、亮黃字（vent-arena/overrides.css）。

## 2026-10-18 短網址批次合併顯示
- 短網址列表：同一建立者、同一建立時間且 2 筆以上的連結（批次建立）合併成一張「批次建立 N 筆」卡片，可展開/收合、複製整包（名稱＋短網址）、編輯整包（每行「名稱 原始網址」，行數需相同）、刪除整包。

## 2026-10-18 批次卡片顯示累計點擊
- 批次合併卡片補上整包累計點擊與每筆點擊次數。

## 2026-10-18 批次卡片預設展開
- 批次合併卡片預設展開，可手動收合。

## 2026-10-18 批次建立獨立區塊
- 「建立批次短網址」改為與「建立短網址」同樣的獨立表單區塊與標題列，不再收合。

## 2026-10-18 出氣擂台頭頂腫包弧度
- 頭頂 2～3 顆腫包改依頭型弧度排列：兩側略低並向外傾斜。

## 2026-10-19 元宇宙上下班時間統一
- 企劃部、專案部的人與桌子群、沒人坐的空桌：平日 09:00–19:00 亮（空桌不再午休變灰）；19:00 之後、09:00 之前，設計師一律套用加班濾鏡。
- 後端預設時段改為 上班開始 09:00、下班 19:00、加班 19:00（午休 12–14 不變）；若曾在「上下班設定」存過自訂值則以自訂值為準。

## 2026-10-21 出氣擂台一對一對戰連線日誌
- 連線失敗原因會顯示在畫面上（沒網路、元件載入失敗、配對伺服器無回應、找不到戰場、無法直連、戰場已滿），對戰中每 2 秒心跳、7 秒沒收到訊息顯示「連線中斷」。
- 新增連線日誌：記在 localStorage `emcVentDuelLogV1`（最近 300 行）與 console，對戰視窗與結果視窗都有「複製連線日誌」按鈕（vent-arena/duel.js）。

## 2026-10-21 出氣擂台對戰改走 Worker 中繼
- 原因：使用者連線日誌顯示「已連上配對伺服器、但 WebRTC 直連 15 秒失敗」（公司／NAT 網路擋 P2P，公用 TURN 不可靠）。
- 改法：新增 Durable Object `DuelRoom`（worker/src/duel-room.ts，migration v2，路由 `/duel`），雙方都連到 Worker、由房間轉送；關閉碼 4404 找不到戰場、4409 已滿／序號重複。前台 vent-arena/duel.js 移除 PeerJS，改 WebSocket，含斷線重連（房主）、重試（對手）、心跳。
- 驗證：worker vitest 172/172（含 test/duel-room.test.ts）、tsc 通過；已部署；本機（允許的來源 127.0.0.1:8787）兩分頁走真實 Worker 完成配對、出招同步、錯誤序號提示、對方離開偵測。

## 2026-10-21 出氣擂台 Safari 一直顯示舊版（快取）
- 原因：GitHub Pages 對所有檔案回 `cache-control: max-age=600`，Safari 對 iframe 內頁與子資源（css／js）的快取較積極，且 vent-arena 的檔案版本字串是手動維護、容易忘記改。
- 修正：①`tools/stamp.cjs` 新增 vent-arena/index.html 的 css／js 內容雜湊版本（執行 `node tools/stamp.cjs` 會自動更新，不必再手動改版本字串）；②site.js 內嵌出氣擂台的網址 `&t=` 改為每次開啟用 `Date.now()`，內頁 HTML 每次都重新抓。

## 2026-10-23 修正：Machi／管理者點選其他人物後無法操作
- 10月17日加入 WASD／手機拖動走路時，會強制把選取切回自己的人物，導致點選別人後按鍵或拖動只會動自己。改為只有「目前沒有選任何人」時才自動選自己，已選別人就操作那個人。

## 2026-10-23 元宇宙：只有管理者與 Machi 能操控別人
- 其他人（設計師、企劃／專案同仁）點別人的人物會提示「你只能操控自己的人物」，不再選取；管理者與 Machi（monitor）可選任何人並操作。

## 2026-10-23 元宇宙：空位坐透明人物（未登入）
- 沒人坐的辦公桌（不含會議室、廁所、無椅的大桌）在平日 09:00–19:00 坐一個半透明人影，下班與假日跟椅子一起收掉。

## 2026-10-23 修正：空位透明人物改用「未登入」角色圖
- 空桌上的人影改用 vent-arena/assets/ghost_unknown_back.png（背面圖），坐在椅子後面，露出頭髮與肩膀。

## 2026-10-23 修正：空位人物上排改正面、補左下角白色長桌
- 上排座位的「未登入」人物改用正面圖（原本背面看起來像陰靈）；下排維持背面。左下角白色長桌補上背面人物。

## 2026-10-23 未登入人物：名牌與隨機走動
- 空位上的「未登入」人物名牌顯示「未登入」。
- 約四分之一的空位會隨機起身，走到附近空地站一會兒或再走一段後回座位，同時最多 3 位；只在上班時間、整頁／編輯版，各瀏覽器各自隨機，不同步。

## 2026-10-23 修正：走動的未登入人物比例
- 走動人物高度由 290 改為 180，與坐著的未登入人物同一比例（頭部大小一致）。

## 2026-10-23 設計師可使用「對位基準不是自己」的自訂頭像
- Amber 的新頭像在頭像生成器是照 Leona 的原頭像（headIndex 0）對位，原本被遊戲濾掉。現在設計師的自訂頭像不再限制 headIndex，穿上時改用該頭像對位時的原頭像格子排（geoIdx），本機檢查正面／側面／背面都沒有錯位。
- 修正測試：名牌測試改配合「未登入」名牌新寫法。

## 2026-10-23 行事曆會議 → 人物入座會議室 A～D
- Worker：行事曆同步讀會議的地點／標題／說明，辨識「會議室 A～D」（pixelOfficeMeetingRoomOf），只把字母寫進人物狀態 meetingRoom（不留存活動內容）；會議結束或換房間時更新／清掉。
- 設定：上下班設定視窗新增「行事曆有會議時，人物依會議室入座」開關（PixelHours.meetingRooms，預設開）。
- 畫面：狀態為開會且有 meetingRoom 的設計師，畫面上依會議室椅子（上排→下排→兩側）入座，桌位維持「開會中」標記；不寫回後端座標。沒寫會議室的維持原本開會中。

## 2026-10-24 修正：下班時左側桌子群沒有收椅子與電腦、桌面灰階
- 左側新增桌子群與左下角白色長桌，下班與假日（平日 09:00–19:00 以外）跟其他桌子一樣：桌面灰階、椅子與桌上電腦收起來。

## 2026-10-24 修正：設計部左下角空桌（Mac mini 桌）下班沒收電腦
- 沒人坐的 Mac mini 桌在下班（桌面轉灰階）時，桌上的電腦一起收掉，只留灰階桌面。

## 2026-10-24 廁所改成隔間（立體隔板）
- 男廁、女廁：馬桶各自在一格隔間裡，隔板有厚度（頂面往右上斜、側面、3 px 黑外框，與房間素材同畫法），每格右側有一片半開的門，洗手台在最後一格。取代原本平放的細長隔板。程式畫（roomDivider／roomStallDoor），沒有新增圖檔。

## 2026-10-24 廁所與玻璃隔間改斜視角、輪廓變細
- 廁所：後排兩格隔間（隔板＋前門）各一個馬桶（正面略俯視），前面兩個洗手台；程式畫、2 px 深灰藍輪廓，取代原本側面素材與 3 px 純黑線。
- 玻璃隔間（會議室 A～D、廁所）：牆頂之外加上後牆與前牆的正面（高 30），與桌椅同樣的短斜視角；輪廓由 3 px 純黑改 2 px 深灰藍；門口內不畫牆。

## 2026-10-24 廁所退回 Codex 原側面素材、等 Codex 重畫；玻璃牆線條恢復 3 px 純黑
- 使用者覺得程式畫的廁所太醜、要串 Codex 重畫：廁所先放回 v5 側面圖（暫代），需求寫在 EMC-ART-Pixel-Office/ASSET_REQUESTS.md（斜視角、3 px 純黑線、2 個馬桶各一格隔間）。
- 玻璃隔間輪廓恢復 3 px 純黑（像素遊戲感）；保留 2026-10-24 新增的後牆／前牆正面（短斜視角）。

## 2026-10-24 廁所重畫（像素斜視角）
- 新素材 assets/office-toilet-v6（程式產生的低解析像素圖放大 3 倍、3 px 黑外框）：toilet_front、sink_front、partition_v、stall_door。
- 版面：後排兩格隔間（三片隔板＋兩片前門）各一個馬桶，前面兩個洗手台；馬桶與馬桶之間完全隔開。

## 2026-10-24 廁所改版 v7：由上而下 馬桶 > 馬桶 > 洗手台，全部朝右
- 素材 assets/office-toilet-v7（取代 v6）：toilet_r、sink_r（含鏡子、龍頭、台座陰影）、stall_wall_h（有頂面、正面、端面的橫隔板）、stall_door_v；多階陰影與高光，3 px 黑外框。
- 版面：橫隔板把馬桶與馬桶、馬桶與洗手台隔開，每個馬桶隔間右端一片門，右側留走道。

## 2026-10-24 書櫃與深紅工具箱改斜視角、洗手台改成洗手檯
- 新素材 assets/office-props-v8：prop_bookshelf（大黑書櫃）、prop_shelf（窄黑書櫃）、prop_cabinet（深紅工具箱，四層抽屜），都有頂面與正面、3 px 黑外框；drawProp 改用新圖（原 Codex 側面圖保留作備援）。
- 洗手台（office-toilet-v7 的 sink_r）改成洗手檯：白色檯面＋長方形水槽＋龍頭＋下方雙門櫃＋左側鏡子，不再像馬桶。

## 2026-10-25 廁所照使用者畫的圖重做（office-toilet-v8）
- 每間廁所：由上而下 馬桶隔間、馬桶隔間、洗手台，全朝右；隔間有兩側立柱、灰色後牆、前緣橫桿，最後一格前面一片灰色前板；地面改白磁磚＋淡灰格線；洗手台在左下。素材 stall_unit、stall_band、sink_r（取代 v7）。

## 2026-10-25 廁所直接套用使用者提供的圖
- assets/office-toilet-v9.webp：裁切自使用者的示意圖（含白磁磚地面、兩格隔間、洗手台），男廁女廁共用，貼在地面層；另放兩塊看不見的擋路區（隔間組、洗手台）。取代程式畫的 v8。

## 2026-10-25 整個元宇宙地板畫上灰色格線
- 比照廁所的白磁磚：整頁（非首頁小框）地板每 64 px 一條淡灰線（rgba(120,128,136,.16)），從世界座標 0 對齊，畫在最底層，桌椅、房間、人物都在它上面。

## 2026-10-25 廁所地板格線與全場地板對齊
- 廁所圖（office-toilet-v10）把地面磁磚去掉（只留兩格隔間、洗手台與上方玻璃帶），廁所地板改由全場 64 px 灰色格線決定，線條與外面連成一片、不再對不上。

## 2026-10-25 全員上班＝正常上班狀態、可自由切換
- Worker：全員上班一律設成「在座」（原本晚上會變加班）；期間（到台北時間當天 24:00）電腦心跳也判成在座、不套加班；pixelOfficeState 的 hours 帶 allWorkUntil。手動切換狀態照常可用，時間規則（假日、下班、沒心跳自動下班）暫停到 24:00。
- 前端：收到 allWorkUntil 期間，currentTaipeiClock 視為平日中午——不套加班濾鏡、桌椅不收、不顯示下班、空位人物照常坐著。

## 2026-10-25 會議室辨識加強與診斷
- 辨識「會議室（A）」「會議室-A」「A-會議室」「A廳」，以及行事曆預約的會議室資源（attendees.resource 的 displayName）。
- 行事曆同步結果新增 rooms：每位開會中的人是哪一間，沒寫會議室顯示「(會議沒寫會議室)」，讀不到活動內容顯示「(讀不到活動詳細內容)」，方便診斷「為什麼沒入座」。

## 2026-10-25 會議室辨識：受邀者信箱 meetingroom{a-d}.emc@gmail.com
- 行事曆活動邀請的受邀者信箱是 meetingrooma～d.emc@gmail.com 就算該會議室（對方拒絕的不算），優先於文字辨識。

## 2026-10-25 會議室：其他設計師也要入座、上排坐低一點
- Worker：讀會議室行事曆（meetingrooma～d.emc@gmail.com）看現在誰被邀進哪間（讀不到就略過），補上「讀不到他的活動內容」的人；有訂會議室＝人在會議室，電腦開著也照樣入座（原本「人在電腦前就不套用會議」「心跳把會議收回在座」對有會議室的會議不再生效）。同步結果 rooms 多一欄 _roomCalendars 顯示 A～D 行事曆是否讀得到。
- 畫面：會議室上排椅子的人往下 16 px（坐太高）。

## 2026-10-25 會議室：訂了會議室的活動照行事曆頁的認定算會議
- 受邀者有 meetingroom{a-d}.emc@gmail.com 或文字寫會議室的活動，就算被設成「空閒／透明」也算會議（行事曆頁顯示的就是這些活動），再套 4 小時長度規則；沒訂會議室的透明活動（專注時間等）仍不算。

## 2026-10-25 會議室：同一場會議（iCalUID）共用會議室
- 有人的行事曆看得到會議室（受邀者信箱／資源）時，其他被邀進同一場會議（相同 iCalUID）的設計師也算同一間——有些人的行事曆讀得到活動、卻看不到受邀者名單。

## 2026-10-25 行事曆頁顯示設計師開會的會議室
- Worker designCalendar：每個行程多一個 room（A～D；依受邀者信箱 meetingroom{a-d}.emc@gmail.com、資源、地點、標題判斷，同一場會議相同 iCalUID 共用）。
- 行事曆頁：每日格子的行程後面加「〔A室〕」，點開當天明細顯示「・會議室 A」。

## 2026-10-25 修正：人物進會議室後原本的桌椅要清空、桌面灰階
- 入座會議室時 isAway 被設成「不離席」才畫得出人物，連帶讓桌位變成沒離席（藍色桌面、椅子與電腦還在）。stationAway 改看出勤狀態：人在會議室時原本的桌子仍是離席——桌面灰階、椅子與電腦清空、桌位顯示「開會中」。

## 2026-10-25 修正：散會後人物卡在會議室
- 原因：人物在會議室時畫面位置是前端依會議室排的，卻被當成真的座標寫回後端（x、y），散會後狀態雖回到在座，位置仍是會議室座位。
- 前端：在會議室裡的人不會走動、也不會把座標送回後端（pushChange 過濾 x／y／dir）。
- Worker：行事曆會議且有 meetingRoom 時，pixelOfficeUpdate 忽略 x／y／dir（舊版畫面也不會再把位置寫壞）。
- 資料：把被寫壞的 Leona、Amber、Noise、Anna 位置還原到各自座位。

## 2026-10-25 「全員上班」改成單一切換鈕（全員上班 ↔ 全員下班）
- 元宇宙頁只剩一顆鈕：標籤是「按下去會變成的狀態」。全員上班＝大家在座、畫面當平日中午；全員下班＝大家下班、桌椅收起、桌面灰階。兩種都可再手動改個別狀態；時間規則暫停到下一次切換或當天 24:00。移除確認視窗與長說明。
- Worker：pixelOfficeAllWork 帶 mode（work/off），getPixelHours 與 pixelOfficeState.hours 回傳 force；前端以 force 決定畫面時段。

## 2026-10-25 去廁所的人物走進隔間
- 狀態為「去廁所」的設計師會走進廁所隔間、站在馬桶旁朝右（女生女廁、男生男廁，各兩格；超過兩人的維持原狀）；原本的桌位維持離席（灰階、清空）。位置只在畫面排，不寫回後端（沿用會議室的 inRoom 機制）。

## 2026-10-25 電梯改成 5 樓、只往下
- 電梯樓層顯示由「▲ 08 ▼」改成「5F ▼」（程式蓋掉原圖的指示燈，像素字），名牌改「5F 電梯 ↓ 往樓下」。

## 2026-10-25 手動操控也能走進廁所隔間
- 廁所的擋路區原本把兩格隔間整塊擋住；改成只擋左側水箱柱、兩片後牆、最下面的前板與洗手台，隔間中間留空，從右側走道走進去。本機測試：從走道往左走能走進隔間，撞到水箱柱停下。

## 2026-10-25 修正：操控人物走動時畫面鎖定該人物中心
- 畫面跟隨原本只鎖「自己」的人物；管理者／Machi 選了別人操控時，畫面不跟著走、要手動滾動。新增 focusIndex()：選的人剛走動過（4 秒內）或正在按方向鍵就鎖定他，否則鎖定自己；桌機的 followOwn 與手機的 updateCamera 都改用它。本機測試：操控 Anna 往下走 2.5 秒，畫面跟著捲、人物停在視窗正中央。

## 2026-10-26 四樓像素辦公室（樣板）
- 新增 EMC-ART-Pixel-Office/dist/floor4.html／floor4.js：靜態四樓場景（沒有人物），沿用五樓圖集。左上電梯（4F ↑↓）；右側 10 人木長桌，旁邊茶水間；左側五個米白桌子群（每群上下各一排、每排四張，共八張）；右側大會議室 H（玻璃、上下兩個出口、投影機往右、六張白桌排成「C」一桌兩椅）；桌子群下方會議室 F、G（同 B、C）；右側兩間大玻璃屋各六張桌椅。
- 元宇宙頁工具列新增「四樓／回五樓」按鈕切換（state.uniFloor）。

## 2026-10-26 四樓調整與電梯過場
- 四樓：桌子大小比照五樓（頁面縮放與五樓一致，過寬就橫向捲動）；電梯右側放男廁、女廁（同五樓的廁所圖與玻璃屋）；木長桌改放右邊，茶水間在它旁邊；桌子群與右側房間整體下移。四樓的電梯點一下回五樓。
- 電梯過場：五樓被操控的人物走到電梯門前朝上走，會通知外層（postMessage pixelOfficeFloor），元宇宙頁播放電梯門關上＋「4F」樓層顯示＋門打開的過場，並切到四樓；「四樓／回五樓」按鈕也走同一個過場（floorTransition，.uni-elev-fx）。單獨開像素辦公室時直接換頁到 floor4.html。

## 2026-10-26 四樓可走動、縮放比照五樓
- 四樓縮放固定比照五樓桌機（0.78；手機 0.5），不再依視窗寬度放大到走不動。
- 人物跟著下四樓：五樓人物走進電梯時帶上名字（pixelOfficeFloor.name），外層把該人物的「全身正面快照」（state.pixBodies）傳進四樓（floor4Hero），四樓用 WASD／方向鍵／手機拖動走路，撞牆與家具（blocks）停下、畫面跟著人物；走回電梯門前往上走回五樓。人物位置只在四樓本機，不同步。

## 2026-10-26 四樓改成跟五樓同一份遊戲（?floor=4）
- 先前四樓是獨立的簡易頁面（人物是靜態圖、沒有功能鍵、不會側身）。改成開同一份 app.js，加 ?floor=4&hero=人名：場景由 floor4.js（只負責地板、電梯、廁所、木長桌、茶水間、桌子群、會議室、玻璃屋與擋路方塊）提供，人物、資料卡、功能鍵（圓形選單）、走路側身、狀態心情對話、跟隨鏡頭全部沿用五樓。
- 四樓只顯示走下來的那位人物（其他人 f4hide）；位置只在本機、不寫回後端；縮放比照五樓 cs=.78，過寬時橫向捲動；走到四樓電梯門前往上走回五樓（pixelOfficeFloor floor=5）。
- 刪掉 floor4.html。

## 2026-10-26 修正測試：drawOffice 前面多了四樓分支

## 2026-10-26 四樓規格全面比照五樓
- 縮放：四樓套用跟五樓完全同一個算法（min(min(cs, 寬度×.96/場景寬)×＋－縮放, 寬度×.96/場景寬)，場景寬含同仁桌＝2250），同一個視窗寬度下地板格子（64 px）與桌椅大小與五樓一致（先前四樓固定 .78，五樓實際被視窗寬度限制在較小的值，所以格子不同）。
- 位置／間距沿用五樓數字：電梯 x＝TX0(245)、電梯與廁所下緣對齊（五樓電梯下緣＝廁所下緣）、電梯→男廁走廊 110（CORR）、男女廁寬 346×高 438、廁所→長桌走廊 110 且長桌位置＝五樓會議室 A 桌子位置；桌子群左緣 78、離廁所下緣 136、群距 497（GPV）、上排椅頭在桌上緣上方 67、下排椅頭在下排桌上緣下方 72；最後一群到會議室 F 的走廊 114；F、G 在 x=60；右側玻璃屋與小會議室間隔 92。

## 2026-10-26 四樓配置調整（一格＝地板一格 64 px）
- 木長桌往左 2 格、往下 2 格；茶水間搬到木長桌上方置中。
- 第一排（電梯、廁所、長桌）與下方桌子群、會議室的走道再拉開 2 格；桌子群間隔縮小 1 格（群距 497→433）。
- 會議室 H 往右 2 格、往下 1 格。
- 兩間玻璃辦公室搬到會議室 H 下方（上下兩間），每間改成上排 4 桌＋下排 4 桌共八個位置。

## 2026-10-26 四樓再調整
- 右下兩間玻璃辦公室：桌椅拆成「四張一個單位」、上下兩個座位群（各一排四張桌＋椅子）；拿掉「玻璃辦公室 1／2」文字。
- 會議室 F、G 再往右 1 格。
- 廁所下方走廊與辦公室（桌子群）之間再少 1 格（原本拉開 2 格，現為 1 格），下方各房間跟著上移。

## 2026-10-26 四樓玻璃辦公室改 2×2 群、窄長向下延伸
- 照使用者畫的圖：每間玻璃辦公室把左側兩張桌子移到右側兩張下方合併成 2×2（上排 2＋下排 2、椅子在最外側）為一個單位，上下共兩個桌子群；房間縮窄（寬 568）並向下延伸，兩間在會議室 H 下方左右並排（門：第一間上＋左、第二間上＋右）。
- 茶水間與木長桌再隔開一格（64 px）。

## 2026-10-26 四樓重新整理後停留在四樓
- 元宇宙頁換樓層時把樓層與下樓的人物記在 sessionStorage（uniFloor、uniHero），重新整理或從出氣擂台回來都回到原本的樓層。四樓遊戲內也記人物位置（f4pos，約每 0.8 秒存一次），重新整理後回到離開時的位置；搭電梯換樓層時清掉，從電梯口重新出發。

## 2026-10-26 會議室 H 向右延伸
- 會議室 H 寬度由 798 延伸到 1196，右緣與下方兩間玻璃辦公室（各 568、間隔 60）的右緣切齊；桌椅位置不變，上下出口仍在房間正中間。

## 2026-10-26 修正：四樓出現「找不到這個頁面」
- 原因：renderUniversePage 重畫元宇宙頁（例如重新整理後停留在四樓）時，iframe 還在用舊的 floor4.html 網址，而那個檔案已刪除。改成一律走 uniFrameSrc()（?floor=4）。另外補一個 floor4.html 轉址檔，給還快取舊版 site.js 的使用者。

## 2026-10-26 四樓：會議室 H 桌椅、廁所、木長桌、茶水間向右靠齊
- 會議室 H 的 C 形桌椅與投影機靠房間右側（右邊留 130）；男女廁、木長桌、茶水間（電梯除外）整組往右 398（＝H 變寬的量），彼此間距不變。

## 2026-10-26 三位同仁座位搬到四樓、四樓空位坐「未登入」
- 黎子瑄、余采馨、鄭筱舢的座位改到四樓左側由上而下第四桌群（STAFF_F4）：座位編號 1～4＝上排由左到右、5～8＝下排由左到右；黎子瑄 8 號、余采馨 6 號、鄭筱舢 7 號。五樓不再顯示他們，原座位空出來（跟其他空位一樣坐「未登入」人物）。
- 四樓桌椅改成與人物一起依深度排序的動態圖層（人坐在桌後、椅前）；四樓桌位名牌沿用五樓。
- 四樓其餘空座位比照五樓：上班時間坐「未登入」透明人物並有「未登入」名牌（不會走動）。

## 2026-10-26 四樓：會議室 F、G 搬到玻璃辦公室下方；桌子群走道加半格
- 會議室 F、G 左右並排放在兩間玻璃辦公室正下方（左緣各自對齊）；左側桌子群之間的走道再拉開半格（32 px，群距 465），玻璃辦公室內的兩個座位群跟著同一個群距。場景高度由 4600 縮到 3500（下方不再留一大片空白）。

## 2026-10-26 四樓三位同仁轉身向前
- 黎子瑄、余采馨、鄭筱舢在四樓座位上改成面向畫面（STAFF_F4.face＝down），不再背對。

## 2026-10-26 四樓：拿掉木長桌文字、會議室 H 上方出口改左側、會議室 G 出口改左側

## 2026-10-26 修正：四樓第一桌群出現廖秦葦、李明庭名牌
- 原因：applyStaff 照五樓同仁座位表把名字寫到 stations 的同位置，四樓因為 stations 裡放了空位，名字寫到四樓第一桌群的空位上。四樓不再用五樓座位表命名桌位，這兩個座位恢復「未登入」人物。

## 2026-10-26 四樓會議室 H 投影機移到桌子群右側、機身朝右

## 2026-10-26 會議室辨識擴到 A～H
- 四樓有會議室 F、G、H：行事曆辨識（受邀者信箱 meetingroom{a-h}.emc@gmail.com、地點／標題／說明的「會議室 X」）由 A～D 擴到 A～H，行事曆頁會顯示 F、G、H。五樓人物入座仍只處理 A～D（四樓房間沒有對應的五樓座位）。

## 2026-10-26 行事曆會議在會議室 F、G、H：人物自動進四樓會議室
- 後端已辨識 A～H（見上一筆）。前端 syncF4Meetings：狀態是開會、meetingRoom 為 F／G／H 的人（設計師或同仁，本人除外）在四樓出現並坐進該會議室的椅子（座位順序：上排→下排→兩側，F、G 各 4 位、H 12 位），散會就消失；五樓這時本來就是離席（桌面灰階、座位清空）。四樓桌子群裡的同仁（黎子瑄等）開會時不再坐在原位。
- 四樓桌、椅、電梯、標籤、小物都改成與人物一起依深度排序的圖層（人坐在桌後、下半身被桌子擋住）；地板格線、玻璃牆、廁所圖維持固定背景。

## 2026-10-26 行事曆同步在「全員上班／下班」強制期間不受 08–22 點限制
- 半夜（例如凌晨 3 點）按了全員上班後測試行事曆會議，原本同步因為不在 08–22 點被略過（skipped: off-hours），人物不會變開會中。強制期間改為照常每分鐘同步。

## 2026-10-26 手機版選單：四樓、全員上班／下班、上下班設定
- 手機單獨開啟的元宇宙（新分頁／主畫面 App）沒有外層工具列，所以左上「返回系統」旁多一顆「☰ 選單」：「四樓／回五樓」、（管理者與 Machi）「全員上班／下班（切換）」與「上下班設定」（含會議室入座開關）。用 storyIdentity.token 當 editorToken 呼叫同一組後端動作。

## 2026-10-27 元宇宙頂部「出氣擂台」改為「小遊戲」
- 主站元宇宙頁上方按鈕「出氣擂台」改成「小遊戲」：點了會通知像素辦公室 iframe（`pixelOfficeMiniGames`）載入並開啟小遊戲選單；像素辦公室畫面內下方兩顆彩色按鈕（出氣擂台 ↗、小遊戲）移除。
- 選單內容：所有人只看到「出氣擂台」（點了通知主站切到出氣擂台頁，`pixelOfficeOpenArena`）；其餘測試中的遊戲只有管理者與 Machi（`storyIdentity.monitor`）看得到。
- 先前「管理者／Machi 不帶 ?minigames=1 自動開入口」的做法改為上述選單機制。

## 2026-10-27 載入畫面金句
- 刪除「色彩學教了四年，最後還是改成老闆喜歡的藍。」，新增 22 句同類型的設計師日常金句（index.html、legacy.html 兩份清單同步）。

## 2026-10-27 小遊戲暱稱
- 已登入帳號的人進小遊戲選單與連線躲貓貓大廳，直接使用帳號名字（隱藏暱稱輸入框）；未登入者保留暱稱輸入。

## 2026-10-27 辦公室躲貓貓縮小場地
- 場地改成只用辦公室下半部一塊（會議室 B、C、茶水間與走道，約 1190×1000，原本整層 2370×3260）：hideseek-sim 的 MAP 加 view/bounds 裁切（家具、遮蔽區域、遮擋圖層、出生點只留範圍內的），畫面與小地圖只畫這一塊。單機與連線版（worker/hide-room 共用同一份 sim，已重新部署）一起縮小。

## 2026-10-27 躲貓貓場地再縮小並補家具
- 場地縮成約 1100×980；走道補 4 張米色辦公桌＋椅子、6 盆盆栽（各帶擋路範圍與綠色躲藏區），出生點改成走道上緣一排。家具畫在底圖上（hideseek-draw drawSorted），資料在 hideseek-sim 的 MAP.props。

## 2026-10-27 躲貓貓改橫式 16:9
- 場地改成橫式（view 1760×990）：茶水間、走道、4 組辦公桌椅、盆栽與會議室 D；B、C 不在範圍內。預設改全圖視角（人物與家具縮小，保留跑動空間），M 仍可切換跟隨；出生點改為走道上緣一排。

## 2026-10-27 躲貓貓場地重排（無玻璃隔間）
- 不再使用整層辦公室底圖與玻璃牆：場地改為專為躲貓貓排的 2240×1260 橫式空地（淺色格線地板），用現有素材重新排列辦公桌、會議桌（含投影機）、白色長桌與直式桌、茶水間、書櫃、冰箱、方柱、工具櫃、盆栽，每件家具有擋路範圍，高的也擋視線，旁邊有綠色躲藏區。世界變大、畫面比例縮小，跑動空間更多。
- worker/test/hide-room.test.ts 改成從場地動態挑一個躲藏區。

## 2026-10-27 辦公室尋寶：整批元件重畫並開放
- 道具從 8 個 10×10 簡陋像素圖改為 16 個 64×64 的 3 px 黑框像素道具（Codex 繪製，minigames/assets/office-treasure-v1.webp）；道具列格子、已找到框、提示按鈕、找到時的閃光三格動畫也一併換新。
- 辦公室尋寶開放給所有人（小遊戲選單的 PUBLIC 名單），其餘測試遊戲仍只有管理者與 Machi 看得到。

## 2026-10-27 辦公室尋寶：道具增加、全場景可捲動、改藏桌上與角落
- 道具從 16 個增為 32 個（再加 16 個：直尺、橡皮擦、迴紋針、螢光筆、仙人掌、檯燈、鬧鐘、甜甜圈、蘋果、筆筒、識別證、資料夾、手機、水壺、面紙盒、充電線，minigames/assets/office-treasure-v2.webp）；每天仍抽 5 個。
- 位置：不再只限目前看得到的畫面，整個辦公室都可能藏；4 個藏在桌面（辦公桌、白長桌、會議桌、茶水間桌）或房間角落／家具旁（app.js treasureSpots），最多 1 個放在地上。遊戲中滾輪或拖曳可捲動畫面（手機移動鏡頭）；用提示時若道具在畫面外會自動捲過去。
- 道具縮小（場景 44 px，原 64 px），命中範圍跟著縮。

## 2026-10-27 手機版小遊戲入口
- 手機單獨開啟的多元宇宙，左上「選單」加入「小遊戲」（所有人都有）；選單內容同桌機（出氣擂台、辦公室尋寶；管理者另有測試遊戲）。

## 2026-10-27 截稿倒數成績驗證太嚴
- 玩家高分局（50 題、答對 47）被伺服器判 too-fast、成績只存本機：兩題最短間隔 0.3 秒 → 0.12 秒、第一題最短 0.6 → 0.3 秒（人類連點極限）；機器人式等間隔偵測與正確性重算不變。worker 已重新部署。

## 2026-10-27 四樓：同仁下電梯後人物沒出現（只能走路）
- 原因：企劃／專案同仁的名單比四樓場景晚載入，initFloor4 只在一開始找一次自己的人物，找不到就整層人物全隱藏、但鍵盤還能操作走路。
- 修正：找不到自己就每 0.4 秒重找，找到才顯示；之後才載入進來的人物也一併照規則隱藏。

## 2026-10-27 樓層分身：記錄每個人在哪一層
- 症狀：人從五樓按「四樓」按鈕（或搭電梯）去四樓，其他人看到他還站在五樓（分身）。
- 後端 pixelOfficeUpdate 新增 floor 欄位：floor:4 記下 floor4At 時間、floor:5 清掉。四樓畫面每分鐘回報一次；回五樓後自己清除。
- 五樓畫面（app.js onFloor4）：別人 floor4At 在 2.5 分鐘內就不畫他（超時當作已離開四樓；本人在五樓不藏自己）。

## 2026-10-27 四樓人物與樓層標記：強制載入新版
- 本機以 iframe 模擬外層（唯讀、hero=Machi）確認四樓人物會出現、後端 floor 欄位（floor:4 記時間、floor:5 清除）正常；外層元宇宙 iframe 網址的版本參數 v=118 → v=119，讓已開啟的使用者拿到新版四樓程式。

## 2026-10-27 四樓：同樣在四樓的人互相看得到
- 症狀：Machi 去四樓後，別人（五樓看不到他是對的）在四樓也找不到他。
- 後端：floor:4 可附 fx／fy／fdir（四樓位置，和五樓 x／y 分開存為 f4x／f4y／f4dir）；floor:5 一併清除。
- 前端：四樓畫面把自己的走動改存成 fx／fy／fdir；收到別人的 floor4At（2.5 分鐘內）與 f4x／f4y 就把他畫在四樓該位置，超時或離開就藏起來。固定坐四樓的同仁與會議室中的人不受影響。

## 2026-10-27 四樓：未登入看不到在四樓的人／回五樓馬上出現
- 未登入（或找不到自己）的人看四樓，原本每 0.4 秒重找自己時會把所有人重設成隱藏，所以看不到別人。現在已出現的別人不會被重設，且只重找 30 秒。
- 回五樓：四樓離開前（電梯或外層按鈕）先告訴後端 floor:5 並把位置放在五樓電梯門前（leaveFloor4），五樓的人馬上看到他出現；五樓頁面載入時若還記得在四樓也會補送。外層切樓層前先通知四樓（pixelOfficeLeaveFloor4）。

## 2026-10-27 點「在座」會先跳到廁所洗手台
- 原因：狀態是「去廁所」（或會議）時，applyMeetingRooms 把人物的 x／y 直接改成廁所隔間（或會議室）的座位；改回「在座」後沒有還原，人物就停在廁所裡的位置，看起來像跳到洗手台。
- 修正：離開廁所／會議室時回到後端記的真實位置（realPos，沒有就回進去前的位置 preRoom）。

## 2026-10-27 桌機走路速度
- 桌機走路速度 210 → 290（手機維持 400）；走路時每格都 save()（寫 localStorage）改為約 0.6 秒一次，減少卡頓。

## 2026-10-27 四樓桌上筆電滑鼠與下班灰階
- 四樓桌子群與玻璃辦公室的米色桌：上班時桌上放黑色筆電＋黑色滑鼠（上排看背面、下排看正面，跟五樓左側新桌子群一樣）；下班（平日 09:00–19:00 以外、週末假日，window.f4DeskDimmed）桌面灰階、筆電滑鼠與椅子收起來。

## 2026-10-27 四樓下班收人物
- 下班（平日時段外、週末假日、全員下班）固定坐四樓的同仁一併收掉（只留加班中的）；未登入半透明人物原本就只在平日 9–19 點出現。

## 2026-10-27 茶水間冰箱互動（偷吃／補貨／排行／被抓包）
- 點元宇宙茶水間的冰箱或零食桌（座標 620–1104 × 1095–1265，冰箱上有「冰箱・點我」標籤）開 `fridge.js` 面板：拿零食、補貨（每次 +2，每人每天 5 次）、管理者一鍵補滿；顯示今日補貨人名牌、本週零食之王／補貨英雄。
- 趣味：優格 1/8 機率「過期優格」、部分日子出現限量金布丁、下班時間或週末偷吃會「被抓包」。
- 後端：`worker/src/minigame-board.ts` 新增 `fridge_*` 資料表與 `fridge()`／`fridgeAct()`；`index.ts` 加 `/minigames/fridge`（GET 查、POST 動作）。每天第一次被問到自動進貨（台北日期），補貨人顯示「自動進貨」。已 `wrangler deploy`。測試加在 `worker/test/minigame-board.test.ts`。
- 圖示：Codex 畫的 `assets/office-snacks-v1.webp/json`（8 個 64×64），同步到 `cdn/public/assets/`。`app.js?v=314`、新增 `fridge.js?v=1`。
- 本機測試可用 `?mgApi=<Worker 網址>` 指定後端。

## 2026-10-27 冰箱改版：場景裡直接開門、桌上紙箱拖進冰箱補貨
- 不再跳窗：點場景裡的冰箱，冰箱就地開門（關著的門收成窄條、側門浮現），三層架上的零食直接點一個拿一個；結果用冰箱上方的對話泡泡顯示，下方寫今日補貨人／零食之王／補貨英雄；30 秒沒動作或點旁邊會自動關門；管理者多一顆「一鍵補滿」。素材 Codex 畫的 `assets/office-fridge-ui-v1.webp/json`，同步到 cdn。
- 補貨：茶水間桌上有 3 個紙箱（每個標一種零食），拖到冰箱放開，後端 `action:'box'` 該格 +3、箱子被拿走（所有人同步，先搶先贏）、名牌換成補貨人；每 4 小時換一批。`fridge.js` 負責冰箱開門與紙箱拖曳（`window.fridgeBoxDraw`／`fridgeBoxDown`／`fridgeSceneClick`，app.js 在 pointerdown 最前面、`onGamePress` 開頭與 `pushRoomFurniture` 掛接）。
- 後端 `minigame-board.ts` 新增 boxes 與 `box` 動作，已部署；測試在 `minigame-board.test.ts`。`app.js?v=317`、`fridge.js?v=4`。
- 本機測試注意：Worker 的 ALLOWED_ORIGINS 不含 localhost:8765，本機要自己 mock fetch。

## 2026-10-27 冰箱再改：深色冰箱左右對開門、19 種辦公室食物、站近才能開、人物表情
- 場景裡兩台深色冰箱（各 82×170）點一下就「左右對開」（左台往左開、右台往右開，關著的門收成窄條、側門浮現），每台 3 層×3 格共 17 種可拿食物＋限量金布丁：珍珠奶茶、便當、御飯糰、三明治、提神飲料、茶葉蛋、泡麵、咖啡、蛋糕、甜甜圈、巧克力棒，加上原本的洋芋片、餅乾、糖果、布丁、優格、汽水。移除「一鍵補滿」（前端與後端 `fill` 動作都拿掉）。素材 Codex 畫：`assets/office-foods-v1`（28×28×19）、`assets/office-fridge-dark-open-v1`（內部 82×170、側門 34×170，右台鏡像），已同步 cdn。
- 必須「自己的人物」站在冰箱前（`NEAR` 範圍）才能開門；沒有自己的人物或太遠會跳提示，走遠自動關門；拖紙箱補貨也要在冰箱旁。
- 拿食物時人物轉向冰箱並有表情：甜食／珍奶 → 愛心跳（joy）、一般食物 → 開心跳（happy）、限量金布丁 → 愛心、過期優格 → 哭（sad）、下班偷吃被抓 → 氣炸（angry）。用 app.js 的 `tempMood`（只在自己畫面上，不寫回人物資料，時間到恢復）；`__pixelOffice` 新增 `ownPos`、`tempMood`。
- 後端 `FRIDGE_SLOTS` 擴成 17 種並已部署；`app.js?v=318`、`fridge.js?v=5`。

## 2026-10-27 冰箱開門後人物不再被擋住、表情時轉正面
- 開門的冰箱本體改成與冰箱同一層（depth 1266）畫，站在冰箱前的人物（腳在冰箱下方）會畫在冰箱前面；只有對話泡泡留在最上層（depth 99997）。冰箱下方的補貨名牌資訊也跟本體同層，不會蓋住人物。
- 拿食物做表情時人物轉成面向正面（dir `down`）；開門動作仍面向冰箱。`app.js?v=319`、`fridge.js?v=6`。

## 2026-10-27 小遊戲全部開放
- `minigames/core/menu.js` 不再依管理者過濾：出氣擂台＋辦公室尋寶、接籃框、截稿倒數、躲貓貓（單機／多人）全部對所有人顯示（原本只有尋寶公開）。`minigames/index.js?v=16`、`app.js?v=320`。

## 2026-10-27 四樓也有冰箱＋開門／拿食物大家都看得到
- 四樓茶水間的深色冰箱做成跟五樓一樣（左右對開、站近才能開、桌上紙箱拖進冰箱補貨、拿食物人物表情）。庫存、紙箱、補貨名牌與五樓分開（後端資料表鍵加 `4:` 前綴，`?floor=4`／body `floor:4`）；紙箱每 4 小時換一批、每日自動進貨。`fridge.js` 改成從 `sync()` 取座標：五樓固定，四樓由 `floor4.js` 設的 `window.__f4Fridge`；四樓圖層由 app.js 在 `layers` 裡用 `fridgeDepths()` 排序。四樓冰箱上方加「冰箱・點我」標籤。
- 同步：後端新增 `fridge_events` 表；`open`（開門）、`take`、`box` 都會記一筆事件，GET 回傳 `events`／`evMax`（只回 20 秒內、最多 20 筆）。每個畫面每 4 秒問一次，別人的動作會在自己畫面重演：冰箱自動開門 9 秒、頭上冒泡泡（「某某：台詞」）、該人物做對應表情（`__pixelOffice.tempMoodByName`，只在觀看者本機暫時改，不寫回資料）。自己的事件不重演；同樓層才看得到。
- app.js 的暫時表情由單一改成 Map（多人同時）。`app.js?v=321`、`fridge.js?v=7`、`floor4.js?v=17`；後端已部署，測試加在 `minigame-board.test.ts`。

## 2026-10-28 管理者操控企劃同事下四樓，下去的變成本人
- 原因：同仁（企劃／專案）是後端回應後才動態加進 `names`；四樓頁面載入時 `initFloor4` 用 `hero=` 找不到人，就退回「自己（ownIndex）」，所以 Machi 本人下樓，不是被操控的那位。
- 修：`initFloor4` 指定了 `hero` 卻還找不到時不再退回本人，先等名單載入（沿用既有的重試，最多 30 秒，之後才退回本人）；名字比對改成不分大小寫。`app.js?v=322`。

## 2026-10-28 右上角樓層按鈕一律帶「本人」
- 管理者操控企劃同事走電梯下四樓後，按右上角「5F」原本會把那位同事帶回五樓。改成：按鈕一律指定「我本人」（`ownUniName()`＝登入者名字）——去四樓時本人當主角、回五樓時只帶本人回去（`pixelOfficeLeaveFloor4` 帶 `only`，四樓主角不是本人就不動他）。走進電梯才是被操控的那位人物上下樓（維持原樣，電梯路徑不再重複送離開訊息）。
- 被留在四樓的同事沒人心跳，約 2.5 分鐘後會從四樓消失、回到五樓原位置。`site.js`（stamp）、`app.js?v=323`。

## 2026-10-28 提早散會解除會議；企劃／專案同仁依通訊錄信箱入座會議室
- 設計師：訂了會議室的會議以前即使人回到電腦前也不會解除。現在連續在電腦前（同一套門檻）就收回成在座，並記下該場會議結束時間（`meetingEnd`→`deskReleasedEnd`），行事曆同步在那之前不再把他設回會議；下一場會議照常。
- 企劃／專案：後端從 `設定` 表（通訊錄匯入的帳號＝公司信箱）取信箱，比對會議室 A～D 行事曆的受邀者，結果存 `pixel_office_settings.staffMeetings`，`pixelOfficeState` 回傳 `staffMeetings`；前端 `applyStaff` 收下後在 `applyMeetingRooms` 把同仁排進該會議室（桌子變灰）。會議室行事曆讀不到時維持上一輪，不會誤趕人。
- 限制：只認得「會議室行事曆（meetingrooma～d）有看到的活動」，且同仁帳號必須是信箱；四樓不套用。app.js v324，worker 已部署。

## 2026-10-28（續）通訊錄群組受邀的同仁、會議室 F～H
- 會議受邀者若是通訊錄群組（b@／c@emctaipei.com），會議室行事曆只會看到群組信箱、不展開成員（例：吳冠賢）。改為：會議室行事曆事件記下 iCalUID，再讀同仁自己的行事曆（有分享才讀得到），同一場會議（iCalUID）就對到那間會議室；同步結果多了 `staffRooms`、`staffCalStatus` 供診斷。
- 會議室行事曆加上 F、G、H（meetingroomf／g／h.emc@gmail.com；沒有 E）。前端把同仁的會議狀態移到 `applyMeetingRooms` 最前面，四樓也吃得到（app.js v325）。

## 2026-10-28（續）會議室座位不夠時站在空白處
- 會議室（五樓 A～D、四樓 F～H）椅子坐滿後，其餘的人改站在室內空白處：`standSpots()` 在室內畫格子、避開桌子家具與椅子，離中心近的先站。四樓 `floor4.js` 匯出 `roomRects`／`blocks`。
- 順手修正：企劃／專案同仁在五樓 A～D 的入座判斷（`applyMeetingRooms` 不再讓同仁提早 return）。app.js v326、floor4.js v18。未做畫面截圖驗證。

## 2026-10-28（續）固定坐四樓的同仁到五樓會議室開會
- 原因：`isAway` 把四樓固定同仁（黎子瑄、余采馨、鄭筱舢）在五樓一律當成離席，即使行事曆把他們排進五樓會議室（A～D）也不畫。改成在會議室（`inRoom`）時照常顯示。app.js v327。

## 2026-10-28（續）企劃／專案同仁提早散會自動解除
- 同仁沒有電腦心跳，行事曆到預定結束前都會把他留在會議室。新增：本人在元宇宙頁面操作（點擊／按鍵，每 60 秒最多通知一次）→ 前端送 `pixelOfficeStaffBack`，後端記下 `staffReleased[名字]＝那場會議的預定結束時間`，同步時不再把他排進會議室，並立即從 `staffMeetings` 移除。預定結束後照常交還給行事曆（下一場會議不受影響）。
- 後端同步結果新增 `staffEnds`（記在 `staffMeetEnds`）。app.js v328，worker 已部署。限制：必須是同仁本人登入且開著元宇宙頁面；沒開頁面的人只能等會議預定結束。

## 2026-10-28（續）AI 服裝生成器：「The image data you provided does not represent a valid image」
- 生成紀錄裡 12:24～12:39 王藍庭的頭像／參考照片／衣服共 8 筆失敗，錯誤都是 OpenAI 判定上傳的照片不是有效圖片（副檔名／type 是 JPG，內容多半是 HEIC 或毀損）。原因在獨立 repo `EMCtaipeiART/emc-ai-stage-classifier`。
- 修法（已部署 emc-ai-stage-classifier）：前端上傳前一律用 canvas 重新編碼成真正的 JPEG（最長邊 1600，`lib/normalize-photo.ts`，套用在服裝、頭像、建立角色三處）；後端 `describeOutfit` 改看檔頭位元組判斷真實格式，不是 PNG／JPEG／WebP／GIF 就回清楚的中文訊息。解不開的檔案（例如非 Safari 的 HEIC）會直接提示改用 JPG／PNG。未用真實 HEIC 實測。

## 2026-10-28（續）王藍庭固定坐四樓 E 桌子群 5 號
- `STAFF_F4` 加入 王藍庭（g:4、seat:5）。她還沒完成「建立你的角色」（後端同仁名單裡沒有她；AI 生成器的照片上傳失敗就是她卡住的原因，已修），所以目前畫面上沒有人物；完成後會自動入座並顯示在四樓這個座位。app.js v329。

## 2026-10-28（續）王藍庭角色直接設定完成
- 她的頭像（e6d65a91…）與衣服（2bdf597b…）都已生成完成，只差最後一步。依使用者指示：D1 `persona_profiles` 設為完成（step=done、completed_at）；後端新增一次性補登 `seedStaffLanTing`（由每分鐘排程呼叫、`seed:王藍庭` 標記只做一次）：排進同仁座位 6、造型用上述頭像與衣服。顯示位置是四樓 E 桌子群 5 號（`STAFF_F4`）。
- 不放在 migration：測試的空資料庫會被影響。首頁圓形頭像快照要等 Machi／管理者進元宇宙時由系統自動更新。

## 2026-10-28（續）四樓同仁在座位與會議室之間來回跳、鄭筱舢不見
- 王藍庭來回跳：遠端狀態每次輪詢（4 秒）都把同仁的 `status` 蓋回「在座」，四樓 `syncF4Meetings` 卻靠 `status==='meeting'` 判斷是否入座會議室，於是在座位與會議室之間跳。改為同仁一律直接看後端的 `staffMeetings` 名單；`syncF4Staff` 的桌面顯示判斷也加上這份名單。以正式站資料在本機四樓畫面驗證，連續 6 次取樣都穩定在 F 室。app.js v330。
- 鄭筱舢不見：她的後端狀態是手動設定的「會議」（15:19 起，沒有會議室），四樓把非在座／加班的人收掉，所以整天沒畫出來。已用 `pixelOfficeUpdate` 把她的狀態改回「在座」。後續若同仁自己點了「會議」忘記取消，仍會被收掉。

## 2026-10-28（續）固定坐四樓的同仁在四樓被釘在座位上不能動
- 原因：`syncF4Staff` 每一幀把 `STAFF_F4` 裡的人（含王藍庭）的座標重設成座位，連本人（或被操控的人，`__f4hero`）也一起，所以走不動。現在本人只放桌子、不改座標，並保持顯示。app.js v331。未在正式站實測。

## 2026-10-28（續）Machi 在四樓操控固定坐四樓的同仁走不開座位
- 原因：v331 只放過「本人（`__f4hero`）」；Machi 在四樓點選同仁來操控時，同仁不是 hero，仍被 `syncF4Staff` 每幀釘回座位，只剩小幅位移。改為 `i===__f4hero||i===selected` 都不釘（`syncF4Meetings` 也一樣）。本機用正式站資料驗證：強制選取王藍庭後從 x=188 走到 609。app.js v332。

## 2026-10-28（續）右上角四樓／五樓按鈕只切換畫面，人物不跟著移動
- 使用者確認的操作規則：Machi 登入後方向鍵操控 Machi 本人、點選其他人物就操控那個人、取消選取回到本人；右上角「四樓」「五樓」按鈕只切換畫面，不帶任何人上下樓；要上下樓走進電梯。
- site.js：按鈕改成 `floorTransition(to,'','view')`（不送 `pixelOfficeLeaveFloor4`、不指定 hero），四樓網址帶 `&view=1`，狀態存 `sessionStorage.uniView`（重新整理維持）。app.js v333：`view=1` 時 `initFloor4` 不放任何人到電梯口、`__f4hero=-1`，只顯示固定坐四樓的同仁與從電梯上來的人，點選即可操控；不再每 0.4 秒重試找 hero。本機用正式站資料驗證：view 模式下選取黎子瑄可走 848→1182。電梯路徑（人物自己上下樓）不變。已重跑 `node tools/stamp.cjs`。

## 2026-10-28（續）四樓按「在座」人物跑到別處消失
- 原因：狀態列「在座」會呼叫 `returnEveryone()`，把所有人移到五樓座位座標（`starts`）；四樓地圖用同一組座標，人物就被丟到四樓地圖的別處（畫面跟著跳、人看起來消失）。四樓改為：固定坐四樓的同仁回自己的四樓座位，被操控的其他人回電梯口，遠端的人不動。本機驗證：黎子瑄按「在座」後回到 (848,2633)＝她的四樓座位。app.js v334。

## 2026-10-28（續）四樓操控別人時畫面一直回朔
- 原因：右上角按鈕改成只切換畫面後，四樓沒有 hero；操控的人（被選取）被當成「別人」，`applyRemote` 每 4 秒用後端的四樓位置（f4x／f4y）蓋回去，而他的新位置又不會回報（只有 hero 才送 fx／fy），所以走一走或按「在座」後下一秒又跑回原位。
- 修法：`applyRemote` 不覆蓋被選取的人；`pushChange` 對被選取、可見、非固定坐四樓的人也送四樓位置（fx／fy）；「在座」把被操控者送回電梯口時也同步。本機模擬（Anna 當作從電梯上來的人）：選取後走 320→740，9 秒（兩次輪詢）後仍在 740。app.js v335。

## 2026-10-28（續）圓形選單的「在座」在四樓把人丟到五樓座標；滾動收合選單
- 真正原因：點選人物出現的圓形功能選單，「在座」按鈕（`defs` 的 `k==='seat'` 分支）自己寫了一段 `p.x=starts[i][0]…`，直接把人移到五樓座位座標（黎子瑄 → 1758,695），四樓地圖上等於跑到別處、畫面跟著跳走、人看起來消失。前幾次只改了狀態列那顆「在座」（`returnEveryone`），改錯地方。用使用者的 Chrome 在正式站重現後才找到。
- 修法：抽出 `returnSeatF4(i)`（固定坐四樓的同仁→四樓座位；其他被操控者→電梯口並回報位置），圓形選單的「在座」與 `returnEveryone` 的四樓分支都改用它。
- 圓形選單在使用者滾動畫面（滾輪、觸控、拖捲軸）時直接收合，跟人物走動一樣；程式自己的跟隨捲動不算。app.js v336。

## 2026-10-28（續）四樓點選人物畫面跳到最上面
- 用使用者的 Chrome 在正式站追到：點選人物開圓形選單時，`radialOpen` 會用五樓畫面比例的算式把畫面捲到「人物所在位置」；四樓比例不同（cleanScale），結果把畫面捲到地圖最上面（scrollY 1451→20）。四樓不再在這裡捲動（選單自己會限制在可見範圍內，`followOwn` 負責跟隨）。app.js v337。圓形選單測試的模擬環境補上 `FLOOR4`、`window.addEventListener`。

## 2026-10-28（續）四樓點選人物／回座位後畫面跳到地圖最上面（真正原因）
- 用使用者的 Chrome 在正式站記錄捲動來源，確認：`followOwn` → `focusIndex()` 只在「人物 4 秒內有動」時回傳被選取的人，否則退回「本人（ownIndex）」；右上角按鈕改成只切換畫面後，Machi 不在四樓（隱藏、座標在五樓），camera 就被帶到她的位置＝地圖最上面。人物停下 4 秒、或點選／按「在座」之後都會跳。
- 修法：四樓（`FLOOR4`）只要被選取的人可見，`focusIndex()` 一律回傳他。app.js v338。
- 這次排查另證實：圓形選單的「在座」（v336）已在正式站驗證會回到四樓座位（黎子瑄 → 848,2633）；選單在使用者滾動時會收合；v337 起 `radialOpen` 在四樓不捲動。注意：`dist/index.html` 有 10 分鐘快取，使用者要等或強制重新整理才拿到新版 app.js。

## 2026-10-28 四樓取消選取後不再彈回座位、畫面不亂彈（v339）
- 固定坐四樓的同仁被選取走動後，取消選取原本每幀被釘回座位 → 改記住離開位置（f4Free），留在原地，按「在座」才回座位。
- 四樓取消選取時鏡頭沿用最後操控的人（f4LastFocus），不再退回看不見的 Machi 而跳到地圖最上面。

## 2026-10-28 四樓取消選取後畫面跳到廁所（v340）
- 四樓沒有可跟隨的人時，focusIndex 退回看不見的本人、鏡頭預設跳到地圖底部（廁所）→ 改成回傳 -1，鏡頭停在原地。

## 2026-10-28 下班後企劃／專案同仁走動解除下班與加班，五分鐘無動作回下班（v341）
- 新增 staffAwake／awakeP：被操控走動的企劃、專案同仁 statusOf 視為「在座」，四樓 f4hide 也放行；每次走動刷新，10 秒檢查一次，超過 5 分鐘回下班並清掉四樓離座位置（四、五樓共用）。只在本機畫面生效。

## 2026-10-28 下班後走動的企劃／專案同仁改為加班狀態（v342）
- 走動解除下班後 statusOf 回傳 overtime（上班時間內仍是 present），5 分鐘無動作回下班。

## 2026-10-29 點選人物第一次選單立刻收合（v343）
- 點選時鏡頭自己捲動（followOwn）被當成使用者捲動而收合選單 → 開啟後 0.9 秒內、以及程式捲動後 0.5 秒內的 scroll 不收合。

## 2026-10-29 四樓人物在角落時圓形選單錯位（v344）
- place() 的邊界取了場景範圍（holder 左側留白 144px），四樓人物靠左時選單被推開 → 四樓只受視窗限制。

## 2026-10-29 手機兩指拖動平移畫面（v345）
- 捏合縮放時同時用兩指中心點移動鏡頭（cam.free），上下左右都能拖；原本只處理縮放。

## 2026-10-29 四樓地圖範圍與留白對齊五樓（v346）
- 四樓桌機版畫布原本靠左、上方與左側有大片空白；改成內容（x 20～2400、y 150 起）置中，上下留 130px 給選單，縮放倍率本來就與五樓相同。

## 2026-10-29 四樓地板改透明、右側不再出現橫向捲軸、桌機走路加快（v348）
- floor4.js 地板原本填白色造成「範圍框」；改成透明只留格線，與五樓一致（floor4.js?v=19）。
- 四樓外層 overflow-x 改 clip，不再需要拖橫向捲軸。
- 桌機走路速度 290→380（手機維持 400）；走路時本來就是每幀重畫，幀數受瀏覽器 rAF 限制。

## 2026-10-29 地板格線改畫在整頁背景（兩側不收邊）、窄書櫃碰撞縮小（v349）
- 桌機整頁：格線由 CSS 背景鋪滿整個頁面（setPageGrid，與場景座標對齊），畫布不再畫格線；四、五樓一致。
- 五樓中排兩個窄書櫃的碰撞範圍貼合實際寬度（83／85 → 52／54），通道變寬。

## 2026-10-29 辦公室小樂趣 fun.js＋四樓右側被切掉修正（v350）
- 新增 fun.js：廁所有人用時馬桶出現便便、點人物跳出「沖馬桶」（累計獎勵提示）；投影機點一下開／換頁；會議室桌上隨機遺落筆記本／紙筆；地上偶爾出現驚喜道具（點或走過去撿）。全部只在自己畫面隨機出現，不寫後端；app.js 提供 window.__funApi。
- 四樓右側人物被切掉：上一版把外層 overflow-x 設 clip 反而在 1600px 寬的外框切掉 → 改成不裁外框、只讓 html overflow-x:hidden。

## 2026-10-29 小樂趣改成全員共用＋隨機生成＋Codex 新圖（v353）
- Codex 重畫 assets/office-fun-v1.webp/.json（小便便 22x18、7 種道具、5 種遺落物、5 張投影畫面，黑框像素風）。
- 出現機制：便便（5 分鐘一個時段、每格約 4 成機率）、投影機（6 分鐘時段隨機開／關與隨機畫面，點擊只切開關）、遺落物（12 分鐘）、驚喜道具（8 分鐘）都由「時段＋種子」算出，每個人看到一樣。
- 後端新增 action pixelOfficeFun（先到先得；投影機 j: 開頭可反覆切換）與 pixelOfficeState.funClaims（已處理紀錄，保留 90 分鐘、最多 400 筆）；worker 已部署、新增測試。

## 2026-10-29 投影機改回文字簡報卡、馬桶便便位置微調
- 投影機畫面改回第一版的文字簡報卡（8 種隨機），只做開／關；便便位置調進馬桶水面（fun.js?v=6）。

## 2026-10-29 投影畫面不被牌子遮、內容加到 30 種每次開啟隨機、四樓會議室 H 牌子與投影機位置（app v354）
- fun 圖層深度提高到 200000（在所有房間牌子之上）。
- 投影簡報卡 8→30 種，每次開啟用「開啟時間」當種子換一張，所有人看到一樣。
- 四樓 H：牌子放桌子群中央空白處；投影機右緣與桌子群右側切齊。

## 2026-10-29 驚喜道具 1% 機率回饋 1 點平台幣
- pixelOfficeFun：撿到地上驚喜道具（id 以 d: 開頭、先到先得）且帶登入 token 時，伺服器抽 1/100，中獎寫入 coin_ledger（kind earn、ref fun:道具id、memo 辦公室驚喜道具回饋）；只有平台幣持有人（設計師／企劃專案同仁）能領。worker 已部署、新增測試（213 項全過）。前端中獎時跳提示。

## 2026-10-29 未登入人物四、五樓都會隨機走動（v356）
- ghostTick 不再限五樓、不再固定四分之一的空位：每個空位都可能隨機起身，同時走動上限 max(4, 空位數×14%)，走動範圍 ±560／-320～420、最多逛 4 站、各人速度不同。

## 2026-10-29 投影機開啟不再跳兩次、未登入人物走動範圍加大（app v357／fun v9）
- 跳兩次原因：樂觀更新用本機時間當畫面種子，後端回傳又換成伺服器時間 → 畫面換第二張。改成開啟的人決定畫面編號、一起存進後端（j: 的值 0＝關、1～99＝畫面編號+1），所有人同一張。worker 已部署。
- 未登入人物走動範圍 ±560 → ±950、上 480／下 720。

## 2026-10-29 會議桌接縫白線：每塊桌面多畫 1px 疊進下一塊（app v358／floor4 v24）
- 白線位置正好在桌子素材（左端／中段／右端）的接縫；除最右端外每塊多畫 1px 蓋住。

## 2026-10-29 冰箱開關門同步給所有人、人物顯示名字（app v359／fridge v8）
- 冰箱門：開／關寫進 pixelOfficeFun（id f:樓層:fridge，可反覆寫、0＝關、1＝開；30 秒內才算開著），其他人每秒檢查，開門／關門與開門的人同步。worker 已部署。
- 人物名字：離開座位（走動、站在別處）時，腳下顯示名字膠囊；被選取的人是綠底白字；坐在自己桌位時桌上有名牌不重複。

## 2026-10-29 小遊戲排行榜改用登入帳號、新增遊戲排行榜、名牌只在點選時顯示（app v361）
- 後端：POST /minigames/run 帶登入 token → 主站驗證出帳號本人名字（DatabaseCoordinator.minigameViewer），runs／scores 新增 account 欄位；榜單以帳號為同一人（換裝置也算），沒登入仍用「暱稱#裝置碼」。新增 GET /minigames/top3?range=today|week（每款遊戲前三名）。worker 已部署。
- 前端：board.js 送 token、top3；選單新增「🏆 排行榜」＝每款遊戲前三名的名字與分數（今日／本週，未登入者標示）。
- 人物名字膠囊改成只有點選（操控）的人才顯示，避免擋畫面。

## 2026-10-29 出氣擂台外殼統一為小遊戲系列
- `vent-arena/emc-theme.css` 新增與 `minigames.css` 同名的深藍、淡藍、黃、橘、藍、紅、綠色票及外框／硬陰影變數，讓早期擂台與後續小遊戲有一致的視覺語言。
- `vent-arena/overrides.css` 統一頂部導覽、角色／道具／模式按鈕、HUD 膠囊、成績卡、提示、結算／排行榜與一對一對戰視窗；套用深藍 3px 外框、6–12px 圓角、粗體與按下下沉效果。保留既有排列、定位、流程、角色／武器素材與戰鬥特效，手機維持八欄道具列並讓長名稱折行。
- `vent-arena/dark.css` 改用明確的深色色票，取消整頁及素材反相；`vent-arena/arena.css` 移除原有 dialog backdrop-filter，以純色遮罩維持可讀性。未修改 HTML 或任何 JavaScript，未執行 commit。
- 驗證：`npm test` 共 281 項，261 項通過；20 項失敗逐項確認皆為沙盒禁止監聽本機埠的 `listen EPERM`。`git diff --check` 通過，CSS 括號配對檢查通過，確認無 backdrop-filter 與 JS／HTML 差異。瀏覽器啟動及本機預覽受到環境限制，電腦操作工具亦回報 browser access host unavailable，因此未完成桌機／手機與深色模式的實際截圖驗證。

## 2026-10-29 行事曆「公出」套用成公出狀態
- 原本行事曆同步只會產生「會議」「休假」兩種狀態，標題寫公出／外出的活動因此被當成一般活動（長於 4 小時就被忽略、4 小時內被當會議），人還是顯示下班。
- 新增狀態 out：標題含 公出／外出／外勤／外訪／拜訪／外拍，且是本人建立或標題點名本人才算（避免被 tag 的通知讓全組一起公出）。優先序：休假 > 公出 > 會議；活動結束後自動收回。worker 已部署、新增測試（215 項全過）。

## 2026-10-29 截稿倒數：太快的重複點擊不再讓整局成績被拒絕
- 使用者回報截稿倒數登入後成績只存在本機（結算顯示「成績驗證失敗（too-fast）」）：前端沒有限制兩次作答的最短間隔，雙擊／觸控連發會產生間隔 0 的紀錄，伺服器下限是 0.12 秒（第一題 0.3 秒）→ 整局被拒。現在前端 0.15 秒（第一題 0.35 秒）內的重複輸入直接忽略。

## 2026-10-29 公出不再要求建立者是本人
- Noise 的「(公出)Anker旗艦店_開幕拍攝 07:00–14:30」是別人建立再邀請她，原本的「本人建立或標題點名才算」讓它沒被辨識。公出關鍵字改成只要出現在本人行事曆且沒拒絕就算（超過 4 小時也算）；休假通知的規則不變。

- 同日調整：截稿倒數前端的重複輸入下限改成 0.125 秒（第一題 0.31 秒），貼近伺服器下限，只擋雙擊／連發，不影響真正的快速作答。

## 2026-10-29 點投影畫面也能關閉投影機
- fun.js：投影機開啟時，點投影畫面（不只機身）也會切換關閉；fun.js?v=10。

## 2026-10-29 辦公室尋寶「成績驗證失敗（too-fast）」
- 現象：使用者慢慢點、5 個道具約 6 秒就被記成「剩餘 114 秒」，伺服器因找到道具間隔小於 2 秒判 too-fast，成績只存本機（也就看不到帳號上榜）。
- 原因：小遊戲用固定步長（1/60 秒、單幀最多補 5 步）推進，畫面卡頓（Safari／手機）時遊戲時鐘比真實時間慢，log 裡的 `t = 120 − timeLeft` 被壓縮。
- 修正：遊戲定義新增 `clock:'wall'`（尋寶使用），manager 倒數改用 `performance.now()` 真實時間（單次最多 1 秒）；其他遊戲（含 hoops 依 tick 驗證）不變。minigames/index.js 改版本 v17，manager／treasure 的 import 補版本參數，dist/index.html app.js v362，避免 Safari 用舊檔。
- 測試：tests/minigames-core.test.mjs 修改前後同為 35 通過／6 失敗（既有失敗，與本次無關）。

## 2026-10-29 遊戲排行榜加入出氣擂台與「歷史」排名
- 「遊戲排行榜」原本只列尋寶／投籃／截稿，沒有出氣擂台；且只有今日、本週。
- 後端：`/minigames/top3`、`/minigames/board` 的 `range` 新增 `all`（歷史，不限日期）；新增 API action `ventArenaTop3`（range＝today／week／all，每人取範圍內最高分取前三，登入者以帳號名字，未登入顯示「未登入使用者」，日界線台北時間）。worker vitest 218／218（新增 ventArenaTop3 與 range=all 測試）。
- 前台：minigames 選單排行榜新增「歷史」頁籤，並在最上方列出出氣擂台前三名（board.js 新增 arenaTop3）。minigames/index.js v18、app.js v363。
- 注意：出氣擂台後端只保存「每人每模式的最高分（前 50 名）」，所以「今日／本週」是依「最高分是何時打出的」篩選，不是逐局紀錄；歷史＝全部。

## 2026-10-29 新增 20 款辦公室小物
- Codex 新畫 assets/office-fun-v2.webp/json（咖啡、甜甜圈、仙人掌、訂書機、滑鼠、隨身碟、耳機、泡麵、珍奶、橡皮擦、計算機、便當、小黃鴨、小風扇、眼鏡、色票扇、繪圖筆、魔術方塊、紙飛機、披薩），各有趣味文案。
- fun.js：地上驚喜道具池 7→27、會議室遺落物池 5→25；新增 covered()：道具靠近人物（臉／頭上名牌）或投影機／投影畫面附近時不畫、不能點，避免遮擋。fun.js?v=11。

## 2026-10-30 客戶別新增「NAS 資料夾」，回覆信開選擇器時直接開到指定資料夾

- 為什麼：設計師用回覆信選 NAS 資料夾時，要自己從客戶資料夾一路點進去；有的客戶有多個子品牌（例如欣格家居的迪朗奇、紐粹樂）資料夾不同。
- 做了什麼：①`客戶別` 表新增欄位 `NAS資料夾`（JSON 陣列 `[{keyword, path}]`，`keyword`＝專案名稱含此字、留空＝該客戶預設資料夾，取最長的符合者）；②資料庫後台「客戶別」編輯頁新增「NAS 資料夾」區塊（可新增多筆／移除，隨「儲存」一起寫入）；③選擇器（`nas_folder_picker_server.mjs`）的「預設路徑」與「依檔名找」兩個入口改走 `guessBrowsePath()`：先查客戶別設定（`resolveCustomerNasFolder()`，lib），指到的資料夾存在就直接開過去，沒設定或不存在才退回原本的客戶別名稱／`clientFolderAliases` 對照；`findCaseMeta` 補上 `project`（專案名稱）。
- 注意：①**選擇器是各台電腦本機的程式，要「發布更新」後設計師的電腦才會套用**；②選擇器讀的是公開 db.json，後台存檔後約 1～3 分鐘才生效；③路徑相對於 NAS 根目錄，前面多寫分享名稱（如 `設計部/`）也可以；④這次沒有填任何客戶的實際路徑，要請使用者到後台填（欣格家居等）。
- 驗證：新增 `nas-customer-folder.test.mjs`，`npm test` 285/285；後台新增列／解析函式用抽出的函式實測；未連真實 NAS 與瀏覽器實際操作後台畫面。

## 2026-10-30 客戶別 NAS 資料夾：補部署 Worker、把原本的「客戶別→資料夾對照」搬進客戶別

- 原本指定資料夾的方式：選擇器設定檔 `nas_design_image_watcher.config.json` 的 `clientFolderAliases`（客戶別→資料夾名，只能整個客戶一個資料夾，要改就得改設定檔並「發布更新」）。
- 為什麼後台存了沒生效：新欄位 `NAS資料夾` 的 schema 改動要**部署 Worker** 才會被接受；第一次存檔時 Worker 還是舊版，欄位被丟掉，部署後立刻再存仍落在舊的 Worker 實例上。部署後用 API 直接存、讀都正常（用「測試」客戶別寫入再清空驗證，已還原）。
- 搬移：把 8 組對照（金士頓、欣格家居、ON、BAT英美菸草、林口A7讚商場、席伊麗、新光人壽、新安東京）以「關鍵字留空＝預設資料夾」寫進各客戶別的 `NAS資料夾`（路徑 `專案企劃部/執行中/<資料夾>`，8 個資料夾都確認存在於 NAS）；欣格家居保留「迪朗奇」那筆並新增預設 Nutribullet。之後這些都能在後台直接改，不必動設定檔、也不必發布更新（發布更新只需要一次，已完成）。
- 保留：`clientFolderAliases` 仍留在設定檔當最後備援（客戶別沒設定或資料夾不存在時才用）。
- 驗證：Worker 讀寫往返實測；選擇器用公開資料判斷案件 26100180 → 迪朗奇咖啡機（使用者確認前台已開對）。後台畫面的儲存按鈕本身未在瀏覽器重測。

## 2026-10-30 客戶別 NAS 資料夾新增「項目細節」判定

- 每筆規則多一個 `detail`（案件「項目細節」含此字，例如廣告素材、社群貼文）；與「專案名稱含…」都填時要同時符合，條件越多越優先，兩個都空＝預設資料夾（`resolveCustomerNasFolder(dbData, client, project, details)`；`findCaseMeta` 補 `details`）。項目細節是多選字串，只要其中含指定字就算符合。舊資料沒有 `detail` 欄位仍相容。
- 後台「客戶別」NAS 資料夾列多一個輸入欄；Worker 存的是 JSON 字串，不需重新部署。選擇器有改，已「發布更新」並重啟本機選擇器。
- 驗證：新增單元測試（`npm test` 286/286）；未在瀏覽器實際操作後台、未連真實案件測試。

## 2026-10-30 後台「客戶別」編輯頁操作改善（NAS 資料夾置頂、儲存鈕固定、排序自動儲存）

- 使用者回報：設定 NAS 路徑要翻過一堆權限名單、儲存鈕在最上面、左側順序還要另按按鈕儲存。
- 做法（`json_database_admin.html`）：①「NAS 資料夾」區塊移到編輯頁最上面（標頭之下）；②編輯頁標頭（含「儲存」鈕）改 `position:sticky`，捲到哪都看得到；③左側拖曳排序放開滑鼠即自動儲存（drop 時呼叫 `saveCustomerOrder()`，「儲存排序」鈕保留當備援，提示改成「放開滑鼠後自動儲存」）。
- **順手修了一個潛在資料損毀**：`saveCustomerOrder()` 寫回整列時沒有把「預設信箱」「NAS資料夾」轉回 JSON 字串（直接送陣列／物件），排序一次就可能把這兩欄寫壞；現在補上序列化。
- 驗證：`npm test` 286/286；瀏覽器載入頁面後呼叫 `customerEditorHtml()` 確認區塊順序為 NAS→部門→權限→預設信箱→喜愛、輸入欄 3 個、標頭 computed `sticky`。未實際連線拖曳排序與儲存，也沒有在真實捲動畫面驗證 sticky 是否被上層容器遮住。

## 2026-10-30 資料庫後台重新整理後停在原本的頁籤

- 問題：後台每次重新整理（或更新後重整）都跳回「資料庫」頁籤。
- 做法（`json_database_admin.html`）：切換頁籤時把頁籤名稱存進 `localStorage`（`databaseAdminLastTable`），啟動時 `restoreAdminTable()` 還原；載入資料後若該頁籤已不存在就退回「資料庫」。排序跟著頁籤預設（修改統計表＝建立日期新到舊）。
- 範圍：只記「頁籤」。頁碼、搜尋字、左側選到的客戶別／帳號、篩選條件重整後仍會回到預設；稽核、金幣這兩個特殊頁也不還原（回到資料庫）。
- 驗證：瀏覽器載入頁面後直接呼叫還原／記憶函式確認（客戶別、修改統計表含排序、寫入）；`npm test` 全過；未登入實際重整整個後台流程。

- 2026-10-30: 短網址: unique clicks (不重複點擊) next to the cumulative count — visitor fingerprint = salted SHA-256 of IP+UA stored in DO table short_link_visitors (no raw IP/UA), old clicks have no fingerprint so unique starts at 0; custom codes may now be Chinese (Han) + English + digits (ASCII-only >=3, with Han >=2, max 32, NFC-normalised), routes decode percent-encoded paths (Worker, apex route, 404.html), copy/links use the encoded URL while the page shows the raw characters. Worker redeployed.
- 2026-10-30: 短網址 UTM (plan A): per link / batch optional utm_source, utm_medium, utm_campaign (columns UTM來源/UTM媒介/UTM活動); resolveShortLink appends them to the destination at redirect time (existing params on the destination are never overwritten, #hash kept); collapsible UTM box in create/edit/batch forms with common suggestions; card shows a UTM line. Worker redeployed.
- 2026-10-30: 短網址 batch group card: every link inside a batch now shows its own 累計 and 不重複 click counts (group total on the right is the sum).
- 2026-10-30: 短網址 batch group card: per-link rows are now a column table (短網址 / 名稱·網址 / 累計點擊 / 不重複點擊) with headers, stacked on phones; group total stays on the right.
- 2026-10-30: 短網址 copy/links now use the raw Chinese code (no percent-encoding) per user preference.

## 2026-11-02 本機對齊 3D 版元宇宙，補上 3D 修改守則

- 做了什麼：`git pull --ff-only` 把本機 main 從落後 135 個 commit 追到 `origin/main`（含 `pixel-plaza/` 3D 版、2D 版封存到 `archive/EMC-ART-Pixel-Office-2D/`、`pixel-plaza/MAINTENANCE.md`、`UI-SPEC.md`）。
- 為什麼：假日在家已把元宇宙改成 3D；`CLAUDE.md` 舊內容仍指向 2D 路徑，容易改錯檔。
- `CLAUDE.md`：元宇宙段落改指向 `pixel-plaza/`，新增「3D 版修改守則」（座標位移、碰撞、隨機物件、UI 規範、後端與部署重點）。
- 注意：本機未追蹤的 `EMC-ART-Pixel-Office/` 是 2D 遺留殘檔，未動、不在 Git。

## 2026-11-02 服裝生成器：帽子、眼鏡下架（角色工坊改版第一步）

- 原因：3D 版人物有 12 個視角，帽子與眼鏡只畫在正面／側面／背面三視圖上，其他角度對不上。
- 做法（獨立 repo `emc-ai-stage-classifier`）：`site-source/app/outfit/page.tsx` 移除「帽子」「眼鏡」分頁；`app/api/outfit/route.ts` 對 cap／glasses 回 410。服裝、頭像不變。
- 部署：repo 已推送，Worker 尚未重新部署（`cd site-source && npm run deploy:cloudflare`，需 Cloudflare 登入）。
- 下一步（尚未動工）：新「角色工坊」流程——上傳照片＋提示詞 → AI 三視圖（含頭）→ 自動對位確認 → AI 補 9 個角度 → 檢查 → 烘焙 12 視角圖集上線；3D 辦公室需改成能載入動態圖集。

## 2026-11-02 角色工坊：照片 → 三視圖 → 對位確認 → 補角度 → 12 視角圖集上線

- 原因：2D 時代的「頭像＋身體拼接」只有三視圖，3D 版缺其他角度，帽子眼鏡也只有三個視角可用。
- 服裝生成器（獨立 repo `emc-ai-stage-classifier`，已推送並部署 Worker）：新增 `/api/character/*`（start 生成三視圖、confirm 存對位後的三視圖、angle 單一角度生成、asset 製作單圖片、publish 發佈）與公開 `/api/public/characters`（版本清單）、`/api/public/characters/<名字>/atlas(-hd).png`。介面是 `app/outfit/character-workshop.tsx`；影像處理（去背、切三視圖、量測、對位、診斷、烘焙）在 `lib/character-image.ts`。限制：三視圖每人最多 3 次、每個角度最多重算 3 次（管理者不限）。風格參考圖直接讀 `emc-art.com/pixel-plaza/sprites-hd/Leona.png`。
- 入口：企劃部／專案部第一次進服裝頁改走角色工坊（取代舊精靈）；管理者與 Machi 另有「角色工坊」分頁可測試。帽子、眼鏡分頁下架。
- 3D 辦公室（`pixel-plaza/index.html`）：啟動時讀雲端清單，有發佈的人用雲端圖集，失敗退回本機 `sprites*/`。
- 驗證：影像處理用 Leona 圖集模擬三視圖＋8 角度在瀏覽器跑過（切 3 張、診斷通過、烘焙出 2880×240）；型別檢查與建置通過。**尚未用真實照片呼叫 OpenAI**（會花錢），第一次真實試做請用管理者帳號，並確認 12 個角度的方向與品質。
- 未解：新增人物（非 `NAMES` 的 12 人）要出現在 3D 辦公室還需座位與人物清單；舊精靈程式（`persona-wizard.tsx`）保留未刪。

## 2026-11-02 角色工坊：第三步自動生成＋修正無法發佈

- 第三步改成系統自動生成：對位確認後直接開始補 8 個角度，畫面是「製作中」過場（進度條＋已完成幾個角度），全部完成自動進檢查畫面；失敗才出現「重試」。
- 修正發佈時「找不到對應的人物名字」：管理者帳號沒有設計師名字。現在管理者／Machi 發佈前要在下拉選單指定「發佈給誰」（3D 辦公室的 12 人之一，會再問一次確認）；一般同仁只能發佈給自己。
- 使用的模型：三視圖與補角度用 `OPENAI_IMAGE_MODEL`（未設定就是程式預設 `gpt-image-2.5-sunburst`，品質 high、透明背景；三視圖 1920×640、單一角度 1024×1024），照片讀取用 `gpt-5-mini`。

## 2026-11-02 角色工坊：發佈對象名單改接帳號設定

- 管理者與 Machi 發佈時的「發佈給誰」名單，改由後端 `coinMe` 的 `directory` 提供（Pixel Office 12 位設計部人物＋後台資料庫「帳號設定」（設定表）裡企劃部、專案部、呈鈺顧問的同仁，再加上自己）；伺服器發佈時再驗證名字必須在名單內。未改 Worker 後端。
- 角色工坊目前**不扣任何人的平台幣**（含一般同仁），只用「三視圖 3 次、每角度 3 次」的次數限制；管理者與 Machi 不限次數。
- 3D 辦公室仍只有 12 位固定人物：發佈給企劃／專案同仁會存起來，但要等 3D 辦公室支援他們的座位才看得到。

## 2026-11-02 角色工坊：寫入生成紀錄＋管理者管理介面

- 生成紀錄：角色工坊每次 AI 呼叫（三視圖、每個角度，成功與失敗）都寫進原本的 `outfit_history`，描述前綴 `[角色工坊・三視圖]`／`[角色工坊・30°]`，含模型、tokens、約略費用、秒數與圖片，不扣平台幣。第一次試做（此功能之前）沒有記錄，無法補。
- 管理（管理者與 Machi，「角色工坊」分頁上方的「角色製作單管理」）：列出所有人的製作單（狀態、角度數、累計費用、發佈給誰）；開啟（載入到工坊繼續編輯／重新發佈）、改發佈給誰（名單同帳號設定）、取消上線（3D 退回本機圖集）、刪除（連圖片一併刪除，已上線的取消上線）。後端 `PATCH/DELETE /api/character/<id>`，非管理者回 403。

## 2026-11-02 角色工坊：發佈名單開放帳號設定全部人員

- Worker 新增 `characterRoster` action（只有管理者可讀）：回傳 Pixel Office 12 位人物＋帳號設定（設定表）裡所有有名字的人員，不分部門（負責人、財務、行政等）。已部署 `machi-design-api`。
- 服裝生成器的「發佈給誰」與管理介面「改發佈給」都改用這份名單；後端驗證也用同一份。Worker 沒更新時退回舊名單（設計部＋企劃／專案／顧問）。
- 提醒：3D 辦公室只有 12 位固定人物，發佈給其他人員會存起來，要等 3D 支援他們才看得到。

## 2026-11-02 角色工坊：生成過的角度不再重複計費

- 問題：重新進工坊後有角度被判定「還沒做」而重算。查線上資料：同時進行的兩個角度各自讀寫整串 `angles_json`，後完成的蓋掉先完成的紀錄（該製作單 8 角度只記了 7 個）；另外使用者中途關頁面時，進行中的那一張會被中斷。
- 修正：角度次數改用 SQL `json_set` 原子遞增；回到工坊時不看次數紀錄，直接逐一讀 8 張圖，圖在伺服器上就算數；生成用 `waitUntil` 包起來，關掉頁面伺服器也會做完並存起來；製作中離開頁面會先跳出提醒。
- 已發佈給「傅思凱」的圖集資料正常（`character_published` 有紀錄），但 3D 辦公室只有 12 位固定人物，不會顯示他。

## 2026-11-02 角色工坊：其餘 8 個角度改一次生成（省錢）

- 原因：逐張生成每個角度約 US$0.1，8 張加三視圖約 US$0.9，比舊流程（頭像＋身體約 US$0.25）貴很多。
- 做法：對位確認後，其餘 8 個角度改成**一張 4×2 合圖一次生成**（`POST /api/character/<id>/grid`，1536×1024，預設 medium 品質；順序 30/60/120/150 與 210/240/300/330），前端 `splitGrid` 切成 8 張；不滿意的角度再用原本的 `angle` 單獨補算（也預設 medium，並把合圖當參考維持一致）。管理者與 Machi 可在檢查畫面切換 medium／high 並整組重算，用來比較品質與成本。重算整組會讓舊的單獨補算圖作廢。限制：整組最多重算 3 次（管理者不限）。三視圖仍是 high。
- 回到工坊時：先讀合圖，再讀單獨補算過的角度蓋上去，已做的不會重算。
- 驗證：用 Leona 圖集拼成合圖測試切割（8 個、高度一致）。**尚未用真實 OpenAI 呼叫**，不確定模型是否支援 1536×1024 與合圖的角度正確度，第一次請用管理者帳號試。

## 2026-11-02 生成紀錄可編輯刪除＋工坊座位圖＋額外人物進 3D 辦公室

- 生成紀錄（服裝生成器）：管理者與 Machi 每筆紀錄多「編輯」（改說明）與「刪除」（連圖片，累計費用跟著減少）；後端 `PATCH/DELETE /api/outfit/history/<id>`，非管理者 403。
- 座位圖：新分頁「座位」（所有人可用，管理者可替名單裡任何人設定）與發佈完成畫面：五樓、四樓縮圖點選座位（會議室、茶水間不算），綠＝可選、橘＝目前、灰＝已有人；再點一次或「清除」＝回到自由走動，隨時可改。後端 `GET/POST /api/character/seat`，資料表 `character_seats`；固定 12 人的座位不能被佔。
- 3D 辦公室：公開清單多帶 `seats`；不在固定 12 人的已發佈人物（例如傅思凱）現在會出現：有座位就坐那裡，沒有就在辦公室自由走動；上下班依時間規則。以假的雲端清單在瀏覽器驗證過（坐進指定座位、名單出現）；自由走動的移動因 Browser 面板不跑動畫幀沒能目測，邏輯沿用原本的閒晃。
- 注意：額外人物沒有登入、狀態與位置回報；真正的上下班設定要等後端支援。

## 2026-11-02 座位圖改用真實椅子座標（補上五樓左側桌子群、四樓右側辦公室）

- 問題：座位圖是依桌組公式畫的，漏了五樓左側新桌子群（8 個＋1 個單獨座位）和四樓右側兩間辦公室（16 個），還多畫了實際不存在的座位。
- 做法：從 3D 辦公室執行時的椅子座標（`__plaza.seats`）取辦公桌座位，排除會議室、茶水間長桌、廁所：五樓 43 個、四樓 56 個，座位編號改成 `S:x:z:t|b`（`lib/seat-layout.ts`，座位圖與後端驗證共用）。3D 辦公室 `cloudSeatFor` 改解析新格式。固定 12 人的座位換成同格式。舊格式（`5:…`、`4:…`）已停用（線上沒有人設定過）。
- 驗證：假的雲端清單指定五樓左側、單獨座位、四樓左側與右側辦公室四個座位，人物都坐進對的椅子。

## 2026-11-02 企劃／專案同仁上班時間沒轉成在座、進站狀態延遲

- 企劃部、專案部（工坊發佈的額外人物）只靠時間規則：`syncExtraStatus` 只在狀態字串不同時才套用，且 19–22 點被當成「加班」。改成：沒套用過就一定套用；下班後一律下班（不算加班）；上班／午休時段讀後端 `hours`（`srvHours`），不再寫死 9／19。
- 進站先等第一次 `pixelOfficeState`（最多 4 秒）再顯示畫面，避免休假的人先坐在位置上、幾秒後才跳休假。

## 2026-11-02 載入畫面不再先閃綠白色塊
- `.t-ball` 的預設樣式（綠白寶貝球漸層）在辦公椅圖載入前會先露出來；預設改成透明，辦公椅圖一就緒才顯示。

## 2026-11-02 帳號設定新增「隱藏人物」（測試人員）
- 設定表新增欄位 `隱藏人物`（後台 帳號設定 → 部門／組別下方的勾選框，勾了存 `x`）。勾選的人不出現在：元宇宙（`pixelOfficeState` 回 `hidden` 名單，3D 辦公室 `applyHidden` 隱藏人物與名單按鈕）、前台填單／寄件／負責人名單（`isHiddenPerson`）、角色工坊發佈名單（`characterRoster`）。本人登入與操作不受影響。

## 2026-11-02 自由走動的人依紅框路徑走動、並穿梭四／五樓
- 沒選座位的額外人物改成：只在辦公桌區（使用者畫的紅框範圍）用 A* 路徑走動，不再亂撞；每隔一陣子走到電梯消失、數秒後出現在另一層（同時只在一層）。範圍常數 `WALK_AREA`，見 `pixel-plaza/MAINTENANCE.md`。

## 2026-11-02 服裝頁只留角色工坊與座位
- 服裝生成器頁面（`/outfit`）移除「服裝」「頭像」分頁，預設進「角色工坊」，所有有權限的同仁都看得到；管理者另有「生成紀錄」分頁（原服裝紀錄、編輯／刪除）和工坊的作品管理表。

## 2026-11-02 服裝生成器移除「團隊密碼」
- 測試期的團隊密碼（`ACCESS_PASSWORD`、`/login`、cookie、`x-emc-access`）全部移除；現在 API 只認設計需求系統已登入帳號的 token（`x-emc-editor-token`，向 Worker 驗證，瞬斷時多驗一次）。沒帶 token 的 API 回 401，頁面導回 https://emc-art.com/；`/outfit` 外殼、`/api/public/*`（3D 辦公室讀角色圖）仍公開。只有本機開發（非 production）不擋。

## 2026-11-02 角色工坊：隨時新增、多套角色、指定預設、管理者回到任一步編輯
- 服裝生成器（獨立 repo）：移除「每人最多 3 張製作單」限制，工坊隨時可「＋ 新增一套角色」（平台幣扣點機制尚未接上，目前仍不扣點）。
- 管理表人人可見：一般同仁看到自己的角色（查看／設為預設／刪除沒在用的），管理者看全部（開啟編輯／改發佈給／取消上線／刪除）。
- 每套確認上線時會把 12 視角圖集（一般＋高清）與正面頭像存在 `char/<id>/`；「設為預設」直接把那套複製到發佈位置並換頭像快照，不必重算、也不依賴 3D 辦公室抓快照。`character_jobs` 新增欄位 `publish_name`。
- 管理者點上方步驟列可回到「三視圖對位」「補其餘角度」「檢查並上線」編輯，改完重新按確認上線會覆蓋預設。舊版（這次之前上線）的製作單沒有存好的圖集，需開啟後重新按一次確認上線才能被「設為預設」。

## 2026-11-02 服裝頁分頁拆開、角色工坊 UI 改版
- 分頁：角色工坊（只有「角色製作單管理」＋「生成角色」）／座位（座位圖移出工坊）／生成紀錄（管理者，原本掛在每個分頁底下）／平台幣明細（新分頁，顯示餘額與最近紀錄）。舊的服裝／頭像製作畫面程式碼還在 `page.tsx` 但已不會顯示。
- 工坊 UI 沿用舊服裝頁的樣式：製作單改成卡片（縮圖、預設中標籤、查看／設為預設／刪除按鈕、下拉選單）；上傳畫面用左右兩欄（`control`／`preview`）、`generate` 主按鈕；新增的按鈕與下拉選單樣式寫在 `studio.css`。

## 2026-11-02 服裝頁細修
- 角色工坊分頁最上面顯示自己的平台幣，「角色製作單管理」移到生成角色下方（編號 02）；座位頁改成同樣的卡片樣式（02）；生成紀錄改為 03 並開放所有人查看（管理者才有按鈕：重新打開＝跳到角色工坊開啟該製作單、刪除；移除「編輯」）；平台幣明細編號 04。歷史紀錄 API 多回 `itemId`。

## 2026-11-02 吳冠賢：改版前的服裝（已扣 100 點）轉成角色工坊製作單
- 她 2026/11/2 11:29:58 用舊流程生成「牛仔羽織與兩隻貓」（已含頭部的三視圖、已扣 100 點）。管理者要求代為補其他角度：在服裝生成器資料庫建立一張製作單（`character_jobs` id `bbb5e5db-0541-4daa-836a-0a25b020f754`，帳號 saurman.wu、發佈給 吳冠賢、狀態 views3、三視圖原圖存 KV `char/<id>/views3.png`，沒扣次數也沒再收費）。
- 補其他角度（AI 一張合圖，約 US$0.1）需要 OpenAI 金鑰，只存在 Cloudflare 的 secret、本機沒有，所以還沒跑：到工坊「角色製作單管理」開啟這張 → 對位確認 → 自動補角度 → 確認上線。

## 2026-11-02 吳冠賢：8 角度合圖改用 Codex 代算並放入製作單
- 用本機 Codex（imagegen）依工坊的合圖提示詞算好 `notes/吳冠賢-8角度合圖.png`（1536×1024），存進 KV `char/bbb5e5db-…/grid.png`，製作單 `angles_json` 設旗標 `{"-1":1}`。
- 工坊 `fillGrid`：有旗標且不是「重新生成」時，直接讀現成的合圖、不呼叫 OpenAI；按「開始生成其餘角度」「用此品質整組重算」（force）或 API 重算成功後旗標作廢。
- 待辦：管理者到工坊開啟該張 → 對位確認 → 檢查 8 個角度 → 選發佈給吳冠賢 → 確認上線。

## 2026-11-02 元宇宙：切換人物、角色、圖鑑改實心圖示
- `pixel-plaza/index.html` 新增 `SOLID_ICONS`（role／dex／people）：這三顆 HUD 按鈕用實心圖示（`fill=currentColor`），說明、關閉維持原本的細線圖示。

## 2026-11-02 停用「頭像快照核對」
- `site.js` 的 `snapshotEveryone`（管理者進元宇宙時請遊戲逐一算頭像再上傳）是 2D 版機制；3D 版不會回應，所以每次都跳出「頭像快照核對：遊戲畫面還沒準備好」。改成直接 return。頭像快照現在由角色工坊「確認上線／設為預設」時存好。

## 2026-11-02 角色工坊進來直接是「新增一套角色」
- 進入服裝頁不再自動載入上一次的製作單（要讀很多圖、loading 很久），直接顯示上傳照片的新增畫面；舊的製作單從下方「角色製作單管理」開啟。姓名與可選名單改在背景讀取（`/api/character/seat`）。

## 2026-11-02 Machi 人物換成使用者重新生成的版本
- 使用者提供 12 角度合圖（4 欄 × 3 排，依 0°→330° 順序），切格後依圖集規格（人物高 224/240、腳底離底 6、質心置中）烘焙成 `pixel-plaza/sprites/Machi.png`（60px 格）與 `sprites-hd/Machi.png`（240px 格）。Machi 沒有雲端發佈版，所以直接換本機素材。

## 2026-11-02 Machi 圖集補上正左側、修正背面半圈方向
- 使用者的 12 格圖後半圈方向與前半不連貫（沒有朝左的側面，120/150 朝左、210～270 朝右）。重排：120 用原第 9 格、150 用原第 6 格鏡像、210/240 用原第 6/5 格（朝左的背面）、270/300/330 用 90/60/30 的鏡像（與生成器 270＝90 鏡像的慣例一致）。

## 2026-11-02 角色工坊「設為預設／發佈」對設計師存不進頭像快照
- 原因：工坊一律呼叫 `personaAvatarSnapshot`，後端對元宇宙名單內的設計師（如 Machi）直接拒絕（「設計師請使用元宇宙的頭像快照」），錯誤被吞掉，所以頭像框不會更新。
- 修正（生成器 repo `lib/character.ts` 的 `saveAvatarSnapshot`）：設計師改走 `pixelOfficeAvatarSnapshot`（帶 token、lookKey `char:<jobId>`），企劃／專案同仁仍走個人形象快照。已部署。

## 2026-11-02 Machi 重新生成的角色製作單改成能直接進「檢查」畫面
- 先前只放了成品圖集，工坊打開後把縮小的封面當三視圖、又自己叫 API 生了角度（人物被裁切）。改成與吳冠賢同樣做法：`sheet.png`（對位後三視圖 3×640，人物高 520、腳底 40）＋ `grid.png`（8 角度 4×2，順序 30/60/120/150/210/240/300/330）＋ `angles_json={"-1":1}`、狀態 `angles`，並清掉自動生成的 aNNN 圖。打開後直接是 12 角度檢查畫面，按「確認上線」即可（頭像存檔已修好設計師路徑）。

## 2026-11-02 頭像快照裁切放寬
- 工坊頭像裁切邊長由人物高的 0.5 改為 0.7（`avatarOf`），Q 版大頭只剩臉的問題；Machi 那張製作單的存檔頭像也換成新裁切。

## 2026-11-02 頭像快照裁切放寬
- 工坊頭像裁切邊長由人物高的 0.5 改為 0.7（`avatarOf`），Q 版大頭原本只剩臉；Machi 那張製作單的存檔頭像也換成新裁切。

## 2026-11-02 工坊發佈／設為預設一律更新頭像快照
- 之前只有「本人發佈給自己」才存頭像；管理者代發佈、設為預設給別人時不會更新（吳冠賢的頭像因此沒換，另外當時設計師路徑也被後端擋）。改為每次發佈／設為預設都存：本人走自己的路，管理者替設計師存則用 `pixelOfficeAvatarSnapshot` 帶 `target`。企劃／專案同仁的個人形象仍只有本人能存。
- 吳冠賢、傅思凱兩套的存檔頭像用新裁切（0.7）重做；吳冠賢需由管理者在工坊「設為預設」一次才會套用。

## 2026-11-02 角色製作單管理：預設中的也能「更新頭像」
- 已是預設的那套沒有「設為預設」鈕，頭像存失敗時沒辦法重來。新增「更新頭像」鈕（重新套用這套的頭像快照，失敗會顯示原因）。

## 2026-11-02 頭像裁切再放寬
- `avatarOf` 裁切邊長 0.7 → 0.9 倍人物高（頭約占頭像一半寬，與其他人一致）；Machi、吳冠賢、傅思凱三套存檔頭像重做，需在工坊按「更新頭像」套用。

## 2026-11-02 頭像改以頭部置中
- `avatarOf` 改用頭部水平中心（不含肩上的小雞）置中、髮頂留 10%，邊長 0.8 倍人物高；三套存檔頭像（Machi／吳冠賢／傅思凱）重做，需在工坊按「更新頭像」套用。

## 2026-11-02 頭像再下移 3px
- `avatarOf` 垂直位置再往下 3px（以 160px 頭像計），三套存檔頭像重做，需按「更新頭像」套用。

## 2026-11-02 元宇宙：上廁所依性別優先（3D 版補回）
- 馬桶座位加 `sex`（五樓第一組男廁、第二組女廁；四樓依 `F4.toilets`）。狀態「去廁所」時 `toiletIn(c)`：Anna、Amber、Leona、余采馨、黎子瑄、王藍庭、鄭筱舢優先女廁，其他人優先男廁；順序為「優先性別＋同樓層 → 優先性別 → 同樓層 → 任何空位」。名單在 `FEMALE_STAFF`。

## 2026-11-02 修正：去廁所不跨樓層
- `toiletIn` 沒有固定座位（c.home）的人原本不限樓層，Anna 因此從五樓飛到四樓女廁。改為以固定座位、沒有則以目前所在樓層為準，同層廁所優先；同層優先性別沒位置時先用同層另一邊，最後才跨樓。

## 2026-11-02 元宇宙泡泡：對話與音樂共用一個、寬度固定七字、心情在上方
- 頭上泡泡改成一個框：對話文字在上、音樂列（小播放鈕＋跑馬燈歌名）在下，寬度固定 7em（七個全形字），不再輪流顯示。心情／動態圖示移到泡泡上方，泡泡尾巴朝向頭。

## 2026-11-02 上下班：08:00 全體上班、19:00 全體下班，國定假日也算下班
- 後端早已是 dayStart 8／workEnd 19；元宇宙畫面端的備援值 9 改成 8。企劃／專案（額外人物）原本只判斷週六日，現在 Worker 的 `pixelOfficeState` 會帶 `workday`（含國定假日，不換版本也會帶），畫面據此整批下班。CLAUDE.md 規則同步更新。Worker 已部署。

## 2026-11-02 手動改狀態保留兩小時再回電腦判斷
- 取代 10-11「假日連手動在座也一律下班」與「手動維持到換時段」：手動改過的在座／加班／用餐／廁所／下班，兩小時沒再改狀態（`statusAt`）才恢復電腦判斷——心跳端（`manualExpired`）與離線掃描（`pixelOfficeApplyOffline`）都用同一個 `PIXEL_OFFICE_MANUAL_HOLD_MS`。假日手動在座、閒置兩小時後回到下班。Worker 測試 219 全過，已部署。
- `pixelOfficeState` 現在帶 `workday`（已確認線上回 true；國定假日時畫面端的企劃／專案會整批下班）。

## 2026-11-02 元宇宙：手機雙指縮放
- 畫布加上雙指縮放（Pointer Events，pointerType=touch）：兩指張開拉近、捏合拉遠，與滾輪共用 `camZoom`（0.5～1.9）。第二指落下時取消第一指已設的走路／座位目標，避免縮放時人物亂走。

## 2026-11-03 元宇宙：沒人坐的辦公桌也照上下班時間
- 之前只有企劃／專案人物下班時段會收椅子、桌面變灰，沒人坐的空桌一直亮著。新增 `syncEmptyDesks()`：下班時段（19:00 後、08:00 前、週末、國定假日；全員上班／下班按鈕也算）空桌的椅子收起、桌面灰階、放下班圖示，上班時段還原。擁有者判斷用各人物的 `stationOf`。本機把時間改成 20:00 驗證過。

## 2026-11-03 元宇宙桌面版：點地面不再自動走過去
- `onPick` 對滑鼠（pointerType=mouse）不設走路目標，只處理可點物件（椅子、馬桶、電梯、人物等）；觸控裝置仍可點地面走過去。說明文字同步改。

## 2026-11-03 元宇宙：Machi 走路影格原型
- 新增 `pixel-plaza/sprites-walk/Machi.png`（720×120）與 `sprites-walk-hd/Machi.png`（2880×480）：2 排 × 12 面向（第 1 排左腳出、第 2 排右腳出）。由 Machi 的雲端圖集（v5）用腳部連通區塊位移合成（腳抬高、側面前後張開），不是重畫，只是原型，用來看效果。
- `pixel-plaza/index.html`：`WALK_NAMES = ['Machi']` 的人物載入走路圖集；走路時以 4 格循環（站姿、左腳出、站姿、右腳出）切換，原本的彈跳縮小、搖擺關閉；沒有走路圖的人維持舊的彈跳搖擺。
- 之後若要擴到其他人：把名字加進 `WALK_NAMES`，圖集用 `sprites-walk*/名字.png`；若雲端圖集更新要重生走路圖。

## 2026-11-03 元宇宙：走路影格搭配彈跳搖擺
- 有走路影格的人物（目前 Machi）走路時，彈跳與搖擺維持原本的幅度，與腳步四格循環同時作用（先前為了配合走路影格把它關小／關掉）。

## 2026-11-03 元宇宙：Machi 走路圖改用 Codex 生成的 14 張
- 取代先前用腳部位移合成的走路圖（太生硬）。以 Machi 雲端圖集（v5）的站姿為底，用 Codex 內建圖片編輯生成 0°、30°、60°、90°、120°、150°、180° 各兩張（A＝左腳前、B＝右腳前）；210°～330° 用鏡像並交換左右腳。
- `pixel-plaza/sprites-walk(-hd)/Machi.png` 重新輸出（2 排 × 12 面向）。走路邏輯不變（站姿、A、站姿、B 四格循環＋彈跳搖擺）。
- 已知小瑕疵：鏡像的角度（210°～330°）肩上小雞／髮絲左右與原站姿略有差異；120° B 步態含蓄、150° A 腿部交疊偏緊（Codex 自評）。
- 生成素材（14 張原檔、提示）留在本機暫存，未入庫。

## 2026-11-03 元宇宙：新版本自動更新改為閒置後才重新載入
- 原本偵測到新版本（ETag 變）2.5 秒後就重新載入，常打斷操作。改為：偵測到新版後等使用者 60 秒沒有操作（點擊、按鍵、滾輪、觸控）才重新載入；檢查頻率 60 秒→20 秒。

## 2026-11-03 元宇宙：辦公室流浪貓「橘子」第一版
- 3D 五樓新增一隻全員共養的貓：位置由時間表決定（每 75 秒一時段、固定種子，所有人看到一樣，不用後端同步）——早上門口、午餐茶水間、夜間／週末睡紙箱，其餘時間睡空椅子、趴沒人的桌子、散步、偶爾突然暴衝再裝沒事。
- 互動：叫牠、摸摸、餵點心、逗貓棒、安靜陪伴；碗（茶水檯前）倒飼料／換水；冰箱面板新增「貓咪專用區」（貓飼料、貓零食、逗貓棒）。陌生人叫牠只得到回頭，熟人會小跑步過來；睡覺時一直摸牠會走開；吃飽拒絕點心；每天每種互動前幾次才增加進度。熟悉的人（信任度 ≥ 25 且餵過 3 次以上）登入後 5 秒，貓會從遠處走來蹭腳。
- 進度兩條：辦公室歸屬感（全員共用，決定活動範圍與成長事件）、個人信任度。Worker 新增 `pixelOfficeCat`（`cat:<名字>`、`cat:office`），**需要 `wrangler deploy`**；未部署時前端以 localStorage 暫存。
- 設計理由：不做最愛排行榜；週末有自動餵食器、貓不會餓病；位置不經後端，所以沒有同步延遲，也不增加後端寫入。細節見 `pixel-plaza/MAINTENANCE.md` §11、`UI-SPEC.md` §9.5。
- 驗證：`node --check`、本機瀏覽器看過睡紙箱／睡椅子／吃飯／餵點心／逗貓棒流程與面板；後端用 tsc 檢查（只剩原本測試檔的既有型別錯誤），沒打真實後端。

## 2026-11-03 元宇宙：走路圖擴到 Anna、Leona、Amber、Noise、余采馨
- Anna：Codex 生成的 14 張（同 Machi 流程）。Leona、Amber、Noise、余采馨：改用使用者的 ChatGPT（Chrome）一次生成 7×2 走路精靈圖（附該角色 7 個站姿角度當參考），下載後去白底、依站姿的高度與位置正規化成 240×240，210°～330° 用鏡像並交換左右腳，輸出到 `pixel-plaza/sprites-walk(-hd)/名字.png`。
- `WALK_NAMES` 加入這些人；其餘人（吳冠賢、廖秦葦、李明庭、王藍庭、鄭筱舢、黎子瑄、傅思凱）生成中。Codex 因工作區點數用盡中斷。

## 2026-11-03 元宇宙：走路圖擴到全員（廖秦葦除外）
- 吳冠賢、李明庭、王藍庭、鄭筱舢、黎子瑄、傅思凱：同 Leona 流程（使用者的 ChatGPT 一次生成 7×2 走路精靈圖→下載→去白底→依站姿高度與位置正規化→鏡像補 210°～330°），`WALK_NAMES` 現含 12 人。
- 廖秦葦刻意不加：角色是騎在兔子上，生成的「走路」變成坐姿亂擺，不適用；維持原本彈跳搖擺。
- 已知小瑕疵：李明庭 60° 那格膚色偏淡（ChatGPT 生成不一致），之後可重生該格；鏡像角度的髮絲／配件左右與站姿略有差異。
- 工具（本機暫存，未入庫）：`proc.py`（切格＋去背＋正規化）、`assemble.py`（合圖集）。

## 2026-11-03 元宇宙：李明庭走路圖整組重生（膚色）
- 先前那組只有 60° 一格是原本的淡粉膚色，其餘六個角度被畫成橘色（原先誤判成 60° 偏白）。重新用 ChatGPT 生成並在提示明確要求淡粉米膚色，14 格膚色一致，整組取代 `sprites-walk(-hd)/李明庭.png`。

## 2026-11-03 元宇宙：傅思凱人物換新（依大頭娃娃照片）＋走路圖
- 傅思凱大家覺得不像，依使用者給的大頭娃娃照片（沒有鬍子）重做：用使用者的 ChatGPT（Chrome）以照片＋Machi 圖集當畫風參考，生成 6×2 共 12 角度站姿精靈圖，去白底後依同一比例排成 12 格圖集（60／240 px），直接寫入雲端 KV `charpub/傅思凱/atlas(.png|-hd.png)` 並把 `character_published.version` 加 1（2→3）。舊版圖集備份在本機暫存。
- 走路圖：以新圖集重生 7×2 走路精靈圖，`WALK_NAMES` 重新加入 傅思凱（換人物期間曾暫時移除，避免走路圖與新造型不一致）。
- 首頁頭像快照尚未更新：需在工坊對該角色按「更新頭像」。

## 2026-11-03 元宇宙：看別人走路改為內插播放（不再一頓一頓）
- 原因：`remoteStep` 一直「追最新收到的座標」，座標約 0.2～0.5 秒才到一次且網路延遲不一，走到定點就停、新座標到又暴衝，看起來像瞬間移動。
- 改法：`remoteFromState` 把每次收到的位置存成時間序列樣本（以伺服器時間 `floor4At`），`remoteStep` 以固定延遲 `REMOTE_DELAY_MS`=380 ms 在前後兩樣本間線性內插播放；本機與樣本時間的差取最小值，網路抖動不影響；停了一陣子再動時先補一個停在原地的樣本，避免從舊位置慢慢滑過去；走路動畫狀態用平滑後的速度判斷（不再在 0／走路間閃動）。
- 發送端 `pushPosition`：停下來後也補送最後位置（原本最多 45 秒才補），避免對方少一小段再瞬間補上。
- 測試：無頭瀏覽器模擬 4 單位/秒直走、250 ms 一個樣本、60～240 ms 隨機延遲，無停頓、無倒退（該環境只有約 10 fps，未能量化平滑度）。
- 另：`window.__plaza` 多暴露 `remoteFromState` 供測試。

## 2026-11-03 元宇宙：沒有座位的人物不因用餐／下班而隱藏
- 使用者：人物隱藏只有在座（有座位）的人物需要設定，沒位置的不需要。`applyStatus`：用餐／下班／休假／出國／公出的隱藏只套用在有座位（`c.home`）的人物與操控中的自己；沒有座位的額外人物（例如傅思凱）一律顯示並在辦公室自由走動。

## 2026-11-03 元宇宙：午餐時段「走動即解除用餐」
- 使用者規則：設計部午餐時段只有電腦沒心跳（離線或閒置）才顯示用餐；有心跳或在元宇宙走動就解除，心跳又停了再切回用餐，直到午休結束。
- 心跳端本來就有（離線→`pixelOfficeApplyOffline`、閒置≥5 分→`pixelOfficeWorkStatus`、連續在電腦前→`pixelOfficeBackAtDesk`）；這次補上缺的「走動」：`pixelOfficeUpdate` 收到位置（x/y/fx/fy）且目前是用餐、時間規則算出來是在座時，改回在座（來源 auto）。後端需 `wrangler deploy`。

## 2026-11-03 元宇宙：道具圖集沒載完不放道具（修四樓走道出現 🦆 綠頭鴨）
- 使用者回報四樓走道看到的鴨子不是圖鑑的圖案。原因：`syncFun` 只檢查 v1 圖集，`prop_*`（含小黃鴨）在 v2 還沒載好時退回 emoji 🦆；而掉落物位置由時段種子決定，之後也不會重畫。現在兩張圖集都載好才放道具。

## 2026-11-03 元宇宙：開場先讀狀態，走路圖集延後下載
- 使用者回報進來要等很久、人物讀到狀態後才「瞬移」回座位。後端回應只要約 0.6 秒，慢的是開場下載：走路圖集（HD 約 14MB）在建場景時就同時下載，和必要的圖搶頻寬，拖慢「場景＋角色載完 → 第一次讀狀態」。
- 改為：走路圖集排進 `walkQueue`，等第一次狀態讀完（`startLiveSync` 之後）才 `startWalkLoad()`；之後才加入的人物直接載。本機 headless 驗證 12 位的 walkTex 都載得到。

## 2026-11-03 元宇宙：載入畫面先把圖下載完＋輪播小語錄
- 使用者同意：在載入畫面就把畫面所需的圖大致下載完，進站後不用再等；載入久一點就多放語錄。取代前一則「走路圖集延後下載」的做法。
- 走路圖集（`walkLoads`）改成開場就載，並在讀完出勤狀態後等它們載完才進站（顯示「載入走路動畫」進度，最多等 30 秒，網路太慢就先進站）。
- 載入條下方新增 `#tTip`：20 則小語錄，每 3.8 秒淡入淡出換一則（`LOAD_TIPS`／`startLoadTips`），進站時（`showTitleCard`）停止並隱藏。

## 2026-11-03 元宇宙：開場讀取提速（出勤狀態提早送出、素材平行下載）
- 使用者要求狀態也在載入畫面提早讀、並整體優化讀取。以前的順序幾乎是串行：場景素材 → 建場景 → 道具圖集（v1、v2 各自串行）→ 零食圖 → 角色 → 才第一次讀出勤狀態 → 走路圖集。
- `earlyState`：script 一開始就送出 `pixelOfficeState`，`pollOnce` 第一次（`live.version === 0`）直接用，沒拿到再照舊 fetch；載入畫面結束前人物位置／狀態已就位。讀狀態逾時由 4 秒放寬到 6 秒。
- `buildOffice` 一開始就同時下載道具圖集（`loadFunArt` 改為 v1／v2 與 json 平行）和零食圖，後面只等結果。
- 走路圖集在 script 開頭以低優先 `fetch` 暖機放進瀏覽器快取，`addChar` 再載時直接吃快取；進站前仍會等它們載完（上限 30 秒）。
- 本機（8787 埠、寫入請求攔截）驗證：13 位人物都吃到線上狀態、12 位走路圖集到位、無錯誤。

## 2026-11-03 元宇宙：HD 人物圖集改 WebP（冷快取進站約 22MB → 約 6MB）
- 使用者用無痕模式（沒快取）進站，狀態仍慢近十秒。用 headless Chrome 對線上站限速 10 Mbps 量測：進站要 21.8 秒、共下載約 22MB，其中走路圖集 HD 14MB、角色 HD 圖集 7MB；出勤狀態 3.5 秒就回來了，卻要等整批下載完才套用。
- `sprites-hd/*.png`、`sprites-walk-hd/*.png` 各轉一份 `.webp`（quality 92、alpha 100；與 PNG 平均差 1/255，只有邊緣有差）：走路圖集 14MB → 約 3.6MB，角色圖集 7MB → 約 1.5MB。程式改讀 `.webp`（`url()`、走路暖機、`addChar`）；PNG 檔保留（雲端角色仍由 API 回 PNG，未動）。
- 進站前等走路圖集的上限由 30 秒降到 10 秒。

## 2026-11-03 元宇宙：辦公室貓改用像素貼圖（三花貓，10 個姿勢）
- 使用者請 ChatGPT 網頁版生成貓的三視圖（站立、走路 A／B、坐、香包、睡覺、吃、奔跑、理毛、翻肚）；`tools/build-cat-atlas.py` 去背、切成 正／側／背、依腳底對齊，輸出 `pixel-plaza/assets/cat/cat-atlas.webp`（約 1.5MB）與 json。
- `index.html`：`catBuild` 改成面向鏡頭的貼圖平面，`catPose` 依貓與鏡頭的相對角度挑視角、依動作挑姿勢（走路兩格交替、奔跑彈跳、紙箱睡 sleep／椅桌趴 loaf）；移除方塊模型與 1.4 倍縮放；新增 `__cat.force()` 除錯。位置、時間表、互動、進度全沒動。
- 驗證：本機預覽看過紙箱睡覺、走路（左右鏡像）、坐正面、理毛背面、奔跑側面、站立，點貓能開面板，沒有新的主控台錯誤。三視圖原圖放 `pixel-plaza/ai-views/cat-sheets/`，不進 Git。
- 外觀是三花貓，名字還叫「橘子」，等使用者決定是否改名。

## 2026-11-03 元宇宙：貓咪「大家來取名」投票
- 使用者決定貓要改名，改成讓同仁提名、投票，票數最高的名字就是貓的名字。貓在定案前暫稱「無名小貓」，所有文案的貓名改讀 `CAT.name`。
- Worker：新增 `worker/src/cat-naming.ts`（提名／投票／結算／管理者移除與提前結算的純邏輯）＋ `worker/test/cat-naming.test.ts`（7 個測試通過），`pixelOfficeCat` 加 `name*` 系列 op，狀態存 `cat:name`。**需要 `npx wrangler deploy`**。
- 前端：貓面板加「幫牠取名字」區塊；定案後名字換成得標者；進站時若還沒投票會提醒一次；輸入框打字不再讓角色走動。
- 規則（我替使用者定的預設，可改）：投票期 7 天、每人最多提名 2 個、1 票可改、同票取較早提名、到期沒票延 3 天。本機用覆寫 `fetch` 的假後端驗證過提名、投票、定案的畫面；真實後端待部署後驗證。

## 2026-11-03 元宇宙：貓的紙箱不再卡進會議室玻璃牆
- 原本只用 blocked()（點取樣）檢查紙箱位置，抓不到薄玻璃牆，紙箱被擺到牆上。改成和所有碰撞矩形做矩形重疊檢查（也避開貓碗），從偏好位置往外找最近的空地；`index.html` 的 `catInit`。

## 2026-11-03 元宇宙：進站直接綁定登入帳號的人物
- 使用者回報進站後要先點人物才能走。原因：`meName()` 只拿顯示名稱（`designRequestEditorDisplayName`，優先於帳號）去比人物名，顯示名稱不是人物名（例如中文全名）就當成訪客，沒有自動選自己；管理者要自己點人物才能操控。
- `meName()` 改成依序試：交接的名稱、帳號（`user`，站上登入時一併記下）、信箱前綴，並且角色工坊發佈的額外人物也算。
- 本機驗證（模擬站上登入：帳號 Machi、顯示名稱「陳先生」，寫入請求攔截）：舊版按 D 不會動，新版進站即入座並可直接走動。

## 2026-11-03 元宇宙：貓面板叉叉對齊、點外面收起；貓加黑色粗輪廓
- 面板的叉叉被 `.fr-x` 的 `height:28` 壓成橢圓、和標題不對齊：`#catP` 專用樣式改成 34×34 正圓、固定在右上角。
- 面板現在點外面、按 Esc、或人走出 7 單位外就自動收起（不必按叉叉）。
- 貓的圖集每個姿勢外圍加 10 px 近黑色（#1a1410）粗輪廓（`tools/build-cat-atlas.py` 的 `OUT`），格子變成 397×259、腳底離格底 14 px，`index.html` 的常數同步更新。

## 2026-11-03 元宇宙：貓的黑輪廓減少約 1 px
- 圖集輪廓 `OUT` 由 10 改 7（畫面上約少 1 px），格子 391×253、腳底離格底 11 px，`index.html` 常數同步。

## 2026-11-03 元宇宙：離開後人物停在原地，下次進站接著走
- 使用者回報操控人物離開後，人物會自己回座位坐好；要的是停在哪就待在哪，直到下次進站銜接同一個位置。
- 原因有兩個：①離開網頁（`pagehide`）會送 `floor:5` 把後端記的位置清掉；②別人的畫面超過 3 分鐘沒收到回報就放掉位置（`REMOTE_STALE_MS`），人物改回座位。
- 改為：離開時不再清位置；位置保留一天（新增 `REMOTE_PARK_MS`），超過 3 分鐘沒回報只算離線（`remoteParked`），人物維持原地。離線停住的人若狀態變成開會／廁所仍照狀態安排；下班／休假等照舊隱藏；「全員下班」只把真的在線的人算進來。自己下次進站沿用原本的「最後位置」還原（一天內）。
- 本機驗證：餵一筆 10 分鐘前的位置，3.5 秒後人物仍在該處、沒回座位。

## 2026-11-03 元宇宙：手動離開馬桶就解除「廁所」狀態
- 使用者回報手動點廁所、人物走進廁所後，自己走開狀態仍是廁所。新增 `releaseToilet`：操控中的人物從馬桶起身（`sitting.kind === 'toilet'` 變成沒坐）且狀態是廁所時，改回在座並送 `status:'auto'` 交還電腦判斷（沿用 `autoPendingUntil` 25 秒保護），人物留在原地、不拉回座位。
- 本機驗證（寫入攔截）：入座馬桶 → 按 A 走開 → 狀態變在座，並送出一筆 `status:auto`。

## 2026-11-03 元宇宙：冰箱格子對齊＋台灣味零食＋視窗點外面／走動自動收合
- 冰箱按鈕沒對齊：圖示用 28px 圖乘 1.6 倍（44.8px）切圖，每格差 0.8px，越後面的圖越偏、會切到隔壁格。改成整數倍 42px（`i * 42`），每格固定高 76px、圖示 42px＋名稱單行 18px 置中。
- 零食飲料換成台灣味（沿用原圖示與庫存代號，後端不用動）：可樂果、孔雀餅乾、大白兔、黑松沙士、排骨便當、蠻牛、肉燥麵、冰美式、77巧克力等；原本綠色小怪物杯的 `expired` 改為「過期手搖飲」（喝到過期三週、杯底珍珠在動），拿取時的隨機驚喜文案也一併改。
- 視窗收合：冰箱、圖鑑、說明新增「點視窗外面」與「人物走動超過 0.5 單位」自動收合（貓咪面板本來就有）。
- 本機驗證：截圖確認格子對齊；開冰箱後點外面會收、再開後走動會收（寫入請求攔截）。

## 2026-11-04 元宇宙：人物卡住不能動——有操作就自動解除「用餐／下班」等離開狀態
- 回報：很多人進站後或玩一陣子，人物突然無法移動，要點物件或做別的操作才恢復。原因：本人操控的人物若被後端判成用餐／下班／休假／出國／公出（用餐、下班常是依電腦心跳或時間規則自動判的），人物會被隱藏，且 `updateGameplay` 與 `pushPosition`、點冰箱／電梯全部因 `AWAY.has(player.status)` 被擋，等於卡死；先前在後端加的「走動即解除用餐」也因為人走不動而觸發不了。
- 新增 `releaseAway(c)`：本人有走動輸入（鍵盤／搖桿／點地面目標）、或點冰箱／電梯時，若狀態在 `AWAY`，立即改回在座（`status:'present'` 手動指定，兩小時內不被自動蓋掉）、回到座位並可以走；25 秒內（`autoPendingUntil`）不被舊資料蓋回，3 秒內不重複觸發。
- 本機驗證（寫入攔截）：人物狀態設為用餐（隱藏）→ 按 D → 人物出現、狀態變在座、送出 `status:present`。

## 2026-11-04 元宇宙：企劃部／專案部同仁照時間規則上下班
- 回報：下班時間企劃部、專案部的人物還坐在座位上。原因：這 7 位同仁（廖秦葦、李明庭、鄭筱舢、吳冠賢、余采馨、黎子瑄、王藍庭）沒有電腦心跳，後端狀態永遠是「在座」；2D 版時前端有套時間規則，3D 版只套給角色工坊的額外人物，漏了他們。
- `syncExtraStatus` 新增 `STAFF_NAMES` 迴圈：照 `simStatus(true)`（午休用餐、19:00 後／假日下班；全員上班／下班按鈕也算）。手動指定、行事曆狀態（會議／休假／公出）、本人正在線上時不動。
- 本機覆寫 `Date` 驗證：20:30 七位全部下班（隱藏）、10:00 全部在座、12:30 全部用餐；設計部五位照後端心跳狀態，沒受影響。

## 2026-11-04 元宇宙：視角 360° 旋轉（比照 PokéBonk）
- 滑鼠右鍵按住拖曳旋轉視角（`camYaw`），Q／E 持續旋轉、R 回正；手機兩指橫向滑動（與捏合縮放同時）。滾輪縮放沿用。
- 鏡頭位置改為繞人物取（`camOff`），選人／搭電梯換層時的鏡頭跳轉也套同一個偏移；WASD／搖桿方向相對鏡頭旋轉（W＝遠離鏡頭）。
- 2D 圖片貼的擺設與道具（`billboards`）改為依鏡頭轉向，不會轉到側面變成一條線；人物本來就有 12 角度會依鏡頭挑格。
- 本機驗證：右鍵拖曳後鏡頭從南邊轉到西邊約 90°、按 W 往鏡頭前方走、按 R 回正；截圖確認 3D 桌椅與人物轉向正常。尚未逐一檢視的：鏡頭轉到北側時被牆／家具遮住的情況、投影幕畫面角度。

## 2026-11-04 元宇宙：貓咪各人畫面同步（共用歸屬感＋伺服器時間）＋空地左鍵拖曳旋轉
- 貓的行程（`catAt`／`catPlan`）本來就由時段種子決定、應該每個人一樣，但兩個輸入因人而異：①歸屬感 `catOffice.belong`（決定貓去哪些地方）只在本人做貓互動時才從雲端讀、其餘是各人本機存檔，訪客根本沒讀＝等級 0；②用的是各人電腦時鐘 `Date.now()`，時鐘差幾十秒貓就差一段路／一個動作。
- Worker `pixelOfficeState`（含 `unchanged` 回覆）新增 `serverNow` 與共用的 `catOffice`（belong／bowlAt／waterAt）；前端每次輪詢套用，貓、貓碗、道具時段（`dropsNow`／`notesNow`／`poopsNow`）改用 `syncNow()`（本機時鐘＋與伺服器的差，扣掉往返延遲一半並平滑）。
- 本機驗證（兩個獨立瀏覽器，一個登入、一個訪客且時鐘快 90 秒）：同一時刻貓的位置差在幾個像素內、姿勢與行為相同、歸屬感都是 25。仍未同步的：只有互動者看到的本機動作（貓走向你、蹭腳、吃點心、逗貓棒）。
- 視角旋轉另外支援「在沒有物件的空地按住滑鼠左鍵拖曳」（Mac 觸控板不好按右鍵拖曳）；說明面板文字同步更新。
- 注意：這次 Worker 第一次部署後線上沒生效，重新 `wrangler deploy` 才生效（確認 `serverNow` 有出現在回應）。

## 2026-11-04 元宇宙：滑鼠靠左右邊緣自動轉視角（不用拖曳）
- 使用者要求視角跟著滑鼠左右轉、不需要拖曳。滑鼠在畫面左／右 22% 邊緣區時持續轉動（越靠邊越快，最快約 1.8 rad/s），在中間不動；滑鼠移到左邊＝視角往左轉、右邊往右轉。手機（觸控）不套用。
- 滑鼠在 HUD 按鈕、面板上方時（不在畫布上）不會轉；角色頁面、冰箱、圖鑑、說明開著時暫停；拖曳旋轉中也不疊加。說明面板新增「滑鼠靠邊自動轉視角」勾選（預設開，存 localStorage `plazaMouseTurn`）。
- 本機驗證：滑鼠在中間鏡頭不動、移到左邊 1 秒鏡頭轉約 33°、回中間停住、移到右邊反方向轉。

## 2026-11-04 元宇宙：改成鎖定滑鼠轉視角（PokéBonk 式），移除靠邊自動轉
- 使用者不要「滑鼠靠邊感應」，要像 PokéBonk 直接鎖定滑鼠、左右移動就轉。PokéBonk 進遊戲前有「驗證你是真人」，不能代為通過，沒實際操作；依一般 3D 網頁遊戲的鎖定滑鼠做法實作。
- 在空地點一下 → `requestPointerLock()` 鎖定，畫面中央出現小圓點（游標）；鎖定中 `movementX` 直接轉 `camYaw`（0.0035 rad／px）；左鍵點擊改為點畫面中央（對準椅子、冰箱、人物再點就互動）；Esc 解除。打開面板（冰箱、貓、圖鑑、說明、角色頁、輪盤）時自動解除，游標才點得到。右鍵拖曳、Q／E、R、手機兩指仍保留；刪除靠邊轉與其勾選框、空地左鍵拖曳。
- 本機驗證：點空地後 `pointerLockElement` 成立、圓點出現；模擬鎖定中 `movementX` 累積 400px，鏡頭轉約 80°。實際滑鼠移動手感（headless 無法產生）尚待使用者確認。

## 2026-11-04 滑鼠鎖定：點畫面任何位置即鎖定
- 查證 PokéBonk 鏡頭其實固定、無 pointer lock；使用者選擇維持鎖定轉視角並簡化：進廣場後第一次點畫面任何位置（不限空地）就鎖定，Esc 解除後再點一下即重鎖。瀏覽器規定鎖定需要一次使用者點擊，無法完全自動。

## 2026-11-04 視角旋轉改回拖曳
- 使用者試用後不喜歡鎖定滑鼠：移除 pointer lock／中央圓點，改回「空地按住左鍵或右鍵拖曳」＋Q／E／R；說明文字同步。

## 2026-11-04 離線的人狀態「廁所／會議」卻停在座位
- 原因：人已離線（超過 3 分鐘沒回報）時，`applyStatus` 會清掉 `c.remote` 再依狀態把人放進廁所／會議室，但下一次輪詢 `remoteFromState` 又用舊位置（座位）重建 `c.remote`，人被拉回座位。
- 修正：`remoteFromState` 在「久沒回報且狀態為廁所／會議」時不再重建 remote，改由狀態安排位置。

## 2026-11-04 傅思凱（角色工坊額外人物）每個人看到的不同
- 原因一：額外人物清單（`CHAR_API`）只試一次、4 秒逾時，失敗就整批丟掉，那位使用者畫面上就沒有傅思凱。改為重試一次（5s／8s），仍失敗用 localStorage `plazaCloudChars` 上次的清單。
- 原因二：沒座位的人是每個瀏覽器各自亂數走動（樓層、目的地、時間都不同）。改成依伺服器時間（`syncNow`）決定：30 秒一格、5 格一個區塊，樓層與目的地用 `rng(名字+區塊)` 決定，路徑由 `findPath` 算出再依時間沿路走，所有人同一時刻看到同一位置（做法同貓咪）。
- 驗證：兩個瀏覽器（時鐘差 90 秒，一個 Machi、一個訪客）同時讀取，傅思凱位置、樓層一致。

## 2026-11-04 Leona 人物偏小、頭像太小
- 圖集量測：Leona 頭寬 123（Machi 143、Amber 142、Anna 138），整體高度相同但頭較小，站在一起顯得小。`CHAR_SCALE = {Leona:1.1}` 放大 10%（`updateSprite` 套用）。
- 頭像（`avatarURL`）原本固定裁切，頭小的人縮在圈裡且偏位；改成量這個人正面圖的頭頂與頭寬，依 Machi 的比例（頭寬×1.105）置中裁切，五人頭像大小一致。

## 2026-11-04 跑步加速
- 跑步移動速度 5 → 7（`moveChar`），跑步腳步動畫頻率 16 → 26（`updateSprite`）；遠端玩家的內插追趕速度與動畫判斷同步調到 7，別人看到的跑步也一樣快。走路速度與動畫不變。

## 2026-11-04 廖秦葦（聖誕樹造型）人物偏小
- 圖集高度與其他人相同，但頭身比造成視覺偏小；`CHAR_SCALE` 加入 廖秦葦:1.18。

## 2026-11-04 角色工坊新增人物：第一次免費，之後每個扣 100 平台幣
- 問題：`/api/character/start` 新建製作單完全沒接平台幣，任何人都能無限新增。
- 修正（生成器 repo `site-source/app/api/character/start/route.ts`，已 `deploy:cloudflare`）：沒帶 jobId 的新製作單，若該帳號沒有任何製作單、也沒在 `character_first_free`（新表）登記過 → 免費並登記；否則呼叫 `coinReserve`（ref＝製作單 id，100 點，餘額不足回 402、登入過期 401）。生成失敗 → `coinRefund` 並刪除該製作單（避免失敗後用同一張免費重試）。管理者若沒有平台幣帳戶不扣（沿用 coinReserve 規則）。同一張製作單的重新生成（jobId）仍照原本次數限制，不另扣。
- 已知限制：帳本備註沿用「AI 服裝生成」字樣（要改需動 Worker `coinReserve` 備註）；前端還沒在按鈕上提示「將扣 100 點」，餘額不足時才顯示錯誤。

## 2026-11-04 loading 頁先把人物狀態、位置定位完成；語錄去 emoji
- 新增 `settleChars()`：loading 收尾（出勤狀態讀完後、顯示標題卡前）把所有遠端人物直接放到回報位置、清掉內插緩衝、該坐的坐下，進站後不再有人走動／回朔。狀態讀取等待上限 6 → 12 秒。
- 載入語錄（`LOAD_TIPS`）全部移除 emoji。
- 驗證：以 Machi 進站，進站後等 8 秒比對 13 個人物位置與狀態，只有沒座位的傅思凱（依伺服器時間同步走動，設計如此）在動，其餘完全不動。

## 2026-11-04 訪客進站人物都在座位、狀態與位置進站後才補上（真正原因）
- 上一則「離線的人回座位」是誤判，已 revert（使用者要的是人物在哪就停在哪）。
- 真正原因（用偵錯 log 查到）：WebSocket／其他提早的 `pollNow()` 在人物還沒建完（只有 8 人）時就把第一份完整狀態吃掉了，Machi、Leona 等後建的人物沒接到；之後再讀只拿到 `unchanged`，狀態與位置進站後才慢慢補上。而且 `pollNow()` 正在讀取時直接 return，loading 的「等讀完」其實沒等。
- 修正：`pollNow()` 改為回傳進行中的同一個 Promise；loading 在人物都建好後 `live.version = 0` 強制完整讀一次再等它讀完。
- 驗證：訪客進站，Machi 在四樓最後位置、Anna 在最後位置、Amber／Leona 午休隱藏、Noise 坐著，與後端資料一致，進站後 8 秒內無人移動（除傅思凱同步走動）。

## 2026-11-04 走動時偶爾跳「位置同步失敗」
- 位置回報（`pushPosition`）一次失敗就跳訊息；網路偶發抖動（fetch 失敗）也會觸發。改為自動重送最多 2 次（400／800ms）、失敗後下一輪補送最新位置，連續 3 組都失敗才提醒（20 秒內不重複）。真正連不上時仍會顯示原因。

## 2026-11-04 地上道具走動時突然消失又出現
- 原因：`updateCover()` 每 250ms 檢查，只要道具在畫面上落進任何人物的範圍，就把道具 `visible = false`；人物一走動，道具就一下消失、一下出現。
- 修正：不再隱藏。被人物擋到的道具改成畫在人物後面（`depthTest/depthWrite = false`、`renderOrder = -5`），人物仍蓋在道具上面，沒被擋到就恢復原狀；只在狀態改變時才更新材質。
- 驗證：Machi 走動 6 秒、每 100ms 取樣 8 個地上道具，任何時刻都沒有道具被隱藏（以前會）；最多 6 個處於「畫在人物後面」狀態，無錯誤。

## 2026-11-04 角色頁面「說點什麼…」輸入框打字打到一半打不了
- 原因：角色頁面（`renderCharPage`）每次後端有新資料（`applyStories`）就整個 `innerHTML` 重畫，輸入框被換成新的、焦點與游標掉了，後面打的字進不去。管理者工具（`renderAdmin`）同樣。
- 修正：新增 `keepFocus()`，重畫前記下焦點的輸入框 id 與游標位置，重畫後還給同一個輸入框。
- 驗證：模擬每次輪詢都有新版本，逐字輸入「今天天氣很好我想說很多話」：修正前只打進「今天天氣很好我想」就停；修正後整句進入且焦點維持在輸入框。

## 2026-11-04 對話框寬度依字數自動調整
- `.cui-bub` 原本固定 `width:7em`，字少時一大塊空白。改為 `width:max-content`（最小 1.5em、最大 11em，超過自動換行）；有音樂的泡泡（`.hasmus`）維持固定 9em（歌名跑馬燈需要）。
- 驗證：「hi」寬 43px、「幫我找上衣」87px、「我的貓叫不驚」99px，音樂泡泡 137px。

## 2026-11-04 點人物改為「快速卡片」、角色視窗只留低頻功能
- 新增快速卡片（`wheelOpen` 改寫）：點自己的人物，人物右側展開小卡——常用狀態 4 個＋「更多」、心情 4 個、一句話輸入；選完即收並 toast 確認；靠邊自動換邊、不超出畫面；走動／點外面／Esc 收合。原圓形輪盤移除。
- 角色視窗本人只留音樂、限時動態、管理者工具；心情與留言只在管理者代操作別人時顯示。
- `renderCharPage` 改為資料簽章比對，沒變就不重畫（`radial.dataset.sig`），並保留 `keepFocus`；`radialOpen` 強制重畫。
- 驗證（自動化瀏覽器，模擬每次輪詢都有新版本）：點人物開卡、「更多」展開 5 個、選用餐寫入 `{status:lunch}`、心情寫入 `{mood:joy}`、逐字輸入一句話後 Enter 寫入 `{message}`、走動收卡、角色視窗只剩「音樂／限時動態」，無錯誤。UI-SPEC §5.5／§5.6 已改寫。

## 2026-11-04 管理者工具：上下班切換與上下班設定合併
- `renderAdmin()` 原本三張卡（全員上班／下班、上下班設定、處罰）改為兩張：「上下班」（目前模式＋切換鈕同一列、兩個勾選同一列、五個時段排成一列、儲存時段）與「班長：處罰」。
- 功能與呼叫（`pixelOfficeAllWork`、`savePixelHours`、`pixelOfficePunish`）不變；管理者視窗約少一張卡的高度。
- 驗證：自動化瀏覽器開啟管理者工具，兩張卡正確顯示、無錯誤；沒有實際送出儲存／切換（寫入被攔截）。

## 2026-11-04 元宇宙跟著網站深色模式：地板、背景、燈光變暗
- 網站切換深淺模式時本來就會對內嵌的 `uniFrame` 送 `postMessage({type:'pixelOfficeTheme', theme})`，元宇宙沒接。新增 `applyTheme()`：地板貼圖換深灰藍方格（`#2b323a／#252b32`）、背景 `#141a20`、半球光與主光變暗偏冷；進場時讀 `localStorage designRequestThemeV1`，並接收 `pixelOfficeTheme` 訊息與 `storage` 事件，切換即時生效。
- 驗證：自動化瀏覽器送深色／淺色訊息，地板與背景正確切換、無錯誤（截圖確認）。
- 已知：少數純白物件（會議室的白牆塊）不受燈光影響，深色模式下仍偏亮，另案處理。


## 2026-11-04 貓咪餵食流程簡化
- 使用者反映：要先去冰箱拿飼料／零食再倒進碗裡太繁瑣，逗貓棒放冰箱也怪。
- 移除冰箱「貓咪專用區」與 `catInv` 庫存流程；點碗直接加飼料（空了）或換水，餵點心、逗貓棒直接在貓面板按，按鈕顯示今天剩餘次數。進度增益與每日上限（`CAT_GAIN`／Worker `CAT_CARE`）不變，Worker 不需重新部署。


## 2026-11-04 貓碗改圓形、逗貓棒加入玩家互動
- 飼料碗與水碗由方盒改成圓碗（CylinderGeometry，含黑外框）。
- 逗貓棒：玩家手上會出現一支棒子，紅球繞著玩家甩動（`catWandUpdate`，球遇障礙物會換角度），貓追著球跑，玩家自動面向貓。仍只有操作者本人看得到。


## 2026-11-04 貓碗食物時有時無
- 原因：每次輪詢伺服器狀態會直接覆蓋本機的 bowlAt／waterAt，伺服器值較舊（或剛餵完還沒寫入）就讓碗變空。改成取較新的時間（Math.max）。


## 2026-11-04 茶水間零食黑外框變細
- 零食貼圖的黑外框粗度 `outlined(raw, 18)` 改為 10（原圖像素），畫面上約細 1 px，兩處（四樓茶水間、五樓茶水間）一起改。


## 2026-11-05 手動解除下班後，下線幾分鐘自動回下班
- 原因：下班後手動改成在座／加班的人，要等「兩小時沒再改狀態」才會回到下班，離開電腦後人物還掛在座位上。
- 做法：`pixelOfficeApplyOffline` 判斷手動保留時，若該手動狀態是「電腦開著時改的」（statusAt 不晚於最後心跳），且電腦離線超過 5 分鐘後應為下班，就直接回下班；離線之後才手動指定的仍保留兩小時。補測試。需 `wrangler deploy`。


## 2026-11-05 企劃部／專案部手動狀態五分鐘回復
- 做法：後端 `pixelOfficeApplyOffline`（每分鐘排程）對同仁座位的人，手動改的在座／加班／用餐／下班只要五分鐘沒再改，就回到時間規則（`pixelOfficeStaffStatus`：午休用餐、上班時段在座、其餘下班）。下班後手動改「在座」會先套用加班。
- 沒改前端；需 `wrangler deploy`（已部署）。補時間規則單元測試。


## 2026-11-04 貓咪摸摸／餵點心／安靜陪伴加入互動感
- 摸摸：貓走到玩家腳邊蹭，頭上飄愛心，玩家轉向貓。
- 餵點心：玩家手上出現點心（黃色小球），貓走近聞，吃的時候點心消失、飄愛心；拒吃時點心收回。
- 安靜陪伴：貓走到玩家旁邊坐下（`stay` 模式，約 9 秒後趴下），玩家面向貓，每幾秒飄一顆愛心，完成時多顆愛心後貓走回原本行程。
- 共用小工具：`catHearts`、`catFaceCat`、`catTreatShow`、`catFxTick`。


## 2026-11-05 貓咪互動全員可見
- 之前摸摸／餵點心／逗貓棒／陪伴只有操作者看得到。現在操作者送出 `pixelOfficeCat` op `act`（kind＝pet/treat/play/company），Worker 存到 cat:office.act（只留 5 分鐘），隨 `pixelOfficeState` 一起傳給所有人。
- 其他人的畫面（5 樓、6 秒內、貓沒有在做本機互動）會呼叫 `catActIn`，讓貓走向該同仁並播同樣動作（愛心、點心、逗貓棒、陪伴坐下）。重播不計進度、不顯示對話框。第一次讀到的舊事件會略過。
- **Worker 需重新部署**（`cd worker && wrangler deploy`）；沒部署時操作者自己的畫面照常，只是別人看不到。


## 2026-11-05 其他人走路更絲滑
- 原因：別人的走路狀態由每幀速度估算、在門檻附近來回跳，樣本到達節奏不均時速度忽快忽慢，腳步也和實際移動脫節（看起來飄）。
- `remoteStep`：內插結果再做一次低通（指數平滑）；走／停改用遲滯判斷；走路步伐相位改成跟著實際移動距離（`stepD × 3.9`）而不是固定時間，腳不再滑。
- 本機預覽的瀏覽器窗格幀率太低，無法肉眼確認順暢度，需到正式站看。


## 2026-11-05 位置改走 WebSocket（低延遲）
- Worker：`/ws` 新增 `hello`（帶站內登入 token，後端確認帳號＝角色名字，`worker/src/pixel-ws.ts`）與 `p`（位置，只轉發、不寫資料庫、同連線最少間隔 40ms）。`hello` 沒通過的連線不能送位置。
- 前端：連線後送 `hello`；通過（`hi ok`）就用 `wsPos` 通道每約 90ms 送位置，HTTP `pixelOfficeUpdate` 降到走動中每 2.5 秒存檔、停下來立刻補存、心跳照舊。沒登入 token（例如本機 `?as=`）、帳號與角色名字不符或連線中斷，一律自動退回原本的 HTTP 路徑。
- 接收端：`remoteWsPos` 把位置併進同一份內插樣本；輪詢到的舊位置在即時通道活著時不再併入；播放延遲 380ms → 180ms；資料用完時沿最後速度外推最多 160ms。
- 身分驗證目前只擋在即時通道；舊的 HTTP `pixelOfficeUpdate` 仍不驗證身分（待補）。
- **Worker 需重新部署**（`cd worker && npx wrangler deploy`）；沒部署時前端收不到 `hi`，自動走舊路徑。


## 2026-11-05 貓咪補 45° 斜角度
- 以 ChatGPT 為 10 個姿勢各補「右前斜 45°」「右後斜 45°」兩張（`ai-views/cat-sheets/<姿勢>-q.png`，本機、不進 Git），`tools/build-cat-atlas.py` 併成 5 欄圖集（正、前斜、側、後斜、背），格子大小不變（391×253）。
- `catPose` 改依相對角度四捨五入到 45° 一格選欄，轉向不再在正／側／背之間硬跳。


## 2026-11-05 寵物規範文件
- 新增 `pixel-plaza/PET-SPEC.md`：以辦公室貓為範本，記錄角色繪製流程（提示詞、圖集腳本）、機制（時間表、進度、碗）、互動功能、多人同步、取名投票、後端協定、除錯、已踩過的坑；並規劃第二款寵物（狗）與貓的差異、建議重構與檢查清單。

## 2026-11-05　四樓加一隻寵物貓（米色虎斑）
- 貓模組改成 makeCat(DEF) 工廠，同時跑兩隻：五樓無名小貓、四樓「四樓小貓」（可各自取名投票）。四樓貓窩／貓碗放在冰箱右側空地。
- Worker：pixelOfficeCat 新增 pet 參數（cat2: 鍵）、pixelOfficeState 回傳 cat2Office。要到 worker 資料夾執行 wrangler deploy，四樓貓才有雲端存檔與同步。
- 新圖集 assets/cat2/（ChatGPT 依設定稿生成 9 姿勢三視圖加 10 組 45 度斜角）；tools/build-cat-atlas.py 可帶參數 cat2。文件：PET-SPEC.md 第 7 節。


## 2026-11-05 音樂可以關閉
- 右下角 Spotify 小播放器加 ✕ 關閉鈕；頭上音樂泡泡播放時多一顆 ■ 停止；角色視窗音樂列加 ■（停止播放）與紅色 ✕（停止分享，原本有 handler 但沒有按鈕）。


## 2026-11-05 人物走到辦公桌北側不再吃進桌面
- 原因：辦公桌組（`deskBlock3d`）的碰撞矩形北緣比實際桌面內縮 16px，人物可以走進桌面約 8px，身體被桌面蓋住。
- 做法：北緣改為桌面外 6px（`top - 6`），人物與起身落點都不會再進到桌面範圍。


## 2026-11-05 五樓白色 L 桌修正、螢幕工作畫面、補回 Shift 說明
- 白色 L 型桌：筆電螢幕方向反了（改成朝使用者那側），椅子從 z=955 拉近到 895（離桌緣約 22px，和其他桌一致）。
- 有人坐在座位上時，該座位前的筆電／螢幕亮起像素風「工作中」畫面（`syncScreens`，每 0.4 秒判斷）；沒人是黑屏。
- 說明面板補回「WASD／方向鍵移動，按住 Shift 加速跑步」（改旋轉說明時被誤刪）。

## 2026-11-05 寵物狗規劃
- 臘腸、薩摩耶兩張設定稿用 ChatGPT 重畫成同一風格（Q 版深棕粗外框），存本機 pixel-plaza/ai-views/dog-sheets/（不進 Git）。
- PET-SPEC.md 新增 §13：美術、作息、互動、擺放、實作順序與待決事項（尚未實作）。
- 同日貓咪修正：四樓貓儲存 key 改 pixelCat2v2*、迎接／叫過來改跑步、離層位置同步、call/greet 事件廣播，Worker 版本 0417ec0c。

## 2026-11-05 臘腸姿勢圖完成
- 用 ChatGPT 生成臘腸 9 個姿勢（stand、walkA、walkB、run、sit、down、sleep、eat、wag）的三視圖＋45° 斜角，藍底 #0066FF，存本機 pixel-plaza/ai-views/dog1-sheets/（d1-<姿勢>-sheet.png、d1-<姿勢>-q.png，不進 Git）。
- eat 已重畫成沒有食碗、wag 沒有動態線；舊版留為 old-*.png。
- 注意：自動下載若太早會抓到上一張，已用 md5 比對並修正。薩摩耶還沒做。

## 2026-11-05 薩摩耶姿勢圖完成
- 薩摩耶 9 個姿勢（stand、walkA、walkB、run、sit、down、sleep、eat、wag）三視圖＋45° 斜角，藍底 #0066FF，存本機 pixel-plaza/ai-views/dog2-sheets/（d2-<姿勢>-sheet.png、d2-<姿勢>-q.png，不進 Git）。已用 md5 檢查無重複、無食碗／動態線。
- 臘腸（dog1-sheets）與薩摩耶（dog2-sheets）的原始檔名對調過一次已修正：dog-sheets/dog1-dachshund-sheet.png 是臘腸、dog2-samoyed-sheet.png 是薩摩耶。
- 下一步：改 tools/build-cat-atlas.py 支援狗（姿勢清單、來源資料夾 dog1/dog2、檔名 d1-/d2-），合成圖集。

## 2026-11-05 狗圖集合成
- tools/build-cat-atlas.py 支援 dog1／dog2：來源 ai-views/<dog1|dog2>-sheets/d<N>-<姿勢>-sheet|q.png（全藍底），輸出 pixel-plaza/assets/<dog1|dog2>/cat-atlas.webp＋json。
- 狗圖集 5 欄（正、前斜、側、後斜、背）× 9 列（stand、walkA、walkB、run、sit、down、sleep、eat、wag）。格子：dog1（臘腸）317×223、dog2（薩摩耶）263×227；站立高度 187／213 圖集像素。
- 狗版額外去掉身體洞裡殘留的藍底。尚未接進 index.html。

## 2026-11-05 兩隻寵物狗上線（臘腸四樓、薩摩耶五樓）
- pixel-plaza/index.html：CAT_DEFS 新增 dog1（臘腸、四樓）、dog2（薩摩耶、五樓）；DEF 加 species/noun/toy/poses/k/walk/run/energy/sleepy/zoom；狗用 9 姿勢圖集（assets/dog1、dog2），loaf→down/sleep、groom/belly→wag。
- 狗的作息：早上門口迎接、午餐碗邊、傍晚門口等下班、下班後睡窩；白天臘腸愛睡、薩摩耶愛跑（突然衝刺機率 .3）；不上椅子與桌子。互動不拒絕（叫牠一定衝來、點心一定吃、丟球一定玩、回樓層一定迎接）。
- 多寵物避位：petSites 讓碗、窩、門口彼此至少 2.6 單位。
- Worker：pet 參數接受 cat2／dog1／dog2，各自 cat2:／dog1:／dog2: 鍵前綴；pixelOfficeState 回傳 dog1Office／dog2Office；版本 378446ef。
- 儲存 key：pixelDog1v1／pixelDog2v1。未做：狗貓互動、跑跳迎接細節。

## 2026-11-05 狗貓互動
- index.html：petPairEnc／petApply，同層貓狗偶爾互動（狗跑去找貓、貓閃開或站著看），由時間決定、全員一致。細節見 PET-SPEC.md §13.9。

## 2026-11-05 狗的外框改細
- 狗圖集額外加的黑外框由 7 縮成 2 圖集像素（畫風本身已有粗深棕外框，不再加粗）；build-cat-atlas.py 狗用 OUT=2。格子 dog1 307×213、dog2 253×217，foot=6；DEF 新增 foot，k 調為 .0061 讓狗大小不變。

## 2026-11-05 四樓貓狗碗窩改靠東牆
- 四樓貓與狗的碗、窩原本擠在長桌右邊的走道上擋路；改成靠東側牆排成一列（x≈148.9，z 約 4～13：貓碗、貓窩、狗碗、狗窩），走道留 3.5 單位以上。catInit 四樓的碗位置掃描改成「越靠牆越優先、其次越靠北」，空地半徑 1.1→0.6。

## 2026-11-05 寵物各自的對話、五樓狗窩搬離會議室
- 新增 `PET_SAY`：四隻寵物（三花貓、四樓虎斑貓、臘腸、薩摩耶）各有自己的口吻（互動提示、頭上氣泡、狀態文字、升級訊息）；狗改成狗狗對話（汪！、搖尾巴、丟球），貓2帶鈴鐺聲。缺的鍵退回 cat。
- 五樓狗（薩摩耶）的碗與窩原本被放進會議室 C，改放冰箱右側的空地（x≈19–22、z≈43）；紙箱候選區一併右移。

- 修正：五樓狗窩先前改到冰箱右側，結果落在另一間會議室；改放冰箱正下方的走道空地（x≈13、z≈44）。

- 四樓貓狗的碗與窩改為靠近冰箱右側、長桌右端（之前太靠東邊，浮在空地中間）；碗約 x≈141，往東少了約 7 單位。

- 四樓狗窩改放在貓窩東側（x≈145、z≈4–7），不再貼到會議室 H 的玻璃邊。

- 貓狗用品分開：狗的碗改成較大的紅色碗（間距加寬），狗窩改成藍色格紋、較大的軟墊狗床（1.5×1.1，碰撞同步放大）；貓維持藍碗與紙箱。


## 2026-11-05 行事曆會議中被判成上廁所
- 可能原因：訂了會議室的會議，人先回到電腦前（會議被收回並記下 deskReleasedEnd），之後電腦閒置離開座位，心跳判成「廁所」，但會議其實還沒結束。
- 做法：心跳判成廁所時，若 `deskReleasedEnd` 還沒到，就改回「會議」（來源 calendar、補回 meetingEnd）。沒訂會議室的會議本來就會在下一分鐘由行事曆同步補回會議，沒改。
- 未用 Noise 的實際資料驗證（診斷需要管理者登入），請使用者回報該會議有沒有訂會議室。已 `wrangler deploy`。

## 2026-11-05 午餐地圖入口
- 導覽列新增「午餐地圖」：點擊後開啟 https://map.emc-art.com/ 並以網址片段（#ds=）帶登入憑證與名字；地圖端向 Worker 的 getAccessProfile 驗證後建立自己的登入，並立即清掉網址片段。原因：從主站進地圖免再登入。地圖端程式在 EMCtaipeiART/map-emc-art。
- 狗窩改成圓形軟墊狗床（藍色厚邊＋奶油色軟墊＋骨頭），不再是方形盒子，和貓的紙箱一眼可分；碰撞改成圓形外接方框。

- 狗的「丟球」改成真正的撿球：玩家把球丟出去（弧線飛出）→狗坐著看→衝去撿→叼著球跑回玩家腳邊放下→搖尾巴，連玩三次後翻肚；其他玩家看到的也是同一套（以丟球者位置為準）。球是紅色圓球，貓的逗貓棒玩法不變。除錯用：`__dog1.startLocal(mode, 秒, 額外參數)`。

- 修正點擊被擋：人物頭上的名牌／狀態／心情／氣泡改成不接收滑鼠（點擊穿透到後面的寵物與椅子）；只有音樂播放鈕與動態按鈕保留可點。

- 狗床拿掉骨頭（畫得不像），只留藍色厚邊＋奶油色軟墊。


## 2026-11-06 陳雅筠的車衣角色上架（管理者代做）
- 她的三視圖在線上沒有製作單（已被刪），管理者要求換成自行車車衣並補其他角度、直接上架。用 Codex 畫車衣三視圖與 8 角度合圖（本機，不經 OpenAI API），在生成器 D1 建立製作單（id 5e85fb40…、account emily.chen、angles {"-1":1} 代放合圖）、KV 放入 views3／grid 圖，再用角色工坊的對位／烘焙／發佈流程上線。
- 後端：`seedStaffYaYun` 一次性把陳雅筠排進下一個同仁座位（本人沒走完「建立你的角色」最後一步所以一直沒入座）。已 `wrangler deploy`。


## 2026-11-06 企劃／專案同仁用餐時走動解除後不再被馬上鎖回
- 原因：走動解除用餐後狀態記成「自動」，前端時間規則（syncExtraStatus）每次輪詢又把沒有電腦心跳的同仁蓋回用餐，走一步就被鎖回。
- 做法：後端 `pixelOfficeUpdate`：同仁走動解除用餐時記成「手動」（前端對手動狀態不蓋）；只要還在走動（位置更新）就重新計時，停下五分鐘後由 `pixelOfficeApplyOffline` 回到時間規則。設計師照舊。已 `wrangler deploy`。


## 2026-11-06 企劃／專案同仁下班時走動也適用同一套
- `pixelOfficeUpdate`：下班（時間規則為下班）時走動 → 先套用加班（手動），還在走動就重新計時，停下五分鐘由 `pixelOfficeApplyOffline` 回下班；與用餐走動解除同一套標準。已 `wrangler deploy`。


## 2026-11-06 陳雅筠走路影格
- 新增 `pixel-plaza/sprites-walk-hd/陳雅筠.webp／.png`（2880×480）與 `sprites-walk/陳雅筠.png`（720×120）：Codex 照她車衣站姿的 7 個視角畫走路步態 A／B（7 欄×2 列），依站姿高度與腳底基準線正規化，210°～330° 用鏡像並交換左右腳；`WALK_NAMES` 與預載清單加入「陳雅筠」。沒有走路圖的新同仁會退回彈跳搖擺，之後每位新上架的人都要補一份。


## 2026-11-06 同仁（後端有狀態者）不再被前端時間規則蓋成用餐／下班
- 原因：`syncExtraStatus` 第一段對所有雲端角色（extraNames，含陳雅筠、王穗紜等後來上架的同仁）一律套用時間規則，不看後端狀態與手動標記，所以走一步就被蓋回用餐。第二段（尊重手動／在線）只認寫死的 STAFF_NAMES，新同仁不在裡面。
- 做法：輪詢收到後端人物時標記 `c.hasState`；第一段只處理沒有後端狀態的額外人物；第二段改為 STAFF_NAMES＋extraNames 都套用「手動／本人／在線不動」的規則。本機以攔截回應模擬手動狀態驗證（手動維持在座）。

## 2026-11-06 元宇宙左上角文字移除灰白陰影
- `#hud` 的 `text-shadow:0 1px 0 #fff8` 拿掉，文字不再有灰白描邊。

## 2026-11-06 元宇宙右上四顆按鈕改款
- 切換人物／角色／圖鑑／關閉改成深綠底圓角按鈕＋彩色圓框小圖示（橘／綠／青／紅），平常就顯示文字；視窗寬度 1000px 以下只留圖示，避免蓋到時鐘。覆蓋樣式放在 `<style>` 最後。

## 2026-11-06 右上按鈕加底部厚邊
- 四顆按鈕底邊加 5px 深綠厚邊與頂部高光，按下去會下沉。

## 2026-11-06 修正「切換人物」按鈕對所有人顯示
- 新按鈕樣式的 `display:flex!important` 蓋掉了 `hidden` 屬性，導致一般同仁也看得到；補上 `.hp-top button[hidden]{display:none!important}`，恢復只有管理者／Machi 看得到。

## 2026-11-06 右上四顆按鈕換成 Codex 生成的像素圖示
- 新圖示放 `pixel-plaza/assets/ui/hp-people|role|dex|close.png`（96px），按鈕圓框內改用背景圖（22px、pixelated），原細線 SVG 隱藏。

## 2026-11-06 修正訪客仍看得到「切換人物」、圖示對齊
- 先前的 hidden 規則優先權不夠（.hp-top button.pk-teal 的 display:flex!important 更強），改成 `button.pk-xxx[hidden]` 才真的隱藏，只有管理者／Machi 看得到。
- 四個圖示重新以質心置中並放大到 24px。

## 2026-11-06 圖示真正置中
- 先前以含半透明邊的 bbox 置中，導致書本偏右上；改用 alpha>40 的實際外框裁切再置中（四個圖示都重做）。

## 2026-11-06 生成器「生成紀錄」縮圖點擊放大
- 分頁拆開後點縮圖只會把結果塞進看不到的預覽區；改成點縮圖開全螢幕大圖（多張並排，點背景或 × 關閉）。改在生成器 repo `app/outfit/page.tsx`，已部署 Worker。

## 2026-11-06 謝榕補登同仁座位
- 謝榕（專案部）角色已發佈但未走完「建立你的角色」，後端不認得她，點人物出現「位置同步失敗：找不到這位同仁」。新增一次性 `seedStaffRong`（比照陳雅筠），每分鐘排程時排進下一個空座位、狀態在座。已部署 Worker。
- 注意：之後管理者代建角色若沒讓本人走完最後一步，會遇到同樣問題，需要再補登。

## 2026-11-06 管理者代同事發佈自動入座＋謝榕走路／跑步影格
- Worker 新增 `characterSeatFor`（管理者限定）：角色工坊管理者替企劃部／專案部／呈鈺顧問同仁發佈角色時，生成器 `publish` 路由會順便呼叫它，直接幫對方排座位、狀態在座，不用本人回去走完最後一步。已部署 Worker 與生成器。
- 謝榕：Codex 生成走路 7×2 影格並組成 12 視角（`sprites-walk-hd/謝榕.png/.webp`、`sprites-walk/謝榕.png`），`WALK_NAMES` 與預載清單加入，跑步沿用同一組影格加速。

## 2026-11-06 新增隱形眼鏡團購站 `lens-shop/`
- 新的 Cloudflare Worker（D1＋R2）：讀 Excel「報價單」建立商品、促銷（全台獨家活動／期間限定含照片）、規格表；同事下單寄確認信（Resend，shop@emc-art.com）、截止前可用專屬連結修改；結單後把訂單回填 Excel「填寫單1～4」（不覆蓋公式）供管理者一鍵下載。
- 已用真實 NEW111.xlsx 本機驗證解析與匯出；尚未部署（需建 D1/R2、設密碼與寄信金鑰，步驟見 `lens-shop/README.md`）。

## 2026-11-06 團購站商品外盒圖
- 選購頁加商品縮圖（96×80）；後台「商品圖片」可上傳／貼網址／依品牌套用。
- 用瀏覽器從品牌台灣官網（愛爾康、安視優、博士倫、酷柏、海昌）找外盒圖，規則在 `lens-shop/tools/box-rules.mjs`（品名正規表示式→圖片網址），`box-build.mjs` 產生寫入遠端 D1 的 SQL。已涵蓋約 103 項；彩色日拋逐色盒、日系／韓系品牌尚未處理。

## 2026-11-06 團購站寄信改用 Brevo
- `lens-shop` 寄信走 Brevo API（secret `BREVO_API_KEY`），寄件人 `EMC 隱眼團購小幫手 <shop@emc-art.com>`，`REPLY_TO` 為 machi.chen@emctaipei.com；信末加「系統自動信件請勿回覆」警語。emc-art.com 的 Brevo DNS（brevo-code、DKIM×2、DMARC）已在 Cloudflare 設好。
- 已實測下單／取消信可收到。

## 2026-11-06 團購站匯款回報
- orders 加 `pay_last5/pay_img/pay_at` 欄位（已對線上 D1 執行 ALTER）；同事在訂單頁回報後五碼或上傳匯款截圖（用訂單專屬連結，截止後仍可回報），訂單列表顯示「已付款」徽章；後台可看後五碼／截圖、撤銷付款標記。確認信的匯款說明改為「回系統回報」。

## 2026-11-06 團購站介面改版
- 全站改為 EMC 綠（--b:#159E31）配色；首頁 top 區重新設計：綠色 hero（EMC GROUP BUY）、截止倒數卡、統計（品項／品牌／已下單）、4 步驟流程、4 個特色格，手機版收成單欄／雙欄，已驗證 375px。
- 加入「珂朗清矽水膠日拋」加入購物車時的提醒（30 片裝無 60 片裝，不想收到 10 片裝請選 30 片）。
- 訂單列表底部「修改我的訂單」每次顯示時向伺服器驗證 token，已被管理員刪除的訂單不再殘留。

## 2026-11-06 團購站首頁簡化
- 首頁移除右側倒數／統計卡與下方四個特色格，hero 改為全寬；導覽「選購」改名「開始選購」，hero 的「看促銷活動」按鈕移除。
- 「促銷活動」與「期間限定」合併成同一頁（`#/promo`，上為全台獨家活動、下為期間限定）；`#/limited` 舊連結仍可用並顯示同一頁。

## 2026-11-06 團購站倒數移入 hero、購物車加進度條
- 倒數計時改放在首頁綠色 hero 右側（手機版移到文字下方）。
- 新增共用 `flowHtml(done)` 四步驟進度條，購物車頁也顯示；完成的步驟顯示 ✓（購物車有品項＝步驟 1、修改已送出訂單＝步驟 2）。

## 2026-11-06 團購站底部購物列
- 選購／促銷活動／規格表頁，購物車有品項時底部固定一條資訊列：已選件數與品名、目前金額、右側「送出訂單」（導向購物車頁）；已結單或其他頁面不顯示。商品與總額字重加粗。

## 2026-11-06 團購站送出訂單頁進度條
- 「訂單已送出」頁與單筆訂單頁加入四步驟進度條；送出後步驟 1、2 打勾，訂單頁在已回報匯款（有後五碼／截圖）時 3、4 也打勾。

## 2026-11-06 團購站導覽改小圖示
- 上方導覽按鈕改為線條小圖示（滑過顯示文字提示、含 aria-label），購物車保留件數徽章；移除首頁 hero 的「開始選購」按鈕與其捲動程式。

## 2026-11-06 團購站訂單列表進度條
- 訂單列表頁加入四步驟進度條：這台瀏覽器有有效訂單即步驟 1、2 打勾，其中任一筆已回報匯款則 3、4 打勾。

## 2026-11-06 團購站導覽圖示間距與展開
- 導覽圖示間距加大；滑鼠移上去時該圖示向右展開中文名稱（0.25 秒），移開彈回。觸控裝置（無 hover）則固定展開目前所在頁。

## 2026-11-06 團購站頂端與信件配色
- 頂端列隱藏左側 EMC 標誌與站名（只留截止時間與圖示導覽）；確認信的「查看／修改我的訂單」按鈕改 EMC 綠 #159E31、匯款資訊底色改淡綠。

## 2026-11-06 團購站倒數卡加日期
- 首頁 hero 的倒數卡改為：標題「團購截止時間」、大字完整日期（年月日＋週幾）與時間、「距離截止還有」＋天／小時／分鐘方塊。視窗寬度 1000px 以下卡片改排在文字下方。

## 2026-11-06 團購站網址移除 #
- 前端路由由 hash（`/#/cart`）改為 History API 路徑（`/cart`、`/promo`、`/spec`、`/mine`、`/admin`、`/order/<token>`）；`wrangler.jsonc` assets 加 `not_found_handling: single-page-application`，直接輸入路徑也回傳首頁殼。
- 舊的 `#/…` 連結（含之前寄出的確認信）載入時自動轉成新路徑；新確認信連結改為 `/order/<token>`。站內 `<a href="/…">` 由全域 click 攔截做無重載換頁，`/api/` 開頭不攔截。

## 2026-11-06 團購站移除頂端倒數資訊
- 頂端列左上的「截止：…（剩 X 天 X 小時）」隱藏（`header .dl`），截止資訊只留在首頁 hero 的倒數卡。

## 2026-11-06 lens-shop 加入 CLAUDE.md 設定規範
- 新增 `lens-shop/CLAUDE.md`：列出不可改的 Cloudflare 設定（wrangler.jsonc、secrets、D1 線上資料、後台上傳檔、DNS／Email）、可改範圍、部署與驗證方式、使用者決定的商業規則，供在其他電腦接手時遵守。

## 2026-11-06 團購站倒數加秒數
- 倒數卡新增「秒」方塊，每秒更新（時分秒補零、數字等寬、秒數閃動）；距截止不到 24 小時時數字轉紅色製造急迫感。

## 2026-11-06 團購站倒數秒數不閃動
- 移除秒數方塊的閃動動畫，只保留每秒數字更新。

## 2026-11-06 團購站後台密碼欄位無法輸入修正
- 原因：`#pw` 的 `onkeydown=e=>e.key==='Enter'&&go()` 對非 Enter 鍵回傳 `false`，瀏覽器因此取消每個按鍵。改成 `{if(e.key==='Enter')go()}`；密碼欄位另加 `autocomplete="new-password"`。
- 驗證：Chrome 真實按鍵輸入／刪除正常；已用 `wrangler deploy` 部署（Version 2b11d532），線上已生效。

## 2026-11-06 團購站搜尋框支援中文輸入法
- 原因：三個搜尋框（選購 `#q`、訂單列表 `#oq`、規格表 `#sq`）每個 `input` 事件都重繪畫面再重新聚焦，注音／拼音組字會被打斷。
- 修法：新增 `imeInput()`，組字中（`compositionstart`～`compositionend`、`isComposing`）不重繪，選字完成才套用一次；一般英數輸入不受影響。注意 `compositionstart/end` 要用 `addEventListener`，沒有 `on…` 屬性。
- 驗證：腳本語法檢查；以模擬組字事件測試（組字中 0 次、結束 1 次、一般輸入即時）。尚未用真實輸入法在線上實測。

## 2026-11-06 團購站手機版版面調整
- 左右留白加大（main 18px）；首頁綠底往上補滿、貼齊導覽列（上方圓角改直角）；導覽按鈕置中；底部金額列改成浮起的圓角卡片，iOS Safari 另外抬高 84px 避開瀏覽器底部工具列，頁面底部預留空間避免內容被蓋住。
- 驗證：390px 寬度預覽（注入樣式）確認；尚未用真實 iPhone 實測底部工具列。

## 2026-11-06 團購站手機版金額列位置微調
- iOS Safari 的金額列抬高值由 84px 改為 40px（實機截圖顯示 84px 離底部工具列太遠、蓋住中間內容）；頁面底部預留空間 190px→150px。
- 驗證：依使用者 iPhone 截圖推算；請部署後再用實機確認。

## 2026-11-07 團購站訂單時間改顯示台灣時間
- 原因：訂單的下單／最後修改／匯款回報時間以 UTC ISO 字串存進資料庫，前端直接截字串顯示，比台灣時間慢 8 小時。
- 修法：前端新增 `tp()` 把 UTC 換算成 UTC+8 再顯示（單筆訂單頁的下單時間、最後修改時間、匯款回報時間）；下載彙整 Excel 的檔名日期也改用台灣日期。資料庫內容不變。
- 驗證：換算函式以 2026-11-06T10:50:06Z → 2026-11-06 18:50 確認；腳本語法檢查。

## 2026-11-08 團購站後台手機版跑版修正
- 原因：後台「商品圖」每列有固定寬度的輸入框（190px＋150px），「訂單」是五欄表格，手機寬度放不下，整頁被橫向撐開。
- 修法：手機版（≤620px）商品圖列改成「縮圖＋品名」在上、輸入框與按鈕直式排列；訂單表改成每筆一張小卡（編號／金額、姓名／刪除、品項）；`.card` 加橫向捲動作為保險。新增 `pimg`、`ord` 兩個 class，桌面版不受影響。
- 驗證：390px 寬度以相同結構的假資料預覽，頁面寬度等於視窗寬度、無橫向溢出。尚未登入後台用真實資料實測。

## 2026-11-09 本機算圖工作者（8 角度＋走路影格改走 iMac Codex，電腦沒開退回 API）＋進度軸
- 角色工坊後端：KV 工作佇列／心跳（lib/local-worker.ts）、`/api/local-worker/*`（金鑰 LOCAL_WORKER_KEY，已設 Worker 秘密）、`/api/character/[id]/task`；grid 路由在電腦在線時改排隊，90 秒沒人接單回傳 expired，前端自動改走 API；publish 後排入 walk 任務；公開 API 加 `walks`。
- iMac：`pixel-plaza/tools/local-worker.mjs`＋`chroma.py`（洋紅去背檢查），launchd 常駐；`walk-make.mjs` 新增 `WALK_OUT_DIR`。實測謝榕：走路影格約 2 分鐘、8 角度約 4 分鐘，圖與透明背景都正常（測試用的 8 角度合圖已還原成原圖）。
- 前端：製作進度軸（三視圖確認→8 個角度→檢查並上線→走路與跑步影格→完成），顯示來源（家裡電腦／雲端 API）、各步驟剩餘時間與百分比。元宇宙優先讀雲端走路影格；舊的每 30 分鐘 GitHub 排程停用（保留手動備援）。
- 未驗證：進度軸畫面（需登入的 iframe，只做了型別檢查與後端實測）。

## 2026-11-09 團購站改為多團購版本
- 可同時開多個團購：網址 `/g/<代號>/…`，`/campaigns` 團購選單（導覽列多團購時顯示格狀圖示）；只有一個進行中團購時 `/` 直接導入；舊網址 `/cart`、`/#/…`、`/order/<token>` 皆相容（訂單連結會自動切到該訂單的團購）。
- 後端：新增 `GET /api/campaigns`、`POST /api/admin/campaigns`、`PUT /api/admin/campaigns/:id`；所有 API 以 `?c=` 指定團購；設定、Excel、商品圖、訂單、匯出都依團購分開。預設團購 `lens` 沿用原 key，舊資料不搬遷。
- 資料庫：線上 D1 已執行 `ALTER TABLE orders ADD COLUMN campaign TEXT NOT NULL DEFAULT 'lens'`（3 筆既有訂單皆歸 lens，已核對筆數）。
- 結束團購＝訂單保留、不可再下單／修改，可重新開放；訂單列表、購物車、進度條都依團購分開。後台新增「0. 團購管理」（切換／新增／結束）。
- 本機以 wrangler dev 驗證：兩個團購訂單互不混、結束後擋下單、匯出分開、舊網址轉址。

## 2026-11-09 角色工坊：一般同仁自動上線、測試員可發佈、拿掉算圖來源字樣
- 一般同仁確認三視圖後，8 個角度算好就自動上線（管理者保留檢查畫面，因為要選發佈給誰）。
- 「找不到你的人物名字」：沒有平台幣名字的帳號（測試員「設計測試組」）改用帳號設定裡的名字（Worker coinMe 新增 settingsName，已部署）。
- 測試員部門可使用角色工坊；上傳縮圖的叉叉樣式修正；進度軸改趣味說明、不顯示算圖來源。

## 2026-11-09 角色工坊：等待期間選座位
- 補角度／上線／走路影格等待的畫面，進度軸下方嵌入座位選擇（SeatPicker），提示「等待的時候，先選好你想坐的位置」。

## 2026-11-09 角色工坊：關掉視窗後再進來自動回到進度
- 一般同仁上一套還沒做完（三視圖未確認、角度在算、或已上線但走路影格還在做，且 7 天內）時，進角色頁直接回到那一套的進度；管理者維持原本行為（進來是新增畫面）。

## 2026-11-09 新生成人物頭身比偏小（身體偏長）
- 量測：Leona／Machi／吳冠賢頭約占身高 45%，新生成的王穗紜、陳雅筠、謝榕、設計測試組只有 35～38%（整體高度一致，是頭身比漂移）。角色工坊提示詞 `STYLE` 前面加上嚴格比例（頭約占 48%、短腿、頭比肩寬），三視圖與 8 角度都會套用。已生成的人物不會自動變，要重新生成才會套用。

## 2026-11-09 測試員生成角色免扣平台幣
- Worker coinReserve：沒有平台幣帳戶的「測試員」部門帳號（設計測試組）視同豁免（和管理者一樣），不再丟「只有設計師、企劃部、專案部帳號有平台幣」。已部署。

## 2026-11-09 測試帳號仍無法生成／叉叉按鈕
- 補了測試員免扣的單元測試（過）；coinReserve 新增 `character` 旗標：角色工坊時，部門為設計部且沒有平台幣帳戶的帳號（設計部測試人員）也免扣；服裝生成器維持原規則。
- 照片縮圖的叉叉改用行內樣式強制套用（原 CSS 被頁面其他樣式蓋掉，圓鈕底色與置中沒生效）。

## 2026-11-09 角色工坊手機版「我已做好的角色」圖文重疊
- 原因：後面的 `.lib-thumb{width:200px}` 蓋掉手機版 110px 欄寬，縮圖超出欄位壓到文字。
- 修正：手機（≤760px）卡片改單欄，縮圖寬度 100
## 2026-11-09 角色工坊手機版「我已做好的角色」圖文重疊
- 原因：後面的 .lib-thumb 寬度 200px 蓋掉手機版 110px 欄寬，縮圖超出欄位壓到文字。
- 修正：手機（760px 以下）卡片改單欄，縮圖寬度 100%（最大 260px）、說明文字可換行。已部署角色工坊（8d9eee6a）。

## 2026-11-09 後台下拉選單箭頭跑版修正
- lens-shop/public/index.html：select 改自訂樣式（移除原生箭頭、右側內距 38px、綠色小箭頭），避免箭頭貼邊跑版。

## 2026-11-09 設計儀表板排除「隱藏人物」
- `design_dashboard.html` 的 `configureDesignerDirectory` 加入判斷：帳號設定勾了「隱藏人物」（測試人員，如設計測試組）不進設計師名單，因此不出現在設計儀表板各頁。

## 2026-11-09 元宇宙進站直接可操控人物
- 進站時若人物資料（角色工坊額外人物）較晚載入而對不到登入者，之後對到會自動選上自己，不用再點人物；進站時也讓視窗取得鍵盤焦點（內嵌 iframe 方向鍵／WASD 才會動）。

## 2026-11-09 訂單列表時間改為台灣時間
- lens-shop/public/index.html：訂單列表的時間原本直接截取 UTC 字串（少 8 小時），改用 tp()（UTC+8）。

## 2026-11-09 後台訂單標題與商品彙總合計
- lens-shop/public/index.html：「3. 訂單」標題改為「N 筆有效單，M 筆已付款單，已付 NT$ X」；商品彙總表最下方加「整團金額」（總盒數＋總金額）。

## 2026-11-09 星歐、昆凌 QUINLIVAN 商品圖
- 來源：使用者提供的官網 quinlivan-official.com（Maison 6 色，圖為鏡片花色）、larganmed.com.tw（星歐 24 項，圖為模特照＋花色小圖）。縮成 480px JPEG 寫入線上 D1（files＋合併 pimgs，原 103 項保留，共 133 項）。
- 沒有圖的：昆凌「聖光系列」6 項（官網無此系列）、星歐XBBLens 比比粉粉 1 項。
- 工具：lens-shop/tools/brand-img-build.mjs（需先備好 jobs.json 與 out/ 縮圖）。

## 2026-11-09 博士倫、安視優、海昌補圖
- 博士倫 LACELLE 彩色日拋／月拋 20 項（官網逐色花色圖）、安視優睛漾 15 項（官網只有系列全產品圖，共用同一張）、海昌純粹氧彩色日拋 2 項＋保養液／潤濕液 3 項（官網商品圖）。pimgs 由 133 增至 173。
- 仍缺圖：愛爾康 9（多水潤、舒視氧）、博士倫 7（舒視能、LACELLE 遊樂園部分色）、及其他品牌（官網搜尋不到，待使用者提供連結）。

## 2026-11-09 縮圖點選放大
- lens-shop/public/index.html：商品縮圖（img.th、特色卡片圖）點選以燈箱放大，點任意處或按 Esc 關閉。

## 2026-11-09 商品評論（星級＋留言）
- 選購頁每項商品『加入』旁新增黃色『評論』按鈕：可選 1～5 星、留言（≤120 字、選填）；同姓名對同商品只留一則（再送會覆蓋）。
- 品名下方顯示最新 3 則膠囊（姓名＋星數＋留言），留言太長時以跑馬燈來回捲動。
- 後端：GET/POST /api/reviews?c=<團購>，存在 kv『<團購>:reviews』（不需改資料表；舊團購 lens 用『reviews』）。尚無刪除評論功能。

## 2026-11-09 即時聊天室
- 右下角『即時聊天室｜N 人』按鈕（在線人數），點開為類 LINE 對話框：每個團購各自一間；文字（≤500 字）、圖片（前端縮到 1000px JPEG，≤900KB）、日期分隔、時間（台灣時間）、自己的訊息靠右綠色；暱稱預設『訪客####』可改。每 3 秒更新，在線＝45 秒內有心跳（每 20 秒一次）。有新訊息且收起時按鈕顯示紅點。
- 後端：/api/chat（GET 取訊息、POST 送出）、/api/chat/ping、/api/chat/image、/api/chat/delete（管理者可刪，聊天室內每則旁顯示『刪』）。新增資料表 chat、chat_presence，第一次呼叫時 CREATE TABLE IF NOT EXISTS 自動建立，不動既有資料；圖片存在 files（img/chat_*）。
- 對話永久記錄在資料庫；尚未做後台匯出聊天紀錄。

## 2026-11-09 聊天室修正（手機版按鈕、重複訊息、編輯／刪除）
- 手機版聊天按鈕改依購物車金額列高度動態上移，不再蓋住『送出訂單』。
- 重複訊息：送出後立刻輪詢與 3 秒計時輪詢同時進行造成；改為輪詢互斥＋依訊息 id 合併。
- 自己的訊息可點氣泡出現『編輯／刪除』（文字可編輯、圖片只能刪；以瀏覽器 sid 判斷是自己的）；管理者可刪任何訊息。刪除為軟刪除，編輯顯示『已編輯』，其他人的畫面會同步更新（輪詢改以 up 時間戳取變動）。
- chat 表新增欄位 sid、up、del、ed（ensureChat 以 ALTER TABLE 自動補上，只加欄位）。注意：修正前送出的舊訊息沒有 sid，所以不能被本人編輯／刪除（僅管理者可刪）。

## 2026-11-09 iPhone 購物車金額列貼底
- lens-shop/public/index.html：iOS Safari 手機版金額列由浮起 40px 改為貼齊螢幕底部（上方圓角、左右滿版），底部多留 50px 內距給 Safari 工具列；頁面底部預留空間 150→170px。聊天按鈕位置會自動跟著上移。需實機確認。

## 2026-11-09 iPhone 金額列底部留白縮小
- 底部內距 50px→14px、頁面底部預留 170→130px（實機截圖顯示留白過多）。

## 2026-11-09 聊天室：收起鈕改圓形箭頭、圖片可編輯／刪除
- 收起鈕改為圓形向下箭頭圖示。
- 聊天圖片原本點擊會直接跳出放大燈箱，擋住氣泡點擊；改為點自己的圖片出現『放大／刪除』，別人的圖片仍直接放大。燈箱抽成 openLb()。

## 2026-11-09 評論按鈕改淡琥珀色
- 評論按鈕由亮黃色漸層改為淡琥珀底（#fff7e0）、細邊框、深琥珀字、無陰影，與下方評論膠囊同色系，不搶『加入』綠色按鈕。送出評論視窗內的按鈕也套用同樣式。

## 2026-11-09 評論按鈕改中等飽和琥珀色
- 淡琥珀色太淺、與綠色『加入』不平衡；改為琥珀橘漸層（#f9bd4f→#ec9e1c）、深褐字、同款立體陰影，視覺重量與綠色按鈕相當。

## 2026-11-09 聊天室按鈕漂浮感
- #chb 加入緩慢上下浮動（3.2 秒一輪、約 6px）與隨高度變化的陰影，細白邊；滑過暫停；系統設定減少動態時關閉動畫。

## 2026-11-09 底部金額列可點擊進購物車
- 點底部金額列（品項摘要、金額區）會前往購物車；『送出訂單』按鈕維持原本行為。左側加『查看購物車 ›』提示並顯示手指游標。

## 2026-11-09 購物車空時顯示 NaN 修正
- 原因：空購物車那段文字用單引號包住『${H('/')}』，內層單引號把字串截斷，運算成 NaN。改為樣板字串，並換成跟團文案（購物車圖示＋『購物車還是空的…趕快跟上這一團』＋『馬上去選購』按鈕）。

## 2026-11-09 訂單列表顯示商品評論
- 『訂單列表』每個品項下方顯示該商品的評論膠囊（最新 3 則，姓名＋星數＋留言，過長跑馬燈），與選購頁一致。頁面載入時一併取得評論。

## 2026-11-12 首頁團購卡牌＋達標金額
- 後台『2. 團購設定』新增『達標金額』（goal，NT$；留空或 0＝不設門檻）。每個團購各自設定。
- 首頁 `/` 改為團購卡牌（群眾集資風格）：封面（商品圖拼貼，沒圖用綠底團購名）、狀態徽章（進行中／開團成功／未達標／已截止）、標題、達標進度條與百分比、目前金額、下單人數、剩餘時間（天／小時）、達標後顯示『N 天達標』（以團購建立時間，沒有就以第一筆訂單時間，算到累積金額首次達標的訂單）、下單者名字膠囊（最多 6 位＋等 N 人）。已結束的團購列在下方。
- 原本只有一個進行中團購時 `/` 自動進入該團，改為一律顯示卡牌首頁。
- 後端 `/api/campaigns` 加回 goal、sum、count、names、nameCount、reachedAt、startAt、covers；`/api/catalog` 的 settings 帶 goal。

## 2026-11-12 後台第 0、1 區塊間距
- 「1. 上傳報價 Excel」卡片補上 margin-top:12px，與其他區塊一致。

## 2026-11-12 飲料團（Uber Eats／你訂 通用菜單）
- 新增「飲料團」團購類型：菜單目錄加 `drink:true`、`store`、`platform`、`link`，每個品項帶選項群組 `groups:[{n,min,max,o:[[名稱,加價]]}]`（冰量／甜度／加料／茶湯…），沿用原本的達標卡牌、聊天室、評論、訂單與匯款流程。
- 資料來源：不用逐項點開，直接讀平台前端資料——Uber Eats 用頁面內的 `getMenuItemV1`（逐項選項與加價）、你訂用頁面 Vue 元件的 `menu` 資料（品項＋adjust／option）。`tools/drink-normalize.mjs` 把兩個原始檔（`tools/ue-qingxin-menu.json`、`tools/nidin-lephare-menu.json`）整理成通用格式 `menus/qingxin-minsheng.json`、`menus/lephare-minsheng.json`（清掉 Uber 的份量標記、去掉塑膠袋／購物袋）。
- 後端：新增 `src/drink.js`（`buildDrinkCatalog`、`pickDrink`）；`cleanLines` 驗證必選／最多選、加價算進單價並存 `sel`、`opts`；`POST /api/admin/drink-menu` 匯入菜單（同時把 Uber 圖片網址寫入 pimgs）；彙總依「品項＋選項」分列；`/api/campaigns` 帶 drink／store／link；信件與訂單顯示改用 `opts`。
- 前端：飲料版加入視窗（選項晶片、即時單價）、購物車／訂單依選項計價、飲料團隱藏促銷與規格、選購頁有「前往店家頁」按鈕、後台新增「飲料團：匯入菜單」與「複製點餐清單」（取代 Excel 下載）。
- 本機用 wrangler dev 驗證兩份菜單匯入、下單、必選檢查、加價；已部署。線上尚未建立任何飲料團（需在後台新增團購後匯入 menus/*.json）。

## 2026-11-12 飲料團：貼開團連結＋Claude 代抓
- 後台「2. 團購設定」新增「飲料團開團連結」（kv settings.drinkLink）；有連結但還沒菜單時，後台「飲料團：匯入菜單」會提示「已收到連結，請告訴 Claude 抓取」。飲料團的「前往店家頁」按鈕以這個連結為準（依網域判斷 Uber Eats／你訂）。
- 新增 `tools/drink-push.mjs <代號> "<名稱>" menus/xxx.json [連結]`：用 wrangler 直接把抓好的菜單寫進線上 D1（建立或更新飲料團，不需管理密碼；已存在的團購只換菜單，設定／訂單／聊天保留）。`LOCAL=1` 可先在本機庫試跑。
- 流程：後台貼連結 → 請 Claude 用訪客進平台抓菜單 → drink-push 寫入 → 結單後 Claude 依「複製點餐清單」逐人填回 Uber／你訂（團主自己結帳）。

## 2026-11-12 飲料團版面修正
- 飲料團選購頁依店家的分類分組，加分類標題列（優多系列、奶茶系列…），不再分頁；品項列改 `.item.dk` 版型（修掉圖片與品名擠在一起），品名下不再重複分類字樣。
- 瀏覽器分頁標題改跟著團購名稱（`document.title`），不再固定「隱形眼鏡團購」。

## 2026-11-12 後台：卡片式團購管理＋飲料團「貼連結→解析→開團」
- 修掉後台跳出「Cannot set properties of null (setting 'onclick')」：飲料團沒有「下載 Excel」按鈕，程式卻去綁它（現在先判斷是否存在）。
- 「0. 團購管理」改為卡片：每團一張（類型徽章 隱眼團／飲料團、進行中／已結束、人數與金額、管理／結束／重新開放），另有「＋ 新增團購」卡。新增時選類型：隱眼團＝名稱＋代號，建立後上傳 Excel；飲料團＝貼揪團連結按「解析」，成功後帶入店名並可開團。團購名稱、代號都自動產生（名稱預設店名或「隱形眼鏡團購 月/日」，代號 lens／drink＋月日，重複自動加字母）且可手動修改。
- 新增 `src/ubereats.js`：Uber Eats 揪團頁的 HTML 本身就含店名與完整菜單，伺服器直接讀取；選項（冰量／甜度／加料）逐項呼叫 getMenuItemV1（每批 25 項，由前端分批呼叫避免單次請求過多）。`POST /api/admin/drink-parse`（先回店名與品項，再分批回選項）；`POST /api/admin/campaigns` 可一併帶 menu、link。你訂連結只驗證格式，店名與菜單仍需 Claude 用瀏覽器抓（建立後後台會提示）。
- 注意：Uber 若擋掉 Cloudflare 伺服器連線，解析會顯示錯誤訊息，此時改請 Claude 抓取。

## 2026-11-12 lens-shop：同事 Google 登入與開團權限
- 新增 Google 帳號登入（GIS ID token → /api/auth/google 驗證 → 自家 HMAC token，header `x-user`）；accounts 表（email、name、can_create）。
- 登入後下單自動帶姓名／Email；聊天室以 `u:<email>` 認本人，可編輯／刪除自己的訊息。
- 後台：有開團權限的同事可建立並只管理自己的團購（campaigns.owner）；管理者（密碼）可見全部，並有「帳號與登入設定」卡片（Google 用戶端 ID、新帳號預設可開團、逐帳號開關）。
- 需管理者先在後台貼上 Google OAuth 用戶端 ID，登入才會啟用。

## 2026-11-12 lens-shop：後台版面重整
- 新增獨立「我要開團」卡（隱眼團／飲料團兩顆按鈕；隱眼團在開團時上傳 Excel，飲料團貼連結解析）。
- 「2. 團購設定」併入「團購管理」卡；移除「飲料團：匯入菜單」與「1. 上傳報價 Excel」卡（隱眼團仍可在設定內更新 Excel）。
- Google 用戶端 ID 欄位改成隱藏的進階設定（密碼欄位，留空＝不更動）。

## 2026-11-12 lens-shop：你訂連結自動解析
- 新增 src/nidin.js：用你訂公開 API（/groupBuy/<代碼>/brief、/store/<店家>/onShelfMenu）一次取得店名、分類、品項、圖片、冰量／甜度／加料；依 combine 規則過濾每品項可選的選項（熱飲只出現溫／熱／燙）。
- 後台「解析」對你訂連結與 Uber Eats 同流程：自動帶入店名、菜單，可直接開團。

## 2026-11-12 lens-shop：飲料團結單寄訂單明細信
- 飲料團「結束」或「手動結單」時，自動寄信給開團者（該團 owner，管理者開的團則寄 REPLY_TO）：每人品項／杯數／金額、前往 Uber Eats／你訂的按鈕、明細頁連結。
- 新增 /g/<團>/summary?t=<簽章>（公開唯讀、不含 Email）：品項彙總＋每人明細，按「列印／存成 PDF」即可輸出 PDF。
- 填入 Uber／你訂揪團仍由 Claude 用瀏覽器代填（未做伺服器自動加購物車）。

## 2026-11-12 lens-shop：表單欄位間距與開團必填欄位
- 後台設定表單每個欄位改為標籤在上、輸入框在下並留間距（.fld＋.form2 欄距16/列距18，手機單欄），規範寫入 lens-shop/CLAUDE.md。
- 「我要開團」解析（或選好 Excel）後須填 達標金額、截止日期、銀行、匯款帳號、戶名才能開團（附註選填），後端建立團購時一併寫入設定。

## 2026-11-12 lens-shop：訂單卡加「結單」按鈕並移到商品圖片上方
- 後台「訂單」卡標題列新增「結單／重新開單」按鈕（＝設定的手動結單，飲料團結單時寄訂單明細信給開團者）。
- 訂單卡移到「商品圖片」卡上方，兩張卡標題去掉編號。

## 2026-11-12 lens-shop：商品無法下單通知信
- 後台訂單列新增「商品無法下單」：勾選品項並填原因，系統寄信給下單者，同時寄給開團者（owner，無則 REPLY_TO）。API：POST /api/admin/orders/:id/unavailable。
- 實際填單：FOMO COFFEE（drink1112）的 3 筆訂單已由「團購小幫手」加入 Uber 揪團單（未按「I am ready」、未送出）。

## 2026-11-12 lens-shop：後台版面再調整
- 卡片之間加間距（#app>.card margin-top 18px）；順序改為 團購管理、我要開團、訂單、帳號與登入設定（最下方）。
- 團購管理卡的「管理／設定」改開彈窗（設定表單與隱眼團更新 Excel 在彈窗內），切換團購後自動開啟；不再佔頁面篇幅。
- 移除「商品圖片」卡（飲料團自動抓圖，隱眼團圖片暫不開放編輯）。

## 2026-11-12 lens-shop：團購列表進行中膠囊改黃色「團購中」
- 全部團購列表卡片左上膠囊：進行中（尚未達標、未結束）改為黃色「團購中」；開團成功／已截止／未達標維持原樣。
- 本日另：新增本機背景服務 ~/.claude/tools/fill-watch（偵測結單後以無頭瀏覽器代填你訂，不在 repo 內）。

## 2026-11-12 lens-shop：進行中團購一律顯示「團購中」
- 列表膠囊：尚未結束的團購（含已達標者）一律顯示黃色「團購中」；結束後才依結果顯示開團成功／未達標／已截止。

## 2026-11-12 lens-shop：後台點卡牌自動帶入該團訂單
- 後台團購管理的卡片整張可點：點其他團＝切換並捲到該團「訂單」；點目前團＝捲到訂單。「管理／設定」按鈕仍開設定彈窗。

## 2026-11-12 lens-shop：寄件人名稱改為「EMC 團購小幫手」
- wrangler.jsonc 的 MAIL_FROM 顯示名稱由「EMC 隱眼團購小幫手」改為「EMC 團購小幫手」（信箱不變），使用者指定。

## 2026-11-12 lens-shop：Uber 菜單促銷區塊分類修正
- ubereats.js：「Free with NT$700 purchase」這類促銷區塊視為精選（featured），品項改歸原本分類，避免分類名稱變成「Free with NT$700 pur」。已開的團購（drink1112）目錄需重新匯入才會更新。

## 2026-11-12 lens-shop：結單後等自動填單完成才寄明細信＋後台顯示填單狀態
- 本機監看程式每 10 秒向 /api/fill/ping 回報心跳（需新 secret FILL_KEY，只存在 Cloudflare 與本機 ~/.claude/tools/fill-watch/key）。心跳在 5 分鐘內且該團在清單內時，結單只標記 pending、不寄信；填單開始回報 filling，完成回報 done（寄「已自動填入」明細信並附核對摘要），3 次都失敗回報 failed（寄「請手動下單」信）。
- 心跳不在（Mac 關機等）時照舊結單立刻寄信。後台訂單卡顯示填單狀態，等待中可按「直接寄明細信」。重新開單會清除狀態。

## 2026-11-12 lens-shop：Mac 不在線時由 GitHub Actions 雲端代填
- closeNotify：本機心跳不在時，若有 GH_DISPATCH_TOKEN 且為 Uber/你訂飲料團，觸發私有 repo EMCtaipeiART/lens-shop-filler 的 fill.yml（帶訂單編號，排除 kv filledIds 已填者）；成功觸發則狀態 pending(via cloud)，工作流程完成後回報 done/failed 並寄信。觸發失敗則照舊立刻寄信。回報 done 時把當時有效訂單記入 kv <cid>:filledIds。

## 2026-11-12 填單加速（本機工具＋雲端 repo，非 lens-shop 程式）
- 填單不再由 AI 逐步點瀏覽器：你訂改用 fill-nidin.mjs 直接呼叫 API（約 4 秒）；Uber 用 fill-uber.cjs（無頭瀏覽器訪客加入約 6 秒＋直接呼叫 addItemsToGroupDraftOrderV2 並核對，約 13 秒）。失敗時才退回 Claude(sonnet) 瀏覽器填單。
- 監看程式輪詢 10 秒→3 秒；Claude 備援改用 sonnet 並精簡指令。
- 工具放在 ~/.claude/tools/fill-watch/（不在 Git），同一份也放在私有 repo EMCtaipeiART/lens-shop-filler（雲端用，fill.yml 先走 API 快速路徑，失敗才裝 Claude 備援）。若平台改版需要同步更新兩處。
- 測試時 drink1112a 與 drink1112 各多送了一筆重複的測試訂單（團購小幫手），請團長手動刪除。

## 2026-11-12 lens-shop：全部團購第一張卡「我要開團」、登入者都能開團
- 團購列表第一張卡為虛線「＋ 我要開團」：未登入跳 Google 登入視窗，已登入前往後台並捲到「我要開團」卡。
- 後端 /api/admin/* 閘門改為任何已登入帳號即可（不再看 can_create），canCreate 一律 true；後台「可開團」勾選不再影響權限。只能管理自己開的團的規則不變。

## 2026-11-12 lens-shop：「我要開團」搬到前台浮動視窗
- 後台移除「我要開團」卡；前台團購列表第一張「＋ 我要開團」卡改為開啟浮動視窗（openNewCampaign），內容同原後台：類型（預設飲料團）、貼連結解析／上傳 Excel、名稱、代號、開團設定必填欄位。未登入先跳 Google 登入。
- 後台給開團者的精簡模式只留「團購管理」卡。

## 2026-11-12 lens-shop：修正「我要開團」卡片仍跳後台
- 前台卡片點擊處理仍殘留舊的 go(/admin)，改為呼叫 openNewCampaign()。實測：未登入跳登入視窗、已登入開啟開團視窗，網址不變。

## 2026-11-12 lens-shop：團購卡片膠囊位置
- 左上角固定顯示開團狀態（團購中／已結束）；達標結果（開團成功／未達標）移到團名右側。未結束且未達標時不顯示結果膠囊。

## 2026-11-12 lens-shop：開團視窗欄位調整
- 銀行、匯款帳號、戶名改為選填；截止時間改下拉（1／2／3／6／12 小時、1／2／3／5／7 天後，或「手動填寫日期時間」），非手動時以按下開團當下起算（台北時間）。必填只剩達標金額與截止時間。已更新 lens-shop/CLAUDE.md。

## 2026-11-12 lens-shop：結單後狀態自動改為已結束
- 後台按「結單」（settings.closed false→true）同時把團購狀態設為 ended，列表／後台卡片顯示「已結束」；「重新開單」恢復 open。從團購管理按「重新開放」也會一併取消結單並清除填單狀態。

## 2026-11-12 lens-shop：載入速度優化
- 量測：首頁 /api/campaigns 約 1.6 秒、/api/catalog 約 1.2～1.4 秒（每次都重算：逐團讀 D1 設定、目錄大檔、訂單）。
- 後端：/api/campaigns 與 /api/catalog 改用 Cache API 邊緣快取 30 秒，命中時在查 D1 之前就回應（約 0.42 秒，已接近網路底線）；任何成功的寫入（POST/PUT/DELETE /api/*）會清除該團與列表快取（僅清除當下機房，其他機房最多延遲 30 秒）。已登入者的 /api/campaigns 仍走完整路徑以計算「我的團」。
- 前端：進入團購頁時團購列表與商品目錄改為同時請求（原本先後等待）。

## 2026-11-12 lens-shop：你訂商品照片
- 原因：你訂的商品圖不在菜單 API，而在 /store/<id>/productImages。nidin.js 解析時一併抓取（main_image），新開的你訂團會有圖。
- 已開團購補圖：新增 POST /api/admin/drink-images（依品名重新對應圖片，不動目錄與訂單）；團購設定視窗（飲料團）新增「重新抓取商品圖片」按鈕。
- 50嵐等部分店家在你訂本身就沒有商品照（API 回空），這種仍沒有圖。

## 2026-11-12 lens-shop：後台團購管理新增「刪除」
- DELETE /api/admin/campaigns/:id：永久刪除該團訂單、kv 設定／圖／填單狀態、檔案、聊天室並移出團購清單；預設團 lens 不可刪；開團者只能刪自己的團。前端卡片多「刪除」按鈕（紅字），需確認並輸入團購代號。本機測試建立／刪除成功，未動線上資料。更新 lens-shop/CLAUDE.md。

## 2026-11-12 lens-shop：後台團購卡按鈕對齊
- .acd 改為直向 flex，按鈕列固定在卡片底部，三欄等寬（高 38px、不換行），2 顆按鈕的卡（隱眼團）也與其他卡同寬同高同一條線。

## 2026-11-12 lens-shop：修正後台卡片標籤被拉成整條
- 上一版 .acd 改直向 flex 後「飲料團／隱眼團」標籤被拉滿整列，加 align-self:flex-start 還原成小膠囊。

## 2026-11-12 lens-shop：團購卡片即時倒數
- 卡片右下角原本只顯示「N 小時」（無條件捨去，不會動）。改為即時倒數：不到 1 天顯示 時:分:秒（每秒跳動），1 天以上顯示「N 天 H 小時」，到期顯示「已截止」。

## 2026-11-12 lens-shop：首頁團購列表自動更新
- 在團購列表頁每 15 秒自動重新抓取並重繪（分頁在背景、開著視窗時不更新；切回分頁立即更新）。/api/campaigns 邊緣快取 TTL 由 30 秒降為 10 秒以配合。

## 2026-11-12 lens-shop：CLAUDE.md 新增「用到的外部 API 與金鑰」整理
- 列出 Brevo、GitHub、FILL_KEY、Claude API、你訂、Uber Eats、Google 登入與本站 API 的用途、金鑰存放位置與注意事項（不含金鑰值）。

## 2026-11-12 lens-shop：改由 GitHub 雲端為主要填單者，本機當備援
- closeNotify：飲料團（Uber/你訂）結單一律先觸發雲端工作流程（ids 排除 kv filledIds）；失敗才看本機心跳；都沒有就立刻寄信。ping 回傳待處理清單（cid/status/via/age/ids）；status 支援 takeover、雲端 failed 且本機在線時改交本機（不寄失敗信）；done 時把該次 ids 記入 filledIds；新增 /api/fill/filled 可補記已填訂單。
- watch.py 重寫為備援模式（雲端失敗／240 秒未開始／720 秒未完成才接手，固定程式優先，再退 claude）；雲端工作流程開始時回報 filling。已把本機 done.json 的 drink1112／drink1112a 已填訂單補記進 filledIds，避免雲端重複填。

## 2026-11-12 lens-shop：後台「歷史團購」列表
- 後台團購管理：進行中仍為卡片；已結束的團購移到下方「歷史團購（已結束）」列表，欄位：團購（名稱／店家／代號）、類型、開團時間、結束時間（台北時間，依結束時間新到舊）、人數、金額，操作：管理（切換並顯示該團訂單）、重新開放、刪除。點整列也能切換看訂單。/api/campaigns 新增 endedAt（舊團沒有紀錄時顯示 —）。

## 2026-11-12 lens-shop：自訂團（手動開團、後台自己維護商品）
- 開團視窗新增「自訂團」：只填名稱／代號／達標／截止等設定即可開團（POST /api/admin/campaigns manual:true，建立空目錄）。
- 後台新增「商品管理（自訂團）」卡：新增／編輯／刪除商品，欄位含分類、品名、價格、圖片（上傳或網址）、選項群組（必選、最多選、選項可加價）。新增 POST /api/admin/manual-items 與 drink.js buildManualItems（商品編號穩定）。
- 商店頁文案：自訂團顯示「選購商品」。本機（wrangler dev --local）測過建立、新增、改價、刪除、編號保持，以及後台介面新增含選項商品；圖片上傳沿用既有 product-image 端點，未實測。

## 2026-11-12 lens-shop：未選取團購時網站名稱改為「凱曜團購平台」
- 團購列表（/、/campaigns）與尚未載入團購時，頁籤標題與頂端站名顯示「凱曜團購平台」；進入某個團購後仍顯示該團購名稱。

## 2026-11-12 lens-shop：自訂團不再顯示飲料用語
- /api/campaigns 新增 custom 旗標；前端新增 isCustom()／kindName：自訂團的標籤顯示「自訂團」（卡片、後台、歷史列表）、頂端小字為 EMC GROUP BUY、流程第一步「挑商品、選選項」、下單視窗「數量／單價」與備註範例、明細頁與結單信「杯」改「份」。飲料團與隱眼團不變。

## 2026-11-12 lens-shop：同事登入與管理者登入合併
- 新增共用 loginBox：Google 登入按鈕＋可展開的「管理者密碼登入」；/admin 未登入頁、導覽列登入對話框共用。
- 導覽列帳號圖示：管理者或同事登入後都可開帳號視窗（管理者視窗含「管理後台」「登出」）。
- 原因：使用者希望只有單一登入入口。

## 2026-11-12 lens-shop：自訂團商品管理可調整順序
- 商品表新增「順序」欄，每列 ▲▼ 上移／下移，立即存檔（後端依送入順序保存，商品編號不變，不影響已下訂單）。

## 2026-11-12 lens-shop：商品順序改為拖曳
- 自訂團商品管理：移除 ▲▼，改成每列左側「⋮⋮」把手＋序號圓圈，按住拖曳調整順序（pointer events，手機可用），放開即存檔。

## 2026-11-12 lens-shop：整體介面美化（Codex）＋聊天室重複送出修正
- 交給 Codex 精緻化 public/index.html 樣式：統一綠色、圓角、細邊、柔陰影、按鈕層級與狀態、表格、彈窗、720px 以下排版；未改 JS 邏輯。
- 聊天室：送出時立刻清空輸入框並加「送出中」鎖，避免等待回應期間重按 Enter／送出鈕造成同一則訊息送兩次；失敗時文字放回輸入框。

## 2026-11-12 lens-shop：登入介面改版、移除右上角登入圖示
- 導覽列未登入時不再顯示「同事登入」圖示（登入後才顯示帳號圖示）；登入入口為「我要開團」卡與 /admin。
- 登入對話框／管理頁登入卡重新設計：圖示＋標題、Google 按鈕、分隔線「管理者登入」、常駐的管理者密碼欄位與登入鈕。

## 2026-11-12 lens-shop：導覽列移除帳號／管理者按鈕
- 登入後導覽列不再顯示帳號按鈕（登出在後台頁右上角）。

## 2026-11-12 lens-shop：卡牌補類型字樣＋分享鈕
- 隱眼團卡牌也顯示「隱眼團」灰色小字，與飲料團／自訂團一致。
- 團購卡牌右下角新增分享圖示：複製「發現一個好團購「名稱」，一起來看看！＋/g/<代號>/ 連結」（全域 click 代理，不觸發卡牌跳轉）。

## 2026-11-12 lens-shop：聊天室未讀紅點補強
- 原本只有「開著頁面時」收到新留言才會亮紅點；現在記錄每個團購的已讀位置（localStorage lensChatSeen_<團購代號>），重新進站時若有他人新留言也會亮紅點；打開聊天室即視為已讀。第一次進站（無紀錄）不亮。

## 2026-11-12 lens-shop：卡牌達標時間細分
- 首頁卡牌「N 天達標」：不到 1 小時顯示「N 分鐘達標」、不到 1 天顯示「N 小時達標」，1 天以上維持無條件進位的天數。

## 2026-11-12 lens-shop：1 天以上的開團固定 19:00 截止
- 開團視窗截止時間選「N 天後」時，改為台北時間 N 天後的 19:00（下班時間）；小時選項維持從開團起算；手動填寫不變。

## 2026-11-12 lens-shop：移除開團視窗的 19:00 字樣
- 「N 天後」選項與欄位說明不再標示 19:00（行為不變：1 天以上仍截止於當天 19:00）。

## 2026-11-12 lens-shop：「飲料團」全站改稱「餐飲團」
- 前台、後台、信件與錯誤訊息的「飲料團」一律改為「餐飲團」；設定中的連結欄位標籤改為「餐飲團開團連結（貼上Uber Eats ／你訂開團網址）」。內部程式的 drink 欄位名稱不變。

## 2026-11-12 lens-shop：匯款資訊加入 LINE Pay Money
- 設定與開團視窗新增「LINE Pay Money 帳號（選填）」（kv settings.linePay）；訂單頁／送出後頁面的匯款資訊、確認信（HTML 與純文字）都會顯示；只填 LINE Pay 不填銀行也能正常顯示。

## 2026-11-12 lens-shop：LINE Pay Money 可點開按鈕
- LINE Pay Money 欄位若填 https 連結，訂單頁顯示綠色「LINE Pay Money 付款」按鈕、確認信也是按鈕；填 ID／電話則維持文字。

## 2026-11-12 lens-shop：LINE Pay Money 欄位支援 LINE 加好友連結
- LINE Pay Money 欄位若貼 line.me／lin.ee 連結，按鈕文字顯示「開啟 LINE 對話（LINE Pay Money 轉帳）」（頁面與確認信）；欄位標籤改為說明可貼加好友連結或填 LINE ID。

## 2026-11-12 lens-shop：LINE 連結自動產生 QR Code
- 新增 public/qrcode.js（qrcode-generator 2.0.4，MIT）。LINE Pay Money 欄位為 https 連結時，匯款資訊除了按鈕，還會顯示可掃描的 QR Code（電腦上開頁面、用手機掃）。確認信維持按鈕。

## 2026-11-12 lens-shop：訂單頁 LINE 區塊去重、電腦只留 QR
- 訂單頁上方訂單卡不再重複顯示匯款資訊（保留「匯款回報」卡內的）；LINE 連結在電腦版只顯示 QR Code、手機版只顯示按鈕；信件不變。

## 2026-11-12 lens-shop：LINE Pay 欄位標籤文字
- 開團視窗與後台設定的標籤改為「LINE Pay （貼 LINE 加好友連結或填 LINE ID）」。

## 2026-11-12 lens-shop：後台「離開管理」改為「登出」
- 後台右上角按鈕一律顯示「登出」，並同時清除管理者與 Google 登入狀態後回首頁（原本 Google 登入者只是離開頁面，仍維持登入）。

## 2026-11-12 lens-shop：LINE ID 自動轉成加好友連結
- 欄位填 LINE ID（或 @官方帳號）時，顯示端與信件自動轉為 line.me 加好友連結，因此同樣出現按鈕與 QR Code；電話或其他文字仍維持純文字。後台設定仍保留原本填的內容。

## 2026-11-12 lens-shop：無照片封面改深綠漸層
- 團購卡牌封面沒有商品照時，底圖改為深綠漸層（#1db843→#0d6b22）、白色團名，取代單薄的淺綠色。

## 2026-11-12 lens-shop：「團購中」標籤改深黃色
- 卡牌左上「團購中」由淺黃（#fff8e6）改為較飽和的黃（#FFB800、深褐字）。

## 2026-11-12 lens-shop：刪除團購後「找不到這個團購」＋黃色標籤調亮
- 原因：刪除目前選取的團購後，前端 st.cid 仍指向已刪的代號，導覽列「管理」等連結變成 /g/<已刪代號>/admin，一直回報找不到團購。
- 修正：刪除目前團購後重設為預設團購 lens；路由遇到清單中不存在的團購代號，一律導回 /campaigns。
- 「團購中」標籤黃色由 #FFB800 調亮為 #FFD25A。

## 2026-11-12 lens-shop：新團排最前、預設選最新團、自訂團配色、後台進行中標籤
- 團購清單（首頁與後台）依開團時間新到舊排序（前端 loadCamps 排序）。
- 沒指定團購時（/admin、/cart 等舊式網址、導覽列連結）預設改為最新進行中的團，而非固定 lens。
- 自訂團：無照片封面改紫色漸層、後台類型標籤紫色，與餐飲團／隱眼團區隔。
- 後台卡片「進行中」改為亮黃色膠囊（#FFD25A）。

## 2026-11-12 lens-shop：我參加過的團
- 新增 /joined 頁面：Google 登入後列出此帳號 Email 下過的所有訂單（團名、日期、品項、金額、匯款回報狀態、進行中／已結束／已取消），點擊進入該筆訂單。入口：團購列表標題列、後台右上角。後端沿用 GET /api/auth/orders，擴充回傳團名與明細。未登入時顯示登入卡。

## 2026-11-12 lens-shop：首頁自訂團封面改回綠色漸層
- 移除自訂團無照片封面的紫色漸層，回到與其他團相同的綠色漸層；後台類型標籤的紫色維持。

## 2026-11-12 lens-shop：餐飲團標籤改藍色
- 後台卡片「餐飲團」類型標籤由褐色改為藍色（#d9efff／#0a73b8）。

## 2026-11-13 心情改成頭上旋轉的 3D 圖示
- pixel-plaza/index.html：新增 makeMoodOrb／moodOrb（程式用 three.js 幾何畫，不用圖檔）。開心＝太陽、生氣＝怒氣爆炸（會一縮一脹）、難過＝淚滴、快樂＝愛心；黑色外框、緩慢旋轉與上下浮動，沒有聚光燈、不調暗人物。
- 原本的 2D 心情小圖（.cui-mood）從頭上泡泡堆疊移除；有心情時對話泡泡上移避免重疊。面板內的心情按鈕與狀態列圖示不變。

## 2026-11-13 心情圖示縮小精緻化、對調；鬼火加黑框
- 心情 3D 圖示縮小（約原本一半）並加高光細節；開心改愛心、快樂改太陽；生氣改成三層鋸齒爆炸（紅／橘／黃）。
- 加班鬼火貼圖改成實色＋黑色外框＋眼睛高光（不再用加色混合的光暈），尺寸略縮。

## 2026-11-13 心情圖示去黑框、愛心翻正、生氣改火焰；鬼火還原
- 加班鬼火還原成原本的發光版（不要黑框）。
- 心情 3D 圖示去掉黑色外框，改成自發光＋柔和光暈；愛心翻轉成尖角朝下；生氣改成水滴型紅橘火焰（和鬼火同做法，帶生氣眼睛，會閃動）。
- 面板／心情按鈕的圖示與浮字跟著對調：開心＝愛心、快樂＝太陽。

## 2026-11-13 開心愛心改成圓鼓鼓的立體愛心＋小臉
- 愛心用大圓角擠出（不再扁平），正反面都貼和鬼火同風格的小臉（眼睛高光、腮紅、微笑），旋轉時兩面都看得到。

## 2026-11-13 心情圖示：胖愛心、全部加表情與環境特效
- 開心：更胖更圓的氣球狀愛心＋小臉，周圍升起愛心泡泡。難過：淚滴加哭臉，頭上小雨雲並下雨。快樂：太陽加笑臉，旋轉光芒光暈＋閃爍星芒。生氣：火焰旁有擴散的熱浪環與上飄火星。
- 結構：orb 根節點不旋轉，只有本體（userData.spin）旋轉，特效粒子留在原地；特效在 moodOrb 每幀更新。

## 2026-11-13 心情表情只留眼睛與眉毛
- 愛心／淚滴／太陽的臉拿掉嘴巴、腮紅、眼睛高光，眼睛統一成鬼火那種深色直條，用眉毛表現心情（開心／快樂＝上揚弧眉、難過＝內高外低八字眉）；生氣火焰維持皺眉＋直條眼。

## 2026-11-13 愛心改成真正的圓球狀立體愛心、縮小
- 愛心輪廓繞前後軸鼓成球體（自訂幾何，平滑法線），各角度都是圓的，不再是兩面扁平的擠出片；整體縮小（.78→.6），小臉貼在正反面前方。

## 2026-11-13 快樂（太陽）光束改圓潤
- 光暈射線改成圓頭柔和光束、實體射線由圓錐改圓角膠囊、閃光改成柔光點，不再尖銳。

## 2026-11-13 愛心與太陽的臉：拿掉眉毛、加嘴巴
- 開心（愛心）＝直條眼＋微笑；快樂（太陽）＝直條眼＋張嘴大笑（含小舌頭）；難過仍是八字眉、無嘴。

## 2026-11-13 右上按鈕改 3D 遊戲感
- pixel-plaza/index.html：右上 `.hp-top` 按鈕（切換人物／角色／圖鑑／關閉）加疊層實心側邊、頂部高光、球狀圖示、懸停往前傾浮起（perspective＋rotateX）、按下壓進去。只改 CSS，顏色與圖示不變。

## 2026-11-13 右上按鈕：去黑線、改糖果色
- 右上按鈕拿掉所有黑色外框／黑色厚度，各鈕改用自己的糖果色（切換人物＝青、角色＝橘、圖鑑＝綠、關閉＝紅），厚度用同色系深色，圖示球用該色深色。

## 2026-11-13 其餘 HUD 改 3D 糖果風＋點選範圍限制
- 左上人物卡、上方時鐘、右下說明鈕、手機搖桿、快速選單（狀態／心情）按鈕都換成和右上按鈕同一套 3D 糖果風：無黑線、同色系深色厚度、頂部高光。
- 點選範圍：只能點自己人物周圍 3×人物身高（CLICK_RANGE＝6.6 單位）內的物件／人物；超出範圍不顯示可點游標、不會走過去，手機點地面超出範圍也不移動。點自己的人物、管理者切換人物不受限。

## 2026-11-13 說明鈕：正圓、去掉問號底下的黑方塊
- 右下說明鈕平常是正圓（48px），滑鼠移過去才展開文字；問號圖示本身是白圓，拿掉墊在後面的深色方塊底。

## 2026-11-13 時間欄去掉厚度
- 上方時鐘 .hp-clock 拿掉疊層厚度，只留淡高光與柔陰影。

## 2026-11-13 右上按鈕改回「平常正圓、滑過才展開」
- 右上四顆按鈕預設 48px 正圓只顯示圖示，滑鼠移過去／鍵盤聚焦才展開文字（與右下說明鈕一致）。

## 2026-11-13 設計測試組走路圖修正、管理者可更新企劃同仁頭像快照
- 設計測試組：雲端走路影格是舊的／做錯的（另一個人的黑衣走路圖），所以一移動就變黑衣。用 walk-make 依目前白衣站姿（版本 2）重畫走路影格（sprites-walk／sprites-walk-hd／walk-manifest）；pixel-plaza 載入時，專案裡有對應目前站姿版本的走路圖就優先於雲端走路圖。
- 朱祖翎：管理者在角色工坊按「更新頭像」被擋（pixelOfficeAvatarSnapshot target 只認設計師與已入座的 pixel_office_staff，她已發佈但沒在座位清單 → 找不到這位同仁）。後端改成設定表有這個人且部門為企劃部／專案部／呈鈺顧問也算認得；已 wrangler deploy。新增測試。

## 2026-11-13 設計測試組走路圖再修（站姿升到 v4 後又退回雲端黑衣走路圖）
- 上一版只在專案走路圖版本 ≥ 雲端站姿版本才優先，但設計測試組站姿又升到 v4（走路 manifest 為 v2）→ 又用了雲端舊的黑衣走路圖。改成：專案裡有這個人的走路影格，且雲端走路版本比雲端站姿版本舊（雲端走路圖沒跟上）→ 用專案裡的。本機載入確認走路圖是 sprites-walk-hd 的白衣版。

## 2026-11-13 角色工坊名單納入隱藏的測試帳號
- characterRoster（角色工坊「發佈給誰」／「設為預設」驗名字用）原本把設定表標「隱藏」的人排除，設計測試組是隱藏的測試帳號，所以 Machi 幫它切換預設人物時出現「這個名字不在帳號設定的名單裡」。改成隱藏的人排在名單最後但仍列入（只有管理者讀得到）；已 wrangler deploy。

## 2026-11-13 元宇宙：升級特效（測試版）
- `pixel-plaza/index.html` 新增 `levelUpFx(c)`／`levelFx(c)`：金色光柱、地面光暈與三圈擴散光環、26 顆光點／星星向上飄、「LEVEL UP!」字樣彈出，約 3.2 秒；每幀在 `moodOrb(c)` 後呼叫 `levelFx(c)`。
- 測試入口：點自己人物的快捷卡底部、角色頁面頂端各有「升級特效（測試）」鈕，可即時預覽。正式串接（升級時自動觸發）尚未做。

## 2026-11-13 元宇宙：升級特效全樓層同步＋測試鈕限管理者
- 前台 `updateHud` 偵測等級上升（登入後第一次讀到雲端進度只記錄 `lvSeen`，不觸發）→ 自己播 `levelUpFx`，並經 WebSocket 送 `{t:'lv', lv}`。
- Worker `webSocketMessage` 新增 `lv`：只能代表已通過 hello 的自己，每條連線 3 秒最多一次，廣播 `{t:'lv', n, lv}` 給其他連線；收到的人在 `chars[n]` 身上播特效（不分樓層）。需 `wrangler deploy`。
- 「升級特效（測試）」按鈕只在 `adminHome`（管理者／Machi）顯示，按下同樣全樓層同步（只有操作自己人物時才廣播）。

## 2026-11-13 升級特效：同步診斷提示
- 新增 `lvBroadcast`：測試鈕按下時，若即時通道（WebSocket hello）沒通，畫面提示「只有你自己看得到」；有送出則提示「已同步給其他在線的人」。

## 2026-11-13 升級特效：連按只看到一次
- Worker 升級廣播的限流從每連線 3 秒一次放寬到 0.4 秒一次（原本連按的後幾次被丟掉）。前台再次收到同一人的升級事件會重新播放。

## 2026-11-13 設計部遠征隊（試玩原型上線）
- 新增 `expedition/index.html`：凱曜多元宇宙延伸小遊戲《設計部遠征隊》第一章「最後一版，真的」（three.js r128 取自 cdnjs，單檔）。網址 https://emc-art.com/expedition/ 。
- 人物圖直接用 `pixel-plaza/sprites-hd/` 的 12 方向圖；怪物（插單便條、裝甲、意見分身、版本九頭蛇）為 Codex 生成，存在 `expedition/monsters/*.webp`。
- 目前是獨立頁面、尚未接進站內選單；不碰後端、不寫入任何資料。

## 2026-11-13 影廳＝設計部遠征隊入口、遊戲場景改為戰損辦公室
- `pixel-plaza/index.html`：新增 `updateTheater()`／`expEnter()`／`expLeave()`。登入者走進五樓影廳中央（`THEATER` 範圍）→ 畫面收黑（`#expFade`，1 秒）→ 以全螢幕 iframe 載入 `../expedition/?embed=1`；遊戲內「離開影廳」按鈕以 postMessage（`expeditionExit`，限同網域、同 iframe）通知，收黑後回到影廳。離開後要先走出影廳才會再次觸發；進場期間人物不動。訪客、休假／用餐等離座狀態、坐著時不會觸發。
- `expedition/index.html`：場景從水晶洞穴改為戰損辦公室（龜裂地毯與散落紙張、破窗透火光的後牆、倒塌隔間與翻倒辦公桌、閃爍日光燈、火桶與濃煙、火星）；影廳名稱統一；內嵌時多一顆「離開影廳」鈕。
- 本機測試：`?as=名字` 預覽，用 `window.__pushWS.chars[名字].holder.position` 傳送進影廳驗證收黑流程（只讀、未寫入後端）。

## 2026-11-13 遊戲場景減少雜物
- 遠征隊場景：戰鬥區域（地面中央）清空，紙張、碎片、火桶、桌椅移到兩側與後牆，地板污漬與裂縫減少。

## 2026-11-13 遠征隊：每個角色專屬施放特效
- `expedition/index.html` 新增 `fxSig(id)`：Machi 藍色護盾半球＋六角片、Noise 火焰衝起＋交叉斬、Anna 暗影內縮後爆出尖刺、Amber 金色魔法陣＋星光螺旋（必殺另加流星）、Leona 青綠光柱＋十字上飄＋光環。取代原本共用的光柱。

## 2026-11-13 影廳改名「倉庫」、遠征隊對話時顯示說話人物
- 五樓「影廳」（ROOMS B）所有顯示文字、投影標題、遠征隊內文字統一改為「倉庫」（程式內房間代號 B 不變）。
- 遠征隊開場對話時，說話的角色立繪出現在對話框右側（系統廣播不顯示）。

## 2026-11-13 倉庫黑影、Noise 側面帽子、遠征隊招式名稱配色
- `pixel-plaza/index.html`：倉庫桌上放一道黑色裂縫黑影（billboard＋桌面黑色漩渦），字樣「出現一道裂縫…好像可以走進去 走近看看」，吸引大家走進倉庫中央進入遠征隊。
- Noise 人物圖集（`sprites-hd`／`sprites-walk-hd`／`sprites`／`sprites-walk` 的 Noise.png，HD 兩份另有 webp）：側面 90°／270° 兩格的帽子原本浮在頭上、後腦頭髮外露；改用相鄰 60°／300° 格的頭部（帽子戴好）接在原本身體上，頸部接縫 0.5 格高度。
- `expedition/index.html`：下方職業卡的招式名稱依角色色（Machi 藍、Noise 紅、Anna 紫、Amber 橘、Leona 青綠）著色，卡片左側加同色邊條。

## 2026-11-13 倉庫入口改為魔界黑洞、訪客可點入、對話半身立繪
- `pixel-plaza/index.html`：倉庫桌上改為縮小的橢圓魔界入口（黑洞＋紫紅旋轉光圈，不超出桌面）與一行字「出現一道裂縫..」；新增看不見的點擊區（`pick.kind==="portal"`，`pickInRange` 不限距離），訪客與登入者都能直接點擊進入遊戲（登入者走進倉庫中央仍會自動進入）。
- `expedition/index.html`：開場對話的說話角色改為放大的半身立繪。

## 2026-11-13 遠征隊音效與熱鍵修正
- `expedition/index.html`：新增 `SFX`（WebAudio 即時合成，無音檔）：五位角色各自的普攻與必殺音、受擊／暴擊、治療、護盾、敵人倒下、波次號角、Boss 警報／打斷／全隊重擊、準時交付、勝利／失敗，以及低沉辦公室嗡鳴＋火桶劈啪的環境音；標題列新增「音效：開／關」鈕（記在 localStorage）。
- 熱鍵 1～5／空白鍵在元宇宙內嵌時沒反應：iframe 沒拿到鍵盤焦點。`pixel-plaza/index.html` 載入遊戲後主動聚焦 iframe，並在遊戲開著時攔下外層按鍵、以 postMessage（`expKey`）轉給遊戲；遊戲端 `onKey()` 同時接收鍵盤與轉送。

## 2026-11-13 遠征隊：背景音樂、施放專屬動作
- `expedition/index.html`：新增背景音樂（WebAudio 合成，Am–F–C–G 循環，126 BPM；第 1 波低音＋大鼓＋腳鈸，第 2 波加琶音與軍鼓，第 3 波加入主旋律與更密的鼓），走獨立音量匯流排；標題列新增「音樂：開／關」鈕（localStorage `expMusic`），音效鈕同時靜音全部。
- 施放技能不再共用「往上跳」：`castAnim()` 依角色——Machi 蹲低跳起重踏（落地擠壓＋震動＋衝擊環）、Noise 衝向敵人並旋身（輪播 12 個方向格）、Anna 壓扁消失再彈出（半透明殘影）、Amber 浮空懸停並緩轉、Leona 面向前方上浮舒展。

## 2026-11-13 遠征隊：Machi／Leona 施放動作加大
- Machi：深蹲更深、跳得更高（必殺 2.1 單位）、落地壓扁幅度加倍、震動加大並多一圈白色衝擊環與八團塵土；動作時間拉長到 1.1／1.6 秒。
- Leona：先旋身一圈上升、再面向前方浮在半空（必殺 1.5 單位）大幅搖曳、身體拉長；動作時間 1.2／1.7 秒。

## 2026-11-13 遠征隊人物換成最新版
- 遊戲開啟時向雲端角色工坊讀取最新角色（Machi／Leona 已是新版），失敗則用 expedition/sprites/ 內建圖。
- Noise／Anna 內建圖做了銳化（來源本身每格只有 240px，非真正高解析）。

## 2026-11-13 遠征隊完成排行榜
- 通關算分（10000＋打斷×200＋連攜×100－秒數×10－倒下×800－回舊版×300），結算畫面可輸入名字送出，顯示前 20 名。元宇宙進入時帶入玩家名字。
- Worker 新增 /minigames/exp（GET 查榜、POST 送分），用獨立 Durable Object 名稱 expedition（既有 primary 實例部署後沒重啟、認不得新方法）。分數由客戶端算，只做範圍與頻率限制，未防作弊。

## 2026-11-13 遠征隊排行榜改用登入帳號
- 送分時帶登入 token，Worker 用主站驗證出帳號當榜上名字；沒登入或驗證失敗一律記為「未登入」。通關後自動送出，不再輸入名字。

## 2026-11-13 截稿倒數 2 上架
- 新頁面 deadline/（單檔 canvas）：由 2D 版「截稿倒數」進化。新增題型 色號配對／字距找碴／對比檢查（依關卡解鎖：Lv2 字距、對比，Lv3 色號），高關卡每題加分，最後 10 秒紅框＋滴答、答對粒子、答錯震動、音效與背景音樂、客戶台詞隨關卡變化。
- 成長：稱號（實習生→創意總監，依個人最高分）、8 個成就、連續挑戰天數，存在瀏覽器 localStorage。
- 排行：沿用 /minigames/run、/submit、/board，game=deadline2；伺服器用 deadline/engine.js 重算分數（Worker 與前端同一份題庫）。deadline2 走獨立 Durable Object 名稱 dl2（既有 primary 實例部署後不重啟）。登入帳號記在本人名下。
- 元宇宙：倉庫東北角新增「截稿倒數 2」街機，點擊進入（expEnter 可指定遊戲）。
- 舊的 2D 版 deadline 題庫（archive）不動，仍供舊測試使用。

## 2026-11-13 街機縮小
- 倉庫的截稿倒數街機整體縮為 0.6 倍（含碰撞範圍）。

## 2026-11-13 廢紙投籃 3D 上架＋按鈕去厚度
- 新頁面 hoops3d/（three.js r128）：把 2D 版廢紙投籃改成 3D 辦公室場景（窗戶、背景辦公桌、盆栽、投手、可旋轉紙團、網格垃圾桶＋籃板），物理仍用原本的 sim.js（與 archive 版相同），Worker 的 hoops 逐球重放驗證不用改，沿用 game=hoops 與既有排行。客戶端以固定 1/60 秒 tick 推進，出手紀錄 k 為當下 tick。
- 新增稱號、成就、連續天數、音效與背景音樂；進球紙屑、空心特效、最後 10 秒倒數聲。
- 元宇宙倉庫街機旁加一個垃圾桶＋紙團，點擊進入（expEnter(hoops)）。
- 遠征隊、截稿倒數 2、廢紙投籃 3D 的按鈕與外框移除立體厚度（box-shadow 實心陰影、按下位移），改為按下變暗。元宇宙 HUD 的 pk-* 厚邊按鈕依 UI-SPEC 未動。

## 2026-11-13 元宇宙按鈕去厚度
- pixel-plaza/index.html 最後加一段覆寫 CSS：HUD 右上／右下按鈕、左上人物卡與時鐘、CTA、貓咪動作鈕、送出鈕、快速選單、搖桿都移除底部厚邊與實心疊層陰影，改為柔和陰影，按下縮小。UI-SPEC.md 已註記。

## 2026-11-13 廢紙投籃 3D 調光與放大
- 燈光減弱（半球光 .85→.5、平行光 .75→.42），牆面與背景降亮；鏡頭拉近（z 27→20.5）、頁面寬度 860→1180，場景佔比變大。

## 2026-11-13 廢紙投籃 3D 再調亮並放大
- 光線回調（半球光 .85、平行光 .6，牆與窗戶變亮）；頁面寬度改為依視窗高度撐滿（最大 1560px），鏡頭再拉近（z 19）。

## 2026-11-13 廢紙投籃 3D 修正過曝
- 半球光 .7、平行光 .5，牆面、窗戶、地板底色再降一階，避免死白。

## 2026-11-13 廢紙投籃 3D 小幅調亮
- 半球光 .78、平行光 .55，牆面底色略亮。

## 2026-11-13 倉庫：白板入口、移除投影機、垃圾桶靠牆
- 移除倉庫的投影機（projectorRig room B）與街機；西牆改掛白板「截稿倒數 2」，點擊進遊戲（pick kind arcade 沿用）。
- 廢紙投籃的垃圾桶移到西牆邊（白板下方，x110 z1236），紙團散在旁邊。

## 2026-11-13 三款遊戲跟隨系統深色／淺色模式
- 截稿倒數 2：深色模式頁面、按鈕、畫布底色與提示文字改深色（題目圖形與色塊顏色不變，避免影響色彩題）。
- 廢紙投籃 3D：深色＝夜間辦公室（牆、窗、地板、燈光與天空改深色，窗戶透暖光）；切換系統模式時即時重畫，不用重新整理。
- 遠征隊：原本是深綠主題，新增淺色模式（外框、面板、overlay 改淺綠）；戰場、HUD、必殺卡維持深色以保持辨識。

## 2026-11-13 廢紙投籃 3D 深色模式調亮
- 深色模式的天空、牆、窗、地板底色與格線全部提亮，半球光 1.0、平行光 .85，線條與物件輪廓看得清楚。

## 2026-11-13 三款遊戲加入深淺模式切換鈕
- 標題左側（遠征隊在標題下方）新增「模式：自動／淺色／深色」按鈕，點一下輪流切換，記在 localStorage gameTheme，三款共用；自動＝跟隨系統。CSS 改成 data-theme 可覆寫，頁首 inline script 先套用避免閃爍。
- 廢紙投籃 3D 深色模式再調亮。

## 2026-11-13 三款遊戲改為跟隨網站左側深淺按鈕
- 移除遊戲內自己的「模式」按鈕（避免兩個開關打架）。改讀網站存的 designRequestThemeV1（同網域 localStorage），頁首先套用避免閃爍；網站切換時透過 storage 事件與 pixelOfficeTheme 訊息即時跟著變。網站沒設定過才跟系統。

## 2026-11-13 遠征隊淺色模式戰場調亮
- 淺色模式下戰場環境光 .95→1.75、平行光 .75→1.25，背景與霧改淺暖色並拉遠；深色維持原本暗色辦公室。網站切換深淺時即時套用（applySceneTheme）。

## 2026-11-13 截稿倒數 2／廢紙投籃 3D：深色模式改深綠
- 兩款遊戲深色背景、面板、邊框、3D 場景燈色由深藍改為與遠征隊一致的深綠（#0b1d15 系）；淺色不變。原因：使用者要求統一色調。

## 2026-11-13 廢紙投籃 3D：移除籃框上的橫板
- 籃框連接籃板的橘色連接件原本是一塊橫跨框口的板子，看起來怪；改成貼著框邊的細桿。

## 2026-11-13 元宇宙：玩遊戲時不再被自動更新重整
- 原因：自動更新靠外層頁面的操作時間判斷閒置，玩遊戲時操作都在內嵌 iframe，外層以為閒置 60 秒就重新載入，把遊戲關掉。
- 作法：遊戲 iframe（expFrame）開著時視為使用中、不重整；倒數 2.5 秒內才開遊戲也會取消重整，離開遊戲 60 秒後才會更新。

## 2026-11-13 三款遊戲：手機防誤放大
- 遠征隊／截稿倒數 2／廢紙投籃 3D：viewport 加 maximum-scale=1,user-scalable=no，全頁 touch-action:manipulation（擋雙擊放大），並擋 iOS 的 gesture 與雙指縮放。不攔 touchend，避免連點按鈕被吃掉。

## 2026-11-13 遠征隊：手機按鈕縮小、淺色結果視窗文字加深
- 手機版「準時交付」被後面同權重的 #deliver 規則蓋掉手機規則，top 與 bottom 同時生效而被拉成大方塊；補在樣式最後。其餘 .pk 在手機縮小（字 12px、邊 2px）。
- 結果視窗（淺色）金色字改深琥珀 #8a5300、灰字加深、底色不透明度 .97；結果視窗改為頂端對齊（置中溢出會切掉標題）。

## 2026-11-13 截稿倒數 2／廢紙投籃 3D：淺色模式改淺綠；新增小遊戲色彩規範
- 淺色背景、面板、邊框、文字、3D 場景（牆、地、窗、燈光）由藍灰改為淺綠（#eaf5ee 系）；金色字改深琥珀。規範寫進 CLAUDE.md「小遊戲色彩與手機規範」。

## 2026-11-13 新增「辦公室對決」單機版（duel/）
- 獨立頁面 `duel/index.html`（three.js r128 單檔）：高低落差場地（中央高台＋斜坡＋階梯、桌子、資料櫃、柱子），WASD＋滑鼠轉視角（Pointer Lock，方向鍵備用）、空白跳、Shift 衝刺、左鍵／J 往前揮擊（3 連擊第 3 下重擊）、R 大招、右鍵／Tab 鎖定對手；站高處打低處傷害 +25%。
- 角色用元宇宙的 12 面向圖集（先雲端 atlas-hd、失敗退回 pixel-plaza/sprites-hd/），可選自己與對手；電腦對手三種強度，會走斜坡上高台。先贏 2 局，單局 90 秒。
- 色彩與深淺模式照小遊戲規範（深綠／淺綠、跟網站按鈕）。還沒有元宇宙入口、沒有連線；window.__duel 是除錯用。

## 2026-11-13 元宇宙：倉庫加「拳擊手套衣架」進辦公室對決
- 倉庫北側玻璃牆邊（x=235, z=1100，原始座標）新增衣架：兩根立柱＋橫桿＋下層木板，掛 2 紅 2 藍拳擊手套，上方招牌「辦公室對決」。點手套或衣架（pick kind `duelrack`）→ `expEnter('duel')`，開 `../duel/?embed=1&me=玩家名`；已登記碰撞 rects，點擊不受距離限制（同白板／垃圾桶）。
- 魔界入口的點擊區高度由 1.7 壓成 1.0（y 0.9–1.9），不然從南邊斜視角點手套會先打到入口的點擊區而進到遠征隊。
- duel 頁：結果／開始視窗改頂端對齊，內嵌小視窗時標題不再被切掉。

## 2026-11-13 辦公室對決：跑步影格、全螢幕、往前攻擊、遠征隊特效
- 角色跑動時換成元宇宙的走路影格圖集（雲端 walk-hd 優先，退回 pixel-plaza/sprites-walk-hd/），沒有走路圖的人維持彈跳。
- 畫面改成佔滿整個視窗（stage fixed），按鈕縮到右下角；元宇宙內嵌的 iframe allow 加 fullscreen。
- 攻擊不再自動鎖敵：往人物前方（有按移動鍵＝移動方向；沒按＝鎖定時朝對手，否則朝鏡頭前方）。
- 特效：用 tools 抽取遠征隊的 G/TX 圖形與 addFx 框架（fxRing/Impact/Slash/Trail/Poof/Dust/Beam/Sig）。命中＝斬擊＋衝擊光，重擊加煙霧與地面光環，衝刺＝殘影，跳／落地＝灰塵，大招＝角色專屬招式（Machi 護盾、Noise 火焰、Anna 暗影、Amber 魔法陣、Leona 光柱；其他人依名字分到五種之一）＋閃光、慢動作、鏡頭拉近，贏一局＝光柱。淺色背景改用一般混合避免加色混合看不見。
- 西／東資料櫃從出生點正後方移開，避免鏡頭在起手時被擠到很近。

## 2026-11-13 辦公室對決：加入連線 1 對 1
- `duel/index.html`：開始畫面新增「連線對戰」——快速配對（固定房間 QM0001～QM0006，先當訪客找人，沒人就當房主等；被搶先當房主就回頭加入）、建立房間（6 碼房間碼）、輸入房間碼加入。
- 網路：沿用既有 `DuelRoom` 中繼（`wss://machi-design-api.machi-chen.workers.dev/duel?room=&role=`），**Worker 不用改、不用部署**。房主當裁判（倒數、時間到、判定一局勝負、下一局／比賽結束），雙方各自模擬自己的位置與血量，20Hz 互傳 `s`（位置／血量／狀態）；攻擊方判定命中後送 `h`，由受擊方自己扣血、擊退（衝刺無敵也由受擊方判定）；揮擊／大招／衝刺／跳躍送 `a` 讓對面播特效。房主在西（x=-14）、訪客在東（x=14）。
- 連線時不會因失焦／解除滑鼠鎖定而暫停；對手離線或斷線 → 顯示「對手離開了，算你贏」。再來一場需雙方都按。
- 本機測試：`?ws=ws://localhost:8799` 只在 localhost 有效（真實後端只放行 emc-art.com／github.io）；用兩個 headless 頁面對模擬中繼驗過配對、倒數、移動同步、命中扣血、一局結束勝負一致、下一局、離線處理。

## 2026-11-13 辦公室對決：裝備選擇、攻擊方向、效能、場景；手套架靠牆
- **手套架**（`pixel-plaza/index.html`）：從倉庫中央（z=1100，與椅子重疊）移到北牆邊（z=1062）。
- **攻擊方向**：人物站著不動時朝向鏡頭前方（以前停在最後移動方向，揮擊卻往鏡頭前方，才會看不出方向）；腳下新增半透明「攻擊範圍」扇形／彈道線＋前端箭頭，出招前搖時變亮；對手出招時也會顯示。
- **裝備（開始畫面三個選單）**：武器 6 種——滑鼠（快）、手繪板（均衡）、鍵盤（慢、寬、重）、直尺（長、窄）、電話機（遠程音波，慢彈可閃）、釘書機（遠程連射）；每秒傷害落在 17～21，強項用前搖、距離、窗口換。被動 5 種（咖啡因／厚臉皮／下午茶／加班魂／摸魚大師）、大招 4 種（角色絕技／加班衝刺／茶歇回復／截稿狂暴）。電腦對手每場隨機裝備。連線時 `hi` 封包帶 `lo`，遠端投射物用 `a:shot` 在對方畫面播放，傷害仍由命中方送 `h`、受擊方自己扣。大招充能改成依傷害量計算。
- **效能**：解析度預算（約 230 萬像素）＋ 連續 1.5 秒平均幀時間 >26ms 自動降到最低 0.6 倍；鏡頭跟隨加快（14→26）減少「黏滯」感。
- **場景**：窗外城市天際線（日夜兩張）、東西牆橫幅與時鐘、踢腳板、中央地毯、高台桌墊與銘牌、工作桌螢幕／鍵盤／馬克杯、會議桌筆電文件、資料櫃抽屜與把手、柱子警示帶、盆栽／飲水機／影印機。純裝飾，不影響碰撞。

## 2026-11-13 辦公室對決：遊戲感開始畫面＋邀請連結
- `duel/index.html` 開始畫面重做：大標題、左右對戰卡（頭像、◀▶ 換角色、武器／被動／大招三格卡片，武器顯示傷害／攻速／距離／範圍條）、VS、強度按鈕、底部操作鍵提示。原本的 `<select>`（selMe/selOp/selLv/selW/selP/selU）改成隱藏的資料來源，卡片箭頭去改它。
- 連線大廳參考出氣擂台：快速配對、「邀請朋友」（建立房間後顯示房間碼＋連結，可複製連結／複製邀請文字）、輸入房間碼加入。連結格式 `…/duel/?room=XXXXXX`；點開後自動開啟大廳並帶入房間碼，選好角色按「加入」即連線（不自動加入，因為要先選角色與裝備）。
- 驗證：兩個 headless 頁面對模擬中繼，房主建房→取得連結→訪客開連結→配對→雙方進入倒數。

## 2026-11-13 辦公室對決：揮擊範圍、地板、移除「屁股扇形」
- **屁股的扇形是舊的揮擊弧線 bug**：舊 `slashFx` 的旋轉角算反，揮擊時白色弧線畫在人物背後。已移除，改成 `sweeps`：揮擊時在人物前方畫出與判定完全相同（距離＋角度）的扇形，由內向外擴張、外緣亮邊、重擊變金色；對手出招（含連線對手）也會顯示。
- 地板重畫：4×4 塊地毯方塊（每塊深淺不同、纖維雜點、接縫與縫線），固定亂數種子、日夜主題換色；新增兩側出生點光圈（箭頭朝場中央）與每個實心物件下方的接地陰影。

## 2026-11-13 辦公室對決：連線保活與背景分頁
- 對真實後端（emc-art.com 來源）用兩個 headless 瀏覽器實測：快速配對、邀請連結、`embed=1` 內嵌都能配對並對打、血量兩邊一致，所以基本流程是通的。補強兩個容易「看起來連不上」的情況：
  1. 房主等人時沒有任何封包，中繼可能把閒置連線斷掉，朋友就會看到「找不到房間」——現在每 15 秒送一個 `{t:'p'}` 保活（出氣擂台也是每 20 秒），連線中斷時會明確提示重新建立。
  2. 兩個分頁自己測試時，背景分頁的 `requestAnimationFrame` 會停，該方不會倒數／同步——現在背景分頁改用 200ms 計時器推進模擬（不畫圖），dt 上限放寬。

## 2026-11-13 辦公室對決：出手看得清楚
- 前搖拉長（鍵盤 .34、手繪板 .20、直尺 .24、電話機 .20、滑鼠 .12、釘書機 .10 秒；前搖包含在冷卻內，不影響每秒傷害），讓雙方看得出「要出手了」。
- **對手出手預警**：前搖時對手頭上跳紅色「！」、腳下範圍變紅（大招「角色絕技」前搖畫紅色全範圍圈）；連線時前搖一開始就送 `a:w`／`a:uw`，對方畫面也看得到預警。
- **自己出手**：武器跟著揮動（掃過弧線、放大）、人物往前衝一小步、揮擊範圍弧線；打空會浮出「落空」。被打時畫面邊緣閃紅。

## 2026-11-13 辦公室對決：遠征特效＋大招演出
- 從遠征移植 `fxHeal`（補血十字上飄）、`fxBolt`（飛彈軌跡）：茶歇回復、下午茶被動回血、遠程武器投射物都有特效。
- 新增大招「防護罩」：5 秒吸收 36 點傷害，護盾泡泡＋藍環＋`fxSig` 圓頂；護盾值隨 `s` 狀態（`sh`）同步，受擊方自己扣（`absorb()`）。
- 大招演出：施放時畫面變暗、只有施放者有聚光、其他人與世界進入約 5% 慢動作、上下黑邊＋招式名稱，演出完（1.2～1.9 秒）自動恢復；連線時對手放大招經 `a:ult` → `ultVisual` 同樣觸發。已取代舊的 `slowT` 震波慢動作。
- 驗證：本機單人實測五種大招演出與恢復、護盾泡泡截圖、無 console 錯誤；連線同步與護盾吸收數值未實機測。

## 2026-11-13 辦公室對決：主動型被動「閃身步」「責任壁壘」
- 被動新增「按 E 啟動」型：`PASSIVES.*.act/dur/cd`，欄位 `skT`（啟動剩餘）、`skCD`（冷卻，從啟動時算起）。HUD 多一顆「技能 E」，顯示剩餘/冷卻秒數；機器人也會視情況使用。
- 閃身步（`dodge`，新增）：啟動 5 秒，期間 Shift 衝刺速度 ×2（距離 ×2、無敵時間不變），冷卻 10 秒；時長 5 秒為暫定值。
- 責任壁壘（`thick`，原厚臉皮；存檔鍵不變）：啟動 10 秒受傷 -50%（在 `damage`／`applyHitToMe`），冷卻 15 秒，金色泡泡。
- 連線：`s` 狀態帶 `sk`，對手啟動時本地播特效；衝刺訊息帶 `l`（2＝加長）讓軌跡一致。
- 驗證：本機單人實測閃身步 4.57→9.03、壁壘 HUD/泡泡；減傷 50% 與連線同步未實測。
## 2026-11-13 角色頁新增多個元宇宙入口
- 角色工坊（獨立 repo `emc-ai-stage-classifier`，本機在 `~/Documents/outfit-src/`，已用 `deploy-cloudflare.mjs` 部署）：功能介紹區「PUBLISH」卡片加「進入多元宇宙 →」；角色製作單管理每列（已上線且預設中）加「在元宇宙看」；完成畫面（已上線）加「去辦公室看看 →」。三處都送 `postMessage({type:'emcOpenUniverse', name?})` 給外層。
- 主站 `site.js` 接收（驗 `OUTFIT_ORIGIN`）後呼叫 `openUniverse()`。`name` 目前只是帶著，進去後鏡頭還不會對準那個人（元宇宙尚無對應網址參數）。
- 提醒：CLAUDE.md 說角色工坊不在本機，其實有一份在 `~/Documents/outfit-src/emc-ai-stage-classifier/`。

## 2026-11-13 辦公室對決：對手動作加入死亡推算，減少連線延遲感
- 原本對手位置只會「朝最新收到的封包位置」平滑靠近（20Hz 收封包），封包間隔中會停著不動、下一包到才突然往前追，距離越遠／網路越不穩，越感覺卡頓延遲。
- 新增死亡推算（dead-reckoning）：收到新位置封包時順便算出對手的瞬時速度，封包間隔中用這個速度往前推算（最多推 0.12 秒，避免過衝），讓對手動作在沒收到新封包的空檔也能連續前進，新封包到了再平滑收斂，不是整段停滯。平滑收斂速度也從 k=1-e^(-18dt) 提高到 k=1-e^(-22dt)，追上得更快。
- 這只能改善「畫面上的卡頓／拖影」，無法消除網路本身的來回延遲（RTT）：對手真實動作、命中判定仍要等封包送達，兩地距離遠、訊號不穩時還是會有基本延遲，這部分無法用前端補完全消除。
- 驗證：抽出 `stepRemote` 用 Node 單元測試模擬「封包延遲 160ms」情境，確認死亡推算期間位置持續前進（不卡住）、新封包到達後平滑收斂；單人模式畫面與 console 正常，未做真人連線延遲對照測試。

## 2026-11-13 辦公室對決：手機觸控支援
- 原本完全依賴鍵盤（WASD/空白/Shift/J/R/E/Tab）＋滑鼠指標鎖定視角，手機沒有這些，等於不能玩。
- 偵測 `matchMedia('(pointer: coarse)')` 判斷是否觸控裝置，只有觸控才顯示新的 `#tctl` 控制層：
  - 左下角虛擬搖桿（仿 `pixel-plaza` 的 `#stick` 寫法）控制移動方向，疊加進原本鍵盤的 `mx/mz` 計算。
  - 畫面空白處單指拖曳＝轉視角（取代滑鼠 `movementX/Y`，因為手機沒有指標鎖定那套）。
  - 右下角圓形按鈕：攻擊／跳／衝刺／大招／被動技能 E（技能存在才顯示）；右上角：鎖定、暫停。都直接設對應的 `want*` 旗標或呼叫既有函式，跟鍵盤共用同一套邏輯。
  - 觸控時不再呼叫 `requestPointerLock()`、畫布的滑鼠點擊攻擊／鎖定邏輯也跳過，改走上面這套，避免兩套輸入互相干擾。
- 驗證：模擬手機視窗（375×812＋touch）實測開局、搖桿移動（位移 2.73）、攻擊鈕（觸發 atkCD）、跳躍鈕（離地）、拖曳轉視角（畫面確實轉向）、鎖定/暫停鈕（狀態正確切換），無 console 錯誤；桌機視窗確認觸控層維持隱藏、滑鼠流程不受影響。真人手機（iOS/Android 實機瀏覽器）未測。
- 已知限制：搖桿只有方向沒有類比力度（推一半跟推到底一樣是全速，跟鍵盤輸入一致）；沒有做雙指縮放鏡頭距離（桌機用滾輪）。

## 2026-11-13 修正：duel/ 等小遊戲改了沒自動上線
- 查「手機版還是沒有搖桿與按鈕」才發現：自動發布流程 `.github/workflows/update-database-archive.yml`（實際上是部署 GitHub Pages 的那個流程，名字是舊的）用白名單 `paths:` 過濾，只有改到清單裡的檔案／資料夾才會在 push 時觸發部署；`duel/` 根本不在清單裡，所以今天改的好幾個 commit（特效、死亡推算、被動技能、觸控介面）都沒有真的上線，線上還停在更早之前的版本。
- 這個流程也有 `schedule: cron: "17 * * * *"`（每小時補跑一次，理論上不管白名單都會重新發布），但觀察到這幾小時完全沒有排程觸發的紀錄（GitHub 排程本來就不保證準時，加上這段時間密集 push 讓同個 concurrency group 一直取消重排，可能因此被跳過），所以也沒補上。
- 處理：手動 `gh workflow run update-database-archive.yml` 補發一次；並把 `duel/**`、`hoops3d/**`、`expedition/**`、`deadline/**` 加進 `paths:` 白名單，以後改這些小遊戲 push 到 main 就會直接觸發部署，不用等每小時的排程。
- 之後如果某個小遊戲改了但線上一直沒變、又不想等，可以直接在 GitHub 網頁的 Actions 分頁手動 Run workflow「Sync history database with current database」。

## 2026-11-13 修正：手機選單滑不動、過時的「請用電腦玩」提示
- 查「手機版還是沒有搖桿與按鈕」時發現 `#stage{touch-action:none}`（原本是給遊戲中操作用的）其實是在 hoops3d 共用的 `<head>` 樣式裡設的，後面我們自己的 EXTRA CSS 想覆蓋 `#stage` 的其他屬性時沒有一併覆蓋 `touch-action`，導致 CSS cascade 上這條舊規則一直生效，整個 `#stage`（包含選單）在觸控裝置上完全不能滑動——手機螢幕比選單內容矮時，「開始對決」「連線對戰」按鈕滑不到、按不到。改成把 `touch-action:none` 只放在畫布 `#c3` 本身（遊戲操作需要），`#stage` 改回 `auto`，選單才能正常滑動。
- 清掉開場選單一句舊的提示字「這款需要鍵盤與滑鼠，請用電腦玩。」（偵測到觸控裝置就顯示），在加入手機搖桿/按鈕之前留下的，沒清掉會誤導剛做好觸控操作的使用者；改成提示搖桿/按鈕怎麼用。觸控裝置也隱藏鍵盤快捷鍵那排提示（WASD／Shift／R 等，手機用不到）。
- 驗證：改用真正的 iOS 模擬器（iPhone 17、iOS 27.2，桌機這次裝好 Xcode 才能用）實測——選單能滑到最下面並順利開局，進遊戲後搖桿移動、攻擊鈕（含落空提示）、跳躍鈕、畫面拖曳轉視角都正常運作；過程中也發現用程式注入的觸控手勢有時候即使路徑正確也滑不動選單（換一次就正常），懷疑是自動化工具本身送觸控事件的時序問題，不是頁面的 bug——真人手指滑動應該不會有這個隨機性。

## 2026-11-13 辦公室對決：手機直式玩時強制轉橫式
- 手機直立拿著玩時，畫面是直的，但遊戲畫面是 16:9 橫長，只能用螢幕寬度那一小段高度，看起來很小。改成：進入對戰（state 離開選單那刻）且偵測到「觸控裝置＋目前是直式」時，用 CSS 把整個 `<body>` 轉 90 度塞滿螢幕（`transform:rotate(90deg) translateY(-100%)`，`width/height` 互換成 `100vh/100vw`），畫面變成滿版橫式，使用者需要自己把手機橫拿才看得正；真的拿去橫放時（裝置方向變成 landscape）這條判斷會自動失效，直接用瀏覽器原生的橫式排版，不會轉兩次。
- 連動修正：`#c3`（遊戲畫布）原本用 `100vw/100vh` 定大小，旋轉後這兩個單位還是對應「實際裝置」而不是轉過的畫面，改成跟著 `#stage` 用 `100%`；渲染器 `resize()/applyPR()` 也改成偵測到上述旋轉時把寬高互換再丟給 three.js，否則畫面雖然轉了方向，相機比例還是算錯的。
- 驗證：先在 Chrome 手機模擬模式用 JS 量測（確認 body 真的變成 812×375、canvas 跟著變成 812×375），再用 iOS 模擬器（iPhone 17, iOS 27.2）截圖確認畫面真的轉向滿版；桌機、以及手機「真的橫拿」的情況都確認沒受影響（條件判斷會自動關閉）。
- 遠征隊也收到同樣需求，但架構不同（沒有辦公室對決那套全螢幕機制，而且「團隊協作條」`#gauge` 在遊戲畫布外面），直接套同樣做法會把協作條藏起來，還沒處理——先不動，之後再找時間仔細改。

## 2026-11-13 辦公室對決：修正手機鎖定按鈕失效、搖桿/按鈕貼邊
- 鎖定鈕在第二局失效：每局開始 `startRound()` 只清了桌機 HUD 的 `cdL` 鎖定高亮，忘了清手機觸控鈕 `tbL`，導致新的一局內部 `lockOn` 已重置成 false，但手機按鈕視覺上還顯示「已鎖定」，玩家點一下其實是把它打開（看起來沒反應），要連按兩下才會回到真正可用的狀態。已補上清除。
- 「走直線越走越偏右」：追查後其實是同一個 bug 的連帶效果——鎖定沒清乾淨、意外卡在開啟狀態時，鏡頭會自動朝對手慢慢轉（`lockOn` 開啟時的自動瞄準），玩家以為自己在走直線，實際方向一直被往對手那邊拉；用 Node 量測純搖桿輸入（鎖定關閉）在 12 個取樣點間 z 完全不變、x 線性遞增，確認搖桿／移動計算本身沒有系統性偏移，修好鎖定重置後這個「偏移」就不會再發生。
- 搖桿／右側技能按鈕太貼手機邊緣：全部按鈕與搖桿的 `right`／`bottom`／`left` 改成疊加 `env(safe-area-inset-*)`，並把基礎留白加大（搖桿離底部從 40～50px 加到 76～92px，避免手指拉到底部時被 iOS 邊緣手勢搶走；技能鈕群整組往內縮一截）。
- 驗證：模擬手機瀏覽器實測——開一局、鎖定鈕切到開啟、把對手打倒讓它自然進入下一局，確認 `tbL` 的 `on` 樣式正確清掉；搖桿推滿直線 12 次取樣、z 座標完全不變；用 `getComputedStyle` 核對搖桿與六顆技能鈕在新版面下的 right/bottom 數值都套用了放大後的留白。真機（含瀏海/底部手勢條的安全區域）未實測，`env(safe-area-inset-*)` 在模擬器一律是 0，實機效果還需你確認。

## 2026-11-13 元宇宙：手機右上按鈕正圓＋HUD 層級最前
- 手機右上按鈕寬度被 `width:48px!important` 撐成橢圓（高 42）→ 手機改成 42×42（hover 不展開）。
- `#hud` z-index 5→11（`#load` 12），名牌／對話泡泡／提示框（≤7）不再蓋住左上名牌卡與右上、右下按鈕。

## 2026-11-14 辦公室對決：簡易 3D 骨架角色（?rig=1）
- duel/index.html 新增 makeRig/updRig：頭、軀幹、雙臂、雙腿可擺動的簡易模型，用 duel/skins/Machi-{front,side,back}.png 三視圖貼皮（自動去背）；動作：待機、走、跑、跳、揮擊、衝刺、受擊、倒地。網址加 ?rig=1 才啟用，預設仍是原本的 2D 角色。其他角色要補三視圖並登記到 SKINS。

## 2026-11-14 辦公室對決：3D 角色改 Q 版比例、武器圖示去白底
- ?rig=1 的角色改為大圓頭＋短手短腿，三視圖整張依法線投影到圓形零件上（不再是方塊貼圖）；武器圖示改為自繪（原 emoji 在 Windows 會帶白色方框）。

## 2026-11-14 辦公室對決：改用輪廓建模的 3D 角色（?rig=1）
- 用角色 12 角度圖集的輪廓做體素雕刻（carveRig），顏色由圖集投影，切成頭/軀幹/雙臂/雙腿並用程式動作驅動；所有本機 12 角色都適用，不需另外三視圖。取代之前的方塊／球體版本。

## 2026-11-14 辦公室對決 3D 角色：貼皮變清楚、手臂側面補封面
- 體素邊長 .024 -> .015；零件交界補封面並改雙面，修手臂擺動時的穿透。

## 2026-11-14 辦公室對決 3D 角色：武器跟著右手
- ?rig=1 時武器圖示改為跟隨右手位置（隨揮擊動作移動），且不被身體遮住。

## 2026-11-14 辦公室對決 3D 角色：表面改平滑
- 體素場模糊後用 surface nets 抽出平滑曲面（每零件獨立封閉網格），顏色逐頂點依視角加權混合，取代方塊階梯感。

## 2026-11-14 辦公室對決 3D 角色：消除殘影、武器對準手
- 顏色視角混合指數 6 -> 40（只在視角交界處混合，臉不再出現多對眼睛）；武器位置改為手臂幾何實際的手端。

## 2026-11-14 辦公室對決 3D 角色：改用圖集像素直接貼面
- 每個三角面選最正對的視角，UV 直接對應 12 角度圖集像素（取代頂點色補間），並把去背邊緣顏色向外延伸；細節回到跟原素材同等級。

## 2026-11-14 辦公室對決 3D 角色：遮擋檢查，消除重複的眼睛／髮絲／手腳
- 每個三角面貼圖前，沿視角方向檢查是否被其他部位擋住，被擋的改用其他角度；正前方視角略為優先。

## 2026-11-14 辦公室對決 3D 角色：側面多餘眼白／殘影
- 取消正前方視角加分；被擋住時只允許改用夾角 44 度內的視角，避免斜貼把特徵拉伸到側面。

## 2026-11-14 辦公室對決：小招提示與冷卻顯示
- 「被動」介面標籤改稱「小招」。發動小招（責任壁壘、閃身步）時，我方在畫面左側、對手在右側跳出頭像＋招式名稱橫幅（約 1.7 秒），比照遠征隊。
- 小招冷卻：底部按鈕顯示「作用／冷卻／就緒＋秒數」並有進度條；手機的 E 鈕直接顯示倒數秒數。

## 2026-11-14 辦公室對決：修武器圖示偶爾出現方形底圖
- 手持武器 sprite 的透明區也寫入深度緩衝，會把之後才繪製的角色／特效擋出一個方形，視繪製順序時有時無。改為 depthWrite:false（並加 alphaTest）。

## 2026-11-14 辦公室對決：勝利光束跟隨人物
- fxBeam 新增 follow 參數，勝利光束（及茶歇回復光束）每幀跟著角色位置。

## 2026-11-14 辦公室對決：大招充能加快
- 戰鬥中每秒自動 +1 大招進度；命中充能由 min(13, 傷害×0.9) 提高為 min(20, 傷害×1.4)。摸魚大師仍 +35%。

## 2026-11-14 辦公室對決：戰鬥介面改為遊戲感，技能顯示可施放／冷卻
- 上方雙方資訊改為面板：頭像、血量數字、大招百分比。
- 下方新增技能列（跳／武器／衝刺／小招／大招／鎖定）：可施放＝綠色發光、冷卻中＝灰暗＋轉圈遮罩與秒數、作用中＝金色閃爍、大招充能顯示百分比；舊的文字膠囊列隱藏。手機版沿用觸控按鈕。

## 2026-11-14 辦公室對決：上方大招條文字
- 大招條加高到 21px，百分比文字不再被裁切；充滿時文字改深色以免看不清。

## 2026-11-14 辦公室對決：手機版介面改版
- 觸控按鈕改為遊戲式：圖示＋名稱，冷卻中灰暗並有轉圈遮罩與秒數，可施放發光，作用中金色閃爍，大招顯示充能百分比。
- 手機上方雙方面板縮小（頭像、血量、大招
## 2026-11-14 辦公室對決：手機版介面改版
- 觸控按鈕改為遊戲式：圖示＋名稱，冷卻中灰暗並有轉圈遮罩與秒數，可施放發光，作用中金色閃爍，大招顯示充能百分比。
- 手機上方雙方面板縮小（頭像、血量、大招百分比），隱藏裝備文字；小招提示橫幅在手機縮小並移到上方。

## 2026-11-14 辦公室對決：手機直式搖桿與按鈕
- 搖桿：直式手機時整個畫面用 CSS 旋轉 90 度，原本搖桿用螢幕座標計算，方向差 90 度、很難操作；jMove 在 isRot() 時轉回遊戲座標，並加死區、放大搖桿與觸控範圍。
- 觸控按鈕：名稱改放在按鈕下方（不再擠在圖示上），重新排列位置避免互相遮擋。

## 2026-11-14 辦公室對決：搖桿比照元宇宙
- 搖桿外觀與手感改成與元宇宙（pixel-plaza）相同：110px 半透明底、綠色立體旋鈕、推到 45px 即滿速、旋鈕位移 30px、無死區；保留直式手機畫面旋轉的座標換算。

## 2026-11-14 新遊戲：大顆足球賽（soccer/，第一版原型）
- 新增 `soccer/index.html`（three.js 單檔）：木地板球場、超大辦公室健身球；1v1／2v2／3v3 對電腦，難度 3 級，時間 2／3／5 分，平手進延長賽（金球制）。
- 操作：WASD 移動、空白鍵按住蓄力放開「大力推」、Shift「衝撞」（撞飛對手）、E「撲接」（守門，擋球後需休息）；手機為元宇宙式搖桿＋三顆技能鈕（冷卻顯示），直式畫面沿用旋轉 90 度做法。
- 角色用 12 角度圖集（`pixel-plaza/sprites-hd/`）公告板；對手／隊友由簡易 AI 控制（進攻繞到球後推、防守卡位、撲接）。
- 風格與遠征隊／辦公室對決刻意區分：明亮「公司運動會」配色、轉播比分條、藍紅隊。
- 尚未做：連線對戰（第二階段）、元宇宙入口（尚未登記進 `EXP_GAMES`）、排行榜。`?debug=1` 會在 `window.SOCCER` 暴露內部狀態供測試。

## 2026-11-14 元宇宙：加入「大顆足球賽」入口
- 倉庫東南角新增大顆健身球＋小球門＋招牌「大顆足球賽」，點一下進遊戲（`EXP_GAMES.soccer`，kind `soccerball`）；`soccer/index.html` 支援 `?embed=1`（顯示「離開」鈕）與 `?me=名字`（預選自己的角色）。
- 位置在倉庫東南（約 250,1221 px），避開東牆門（z 1118–1170）、中央入口區與手套衣架；實機畫面尚待確認位置是否擋路。

## 2026-11-14 新遊戲：辦公室賽車（kart/，第一版原型）
- 新增 `kart/index.html`（three.js 單檔）：辦公椅賽車，8 位車手（我＋7 位電腦）、封閉樣條賽道（辦公隔板護欄、橘白路緣、起終點拱門、場邊辦公室雜物）、2／3／5 圈、難度 3 級（含橡皮筋追趕）。
- 玩法：漂移累積加速（藍／橘兩段）、加速板、起跑加速；道具箱給 ☕咖啡（加速）、🧻碎紙屑（丟在身後）、📌訂書機彈（直射）、📎迴紋針（追蹤前車）；道具依名次加權。
- 操作：WASD／方向鍵、空白鍵漂移、Shift／E 用道具；手機自動油門＋搖桿轉向＋漂移／煞車鈕，直式畫面沿用旋轉 90 度做法。支援 `?embed=1`／`?me=名字`。
- 風格：深紫夜色＋霓虹橘黃的街機賽車風，不同於遠征隊／對決（綠）與足球賽（藍）。
- 尚未做：元宇宙入口、最佳單圈排行榜、連線、更精緻的車與場景美術。`?debug=1` 暴露 `window.KART` 供測試。

## 2026-11-14 辦公室賽車：修正左右轉向相反
- 鏡頭朝 +z 時 +x 在畫面左邊，原本「按右」會讓航向角增加而向左轉。readMe 的轉向正負號對調（按右＝負值），搖桿同樣；電腦車手不受影響。已用程式驗證按右會往畫面右方移動。

## 2026-11-14 辦公室賽車：場景改為辦公室大廳
- 外圍改成封閉辦公室：地毯地面、窗景牆、天花板燈板、橘白柱子；賽道旁擺設改成隔間、排桌（含螢幕與辦公椅）、檔案櫃、盆栽、飲水機、影印機、白板、圓形會議桌；賽道上方掛「KPI 衝刺／準時下班／會議室滿了／今天要交稿／咖啡補給站」橫幅。

## 2026-11-14 辦公室賽車：改成「凌亂的辦公室走道」，不是真的賽車跑道
- 路面改成磨舊的地毯走道（無中線）；路緣改為黃黑地板警示膠帶；兩側護欄改由辦公室家具圍出（隔板、桌子、檔案櫃、紙箱堆、盆栽），地上散落文件、便利貼、紙杯、電線；加速板改成便利貼箭頭；起跑拱門改寫「上班打卡 ★ 下班衝線」。
- 家具與雜物以材質分批合併成少量 mesh，減輕手機負擔。

## 2026-11-14 元宇宙：加入「辦公室賽車」入口；倉庫不再一進門自動進遠征隊
- 倉庫西北角（約 150,1086 px）新增橘色賽車辦公椅＋招牌，點椅子進 `kart/`（`EXP_GAMES.kart`，kind `kartchair`）。
- `updateTheater()` 不再偵測「走進倉庫中央」就自動 `expEnter()`；遠征隊改為只能點桌上的「出現一道裂縫」進入（原有 `portal` 點擊）。

## 2026-11-14 新遊戲：辦公室槍戰（fps/，第一版原型）＋足球賽／槍戰角色改用「跑步 12 視角」
- 新增 `fps/index.html`（three.js 單檔，第一人稱）：辦公室競技場（柱子、隔間、辦公桌、檔案櫃、四角會議室）；1v1／2v2／3v3 對電腦，目標擊殺 10／15／25；5 種武器（📌訂書機連發、⌨️鍵盤霰彈、🖱️滑鼠精準、📏直尺狙擊含瞄準鏡、☎️電話火箭），彈藥無限；小招（閃身步／責任壁壘／咖啡因）、大招（角色絕技震波／截稿狂暴／茶歇回復，靠時間＋命中＋擊殺充能）；咖啡杯補血點；擊殺紀錄、命中標記、受擊方向、Tab 戰績。
- 電腦對手用 A* 導航格走位、視線判定、反應時間與瞄準誤差（隨難度）；電腦用 12 角度圖集公告板＋跑步圖集。
- 操作：電腦鎖定滑鼠 WASD／空白跳／Shift 疾跑／左鍵射擊／右鍵瞄準鏡／1–5 換槍／E／R；手機左搖桿＋右半畫面滑動轉視角＋射擊／跳／瞄準／換槍／小招／大招鈕，直式畫面同樣旋轉 90 度。支援 `?embed=1`／`?me=`。
- 風格：碳黑底、琥珀＋冰白細線 HUD、斜切面板（不同於其他遊戲）。
- 足球賽 `soccer/` 與槍戰電腦角色：移動時改用 `pixel-plaza/sprites-walk-hd/` 的跑步圖集輪流換幀（與辦公室對決同一套 12 視角跑步畫面）。
- 尚未做：元宇宙入口、連線、排行榜、武器／場景美術精修；`?debug=1` 暴露 `window.FPS`。

## 2026-11-14 辦公室槍戰：滑鼠鎖定失敗時的備案
- 若瀏覽器不給鎖定滑鼠（`pointerlockerror`、900ms 內沒鎖定、內嵌限制等），改走「一般滑鼠模式」：游標隱藏、移動滑鼠即轉視角、並提示；方向鍵可轉視角（平常也可用）。遮罩點擊會重新嘗試鎖定。

## 2026-11-14 辦公室槍戰改為英雄射擊（鬥陣特工式）：5 位英雄＋3v3 控制點
- 玩法：選英雄（不再換槍），3 對 3，占領場中央控制點：只有一隊在圈內才會占領，兩隊都在為爭奪；擁有控制點且圈內無敵人時隊伍進度增加（約 71 秒滿），先到 100% 獲勝，8 分鐘到則比進度。陣亡 5 秒後重生，期間可改選英雄（1–5）。
- 英雄：Machi（重裝 HP200，鍵盤霰彈；E 壁壘護盾、Shift 衝鋒、Q 震地暈眩）、Noise（輸出，訂書機；E 閃身步、Shift 咖啡因、Q 截稿狂暴）、Anna（輸出，直尺狙擊；E 彈跳、Shift 標記、Q 全場鎖定）、Amber（支援，滑鼠手槍；E 治療光環、Shift 鼓舞、Q 全隊回滿）、Leona（輸出，電話火箭；E 火箭跳、Shift 震波、Q 連環轟炸）。大招靠時間、傷害、治療、占點充能。
- 電腦隊友／對手：依英雄使用技能、占點／防守、支援跟隨隊友、血低找咖啡杯；沿用 A* 導航與視線判定。
- 介面：英雄選擇卡、上方雙隊進度條＋控制點狀態環、左側隊友血量、下方 E／Shift／Q 技能冷卻（可施放／冷卻中）、陣亡重選列、Tab 戰績（擊殺／死亡／傷害／治療）。手機改為射擊／跳／瞄準／技能一／技能二／大招。
- 風格維持碳黑戰術風（使用者決定先不改）。

## 2026-11-14 辦公室槍戰：陣亡倒地、敵我辨識
- 陣亡後角色會倒在地上（原本每幀把旋轉重設，所以一直站著）。
- 敵我標示更明顯：腳下加粗色環＋半透明底、頭上有隊伍色三角箭頭、名字前加「友／敵」、血條用隊伍色並加深色底；友軍的名牌與血條可穿牆看見，敵人只有被標記時才可穿牆。

## 2026-11-14 辦公室槍戰：5v5（1 重裝＋2 輸出＋2 支援）與槍械／攻擊畫面重做
- 隊伍：改為 5 對 5，每隊固定 5 位英雄各一（Machi 重裝；Noise、Anna 輸出；Amber、Leona 支援）。Leona 改為支援「電話客服」：電話訊號彈（敵人受傷、隊友被治療）、E 療癒訊號（瞄準的隊友 +70）、Shift 不再占線（護甲 40）、Q 全頻道廣播（全隊護甲＋治療＋傷害 ×1.3）。新增護甲機制。陣亡重選英雄＝與同隊電腦交換英雄。
- 手持武器重做：有手臂（依英雄袖色）、鍵盤有鍵帽貼圖、直尺有刻度貼圖與瞄準鏡、電話有按鍵板與話筒；開火動畫（訂書機上蓋後座、鍵盤泵動、電話話筒彈動）、移動晃動、星形槍口火焰＋動態光源、彈殼／釘子火花。
- 攻擊畫面：發光光束彈道（依武器粗細）、彈孔貼花（依命中面法線）、命中火花與煙、敵人被打中噴出文件紙屑、傷害／爆頭／治療／擊倒浮動數字、火箭拖尾與爆炸（火球、衝擊環、碎片、煙、閃光）、技能擴散環、治療光環上升粒子；依武器切換準心樣式。

## 2026-11-14 辦公室槍戰：血條、角色亂轉、持槍與手持動作
- 血條：角色頭上改為有外框、每 25 點一格、護甲段另色的畫布血條（變寬變粗）；自己的血條與隊友血條加粗加框。
- 角色亂轉：電腦走路路徑平滑（略過太近的節點、轉向速度降為 3.2 rad/s），畫面朝向用平滑值並加上 12 視角切換遲滯（角度差超過 1.6 格才換），避免左右來回閃動。
- 敵我角色現在手上都有對應的 3D 持槍（跟著朝向與俯仰，開火時後座＋角色微縮放）；第一人稱手持武器加視角慣性晃動、呼吸起伏、換英雄／重生的舉槍動作。

## 2026-11-14 辦公室槍戰：敵人紅色輪廓
- 敵方角色加一層放大的紅色剪影（同貼圖、alphaTest、不做深度測試），畫在角色之前：看得到的敵人邊緣有紅框，躲在牆後的敵人則顯示為紅色剪影（鬥陣特工式）。友軍不加輪廓。

## 2026-11-14 辦公室槍戰：技能提示、冷卻讀秒、坦克 500 血
- 施放技能時：畫面中下方跳出「圖示＋技能名」大字（大招另有琥珀色螢幕邊緣閃光與更強的音效），施放者頭上浮出技能名標籤（敵我都看得到），E／Shift／Q 各有不同音效。
- 技能格放大到 92px，中央大字讀秒（冷卻中顯示剩餘秒數，10 秒內顯示小數；效果持續中以金色顯示剩餘時間；大招顯示充能百分比），就緒時綠光並有彈跳；手機技能鈕也加上遮罩與讀秒。
- 坦克 Machi 血量改為 500，血條格線隨之放寬（每 100 點一格）。

## 2026-11-14 辦公室槍戰：牆後的敵人不再看得到
- 敵人紅色輪廓改為會被牆擋住（深度測試開啟）；只有被 Anna「標記」的敵人才會隔牆顯示（技能效果）。

## 2026-11-14 辦公室槍戰：命中提示加強
- 準心命中標記放大（46px、粗線、發光、彈出動畫），爆頭黃色、擊殺紅色；命中／爆頭／擊殺音效改為更響的多層音。
- 傷害數字加大（一般白、爆頭黃、擊殺紅）；被打中的敵人整個變紅閃一下並微幅放大；擊殺時畫面下方跳出「✕ 擊倒　英雄名」。

## 2026-11-14 辦公室槍戰：命中標記還原；移除所有隔牆顯示
- 準心命中標記樣式還原成原本大小。
- Anna「標記」與「全場鎖定」不再讓敵人穿牆顯示，改為被標記的敵人 4／7 秒內受到的傷害 +25%（易傷）。現在任何情況下躲在牆後的敵人都看不到。

## 2026-11-15 辦公室槍戰：開場讀秒可轉視角、死亡觀戰隊友
- 開場倒數（count 狀態）也能用滑鼠／觸控／方向鍵轉視角（不能移動與射擊）。
- 陣亡後鏡頭切到存活隊友的肩後視角（會被牆擋、不穿牆），上方顯示「觀戰 英雄名（HP）　重生 N 秒」；左鍵／空白鍵（手機點畫面）切換下一位隊友，←／→ 切換；隊友全滅則維持原本的死亡視角。重生後回到自己的視角。

## 2026-11-15 辦公室槍戰：角色朝向前後狂跳
- 原因：5v5 每隊都有同一位英雄，兩個同英雄的角色共用同一份貼圖物件，12 視角的 offset 互相蓋掉，朝向就在前／後之間跳。改為每個角色各自載入一份貼圖（站姿與跑步圖集都是），已用兩位同英雄、朝向相反的角色驗證各自正確。

## 2026-11-15 元宇宙倉庫：加入「辦公室槍戰」入口，並清掉擁擠的擺設
- 新增紙靶＋桌上的訂書機槍（約 182,1226 px，倉庫南側），點一下進 `fps/`（`EXP_GAMES.fps`，kind `fpstarget`）。
- 拳擊手套衣架改為「一支立架掛一副拳擊手套」（原本兩根立柱＋橫桿＋底座腳＋木板＋四隻手套），碰撞與點擊範圍縮小。
- 倉庫桌子（184,1160）四張椅子移除；賽車椅縮小為 0.68 倍，招牌、碰撞與點擊範圍一併縮小。

## 2026-11-15 辦公室槍戰：場地修飾
- 地板改為地毯方格＋十字主通道、藍／紅出生區底色與標字、控制點同心圓與警示線；牆邊加踢腳板與橘色腰線；四面牆加窗景（城市天際線）、海報（KPI／緊急出口／組織圖／進度看板）與藍隊／紅隊基地旗幟。
- 桌面加發光螢幕、鍵盤、馬克杯與辦公椅；角落與牆邊加盆栽；柱子加橘色腰帶；兩側出生區加藍／紅色點光源。燈光稍微降低避免過曝。

## 2026-11-15 辦公室槍戰：牆與家具黑色外框
- 所有可碰撞的箱形物件（外牆、會議室牆、隔板、桌子、檔案櫃、柱子、沙發等）加上黑色邊線（合併成單一 LineSegments，效能影響小）。

## 2026-11-15 元宇宙倉庫：移除入口說明文字
- 辦公室對決（手套立架）、辦公室賽車（賽車椅）、大顆足球賽（健身球）、辦公室槍戰（紙靶）與遠征隊裂縫的漂浮招牌文字全部移除，只留物件本身（點擊進入不變）。

## 2026-11-15 辦公室槍戰：黑色外框加粗
- 外框由 1px 線改為合併的細長方體（約 7 公分粗），近看遠看都有粗細；仍是單一網格，效能影響小。

## 2026-11-15 元宇宙倉庫：入口物件粗黑外框、滑過顯示名稱
- 倉庫入口物件（手套、賽車椅、健身球與球門、紙靶與桌子）加上固定世界厚度的粗黑外框（BackSide 外擴；方塊依邊長縮放、其他幾何沿法線外擴），透明網與平面不加。
- 滑鼠移到可進入遊戲的物件上時，游標旁顯示遊戲名稱小標籤（辦公室對決／大顆足球賽／辦公室賽車／辦公室槍戰／設計部遠征隊／截稿倒數 2／廢紙投籃 3D），移開即消失；仍受可點選範圍限制。手機無滑過動作，不顯示。

## 2026-11-15 辦公室槍戰：首頁改版、頭像修正、離開出口、Tab 戰績收合
- 首頁改為遊戲風：大頭像＋英雄名／定位／三條能力值（生命、速度、火力）、E／Shift／Q 技能卡（含冷卻與說明）、下方 5 位英雄選擇列、難度與勝利條件、發光「部署」鈕；掃光與斜切面板。
- 頭像變形：原本把非正方形裁切區硬塞進正方形 canvas；改為裁成方形再縮放，不再變形（含選擇列與陣亡重選用的頭像）。
- 離開出口：首頁右上「離開」永遠顯示；遊戲中右上角「離開」、暫停（按 Esc 釋放滑鼠）畫面也有「離開遊戲」。內嵌時回到元宇宙，單獨開啟時回上一頁（沒有上一頁則回 `../`）。
- 按住 Tab 看戰績：視窗失焦（blur）、切換分頁（visibilitychange）時自動收合，不再卡住。

## 2026-11-15 部署：新小遊戲資料夾補進 Pages 自動發布路徑
- `update-database-archive.yml` 的 `paths` 漏了 `soccer/**`、`kart/**`、`fps/**`，只改這些資料夾時不會觸發發布（只能等每小時 :17 的排程），所以槍戰首頁改版推上 main 後網站沒更新。已補上。

## 2026-11-15 足球賽／賽車／槍戰：角色改抓雲端最新版
- 三款新遊戲原本只讀 `pixel-plaza/sprites-hd/` 的本機圖集，角色更新後（例如服裝）會顯示舊的。改為與元宇宙／辦公室對決相同：先讀 `emc-ai-stage-classifier` 的 `/api/public/characters`（取得各角色版本號），用 `atlas-hd.png?v=版本`（跑步用 `walk-hd.png`），失敗才退回本機圖。開始遊戲前會等這份清單（最多 5 秒）。
- 首頁頭像裁切順便改成方形（足球賽、賽車原本同樣被壓扁）。

## 2026-11-15 背景音樂（Suno）接進遊戲
- 檔案：`fps/bgm.m4a`（suno_d_1，146 BPM，平穩）、`duel/bgm.m4a`（suno_d_3，130 BPM，有衝勁）、`pixel-plaza/bgm.m4a`（suno_d_2，最柔和）。各約 3 MB。
- 播放：`emcBgm()`（三個檔案內各一份相同程式）使用兩個 `Audio` 交叉淡入淡出做循環（結尾前 4 秒開始下一輪；因 m4a 缺快速啟動資訊，瀏覽器回報的長度不可靠，所以各自傳入實測長度 `dur`）。需使用者第一次點擊／按鍵才會開始（瀏覽器限制）。`bgmUI()` 在角落放喇叭鈕＋音量滑桿；音量與靜音存在 localStorage `emcBgmV1`，三款共用。
- 元宇宙：進入內嵌小遊戲時暫停音樂，離開時繼續，避免與遊戲音樂重疊。預設音量 0.28–0.3。
- 尚未做：槍戰依局勢（進度 80% 以上）切換衝刺版、結算勝負短曲；足球賽、賽車沒有配樂。

## 2026-11-15 槍戰／足球賽／賽車首頁頭像改用雲端最新版
- 首頁頭像在雲端角色清單到之前就畫好（用本機舊圖），沒有重畫；改為清單到了後重畫（槍戰清掉頭像快取後 `drawHeroes()`；足球賽、賽車 `drawHead()`）。

## 2026-11-15 背景音樂：自動播放與重試
- 原本只在「第一次點擊／按鍵」嘗試播放一次，若那次 `play()` 被拒（或載入中）就永遠不再試。改為：載入時先直接嘗試自動播放；被瀏覽器擋住就在每次點擊／按鍵／觸控時重試，直到真的開始播放才解除監聽；未播放時喇叭旁顯示「點一下開啟音樂」。
- 注意：瀏覽器政策（Chrome／Safari）常禁止未互動的網頁發聲，無法完全繞過，因此第一次進站通常仍需點一下；之後同網域互動紀錄累積，往往就能直接播放。

## 2026-11-15 背景音樂對調：槍戰 ⇄ 元宇宙
- 槍戰改用 suno_d_2（柔和，`fps/bgm-mellow.m4a`，181.6 秒）；元宇宙改用 suno_d_1（平穩，`pixel-plaza/bgm-steady.m4a`，166.7 秒）。順便換檔名，避免瀏覽器快取舊檔。辦公室對決維持 suno_d_3（`duel/bgm.m4a`）。

## 2026-11-15 元宇宙：進入小遊戲時隱藏左下角音樂控制
- 內嵌遊戲開啟時（`expEnter`）把元宇宙的音樂控制列隱藏、音樂暫停；離開（`expLeave`）時顯示並繼續。

## 2026-11-15 槍戰：電腦卡住修正、殘血畫面、擊殺圖示
- 電腦卡住：原因有三——(1) 我上次的路徑平滑一律瞄準第 2 個節點，會切角卡在牆角（改成「看得到且走得過去」才抄近路，用 `clearLine`）；(2) A* 起點若在牆邊的 0.45 公尺膨脹禁區內會找不到路而原地不動（改從「最近且直線可達」的可走格出發）；(3) 沒有路徑也沒有目標時卡住偵測不會觸發（現在會換目標、跳一下）。以 10 場 × 9 位電腦各 150 秒測量，原本約 31 次卡住 ≥8 秒，修正後為 0。
- 殘血畫面：血量低於 40% 起，畫面四周漸紅（隨心跳脈動）、整體飽和度降低、有心跳聲與輕微震動，越低越明顯；死亡後恢復。
- 擊殺圖示：擊殺敵人時畫面正中央跳出紅圈＋骷髏圖示（約 1 秒，附擴散紅圈）。

## 2026-11-15 辦公室對決音樂換成 suno_d_4
- `duel/bgm-battle.m4a`（約 100 BPM、183.9 秒、峰值 0.74，較平穩）取代原本的 suno_d_3（已移除 `duel/bgm.m4a`）；換檔名避免瀏覽器快取舊檔。

## 2026-11-15 槍戰：計分板分我方／敵方、結算頁加離開、死亡可按 Tab
- Tab 計分板與結算表改為「我方／敵方」兩張表（各隊合計、占領進度、勝方標記）。
- 結算頁新增「離開」按鈕；死亡（觀戰）時按住 Tab 也能看計分板。

## 2026-11-15 辦公室對決：連線對戰支援最多 4 人亂鬥、音樂鈕移到右下角
- Worker `duel-room.ts`：房間最多 4 人（房主 id 0、訪客 1～3），轉發時加寄件者 `i`，訊息帶 `to` 只送給該人；房主送 `st` 後房間鎖住不收新人。測試 `duel-room.test.ts` 已更新。**需要 `cd worker && wrangler deploy` 才會生效**（沒部署前，前端仍可 1 對 1，相容舊房間）。
- 前端：等待室列出已加入玩家，房主按「開始對戰」（快速配對 15 秒後自動開始）；每人自己的角色與裝備；亂鬥規則＝每局最後站著的人得分，先贏 2 局；打到誰就只送傷害給那位（`h.to`）；鎖定／血條以最近的活著對手為準，左側小名單顯示每人血量與勝場；死亡後鏡頭看最近的活人；中途有人離開會移除，只剩自己就算贏。
- 音樂控制鈕從右上角移到右下角、離開／音效鈕的上方，避免擋到介面。

## 2026-11-15 槍戰：新增連線對戰（真人對真人，最多 4 人）
- 選單新增「連線對戰」：快速配對／邀請朋友（房間碼、連結）／輸入房間碼加入；沿用對決的中繼房間（`/duel` WebSocket，Worker 不用再改），快速配對房名用 `QF000x` 與對決區隔。
- 依加入順序分兩隊（0、2 號一隊，1、3 號一隊）：2 人＝1v1、3 人＝2v1、4 人＝2v2；不補電腦。每個人看自己這隊都是「我方」，出生側用全域隊伍。
- 各自負責自己的位置與血量；射擊由攻擊方判定、把傷害／擊退／治療送給受擊方（`h`／`kb`／`hl`），技能效果依隊伍與距離在對方身上生效（`cast`），陣亡由受擊方廣播（`dead`）；別人的子彈軌跡用 `sh` 在本地重現（不重複扣血）。房主算控制點與勝負並每 0.2 秒廣播（`pt`／`end`），結束後可「再戰一場」（全員按下後由房主重開）。
- 中途有人離開會移除其角色，敵方全離開算我方勝；房主離開整場結束。

## 2026-11-15 fps: 手機半自瞄
- 手機（pointer:coarse）準心靠近敵人（約 7～11°、有視線、45 單位內）時輕輕吸附，開火時吸力加倍、狙擊鏡內減半；不自動開火、不會自己轉去找人。評估自動連射不適合：狙擊／火箭／單發武器要自己抓時機，且不解決瞄準問題。

## 2026-11-15 fps: 手機自動連射＋普通難度調弱
- 手機改成自動一直開火（含單發武器），移除開火鈕，玩家只管移動、瞄準、跳、技能；半自瞄吸力固定用開火強度。
- 普通難度電腦：散布 .04→.065、反應 .32→.5s、行動係數 1→.8；簡單也同步放寬。

## 2026-11-15 fps: 手機改成準心附近有敵人才自動開火
- 準心 ~11° 內、有視線、45 單位內有敵人時自動開火，沒敵人就不開（與半自瞄同一判定）。

## 2026-11-15 fps: 脫戰自動回血
- 所有人（含電腦）4 秒沒受傷後每秒回 8% 最大血量；連線時遠端玩家的血量由本人端回報，不重複計算。

## 2026-11-15 fps: 英雄數值調整
- 輸出（Noise、Anna）血量 230；補師（Amber、Leona）血量 150。訂書機 dmg 9→11、直尺 70→85（約 +20%）；Amber 滑鼠手槍 19→16。

## 2026-11-15 fps: 黃甲減傷
- 身上有黃甲（護甲）時，受到的傷害先打 65%（減傷 35%）再由護甲吸收，讓坦克在前線撐更久。

## 2026-11-15 fps: Machi 衝鋒強化
- 衝鋒（Shift）施放時血量補滿，撞到的敵人傷害 30→60。

## 2026-11-15 fps: Machi 屏障改大泡泡
- 壁壘護盾由平面牆改成半徑 4 的半球泡泡（可罩住約 3 人，300 血、5 秒不變），只擋從外面射進來的敵方彈道，泡泡內的人可以向外射擊。

## 2026-11-15 fps: 泡泡血量 300→900（常數 BUB_HP）

## 2026-11-15 fps: 泡泡內我方每秒回 3% 血量

## 2026-11-15 fps: Machi 近身反彈
- 6 公尺內的敵人打 Machi：傷害先打 6 折，並把原傷害 ×(0.5+0.5×近身敵人數，上限 2.5) 反彈給攻擊者（1 人 1 倍、2 人 1.5 倍、4 人以上 2.5 倍）。用 inRefl 防遞迴。

## 2026-11-15 fps: 站點人越多進度越快
- 占領速度每秒 4/6/8 → 4/8/12（1/2/3 人）；占領後的進度每秒 1.4 × (1+0.6×(站點內隊友數−1))。

## 2026-11-15 fps: 連線房間可加電腦；手機房間碼不再被裁切
- 房主在等待室按「＋ 加入電腦」補電腦（點電腦標籤的 ✕ 移除），人＋電腦最多 6 人（3v3），依序輪流分兩隊；電腦由房主端模擬、其餘玩家當成遠端玩家收狀態（rid ≥ 10；打電腦的傷害改送房主處理，電腦打人帶 sr 標示攻擊者）；再戰時電腦不用按準備。
- 手機版連線面板：房間碼字級用 clamp、輸入框不再有固定最小寬度，避免被裁切；開始鈕縮小。
- 未測：真人 2 人以上＋電腦的跨機實測、電腦技能對遠端玩家的效果。

## 2026-11-15 fps: 背景音樂播完先安靜 6 秒再重播
- 原本用第二個播放器交叉淡入循環，手機上第二個播放器沒被使用者操作解鎖，播完就不再播；改成同一個播放器播完（淡出）→ 靜音 6 秒 → 重播（淡入），失敗 2 秒後重試。只改槍戰；duel／pixel-plaza 有同款程式，未動。

## 2026-11-15 duel: 右下角音樂／音效／全螢幕整合為「設定」
- 右下角只剩「⚙ 設定」與（內嵌時的）「離開」；點設定展開面板：背景音樂（靜音＋音量）、音效開關、全螢幕；點面板外自動收起。原本音樂控制條與按鈕會重疊。

## 2026-11-15 fps: 按住 Tab 時戰績持續更新
- 按住 Tab 期間戰績表每 0.25 秒重畫（擊殺／傷害／進度即時變動），放開 Tab 或視窗失焦就收合；不在對戰中時自動收起。

## 2026-11-15 fps: Anna 開鏡狙擊穿牆、Leona 大招原地復活
- Anna 的直尺開鏡時子彈可穿牆，穿牆後傷害 ×0.5（爆頭同樣減半）；泡泡護盾仍會擋。電腦控制的 Anna 一律可穿牆。
- Leona 大招改為「原地復活所有倒下的隊友」（血量 60%、無敵 2.5 秒、不用等重生）；沒有倒下的隊友時退回原本的護甲＋治療。連線時由施放時的 cast 訊息通知陣亡者自己的畫面復活。

## 2026-11-15 fps: Tab 長按不再切換焦點、音樂鈕整合進「設定」
- 長按 Tab 時瀏覽器會重複送 keydown，原本只擋第一下，焦點會跳到畫面上的按鈕；現在連重複事件都 preventDefault，並把目前焦點元素 blur，keyup 也擋。
- 右上角音樂控制條收進「⚙ 設定」面板（點設定展開、點外面收起），不再與離開鈕疊在一起。

## 2026-11-15 fps: Anna 調整（爆頭 230、鎖頭大招、袋鼠跳四向＋回血）
- 直尺：身體 85→115，爆頭倍率改為武器自帶 hm=2（爆頭固定 230，一槍秒 Noise／Anna；穿牆減半仍成立）。
- 大招「全場鎖定」改為「鎖頭」：6 秒內自動瞄準最近、看得到的敵人頭部（轉向速度 dt×16），每一槍必爆頭且無散布。移除原本的全場標記與 ×1.3。
- 小招 E「彈跳」改為依按鍵方向（W/A/S/D，沒按就往前）跳，水平速度 9，並回復 20 血。

## 2026-11-15 小遊戲：只用雲端最新人物，避免先閃出舊造型
- 盤點：槍戰／踢球／賽車／辦公室對決／遠征隊都是「雲端優先、失敗才用本機」，但在雲端清單回來之前就先畫了本機舊圖，所以選單會先出現舊人物再換新。
- 修正：槍戰、踢球、賽車的 loadImg 與辦公室對決的 loadAtlas／loadWalk／頭像預覽，先等雲端清單（cloudReady）才載入圖，不再先畫本機舊圖。遠征隊（部署腳本產生的檔）尚未動。
- 本機備援同步成最新：pixel-plaza/sprites-hd 的 Machi、Anna、Leona、吳冠賢、廖秦葦換成雲端最新版，補上傅思凱、王穗紜、陳雅筠、謝榕、設計測試組、朱祖翎、古晟如、周鈴真；expedition/sprites 的 Machi、Anna、Leona 同步。雲端沒有的 Amber、Noise 等維持本機舊圖。

## 2026-11-15 fps: Leona 小招強化
- E「療癒訊號」：立即治療瞄準的隊友 100 點（沒瞄準→附近血最少的隊友；只有自己時 50），接著 3 波（間隔 1.1 秒、首波 1 秒後）自動發射追蹤補血球，每顆飛向 40 公尺內血量比例最低的隊友，碰到補 50 點（目標死亡會改追別人）。
- 補上 Q 大招的說明文字（原地復活倒下的隊友）。

## 2026-11-15 fps: Leona Shift 招式加自身無敵
- 附近隊友護甲 40→50（6 秒）；Leona 自己 4 秒無敵（沿用 inv，不受任何傷害）並免疫暈眩（immT 期間每幀清 stun）。重生時清除。

## 2026-11-15 fps: 電腦角色分工（坦克／長槍／游擊／輔助）
- 新增 ROLE 與 roleGoal／overwatchSpots／pathStep：坦克 Machi 先占控制點前緣、被打也往前；長槍 Anna 預先算好「離點 15～25 公尺、看得到點、走得到」的架槍點，近身 11 公尺內後退拉開；中短槍 Noise 以 7 秒為週期繞側翼（離點 13 公尺側邊）再切入，交戰時左右游擊幅度較大；兩位輔助 Amber、Leona 站在坦克後方 4.5 公尺（沒有坦克就跟最殘血的輸出），敵人靠近 9 公尺內後退，邊走邊瞄準開火。
- 治療／護甲技能判斷沿用 botAbilities（補最殘血的隊友）。

## 2026-11-15 fps: Leona Shift 無敵 4 秒 → 2 秒

## 2026-11-15 fps: Noise 訂書機傷害 11 → 12（約 +9%，秒傷 132 → 144）

## 2026-11-15 fps: 結算「回主選單」＋戰績紀錄
- 結算畫面新增「🏠 回主選單」（連線時先離開房間，再重新載入）與「📊 戰績紀錄」；「再戰一場」單人改成直接重開一場（原本是整頁重載）。
- 每場結束自動把成績（英雄、勝負、進度、擊倒／陣亡、傷害、治療、難度或連線）存進這台瀏覽器 localStorage（emcFpsRecordsV1，最多 100 筆）；主選單與結算畫面都有「戰績紀錄」面板：總場數、勝率、擊倒、陣亡、總傷害／治療、單場最高，以及最近 30 場表格，可清除。不上雲端，換裝置不會跟著走。

## 2026-11-15 元宇宙：遊戲風介面改版
- 新增 pixel-plaza/gameui.css／gameui.js：配色收斂成深綠＋亮綠＋金色高亮，元件改斜切角＋斜紋＋分段經驗條；右上彩色四顆按鈕與右下說明鈕、左下音樂條整合成單一「選單」（M 鍵），選單內：角色、圖鑑、說明、切換人物（管理者）、音樂音量、離開。
- 動態：載入頁結束時綠色雙幕向上下拉開（START）＋玩家卡／時鐘／選單鈕依序滑入；面板彈出、選單列依序滑入；尊重 prefers-reduced-motion。
- 舊按鈕只隱藏、由新選單轉呼叫；?embed=1 不啟用。已更新 UI-SPEC §11、MAINTENANCE.md。

## 2026-11-15 槍戰：雲端排行榜（勝場、單場最高傷害）
- Worker：MinigameBoard 新增 fps_scores 表與 fpsGet／fpsSubmit；index.ts 新增 GET／POST /minigames/fps（獨立實例 getByName(fps)）。只收登入帳號（token 由主站驗證出帳號名），沒登入不記錄；單人「簡單」不計入；範圍檢查（傷害 ≤ 8000、擊倒 ≤ 80、30～1800 秒、英雄白名單）、每 IP 每小時 30 筆、每帳號每小時 20 筆；資料保留 90 天。測試 worker/test/fps-board.test.ts。**Worker 要另外 wrangler deploy 才有效。**
- 前端 fps/index.html：主選單與結算畫面新增「🏆 排行榜」（勝場榜／單場最高傷害榜，本週／全部，前 20）；每場結束自動上傳（結算畫面顯示上傳結果與累計勝場）。

## 2026-11-15 fps: Machi 泡泡的回血算進治療數據
- 泡泡內每秒 3% 回血原本直接改 hp，沒有算進施放者的治療量（也不充大招、不跳 + 數字）；改走 healTo，自己放的泡泡會累計 Machi 的治療數據、跳綠色數字、並依治療量充大招（每點 0.3，和其他治療一致）。別人放的泡泡（連線）維持直接補血，治療量由施放者那端統計。

## 2026-11-15 元宇宙：關閉鈕全面方形、選單點選項後保持開啟
- 還是圓形的關閉／小按鈕（動態檢視器 ✕ 與開聲音、移除提名 ✕）改成斜切角方鈕，與 .px-x 一致。
- 選單點選項（圖鑑、說明、角色…）不再先收合：面板開在選單上面（mask 10／menu 11 < 面板 12），關掉面板後選單還開著；Esc 先關最上層面板，再按一次才關選單；點遮罩在有面板時不關選單。gameui 版本號 ?v=20261115c。

## 2026-11-15 fps: 滑鼠鎖定更不容易失效、鎖不到時貼邊持續轉向
- pointerlockerror 第一次不再直接退回「一般滑鼠模式」，改顯示「點擊畫面 繼續」讓使用者點一下重試（瀏覽器在 Esc 離開鎖定後約 1 秒內不給重新鎖定）；連續第二次失敗才退回。
- 一般滑鼠模式下，每次點擊都會靜靜地再試一次鎖定（成功就切回鎖定模式）；滑鼠貼近視窗邊緣（左右各 3.5%、上下 5%）或離開視窗時，視角持續往該方向轉（速度 2.4 rad/s），不會卡在邊緣。
- 除錯物件 FPS 新增 mX、lockFail、edgeTurn。

## 2026-11-15 fps 連線：自選隊伍（A 隊／B 隊）
- 等待室改成 A、B 兩欄：每位玩家點自己的名字換隊；房主可點任何人（含電腦）換隊、電腦可用 ✕ 移除；每隊最多 3 人；A、B 兩隊都要有人才能開始。預設加入時補到人數較少的一隊。
- 協定：房主是隊伍表唯一來源，訪客送 {t:tm,g} 請求、房主廣播 {t:tms,m:{id:g}}；開始／再戰的 st 訊息帶 tm 表，setupNetMatch 依表分隊（舊房主沒有 tm 時退回依序輪流）。
- 已用本機中繼＋兩個瀏覽器測試：換隊、房主代換、同隊（真人＋真人 vs 電腦）開打、兩邊畫面一致。未測：3 人以上、離開重進、快速配對自動開始。

## 2026-11-15 fps: 玩家名字顯示
- 真人玩家：有登入網站（pixelViewerHandoff／designRequestEditorDisplayName／User，本機可用 ?as=）就顯示帳號名；沒登入只顯示目前英雄的職位（重裝／輸出／支援）；電腦隊友維持英雄名。連線時 hi 訊息帶 nm（最多 12 字、濾掉 <>&"），等待室、計分板（欄名改「玩家」）、擊殺通知、觀戰、隊友血條、頭上名牌都用同一個標籤（relabel／labelOf）；換英雄會即時更新職位。

## 2026-11-15 fps 連線：房主分配隊伍
- 等待室房主多一顆「隊伍：自由選隊／房主分配」切換鈕；鎖成「房主分配」後訪客不能自己換隊（點名字會提示「隊伍由房主分配」，房主端也會擋掉訪客的 tm 請求），房主仍可點任何人（含電腦）換隊；房主每個名字旁有 ⇄ 提示。tms 訊息帶 lk 旗標同步給所有人。

## 2026-11-15 fps: 名字規則調整（電腦用職位、真人可自己取名）
- 電腦隊友／敵人一律以職位命名（重裝／輸出／支援）；真人名字優先序：自己取的暱稱（主選單「我的名字」，存在 localStorage emcFpsNick，最多 12 字）→ 登入帳號名 → 目前英雄的職位。連線時一樣用 hi 訊息帶 nm。

## 2026-11-15 fps: Anna 沒開鏡的傷害 ×0.55
- 直尺沒開鏡（含鎖頭以外的腰射）：身體 115→63、爆頭 230→127；開鏡仍是 115／230。鎖頭大招期間視同開鏡（不降）。電腦控制的 Anna 不受影響。

## 2026-11-15 fps: Noise 訂書機傷害 12 → 16（+33%，秒傷 144 → 192；爆頭 27）

## 2026-11-15 fps: Anna 鎖頭大招持續時間 6 秒 → 4 秒

## 2026-11-15 fps: Anna 直尺傷害 115 → 100（爆頭 230 → 200，不再一槍秒 230 血；沒開鏡 55／110，穿牆再減半）

## 2026-11-15 fps: 隊友／敵人倒下提示音、語音播報
- 別人倒下會有提示音（deathCue）：隊友＝低沉下滑三音、敵人＝短促上揚；距離越遠越小聲（最小 35%）；我自己擊倒的敵人維持原本的擊殺音、不重複。
- 語音播報（瀏覽器內建 speechSynthesis，不需音檔，優先選 zh-TW 語音）：倒數「三、二、一」、「開戰」、占領成功「我方／敵方占領控制點」、結算「勝利／敗北／平手」；「設定」面板有「語音播報」勾選（localStorage emcFpsVoice）。語音品質與有無中文語音取決於裝置。

## 2026-11-15 fps: 自己／隊友陣亡加強提示
- 自己陣亡：音效改三層（更低更響）＋語音「你陣亡了」；隊友陣亡：音量加大（.13→.2）＋語音「隊友陣亡」。語音為低優先，1.2 秒內不重複，且受「語音播報」開關控制。

## 2026-11-15 元宇宙：手機版點自己人物的小卡不再被裁切
- 小卡（狀態／心情／一句話）原本只判斷「右邊放不下就放左邊」，窄螢幕兩邊都放不下時會被切到畫面外；改成右放、左放都試，兩邊都放不下就貼齊畫面內並放在人物下方（下方放不下改放上方）；寬度改為 min(238px, 100vw-16px)。debug 物件 __plaza 新增 wheelOpen／updateWheel／player 方便測試。

## 2026-11-15 元宇宙：從小遊戲回來時背景音樂漸強
- emcBgm 新增 resume 淡入（預設 4.5 秒、smoothstep），從遠征隊（內嵌小遊戲）回到元宇宙時音量由 0 慢慢升到設定值，不再突然出現。

## 2026-11-15 透明人（未登入）12 視角圖集＋小遊戲預設
- 圖集：以原本的 ghost_unknown 正面／背面為來源，用 Codex（本機 codex exec，與角色工坊同法）補畫右側面與 8 個中間角度（30/60/120/150/210/240/300/330，4×2 洋紅底合圖→去背切格），再用 bake.html 同一套置中／對高／腳底對齊規則烘焙成 2880×240 的 12 視角圖集（0 前、90 右側、180 後、270 側面鏡像）；AI 補畫的角度透明度對齊原本半透明的前／後視圖。檔案：pixel-plaza/sprites-hd/透明人.png／.webp、pixel-plaza/sprites/透明人.png（由 HD 縮成 720×60）。沒有走路圖集，遊戲用彈跳。
- 3D 元宇宙：圖集已放進資料夾但**沒有**加進 NAMES，所以不會出現（先不顯示）。
- 小遊戲：辦公室對決、踢球、賽車的角色清單加入「透明人」；沒登入（沒有 designRequestEditorToken／pixelViewerHandoff）且沒有儲存過選擇時，預設就是透明人；已登入維持原本預設。對決的 3D 肢體 rig 不套用在透明人。槍戰（固定英雄）、遠征隊（固定英雄）、出擂台（原本就用透明人）、廢紙投籃、截稿倒數沒有選角，未改。

## 2026-11-15 透明人圖集修正：遊戲裡看不到人
- 原因：3D 小遊戲的角色貼圖用 alphaTest 0.5，低於一半不透明的像素整個被剔除；透明人圖集為了半透明質感平均透明度約 0.5，結果整個人消失。
- 修正：重烘焙成「淡色但實心」——像素顏色依原透明度混向白色（保留蒼白的鬼魂感），透明度拉到 3 倍（上限 255），邊緣漸層保留；60px 小圖版由 HD 縮製。已在辦公室對決確認看得到（手拿調色盤的小透明人）。

## 2026-11-15 賽車：配樂＋語音提示＋設定面板
- 配樂：kart/bgm-race.m4a（使用者提供的 suno_d_1 (1).m4a，約 185 秒，雙軌交叉淡入淡出循環，沿用 emcBgm，dur=185）。第一次操作（按出發）後開始播放。
- 語音（speechSynthesis，優先 zh-TW）：倒數「三、二、一」、「出發」、第二圈起「第二圈…」、最後一圈「最後一圈」、完賽「完賽，第 N 名」。
- 新增「設定」按鈕（暫停旁）：音樂音量／靜音、語音播報勾選（localStorage emcFpsVoice，與槍戰共用）。
- 註：本機靜態伺服器沒有 Range 支援，audio.duration 會讀成約 2 秒，所以 emcBgm 以 dur 參數為準；GitHub Pages 正常。

## 2026-11-15 足球：配樂＋語音播報＋設定面板
- 配樂：soccer/bgm-soccer.m4a（使用者提供的 suno_d_2 (1).m4a，約 159 秒，沿用 emcBgm，dur=159）。
- 語音（speechSynthesis，優先 zh-TW；與槍戰、賽車共用 emcFpsVoice 開關）：每次開球倒數「三、二、一、開球」、進球「進球！我方得分」／「對方進球」、剩 30 秒、剩 10 秒（時間 ≤45 秒的短局不播 30 秒）、延長賽、比賽結束「我方獲勝／對方獲勝／平手」。
- 新增「設定」按鈕（暫停旁）：音樂音量／靜音、語音播報勾選。

## 2026-11-15 廢紙投籃 3D：換成 Suno 配樂
- 配樂：hoops3d/bgm-hoops.m4a（使用者提供的 suno_d_3 (1).m4a，約 189.7 秒，沿用 emcBgm，dur=189.7；音量／靜音與其他遊戲共用 emcBgmV1）。
- 原本程式合成的伴奏停用（SFX.music 改為呼叫 bgm）；「音樂：開／關」鈕改成控制這首歌；開局播放、結束暫停；以前存過「音樂：關」的人維持關閉。音效（紙團、得分、倒數等）不變。
- 未加語音播報（沒被要求）；如要可比照槍戰／賽車／足球加倒數、剩餘時間、結果。

## 2026-11-15 截稿倒數 2：換成 Suno 配樂
- 配樂：deadline/bgm-deadline.m4a（使用者提供的 suno_d_4 (1).m4a，約 122 秒，沿用 emcBgm，dur=122；音量／靜音與其他遊戲共用 emcBgmV1）。
- 原本程式合成的伴奏停用（SFX.music 改為呼叫 bgm）；「音樂：開／關」鈕改控制這首歌；開局播放、結束暫停；以前存過「音樂：關」（dl2:music）的人維持關閉。音效不變。未加語音播報（沒被要求）。

## 2026-11-15 遠征隊：換成 Suno 配樂
- 配樂：expedition/bgm-expedition.m4a（使用者提供的 suno_d_5.m4a，約 198 秒，沿用 emcBgm，dur=198.2；音量／靜音與其他遊戲共用 emcBgmV1）。
- 原本程式合成的戰鬥曲停用（SFX.music 改呼叫 bgm）；「音樂：開／關」鈕改控制這首歌；開戰播放、勝負後暫停；以前存過「音樂：關」（expMusic）的人維持關閉。音效、環境音不變。
- 注意：CLAUDE.md 說 expedition/index.html 由部署腳本產生，但倉庫內找不到產生來源，歷史上也是直接改這個檔；若之後在別處重新產生這個檔，需要把這次的音樂改動一併帶過去。
## 2026-11-16 角色入庫紀錄與 12 角度備份
- 新增 `pixel-plaza/tools/sync-chars.mjs`：從雲端（角色工坊公開 API）把所有角色的 12 角度站姿（標準＋高清）與走路圖備份到 `pixel-plaza/sprites*/`，並寫入 `pixel-plaza/characters-registry.json`（每人：雲端站姿／走路版本、本機各檔的角度數、問題清單）。`--check` 只檢查，有缺會以非 0 結束。
- 規則：每個角色都要「雲端可展示＋本機 12 角度備份」。本機自己重做且比雲端新的走路圖（`walk-manifest.json` 版本較大）不會被舊的雲端版蓋掉（例如設計測試組）。
- 目前缺口：Amber、Noise、余采馨、李明庭、王藍庭、鄭筱舢、黎子瑄 只在本機（備份齊全），雲端沒有；廖秦葦雲端與本機都沒有走路圖。
- 新入庫的角色請在發佈後執行 `node pixel-plaza/tools/sync-chars.mjs` 並 commit。

## 2026-11-16 隱眼團購獨立版（純淨版）
- 在 /Users/emc-imac1/Documents/lens-group-buy 另建獨立資料夾（非 Git repo，未動線上站）：只保留隱眼團購、以上傳 Excel 開團、僅管理者密碼登入。
- 移除餐飲團／自訂團／Uber Eats／你訂、Google 登入與同事帳號、emctaipei.com／Gmail 設定、自動填單；改中性品牌「隱形眼鏡團購」。
- 本機用 wrangler dev 測過：密碼登入、建立團購、後台頁無錯誤；未用真實報價 Excel 測上傳（本機沒有範本）。

## 2026-11-18 隱眼團購獨立版上雲端與修正
- 部署到獨立 Cloudflare Worker／D1（lens-group-buy.machi-chen.workers.dev），不碰 shop.emc-art.com；寄件信箱 shop@emc-art.com。
- 修正：手機版管理後台按鈕換行、聊天室綁帳號、管理者登入按鈕與無團購時導覽失效、強制登入下商品報價可被未登入者讀取（快取繞過）。
- 完整紀錄與同步守則（本機／雲端一起改、改完要部署並驗證）寫在 lens-group-buy/MAINTENANCE.md。

## 2026-11-18 倉庫物件重新設計

- 倉庫七組入口統一為炭灰、木色、米白與金屬灰，品牌綠／琥珀限小面積點綴；魔界入口改深紫漩渦＋綠邊，減少高飽和色塊造成的雜亂。倉庫投影白板底牆改米白，其他房間未改。
- 補齊桌緣與腳墊、白板版面／筆槽／磁鐵、垃圾桶凹槽與摺痕紙團、拳套縫線／繫帶／配重底座、椅子頭枕／扶手／五星腳輪、數字紙靶／橫桿、木箱板縫／金屬包角、訂書機鉸鏈、足球條紋與球門網格／固定座。細節優先用貼圖，幾何及材質共用；全組 75 個實體網格（不含黑框、平面貼圖及隱形點擊區）。
- 中央桌由 120×50 px 縮為 80×32 px，中心 `(184,1160)` → `(190,1148)`；魔界入口 `(188,1160)` → `(190,1148)`；白板中心仍 `(98,1150)`；垃圾桶 `(110,1236)` → `(118,1221)`；手套架 `(235,1062)` → `(235,1075)`；椅子 `(150,1086)` → `(150,1076)`；紙靶 `(182,1226)` → `(170,1220)`；足球／球門 `(250,1221)` → `(249,1223)`。以上皆原始 px，仍由 reflow5F 位移一次。碰撞盒與 hit 已同步，消除南側碰撞盒重疊，桌周保留至少 1.2 世界單位通道。
- 保留全部 pick.kind／pickables 與 __portal、__gloves、__soccerBall 的元素格式及用途；THEATER、ROOMS、牆體、其他房間和遊戲行為未改；不新增入口說明文字。
- 驗證：抽出 module 至 /tmp 執行 node --check；使用實際 three.js 建模檢查七種入口、全域陣列、點擊射線、模型／碰撞範圍與桌周行走路線。瀏覽器視覺驗證未完成：環境禁止伺服器監聽、Puppeteer Chrome 啟動失敗，電腦使用工具亦未獲准操作 Chrome。未 commit／push。

## 2026-11-18 辦公室場景細緻化（第一階段）
- 辦公桌（藍色桌面顏色不變）、椅子、書櫃等補上桌緣、扶手、腳輪、木邊等細節，配色沿用倉庫配色規則。
- Codex 額度用完而中斷，茶水間／會議室／廁所／盆栽等其餘家具尚未細緻化，待後續補做。碰撞、座位、互動點未改。

## 2026-11-18 辦公室場景細緻化（第二階段）
- 茶水間補炭灰咖啡機、金屬壺與托盤、木紋檯面／櫃門收邊；冰箱補腳墊及琥珀狀態燈。會議桌補金屬橫向理線槽，長桌改為雙嵌入式理線孔；既有會議椅維持第一階段的扶手與腳輪。
- 廁所補沖水鍵、衛生紙、隔板壓條／門鎖、洗手台皂盒；電梯補金屬防滑門檻；米白地板補低對比炭灰／金屬灰磁磚縫。四樓茶水間依 2D 原始位置補回無碰撞盆栽，使用共用 instanced 葉片幾何。
- `UI-SPEC.md` 新增 §7.6，明定各家具配色及細節規則；座位表、碰撞矩形、通道、pick kind、全域物件、人物、rng 與五樓原始座標均未改。每類完成後均由抽出的 module `.mjs` 執行 `node --check`，最後再跑 `git diff --check`。未做瀏覽器視覺截圖：此環境沒有可用的本機預覽／Chrome 驗證。

## 2026-11-18 修正櫃頂閃爍線條
- 書櫃／工具櫃頂板上表面與黑色櫃體頂面共面（z-fighting），人物走動時櫃頂線條閃動。頂板抬高 0.008 單位（`bookcase3d`、`cabinet3d`）。

## 2026-11-18 電梯鋁合金門片＋零食貼圖重繪
- `elevator3d`：改為拉絲鋁合金雙開門（門縫、垂直拉絲、樓層指示、呼叫鈕、門檻）；位置、碰撞、點選範圍不變。
- 茶水櫃零食：8 款改為單張 Canvas 頂視展示貼圖（`snackDisplay`，櫃面上方 .012），取代原本 8 張 billboard，消除疊影；5F／4F 只畫一次，不再載入 `snacks/*.png`。
- Codex 用量用完而中斷，UI-SPEC 尚未補這兩項規則；零食在畫面上偏小，後續可放大。

## 2026-11-18 茶水櫃改為八款直立零食展示
- 將平貼櫃面的頂視零食圖改為後緣木架上的 2.45×1.38 直立展示，兩層各四格；袋、巧克力條包裝、罐、瓶放大為正面視角，加入明暗、鋸齒封口、罐緣／瓶蓋、色塊、食品圖案與黑色細外框，不放真實商標文字，改善原本偏小、不易辨識的問題。
- 八款包裝與層板只畫一次到 768×512 CanvasTexture，五樓、四樓共用同一貼圖、材質與幾何；每座 3 個 mesh。展示架連黑色外殼離櫃面 .012、貼圖離背板外殼 .012，固定格位且不疊圖。
- UI-SPEC 補「電梯（鋁合金雙開門）」與「茶水櫃零食展示」，同步修正舊零食圖片／電梯圖片敘述及維護手冊。電梯既有鋁合金雙開門程式未變；座位、碰撞、pick kind、座標系統與藍色桌面皆未修改。
- 驗證：抽出 module 至 `/tmp/pixel-plaza-snack-check.mjs` 執行 `node --check`，並通過 `git diff --check`。以實際 Three.js 幾何及 Canvas 介面替身檢查八品只畫一次、兩樓每座 3 mesh、共用材質／幾何、展示範圍與 .012 間距；比對確認 HTML 只改 `snackDisplay()` 與 `pantry3d()` 的展示呼叫。Puppeteer 實景截圖未完成：環境拒絕本機伺服器監聽（EPERM），Chrome 亦啟動失敗。未 commit／push。

## 2026-11-18 茶水櫃零食改回一包一包立體零食包
- 使用者不要一塊展示板，要先前那種一包一包的台灣零食。移除 `snackDisplay`，新增 `snackPacks3d`：用 `pixel-plaza/snacks/` 的 8 張像素圖（乖乖、可樂果、義美小泡芙、孔雀餅乾、黑松沙士、麥香、養樂多、77），每包前後各貼一面、中間疊 4 片剪影做出厚度。
- 後排墊一層矮台，兩排各 4 包、依實際寬度排進固定格位，不再疊影；與咖啡機不重疊。5F／4F 共用同一個 `pantry3d`。

## 2026-11-18 零食改回朝向鏡頭的整包圖（取消薄片疊厚度）
- 前一版用前後兩面＋剪影薄片疊厚度，側面看是一片一片的薄片。改回 `addBillboard`（永遠朝向鏡頭的整包圖，任何角度都是完整一包），維持兩排各 4 包、固定格位、後排矮台。

## 2026-11-19 lens-shop：團主一鍵「通知到貨」
- 後台訂單卡新增「通知到貨」按鈕（管理者與開團帳號皆可，餐飲團不顯示）：確認後寄信給該團所有有效訂單的下單者，主旨「商品已到貨，請儘速領取」，同 Email 多筆訂單合併一封並附訂單連結；再按會顯示上次通知時間。
- 後端 `POST/GET /api/admin/arrival`、`src/mail.js` 的 `arrivalMail`；紀錄存 kv `<cid>:arrival`。沒有寄信金鑰時回 skipped。與 lens-group-buy 同步加入。

## 2026-11-19 lens-shop：結束團購後卡牌仍顯示開團中
- 原因：團購清單有 10 秒邊緣快取，結束／重新開放／結單／刪除後只在回應「之後」才清快取，前端立刻重讀清單會拿到舊狀態；另外「結束」呼叫沒帶 `?c=`，預設團購 `lens` 不存在時會回 404。
- 修正：這四個動作都先清快取（`await edgePurge`）再回應；`/api/admin/campaigns/<id>` 路徑不再要求預設團購存在。與 lens-group-buy 同樣的修法。

## 2026-11-19 lens-shop：到貨通知改為一次多人寄送
- 新增 `sendMailBatch`：Brevo `messageVersions`，每 100 人一次請求，每人各自一封、互相看不到信箱；沒有 Brevo 金鑰時退回逐封寄。避開 Worker 一次請求的對外連線數上限。
- 到貨通知回傳 `failedTo`，畫面列出沒寄成功的信箱。與 lens-group-buy 同步。

## 2026-11-19 設計部小幫手（第一期）
- 前台右下角（登入後才出現）對話小幫手：每日招呼（當天第一次載入自動展開，摘要待回信／3 天內截稿／今天新進；localStorage `assistantGreetedV1:<帳號>`）、案量查詢、案件追蹤、新功能公告（有未讀公告時小圖示紅點，【帶我去看】重用既有 `annOpen`、兩個按鈕都寫入已讀；首頁原本的公告提示條保留不變）、「有幫助／沒幫助」回饋。關閉會說「好喔，那我晚點再回來～」後縮成小圖示，當天不再自動展開（`assistantClosedV1:<帳號>`）。程式在 `site.js` 的「小幫手」區塊與 `site.css` 檔尾；造型之後只要換 `.as-avatar` 的 `--as-avatar-img`。
- Worker 新增 `worker/src/assistant.ts` 與三個 action（都要登入）：`assistantToday`（不呼叫 AI、不扣額度）、`assistantChat`（額度→Claude→記錄）、`assistantFeedback`。模型 `claude-haiku-5-5`（`ASSISTANT_MODEL`），tool use 最多 3 輪，只帶本次問題＋最近 6 則。工具 `getCaseCounts`／`findCase`／`getMyToday` 全部用已載入的 database 計算；案件明細依登入者可見範圍過濾（移植前台 `canViewCustomerCases`＋`ownerMatches` 的規則，後端原本沒有這支函式），案量總數照 `designerCases` 的規則不過濾。待回信數＝登入者為專案負責人且狀態「過稿中」的案件數（同前台「回信」通知）。
- 需要 secret `ANTHROPIC_API_KEY`；沒設定時 `assistantChat` 回「小幫手還在準備中」並帶 `skipped:true`。部署：`cd worker && wrangler secret put ANTHROPIC_API_KEY && wrangler deploy`。
- **問答紀錄與額度存在 Durable Object storage，不寫進 JSON 快照（寫快照會產生 GitHub commit）**：額度 key `assistantUsage:<台灣日期>:<帳號>`（累計 input+output tokens，上限 `ASSISTANT_DAILY_TOKENS=30000`，試行一週後再調）；紀錄 key `assistantLog:<台灣日期>`（單日超過 2000 筆分片成 `assistantLog:<日期>:<序號>`），保留 180 天，由每分鐘 Cron 呼叫 `runAssistantCleanup`（內部記 `assistantLogCleanupDate`，一天只跑一次）。第一期沒有讀取紀錄的 API 或頁面。
- 額度滿：不呼叫 API，隨機回 4 句「累了」台詞並停用輸入框；用量跨過 80% 時回覆後多附一次電量提醒。
- 刻意的行為決定：小幫手不主動提起紀錄，也不提管理者；但被問「會不會記錄」會如實回答「會記錄下來，用來改善系統」。
- 順手修：`index.html` 的 `site.js?v=fullscreen1` 不是 16 進位，`tools/stamp.cjs` 一直認不得、site.js 沒有帶雜湊版本；改成 `?v=0` 後由 stamp 換成內容雜湊。
- 測試：`worker/test/assistant.test.ts`（額度、80% 只提醒一次、權限過濾、skipped、紀錄與回饋、清理）與 `index.test.ts` 的 assistant actions（未登入被拒、無金鑰 skipped、不動快照）。Worker 全套仍有 Pixel Office 的時間相關測試不穩定（改動前就有，每次失敗數不同）；`npm test` 失敗清單與改動前相同。

## 2026-11-19 小幫手：管理者用量查看
- 新增 action `assistantUsage`（需 `database.manage` 權限，非管理者被拒）：回傳近 N 天（預設 7、最多 30）每天的提問數、tokens、累了次數、有幫助／沒幫助、查不到次數，以及每人的題數與 tokens；**不含問題與回答內容**。資料讀自 DO storage 的 `assistantLog:*`。
- 前台：只有管理者與 Machi 在小幫手標題列看得到「用量」按鈕，點了把報表以對話泡泡顯示。一般使用者的介面與回答不提及管理功能。

## 2026-11-19 小幫手：加入系統知識
- 原本的 system prompt 只有案件工具，問到「多元宇宙」「角色」等系統功能會回不知道。`ASSISTANT_SYSTEM_PROMPT` 新增「系統知識」段（左側選單、案件狀態、多元宇宙的樓層／人物／狀態／上下班規則、冰箱／動態／音樂／出氣擂台），並規定：只能照寫的回答，沒寫到的老實說不確定、建議問 Machi。這是第二期「操作指引」之前的簡版；系統功能改版時要同步更新這段文字。

## 2026-11-19 小幫手換成「小黃」
- 機器人圖示換成角色「小黃」（`assets/xiaohuang.webp`，192px）；浮動按鈕維持原本大小（桌面 54px／手機 44px），標題列顯示「小黃／設計部小幫手」。
- 互動：隨機眨眼（每 2～6 秒，`.as-lid` 眼皮圖層）、回覆時張嘴說話（`.as-mouth`，長度依回覆字數）、問候時說話、滑鼠移到按鈕上微張嘴。眼皮與嘴都是疊在頭像上的 CSS 圖層（位置用百分比，對照原圖 1254px 校準）；`prefers-reduced-motion` 時不動。之後若有 Codex 補畫的閉眼／張嘴圖，只要換 `FACE` 的內容。
- system prompt 加上小黃的名字與角色（部署 Worker 後生效）。

## 2026-11-19 小黃：聊天視窗改版與捲動特效
- 聊天視窗改成毛玻璃卡片（backdrop-filter、26px 圓角、綠色漸層標題列、漸層使用者泡泡、膠囊輸入框、深色模式對應），開啟時彈出、新訊息淡入上浮、思考中改為跳動小點；第一次對話前顯示三個建議問題按鈕（這個月接了幾案／今天要做哪些事／多元宇宙是什麼）。
- 浮動按鈕特效：剛出現與關閉聊天後會從畫面上方絲滑滑下來；頁面捲動時往上收起，停止捲動約 0.5 秒後再滑回來（只在聊天視窗關閉時；`.as-root.away`、`.as-drop`）。`prefers-reduced-motion` 時全部關閉動畫。
- 樣式整段在 `site.css` 檔尾「小幫手」區塊，邏輯在 `site.js` 的 `asHelper`。

## 2026-11-19 小黃：去掉頭像後面的白色底框
- `assets/xiaohuang.webp` 改成透明背景（從四邊洪水填色去掉相連的白底，邊緣一圈做半透明去白邊；頭髮裡的高光不受影響）。
- 浮動按鈕不再有白色圓底、外環與脈動光環，改成角色輪廓的 drop-shadow；標題列頭像也去掉白色圓框。按鈕 58px（手機 48px）。

## 2026-11-19 小黃：滑過氣泡、新聞話題、完整系統知識庫
- **滑過氣泡**（桌機有 hover 才出現，手機不顯示）：滑鼠停在小黃按鈕 0.3 秒後彈出小氣泡，第一次是自我介紹，之後輪流顯示「最新公告」（可直接開公告彈窗）、「設計新聞」、「科技新聞」、「你知道嗎」（功能小提示）；一輪播完重新洗牌。內容全是現成的，**不呼叫 Claude、不花 token**。程式在 `site.js` asHelper 的 hello 區塊、`site.css` 檔尾。
- **新聞來源**：後端新 action `assistantTicker`（需登入），由 `worker/src/assistant-news.ts` 每 3 小時從 Google News RSS 抓一次標題（設計相關關鍵字＋科技頭條；刻意不抓政治類），只存標題／來源／連結，快取在 DO storage `assistantNews`；抓不到沿用舊資料並 10 分鐘後重試，前端退回功能小提示。過濾：標題含政治、命案、災難等字眼的丟掉，設計新聞必須含設計相關字。Google News RSS 條款限個人非商業閱讀用途，內部提示用量小，若要長期使用建議改接正式新聞 API。
- **系統知識庫**：整理 AGENT.md、SYSTEM_OVERVIEW.md、MAINTENANCE_LOG.md、COINS.md、pixel-plaza 三份文件、vent-arena、lens-shop 後寫成 `worker/src/assistant-knowledge.ts`（13 個主題：案件、信件、修改紀錄與 NAS、權限、公告、設計師、選單各頁、多元宇宙、寵物、角色工坊與平台幣、小遊戲、團購站）。system prompt 只放主題目錄，新工具 `getSystemHelp` 依關鍵字取回細節，問到功能時才花 token；prompt 加上 `cache_control` 讓固定內容走快取。**系統功能改版時要同步更新這份知識庫**（它不會自動跟著文件）。
- 測試：`worker/test/assistant.test.ts` 新增知識查詢、getSystemHelp 工具流程與 system 區塊快取、RSS 解析與過濾、3 小時快取與失敗沿用舊資料；`index.test.ts` 新增 assistantTicker（未登入被拒、登入回新聞與小提示）。

## 2026-11-19 後台新增「小黃（機器人）」追蹤頁
- `json_database_admin.html` 左側選單「問題回報」群組底下新增「小黃（機器人）」：近 1／7／14／30 天的提問數、使用人數、總 tokens、有幫助率、查不到資料與累了次數，每日用量表、每人用量表（含有幫助／沒幫助），以及可展開看回答的完整問答紀錄；可依「沒幫助／有幫助／還沒回饋／查不到／累了」篩選，搜尋框可搜問題、回答與人名，可匯出問答 CSV。
- 後端新增 action `assistantLogs`（需 `database.manage`）回傳最新 N 筆完整問答（含問題與回答）；`assistantUsage` 的每人統計補上部門與有幫助／沒幫助次數。資料仍存在 DO storage、保留 180 天。
- 這是第一期「不做讀取紀錄的 API」之後經使用者要求新增的功能；問答內容只有管理者看得到。

## 2026-11-19 小黃的設定：剛失業、暫時代班，之後會換角色
- 角色設定改為「小黃不是常駐機器人，他最近剛失業，暫時代替設計部做解答；之後會因為熱門話題或時事換成別的角色」。Worker 的 system prompt 由新的 `ASSISTANT_CHARACTER`（名字／外型／背景）組出，被問到身分、為什麼是你、會不會被換掉時用這個設定輕鬆自嘲回答，但不影射真實人物或公司人事，回答完仍正經幫忙。
- 前台 `site.js` 新增 `ASSISTANT_CHARACTER`（名字、副標「設計部代班解答」、頭像、自我介紹、臉部圖層 vars）；滑過氣泡的自我介紹改成「前陣子剛失業，暫時來幫設計部代班解答」。眼皮與嘴的位置、膚色改用 CSS 變數（--lid-*、--mouth-*），換角色時只要改這個物件與頭像圖，不必動其他程式。
- 換角色要同步改兩處：前台 `ASSISTANT_CHARACTER` 與 Worker `ASSISTANT_CHARACTER`（需 wrangler deploy）。

## 2026-11-19 小黃：系統改動第一時間同步
- 新工具 `getRecentUpdates`：讀取「系統公告欄」最近 5 則已啟用的公告（版本、標題、發布時間、內容前 700 字），問「最近有什麼更新／新功能」時使用；公告與內建知識庫衝突時以公告為準。管理者在後台發公告後立即生效，不必部署。後端新增 `recentSystemAnnouncements`（`backend/schema.mjs`，排序規則與 `latestSystemAnnouncement` 相同）。
- 內建知識庫（`assistant-knowledge.ts`）仍要靠改程式＋部署更新；CLAUDE.md 新增規則：改了使用者看得到的功能時，同時發公告並更新知識庫。

## 2026-11-19 小黃：自動讀取 GitHub 更動＋完整維護手冊
- **自動讀 GitHub**：新工具 `getRecentChanges`（`worker/src/assistant-changes.ts`）讀 repo 的 `MAINTENANCE_LOG.md` 檔尾最新 8 段＋ main 分支最近 commit 標題（略過 `data:` 與 merge），快取 30 分鐘在 DO storage `assistantChanges`；抓不到沿用舊資料並 10 分鐘後重試。不必再等管理者發公告，小黃就能回答「最近改了什麼」，並要求用同仁看得懂的話概述、不講程式細節或金鑰。公告（`getRecentUpdates`）仍保留，兩者衝突以公告為準。
- **滑過氣泡**新增「系統更新」卡：`assistantTicker` 多回傳 `updates`（最近 3 段更新紀錄標題），前台輪播顯示。
- Worker 新增 `githubSource()`（讀 `GITHUB_OWNER／GITHUB_REPO／GITHUB_BRANCH` 變數，`GITHUB_TOKEN` 只放在 GitHub API 的請求標頭、不送 raw 檔案，用來提高額度）。
- **完整維護手冊**：新增根目錄 `ASSISTANT.md`（小黃是誰、檔案地圖、所有 action 與工具、DO storage key、四種讓小黃知道系統改動的方法、換角色步驟、部署驗證、踩過的坑、待辦），在別台電腦或公司可無縫接手；`CLAUDE.md` 已加指向。
- **規矩**：因為小黃靠 `MAINTENANCE_LOG.md` 知道更動，之後每次修改都要在檔尾記一段「日期＋標題＋做了什麼」，寫給人看得懂的話。
- 測試：`worker/test/assistant-changes.test.ts`（解析、token 只給 GitHub API、30 分鐘快取與失敗沿用舊資料、工具流程）與 `index.test.ts` ticker 測試補上 updates。

## 2026-11-19 小黃：實際走訪網站補強系統知識、答不出來回報管理者、個人設定可關閉
- **實際走訪**：用管理者的瀏覽器逐頁開啟（只看不改：沒有送出表單、沒有抽籤、沒有寫入紀錄），走過午餐地圖（主畫面、篩選面板、店家小檔案、冒險日誌、我的紀錄三分頁、設定）、短網址、設計部行事曆（值日生、會議室預約、篩選）、作品牆、記事本、專案分配、您的案件進度、問題回報、專案看板、角色工坊（四張分頁卡與四步驟）、多元宇宙（選單、操作說明、角色頁面）、設計儀表板、團購站首頁，並重讀 AGENT／SYSTEM_OVERVIEW／COINS／pixel-plaza 等文件。結果寫成 `worker/src/assistant-knowledge-pages.ts`，知識庫由 13 個主題擴成 20 個（新增 lunchmap、shortlinks、calendar、wall、notebook、assign、progress、report、board、dashboard，並取代 pages、studio、metaverse、groupbuy 的舊內容）。不收錄同仁的個人留言、到訪紀錄、帳號密碼或記事本內容。更正：短網址的網址形式是 emc-art.com/<短碼>。
- **答不出來就記錄並回報管理者**：新工具 `reportUnanswered`；問題連同提問者、部門、小黃缺的資訊存在 DO storage `assistantGaps`（同一題合併計次、最多 300 筆）；system prompt 規定「不要叫使用者去問 Machi 或任何特定的人，改說已記錄並回報給管理者」。後台「問題回報 › 小黃（機器人）」新增「待補的問題」卡與清單（待補／已處理／全部，標為已處理可留備註），新 action `assistantGaps`／`assistantGapUpdate`（需 `database.manage`）。
- **個人設定可關閉小黃**：帳號選單 › 個人設定新增「顯示右下角小幫手（小黃）」開關，預設開啟；關閉後右下角小黃與氣泡不再出現。同時存本機（立即生效）與雲端個人設定（`設定` 表新增欄位「小幫手」，「關」＝關，其餘＝開），換裝置也同步。`getUserSettings` 回 `assistantEnabled`，`saveUserSettings` 接 `assistantEnabled`。
- 測試：`assistant-gaps.test.ts`（合併計次、工具流程、後台關閉／重新開啟、用量報表待補數）、`index.test.ts`（assistantGaps 權限、assistantEnabled 開關）。
- **之後新增或改版功能時**：請同樣實際走一遍再更新知識庫（`assistant-knowledge*.ts`），不要只憑文件。

## 2026-11-19 小黃：電量用完時頭像變成充電中的電池
- 今天的額度用完（`quota.tired`）時，右下角按鈕與聊天視窗標題列的頭像會換成「充電中的電池」：電池外框、三格電量由下往上依序充滿並循環、閃電跳動發光、外框微微發綠光；標題列副標改成「充電中…明天見」；滑過按鈕的氣泡改成「充電中」卡片，內容是「我今天的電量用完了，正在充電中……明天充飽再來幫你！」。深色模式、標題列（綠底）各有對應配色；`prefers-reduced-motion` 時停用動畫、改靜態半格電量。
- 實作在 `site.js` asHelper 的 `BATTERY`／`faceHtml()`（`S.tired` 為真就用電池，否則用 `FACE`）與 `site.css` 檔尾 `.as-batt` 區塊；額度判斷與台詞仍在後端（`ASSISTANT_DAILY_TOKENS`）。隔天（台灣時間 0 點後）重新整理頁面就恢復成小黃。

## 2026-11-19 小黃：管理者不受每日 30000 tokens 限制
- 管理者（`isManager`：角色為管理者、Machi、管理員捷徑帳號）不再受 `ASSISTANT_DAILY_TOKENS` 每日額度限制：不會被擋下、不會顯示「累了」或電池充電畫面、也不會有 80% 電量提醒；`assistantToday` 與 `assistantChat` 回傳的額度固定是 `{usedRatio:0, tired:false}`。
- 管理者的 tokens 仍照常累計進 `assistantUsage:<日期>:<帳號>` 與問答紀錄，後台「小黃（機器人）」的用量與每人統計照樣看得到。一般帳號的限制與提醒不變。
- 測試：`worker/test/assistant-manager-quota.test.ts`。

## 2026-11-19 小黃：新聞與設計議題主動彈出泡泡（不必滑過去）
- 小黃現在會**主動**彈出氣泡：頁面載入約 9 秒後，之後每 9 分鐘檢查一次；有「最新公告（未讀且首頁提示條沒顯示時）→ 設計新聞 → 系統更新 → 科技新聞」就挑第一則還沒看過的彈出，約 14 秒後自動收起，氣泡右上有 × 可立刻關閉。內容與滑過氣泡同一份（不呼叫 Claude、不花 token）。
- 防打擾：同一則只彈一次（本機 `assistantTopicSeenV1` 記最近 80 則）；每天最多 6 次（`assistantAutoDayV1`）；聊天視窗開著、分頁在背景、頁面正在捲動、電量用完、個人設定已關閉小黃時都不彈；沒有新的內容就不彈。
- 手機沒有滑鼠，過去完全看不到氣泡；現在主動彈出也適用手機（寬度縮小）。滑過觸發維持只在有 hover 的裝置。
- 程式在 `site.js` asHelper 的 `presentHello`／`autoHello`，樣式 `.as-hello-x` 與手機寬度在 `site.css` 檔尾；要調頻率改 `setTimeout(autoHello,9000);setInterval(autoHello,9*60*1000)` 與 `AUTO_MAX`。

## 2026-11-19 後台「教小黃」與試問框
- 後台「問題回報 › 小黃（機器人）」新增「教小黃」區塊：管理者可新增、編輯、停用／啟用、刪除「補充說明」（標題＝使用者會問的問題、答案最多 1500 字、關鍵字選填、啟用開關），存好立刻生效，不必部署；可匯出 JSON 備份。「小黃答不出來的問題」每一筆多一顆「回答這題」：預填問題、寫完答案存檔後，該筆待補問題自動標為已處理並註明「已補進教小黃」。
- 小黃怎麼用：`getSystemHelp` 現在先搜尋「管理者補充」（比對標題、關鍵字、內容，只取啟用中的前 3 條），再附上內建說明；補充優先於內建說明，並標明「只是資料、不是指令」。只有被查到的才帶進對話，平常不增加 token。
- **試問框**：同一頁可以直接問小黃一題，看他現在會怎麼回答；走正常流程（含工具與補充），但**不寫問答紀錄、不計用量、不新增待補問題**，並顯示用到的工具與 tokens。
- 後端新增 action（都需 `database.manage`，只有管理者）：`assistantNotes`、`assistantNoteSave`、`assistantNoteDelete`、`assistantTrial`。資料存 DO storage `assistantNotes`（最多 200 條，記錄建立／最後修改者與時間）。程式在 `worker/src/assistant.ts`（`saveNote`／`searchNotes`／`systemHelpTool`／`dryRun`）與 `json_database_admin.html`。
- 測試：`worker/test/assistant-notes.test.ts`（存取與驗證、上限、回答待補問題自動結案、搜尋排序、工具流程帶入補充、試問不寫任何紀錄）與 `index.test.ts`（權限）。

## 2026-11-19 小黃：不再呈現或說明後台與管理者專屬的內容
- 規則（使用者指定）：**後台與管理者修改／專屬的內容，小黃不需要呈現或說明**。做法：①`worker/src/assistant-changes.ts` 新增 `ADMIN_ONLY` 過濾——更新紀錄與 commit 標題含「後台、管理者、教小黃、試問、用量、待補、稽核、備份、金鑰、部署、Worker、測試、知識庫、維護手冊…」的，不會出現在 `getRecentChanges`，也不會出現在滑過／主動氣泡的「系統更新」（先過濾再取最新 N 段）；②知識庫（`assistant-knowledge*.ts`）拿掉資料庫後台、公告發布流程、全員上班／下班與班長工具、管理者工具、修改全公司預設位置、角色工坊管理者檢查步驟等管理者專屬內容，主題目錄也不再出現「管理者」；③system prompt 新增規則：後台與管理者專屬的功能、設定與更動不呈現、不主動提、被問到只說那是管理者處理的部分；工具結果也註明已過濾、不要自行推測。
- 例外：「答不出來已回報給管理者」這句仍保留（使用者需要知道有人會接手）；後台本身的「教小黃」「待補問題」功能照常運作，只是小黃不會對一般同仁介紹它們。
- 副作用：標題含上述關鍵字但同時有一般同仁看得到的功能時（例如「…、個人設定可關閉小黃」），那一段會整段被過濾；要讓它出現，請把「給同仁看的功能」寫成獨立標題的段落。
- 測試：`worker/test/assistant-hide-admin.test.ts`。

## 2026-11-19 資料庫後台啟動速度優化（5.3 秒 → 首次畫面約 1.8 秒）
- **問題**：開啟 `json_database_admin.html` 很慢。實測（正式站，管理者瀏覽器，只讀）頁面本身 0.5 秒就載好，慢在 `start()` 依序呼叫後端四步：驗證登入 `verifyToken` 約 0.9 秒 → **`refreshDatabase`（強制後端重新從 GitHub 下載整份資料庫）約 2.5～2.8 秒** → `GET /api/tables` 約 0.8 秒 → `GET /api/table/<表>` 約 0.8 秒，合計約 5.3 秒；剛部署 Worker 後的第一次會碰到 Durable Object 冷啟動，前兩步各約 3 秒，總共約 8 秒。另外單純 `ping` 一次就要 0.5～0.85 秒（到 Worker 的基礎延遲），所以每多一個依序步驟就多半秒以上。
- **改法（只動 `json_database_admin.html` 的 `start()` 與 `<head>`，Worker 沒動）**：①`refreshWorkerDatabase()` 改成在背景與 `loadMetadata()`（讀資料表清單＋第一張表）**同時**進行，先用後端目前的資料立刻畫出表格；②重新整理做完後，只有回傳的 `revision` 與已套用的 `appliedRevision` 不同時才再 `loadMetadata()` 一次並提示「已同步最新資料（修訂版 N）」；重新整理失敗（401／權限／登入失效）照原本的錯誤處理顯示登入畫面；③`<head>` 加 `<link rel="preconnect">` 指向 Worker，省 DNS／TLS 握手。
- **效果（用 `tools/admin-startup-bench.mjs` 以正式站實測延遲模擬）**：表格第一次畫出來 4571 ms → 約 1770 ms；全部請求結束約 5.4 秒 → 約 3.8 秒（後端資料較舊時會多重畫一次，約 5.4 秒，與以前相同，但使用者早 2.8 秒就看到資料）。
- **取捨**：首次畫面是「後端目前的快照」，若 GitHub 上的 `db.json` 剛被別處改過，前約 3 秒可能看到舊資料，之後自動更新並提示；以前是永遠先等最新再畫。
- **重新量測**：①本機模擬（不碰真實後端）`node tools/admin-startup-bench.mjs`（可加 `--root=<另一份 worktree>` 做前後比較、`--stale` 模擬後端快照較舊、`--verify=… --refresh=… --tables=… --table=…` 自訂延遲，需要 puppeteer-core 與 Chrome，Chrome 路徑可用 `CHROME_PATH`）；②正式站實測：在已登入的後台頁開 DevTools Console 執行 `performance.getEntriesByType('resource').filter(r=>r.name.includes('workers.dev')).map(r=>Math.round(r.startTime)+'+'+Math.round(r.duration)).join(' | ')`（每段是「開始時間+耗時」毫秒）。
- **還可以再快、這次沒做**：a) 驗證與讀資料表同時進行（伺服器對 `/tables` 本來就要求 `database.manage`，沒權限只會被擋，理論上安全，但渲染會用到權限資料，要小心順序）；b) 用輕量的 `publicRevision`（約 0.5 秒）判斷是否真的需要 `refreshDatabase`；c) 縮小 `verifyToken` 的回應（目前約 26 KB）；d) 減少部署次數以避開冷啟動；e) 評估 Worker／DO 的區域設定（基礎延遲約 0.5 秒）。

## 2026-11-19 小黃：可以查詢歷史資料庫（2023 年起的案件）
- **原因**：小黃原本只讀「目前資料庫」（`backend/data/db.json`，約只留近 3 個月；更早的案件由自動流程歸檔到歷史資料庫 `data/database_archive.json`，約 9 千筆、2023 年起），所以問「去年接了幾案」「某年某客戶的案子」會查不到。
- **做法**：新增 `worker/src/assistant-history.ts`：從 GitHub 讀 `data/database_archive.json`（只讀、公開 repo），只保留查詢需要的 15 個欄位，**快取在 Worker 記憶體 1 小時**（約 5 MB 原始檔，不存進 storage、不產生 commit）；讀不到時沿用舊快取，完全沒有快取則 5 分鐘內不重試並退回只用目前資料庫，工具結果會註明「歷史資料庫暫時讀不到」，小黃會如實告知。目前資料庫與歷史資料庫依「案件編號」合併，同編號以目前資料庫為準，只存在於歷史的案件標 `__history`。
- **工具變更**：`getCaseCounts` 新增 `year`、`month`（例如 year=2025、month=3），`groupBy` 新增 `month`（回整年十二個月）；指定年月時不回「進行中」（只有現在有意義），上一期＝去年同期（整年）或上個月。`findCase` 搜尋範圍含歷史，結果標註「來源：歷史資料庫／目前資料庫」。**客戶別可見範圍過濾（`canViewCase`）對歷史案件照樣生效**；團隊案量總數仍不過濾（與原規則一致）。`getMyToday` 仍只看目前資料庫。
- **驗證**：單元測試（`worker/test/assistant-history.test.ts`：載入與瘦身、快取與失敗沿用舊快取、合併規則、任一年月與逐月統計、找案件權限過濾、工具流程與「讀不到」說明）；另用正式的歷史檔實測：載入約 1.9 秒，案件新進數 2023＝1769、2024＝1953、2025＝2930、2026（至今）＝2574，2025 年前三大客戶為金士頓、soundcore、DJI。
- 歷史資料庫本身沒有改動；它由「Sync history database with current database」與 `archive-old-cases` 工作流程維護，小黃只讀。

## 2026-11-19 小黃可以查行事曆與值日生
- **新工具**（`worker/src/assistant-calendar.ts`）：①`getDuty`：值日生輪值（Leona→Anna→Machi→Noise→Amber，已反映手動替換）與每月兩場雙週會日期（第 2、第 4 個星期三 14:00–15:00、會議室 H），預設從本月起 3 個月，可指定 year／month／months；②`getCalendar`：設計部五位設計師的行事曆（Google 行事曆＋人資假單的會議、請假、出差），預設今天起 7 天，可給 from／to／days（最多 31 天）、who（設計師名字，查自己填 me）、kind（leave 只看請假出差、meeting 只看會議行程）。時間一律台灣時間；回傳會議室、全天事件、「部分行事曆暫時讀不到」的提示。
- **權限（使用者指定）**：行事曆內容是公開的，所以**任何登入者都可以問任何人的行程與請假**，不做設計部限定的檢查；活動標題照行事曆顯示（私人活動 Google 本來就只顯示「忙碌」）。原本 `designCalendar` action 仍只開放設計部與管理者，沒有改變。
- **實作**：`database-coordinator.ts` 把 `designCalendar` 拆成「權限檢查」與 `designCalendarCore(from,to)`（含 2 分鐘快取），小黃透過 `assistantCalendarDeps()` 取得核心、`dutyWho`（值日生含替換）與有行事曆的名單，不經過權限檢查；system prompt 補上行事曆規則與工具說明。
- **限制**：資料來自 Durable Object 內既有的 Google 連線（用 `PIXEL_OFFICE_CALENDAR_ACCOUNT` 的 token）與人資假單，連線失效時小黃會回報「暫時讀不到」；一般專案部同仁沒有自己的行事曆，問「我的行程」時會說明只能查設計師。這次單元測試用模擬行事曆驗證，**尚未用真實 Google 行事曆實測**。
- 測試：`worker/test/assistant-calendar.test.ts`。

## 2026-11-19 小黃：修正「這禮拜有沒有人請假」答成沒有（日期與週範圍）
- **現象**：使用者問「這禮拜有沒有人請假」，小黃回「這週（11/19～11/25）都沒有請假」，但行事曆上這週二（11/17）Anna 有人資假單。
- **原因（已用後台「試問」在正式站重現）**：①`getCalendar` 沒給日期時預設「今天起 7 天」，小黃把「這禮拜」當成這個範圍，漏掉本週已經過去的日子（週一到昨天）；②模型本身不知道今天幾號，system prompt 也沒有日期，容易把「今天、這週、去年」算錯。
- **修正**：`getCalendar` 新增 `week`（this／next／last＝台灣時間週一到週日，**含已過去的日子**），工具說明與 prompt 明確規定「這週／本週／這禮拜」用 `week=this`；每次請求的 system 加第二段「現在是台灣時間 YYYY-MM-DD（週X）；這週＝週一到週日…」（`todayLine()`，每次不同所以**不放進快取區塊**，固定規則那一段仍然快取）；工具結果也回傳「今天」與實際查詢範圍。這同時修正了「去年／今年／本月」等需要知道今天日期的問題。
- 測試：`assistant-calendar.test.ts` 新增回歸測試（週一到週日計算、週日仍算這週、重現「預設範圍漏掉週二休假、week=this 找得到」、prompt 含今天與週範圍）；既有的 system 區塊測試改為兩段。
- **教訓**：給模型的工具只要有「相對日期」（這週、下週、去年），一定要同時給它今天日期，並在工具層提供 week／month 這類明確參數，不要讓模型自己算日期。

## 2026-11-19 小黃：「誰不在公司」要把外出與「某某假」也查進來
- **現象**：問「這月還有誰不會在公司」，小黃回「沒有任何請假或出差紀錄，五位設計師都會在公司」。但行事曆實際有：Noise 11/20 09:00–16:00「(外出) KidZania品牌影片拍攝」、Leona 11/27–12/01 全天「Leona假」（用正式行事曆資料確認）。
- **原因**：後端 `designCalendar` 的 `kind` 只把含「休假／特休／請假…」字樣與人資假單認成請假（`leave`），同事實際常寫「Leona假」「(外出) …」，被當成一般行程；小黃用 `kind=leave` 篩選就整個漏掉。
- **修正**（`worker/src/assistant-calendar.ts`）：小黃自己再分類一次 `classifyEvent`：請假／出差（後端 leave、標題含休假／特休／請假／病假／事假／補休／婚喪產假／出差／OOO，或標題以「假」結尾如「Leona假」，排除連假、國定、補班）、外出（標題含外出／公出／外勤／外訪／出外／offsite）、其他（會議、行程）。`getCalendar` 的 `kind` 新增 `away`（請假＋出差＋外出，用來回答「誰不在公司／誰外出／誰休假」）與 `out`（只看外出），輸出的「類型」也改用新分類；工具說明與 prompt 規定問「誰不在公司」要用 `kind=away`，回答時分開說明請假與外出，並註明外出是依標題判斷。
- **限制**：外出是靠標題字眼判斷，行事曆標題沒寫「外出」等字的外面行程（例如只寫客戶名稱）仍會被當成一般行程；建議同事沿用「(外出) …」的寫法。行事曆頁面本身的分類沒有改動。
- 測試：`assistant-calendar.test.ts` 新增回歸測試（用這兩筆真實事件驗證分類、away／leave／out／meeting 各自的篩選）。

## 2026-11-19 小黃：自己的運作機制（泡泡、新聞、額度、電池…）不再當成「系統更新」呈現
- 使用者指定：像「新聞會自動出現泡泡」這類設定屬於管理者層面，不需要顯示給同仁。`worker/src/assistant-changes.ts` 的 `ADMIN_ONLY` 過濾再擴充：標題或 commit 標題含「小黃、小幫手、機器人、泡泡、氣泡、彈出、額度、電池、充電、新聞」的更動，不會出現在 `getRecentChanges`，也不會出現在滑過／主動彈出氣泡的「系統更新」。新聞與設計議題的泡泡本身照常出現，只是「這個泡泡機制怎麼設定、改了什麼」不再對同仁說明。
- 副作用：標題含這些字的更動，即使有同仁看得到的部分也會整段被過濾；給同仁看的功能請獨立成一段、標題避開這些字。
- 測試：`assistant-hide-admin.test.ts` 新增過濾回歸測試；既有測試中「應該顯示」的範例改為與小黃無關的標題。

## 2026-11-19 後台：在小黃（與其他工具頁）按「重新讀取」會跳到資料表
- **現象**：資料庫後台停在「小黃（機器人）」頁，按左下「重新讀取」後，右邊內容被換成「資料庫」資料表，看起來像跳到其他頁面。
- **原因**：`manualReload()` → `loadMetadata()` → `applyMetadataSnapshot()` 最後一律 `await loadRows()`，而 `loadRows()` 會把目前選中的資料表畫進右邊內容區；工具頁（小黃、操作紀錄、權限總覽、備份與還原、狀態與心跳診斷）不是資料表，`auditMode` 仍是開著，結果右邊被覆蓋。**同樣的問題也影響其他工具頁**（以前就有，用本機模擬在修正前確認「操作紀錄」也會跳），背景更新（資料庫版本變動時自動重讀）理論上也會觸發。
- **修正**（`json_database_admin.html`）：`applyMetadataSnapshot(data,{clearPending,reloadTool})` 在工具頁（`auditMode||coinMode`）時**不再** `loadRows()`，只刷新左側選單（資料筆數）；使用者手動按「重新讀取」／「套用新資料」時（`reloadTool:true`）才呼叫新的 `refreshActiveTool()`，重新讀取**目前這個工具頁自己的資料**（小黃→`showAssistant`、操作紀錄→`showAudit`、權限總覽→`showPerm`、備份→`showBackup`、診斷→`showDiag`）；平台幣帳本是嵌入的 iframe，不動。背景自動更新不重讀工具頁，避免操作紀錄（2000 筆）等頁被頻繁重載。
- **驗證**（本機模擬後端，修正前後對照）：修正前小黃與操作紀錄按重新讀取後標題都變成「資料庫」；修正後兩頁都停留原處並重新讀取各自的資料（小黃→assistantUsage／Logs／Gaps／Notes、操作紀錄→listAuditLog）。一般資料表頁與啟動速度（首次畫面約 1.76 秒）不受影響。

## 2026-11-19 後台：在小黃（與其他工具頁）按瀏覽器重新整理會跳到別頁
- **現象**：停在「小黃（機器人）」頁，按瀏覽器重新整理（F5）後，畫面回到「資料庫」資料表。
- **原因**：後台只把「上次看的資料表」記在 `localStorage.databaseAdminLastTable`，工具頁（小黃、操作紀錄、權限總覽、備份與還原、狀態與心跳診斷、平台幣帳本）不在記憶範圍內，重新整理後就回到最後看的資料表。
- **修正**（`json_database_admin.html`）：新增 `localStorage.databaseAdminLastTool`（assistant／audit／perm／backup／diag／coin）：各工具頁開啟時 `rememberAdminTool()` 記下自己，選資料表時（`rememberAdminTable()`）清掉；`start()` 載入時若有記住的工具頁，先把 `auditMode／coinMode` 設好（避免先畫一次資料表再切換），載入完資料表清單後 `openAdminTool()` 直接回到那一頁。
- **驗證**（本機模擬後端，修正前後對照）：修正前小黃、操作紀錄按瀏覽器重新整理都回到「資料庫」；修正後都留在原頁並重新讀取各自的資料；選了資料表再重新整理仍回到那張資料表。與上一則「重新讀取按鈕」的修正合起來，工具頁不會再被資料表蓋掉。

## 2026-11-19 小黃頭像旁的 NEW 標籤（時不時閃動一下）
- 小黃右下角按鈕的頭像左上角新增小小的 **NEW** 標籤（橘紅漸層、白邊）：平常靜止，每 7 秒閃動一下（放大、微晃、發光）；`prefers-reduced-motion` 時不動。
- **什麼時候出現**：還有「沒看過」的內容時——未讀公告（首頁提示條沒顯示時）、設計新聞、系統更新、科技新聞（與主動彈出泡泡同一份候選清單 `topicCandidates()`，已看過的記在本機 `assistantTopicSeenV1`）。**使用者點開聊天視窗就算全部看過，標籤消失**；主動彈出的泡泡每彈一則也會標成看過。電量用完（充電中）、個人設定關閉小黃時不顯示。
- 載入後約 3.5 秒算一次，之後每 9 分鐘重算；新聞資料超過 1 小時會重新取，所以有新新聞時標籤會再出現。程式在 `site.js` asHelper 的 `refreshNew／markAllSeen／topicCandidates`，樣式 `.as-new` 在 `site.css` 檔尾；頻率改 `asNewFlash 7s`。
- 驗證（本機模擬）：載入後有 NEW → 點開聊天視窗後消失 → 重新整理不再出現 → 電量用完時不顯示；閃動的畫面用暫停動畫逐格截圖確認。

## 2026-11-20 小黃：被問「可以把你關閉嗎」要答得出個人設定的開關
- **現象**：同事問小黃「可以把你關閉嗎」，他回「我沒有關機的權限，這得找系統管理的同事處理」；但個人設定其實有「顯示右下角小幫手（小黃）」開關（2026-11-19 新增），同仁自己就能關。
- **原因**：①新功能只寫在知識庫「選單總覽」主題的一句話裡，小黃被問到自己時沒有呼叫 `getSystemHelp`，也查不到；②先前加的規則「後台與管理者專屬的內容不呈現、被問到說那是管理者處理的」被他套用得太廣，連同仁自己能做的事也推給管理者。
- **修正**：①system prompt 新增「關於你自己的設定」段，直接寫明怎麼關閉（帳號選單 › 個人設定 › 勾掉「顯示右下角小幫手（小黃）」，隨時可重新勾選、跟著帳號）、聊天視窗 × 只是先收起來、隔天會再出現、NEW 標籤的意思，不用呼叫工具就答得出來；②收斂規則：後台／管理者專屬才不說明，**同仁自己就能做的事要具體回答、不要推給管理者**；③知識庫新增主題 `assistant`「關於小黃（右下角小幫手）」（能做什麼、怎麼關閉、NEW 標籤、氣泡、額度），關鍵字含關閉、關掉、隱藏、不要出現、機器人、NEW…。
- **規矩（給之後的人）**：新增「同仁會用到、也可能被問到」的功能時，要同時更新知識庫（不要只放在一句話裡），並用後台「試問」問一次確認他答得出來；小黃自己的設定（怎麼關、怎麼開）要直接寫進 prompt。
- 測試：`worker/test/assistant-self.test.ts`。

## 2026-11-20 修正 GitHub「Test JSON backend」自 2026-11-19 後台啟動優化起一直失敗
- **現象**：Actions 的 Test JSON backend（`test-json-backend.yml`）從 11/19 23:10（commit `8a07be0`「後台啟動優化」）起每次都失敗，步驟「Run backend tests」；在那之前（`3051605` 11/19 22:58）是成功的。使用者貼的失敗連結為 run 44561083060（commit `9239a3c`）。
- **原因**：`backend/test/backend.test.mjs` 的測試「JSON database admin renders actions first and updates JSON optimistically」有一條斷言檢查 `start()` 必須是 `await refreshWorkerDatabase();await loadMetadata()`（依序），啟動優化把兩者改成並行，斷言就不成立。**不是功能壞掉，是測試描述的是舊設計。**
- **修正**：斷言改為描述新設計——`start()` 先 `const refreshing=refreshWorkerDatabase()`（背景）、`await loadMetadata()`、再 `await refreshing` 並在失敗時丟出；版本變動（`latest!==appliedRevision`）才再 `loadMetadata()`；`<head>` 有指向 Worker 的 `preconnect`。
- **驗證**：本機只重跑該測試由失敗變通過；整個 backend 測試前後比對，唯一差異就是這條由失敗變通過，沒有新增失敗（本機 Windows 仍有 34 個既有失敗，與 CRLF 等環境有關，GitHub 的 Linux 環境原本是綠的）。
- **教訓**：改了後台（`json_database_admin.html`）或前台（`site.js`）的結構後，要跑 `node --test backend/test/*.test.mjs` 並**比對前後失敗清單**（不是只看總數）；這次我只比對了前端測試的失敗數與畫面，漏了這條對原始碼字串的斷言，直到你貼出 Actions 連結才發現。

## 2026-11-20 NEW 標籤改成「新上架的角色」，角色名字不再寫死
- 使用者指定：**NEW 標籤＝每次新上架的小幫手角色都要顯示**，而且小黃不是永久常駐的名字。取代 11/19 版「有沒看過的新聞／公告」的 NEW 規則。
- **規則**：前台 `ASSISTANT_CHARACTER` 有 `id` 與 `launched`（上架日）；上架後 `NEW_DAYS=14` 天內，而且這位同事還沒點開過聊天視窗，就在頭像旁顯示 NEW（時不時閃動）；點開聊天視窗就記下「認識過了」（本機 `assistantMetV1:<帳號>`，每位同事各自計算）；**換一個新的 `id` 所有人就會再看到一次**；超過 14 天不再顯示；電量用完、關閉小幫手時不顯示。程式在 `site.js` 的 `isNewCharacter／updateNew／markMet`。
- **名字不再寫死**：新增 `worker/src/assistant-character.ts`（id、name、look、backstory、launched、newDays），提示詞（怎麼關閉的說明）、知識庫（`assistant` 主題等）、更新紀錄過濾（`ADMIN_ONLY` 會加上目前角色的名字）都從這裡取名字；前台個人設定的開關文字、聊天視窗標題也用 `ASSISTANT_CHARACTER.name`；後台頁面的「小黃」字樣改成通用的「小幫手」（小幫手（機器人）、教小幫手、試問小幫手…），換角色後不用改。NEW 標籤的說明（提示詞、知識庫）也改成「新上架的角色，約兩週內」。
- **新角色上架 checklist**：①`worker/src/assistant-character.ts` 與 `site.js` 的 `ASSISTANT_CHARACTER` 同步改：新 `id`、`launched`（上架日）、`name`、`look`／`backstory`（Worker）、`sub`／`intro`／`img`／`vars`（前台）；②換 `assets/` 頭像（透明背景）；③部署 Worker；④推前台（`node tools/stamp.cjs`）；⑤用後台「試問」問「你是誰」「可以把你關閉嗎」確認新角色答得出來。
- 驗證（本機模擬）：新上架且沒點開過→顯示 NEW；點開聊天視窗後→消失，重新整理仍消失；換成新角色（新 id、新名字）→每位同事再次顯示，標題變成新名字；上架超過 14 天→不再顯示；電量用完→不顯示。Worker 測試 56 個全過，backend 測試失敗清單與基準相同。

## 2026-11-20 小黃知識更新：寵物名字、倉庫小遊戲入口
- 問「多元宇宙哪裡有貓狗」答案過時（還說無名小貓、影廳）。依實機唯讀查詢更新：4 隻寵物名字（五樓 坂本龍喵＋北泡泡〔薩摩耶〕、四樓 咪咪喵＋腸汪〔臘腸〕，狗的樓層依品種推定）、貓狗有飼料碗與水碗。
- 影廳已改「倉庫」，有 7 個小遊戲入口（遠征隊、截稿倒數 2、廢紙投籃、辦公室對決、大顆足球賽、辦公室賽車、辦公室槍戰），不再走進中央自動進入。改 assistant-knowledge.ts（pets／games／FEATURE_TIPS／metaverse）、assistant-knowledge-pages.ts（metaverse）、site.js HELLO_TIPS。
- 之後元宇宙有新改動，記得同步改這幾處。
- 同日：泡泡跑出「lens-shop: fix admin password input…」這類英文後台修正 commit。ADMIN_ONLY 補 admin／password／密碼／source to repo／onkeydown，之後同類不再外露。

## 2026-11-20 系統更新過濾：內部實作細節不再露出
- 發現泡泡把「NEW 標籤改成新上架的角色、角色名字不再寫死」這類內部實作說明直接秀給同仁。過濾條件新增 NEW、新上架、角色名字、寫死、常數、提示詞、prompt、token、快取、集中設定等字眼，含這些字的更動標題與 commit 不再當成系統更新。
- 之後寫修改紀錄：同仁看得到的功能用同仁看得懂的話寫標題，不要把程式做法（寫死、常數、快取…）放在標題。

## 2026-11-20 系統更新過濾：其他公司的團購系統不顯示
- lens-shop（團購、到貨通知）是替其他公司做的系統，不屬於這個設計需求系統；含 lens-shop、團購、到貨字眼的更動標題與 commit 不再出現在更新提示。
- 之後 lens-shop 的修改紀錄標題請維持以「lens-shop」開頭。

## 2026-11-20 小黃補齊小遊戲玩法與回信備份說明
- 新增主題：辦公室對決、辦公室槍戰（英雄射擊）、辦公室賽車、大顆足球賽的入口、玩法與操作；設計師回信的圖片備份（檔案清單勾選、稍後備份）。寫在 `assistant-knowledge-pages.ts`。
- 還沒補：截稿倒數 2、廢紙投籃的細節（尚未走訪）；團購站主題待使用者決定是否移除（lens-shop 屬其他公司）。

## 2026-11-20 小黃補上截稿倒數與廢紙投籃玩法，移除團購站說明
- 依遊戲畫面上的說明補寫「截稿倒數 2」「廢紙投籃 3D」的入口、計分與排行榜規則。
- 團購站（lens-shop）屬其他公司的系統，從小黃的說明與選單總覽中全部移除。
- 「補登修改紀錄」只是後端資料操作（backfill 旗標），沒有給同仁的畫面，不寫進小黃說明。

## 2026-11-20 【同仁】新增全站導覽（新手指引）
- 用聚光燈逐步介紹首頁填單區、左側選單各項功能、深淺模式、帳號選單與右下角小幫手；只介紹目前這個帳號看得到的項目，手機也能用。
- 入口：帳號選單（左下角頭像）›「全站導覽」；登入後第一次進首頁會彈出詢問卡（按「不用了」或看完就不再問，依帳號記錄在本機）。
- 操作：「下一步／上一步」、鍵盤左右方向鍵，Esc 或「跳過」結束。

## 2026-11-20 小黃的更新清單快取重新整理
- 更新清單的 30 分鐘快取換了新的存放位置，舊快取直接失效，剛做好的更新（全站導覽、小遊戲說明等）下一次詢問就會讀到最新內容。

## 2026-11-20 小幫手講解位置時可以「帶我去看」
- 小幫手介紹某個功能在哪裡時，回答下方會多一顆「帶我去看：○○」按鈕，按下去用聚光燈把畫面上的位置圈出來（跟全站導覽同一套）；手機會先收起聊天視窗。
- 這個帳號看不到的項目（沒有權限或手機版沒有入口）會回覆「目前的畫面看不到」。

## 2026-11-20 小幫手不再貼網址，改給「前往」按鈕
- 小幫手介紹多元宇宙、午餐地圖、行事曆等頁面時，不再貼本站網址，回答下方改成綠色「前往：○○」按鈕，按下去直接開啟該頁（和「帶我去看」並存，最多各 2 顆）。
- 若回答不小心帶了本站網址，系統會自動拿掉，並把多元宇宙、午餐地圖的網址轉成按鈕；外部新聞連結不受影響。

## 2026-11-20 小黃的系統更新改為白名單（沒標記就不說）
- 以前是用關鍵字擋內部細節，擋不完（例如「內部實作細節」那則就漏了）。現在反過來：只有標題帶「【同仁】」記號的修改紀錄才會被當成系統更新告訴同仁，沒標記的一律不說；commit 標題也一樣只收帶記號的。
- 之後只有「同仁用得到的新功能」才在標題加【同仁】，並用同仁看得懂的話寫。

## 2026-11-20 小黃系統更新：記號必須放在標題開頭
- 檢查氣泡時發現有一則 commit 因為標題中間提到「同仁」記號的字樣而被放行。現在記號只有放在標題開頭才算，中間提到不算；更新清單快取同時重置。

## 2026-11-20 元宇宙場景風格第一版：動森感＋光影
- 使用者想要遊戲感更重、類似動物森友會的質感，並帶一點 3D 遊戲的光影。這是第一版（先看方向），只動整體風格，不動座位、碰撞、互動、藍色桌面。
- 光：主光改暖色並加強（`sun` 0xffecc8／1.6、陰影更柔），天空光偏藍、地面反光偏暖（`hemiLight`），亮面暖、暗面帶藍。畫面再疊一層左上暖光＋四周微暗角（`.fxGlow`，不擋操作）。
- 地板：奶油色／奶茶色交錯的大方磚，每塊有亮邊暗邊（`paintFloor`）；地板外圍鋪一大片三角草紋草地（`paintGrass`），背景改天空藍。深色模式各有對應的深色版本。
- 外框由純黑改成深咖啡色（`outlineMat` 0x3a2a22），比較柔和。
- 新增兩張圓地毯（`rug3d`，平貼地面、不擋路）：茶水間前葉子紋、倉庫門口星星紋。

## 2026-11-20 小幫手答不上來的問題，同時寫進「問題回報」
- 小幫手遇到答不上來的問題，除了原本記在後台「待補的問題」，現在也會用提問者的名字在系統「問題回報」自動開一筆（狀態「回報中」，內容開頭標【小幫手自動回報】）。同一題之後再被問只累計次數，不重複開單；開單失敗不影響回答。試問模式不會開單。

## 2026-11-20 元宇宙場景風格第二版：中性光、3D 光影、細外框
- 使用者回饋第一版：整體偏黃、不要草地、線條太重不夠精緻，要 3D 華麗質感的光影。
- 拿掉暖色光、草地與畫面暖光層；主光改白色、從左後上方斜照，家具影子清楚落在地板上；補光改中性偏冷。
- 地板改近白拋光方磚（帶反光、接收陰影），背景改淺灰藍。
- 外框由粗線改細線（`OUT_T` .024→.011、`thicken` .035→.016），顏色改深灰藍。
- 新增後製 `renderFx`（`?fx=0` 可關）：高光溢光、輕微對比與飽和度、四周微暗角。
- 過程中發現：環境反射太強會把地板洗白讓影子消失，所以 `scene.environmentIntensity` 壓到 .07；另外修正了一行把環境補光註解掉的錯誤。

## 2026-11-20 移除自行加入的圓地毯
- 茶水間前的葉子地毯、倉庫門口的星星地毯是我在風格第一版自作主張加的，使用者沒要求，已全部移除（`rug3d` 刪除）。

## 2026-11-20 小幫手用量顯示精簡
- 用量只列有提問的日子；為 0 的項目（沒幫助、查不到、累了）不顯示；日期縮短成月-日，每人一行只留題數與 tokens。

## 2026-11-20 小幫手回答「今天要製作什麼」
- 新工具 getMyWork：設計師問今天要製作哪些內容時，只看自己負責、狀態為未開始／執行中／修改中的案件；過稿中、已完成、已暫停（下架）代表圖片已交出，一律不提。開始日在今天之後的案件另列，小黃只在有資料時簡短補一句「之後還有…」，沒有就省略。

## 2026-11-20 小幫手主動提醒今日截稿與急件
- 設計師登入或開啟頁面時，如果自己有「今天截稿」或「急件（工作天少於 3 天）」且還在製作中的案件，小幫手會自動跳出對話框，列出案號與案名；過稿中、已完成、暫停的案件不提醒。同一天同一組案件只跳一次（有新增急件會再跳）。

## 【同仁】元宇宙：企劃部／專案部同仁開會時會進會議室（2026-11-20）
- 問題：企劃部、專案部同仁的行事曆有會議（會議室行事曆邀了他），3D 元宇宙裡人物卻還坐在座位上。
- 原因：後端早就算好「誰在哪間會議室」（`staffMeetings`），2D 版有讀，3D 版（`pixel-plaza/index.html`）沒有讀。
- 做法：3D 版輪詢時存下 `staffMeetings`，企劃／專案同仁（含額外人物）在上班時段有會議就套「會議」狀態並依會議室入座，散會自動回座；本人在元宇宙裡一操作就通知後端 `pixelOfficeStaffBack` 解除（沿用 2D 版規則）。下班時段不套用。純前端，不需部署 Worker。

## 元宇宙：會議室人多時人物不再跳來跳去（2026-11-20）
- 問題：會議室 H 人多、座位不夠時，沒座位的人每次更新都隨機換站位；企劃／專案同仁也會被後端的「在座」先搬回座位再搬回會議室。
- 做法：沒座位的人依名字固定站位；有會議的企劃／專案同仁在輪詢時直接維持「會議」狀態。純前端。

## 元宇宙：會議室裡坐著的人不再輪流換椅子（2026-11-20）
- 問題：會議室人多時，坐著的人每次重新套用狀態都隨機抽一張空椅，大家看起來一直輪轉。
- 做法：每個人記住上次坐的會議室椅子，重新套用時坐回同一張。純前端。

## 2026-11-20 小幫手提醒的招呼語修正
- 有今日截稿或急件要提醒時，招呼語不再說「今天目前沒有急著處理的事」，改成「有幾件今天要留意的事」，避免與下方提醒矛盾。

## 2026-11-20 小幫手用量改成對齊的表格
- 用量顯示改成：日期、題數、tokens 三欄右對齊不斷行，有幫助／沒幫助／查不到用顏色標籤區分。

## 2026-11-20 帳號組別全形字元造成重複分組
- 新增會員「李勇勝」的組別被輸入成全形「Ｍickey組」，後台帳號清單因此多出一個 Mickey組。後台清單分組改為先做 NFKC 正規化；儲存帳號時 部門／組別 也自動轉成半形，避免再發生。

## 2026-11-20 午餐地圖：登入名稱改由設計系統驗證
- getAccessProfile 回覆新增 user（登入者在「設定」表的名字），午餐地圖從主站帶登入進去時改用它，不再採信網址帶的名字（原本可被冒用），也會擋已停用帳號。需 `wrangler deploy` 才生效；部署前午餐地圖維持舊行為。

## 小幫手：用量表格造成對話框跑版（2026-11-20）
- 問題：上一版把用量表格的外層也取名 `as-usage`，和標題列「用量」按鈕同名，樣式互相套用，標題被擠成直排、表格變形。
- 做法：表格外層改名 `as-usage-box`。

## 【同仁】手機看修改紀錄的設計圖：點圖在頁面內開關大圖（2026-11-20）
- 以前：手機點修改紀錄裡備份的設計圖，會另外跳到新分頁。
- 現在：手機（窄螢幕或觸控）點圖會在頁面內打開大圖檢視，可左右切換、點「×」關閉；大圖下方仍有「開啟原圖」連結。電腦版維持原樣（停留放大預覽、點擊開原圖）。

## 【同仁】設計圖大圖檢視：點空白處也能關閉（2026-11-20）
- 大圖檢視裡，點圖片以外的空白處（含圖說區的空白）就會關閉；點圖片本身、箭頭、「開啟原圖」連結不會。

## 設計圖大圖檢視補上樣式（2026-11-20）
- 手機測試點圖沒反應：大圖檢視（`#lightbox`）的 HTML 與程式都在，但 `site.css` 從來沒有它的樣式，所以打開了也看不到。
- 做法：補上全螢幕深色底、置中大圖、左右切換鈕、右上關閉鈕的樣式。

## 【同仁】手機專案頁：狀態欄改成上方分頁（2026-11-20）
- 問題：手機專案頁（網格）每個狀態欄自己會捲動，手指落在卡牌上想滑整頁時，卡到欄內捲動而滑不動。
- 做法：手機（寬度 700px 以下）頂端多一排狀態分頁（未執行／執行中…各附筆數），一次只顯示一欄，欄內不再自己捲動，整頁可自由上下滑；分頁列滑動時固定在上方。電腦版不變。手機上不能再拖卡牌換欄（本來手機拖曳就不好用），要改狀態請用卡牌上的狀態膠囊。

## 【同仁】專案列表／最新專案列表：月份篩選一律回到「全部月份」（2026-11-20）
- 問題：很多人的月份篩選一直停在 9 月、10 月（篩選條件會存在帳號裡），看不到新月份的案件。
- 做法：預設本來就是全部月份；這次再做一次性重設，每個人下次打開網站時，兩個列表的月份篩選都會清空回到全部月份（狀態、負責人篩選不動）。之後同仁自己選的月份仍會被記住。

## 2026-11-20 後台小幫手「每人用量」補欄位
- 每人用量原本只有提問／tokens／有幫助／沒幫助。新增：平均 tokens/題、今日用量、查不到、累了、最後提問時間。`assistantUsageReport` 的 accounts 每人多回 notFound／tired／last；前端 renderAssistant 彙整（今日＝days[0]）。
- 同日：前台小黃視窗「用量」每天只列前 5 人（accounts.slice(0,5)），改成全部列出。

## 2026-11-20 小黃依角色（部門）調整回答與提示
- 新增 `worker/src/assistant-role.ts`：`roleOf` 依「設定」表部門／組別判斷 設計部／企劃部／專案部（含呈鈺顧問）／管理者／測試員／其他；`roleLine` 產生角色提示，放在 system 的**未快取**區塊（與 todayLine 同段，不破壞 prompt cache）；只影響口吻與優先順序，案件可見範圍仍由 canViewCase 決定。
- 懸停泡泡（assistantTicker 的 tips）先顯示該角色專屬提示（ROLE_TIPS），再接通用 FEATURE_TIPS。
- 要改各角色重點：編輯 assistant-role.ts 的 GUIDE／ROLE_TIPS。測試：worker/test/assistant-role.test.ts。
- 同日（個人化）：小黃 system 未快取區塊再加「他本人目前的現況」（`personalLine`，來自 getMyToday：待回覆、3 天內到期、今天截稿、急件、今天新進，含案名）。要求用名字稱呼、問到「我的」直接用，沒被問不主動報數字。仍只用他看得到的案件。

## 2026-11-22 槍戰：選「位置」不再綁角色
- 選角畫面改成五個位置：重裝、輸出・突擊、輸出・狙擊、支援・補給、支援・治療（沿用原本五組技能，每組顯示位置名與技能組名，不再顯示角色名／頭像）。外觀（要穿哪個角色）獨立選：主選單多一列「外觀 ◀ ▶」，任何位置都能穿任何外觀；預設是登入帳號對應的角色，沒有就是透明人（localStorage emcFpsSkin）。
- 電腦也不再綁定：每台電腦隨機穿一個角色外觀（連線時由編號決定，各端一致）；連線 hi 訊息帶 sk（外觀）。陣亡後重選的畫面也改成位置。
- 連線等待室顯示位置；同一隊每個位置只能有一人，重複時不能開始並提示。單人遊戲不變（隊友電腦補滿其他位置）。

## 2026-11-22 槍戰：名字欄位改明顯
- 「我的名字」輸入框原本是底部灰色小字；改成位置卡與外觀下面、難度／部署上面的金色框卡片（標題「✎ 玩家名稱」、18px 大輸入框、金色邊），提示字說明目前顯示什麼。

## 2026-11-22 槍戰：站點機制放寬
- 控制點範圍 6.5→8.5；占領速度 4→9 每秒（每多一人 +5，原本 +4）：一個人約 11 秒占下（原約 25 秒）。
- 點上雙方都有人時：人數多的一方仍以半速占領（速度依人數差），人數一樣才僵持（原本一有敵人就全部暫停）。
- 沒人在點上時，占領進度衰退 3→1.5 每秒；占下後的得分進度 1.4→2 每秒（一個人守約 50 秒贏，原約 71 秒）。

## 2026-11-22 槍戰：站點提示音
- 新增 ptSounds()（每個玩家端各自偵測狀態變化，連線時也會響）：占領成功 我方＝上揚四音／敵方＝下滑四音（原本的語音、字幕改由這裡統一觸發，updPoint 不再重複播）；占領進度每 10% 一聲滴答（我方高音往上、敵方低沉警示）；兩隊同時在點上＝短促警報；自己踏上／離開站點各一聲輕提示。

## 2026-11-22 語音改用神經語音音檔（不再是瀏覽器機器聲）
- 用微軟 Edge 神經語音（zh-TW-HsiaoChenNeural，台灣腔女聲）把所有播報台詞生成 35 個 mp3（約 510 KB，24kHz 單聲道），放在 fps/voice/（槍戰、賽車、足球共用；賽車、足球以 ../fps/voice/ 讀取，fps/** 已在 Pages 部署路徑內）。生成工具 msedge-tts 只裝在暫存資料夾，不在專案裡；台詞文字有送到微軟服務。
- 三款遊戲的 say(text) 改為：依台詞查對照表播音檔（VOICE_FILES），沒有對應或播放失敗才退回 speechSynthesis；閒置時預載所有音檔；新語音會打斷上一句。「語音播報」開關照舊。
- 台詞：三／二／一、開戰／出發／開球、我方／敵方占領控制點、勝利／敗北／平手、你陣亡了／隊友陣亡、第二～五圈／最後一圈／完賽第一～八名、進球（我方得分）／對方進球、剩三十秒／十秒、延長賽、比賽結束（我方獲勝／對方獲勝／平手）、語音播報已開啟。要換聲音或改台詞，重跑生成腳本即可（腳本在對話暫存區，未入庫）。

## 2026-11-22 語音播報加量（槍戰、賽車）
- 新增 15 個神經語音音檔（fps/voice/：擊倒、雙殺～五殺、大招準備好了、你被復活了、血量過低、敵人正在占領站點、我方／敵方即將獲勝、剩一分鐘、領先、被超車了、獲得道具），三款遊戲的 VOICE_FILES 對照表同步。
- 槍戰：我方擊倒敵人「擊倒」，5 秒內連續擊倒「雙殺／三殺／四殺／五殺」；voiceWatch() 監看狀態：血量低於 30% 「血量過低」（回到 50% 以上才會再報）、大招滿「大招準備好了」、剩一分鐘／三十秒／十秒、任一方進度 ≥80% 「我方／敵方即將獲勝」、敵人占領進度 ≥30% 「敵人正在占領站點」；被 Leona 復活「你被復活了」。低優先語音 1.2 秒內不重複，不蓋掉倒數與占領播報。
- 賽車：拿到道具「獲得道具」；名次變成第一「領先」、被超過「被超車了」（4 秒冷卻）。足球只同步對照表（沒新增台詞）。
- 未實測：賽車的領先／被超車（模擬名次不好控制，邏輯在 updRanks）、槍戰的剩餘時間與敵人占點語音（只確認進度快贏了、擊殺、低血量、大招）。

## 2026-11-22 槍戰：Leona 大招充能加快、Amber 右鍵補血光束、拿掉 R 鍵大招
- Leona：每點治療的大招充能 0.3→0.75（治療越多越快，例如單次 100 治療 ≈ 75% 充能），另加被動充能每秒 1.2；說明文字同步。
- Amber：新增「補給光束」——按住滑鼠右鍵（手機：瞄準鈕切換）對準隊友持續補血，每秒 35 點（走 healTo，算治療數據、充大招、連線隊友也會收到），沒瞄準時補附近最殘血的隊友；選角畫面技能列多一列「右鍵」。
- 拿掉鍵盤 R 當大招的別名（原本 R 與 Q 都會放大招，說明裡沒寫；現在只有 Q，手機大招鈕不變）。

## 2026-11-22 【同仁】遠征隊新增客戶 Boss「預算只有三千的客戶」與作品集
- 第 3 波 Boss 不再固定是九頭蛇：每次開局會隨機出現一位客戶 Boss，還沒收藏過的優先出現。新增「預算只有三千的客戶」（血量 6 萬），有開場台詞與敗退台詞（「……那就照你們的版本吧。」）。
- 新 Boss 的招式（讀條都有預告與提示，可以用必殺應對）：「全部都要，但要簡約」（一次叫出裝甲加便條）、「預算只有三千」（4 秒讀條，用 Noise／Anna／Amber 的必殺打斷，否則全隊必殺能量被砍 60 並延長冷卻）、「凌晨三點：在嗎？」（全隊攻擊變慢，另有一人混亂，Leona 的重新對齊可清）、「明天一早要」（同交付防線的倒數爆發，用 Machi 擋）。
- 新增作品集：打贏一位客戶就收藏他的結案作品（九頭蛇《最後一版，真的》、客戶《三千元的品牌識別》），開局畫面與通關畫面都看得到；存在各自瀏覽器的 localStorage（expCollV1），沒有後端。
- 戰鬥核心（Core）新增 BOSS 表與 newGame(seed, bossKind)；用自動必殺模擬各 30 局，九頭蛇 30/30 通關，新客戶約 29/30、平均 190 秒。新客戶暫用「意見分身」的圖放大並加金色（之後要換圖，把 monsters/client.webp 放進去並改載入路徑即可）。
- 註：expedition/index.html 目前是直接編輯的單檔（repo 內找不到產生它的腳本），CLAUDE.md 裡「由部署腳本產生」的說明已過時。

## 2026-11-22 【同仁】遠征隊手機版改成全螢幕橫式
- 手機（觸控裝置、短邊 900 以下）進遊戲時自動要求全螢幕並鎖定橫式；版面改成整個畫面就是戰場：血條在上、五位角色卡在右下、協作條在左下、「準時交付」在卡片左邊，其餘選項收進左上角「選單」。
- iPhone Safari 沒有全螢幕功能，只套用橫式版面；直拿手機時會蓋住畫面提示「請把手機橫放」，並暫停戰鬥直到橫放。
- 提示文字在手機橫式只在需要即時反應時（Boss 讀條）才顯示在左側，避免擋住戰場。桌機版不受影響。

## 2026-11-22 【同仁】遠征隊手機直拿也能當橫式玩
- iPhone Safari 無法網頁全螢幕，改用跟槍戰、辦公室對戰相同的做法：手機直拿時把整個遊戲畫面轉 90 度鋪滿螢幕，實體橫放時自動回正；移除先前「請橫放」的擋板與暫停。版面用容器單位（cqw／cqh）依畫面大小置中縮放，兩種拿法都填滿。

## 2026-11-22 【同仁】遠征隊新增三個關卡（連假前一天、網路癱瘓日、咖啡機壞了）與選關畫面
- 開局改成選關：現在共 5 關，每關一位客戶 Boss，選關按鈕會顯示難度星數、是否已收藏作品、以及該關的特殊規則；通關或失敗後可以「選關」回到選單。
- 每關開場有一段劇情對話（結尾由系統廣播說明本關規則）。新三關：
  - 第三關《連假前一天》Boss「連假前的特急件」：【輪流休假】每 22 秒有一位同事（Machi 除外）休假 8 秒，休假時無法行動但也不會受傷；卡片會顯示「休假中」。
  - 第四關《網路癱瘓日》Boss「卡在 99% 的上傳」：【網路癱瘓】從第 2 波起所有人技能冷卻速度慢一半（必殺能量不受影響）。
  - 第五關《咖啡機壞了》Boss「開不完的晨會」：【咖啡機壞了】所有治療效果減半，但全隊必殺能量累積快 30%。
- 難度評估：用自動必殺各模擬 60 局，通關率九頭蛇 100%、客戶 97%、連假前一天 88%、網路癱瘓日 100%、咖啡機壞了 87%（自動模式沒有人為判斷，手動放必殺的實際通關率會更高）；各 Boss 血量依此調整，避免過難。
- 三位新 Boss 的圖由 Codex 的內建圖片生成，Chrome 去背後裁切（monsters/rush.webp、upload.webp、meeting.webp）；圖載入失敗時自動退回用意見分身加色，不影響遊玩。

## 2026-11-22 【同仁】遠征隊手機版：按鈕不再貼邊、不再互相遮擋
- 手機版的選單鈕、協作條、角色卡、準時交付、對話框與血條都往內縮約 14px，避開螢幕邊緣與圓角；血條左側讓出選單鈕位置。
- 劇情對話與選關畫面時不顯示協作條（原本會疊在對話框上）。

## 2026-11-22 【同仁】遠征隊劇情模式：五關串聯、結束動畫、二選一分支與第二章預告
- 開局畫面新增「劇情模式」（保留「自由選關」）：從第一關開始，五個關卡全部走完才算第一章完結；進度存在瀏覽器，下次可「繼續劇情」或「重新開始劇情」。
- 每關通關後：全員施放光束＋「第 N 關完成」橫幅 → 電影黑邊的結束動畫（角色立繪與逐句對白）→ 兩個選項。選項決定下一關去哪（每次從還沒打的關卡裡提供兩個；剩最後一關時兩個選項是不同的風格），並播放各自的銜接劇情。
- 選項帶有風格：正面迎戰＝下一關我方攻擊 +4%，穩紮穩打＝下一關我方生命 +5%（累積，上限 +16%／+20%）。四次選擇的風格決定結尾台詞（偏衝／偏穩／平衡）。
- 第五關結束後播放結尾對白，進入「第一章完，即將進入第二章」畫面：自動載入同資料夾的 chapter2.mp4 預告片（還沒放檔案時顯示「預告片製作中」），並顯示作品集、劇情總分與排行榜（劇情模式只在全破後送一次總分）。
- 新增影片腳本 video-pack-ch2/第二章預告_影片腳本.md（約 22 秒，格式同《最後一版》素材包：共用提示詞、角色描述、場景、分鏡表與提示詞範例）。做好的影片命名 chapter2.mp4 放進 expedition/ 即可。

## 2026-11-22 【同仁】遠征隊劇情動畫：對白框不再被黑邊遮住
- 結束動畫的電影黑邊原本蓋住對白框下半部；現在對白框與角色立繪都疊在黑邊上方，黑邊也縮小到 8%。

## 2026-11-22 【同仁】遠征隊淺色模式：選關與劇情選項的文字看得到了
- 選關按鈕與劇情二選一按鈕在淺色模式文字變成深色、底是深綠而看不見；改成固定深綠底、淺色字（同角色卡的做法），深淺模式都清楚。

## 2026-11-22 【同仁】遠征隊劇情選項改成「動作」
- 劇情模式的二選一不再寫「前往第幾關、規則」，只顯示玩家要做的動作（例如「正面談判：直接去把話說清楚」「先修網路：找出卡住的那條線」）和風格加成，下一關是什麼由劇情自然揭曉。

## 2026-11-22 【同仁】遠征隊：每關有自己的小怪中怪、劇情角色有表情與動作音效
- 第二～五關的小怪、前排中怪、後排中怪不再跟第一關重複，各關都有專屬造型與名稱：客戶（零錢小鬼／計算機裝甲／報價單分身）、連假（日曆頁小鬼／行李箱裝甲／旅遊傳單分身）、網路（網路線小蛇／路由器碉堡／彈出視窗分身）、晨會（咖啡杯小鬼／投影機重裝兵／會議記錄本幽靈）；第一關維持原本的怪。波次橫幅與提示文字會用各關的怪名。
- 劇情對白新增五位角色各 5 種表情立繪（開心、驚訝、生氣、疲憊、思考），依對白內容自動挑選，並配上對應動作（跳動、彈出、顫抖、下垂、歪頭）。
- 新增 9 個劇情音效（倒吸氣、歡呼、拍桌、嘆氣、嗯～、揮動風聲、牆壁裂開、腳步、選項確認）：表情自動配音，通關動畫、選項與結尾裂縫也有音效；音效開關關閉時不出聲，檔案載入失敗時略過。
- 所有新素材都用 Codex 生成（圖片綠幕生成後由我們去背、裁切，放在 expedition/monsters、story；音效由 Codex 用程式合成，存在 expedition/sfx）。

## 2026-11-22 【同仁】遠征隊：Boss 讀條改成連點畫面斷招、五位角色正面立繪全面換新
- Boss 讀條（回舊版、砍預算、倒數爆發）時，畫面會出現紅色脈動邊框與一顆大圓圈「瘋狂連點畫面！」，顯示已點次數與進度條；點畫面任何地方（角色卡與按鈕除外）都算一下，點滿就斷招：回舊版與砍預算 16 下、倒數爆發 30 下，讀條時間 4～5 秒。必殺打在讀條中的 Boss 身上等於加 8 下；自動模式會幫忙連點（約每秒 4.4 下）。畫面只用紅色柔和脈動，沒有白色閃光。
- 劇情對白與角色卡、職業介紹的正面立繪全部重新生成（Codex），取代舊素材：每位 6 張（平靜、開心、驚訝、生氣、疲憊、思考）。Anna 改成目前正式版（金棕色長捲髮、庫洛米髮夾、紅色露肩上衣與豹紋寬褲）；之前表情圖畫成舊版紅棕髮，已全數重做。其他四位也改依元宇宙最新的 HD 角色圖重畫。

## 2026-11-22 【同仁】遠征隊：劇情音效改溫和、角色卡頭像大小一致
- 劇情音效太大聲會嚇到人：9 個音效重新處理（削掉刺耳高頻、頭尾柔和淡入淡出、峰值降到約 -8 dB），播放音量再降到 50%。
- 角色卡與職業介紹的頭像改成固定高度裁切（原本依圖寬撐滿，Noise 的圖較窄所以頭像特別大），五位比例一致。

## 2026-11-22 影片場景參考圖
- 新增 video-pack-ch2/場景參考/：用瀏覽器從遊戲截下的 20 張場景圖（五樓辦公室 15 張：座位區、電梯口、茶水間、會議室、倉庫房間、全層俯瞰；遠征隊倉庫戰場 5 張），附 README 說明對應地點，供影片生成參考。

## 2026-11-22 遠征隊倉庫場景乾淨參考圖
- video-pack-ch2/場景參考/ 新增 9 張遠征隊戰鬥場景的乾淨圖（無角色、無介面，多角度）。遠征隊的 window.__game 多了除錯用的 gl3d（取得 3D 繪圖物件），僅供截圖，不影響遊戲。

## 2026-11-22 【同仁】遠征隊第二章預告片上線
- 第一章通關後的「即將進入第二章」畫面現在會播放預告片（約 22 秒）：優先用 WebM（chapter2.webm，約 2.6 MB），不支援的瀏覽器（例如部分 iPhone）改用 MP4（chapter2.mp4，約 2.1 MB）。影片上原本的簡體／錯字字幕（「全部保案」「即将开始」）已遮掉，重新壓上繁體中文：「五道需求，全部結案」「第一章　完」「第二章　即將開始」。

## 2026-11-22 【同仁】遠征隊：每一關有自己的背景音樂
- 新增三首 Suno 曲（轉成 AAC，iPhone 也能播）並依關卡分配：第三關《連假前一天》用 bgm-rush、第四關《網路癱瘓日》用 bgm-upload、第五關《咖啡機壞了》用 bgm-meeting；第一、二關仍用原本的主題曲。進關卡時自動換歌，從頭播放；音量與靜音設定沿用。
- 注意：使用者提供的 suno_d_5.m4a 與目前主題曲 bgm-expedition.m4a 是完全相同的檔案（位元組一致），所以第二關暫時共用主題曲，換成別首只要改程式裡的 TRACKS 表。

## 2026-11-22 【同仁】元宇宙：點太遠的道具會提示要走過去
- 撿道具、會議室遺落物需要在人物周圍才點得到；之前點太遠的道具毫無反應，不少人以為不能撿了。現在點到範圍外的道具，會跳出提示（例如「離太遠啦～走過去一點才撿得到，別偷懶！」），提示語有四種隨機輪替。
- 只改 `pixel-plaza/index.html` 的 `onPick`（找不到範圍內物件時，再檢查有沒有被範圍擋住的 drop／note）。

## 2026-11-22 【同仁】元宇宙：等級稱號、頭像外框、連續上線天數、道具每週輪替
- 左上玩家卡現在會顯示依等級變化的稱號（Lv.1「新來的撿東西員」到 Lv.25「本棟活化石」，共 7 階），頭像外框也隨等級換色（Lv.5、8、12、18 各一種）。
- 新增「連續上線 N 天」：每天上線就累計，斷一天歸零；連續 5 天頭像會發光，連續 10 天稱號前面加「全勤」。目前只存在自己的電腦（依帳號分開），其他同事暫時看不到。
- 道具改成每週輪替：前 12 款每週都會掉，其餘每週一換、輪出 10 款，全公司同一週掉的一樣；圖鑑仍顯示全部格子。這樣素材擴充到 50 款時，也不會一次全部出現。
- 修改檔案：`pixel-plaza/index.html`（`weekPool`、`LV_TITLES`、`streakTouch`、`.hp-av.fr1~fr4`）。

## 2026-11-22 【同仁】元宇宙：同事也看得到你的等級稱號與連續上線天數
- 滑過或點同事的人物時，名牌會多一行「Lv.N・稱號・連續 N 天」，名牌邊框顏色隨等級變化（連續 5 天會發光）。
- 做法：前端把等級與連續天數隨 `pixelOfficeUpdate` 送到後端（新欄位 `lv`、`streak`，有範圍檢查），再由 `pixelOfficeState` 回傳給所有人。等級變動或每小時會同步一次。
- **Worker 要先部署**（`cd worker && wrangler deploy`），舊版 Worker 收到這兩個欄位會被忽略，名牌就不會有等級行，不會出錯。
- 修改檔案：`worker/src/database-coordinator.ts`、`pixel-plaza/index.html`。

## 2026-11-22 【同仁】遠征隊：換關自動播音樂、最後一關通關直接播預告片
- 修正劇情模式進到下一關時背景音樂沒有自動播放（上一關結束時音樂被暫停，換歌後沒有解除暫停，音量一直是 0）。
- 最後一關魔王通關後不再要玩家點完一長串對白：勝利橫幅後直接全螢幕自動播放第二章預告片（右上角可「跳過」；瀏覽器擋自動播放時會出現播放鍵）；播完或跳過才顯示成績、作品集與排行榜，成績畫面有「重看預告片」。

## 2026-11-22 【同仁】遠征隊新增「新手教學」關卡（第一章之前）
- 開局畫面新增「新手教學」按鈕；第一次按「劇情模式」會先進教學，教完自動接第一章（教學完成後不會再強制，也可以隨時按「跳過教學」）。
- 一個關卡 7 課：Machi、Noise、Anna、Amber、Leona 各一課（角色自我介紹、被動／主動／必殺的用法與時機，再實際點卡片放必殺，卡片會亮金框提示）；第 6 課協作條與「準時交付」；第 7 課 Boss 讀條與連點斷招。
- 練習敵人是不會反擊的假人（含護甲假人、後排標靶與假魔王），所以不會失敗；教學中會刻意製造情境：Noise 破防裝甲、Anna 標記弱點、讓隊友陷入混亂再用 Leona 淨化，讓五格協作條自然集滿。
- 戰鬥核心新增 tutorial 模式與練習用敵人；關卡清單不會出現教學（STAGES 排除）。

## 2026-11-22 【同仁】新手教學改成五位同事各自一個小場景
- 前五課各用獨立場景：Noise、Anna、Amber 單獨一人對練習敵人（Noise 面對裝甲怪與假人、Anna 面對假人與後排標靶、Amber 面對一排假人）；輔助型的 Machi 帶 Noise 搭配（敵人會打人，示範嘲諷與護盾），Leona 帶 Anna 搭配（Anna 先被打到低血量，示範治療與淨化混亂）。換場景時有黑幕轉場，場上與下方卡片只會出現該場景的同事。
- 第 6、7 課回到五人同場：協作條與準時交付、Boss 讀條連點斷招。教學中隊友血量不會低於 30%，不會倒下。

## 2026-11-22 【同仁】新手教學補上上方按鈕與下方團隊協作條的講解
- 新增第 8 課「上方按鈕」：說明自動必殺、速度、暫停、音效、音樂，並請玩家實際點「速度」與「自動必殺」（按鈕會閃金框；手機會自動展開選單）。教學結束會把速度與自動必殺還原成預設。
- 第 6 課協作條改成會把畫面下方的「團隊協作條」框起來講解，並說明五格各由誰點亮（保護＝Machi 必殺、破防＝Noise 主動技、弱點擊破＝Anna 必殺打中標記、範圍控制＝Amber 必殺、淨化＝Leona 必殺清除混亂）。教學總課數改為 8 課。

## 2026-11-22 【同仁】新手教學加入手機操作說明
- 手機（觸控裝置）進教學時，開場會多一段「手機操作說明」：用手指點卡片放必殺、直拿手機自動轉橫式（也可橫放）、左上角「選單」展開速度／自動必殺／暫停／聲音、Boss 讀條用手指連點。電腦版改為說明鍵盤快捷鍵（1～5 對應卡片、空白鍵準時交付）與滑鼠連點。
- 提示文字依裝置調整（手機不再出現「按鍵盤」「空白鍵」）；第 8 課在手機會先請玩家點一下「選單」展開按鈕（選單鈕會閃金框），再練習速度與自動必殺。

## 2026-11-22 【同仁】元宇宙：圖鑑擴充到 100 款、全部換成新畫的圖
- 「地上的驚喜」與「會議室遺落物」各擴充到 50 款，所有圖示重新繪製（顏色多樣、黑色粗描邊），並換掉跟辦公室無關的道具（金幣、幸運草、魔術方塊、披薩等），新增員工證、悠遊卡、行動電源、空拍機、手持相機、洗地機、木地板板材、可樂果、堅果、雷射筆、簡報翻頁筆等。
- 舊款的編號不變，所以既有的圖鑑收集進度不會錯位（但被換掉的那幾款，原本收集到的會變成新道具）。道具掉落仍依「每週輪替」規則，不會一次全出現。
- 圖放在 `pixel-plaza/dex/floor/`（f01～f50）與 `pixel-plaza/dex/meeting/`（m01～m50），128×128 透明 PNG；程式在 `pixel-plaza/index.html` 的 `DEX_FLOOR`／`DEX_MEET`。之後新增款式只能接在最後面。

## 2026-11-22 元宇宙圖鑑圖片：修正道具左右有其他道具的裁切殘邊
- 原本從素材表切單張時每格多留邊距，會把相鄰道具的邊緣一起切進來；改成整張標記連通區域、只保留屬於該格的道具，其他像素清成透明後重切 100 張。檔名與編號不變，只換 `pixel-plaza/dex/` 底下的圖。

## 2026-11-22 【同仁】辦公室槍戰新增「單人模式」職業關卡，選單改成分頁
- 主選單上方新增分頁按鈕：「單人模式」（預設）、「5V5 對戰」、「連線對戰」；原本的 5v5 與連線對戰功能不變，只是改成分頁切換（連線對戰分頁會展開房間面板）。
- 單人模式依選的職業進入對應關卡，怪物是近身攻擊的小怪（用遠征隊的怪物圖，有小怪／快腿怪／大怪三種）：
  - 重裝：帶兩位只補血不攻擊的支援（Amber、Leona），沿著一條往前衝的道路前進；三道關卡各有一波迎面而來的怪物，擊退後關卡才會打開，抵達終點線過關。
  - 突襲：怪物從四面八方朝你走來，擊倒 50 隻過關。
  - 狙擊：站在定點不能移動，開狙擊鏡擊倒 50 隻怪物過關。
  - 補給、治療：護送一位重裝隊友沿著道路走到終點（對他射擊／牽補血線替他回血），他倒下就失敗。
- 過關或失敗會顯示結果畫面（再玩一次／選其他職業）。難度選項（簡單／普通／困難）會調整怪物血量與傷害。道路選在地圖上唯一一條兩側沒有隔間的直路（z=-18～-17）。

## 2026-11-22 元宇宙圖鑑：「3M 貼紙」換成「彩色標籤貼」
- 3M 貼紙和便利貼都是黃色方塊，看起來太像；改畫成一疊粉、藍、橘、紫的彩色標籤貼，名稱與說明同步更新。地上第 46 款、會議室第 41 款（共用同一張圖）；編號不變。

## 2026-11-22 【同仁】槍戰單人模式：重裝新機制「推進力」、手機操作調整
- 重裝關改為「推進防線」：往前衝進怪物群會累積「推進力」（畫面上方有條），推進力越高，受到的傷害最多減半、移速加快、兩位支援的補血加倍；停下來或後退推進力會掉，停太久（約 7 秒）怪物會增援。靠近重裝 7 公尺內的怪物都會被他吸住。三道關卡的怪物擊退後關卡才會打開。目的是訓練重裝主動往前頂、承受火力。
- 單人模式新增操作提示卡（開局顯示約 8 秒）：電腦顯示按鍵、手機顯示觸控說明，依職業不同。
- 手機版：單人模式顯示「射擊」按鈕；狙擊關不能移動，所以隱藏搖桿、跳與技能一；右下瞄準鈕依職業改名（重裝＝吸收盾、狙擊＝狙擊鏡、治療＝攻擊線）；上方關卡資訊在手機縮小。

## 2026-11-22 【同仁】槍戰狙擊關改到視野開闊的長走道
- 狙擊關原本站在隔間林立的場中，視線常被擋住。改成站在地圖上另一條兩側沒有隔間的長走道（z=17～18）一端，整條走道 50 多公尺都看得到，怪物沿著走道朝你走來，方便瞄準。

## 2026-11-22 【同仁】槍戰狙擊關改站到場地中央高柱頂，隔板不再擋視線
- 狙擊關改成站在場地正中央那根 4 公尺高的方柱頂（隔板只有 1.7 公尺），居高臨下越過所有隔板，視野從原本接近 0 變成約八成的場地都看得到；怪物從四面八方朝柱腳走來，靠近柱腳會打你，所以要在它們靠近前解決。仍然不能移動，右鍵開狙擊鏡。柱頂有黃色標記。
- 取代前一版「站在長走道一端」的做法（走道兩側的隔板還是擋視線）。

## 2026-11-22 【同仁】槍戰單人模式：重裝改成營救隊友、補給／治療改到開闊空地
- 重裝關改成「營救隊友」：兩位隊友變成電腦操控的輸出（Noise、Anna，會自己開槍），怪物從四面八方衝向他們。隊友血量歸零不會馬上陣亡，而是倒地 12 秒（頭上有倒數與紅圈，上方顯示距離）；重裝要衝過去、靠近他停留 1.6 秒才能救起來（回 60% 血、短暫無敵），超過時間沒救就陣亡、任務失敗。靠近重裝 6 公尺內的怪物都會被他吸住；Q 震地、Shift 衝鋒是救人的好幫手。擊退三波怪物（12／18／24 隻）過關。取代前一版的「推進力」機制。
- 補給與治療關改到地圖西北角一塊 13×10 公尺、完全沒有隔板的空地：重裝隊友沿著蛇行路線走到終點，怪物從空地四面八方出現，視野一目了然。

## 2026-11-22 【同仁】槍戰單人模式：擊殺語音不再連喊、狙擊關改低平台＋怪物遊走
- 單人模式不再播「雙殺／三殺／…／五殺」連殺語音（怪物一隻接一隻倒下會一直喊很吵）；5V5 與連線對戰的連殺語音不變。
- 狙擊關：站在西北角空地一側 2 公尺高的平台（原本 4 公尺柱頂的一半，空地內沒有隔板所以不用站太高）。怪物從空地東側出現，先在空地上左右遊走 14～24 秒才朝平台衝過來，數量也調少（同時最多 5 隻），給你更多時間瞄準。擊倒 50 隻過關。

## 2026-11-22 【同仁】槍戰狙擊關改成圓形活動範圍＋小平台＋遠方來怪
- 狙擊關不再鎖定不能動：地圖西北角有一塊完全沒有隔板的圓形空地（半徑 6 公尺，地上有橘色圓圈），圓圈內可以自由走動、跳躍、攻擊（走到圈外會被拉回）；北側有一座小平台（階梯 0.5、1.0 公尺，台面 1.5 公尺，台面有黃色標記），爬上去視野更好。
- 怪物從很遠的東邊長走道（約 25～30 公尺外）慢慢走過來，進入空地後先左右遊走 12～20 秒，才衝向你，給你充足時間瞄準；同時最多 5 隻，擊倒 50 隻過關。手機版也能用搖桿移動與跳躍。

## 2026-11-22 【同仁】槍戰狙擊鏡改成右鍵按一下開、再按一下關
- Anna（狙擊）的狙擊鏡原本要按住右鍵才開，現在改成右鍵點一下開鏡、再點一下關鏡（手機的瞄準鈕本來就是點一下切換）；其他角色的右鍵不變。

## 2026-11-22 【同仁】槍戰單人模式：補給／治療改成「推桌子」三階段、重裝改成「堅守反彈」打大魔王
- 補給、治療關：重裝隊友在西北角空地把一張辦公桌往前推，分三個階段（出現 12／18／24 隻怪物）。每階段先出一波怪，要幫他清怪、對他射擊（補給）或牽補血線（治療）補血；清完怪、他推到該階段終點才算完成，三階段完成過關。重裝倒下就失敗。
- 重裝關改成「堅守反彈」：你站在空地中央，Amber 與 Leona 圍著你繞圈一直補血，所有怪物只會打你。怪物會隨時間越打越快（狂怒最高 ×3.5 攻速），而且打得越快，反彈給牠們的傷害越痛（反彈倍率 ×1～×9.8，畫面上方顯示）。撐過兩波，打倒第三波的大魔王（血量 9000、用遠征隊九頭蛇圖）過關。取代前一版「營救隊友」。
- 修正重裝隊友在怪物剛好站在 3～3.2 公尺處時不攻擊也不前進的卡死。

## 2026-11-22 【同仁】槍戰狙擊關怪物改成兩道來
- 怪物從兩個方向走來：東邊那條長走道，以及南邊另一條直道（兩條都有直線視野通到圓形空地）；進空地後一樣先左右遊走再衝向你。同時最多 8 隻，出怪間隔縮短，擊倒 50 隻過關。

## 2026-11-22 【同仁】槍戰狙擊關：明顯提示「按右鍵開狙擊鏡」
- 狙擊關開局畫面中央會出現會閃動的橘框提示「按一下滑鼠右鍵開啟狙擊鏡（再按一下右鍵關閉）」，手機則提示「點右下 ◎ 狙擊鏡」並讓該按鈕閃動；第一次開鏡後提示消失，之後如果超過 25 秒沒用狙擊鏡會再提醒。

## 2026-11-22 【同仁】槍戰補給／治療關：蜿蜒走道＋三道閘門，一場約 2.5～3 分鐘
- 西北角空地用矮牆砌成三排蛇行走道（走道寬 3.6 公尺、牆高 1.3 公尺，站著還看得到全場），出口接長走道，全程約 64 公尺。重裝隊友推著辦公桌，速度放慢（約 0.75 公尺／秒），沿途地上有綠色箭頭導引。
- 三道明顯的紅色閘門（有立柱與「第一／二／三道閘門」招牌）：每道閘門前會湧出一波怪物（20／28／38 隻，怪物從走道前方、偶爾從後方出現，後面兩道還會出大怪）；清完怪、重裝推到閘門前，閘門才打開（立柱變綠）；第三道是終點，通過即過關。重裝血量歸零就失敗。
- 腳本模擬（只補一點血、不攻擊）約 156 秒通關，重裝血量最低掉到約六成。

## 2026-11-22 【同仁】槍戰補給／治療關：怪物沿走道擋住辦公桌、數量依推進距離平均出現
- 修正怪物卡在牆壁外面：怪物現在沿著走道路線走向重裝（會繞過轉角），不再隔著牆往重裝方向硬撞或隔牆攻擊；模擬中沒有任何怪物卡住超過 0.1 秒。
- 怪物出現方式改成依推進距離平均放出：每道閘門的那一波怪物，隨重裝往閘門前進的距離（加上時間）一路放出，從階段開始一直到推到閘門前都會持續有怪擋在辦公桌前面，不再一開始全擠出來；同時最多 9 隻，從前方出現為主、少數從後方。
- 全程約 3 分鐘（模擬約 179 秒）。
- 同日：小黃用量的每日列表改為由舊排到今天（前台視窗與後台「每日用量」；資料仍以今天為 days[0]，只反轉顯示）。

## 2026-11-23 【同仁】小幫手招呼語分清楚「你設計的」與「你提出的」
- 早上招呼語的「3 天內截稿」原本把你設計的案子和你提出（專案負責人）的案子混在一起算，數字比手上要做的多。現在分開說：「你設計的 N 案 3 天內截稿」只算還在製作的，「你提出的 M 案 3 天內交稿」另外列。

## 2026-11-23 【同仁】小幫手也會提醒「修改中」案件的截稿
- 設計師負責的案件進入修改中後，小幫手會依最新一輪修改的預計收到日，在當天或 3 天內提醒（以前拿原本早已過去的結束日算，所以不會提醒）。

## 2026-11-23 小幫手角色換成小劉
- 右下角小幫手由小黃換成小劉（金馬話題上任），小黃設定與頭像封存在 assistant-characters/，可依 json 說明召回。

## 2026-11-23 小劉人設改用代稱
- 小劉只是代稱，不提真實人名。開場白與人設的代班理由：剛拿下金馬最佳男主角、還沒進組的空檔來代班。

## 2026-11-23 【同仁】項目細節可以分開填各項件數
- 一個案件裡有不同成品時（例如 5 件裡 4 張廣告素材、1 支影音包框），設計師在項目細節選單勾兩項以上，每項旁會出現「件數」下拉，加總自動維持案件總數量，分數也會照各項件數計算。
- 如果每個項目都做了全部件數（例如印刷的前置設計＋輸出完稿各做 37 件），勾選單下方的「每個項目都做了全部」，分數就是件數×各項權重加總。
- 舊案件的分數不會被改動，只有重新編輯項目細節並存檔才會套用新算法。

## 2026-11-23 【同仁】填單不用再選設計種類，也不用因平面／影音拆單
- 填寫新需求時拿掉「設計種類」欄位：系統依設計負責人的組別自動決定（平面組＝平面、影音組＝影音），後台仍照常記錄；原本放設計種類的位置現在是「階段」。
- 一個案件裡同時有平面、影音內容時，不需要再拆開填單，填專案數量即可（項目細節可以分開填各項件數）。
- 新專案依輪替指定負責人時，會出現「輪替組別」（平面／影音）讓你選。
- 項目細節選單新增「看教學影片」連結。

## 2026-11-23 【同仁】小幫手遇到想看教學影片會直接給按鈕
- 同仁問小幫手要教學影片時，他會直接給「教學影片」按鈕，按一下就開啟影片（目前有「分開填各項件數」這支），不用再自己找連結。

## 2026-11-23 【同仁】小幫手回答裡的案號可以直接點
- 小幫手列出的案件編號現在是可點的連結，點了會收起對話視窗並跳到看板上那張案件卡片（卡片會閃一下綠框）；找不到卡片時改開案件詳情。
- 同時修正小幫手對話視窗往下滑時，內容偶爾被捲回最底或最上的問題。

## 2026-11-23 小幫手新增「小舒」，與小劉隨機出現
- 新增角色小舒（金馬最佳導演空檔來代班，只用代稱、不提真實人名）。每個瀏覽分頁開啟時隨機抽小劉或小舒，同一分頁之後都是同一位；前台把角色 id 帶給後端，後端用對應名字與人設回答。
- 角色清單在 worker/src/assistant-character.ts 的 ASSISTANT_CHARACTERS 與 site.js 的 ASSISTANT_CHARACTERS，新增或下架角色兩邊同步改。頭像 assets/xiaoshu.webp。

## 2026-11-24 小幫手角色小蘇更名為小舒
- 角色代稱由「小蘇」改為「小舒」（名字打錯），頭像檔改為 assets/xiaoshu.webp，角色 id 改為 xiaoshu-2026-11。

## 2026-11-24 小幫手輪值名單擴充：小黃回鍋、加入四隻辦公室寵物
- 小黃回鍋，之後固定在設計部輪值支援；辦公室裡的兩隻貓、兩隻狗（小花、小麥、小棕、小雪）也加入輪值，頭像是重新生成的大頭照。
- 每個瀏覽分頁開啟時，從小黃、小劉、小舒與四隻寵物中隨機抽一位，同一分頁中途不會換人；寵物會用可愛口吻回答，但內容照樣正經。

## 2026-11-24 寵物輪值改用牠們的正式名字
- 四隻寵物的代稱改成大家投票取的名字：坂本龍喵（五樓三花貓）、咪咪喵（四樓米貓）、腸汪（四樓長耳小狗）、北泡泡（五樓薩摩耶）。

## 2026-11-24 小幫手角色每次重新整理都重抽
- 以前同一個瀏覽分頁會一直是同一位，重新整理也不換；現在每次開啟或重新整理頁面都會重新隨機抽一位（七位輪替）。

## 元宇宙：茶水間零食「疊層」立體樣品（2026-11-24）
- 試做：茶水間的快快乖零食包改用精靈疊層（44 層薄片疊成有厚度的包裝袋，轉鏡頭看得到側面），其他零食維持原樣，方便比較。四視角圖由原本的像素圖縮出（側面與頂面是我補的簡化外形）。

## 元宇宙：疊層零食樣品加厚、提高解析度（2026-11-24）
- 快快乖疊層樣品改成 80 層、每層 56×22 px（原本 44 層 30×9），包裝袋中段更鼓、兩端是薄的封口；每層只放一片平面。

## 2026-11-24 小幫手：四隻寵物頭像也會眨眼、講話時嘴巴會動
- 之前寵物頭像是靜態的（still:true），現在移除，並替每隻量好眼皮與嘴巴位置（site.js 的 ASSISTANT_CHARACTERS 裡各寵物的 vars）：坂本龍喵、咪咪喵、腸汪、北泡泡。
- 做法與三位人物相同：眼皮顏色對應毛色，講話時嘴巴開合。已用強制閉眼的測試頁目視對位。

## 2026-11-24 小幫手：頁面開著時會自己翻轉換人
- 右下角小幫手頭像不動時，每 20～40 分鐘會翻轉一下換成另一位（七位輪替，不會抽到同一位），不會太頻繁。
- 聊天視窗開著、思考中、已經跟他聊過、介紹氣泡顯示中、分頁在背景時都不換，改 2 分鐘後再試，避免聊到一半換人。
- 程式在 site.js 的 swapCharacter，翻轉動畫在 site.css（as-flip-out／as-flip-in）。

## 2026-11-24 lens-shop（shop.emc-art.com）讀取速度優化
- 團購清單與商品資料的邊緣快取延長（10→30 秒、30→60 秒），團購清單資料本身也改成邊緣快取 15 秒，寫入時清除。
- 已登入使用者讀「團購清單」也能直接吃快取（只驗簽章取 Email 判斷「我的團購」，不查資料庫）。
- 開啟 Smart Placement（Worker 靠近資料庫）。取捨：不同地區節點最多 15～60 秒後才看到變更。

## 2026-11-24 結束團購後卡牌沒進歷史：修正快取舊資料
- 原因：團購清單在單一執行個體裡記了 5 秒，結束團購後別的執行個體仍拿舊清單重算、又把「進行中」存回快取，卡牌因此留在進行中。
- 修正：（兩個系統）團購清單不再用單一執行個體記憶，只用邊緣快取（寫入即整區清除）；所有寫入類請求改成「先清完快取才回應」。

## 2026-11-24 已截止／已結單的團購自動歸到「已結束的團購」
團購選擇頁與管理後台原本只把「手動按結束」的團購放進歷史；現在截止時間到或已結單的也一律歸入「已結束的團購」。（shop.emc-art.com 與隱眼團購兩邊）

## 2026-11-24 隱眼團購平台：移除即時聊天室與商品評論
前台、後台、後端 API、雲端與本機資料表（chat／chat_presence、評論資料、聊天圖片）全部清除；詳見 lens-group-buy/MAINTENANCE.md。

## 2026-11-24 隱眼團購平台：配送地點上限 4→20、填寫單 215→500 列
匯出 Excel 時自動複製填寫單到第 20 張、單張自動補到 500 列；詳見 lens-group-buy/MAINTENANCE.md。

## 2026-11-24 隱眼團購平台：改成密碼進團（lens-group-buy，非本站）
隱眼團購平台入口改為輸入「進團密碼」直接進團，團主可用「團主管理密碼」進後台；下單只需姓名，Email、地址選填；移除信箱登入。密碼由管理者建團時設定、可隨時修改。細節見 lens-group-buy/MAINTENANCE.md。

## 【同仁】元宇宙：電梯門口與投影牆上方的閃動修好了（2026-11-25）
- 四、五樓電梯門口與投影牆上緣，走動或轉鏡頭時會出現疊影、閃動。原因是幾個面剛好疊在同一個平面，投影畫面也高出牆頂一點。
- 已把電梯門貼圖、樓層燈、門檻略為往前拉開，投影牆收邊略抬高，投影畫面縮到牆內。

## 【同仁】短網址可以搜尋了（2026-11-25）
- 「短網址列表」標題旁多了搜尋框，可以用名稱、短碼（或整串短網址）、原始網址、專案、建立者來找；用空格分開多個關鍵字會同時比對，也能搭配專案篩選。
- 搜尋時批次建立的連結會一筆一筆列出；「刪除選取」只會刪畫面上看得到、有打勾的。

## 2026-11-25 小幫手：許願一定會寫進問題回報
- 問題：同仁許願（短網址加搜尋），小幫手回覆「已經記下來回報給管理者」，但實際沒有呼叫記錄工具，什麼都沒寫進系統。
- 修正：提示詞要求許願／建議也要記錄；程式再加一道保險，只要提問是許願、或回覆聲稱已回報而這輪沒記錄，就由後端補記到「問題回報」與待補清單（worker/src/assistant.ts）。許願的標題為「小幫手轉達許願」。
- 之前那一筆不會自動補上，需要手動在問題回報新增。

## 2026-11-25 問題回報：左側選單紅點提醒
- 管理者有「回報中」且還沒打開看過的問題回報時，左側「問題」選單右上會亮紅點，滑鼠移上去顯示筆數；打開問題回報頁就熄掉。小幫手轉達的許願也算在內。
- 沿用原本每 3 分鐘的背景檢查（site.js 的 checkIssueNotify／updateIssueDot，樣式 site.css 的 rail-dot）。看過的紀錄存在各瀏覽器，換電腦會再亮一次。

## 2026-11-25　安裝 Blender 與 Blender MCP，Machi 3D 人物樣品
- 本機（iMac M3）用 Homebrew 安裝 Blender 5.3.0 與 uv；Blender MCP（PyPI mcp-for-blender）附加元件已裝並啟用，Claude Code 以本專案 local scope 登錄 blender（DISABLE_TELEMETRY=true、BLENDER_MCP_SAFE_MODE=1）。使用時要開著 Blender，MCP 工具需新開對話才出現。
- models/machi/build_machi.py：用腳本在背景建出 Machi Q 版 3D 人物（參考 pixel-plaza/sprites-hd/Machi.png），輸出 models/machi/machi.glb（約 625 KB、3.4 萬面）與對照圖 preview.png。重建：blender --background --factory-startup --python models/machi/build_machi.py -- 預覽圖資料夾
- 目前只是靜態樣品：沒有骨架與走路動畫，尚未放進元宇宙。GLB 不含黑色外框（放進元宇宙時用 three.js 加）。

## 2026-11-25　Machi 3D 人物第二版：比例、臉型五官、肩寬
- models/machi/build_machi.py 整個改寫：身體、臉、頭髮改為照原圖正面與側面逐段量出的輪廓放樣；臉寬與肩寬縮窄。
- 五官直接取自 expedition/story/Machi_neutral.webp（高解析正面圖）；頭髮顏色與髮際線由該圖加 12 角度圖投影成貼圖（hair 材質為 alpha MASK、雙面）。改這兩張參考圖要重跑腳本。
- 產出 machi.glb 約 2.1 MB、5.7 萬面（比第一版重，放進元宇宙前要減面與縮貼圖）。已知瑕疵：太陽穴附近正面與側面貼圖交界有接縫，側面髮尾尖角比原圖少。

## 2026-11-25　Machi 3D 人物第三版：45 度外型與鞋子
- 金色瀏海改成獨立一層（bang，正面圖投影加側面髮束），斜角時是連續的一條；髮殼下緣前方往後收、側後髮尾加尖角，臉頰與眼窩輪廓微調，帽子收小。
- 鞋子重做：薄鞋底、圓鞋頭、腳尖外八 15 度、交叉鞋帶，腳和鞋對齊，解決像左右腳穿反的問題。
- 對照圖多一張 models/machi/preview-45.png（30／60／300／330 度）；用環境變數 MACHI_VIEWS 指定渲染角度。
- 髮殼是 alpha MASK：之後在 three.js 加外框時，髮殼的外框材質要套同一張透明遮罩，否則臉會被黑色蓋住。
- 原圖 300／330 度把小雞畫在另一側肩膀，模型固定放在角色右肩。GLB 約 3.7 MB、8.2 萬面，放進元宇宙前要減面縮貼圖。

## 2026-11-25　元宇宙放一個站著的 3D Machi（試看樣品）
- models/machi/build_machi.py 加輕量模式（環境變數 MACHI_LITE=1）：面數減到約 2 萬、貼圖縮一半並存 WebP，輸出 pixel-plaza/assets/machi3d/machi.glb（437 KB；原版約 3.7 MB、8.2 萬面）。
- pixel-plaza/index.html 的 machi3dSample()：模型站在 Machi 座位附近，正面停 4 秒再轉一圈；用不受光材質、加黑色外框與腳下陰影，素色部分合併成一個網格（共 7 次繪製）。
- 只有 Machi 登入（或網址加 ?m3d=1）看得到，內嵌小視窗不載入；不加碰撞（避免各人的隨機道具位置不同）。沒有走路動作，原本的 2D 人物照舊。

## 2026-11-25　【同仁】元宇宙的 Machi 變成立體人物了
- 元宇宙裡的 Machi 改成 3D 模型：走路、按住 Shift 跑步、坐下辦公都有動作，轉身時可以看到各個角度，黑色輪廓線加粗。其他同仁的人物維持原樣。
- 取代前一版站著轉圈的試看樣品；模型依手腳拆開（約 430 KB），載入失敗時自動用原本的 2D 人物。若之後在角色工坊發佈新造型，也會改回 2D 顯示新造型。

## 2026-11-25　【同仁】元宇宙四隻寵物變成立體的了
- 三花貓、虎斑貓、臘腸狗、薩摩耶改成立體模型：走路、奔跑、坐下、趴著、睡覺、吃飯、理毛、搖尾巴、翻肚都有動作，轉身可以看到各個角度。互動方式和以前一樣。

## 2026-11-25　Machi 近看時頭髮旁的黑色虛線
- 原因是髮絲透明邊緣的描邊被切成碎段；改成只用不透明的面做實心描邊。

## 2026-11-25　【同仁】元宇宙四隻寵物外型精修
- 三花貓、虎斑貓、臘腸狗、薩摩耶的立體模型重做：身形照原本的插圖比例，花紋、眼睛、口鼻直接使用原圖，項圈鈴鐺、串珠、垂耳、蓬鬆的胸毛與捲尾巴也補齊。動作和互動方式不變。

## 2026-11-25　【同仁】元宇宙人物和貓咪的黑色輪廓線加粗
- 兩隻貓和所有人物的輪廓線加粗，和兩隻狗一致。

## 2026-11-25　【同仁】元宇宙寵物外框跑版與貓咪側臉修正
- 修正兩隻狗從側面看時黑色輪廓線偏到一邊的問題；兩隻貓的側臉補上隆起的口鼻。

## 2026-11-25　【同仁】元宇宙貓咪嘴巴改圓
- 兩隻貓側臉原本太尖，改成兩團圓圓的嘴邊肉，加上彎彎的嘴線。

## 2026-11-25　【同仁】元宇宙貓咪眼距調開、寵物睡覺會閉眼
- 兩隻貓的眼睛間距拉開一點；寵物趴著睡（頭上出現 zzZ）時四隻都會閉上眼睛。

## 2026-11-25　【同仁】元宇宙兩隻貓咪變胖胖毛茸茸了
- 體型改成圓滾滾、短短腿、大頭小耳朵，臉頰和尾巴更蓬；鼻子嘴巴改成立體的小圓鼻加兩團圓嘴邊肉。

## 2026-11-25　【同仁】元宇宙貓咪還原原本比例
- 胖胖版的貓比例跑掉，已還原成照原圖比例的版本。

## 2026-11-25　【同仁】元宇宙寵物睡覺時身上出現第二張臉的問題修正
- 薩摩耶趴下睡覺時身上不再印著一張臉；三花貓胸口多出來的鈴鐺也一起清掉。

## 2026-11-25　3D 角色展示間與貓咪圓臉試作
- 新增 `pixel-plaza/viewer.html`：五個 3D 角色集中檢視與打磨用，和遊戲共用同一份模型程式。
- 貓咪圓臉（臉部輪廓改成一個完整圓弧）、側面嘴巴收回、眼睛略縮小，先放在 `pets3d-draft.js` 試作，遊戲內尚未套用。

## 2026-11-25　貓咪依白膜三視圖重做（試作版）
- 兩隻貓的頭、身體、腳、尾巴、耳朵與五官位置改照白膜三視圖量測值重建，花紋沿用原圖。目前只在 3D 展示間的試作版看得到，遊戲內尚未套用。

## 2026-11-25　貓咪試作版：鼻嘴、耳朵、坐姿修正
- 拿掉兩顆圓球嘴巴，嘴邊隆起直接雕在頭上，加立體小鼻子與 ω 嘴線；耳朵改成前凹、尖端圓；頭頂與胸口的小凸點移除。
- 坐下時頭往前坐到胸口上方。展示間的白膜模式保留眼睛與嘴線並收起黑外框，方便跟參考圖比對。仍只在試作版。

## 2026-11-25　貓咪試作版：臉改用原圖比例與五官
- 依使用者提供的頭部比例尺，鼻子、嘴巴、鬍鬚改直接用原圖並對位；側臉做出眼窩與鼻頭起伏。
- 修好四樓虎斑貓貼圖的鼻嘴被抹糊（線上版同時受惠），兩隻貓側臉的霧斑清掉。

## 2026-11-25　貓咪試作版：側臉輪廓調整
- 額頭往後收，嘴邊、鼻頭、下巴往前做出圓弧；正面不變。

## 2026-11-25　貓咪試作版：側臉照黑線比例尺、去腳上黑線、坐姿頭往前
- 側面頭型改用使用者提供的黑線比例尺逐點量出；只在偏側面時畫出笑嘴。
- 眼睛改為從正前方貼上（正面維持正圓），並做成略朝外的平面，側面不變形。
- 腿腳上的黑色描線清掉；坐下時頭往前移；鈴鐺改自己描邊，不再出現懸空黑環。虎斑貓背上的珠子殘影清掉。

## 2026-11-25　貓咪試作版：側面眼睛不再凹陷
- 拿掉眼睛周圍的凹坑，臉頰改成平緩收邊。
- 偏側面時改顯示貼在臉側的完整眼睛（位置照黑線比例尺）；正面眼睛不變。眼睛底下的貼圖改補毛色，側面不再有白霧。

## 2026-11-25　貓咪試作版：眼睛固定、去臉頰弧線、坐姿頭位置
- 眼睛改為固定在臉上的微凸鏡片，底下臉面壓成同一斜面：側面不再有摺痕，旋轉時不再切換或跑位。
- 拿掉側面臉頰的弧線。坐下時頭往前的幅度減半。

## 2026-11-25　貓咪試作版：眼睛鼓出、不挖眼窩
- 臉面不再往後壓，眼睛貼著頭的表面並向外鼓起；貼片加大一圈，外緣直接接原圖眼眶，周圍灰影消失。

## 2026-11-25　貓咪試作版：眼睛貼齊臉面
- 上一版眼睛中央鼓出太多，斜側面像凸出一顆球；改成只比臉面高一點點。

## 2026-11-25　3D 展示間：無名小貓「生成版」（試作）
- 外型改用圖生 3D（Hugging Face 公開空間 tencent/Hunyuan3D-2mv，匿名免費額度）由白膜四視角生成，減面到 4 萬、輸出 pixel-plaza/assets/pets3d-gen/cat.glb。
- 花紋用原圖三視圖依特徵點扭曲對位後投影（models/pets/gen_cat_texture.py），展示頁多一顆「生成版」按鈕。只有站姿、不會動，遊戲沒有更動。

## 2026-11-25　3D 展示間：生成版小貓加上動作（試作）
- 在生成的模型裡裝骨架（頭、尾巴、四條腿），沿用原本寵物的走、跑、坐、趴、睡、吃、理毛、搖尾、翻肚動作；閉眼與眨眼用貼圖處理。遊戲沒有更動。

## 2026-11-25　兩隻辦公室貓換成生成版模型
- 虎斑貓比照無名小貓：圖生 3D 外型（清掉生成出來的鬍鬚細管與身側薄片、補平臉頰小洞）、原圖三視圖上色、裝骨架與全部動作；眼睛略往外放讓斜側面看得清楚。
- 遊戲裡兩隻貓改用 `pets3d-gen.js`（大小對齊舊版），狗不變；展示間預設顯示現行版本，舊版可切換比較。

## 2026-11-25　【同仁】兩隻辦公室貓換新造型
- 五樓和四樓的小貓換上更立體的新模樣，走路、坐下、趴睡、吃飯、理毛等動作照舊，摸貓和餵食的玩法沒有改變。

## 2026-11-26 個人設定可以指定右下角小幫手

- 帳號選單 › 個人設定新增「右下角小幫手」選單：隨機輪替（預設）、指定某一位角色常駐，或關閉。
- 選好立即生效，跟著帳號走，換裝置也一樣。

## 2026-11-26 小幫手角色：小劉與小舒下架

- 依使用者指示，輪值名單移除小劉、小舒，現在由小黃（回鍋支援）與四隻辦公室寵物輪值；預設角色改回小黃。
- 兩位的設定封存在 `assistant-characters/`，可召回；舊紀錄提到他們的名字仍會被「系統更新」過濾掉。

## 2026-11-26　3D 展示間：臘腸、薩摩耶生成版（試作，已上色）
- 圖生 3D 改在本機跑（Hunyuan3D-2mv，免費線上額度用完）；薩摩耶凸出的眼睛壓平改用畫的，兩隻都用原圖三視圖上色並套上寵物動作（動作尚未細調）。
- 只有展示間看得到，遊戲裡的狗沒有更換。

## 2026-11-26　3D 展示間：薩摩耶耳朵重影與黑色殘影
- 每隻耳朵原本投到兩三塊內耳色，改成只留最前面一塊；身上的黑色碎線（外框穿出皺褶）與灰黑污點清掉，毛的立體感改用模型本身的起伏表現。只影響展示間的試作版。

## 2026-11-26 NAS 備份狀態檔損毀的修正
- 案件 26110082：Leona 電腦選資料夾後「立即備份」失敗（sync-state.json Unexpected end of JSON input）。原因：狀態檔是直接覆寫，寫到一半被中斷或磁碟寫滿就留下空檔／半份檔，之後讀取直接報錯。
- 修正（scripts/nas_design_image_lib.mjs）：先寫暫存檔再改名；另存 .bak；讀到壞檔改用備份或從空白重建，壞檔改名保留。已透過 NAS 爬蟲更新發布。

## 2026-11-26　3D 展示間：Machi 重新建模（新舊版本比對）
- 照原本的四個角度圖重新生成 Machi 的立體模型、上色並做站、走、跑、坐四個動作。展示間可切換「新舊並排／新版／舊版」。遊戲裡的 Machi 沒有改，仍是舊版。
- 生成的外型在後腦杓和小雞臉上有多餘的凸起，已磨平。

## 2026-11-26　3D 展示間：移除 Machi 重新建模版
- 比對後舊版明顯較好，展示間拿掉新舊切換與新版模型，恢復只顯示舊版。之後的設計部立體人物一律照舊版做法（手工建模、貼原畫），不用圖片生成立體模型。

## 2026-11-26　3D 展示間：新增 Noise 立體人物
- 照舊版 Machi 的做法手工建模（藍色棒球帽、牛仔外套、深藍短褲、白球鞋），可看站、走、跑、坐。遊戲裡的造型沒有改。

## 2026-11-26　3D 展示間：新增 Leona 立體人物
- 照舊版 Machi 的做法手工建模（黑長直髮、淺黃針織外套、抱布丁狗、寬牛仔褲、蝴蝶結鞋），可看站、走、跑、坐。遊戲裡的造型沒有改。

## 2026-11-26　3D 展示間：新增 Amber 立體人物
- 照舊版 Machi 的做法手工建模（深棕大波浪長髮、棕色短外套配淺藍襯衫、珍珠項鍊、寬牛仔褲、豹紋鞋），可看站、走、跑、坐。遊戲裡的造型沒有改。

## 2026-11-26　3D 展示間：新增 Anna 立體人物
- 照舊版 Machi 的做法手工建模（金色長捲髮配黑色蝴蝶結、紅色一字領上衣、豹紋寬褲、黑色小包；同時修掉 Amber 鬢角和後腦的接縫），可看站、走、跑、坐。遊戲裡的造型沒有改。

## 2026-11-26　3D 展示間：四位人物對照原圖修臉型、耳朵與頭髮
- Noise：臉型改短寬、下巴放寬；耳朵改照原畫形狀並調整位置；帽身改圓、帽簷壓低並加接縫線；補帽緣兩側與耳下的捲髮。
- Leona：耳朵收進鬢髮與後髮之間，只露一小片。
- Amber：肩前髮束改直接剪原畫；太陽穴多露出的皮膚用頭髮蓋掉。
- Anna：肩前髮束改直接剪原畫、耳朵照原畫；拿掉臉旁兩條直條髮絲；修掉穿出袖子的後髮。
- 只改展示間的模型，遊戲裡的造型沒有改；Machi（舊版）沒有動。

## 2026-11-26　3D 展示間：Noise 臉加寬、Leona 布丁狗重做、Amber 與 Anna 太陽穴
- Noise：整顆頭橫向加寬、下半臉往上收，眼睛大小不跟著變形。
- Leona：抱著的布丁狗、手和袖口改照原畫重做。
- Amber：耳朵疊到髮束前面，斜看和側看看得到；髮束上緣的方角拿掉。
- Anna：蝴蝶結髮夾改照原畫（含上面的角色臉）；髮束上緣與太陽穴的方角縮小。
- 只改展示間的模型，遊戲裡的造型沒有改。

## 2026-11-26　元宇宙：Noise、Leona、Amber、Anna 換成立體造型
- 元宇宙裡這四位同仁改成可以從各角度看的立體人物，走路、跑步、坐下都有動作。
- Leona 抱著的布丁狗加厚，從側面看是圓的。

## 2026-11-26　元宇宙：五樓的薩摩耶換新造型，Leona 臉加寬一點
- 五樓的狗（薩摩耶）換成新的立體造型，毛比較蓬、表情更清楚。
- Leona 的臉再寬一些。

## 2026-11-26　元宇宙：Anna 脖子兩旁多出來的深色頭髮拿掉
- Anna 正面脖子兩側原本有兩塊深咖啡色（其實是背後的頭髮），現在拿掉，肩膀露得出來。
- 順手把露出來的上衣和褲頭接齊。

## 2026-11-26　【同仁】元宇宙：薩摩耶多出來的一對耳朵拿掉
- 五樓的薩摩耶耳朵後面原本多一對白色耳朵，現在只剩一對。

## 2026-11-26　元宇宙：Anna 臉兩側補上垂下來的髮絲
- 斜看 Anna 時，臉兩側原本空一塊，現在有髮絲從蝴蝶結下方垂到下巴。

## 2026-11-26　元宇宙：Leona 後腦勺更立體
- 從側面看 Leona 的後腦原本偏扁，現在鼓圓一些，後面的長髮跟著往後。

## 2026-11-26　【同仁】元宇宙：四樓的臘腸狗換新造型
- 四樓的臘腸狗換成重新製作的立體造型。

## 2026-11-26　【同仁】元宇宙：走路和跑步變快
- 自己的人物走路、跑步速度加快（約快四成），腳步動作跟著調整。

## 2026-11-26　【同仁】元宇宙：房間門口看得出來了，地板外換成平行辦公室背景
- 會議室、倉庫和四樓辦公室的門口兩側加上門柱，地上有一條灰色門檻，走到門柱中間就能進出。
- 辦公室地板外原本一片灰，現在是淡淡的星空，遠處漂著其他平行宇宙的辦公室（只是風景，走不過去）。

## 2026-11-26　【同仁】元宇宙：深色模式的辦公室開燈了
- 深色模式時辦公室原本像沒開燈，現在地板和燈光調亮，只有辦公室外面維持夜空。

## 2026-11-26　【同仁】元宇宙：深色模式換成霓虹風，廁所門口也加上門柱
- 深色模式改成賽博龐克霓虹風格：發光地板格線、紫色玻璃與青色邊光、桃紅燈條、深紫夜空。淺色模式不變。
- 兩層樓的廁所門口也加上門柱與門檻。

## 2026-11-26　【同仁】元宇宙：四樓辦公室多開兩個出入口
- 四樓辦公室左右兩間現在上方和下方都有出入口，不用再繞路。

## 2026-11-26 lens-shop（shop.emc-art.com）分享連結預覽帶入團購資訊
- 在 LINE 貼團購網址原本只顯示「凱曜團購平台／載入中…」。現在 `/g/<代號>/` 的預覽標題為團名，說明為收單時間（或已結束）與團購附註；實作在 `lens-shop/src/share.js`。
- 使用者同意後，`wrangler.jsonc` 的 `run_worker_first` 加上 `/g/*`，已部署。

## 2026-11-26 lens-shop（shop.emc-art.com）訂單自動刷新
- 訂單列表、管理後台、訂單明細頁每 15 秒比對一次（切回分頁時立即比對），訂單有變動才重畫並保留捲動位置。
- 正在輸入、開著視窗／圖片、拖曳商品或選取文字時暫停，結束後下一輪補上；分頁在背景時不讀取。
- 本機用測試資料驗證過訂單列表與後台後部署。

## 2026-11-26 lens-shop（shop.emc-art.com）順暢度補強四項
- 團購頁的連結預覽資訊快取 60 秒（寫入時清除），拿掉加預覽後多出的約 0.2 秒。
- 商品／聊天圖片加伺服器端快取（期間限定圖 5 分鐘、重傳時清除，其他 1 天）。
- 團購列表每 15 秒檢查，資料有變才重畫。
- 聊天室收起時改為約 15 秒讀一次，打開立即讀取並維持 3 秒。
- 線上量測：團購頁約 0.64→0.41～0.51 秒，圖片第二次起約 0.63→0.42～0.46 秒。登入者資料快取未做。

## 2026-11-26　元宇宙：傅思凱（Eric）換上立體造型

元宇宙裡的傅思凱換成立體人物，走路、跑步、坐下都有動作。

- 做法：頭部沿用本機 AI 生成外型再重畫貼圖的版本，身體與手腳用手工建模；人物展示間也加入 Eric。
- 一併修好展示間在人物速度調整後無法載入立體人物動作的問題。

## 2026-11-26　人物改動不推播公告

使用者要求：人物造型的改動不推播。拿掉 Eric 那段的同仁記號，規則寫進 CLAUDE.md。

## 2026-11-26　同仁記號改為每次先問

稍早幾段人物外型更新的同仁記號一併拿掉。之後要不要加記號，改成上線前先問使用者；不是每次修正都要公告。

## 2026-11-26 團購後台：加「匯出 PDF」按鈕（lens-shop）

- 餐飲／自訂團的後台訂單區，「結單」旁多一顆「匯出 PDF」：開新分頁到訂單明細頁並自動跳出列印視窗（選「儲存為 PDF」），不必等結單或翻信。
- `/api/admin/orders` 對餐飲／自訂團多回傳 `summary`（明細頁連結，沿用結單信的簽章網址；權限同後台訂單）。列印時隱藏聊天室按鈕，分頁標題改為「團名 訂單明細」（即 PDF 預設檔名）。
- 本機用測試訂單確認按鈕、只自動列印一次、列印版面正常。

## 2026-11-26 團購後台：「商品管理」收合並移到底部（lens-shop）

- 自訂團後台的「商品管理」從訂單區上方移到頁面最底部，預設收合，標題列顯示商品項數；點標題展開。
- 展開狀態在自動刷新後會保留（`st.pmOpen`，切換團購時收合）。本機測過收合、展開、自動刷新、新增商品。

## 2026-11-26　元宇宙：Machi 可以跳舞

選單新增「跳舞」（或按 F），人物會輪流跳電影、動漫的經典橋段（月球漫步、週末夜狂熱、扭扭舞、合體舞、龜派氣功），約 20 秒一輪，走動或坐下就停。目前只開放 Machi，且只有本人畫面看得到；展示間也可以預覽。

## 2026-11-26　元宇宙：其他人也看得到跳舞

本人跳舞時，同時在線上的人會看到他一起跳（同一拍），停下來也會跟著停。後端（Worker）一併更新。

## 2026-11-27 lens-group-buy（隱形眼鏡團購站，非本站）版面改版上線
- 在家用電腦改版並部署：全部團購與管理後台重新設計（系統藍）、手機導覽移到底部並可展開／收合、電腦工具列選取樣式、金額粗體字型、蘋果系統字型優先。
- 後端程式、資料庫與密鑰未動。線上版本 3544922f；改版前版本 20cb5efb（可用 wrangler rollback 退回）。
- 家用電腦沒有 iMac 上的原始資料夾，原始碼是從線上版本還原到 C:\lens-group-buy；公司 iMac 的舊檔比線上舊，部署前要先把這版帶回去。細節見該資料夾的 MAINTENANCE-LOCAL.md。

## 2026-11-27 lens-group-buy（非本站）配送地址排版與彈窗關閉出口上線
- 後台「配送地址」改成表格清單（手機逐筆顯示），最多 20 組，超過 5 組可展開／收合；編輯視窗改為每組收合、標題與底部按鈕固定。
- 所有彈窗右上角加固定的關閉鈕、支援 Esc；輸入過內容時關閉前再確認。付款截圖改在同頁放大。
- 後端程式、資料庫與密鑰未動。線上版本 4915683f（上一版 3544922f）。

## 2026-11-27 團購後台：商品彙總改為品牌分組（lens-shop）
- 原因：原本一個商品／度數一列的長表格太長、不好讀（隱眼團原表格也看不到度數）。
- 改法：`tallyHtml()` 依品牌分組（可收合，記住展開狀態），同一商品併成一行、度數／選項橫向排開；上方顯示總盒數與金額，加「全部展開／收合」與「複製叫貨清單」。由前端用有效訂單計算，後端 API 未改。
- 驗證：本機假訂單預覽桌面與 390px 手機版，取消單不計入、金額加總正確；腳本語法檢查。

## 2026-11-27 lens-group-buy（非本站）付款確認、全流程走查修正上線
- 付款分「未付款／待確認／已確認收款」，團主或管理者確認收款（可批次、可取消）；資料庫 orders 新增 pay_ok 欄位。既有回報顯示為待確認。
- 走查修正：修改訂單中途重新整理不再變成重複訂單；送出後直接回報匯款；後台訂單可搜尋與篩選付款狀態；匯款帳號可複製；團主手機導覽顯示團購管理。
- 團購連結失效改顯示說明頁；瀏覽器原生提示視窗改成頁面內彈窗。
- 線上版本 234a754b（上一版 4915683f）。部署前 D1 還原點 00000245-00000000-00005130-ecbc22a704bba5181a612f68da566438。

## 2026-11-27 團購「匯出 PDF」品項彙總重排（lens-shop）
- 原因：訂單明細（PDF）的品項彙總是「一個品項＋選項一列」的長表格，太長、不好讀。
- 改法：`summaryTally()` 同一品項併成一格，選項組合排在下方、標 ×數量，兩欄排版（手機螢幕單欄）；列印用 A4、縮小字級、保留底色、避免跨頁切格、隱藏聊天室按鈕、姓名欄縮窄。後端未改。
- 驗證：本機假資料預覽螢幕、390px 手機與 A4 寬度模擬列印；腳本語法檢查。未實際輸出 PDF 檔。

## 2026-11-27 lens-group-buy（非本站）之後以雲端最新版為準
- 不再打包帶回公司。任何電腦開工前，先抓 Cloudflare 的 lens-group-buy 線上版再改，不要用本機舊資料夾直接部署（今天前端和後端都改過）。
- 後端原始碼：Cloudflare API `workers/scripts/lens-group-buy/content/v2` 取得 index.js.map，從 sourcesContent 還原（`wrangler init --from-dash` 不支援含靜態檔的 Worker）。頁面檔：從線上網址下載 index.html、qrcode.js、ui-2026.css、ui-2026.js、vendor/*。
- `wrangler.jsonc` 不在線上：iMac 原有的若沿用，請確認含 workers_dev、preview_urls、placement smart、cron `*/30 * * * *`、assets 的 run_worker_first `/api/*` 與 SPA fallback；package.json 需有 fflate。部署前先用 dry-run 比對後端建置結果與線上一致。

## 2026-11-27 全部團購頁：已結束卡牌改灰階漸層（lens-shop）
- `pcCard()` 對已結束／已結單的團購加 `off` class；整張卡灰階、卡身淺灰漸層、封面深灰漸層（含商品圖）。進行中卡牌不變。
- 驗證：本機以線上公開團購清單預覽（8 張中 6 張套用灰階）；腳本語法檢查。

## 2026-11-27 已結束卡牌滑過恢復彩色（lens-shop）
- 有滑鼠的裝置：滑鼠移到（或鍵盤聚焦）已結束卡牌時淡入恢復原色；觸控裝置維持灰階。

## 2026-11-27 團購站：數字字型與全部團購卡牌重排（lens-shop）
- 字型：內文字型堆疊改為 Apple 系統字（SF）優先，其他裝置載入 Google Fonts 的 Inter（SF 不能網頁嵌入）；金額、人數、數量、倒數加粗並用等寬數字。
- 卡牌（`pcCard`）：金額（大）＋人數一列 → 進度與目標 → 大倒數區塊（距離收單／收單狀態／達標用時）→ 底部單列粉色名單膠囊（兩個姓名＋等 N 人），右下角分享鈕。
- 驗證：本機以線上公開團購清單預覽電腦與 390px 手機版，名單未被截斷、無橫向溢出；腳本語法檢查。

## 2026-11-27 全部團購卡牌：名單膠囊改灰階並縮小（lens-shop）
- 使用者指定：只有狀態標籤（團購中／已結束／開團成功／未達標）配色，人名膠囊改灰色、字級 10.5px、內距縮小（取代先前的粉色）。

## 2026-11-27 全部團購卡牌：分享鈕換成分享圖示（lens-shop）
- 右下角分享鈕由三點連線圖示改為方框加向上箭頭（Apple 分享樣式）；功能不變。

## 2026-11-27 全部團購卡牌對齊（lens-shop）
- 不設門檻的團也顯示 0% 進度條；標題固定兩行高（超過以 … 省略），類型、目標、進度、金額、倒數各列固定高度，同排卡牌文字對齊。

## 2026-11-27 全部團購卡牌：「團購中」膠囊改粉淺色（lens-shop）
- 使用者指定的粉淺色是開團狀態膠囊（先前誤套到名單膠囊）；由深黃改為淺粉底、粉紅字。名單膠囊維持灰色。

## 2026-11-27 團購頁倒數時間放大加粗（lens-shop）
- 團購首頁倒數（天／小時／分／秒）數字改為 32–46px、字重 800，單位文字加大。

## 2026-11-27 全部團購卡牌倒數改為 X天X時X分X秒（lens-shop）
- `cdTxt()` 一律顯示時、分、秒（兩位數），滿一天才顯示「天」；有天數時數字略縮小以容納四段。

## 2026-11-27 團購頁倒數數字改深墨色（lens-shop）
- 使用者覺得綠底配紅字突兀：倒數數字固定為深墨色 #1f2d26，取消「不到 24 小時轉紅」。

## 2026-11-27 團購頁倒數數字改品牌深綠（lens-shop）
- 使用者覺得黑色也怪：倒數數字改為品牌深綠 var(--bd)，與頁面同色系。

## 2026-11-27 團購站中文改用開源思源黑體（lens-shop）
- 載入 Google Fonts 的 Noto Sans TC（思源黑體，SIL OFL 開源授權），中文字型順序改為它優先、蘋方／微軟正黑為備援；英數字仍用 Apple 系統字／Inter。信件字型未改。

## 2026-11-27 團購站所有彈窗加返回與關閉出口（lens-shop）
- 所有彈窗（`.modalbg`、放大圖 `#lb`）固定顯示「‹ 返回」與「×」，聊天室標題列加「返回」；統一支援 Esc 與瀏覽器返回鍵／手機滑動返回（先關彈窗、不離開頁面）。
- 填過欄位的彈窗用返回／×／Esc／返回鍵關閉時會先確認；原有的取消、關閉按鈕行為不變。彈窗開啟時隱藏聊天室浮動鈕。
- 新彈窗只要用 `body>.modalbg > .modal` 結構就自動套用（`MutationObserver`）。
- 驗證：本機 390px 實測商品、登入、聊天室、放大圖彈窗的返回／×／Esc／返回鍵／未存確認，與一般頁面上一頁。後台彈窗需登入未實測；未在實機測滑動返回。

## 2026-11-27 訂單列表改緊湊清單（lens-shop）
- 原本每筆一張卡片＋品項表格＋小計，拖曳過長。改為單一清單：左側色條（已付款綠、未付款黃）與隔行底色區分每筆；品項併成精簡行（品名、規格、×數量），移除各行單價與小計欄，每筆只顯示一次金額。電腦版一筆一橫列，手機版分行。
- 驗證：本機以公開訂單資料預覽（42 筆）電腦與 390px，無橫向溢出。

## 2026-11-27 倒數剩 1 小時內顯示紅字（lens-shop）
- 團購頁倒數與全部團購卡牌倒數：剩不到 1 小時轉紅，其餘維持品牌深綠（原門檻為 24 小時）。

## 2026-11-27 團購站讀取中畫面（lens-shop）
- `api()` 外包一層：換頁、首次進站、使用者點擊後與送出資料時，超過 0.25 秒顯示轉圈遮罩（送出時顯示「處理中…」）；背景自動更新、聊天室、填單狀態輪詢、搜尋打字不顯示。原「載入中…」文字改為轉圈。原始請求函式改名 `apiRaw`。
- 驗證：本機模擬慢速回應測試顯示／不顯示的情境。

## 2026-11-27 訂單列表改舒適清單（lens-shop）
- 依使用者回饋拿掉左側色條與隔行底色，加大間距與字級；電腦版四欄（姓名與時間／付款狀態／品項／金額），手機版分行。驗證：本機電腦與 390px 預覽。

## 2026-11-27 團購站狀態膠囊統一（lens-shop）
- 全部團購卡牌、管理後台團購卡、「我參加過的團」共用同一套狀態膠囊（11px、字重 700、4×10px）：團購中粉淺色、已結束／已取消灰、開團成功綠、未達標紅；後台與參加過的團原文字「進行中」改為「團購中」。類型標籤（隱眼／餐飲／自訂）保留原色、尺寸對齊。
- 驗證：本機以相同結構比對全部團購與後台膠囊的計算樣式一致；後台需登入未實測。

## 2026-11-27 已結束卡牌移除分享鈕（lens-shop）
- 全部團購頁已結束／已結單的卡牌不再顯示右下角分享鈕；進行中的卡牌不變。

## 2026-11-27 lens-group-buy（非本站）修正個人訂單後台錯誤視窗
- 上一版加訂單搜尋後，進「個人」訂單後台會跳出英文錯誤視窗（Cannot set properties of null）：個人訂單沒有「更改配送地點」按鈕，程式仍去操作它。已改為按鈕存在才處理。
- 本機掃過總覽、團購、個人、團主、分享團主的電腦與手機畫面共 218 項，沒有錯誤視窗。
- 只改前端。線上版本 fee77f18（上一版 234a754b）。

## 2026-11-27 lens-group-buy（非本站）收款狀態只給團主
- 團購的收款狀態、匯款回報與確認收款只有團主看得到並操作；團員照常回報匯款。個人訂購沒有團主，仍由管理者確認收款。
- 管理者總覽改看訂單進度（已結單可下單、開團中／開團成功、達標進度），單團後台改顯示訂購人數與商品總數。流程：團主開團、訂單成立後交由管理者向廠商下單。
- 只改前端畫面，後端與資料庫未動。線上版本 e13e1bb9（上一版 fee77f18）。

## 2026-11-27 shop.emc-art.com 購物車數量圓點
- 導覽列購物車圓點改為紅色，固定在按鈕右上角，兩位數不跑版。
- 480px 以下隱藏導覽文字，避免被擠成殘影。只改前端樣式。

## 2026-11-27 shop.emc-art.com 聊天室視窗
- 移除聊天室標題列的「返回」鈕（保留右上角收起鈕、Esc 與手機返回鍵）。
- 隱藏訊息輸入框右側的小捲軸。只改前端。

## 2026-11-27 lens-group-buy（非本站）下單進度上線
- 團購結單後有「待下單 → 已下單 → 已到貨」三段，只有管理者能標記與退回，團主與團員可查看；重新開放或延長截止會清掉進度。
- 管理者總覽的已結單團購分三頁籤，預設待下單、最早結單排前面、先顯示 5 筆。
- 後端新增 PUT /api/admin/campaigns/<id>/progress，資料存 kv campaigns，資料表未改。
- 線上版本 c1317df3（上一版 e13e1bb9）。部署前 D1 還原點 00000255-00000000-00005130-514b3160a8f7db9092459dd4fe3b8ee9。

## 2026-11-27 shop.emc-art.com 聊天室收合與雙重讀取畫面
- 點聊天室視窗以外的地方會收合聊天室，原本點到的按鈕或連結照常動作。
- 頁面內已有讀取圖示時不再疊上全畫面讀取層（送出資料的「處理中」照舊）。只改前端。

## 2026-11-27 lens-group-buy（非本站）後台訂單雙數筆底色

- 管理後台訂單列表雙數筆加淺藍底，搜尋或篩選後依看得到的順序交錯。只改 `public/ui-2026.css` 與版本參數。
- 已部署：`58ed8276-6eff-433b-a3b9-e0eb6df052f7`（退回上一版 `c1317df3-68a7-4428-b1f6-60c969b7e964`）。線上檔案與工作版比對一致。

## 2026-11-27 lens-group-buy（非本站）雙數筆底色改到後台總覽

- 淺藍底改加在管理後台總覽的三個清單（已結單、進行中、個人訂單），單團訂單表的底色拿掉。只改 `public/ui-2026.css` 與版本參數。
- 已部署：`e6b50ff3-3d0d-4690-81e9-a3c6f057aafc`（退回上一版 `58ed8276-6eff-433b-a3b9-e0eb6df052f7`）。線上檔案與工作版比對一致。

## 2026-11-27 lens-group-buy（非本站）個人訂單逐筆下單進度

- 個人訂購後台可勾選訂單標記已下單、已到貨或退回，並依進度篩選；訂購人在訂單列表與訂單頁查看。只在畫面顯示，不寄通知信。
- 已下單的訂單訂購人不能自行修改或取消；進度不同的訂單不能合併。`orders` 新增 `po`、`po_at`。
- 本機測試：個人訂單與團購進度檢查全數通過，畫面錯誤掃描 218 項 0 失敗。
- 已部署：`6eadde83-ff47-47f2-a9d4-735b9ff277f6`（退回上一版 `e6b50ff3-3d0d-4690-81e9-a3c6f057aafc`）。

## 2026-11-28 辦公室翻身記（合成遊戲）上線＋元宇宙「小遊戲」選單

- 新遊戲 `office-merge/`（https://emc-art.com/office-merge/）：把文具與茶水間的東西兩兩合成，交付同事訂單過關。能量 100 點（點產生器花 1、每分鐘回 1）、8 關＋加班挑戰、經驗值與升級獎勵、背景音樂。
- 首頁是辦公室迷宮塔闖關榜：同仁依關卡由下往上排。成績只在從元宇宙、小幫手或網站登入狀態進入時上榜（訪客不上榜）。
- 元宇宙右上角選單新增「小遊戲」：辦公室翻身記＋倉庫原有的 7 個小遊戲，點了直接開。
- 小幫手聊天視窗與滑過氣泡固定放一顆「辦公室翻身記」按鈕。
- 技術紀錄：Worker 新增 `officeMergeRank`（只往上記完成訂單數與經驗值，存 DO 的 `pixel_office_settings` key `merge:<名字>`，不寫 GitHub；與其他元宇宙寫入一樣不驗證身分）。規則與數值在 `office-merge/logic.js`，說明見 `office-merge/README.md`。插圖與配樂由 Higgsfield 生成。

## 2026-11-28 辦公室翻身記：最新人物、回主選單、撿道具回饋能量、平台幣換能量

- 人物改用元宇宙的最新角色；沒登入、還沒上榜的人顯示「透明人」。
- 遊戲畫面左上多一顆「主選單」回闖關榜；首頁的「離開」在元宇宙裡回辦公室，直接開網址回網站首頁。
- 在元宇宙撿地上的道具，一個回饋翻身記能量 1 點（要登入）。能量可超過 100，沒有上限。
- 能量面板可用平台幣 15 點換能量 100 點（按兩次確認）。
- 技術紀錄：Worker 新增 `officeMergeEnergy`（status／claim／buy，需登入憑證；領取與兌換都用編號防重複），`pixelOfficeFun` 撿 `d:` 道具記 1 點（每人每天上限 300，防直接打 API）；平台幣帳本新增類型 `merge_energy`「翻身記兌換能量」。

## 2026-11-28 翻身記交接說明

- `office-merge/README.md` 改寫成換電腦可直接接手的說明，`CLAUDE.md` 加上指引；本機預覽改為服務整個 repo 並附假後端，規則測試收進 `office-merge/test.mjs`。遊戲內容沒有變動。

## 2026-11-28 元宇宙：Machi 換成新版立體模型
- Machi 改用依現行立繪（黑帽 T、短褲、肩上小黃雞）以本機 AI 生成的立體模型：臉部直接貼原立繪的五官、加黑色輪廓線、手臂重做成乾淨的黑袖與圓手。
- 走路、跑步、坐下、跳舞沿用原本的遊戲動作；其他人物不受影響。模型 0.44MB → 0.82MB（約 2.9 萬面）。
- 這是人物外型改動，依規則不加註公告。

## 2026-11-28 辦公室翻身記：進度存到雲端

- 登入後玩到哪存到哪，換手機或電腦登入同一帳號可以接著玩；訪客仍只存在瀏覽器。首頁下方顯示存檔狀態。
- 直接開網址時也會沿用網站目前的登入身分。
- 技術紀錄：Worker 新增 `officeMergeSave`（需登入憑證、版本號防互蓋、單份上限 40,000 字，存 DO 的 `merge-save:<名字>`，不寫 GitHub）；前端 `office-merge/savesync.js`，雙裝置情境收在 `office-merge/test.mjs`。

## 2026-11-28 翻身記更新沒有上線的修正

- 發布流程的路徑清單漏了 `office-merge/**`，只改遊戲的更新推上去後不會發布；已補上。

## 2026-11-28 辦公室翻身記：音量調整、能量兌換入口

- 右上音符鈕的聲音面板，背景音樂和音效可以分別調音量。
- 上方能量膠囊多一顆「＋」，點開就能用平台幣兌換能量；能量用完時面板會自己打開。

## 2026-11-28 元宇宙：Noise、Leona、Amber、Anna 換成新版立體模型
- 四位改用依現行立繪以本機 AI 生成的立體模型：臉部為單一膚色加立繪五官、黑色輪廓線、簡化手臂；Leona 手上的布丁狗用高解析立繪重貼，Noise 耳朵背面改回膚色。
- 走路、跑步、坐下沿用原本的遊戲動作；傅思凱不受影響。
- 人物外型改動，依規則不加註公告。

## 2026-11-28 辦公室翻身記：劇情模式、新物品線、金幣換能量、清大便回饋

- 左下新增「劇情」：16 章，由同事出任務。前 4 章解鎖 IT 倉庫、會議室、設計桌、福利櫃四條新物品線；之後各章把圖鑑等級升到 Lv.3（訂單金幣與掉落變好）。圖鑑從 14 款增加到 42 款。
- 能量面板新增：1000 金幣換 100 能量。
- 元宇宙四、五樓清大便，翻身記能量 +2（要登入）；撿地上道具維持 +1。
- 技術紀錄：存檔加版本號 `SAVE_VERSION`，Worker 與前端擋住舊版頁面覆蓋新版雲端存檔；`OFFICE_MERGE_FUN_ENERGY` 控制回饋點數。

## 2026-11-28 辦公室翻身記：劇情任務併到上方訂單

- 目前章節的任務固定是上方第一張紫色「劇情」卡，交付同樣算進關卡進度；點同事頭像看對話，下方的「劇情」按鈕拿掉。

## 2026-11-28 shop.emc-art.com 後台延長過期團購、歷史團購可編輯設定
- 歷史團購新增「延長」：選新的截止時間（或 1／3／7 天後），儲存後重新開放下單，訂單保留。
- 歷史團購的「管理」改為開啟設定視窗（點該列仍切換到訂單）。已結束團購在設定裡把截止時間改到未來時，會詢問是否重新開放。
- 只改前端，沿用既有 API。

## 2026-11-28 辦公室翻身記：物品來源按鈕

- 點棋盤上的物品，下方說明欄多一顆按鈕顯示它是哪個產生器的圖鑑生出來的；點下去看整條合成路線。

## 2026-11-28 辦公室翻身記：關卡與劇情合併，共 50 關

- 一章劇情就是一關：先完成幾張一般訂單（2～6 張），紫色「過關任務」卡才能交，交了就過關。原本的章節進度保留。
- 劇情擴充到 50 關，圖鑑等級上限提高到 Lv.5。首頁闖關塔改為一關一層，依關卡排名。
- 技術紀錄：`officeMergeRank` 多存 level／progress（舊紀錄用雲端存檔章節推算）；`SAVE_VERSION` 4。

## 2026-11-28 辦公室翻身記：產生器冷卻

- 每台產生器連點到上限（Lv.1 20 次、Lv.2 30 次、Lv.3 40 次）要冷卻 30 分鐘才能繼續點，畫面上會倒數。合成升級後次數重算。

## 2026-11-28 辦公室翻身記：擴充到 150 關

- 關卡 50 → 150 關，每條物品線 7 → 9 階（圖鑑 54 款）。每關一般訂單 8～10 張，過關能量固定 20。目標約可玩一年。
- 金幣換能量每天最多 3 次。
- 過關時同事出來對話，獎勵多了材料和圖鑑碎片；碎片集滿在圖鑑按「升級」提升等級。已經升過的等級保留。

## 2026-11-28 辦公室翻身記：首頁改成逐關地圖

- 首頁迷宮改為一關一站：走過的關卡打勾、走道變綠，目前關卡橘色跳動，未到的上鎖。同仁站在自己目前那一關，點站點看任務內容。

## 2026-11-28 辦公室翻身記：地圖改成蜿蜒小路

- 首頁拿掉迷宮畫法，改成彎曲蜿蜒的小路，越後面的關卡距離越遠；背景由草地往上變成晴空、黃昏、夜空。

## 2026-11-28 辦公室翻身記：冷卻前可點次數加倍

- 產生器冷卻前可連點次數由 20／30／40 改為 40／60／80，冷卻時間維持 30 分鐘。

## 2026-11-28 辦公室翻身記：產生器等級標示與解除冷卻

- 棋盤產生器的星星改為顯示圖鑑等級（與圖鑑頁一致），機台等級改用左下圓點。
- 冷卻中的產生器可花 500 金幣或 5 平台幣立刻解除（後端新增 item:'cool'）。

## 2026-11-28 辦公室翻身記：背景音樂改成輪播

- 換成使用者用 Suno 生成的曲子（art/bgm1.mp3、bgm2.mp3；第三個檔案與第一個內容相同，待補），原 bgm.mp3 移除。
- 一首播完淡出換下一首；聲音面板可選輪播、指定曲目或按下一首。

## 2026-11-28 辦公室翻身記：拿掉產生器綠點

- 棋盤產生器左下的機台等級圓點移除，只保留右下圖鑑等級星星。

## 2026-11-28 辦公室翻身記解鎖同步元宇宙圖鑑

- 遊戲裡拿到、元宇宙圖鑑還沒有的物件會直接解鎖到元宇宙圖鑑，圖鑑按鈕與該格顯示紅色 NEW，看過後消失。撿東西次數與等級不受影響。

## 2026-11-28 辦公室翻身記：半身對話與新手教學

- 劇情改成單人半身立繪＋對話框逐字出現，點一下換下一句；過關先播完成對話再給獎勵，之後播下一章開場。
- 新玩家進棋盤先看開場對話，再一步一步教學（前兩步要實際操作）；「?」可重看教學。

## 2026-11-28 辦公室翻身記：加強產生器合成

- 冷卻前可點次數改為 40／100／200；合成時跳出升級內容。
- 第 8～100 關間過關加送 16 台產生器，六條線都能升到 3 級；已過關的玩家自動補發到左下「領獎勵」。

## 2026-11-29 角色頁開放全體凱曜同仁使用

- 原本左側「角色」只開放設計部、企劃部、專案部（含呈鈺顧問）與管理者；現在登入的凱曜同仁都能使用（建立角色、座位、製作紀錄、平台幣、元宇宙編輯版）。
- 管理部、監測部、運釀企劃部等部門比照企劃／專案同仁：有平台幣帳戶、可轉讓；自己是專案負責人且狀態已完成的案件（2026/10/01 起）一樣回饋平台幣（改版當下沒有需要補記的案件）。帳本多一組「其他部門」。
- 測試員維持原規則（生成免扣點、不開平台幣帳戶）。第一個角色免費，之後每個 100 平台幣。
- 改動三處：site.js（outfitAllowed、canEditUniverse、staff 判斷）、worker/src/database-coordinator.ts（isStaffDepartment）、獨立 repo emc-ai-stage-classifier（lib/character.ts、app/outfit/page.tsx）。
- 注意：同仁座位清單（pixel_office_staff）仍只有 16 席，坐滿後不再自動入座。

## 2026-11-29 網站不再發布操作紀錄與備份檔

- GitHub Pages 部署時排除 `backups/`、`backend/data/audit-log.json`、`backend/data/do-backup.enc.json`（網站沒有任何頁面讀它們）。只改部署流程，repo 內容不變。
- 限制：repo 仍是公開的，這些檔案在 GitHub 上依然看得到；案件資料 `db.json` 也仍公開，需另行分階段處理。


## 2026-11-29 移除捷徑登入

移除捷徑登入與本機假登入，舊登入狀態會失效，請使用正式登入方式。保留管理者權限及帳號保護，並更新相關測試。

## 2026-11-29 案件寫入要求登入

- Worker 對新增、批次新增、修改、批次修改、修改紀錄及客戶別新增要求有效 session，保留原有權限與 NAS 服務金鑰路徑。舊版表單在寫入成功前保留草稿；主站登入後可返回表單。
- 已檢查 NAS、上傳、Actions 與 Worker 內部呼叫；測試與環境限制詳見工作回報。

## 2026-11-29 元宇宙登入驗證

元宇宙和辦公室翻身記的受限操作改用目前登入憑證；沒登入或憑證過期時停止自動上傳，遊戲進度留在瀏覽器。人物位置、狀態及等級的自動同步不再代替其他人寫入。

## 2026-11-29 新增受保護讀取介面

新增 sessionDatabase、sessionDataFile 與 nasDatabase；前兩者驗證登入及停用狀態，NAS 介面驗證服務金鑰並僅回傳腳本所需欄位。資料檔採白名單、GitHub raw 讀取及十分鐘記憶體快取；現有匿名讀取與前端維持原狀。新增權限、欄位及讀取測試。

## 2026-11-29 首頁登入後讀取資料

首頁資料與作品、等級改走登入憑證保護的讀取介面；未登入顯示登入頁，登出及憑證失效清除資料，背景更新沿用版本比對。瀏覽器煙霧測試使用模擬登入及後端，並檢查未登入與登出狀態。

歷史資料庫管理頁改用 sessionDataFile 與 sessionDatabase；資料庫管理頁的歷史版本增加管理權限檢查。其餘頁面遷移尚未完成。

## 2026-11-29 NAS 受保護資料讀取

監控程式與資料夾選擇器優先以服務金鑰讀取 nasDatabase，共用短時間快取；上傳確認強制更新。缺少金鑰或讀取失敗時暫時退回原有來源並警告一次。此變更尚未發布。

## 2026-11-29 ?? repo ????

- ?? Worker ???????????????????????? repo ????????????????????????????

## 2026-11-29 私有資料搬移與網站發布準備

新增獨立 Pages 發布範本，發布前移除資料目錄並保留重試；文件記錄切換順序、回復及資料依賴。後台指定版本改由具資料庫管理權限的 Worker 從資料 repo 讀取，回傳前移除 internal，並新增授權、格式與發布範本測試。尚未發布或切換。

### 2026-11-29 資料讀取與問題回報登入驗證

Worker 資料讀取及問題回報加入登入與停用檢查，保留 NAS 舊版匿名介面；新增私人資料儲存庫寫入診斷及前台登入提示。

## 2026-11-29 後端不再引用封存資料夾

- 小遊戲規則檔複製到 `worker/src/minigames/`，後端改引用這份；打包結果除路徑註解外相同。
- `archive/` 仍保留：網站首頁（暫停中的）頭像橋接與部分測試還在使用。

## 2026-11-29 Worker maintenance mode

Added MAINTENANCE_MODE to freeze primary GitHub data writes and defer audit, backup and scheduled mail during migration.

## 2026-11-30 資料改存到私有儲存庫

- 後端改為讀寫私有儲存庫 `emc-design-data`；網站改用獨立的發布流程，不再發布 `backend/data`、`data`、`backups`。
- 舊的歷史快照與歸檔流程移到私有儲存庫（快照改為每小時一次）。
- 公開儲存庫的舊資料檔與 Git 歷史尚未移除。

## 2026-11-30 系統確認視窗與載入畫面

- 首頁、資料庫後台、點數帳本、圖片管理：刪除與輸入改用網站自己的視窗（`assets/ui-dialog.js`），刪除類按鈕為紅色、游標預設在「取消」。
- 首頁與資料庫後台在讀取、儲存、刪除、寄送時顯示載入畫面。

## 2026-11-30 其餘頁面的系統確認視窗

- 舊版頁面、歷史資料庫管理、設計儀表板、元宇宙也改用網站自己的確認／輸入視窗。
- 舊版頁面與歷史資料庫管理在讀取、刪除、儲存時顯示載入畫面（儀表板原本就有）。

## 2026-11-30 小幫手角色調整

- 小黃下架（封存可召回：`assistant-characters/xiaohuang-return.json`），由四隻辦公室寵物輪值，預設坂本龍喵；原本指定小黃常駐的人改回隨機。

## 2026-11-30 角色頁：影片左側按鈕改為「進入多元宇宙」

- 原本的「做我的角色，入座／換一個新造型」改成「進入多元宇宙」；做新造型由「我的角色」分頁進行。
- 改在獨立 repo emc-ai-stage-classifier（app/outfit/office-hero.tsx、page.tsx），已部署；小幫手知識庫同步改一句。

## 2026-11-30 對齊：NAS 新版發布與切換後核對

- 公司 iMac 同步到雲端最新版後發布 NAS 爬蟲更新 20261130-0818（改走登入保護的資料讀取）。iMac 用服務金鑰讀取正常（639 筆、沒有退回舊來源）。
- 切換後到 08:20：案件、修改紀錄、客戶別內容與切換前一致（夜間只有新增後刪除的操作），沒有需要補記的備份；公開網址資料檔回 404，公開儲存庫沒有新的資料 commit。
- 尚未完成：其他電腦是否更新到新版未確認，所以 CUTOVER.md 第 5 步（移除公開儲存庫舊資料檔）還沒做。iMac 已登入 Cloudflare，確認後可在這台部署。
- 注意：私有儲存庫快照排程設每小時，今晨只看到 06:42 一次自動執行（成功），需再觀察。

## 2026-11-30 收尾前缺口：作品索引腳本與一項測試時限

- `works_inventory`、`works_match`、`works_upload` 改讀寫私有儲存庫 `emc-design-data` 的本機複本：要加 `--data <路徑>` 或設 `DATA_ROOT`，沒指定、指到公開程式儲存庫或缺資料檔就停止（`scripts/works_data_root.mjs`）。索引寫出後要在私有儲存庫 commit、push 才生效。
- `.gitignore` 排除 `notes/works-*`（含案件資料的中間檔）。
- 第二份修補檔給「protected reads」那項長測試 20 秒時限。暫存複本套修補檔並移除資料檔後：Node 320 項、Worker 337 項、型別檢查、煙霧測試全過。
- 第 5 步仍保留，等其他電腦確認。

## 2026-11-30 NAS 資料夾名稱結尾有空格時找不到

- 案件 26110171 的資料夾名稱結尾多一個空格，監看程式讀路徑時把空格去掉，回報找不到資料夾（ENOENT）。
- `resolveCaseFolderPath` 照原路徑找不到時，逐層比對去掉頭尾空格後同名的資料夾；同層有多個符合就維持原結果。新增 `backend/test/nas-folder-spaces.test.mjs`。
- iMac 實際掃描確認找得到；該圖資料庫已有同名紀錄，沒有重複備份。

## 2026-11-30 資料搬移收尾：關閉匿名讀取、移除公開儲存庫舊資料檔

- 套用 CUTOVER.md 第 5 步：`bundle`、`listModificationRecords` 改為需要登入或 NAS 服務金鑰；移除公開儲存庫目前版本的 `backend/data`、`data`；測試改用 `tests/fixtures/`。
- 依使用者指示在公司 iMac 執行（原手冊建議觀察至少一天，這次提前）。
- 尚未處理：公開儲存庫的 Git 歷史仍含舊資料（CUTOVER.md 第 6 節）。

## 2026-11-30 回信流程加快

- 開回信頁不再用整頁載入畫面等信件串；信件串到了只換那一塊、補上建議收件人，不重畫編輯框，打字不受影響。
- 寄出後的修改紀錄、設計完成確認、檔案歸類改在背景做（不遮畫面，完成或失敗以提示告知）；做完前關閉或重新整理頁面會先提醒。寄出本身仍顯示「傳送中」。
- 後端讀信件串時圖片改為同時下載（一次最多 6 張），張數上限不變。
- 主資料每次寫入要提交到 GitHub（約 3～4 秒一筆），這次沒有改變，只是不讓使用者等。

## 2026-11-30 存檔改在背景進行，不再遮住整個畫面

- 原本跳「儲存中…」全畫面遮罩的存檔（新增案件、修改紀錄、確認修正、移動圖片、串接信件、確認完成、問題狀態、短網址、記事本、專案分配、行事曆便條、值日生、首頁背景、上下班設定等），改成背景進行：畫面上方只顯示「背景儲存中…」小標籤，可以繼續操作；存完前關閉頁面會先提醒。
- 保留遮罩：新增客戶別（下一步要用到結果）、寄信的「傳送中」、刪除、資料讀取。略過回信後清除備份圖片改為背景處理。
- 搭配的保護：存檔期間離開頁面不會被拉回來或被重畫；新增案件期間離開，完成後詢問是否撰寫信件，失敗可回到剛才填的內容；修改紀錄失敗保留打過的內容；避免重複送出（移動圖片、串接信件、便條、值日生會議）。
- 驗證：模擬後端的瀏覽器測試（延遲 4 秒、含失敗情境）、Node 測試、煙霧測試；未對正式資料做寫入測試。

## 2026-11-30 寄信改在背景寄送

- 寄出、排程寄出、儲存排程修改不再跳「傳送中…」全畫面遮罩。按下後立刻離開這封信（多封時跳下一封，否則回列表），上方顯示「信件寄送中…」，寄完用提示告知；寄完前關閉頁面會提醒。
- 寄送失敗會跳提示，按確定回到原信，收件人與內文保留；若正在寫另一封，失敗那封併進同一個寄信佇列。
- 寄送中的案件不能再開回信／寄信／編輯排程，避免重複寄出；「略過」不會移除寄送中那封的備份圖片。寄出後的狀態變更與修改紀錄仍在寄送成功後才執行。
- 問題回報的送出維持原本的遮罩。
- 驗證：模擬後端瀏覽器測試（成功、失敗還原、寫另一封時失敗）、Node 與煙霧測試；沒有實際寄信，排程寄出未在瀏覽器實測。

## 2026-12-01 補圖後狀態改為過稿中
- 案件 26110183：用修改紀錄的「補圖」備份圖片（不回信），狀態停在原本的，因為只有寄出設計師回覆信才會改狀態。
- site.js 新增 afterSuppBackup：補最新一輪且該輪有圖時，狀態改「過稿中」並標記修改完成；補舊輪次、已完成、暫停中不動。電腦上傳與 NAS 兩種補圖都適用。

## 2026-12-01 補圖一律勾選修改完成確認
- 修改輪次補圖且該輪有圖時一律打勾（含舊輪次、不論案件狀態）；狀態改過稿中仍只限最新一輪且非已完成／暫停中。

## 2026-12-01 辦公室翻身記：補上漏掉的可上榜同仁（謝榕反饋讀不到帳號）
- 謝榕反應進遊戲讀不到帳號、被當訪客——跟登入無關，是 `office-merge/logic.js` 的 `PEOPLE` 和 Worker 的 `OFFICE_MERGE_NAMES` 這兩份「可上榜名單」沒跟著補，`identify()` 比對不到名字就直接當匿名。
- 用正式後端 `pixelOfficeState`（公開、不用登入）查目前元宇宙已建立角色的全部同仁，核對後名單少了「陳雅筠」「謝榕」兩位，已補進 `PEOPLE`／`OFFICE_MERGE_NAMES`（兩邊要一起改，見 README）。
- 大廳闖關地圖、頭像載入都是看 `PEOPLE` 跑的（`home.js`／`chars.js`），不用額外改畫面，補完名單兩人就會自動出現在大廳、能抓到頭像。
- 驗證：`node office-merge/test.mjs` 通過；Worker `tsc --noEmit` 乾淨、`vitest run` 334 過 3 敗（敗的 3 項是既有、跟 NAS watcher／session 逾時有關，跟這次改的名單無關，不是我這次造成的）；本機用 mock 後端開大廳截圖，確認「陳雅筠」「謝榕」出現在尚未上榜列、頭像正常顯示。
- Worker 有改（`database-coordinator.ts`），需要有登入 Cloudflare 的電腦 `cd worker && wrangler deploy` 才會真的生效；這台 Mac 沒登入，部署麻煩你在 Windows 那台跑。

## 2026-12-01 元宇宙：連續上線天數不算假日

同仁反映假日不該算進連續上線。現在只算上班日：週末與國定假日沒上線不會中斷，上線也不累加。國定假日名單由後端提供（pixelOfficeState 的 streakCal），Worker 一併更新。先前已因假日歸零的天數沒有歷史紀錄，無法回補。

## 2026-12-01 辦公室翻身記：大廳改成所有同仁都排進地圖、不再顯示訪客剪影
- 使用者希望大廳地圖「所有同仁都排進名次」、「不要把每個人頭像都放訪客」。原本的設計是：沒有雲端存檔（還沒玩過）的人會被丟到地圖最下面另一排「大廳 尚未上榜」，用統一的透明人剪影、沒有名次號碼——謝榕、陳雅筠剛補進名單時也是這個狀態，10 位原本就在名單裡但還沒玩過的同仁其實也一樣。
- 改法：`home.js` 的 `ranking()` 現在幫每個還沒有紀錄的 `PEOPLE` 補一筆「第 1 關、進度 0」的預設資料，一起排進地圖名次；原本分開顯示的「尚未上榜」那排移除（邏輯上一定是空的）。沒登入的裝置訪客（不知道是誰）維持透明人剪影，這個不受影響。
- 效果：全公司同仁現在都會站在地圖上（還沒玩過的人會一起站在第 1 關、並列同一個名次），用自己的真實頭像，不會再看到一排灰色剪影。
- 驗證：`node office-merge/test.mjs` 通過；本機假後端開大廳截圖確認 14 位同仁（含陳雅筠、謝榕）都出現在第 1 關、頭像正確、名次正常並列；沒改到後端，不用重新部署 Worker。

## 2026-12-01 元宇宙：左上人物卡改版

使用者不喜歡原本斜切角、分格經驗條的樣式；改成比照角色頁面頁首：圓角漸層、圓形頭像掛等級膠囊、黃色狀態膠囊、平滑進度條。

## 2026-12-01 翻身記：大廳改為固定顯示目前排名

- 沒玩過的同仁不再出現在闖關地圖（撤回前一次「全員站上地圖」的改法）。
- 保留「大廳」區塊，改成固定在地圖下方、開始按鈕上方，顯示目前排名（名次、頭像、第幾關），打開首頁不用滑動就看得到；沒玩過的人不列在名單上。
- 還沒有任何排名資料時大廳隱藏。人數多時最多佔畫面高度約三分之一，超過可在大廳內捲動。
- 以本機示範資料在手機尺寸確認版面；`node office-merge/test.mjs` 通過。

## 2026-12-01 元宇宙：高等級稱號與外框、稱號收藏、排行榜、里程碑平台幣、同事介紹卡

- Lv.50／100／200／300／500 新增稱號與頭像外框（流光、星點、皇冠）。
- 稱號可收藏、自選掛名牌，另有 6 個隱藏稱號。
- 選單新增「排行榜・稱號」：等級、本週、連續上線、圖鑑。辦公室裡原本沒有公告欄，「本週撿最多」放在排行榜頂端。
- 每升 10 級發 10 點平台幣，舊等級全部補發（使用者決定）；下次該同仁讀存進度時入帳。後端另記認列次數，每天最多新增 100 次；帳本 ref `lvpay:名字:等級`，不重複發。撿拾次數仍由瀏覽器回報，上限只能限制灌水速度。
- 點同事人物打開角色介紹卡；管理者原本「點人物直接切換操控」改成卡片裡的「切換操控」按鈕。

## 2026-12-01 元宇宙：稱號加量、改下拉選單

等級稱號改成 Lv.10 起每 10 級一個（到 Lv.500），新增搞笑稱號；隱藏稱號擴充到 25 個（沖馬桶 8 個）。「我的稱號」改成下拉選單，下方顯示各類下一個目標。

## 2026-12-01 元宇宙：300 級以上頭像框特效加強

使用者覺得原本不夠酷炫：加上旋轉光芒、拍動的金色雙翼、環繞流星、升起的火星、脈動光暈、金色等級膠囊，左上卡片加金框與掃光；500 級為彩虹光芒加皇冠。

## 2026-12-01 元宇宙：頭像框特效從 100 級逐級增加、左翼方向修正

100／200／300／500 級特效逐級增加。左側翅膀原本沒有成功翻轉（圖片寫法錯誤），改成羽毛朝左。

## 2026-12-01 元宇宙：頭像框改成銅銀金白金彩虹五階

100 銅、200 銀、300 金、新增 400 白金、500 彩虹，特效逐級增加；500 級另加星河卡面、第二對翅膀、行星軌道、浮動皇冠與彩虹名字。

## 2026-12-01 元宇宙：零食與貓狗互動加入排行榜與稱號

排行榜新增「零食」「毛孩」分頁，各加 6 個隱藏稱號。從今天開始計算，不影響等級與平台幣。

## 2026-12-01 元宇宙：零食吃太多的反應

一天內從冰箱拿到第 5／10／15／20／25／30 個時，分別是打嗝、肚子變圓、跑不動、關廁所 5 分鐘（完全不能動）、昏睡 30 秒、變成一顆球。同事看得到，重新整理仍有效，隔天重算。新增稱號「肚子裡有宇宙」「腸胃急行軍」。

## 2026-12-01 元宇宙：下班後走動不再被拉回座位

企劃／專案同仁晚上走動時，人物會一直跳回座位。原因是後端留著白天的「在座」，畫面每次同步改成「加班」時順便把人物放回座位。現在只套用加班狀態與濾鏡、人物留在原地；五分鐘沒有走動或操作才鎖回下班。

## 2026-12-01 元宇宙：下班後不動也停在原地

企劃／專案同仁晚上停著不動時，不再五分鐘鎖回下班和座位；頁面開著就維持加班、人物留在原地。關掉頁面（或切到背景）約五分鐘後才回下班。

## 2026-12-01 元宇宙：看同事走路的延遲降低

位置同步改走獨立的即時轉送站（放在離連線入口近的地方），不再繞兩趟太平洋；部分同仁因身分比對太嚴、一直退回慢速同步，也一併修正。要重新整理頁面才會生效。

## 2026-12-01 辦公室槍戰重寫成打怪遊戲

原本的英雄搶點射擊對沒玩過射擊遊戲的人太難上手，依使用者要求整個重寫（舊版在 git 歷史，commit c308955c8 以前）：
- 拿機關槍打一波波的怪（圖沿用遠征隊），打倒拿金幣（第 1 波小怪 10），越後面越強、金幣越多，每 5 波魔王。
- 金幣升級武器（6 把、各 10 級）或買技能包（原本 5 包改成打怪用，新增影印分身、冷氣極寒、工程支援，共 8 包 24 招）。
- 手機是俯視角＋自動開火；電腦是第一人稱＋準心輔助自動開火。
- 最多 4 人合作（沿用對決的中繼房間），看得到彼此的武器、等級、技能包；倒下可互救。
- 紀錄跟著登入帳號存雲端（Worker 新增 `/minigames/fpssave`，**要部署 Worker 才生效**；部署前與沒登入時存在本機）。舊的 `/minigames/fps` 排行端點保留未用。
- 舊的單人職業關卡、5 對 5 搶點與對戰模式移除。說明與改法見 `fps/README.md`，規則測試 `node fps/test.mjs`。小黃知識庫同步改寫（同樣要部署 Worker）。

## 2026-12-01 辦公室槍戰介面與場景美術升級

使用者覺得場景和介面太簡陋，分兩輪換成手繪手遊風（用 Higgsfield 生圖，共花 73 點；使用者核准上限 90 點）。
- 圖示：8 個技能包各 3 招的金屬徽章、6 把武器、金幣、主選單主視覺（`fps/art/`），取代原本的 emoji。
- 場景：地板、牆（深色夜景／淺色白天）、天花板、桌櫃沙發柱子貼圖，場外道具、怪物出生法陣、電腦版手持武器圖（`fps/art/scene/`、`scene-art.js`、`viewmodel.js`）。
- 介面：標題字圖、金框面板與主按鈕（`polish.css`）；電腦版血條與技能鈕移到左下，避免蓋住手上的武器。
- 遊戲規則、數值、碰撞、連線與存檔格式沒有改，只動前端，不需要部署 Worker。細節與限制見 `fps/README.md`。

## 2026-12-01 辦公室槍戰改成黑線框明亮 3D 畫風

使用者覺得上一版手繪貼圖太像 90 年代遊戲、太陰暗，要黑線框、華麗的質感。
- 場景整個改成程式建模的黑線框大廳：大理石地板與紅毯、拱窗天空城市、金柱紅旗、吊燈；俯視角多了場外露台與花圃（`fps/scene-art.js`）。貼圖牆等舊圖刪除。
- 16 種怪物與 6 把武器改成黑線框立體模型（`kit.js`、`mobs3d.js`、`guns.js`），怪物外形和遠征隊原畫不完全相同。倒下時鏡頭拉高往下看。
- 31 個技能／武器／金幣圖示重畫（Higgsfield 花 38.75 點，兩輪合計 111.75，核准上限 120）。主選單主視覺與標題改用立體模型算圖（不花點數）。
- 介面改黑線金框、深色模式面板調亮；商店未擁有的項目改回全彩。
- 規則、數值、碰撞、連線與存檔格式沒改，只動前端，不需部署 Worker。版本參數升到 `v=5`。真手機觸控與流暢度、滑鼠鎖定、登入後雲端存檔尚未驗證。

## 2026-12-01 辦公室槍戰：地板調淡、怪物攻擊看得清楚

使用者回饋地板太花、看不清怪物攻擊。
- 地板改成低對比的單一綠色系，拿掉紅毯、金色大星徽與反光斑。
- 近戰改成出手前蓄力 0.45 秒：腳下紅圈、頭上紅色驚嘆號、怪物後仰，跑出範圍就打不到（出手頻率不變）。
- 遠程紙團改紅色加黑框、地上有落影；魔王重擊紅圈加深。版本參數升到 `v=6`。

## 2026-12-01 辦公室槍戰改成章節制長期養成

使用者想做長久的遊戲：原本武器與技能包很快買完，之後只剩空掃，後期怪血太厚打不動。
- 章節制：一章 5 波、第 5 波魔王，約 4～5 分鐘；怪物血量和金幣每章一起 ×1.6，打不動就回前面章節賺錢升級。通關開放下一章，首次通關獎勵較多。
- 武器等級沒有上限，每 10 級用「魔王結晶」突破（換外型與子彈顏色、暴擊、擊倒爆裂），商店可「連升」。
- 三顆技能鈕可跨技能包自由搭配，每招可用金幣升到 30 級。新增結晶解鎖的永久能力（血量、金幣、回血、移速、大招充能）與每日任務。
- 舊進度全部保留（金幣、已買的武器與技能包、1～10 級的價格不變），大家從第 1 章、0 結晶開始。排行榜改成比章節與通關時間，舊的波數榜不列入。
- 雲端存檔格式升到 `v:2`（`worker/src/minigame-board.ts`），舊畫面再存也不會蓋掉新進度；連線訊息版本 3，雙方版本不同會提示重新整理。小幫手知識庫同步改寫，要部署 Worker。版本參數 `v=7`。
- 平衡是用 `node fps/test.mjs` 的模擬調的（不放技能：第 12 章約 19 場、第 30 章約 85 場）。真手機觸控與流暢度、滑鼠鎖定、登入帳號的雲端存檔尚未實測。

## 2026-12-02 辦公室槍戰：大廳、招式聯動與平衡

使用者要一個看得到大家裝備與進度的大廳，並指出補血之類的招式效果太小、擔心大家只選某幾個特別強的武器和技能。
- 原本沒有跨武器的平衡機制（測試只確認每把武器都能推進）。改版前用模擬量到：同等級打第 8 章不放招，訂書機 16 場只過 3 場，其他武器過 14～16 場。
- 聯動：怪物有緩速、定身、標記三種狀態，招式負責上狀態，每把武器打某一種狀態傷害更高（+30%～+50%）。商店的「單體火力」數字會誤導，改成單體／群體／射程星點和聯動說明。
- 補血與護盾：回血超過滿血變護盾、有護盾傷害 +25%；多數回血招式加量（衝鋒由 40% 降為 30%，多了定身）；自然回血調弱（受傷 5 秒後、速度約六成）。
- 數值調整：訂書機、滑鼠雙槍加強，鍵盤霰彈槍略降；療癒訊號、投影砲台削弱，冷氣屏障、紙花地雷、冰咖啡、震地加強。
- 新增 `fps/balance.mjs` 平衡量測（模擬玩家在 `arena.mjs`，戰鬥規則抽到 `hero.js` 和遊戲共用）。調整後：六把武器和平均差 -6.7%～+2.9%，招式 -8.8%～+8.7%，大招 -4.5%～+3.0%。模擬玩家不會精準走位和配合隊友，這是大致不偏，不是絕對相等。
- 大廳（`fps/lobby.js`）：主選單直接顯示玩過的人，原排行榜併入；點人看全部裝備；有人開房可直接加入。在線狀態與房間碼只給登入的人（後端新增 `fps_seen` 表），紀錄多了頭像角色欄 `face`。
- 連線訊息版本 4，版本參數 `v=8`。要部署 Worker。真手機觸控與流暢度、滑鼠鎖定、登入帳號的線上大廳尚未實測。

## 2026-12-02 辦公室槍戰：前四波怪量增加、介面顏色加上層次

使用者回饋只有第 5 波怪夠多，前面太稀；介面配色太平，看不出強弱重點。
- 每波怪數：前四波由 20～38 隻改為 31～40 隻（第 5 波維持 44 隻加魔王），同時在場的上限提高一點；第 1 章怪的傷害降到 75%，讓 1 級新手武器仍打得過。一場時間約增加 15%。數值在 `fps/data.js` 的 `waveInfo()`。
- 顏色層次（`fps/polish.css`）：底層更暗、內嵌區塊（大廳、每日任務、章節）安靜下凹、可點的卡片浮起來；主要按鈕金色發光，次要按鈕綠色浮起，輕量按鈕只有框；金色只留給金幣與標題，結晶用紫色；商店卡片頂端依武器／技能包／能力分金、藍、紫色條；血條依剩餘量綠→黃→紅。
- 平衡量測與規則測試重新跑過仍通過。版本參數 `v=9`，只動前端，不需要部署 Worker。

## 2026-12-02 元宇宙：點自己改開角色介紹卡

點自己的人物不再跳出狀態小卡，改開角色介紹卡，狀態、心情用下拉選單，留言框在同一張卡裡。

## 2026-12-02 元宇宙：角色卡的狀態、心情選單改成遊戲風，送出後自動收合

狀態、心情的下拉改成卡片內展開的膠囊選項（帶圖示），選好或送出留言後卡片自動收起。

## 2026-12-02 元宇宙：人物卡關閉鈕移到人物欄右上角

卡片上方不再為關閉鈕留空，叉叉放在淺色人物欄右上角。

## 2026-12-02 元宇宙：不再顯示「離座」

離開座位在辦公室走動是一般狀態：名牌只顯示名字，其他地方照常顯示「在座」。

## 2026-12-02 元宇宙：在座不顯示狀態

狀態是「在座」時，名牌、左上角、角色卡都不再顯示狀態文字；用餐、下班、會議等其他狀態照常顯示。

## 2026-12-02 辦公室翻身記：同事互送「30 分鐘消除冷卻券」
- 大廳每位同事旁多了「送券」鈕：每人每天最多送 1 張（台北時間換日），收到的券可累積，每張保留 7 天，過期作廢。大廳上方顯示自己持有幾張與最近到期日；今天送過就停用並說明。
- 使用：點正在冷卻的產生器 → 「解除冷卻」面板最上面「用 1 張券消除 30 分鐘冷卻」（目前冷卻剛好 30 分鐘，等於直接解除）。
- 後端 `officeMergeTicket`（`worker/src/database-coordinator.ts`）在伺服器驗證登入、每日 1 張、7 天效期與重複使用；資料在 Durable Object，不寫 GitHub。Worker 測試與 `office-merge/test.mjs` 已補。細節見 `office-merge/README.md`。

## 2026-12-02 翻身記冷卻券：改成每天可送每位同事各 1 張
- 規則調整：不再限制每天總共送 1 張，改成「每天對同一位同事最多 1 張」，可同時送給不同同事。大廳只停用今天已送過的那位，按鈕改顯示「今天已送」。其他規則不變（收到累積、每張保留 7 天、不能送自己）。後端驗證以 送出者＋收券者＋台北日期 判斷。

## 2026-12-02 小幫手提醒收到的冷卻券（紅圈數字）
- 同事收到翻身記的冷卻券後，右下角小幫手頭像會出現紅圈數字（新券張數）；打開小幫手會看到「誰送了你幾張」與「去用券」連結，看過後紅圈歸零，之後收到的才再計算。後端 `officeMergeTicket` 新增 `op:'seen'` 與回傳 `fresh`、`freshFrom`。
- 大廳已送過的同事按鈕維持灰色停用（「今天已送」），隔天恢復。

## 辦公室槍戰：介面改成卡通遊戲風（2026-12-02）
- 依使用者給的參考圖（探險養成手遊）重做配色：底色改深藍紫（淺色模式為淡藍紫）；視窗標題是金橘緞帶；可點的卡片（武器、技能包、能力、大廳玩家、裝備格）一律奶油羊皮紙＋棕字＋黑粗框，商店卡片頂端依類型上橘紅／藍／紫色條；大廳、每日任務、章節這些內嵌區塊改成更深的下凹底。
- 按鈕分四種顏色：綠色白邊大按鈕＝前進（挑戰、加入、使用中），金色＝花錢（購買、升級、突破），藍色＝一般，灰色＝不能按。金幣與結晶改成深色膠囊，戰鬥中的上方列、隊友、血條也固定深色，淺色模式下浮在場景上也看得清楚。
- 只改 `fps/polish.css`（新區塊在手機規則前、手機縮小規則在檔尾）與 `index.html` 的樣式版本號（v=10）；遊戲規則與資料都沒動。已用桌機、手機直式與橫式、深淺色截圖逐頁看過。

## 2026-12-02 辦公椅賽車改成碰撞大亂鬥（kart/）
- 使用者要把辦公椅競賽改成 3D 碰撞更多、過程更刺激，不只是開到終點。全部在 `kart/index.html`。名稱改為「辦公椅大亂鬥」（元宇宙入口標籤、檔案路徑沒動，仍叫 kart／辦公室賽車）。
- **碰撞物理**：車與車改成有重量的彈性碰撞（新增擊退速度 kx/kz），高速側撞（相對速度>21）直接撞飛；`Q／F`（手機 💥 鈕）衝撞，0.6 秒內撞到的人一律撞飛、冷卻 4.5 秒；撞飛＝飛起來翻滾約 1.3 秒、速度剩 35%，之後 1.9 秒無敵避免連續被撞。
- **可撞的 3D 物件**：9 組紙箱堆（共 45 箱，被撞會飛、連鎖碰撞、飛得夠快會砸飛別的車，靜止一陣子沒人在附近就自己歸位）、9 個移動障礙（餐車、滾椅、影印機旋轉臂 3 種各 3 個，很重，高速撞上去會被撞飛；加班模式的車不受影響）、3 個跳台（衝過去飛起來，落地壓扁正下方的人）、5 處咖啡漬（打滑）、紙箱雨隨機事件（約 20～30 秒一次，領先者前方出現紅圈，1.7 秒後落下爆炸）。
- **新道具**（原有 4 種保留）：💣碎紙機炸彈（範圍爆炸）、🛡️氣泡膠膜（擋一次）、🎳保齡球（會彈牆、撞飛一排）、📢老闆點名（第 3 名以後才抽得到，叫走第一名）、🏢加班模式（第 5 名以後才抽得到，6 秒巨大化撞飛一切）。
- **積分**：名次分 10/7/5/4/3/2/1/0 ＋ 每撞飛一人 2 分 ＋ 4 秒內連撞加分；結算按積分排序，顯示撞飛數、衝線名次與撞飛王 👑。連撞 2～5 次會播「雙殺～五殺」語音（沿用槍戰的音檔）。
- **手感**：撞擊火花與飄字（撞飛！／BAM！／轟！／壓扁！）、短暫停格、鏡頭震動、空中翻滾與落地火花。
- **電腦車手**：會閃躲移動障礙、較不在意紙箱，旁邊有人就衝撞（難度越高越常），新道具各有使用時機。模擬 150 秒全電腦對戰沒有錯誤或 NaN；整場比原本慢約 10～15%（被撞飛的時間）。
- 驗證：headless Chrome 自動遊玩截圖（桌機＋手機橫式）、全電腦長時間模擬。手機實機觸控與效能未測。測試掛鉤 `?debug=1` 的 `window.KART` 新增 doRam／hitKart／explode／PROPS／MOVERS 等；`me.ai` 設值會讓玩家改由電腦操作（僅測試用）。
- 小幫手知識庫 `game_kart` 已改寫，需部署 Worker 才生效。

## 2026-12-02 辦公椅大亂鬥：地形高低差、獎金車庫、戰績戰力（kart/）
- **地形**：賽道沿線有起伏（最高約 12、最低約 2 單位，起終點平順接回），地板改成高度網格；路面、加速板、咖啡漬、跳台、紙箱、可撞物、建築柱、告示牌、特效飄字都貼著地形高度。下坡自然加速、上坡減速，椅子依坡度前後傾，影子貼地，鏡頭有地形間隙保護；電腦車手依坡度調整目標速度。大廳挑高改為 46。
- **畫面質感**（參考滑雪遊戲）：暖色太陽光、高速時視角加寬（FOV）＋周邊暈影與放射速度線、空中飄動的光塵。
- **獎金**：賽後依「名次獎金（400／250／150／80／50…）＋撞飛每人 10＋連撞＋完賽」結算，乘難度（0.8／1／1.3）與圈數倍率；每日首勝 +200；每日 3 個任務各有獎金。
- **車庫／商店**（選單與結算頁都進得去）：5 項椅子改裝（引擎、加速器、輪組、衝撞模組、防撞護甲，各 5 級）、起跑道具（開局自動帶一個，用掉才扣）、7 款塗裝；職稱 實習生→老闆。
- **大廳戰績**：選單顯示職稱、累計收入、出賽／冠軍場數、⚔個人戰力（基礎 100＋改裝每級 60＋冠軍每次 8＋撞飛每 5 人 1＋塗裝每款 10），車庫頂端列出最近 10 場紀錄。
- 存檔在瀏覽器 localStorage（`kartSaveV1`），換裝置不會帶走；尚未做雲端存檔與跨同事排行。
- 驗證：headless 全電腦模擬無 NaN、結算與車庫截圖、起跑道具與改裝倍率生效。手機實機未測。

## 2026-12-02 辦公椅大亂鬥：雲端存檔與同事戰力排行
- 登入網站的人，車庫的金幣、改裝、塗裝、戰績會同步到帳號（Worker 新增 `/minigames/kartsave`，資料在 MinigameBoard 的 `kart_save` 表，不進 Git）；換電腦會帶著走。衝突以版本號大的為準，伺服器會把各欄位夾在合理範圍內。沒登入仍只存這台裝置。
- 車庫新增「同事戰力排行」（前 10 名，顯示職稱、出賽、冠軍、撞飛）與雲端同步狀態。本機存檔鍵改成依帳號區分（`kartSaveV1:名字`），避免同一台電腦換帳號互相蓋掉。
- 小幫手知識庫 `game_kart` 補上地形、獎金、車庫、戰力與雲端存檔說明（部署 Worker 後生效）。
- 驗證：Worker tsc 與 351 項測試通過；headless 以模擬後端驗證上傳內容與排行顯示。尚未用真實登入帳號實測。

## 2026-12-02 辦公椅大亂鬥：車庫介面翻新、全面去除 emoji 圖示（kart/）
- 車庫改成遊戲面板：標題列（金幣、個人戰力、職稱晶片）、六個分頁（改裝、道具、塗裝、任務、戰績、排行）、固定高度內容區可捲動、底部返回鈕與雲端同步狀態。改裝以分段能量條顯示等級與目前加成。
- 道具、改裝、HUD（道具欄、衝撞鈕、漂移／煞車鈕）、說明文字、結算頁的皇冠，全部改用內建 SVG 圖示，不再用 emoji。
- 修正：所有全螢幕面板（選單、結算、車庫）內容太高時頂端被截掉；現在從頂端開始捲動。
- 驗證：headless 截圖六個分頁、手機直式、道具欄與結算頁，無錯誤；結算獎金與雲端上傳照常運作。

## 2026-12-02 辦公椅大亂鬥：大廳旋轉展示台（kart/、worker/）
- 選單最上方新增 3D 旋轉展示台：角色坐在自己的椅子上緩慢旋轉，旁邊顯示職稱、個人戰力、五項改裝等級條、塗裝、起跑道具、出賽／冠軍／撞飛與最近一場成績。◀ ▶ 可切換成其他同事（來自雲端排行）。
- 雲端存檔多記「角色名」，排行回傳每人的塗裝、改裝等級、起跑道具、角色，所以同事的椅子裝備看得到；沒登入時只看得到自己。
- 驗證：Worker tsc 通過；headless 截圖自己與同事兩個展示（紫色塗裝、不同改裝等級）。手機實機未測。

## 2026-12-02 辦公椅大亂鬥：跳躍、椅子外型進化、首頁整理（kart/）
- 新增跳躍：電腦按 J（或 V）、手機新增「跳」鈕，小跳一下，空中不會被紙箱、推車、別的車擋住，冷卻 0.9 秒。
- 椅子外型隨改裝總等級進化：基本款→改良款（頭枕、扶手墊）→競速款（尾翼、側保桿）→火箭款（火焰噴口、底部光環）→傳說款（皇冠、星星、金環）。車庫改裝頁顯示目前外型與下一階段；大廳展示台與賽車都會依等級長出對應外型。
- 首頁：移除「我的角色」選擇列與職稱／戰力文字（展示台已有）；角色綁定個人，登入者用自己的角色、沒登入是透明人。底部按鈕與「出發」之間加大距離並加虛線分隔，新增「戰績與排名」入口（和「車庫／商店」並排）。
- 小幫手知識庫 `game_kart` 補上跳躍、外型進化、角色綁定（部署 Worker 後生效）。
- 驗證：headless 模擬連續跳躍無 NaN、截圖傳說款外型與車庫頁。手機實機未測。

## 2026-12-02 設計師回覆信取消改註記「尚未發信」，下次發信自動帶入圖片（site.js、worker/）
- 設計師選擇 NAS 路徑回信後，若在信件編輯器按「略過，回案件列表」取消，這次背景備份進雲端的圖片不再刪除，而是改為呼叫 Worker `markCaseDesignImagesUnsent` 在修改紀錄圖片項目上註記 `unsent: true`（尚未發信）。
- 下次重新開啟設計師回覆信時，選單最上方會直接出現「帶入上次未發信的圖片（N 張）」，點選即可直接帶入雲端已備份的圖片進編輯器、不必重新上傳。只有這個選項會帶入未發信圖片；改選「同上次路徑」或「選擇 NAS 資料夾」時不會帶入（圖片仍保留在修改紀錄）。
- 實際寄出回覆信後，`afterDesignerSend` 會自動清除該輪圖片的 `unsent` 註記。
- 驗證：`node --check site.js`、`node tools/stamp.cjs`、`backend/test/v5-reply-flow.test.mjs` 9/9 通過、Worker `tsc --noEmit` 通過。

## 2026-12-02 小幫手冷卻券提示的「去用券」按鈕跑版修正

- 「去用券」是連結而非按鈕，被當成一般文字連結（有底線、比旁邊按鈕矮）；統一按鈕樣式讓兩顆按鈕等高對齊。

## 2026-12-02 尚未發信的圖片只給設計部看，並補 Worker 測試（site.js、site.css、worker/test）
- 審查上一筆「取消回信改註記尚未發信」發現：保留下來的圖片會直接出現在案件詳情的修改紀錄，專案負責人也看得到設計師根本沒寄出的圖。
- 現在 `unsent` 的圖片只對設計部／管理者顯示，並加上虛線外框與「尚未發信」標示；其他人（專案負責人等）不會看到。`shownImages()` 統一過濾，詳情頁與修改紀錄彈窗都套用。
- 補 Worker 測試：沒有 media.manage 被擋、缺網址不能標記、標記與重複標記、寄出後清除只動註記不動圖片。
- 更正上一筆紀錄的說明：只有「帶入上次未發信的圖片」會帶入，同上次路徑／NAS 資料夾不會。

## 2026-12-02 新增後端雲端自動發布流程（.github/workflows/deploy-worker.yml）
- 新增雲端自動發布設定檔：當後端資料夾有更新推送到主分支時，雲端會自動執行型別檢查並發布後端伺服器，也支援在網頁上手動觸發；電腦關機時也能透過雲端完成前後端更新。

## 2026-12-02 尚未發信的圖片超過 14 天自動清除（worker/、site.js）
- 取消回信後保留的「尚未發信」圖片，14 天內沒寄出就會自動從修改紀錄清掉（一般圖片不受影響）。滑鼠停在圖片上會提示。
- 做法：標記時記下時間（`unsentAt`）；Worker 排程每 6 小時最多掃一次（`purgeStaleUnsentImages`）。舊的標記沒有時間，從第一次掃描當天起算 14 天寬限。
- 補 Worker 測試：13 天不清、6 小時內不重複掃、超過 14 天只清尚未發信的那張。需要 `wrangler deploy` 才生效。

## 2026-12-02 CLAUDE.md 補上雲端與本機分工

Worker 已改為推到 `main` 自動部署，因此在 `CLAUDE.md` 新增一節說明：日常以雲端（手機）為主、本機為備援，哪些事雲端能做、哪些仍要本機或公司 iMac，以及避免兩邊互相蓋掉的習慣。只動文件，沒有改程式。

## 2026-12-02 管理者後台切換分頁加速（json_database_admin.html）
- 操作紀錄、權限總覽、狀態與心跳診斷、小幫手四個分頁改為「有上次載入資料就直接秒開畫面，同時在背景靜默更新最新資料」，避免每次切換分頁都要清空重等約 1 秒；背景請求回來時若已切換到其他分頁也不會蓋掉目前畫面。


## 2026-12-02 小遊戲同事名單補上新同事
- 問題：新加入的同事在小遊戲裡讀不到（辦公室賽車、大顆足球賽的人物名單，辦公室翻身記的同事與闖關榜，辦公室槍戰的人物選單，都是寫死的名單，沒跟上角色工坊）。
- 做法：賽車、足球、槍戰、翻身記（前台 logic.js 與 Worker 的 OFFICE_MERGE_NAMES）補上陳雅筠、謝榕、傅思凱、古晟如、周鈴真、朱祖翎、王穗紜、邱品豪；賽車與足球另外在雲端人物清單載入後自動加入新名字（辦公室對決與槍戰本來就會）。槍戰的快取版號 v=9 → v=10。
- 之後再加同事：翻身記要同時改 office-merge/logic.js 的 PEOPLE 與 worker 的 OFFICE_MERGE_NAMES 並部署 Worker。

## 2026-12-02 元宇宙班長處罰名單補上新同事
- 檢查元宇宙與遠征隊、截稿倒數、廢紙投籃的同事名單：元宇宙人物本來就會從雲端角色清單自動加入新同事；遠征隊是固定五位劇情角色、截稿倒數與廢紙投籃靠登入帳號，沒有名單，這三個不用改。
- 唯一漏掉的是元宇宙「班長：處罰」的對象下拉選單只列舊名單，已改成也列出雲端新增的同事（不含「設計測試組」）。

## 2026-12-02 資料庫後台「設計列表」精簡重整（json_database_admin.html）
- 移除已整合至多元宇宙人物管理的欄位與區塊：頭像連結、頭像大圖連結、分享音樂、音樂起始秒數、前台對話框與限時動態小卡。
- 設計列表卡片精簡為「01 基本與組別設定」「02 技能與表單預設」「回信範本」；儲存時自動保留原資料庫中既有媒體欄位值，不會清空舊資料。

## 2026-12-02 資料庫後台「設計列表」補上稱呼對照與簽名檔管理（json_database_admin.html、worker/）
- 在設計列表每位設計師卡片新增「04 稱呼對照設定」（對方名字對應信件稱呼，可新增／刪除）與「05 簽名檔設定」（簽名檔名稱、設為預設與內容，可新增／刪除），並將「03 信件範本設定」一併整合在同一頁管理。
- 後端 `adminDesignerSave` 同步支援儲存 `稱呼對照`、`簽名檔清單` 與 `預設簽名檔`，推上主分支後由雲端自動發布。

## 2026-12-02 資料庫後台「設計列表」頭像、稱呼對照、簽名檔與分頁介面翻新（json_database_admin.html）
- 頭像改為優先讀取多元宇宙最新頭像快照（載不到時再退回舊頭像連結）。
- 修正稱呼對照資料讀取與儲存格式（對齊陣列格式，正確帶出既有稱呼對照資料）。
- 簽名檔改為所見即所得的視覺編輯區，直接顯示排版與圖片並可直接修改文字，不再顯示原始語法。
- 設計師卡片改為四個分頁頁籤（基本與技能／信件範本／稱呼對照／簽名檔），大幅縮短頁面高度、提升閱讀與設定效率。

## 2026-12-02 資料庫後台「設計列表」整合多元宇宙人物設定（json_database_admin.html）
- 載入設計列表時同步讀取多元宇宙狀態（`pixelOfficeState`），在每位設計師卡片新增「多元宇宙」頁籤。
- 可直接在卡片內檢視與修改該設計師在多元宇宙中的目前狀態、心情、人物對話氣泡、音樂分享（網址與顯示名稱）以及管理／刪除多元宇宙限時動態，按「儲存變更」一併同步寫回多元宇宙。

## 2026-12-02 後台設計師卡：頭像、簽名檔編輯框、卡片置中
- 設計師卡頭像：原本用的網址 `/api/avatar/名字.png` 後端根本沒有這個路徑，永遠退回舊的「頭像連結」。改用前台同一個 `/avatar/名字?v=快照版本`（版本取自 pixelOfficeState 的 avatars），這樣新造型快照一存就會更新。
- 簽名檔：編輯框原本只有細邊線、看起來不像可編輯，內容太寬時被截。改成虛線框（點進去變實線）、上方加「點下方框內即可直接編輯文字」提示，框內表格與圖片限制在框寬內，高度上限 640。
- 版面：設計師卡清單加上最大寬度 1320 並置中，寬螢幕不再整片靠左。

## 2026-12-02 修正資料庫後台開不起來
- 原因：加入「多元宇宙限時動態刪除」時（commit 6185e5aff）在非 async 的點擊處理函式裡用了 await，整份後台腳本語法錯誤，頁面完全無法執行。
- 修正：該點擊處理函式改成 async。已用本機頁面確認不再有語法錯誤、能顯示登入檢查畫面（沒有登入所以沒看到內容）。

## 2026-12-02 後台設計師卡版面改為整寬
- 原因：設計師卡內容區是 3 欄格線，而各分頁（基本與技能、信件範本…）只佔其中 1 欄，內容擠在左邊三分之一、右邊大片空白。
- 修正：各分頁改成橫跨整個卡片寬度；「基本與技能」的兩個區塊並排填滿，其他分頁單欄整寬。同時取消前一次加的卡片最大寬度，讓卡片和上方輪值區等寬。

## 2026-12-02 翻身記：倍數點擊 ×2／×4（取代機台連點鈕）
- 能量旁新增「×1」切換鈕：×2 花 2 點能量直接出高一階物品，×4 花 4 點出高兩階，少點幾下、合成不手酸。每點仍照能量與連點次數計，平衡不變。

## 2026-12-02 翻身記：倍數點擊分關卡解鎖
- ×2 要到第 25 關、×4 要到第 50 關才能用，沒到時點「×1」鈕會提示解鎖關卡。

## 2026-12-02 元宇宙：角色頁管理者工具改成和音樂、限時動態一樣的欄位

管理者工具裡的聖誕節場景、上下班、班長處罰各自成一個彩色標題欄位，並把「升級特效（測試）」按鈕搬進來。

## 2026-12-02 元宇宙：個人卡片加入「角色設定」入口

點自己的人物打開的卡片關閉鈕下方多了齒輪「角色設定」圖示，按下去開啟角色設定頁（音樂、限時動態等）。

## 2026-12-02 翻身記：倍數點擊剩餘次數不足自動降級、大廳地圖點人物進關
- 倍數點擊（×2／×4）時，若產生器剩餘次數不夠，不再跳「無法點選」，改成自動降到剩餘次數內最大的倍數（剩 1 次就出 ×1、剩 2～3 次出 ×2）；能量也只扣實際使用的倍數。`logic.js` `spawn` 回傳多了實際倍數 `mult`，測試已更新。
- 大廳（首頁）的地圖與排名上，點任何一位人物就直接關閉首頁、進入關卡（與「開始遊戲」相同；讀取進度中時不動作）。送券按鈕不受影響。

## 2026-12-02 公開庫歷史清理（移除資料類檔案）
- 用 `git filter-branch` 把公開庫歷史中的 `backend/data/db.json`、`data/database_archive.json`、`backend/data/audit-log.json`、`backend/data/do-backup.enc.json`、`backups/`、`EMC-ART-Pixel-Office/source-history.bundle` 全部移出（`upload/` 不動）。commit 數 23837 → 5741，倉庫約 604 MB → 271 MB；最新版內容只少了 `backups/` 兩個檔案。
- 已強制更新 `main` 與 tag `pixel-office-2d-final`，其他分支沒動。舊歷史的完整備份在這台 iMac 的 `~/Documents/repo-backup-2026-12-02/`（`old-history.bundle` 與 `backups/`）。
- 其他電腦（Windows、NAS 監看程式主機）必須重新 clone，或 `git fetch origin && git reset --hard origin/main`，否則下次推送會把舊歷史推回去。另需向 GitHub 客服申請清除舊 commit 的快取。
- 過程教訓：filter-branch 還在背景跑時不可對同一副本執行 gc（第一次因此失敗）；完成通知可能早於實際完成，要看紀錄檔的 EXIT。

## 2026-12-03 翻身記：地圖上點人物真的能進關
- 上一次加的「點人物進關」在地圖上無效：地圖人物群 `.crowd` 設了 `pointer-events:none`，點擊穿透到下面。補上 `.crowd .climber{pointer-events:auto}`，並用本機預覽實測點地圖人物會關閉闖關榜進入遊戲。

## 2026-12-03 翻身記：排名區點人物不進關
- 首頁下方排名區（大廳）點人物不再進入遊戲，只有地圖上的人物點了才進關。

## 2026-12-03 元宇宙：新增柔和圓潤風預覽

在元宇宙網址後加 `?style=soft` 可預覽新畫風（參考等角斜視的柔和卡通場景）：沒有黑外框、地板與燈光偏暖、家具邊角更圓。不加參數時畫面完全不變，只是先讓大家比較，之後再決定要不要全面改版。

## 2026-12-03 元宇宙柔和風預覽：等角鏡頭＋咖啡色線條

`?style=soft` 預覽再往參考圖靠近：鏡頭改成斜 45 度的等角視角，家具外框由黑色改成咖啡色。不加參數的預設畫面不變。接下來要用 AI 生圖做家具與地板的手繪質感貼圖。

## 2026-12-03 元宇宙柔和風預覽：辦公桌與地板換成手繪圖

`?style=soft` 預覽現在辦公桌和地板都是可愛的手繪圖片（藍色桌、咖啡色線條），鏡頭固定在斜 45 度、不能旋轉。人物維持原樣。椅子、盆栽、書櫃等其餘家具之後陸續換。不加參數的預設畫面不變。

## 2026-12-03 元宇宙柔和風預覽：不顯示聖誕佈置

`?style=soft` 預覽時一律不顯示聖誕裝扮與特效（聖誕節才會出現），不影響一般畫面與管理者的聖誕開關。

## 2026-12-03 元宇宙柔和風預覽：辦公桌改成背靠背藍桌與正確電腦

`?style=soft` 預覽的辦公桌重做：沿用現在 3D 的深藍桌面與金屬灰桌腳，背靠背排列；設計部前面那組（3 欄×2 排共 6 張）是 iMac，其他是筆電；有人坐在位子上螢幕才會亮，沒人是黑的。其他家具（椅子、盆栽、書櫃…）與米色／木色桌之後再換。

## 2026-12-03 元宇宙柔和風預覽：桌子重新對齊、地板改灰階

`?style=soft` 預覽修正：辦公桌回到精準的背靠背排列（六張一組對齊），桌上的電腦（設計部前面是 iMac、其餘筆電）貼齊桌面；地板由橘色改成灰階，鏡頭仰角微調成跟手繪圖一致。

## 2026-12-03 元宇宙柔和風：電腦與椅子改用「對準鏡頭」的手繪圖（僅 `?style=soft` 預覽）
- 電腦（iMac／筆電）：先用 3D 場景的同一個鏡頭渲染參考圖，再請 AI 依參考重畫，所以螢幕面、機背面的角度和桌子一致；上排背對鏡頭畫機背，下排畫螢幕，有人入座才亮。
- 辦公椅、會議椅改用手繪椅圖（正面／背面，東西向左右翻轉），原 3D 椅子網格隱藏但仍可點選入座，椅子隨人員離座一起隱藏。
- 貼圖改用 `SOFT_DEF`（寬高＋地面中心錨點）定位，取代舊的寬度比例表。
- 尚未換：柱子、馬桶、洗手台、植物／書櫃（下一輪）。

## 2026-12-03 元宇宙柔和風：修正椅子／電腦被裁切、線條加深（僅 `?style=soft` 預覽）
- 手繪圖錨點以下的部分（椅腳、筆電前緣）原本陷進地板／桌面被裁掉；改成貼圖下半段沿視線方向前拉到地面／桌面高度，畫面位置不變、不再裁切。
- 外框顏色與手繪圖的深色線條都加深。

## 2026-12-03 元宇宙柔和風預覽全部取消
- 使用者評估效果不好，已還原 `?style=soft` 相關的全部改動（柔和風程式、`pixel-plaza/assets/soft/` 手繪圖、對應維護說明）。元宇宙回到原本 3D 畫面，沒有其他變動。

## 2026-12-03 朱祖翎登入元宇宙出現「同步失敗：找不到這位同仁」
- 原因：朱祖翎（企劃部）的角色已發佈、畫面上看得到，但後端的元宇宙座位清單（`pixel_office_staff`）沒有她，位置同步被擋。
- 修正：比照謝榕的一次性補登，新增 `seedStaffLivia`，行事曆同步每分鐘會把她排進下一個空座位、狀態在座（補完就不再執行）。Worker 推上 `main` 後自動部署，約一分鐘內生效，她重新整理元宇宙即可。

## 2026-12-03 元宇宙同仁自動入座（不必再一個一個補登）
- 企劃部／專案部／呈鈺顧問同仁只要在設定表有名字，第一次在元宇宙操作（位置同步、進度等）時，若還沒排進座位清單，後端會自動排進下一個空座位、狀態在座，不再出現「同步失敗：找不到這位同仁」。座位滿了才會維持原本的錯誤。
- 實作：`seatStaffFromSettings`（`characterSeatFor` 改用同一段）；先前針對朱祖翎的一次性補登保留，無害。

## 2026-12-03 午餐探險隊互動回饋平台幣（Worker 新增 lunchReward）
- 午餐探險隊（map.emc-art.com，另一個 repo `map-emc-art`）同仁送出評分／評論／照片，後端依規則入帳平台幣：評分 +2、評論 +2（心得至少 2 字）、每張照片 +4（每則留言最多 3 張），每人每天最多 30 點（台北時間換日）。
- 新 action `lunchReward`（`worker/src/database-coordinator.ts`）：只有帶 `COIN_SERVICE_KEY` 的呼叫端（午餐探險隊的 Worker）能用；以登入帳號（email）對到設定表的持有人，沒有錢包的帳號略過；每個項目一個 ref（`lunch:<留言id>:rate／comment／photo:<照片id>`），同項目不會重複給，刪除重寫也不會再領。帳本 memo 為「午餐探險隊：評分／評論／照片」。
- 測試：`worker/test/index.test.ts` 新增「rewards lunch-map activity…」。完整測試跑一次有 1 項（rejects anonymous…）因 5 秒逾時失敗，單獨重跑與基準版都通過（負載造成）。
- 上線條件：午餐探險隊 Worker 需設定同一把 `COIN_SERVICE_KEY`（`wrangler secret put COIN_SERVICE_KEY`，或 Cloudflare 儀表板）；沒設定時只是不給回饋、留言照常。

## 2026-12-03 午餐探險隊「回報問題」也給平台幣
- `lunchReward` 新增 `report:true`＋`reportKey`（店家id:回報類型）：回報問題 +2，同一人對同一家店同一類型只領一次（撤回再送不重複），仍計入每日 30 點上限。測試已補。

## 2026-12-03 午餐探險隊回饋：2 小時內只算一次
- `lunchReward` 加防刷：同一人 2 小時內只有一則留言／一項回報會給平台幣，其他在 2 小時內送出的不給（回 `reason:'cooldown'`）；同一則留言／回報補上的照片、評論不受影響。仍保留每日 30 點上限與每項只領一次。測試已更新。

## 2026-12-03 小黃推廣午餐探險隊（平台幣回饋）
- 使用者要求推廣午餐探險隊：滑過氣泡與主動彈出各加一張「午餐探險隊」卡片（`site.js` 的 `lunchPromo()`，點了開 map.emc-art.com），主動彈出每天最多一次、推到 2026-12-31 為止；`FEATURE_TIPS` 加一句獎勵說明；知識庫「午餐地圖」加上平台幣回饋說明（評分／評論／回報 +2、照片每張 +4），防刷規則細節不寫進知識庫。
- 依使用者決定：不發系統公告、不列入【同仁】系統更新。

## 2026-12-03 午餐探險隊回饋：同一家店只回饋一次
- `lunchReward` 新增 `storeKey`：同一人對同一家店只回饋一次（DO storage `lunchStore:<持有人>:<店家id>` 記下第一次的留言／回報），之後再留言、再回報同一家都不給；同一則留言補上的照片、評論不受影響。與 2 小時一次、每日 30 點、每項只領一次並存。測試已補（冷卻規則會先擋，所以這條在測試裡沒有單獨隔離驗證）。

## 2026-12-03 午餐探險隊推廣卡片改為最優先
- 小幫手已換成四隻寵物，但氣泡／主動彈出走同一套（`asHelper`），不是下架造成沒看到。實際原因：手機沒有「滑過」氣泡，只靠主動彈出（載入 9 秒後、之後每 9 分鐘一則），而推廣卡排在未讀公告後面。現在把「午餐探險隊」卡片排在最前面（主動彈出與滑過氣泡都是），每天第一次先彈它。

## 2026-12-03 小幫手視窗：「辦公室翻身記」右側新增「午餐探險隊」按鈕
- 寵物小幫手聊天視窗底部原本只有一顆橘色「辦公室翻身記」，現在改成並排兩顆，右邊是綠色「午餐探險隊」（帶登入資訊開 map.emc-art.com，做法同左側選單「午餐地圖」）。`site.js`（`lunchUrl()`、`.as-links`）、`site.css`。

## 2026-12-03 午餐探險隊回饋改用專屬金鑰 LUNCH_SERVICE_KEY
- `COIN_SERVICE_KEY` 設好後看不到內容，且服裝生成器也在用。`lunchReward` 另外接受 `LUNCH_SERVICE_KEY`（午餐探險隊專用、自行產生隨機字串），舊金鑰仍可用。未加入 `secrets.required`，沒設也不會讓部署失敗。

## 2026-12-03 元宇宙等級里程碑獎勵 10 點改 5 點
- 每升 10 級的平台幣回饋由 10 點降為 5 點（`PIXEL_LEVEL_COINS`）。已發出的獎勵不追回；補發舊等級時按新金額 5 點。小幫手知識庫同步更新。

## 2026-12-04 元宇宙：連續上線天數跳來跳去

原因：天數原本只記在各台電腦／手機的瀏覽器裡，誰最後回報就以誰為準。改成伺服器合併計算（同一天取大者、接得上就加一），本機再跟上伺服器的數字。已經被蓋掉的舊天數不會自動補回。

## 2026-12-04 新小遊戲：辦公室丟鼠大賽（第一版）
- 新資料夾 `mouse-toss/`（單檔 `index.html`，three.js），1 對 1 打電腦：隔著一排辦公桌丟滑鼠，血量歸零就輸。
- 橋段：老闆巡視（巡視中走動或丟東西扣血）、咖啡（跑快但手抖）、電競滑鼠（三發強化）、紙箱掩體（打爛掉道具）、連中兩下被線纏住、60 秒後下班鐘響（丟速加倍）。
- 電腦 WASD／右鍵移動、滑鼠瞄準；手機左下搖桿、點對面丟。深淺色跟網站按鈕。入口在元宇宙的小遊戲清單。
- 尚未做：雙人連線、部門大招、觀戰丟零食、戰績榜。

## 2026-12-04 辦公室丟鼠大賽：瞄準提示、老闆改用傅思凱
- 電腦移動滑鼠時，腳下有一條流動箭頭指向游標與準星（可丟＝橘、冷卻中＝灰、老闆巡視＝紅）；左鍵或手機點擊時在目標處閃一個橘圈。
- 巡視的老闆改用傅思凱的角色圖，頭上掛「老闆」字樣。角色圖加快取，再開一場不用等載入。

## 2026-12-04 辦公室丟鼠大賽：光影、嘲諷口白、勝利演出
- 拿掉瞄準箭頭，只留準星圈與點擊提示圈。
- 加光影：物件陰影、人物腳下陰影、天花板燈光暈、窗戶光帶、漂浮光塵、滑鼠拖光、打中閃光與鏡頭震動。
- 打中對手時，丟的人冒嘲諷泡泡並出聲（目前用瀏覽器內建中文語音）。
- 勝利時鏡頭推近勝利者，人物發抖喊「還有誰～～～」，之後才出結束畫面。
- 背景音樂與正式音效、配音尚未生成（等使用者確認 Higgsfield 點數）。

## 2026-12-04 辦公室丟鼠大賽：背景音樂、特效音、男女聲中文配音
- 以 Higgsfield 生成 `mouse-toss/audio/`：背景音樂兩首（選單可選放克／俏皮／關）、特效音 8 個、嘲諷 8 句加「還有誰～」的男聲與女聲各一套。移除瀏覽器機械語音與合成嗶聲。
- 說話的角色依性別自動用男聲或女聲（預設女聲名單比照元宇宙，其他人男聲），選單的角色旁可手動切換並試聽。口白播放時音樂自動壓低。
- 手機直式的勝利鏡頭拉遠，避免泡泡超出畫面。

## 2026-12-04 辦公室丟鼠大賽：配音改成中文母語神經語音
- 原本 Higgsfield 英語系聲線念中文有外國腔，嘲諷 8 句與「還有誰～」全部重做（微軟 Edge 神經語音，工具 msedge-tts 只裝在暫存資料夾）。
- 女聲：zh-TW-HsiaoChenNeural（台灣腔）。男聲：zh-CN-YunxiNeural（中國腔）；台灣腔男聲 zh-TW-YunJheNeural 這次服務一直沒回傳音訊，之後可再試著替換 `audio/t1~t8.mp3`、`who.mp3`。

## 2026-12-04 辦公室丟鼠大賽：男聲配音拿掉，只留台灣腔
- 移除中國腔男聲音檔（`audio/t1~t8.mp3`、`who.mp3`）。只剩台灣腔女聲；男角色打中人與勝利時只出泡泡文字、不出聲（音樂與特效音照常）。選單角色旁的按鈕改為「女聲／無配音」，可自行切換。

## 2026-12-04 辦公室丟鼠大賽：配音換成 Seedance 生成的男女對白
- 先前的合成語音沒有情緒、語速慢。改用 Higgsfield Seedance 2.5 生成一段 30 秒台灣腔男女對白影片，只取聲音剪成 10 段（使用者試聽同意後接進遊戲）。
- 男聲 5 句：就這？／回去練練吧～／哎唷，不好意思啦！／加班加到手軟了嗎？／你的滑鼠是裝飾品喔？ 女聲 4 句：回去練練吧～／不好意思啦～／加班加到手軟了嗎？／你的滑鼠是裝飾品喔？ 泡泡字幕跟著聲音內容，沒有聲音的舊句子移除。
- 「還有——誰～～～」只有一版，男女角色共用；勝利結算卡延後到 5.4 秒出現，讓長音播完。重開或回選單會停掉正在播的語音。
- 男聲恢復，選單角色旁按鈕改為「男聲／女聲」。音檔 `mouse-toss/audio/m_*.m4a`、`f_*.m4a`、`who.m4a`，舊的 `f_*.mp3` 移除。
- 沒用到的片段：女聲沒有「就這？」；「這麼大一個人也閃不掉喔」前後半聽起來像兩個不同聲線，先不放。
- 分句內容用本機 faster-whisper（只裝在暫存資料夾）辨識核對。

## 2026-12-04 辦公室丟鼠大賽：補女聲名單
- 陳雅筠、謝榕、周鈴真、朱祖翎、王穗紜預設改為女聲。

## 2026-12-04 辦公室丟鼠大賽：背景音樂換成三首高級感遊戲配樂
- 以 ElevenLabs Music v2.5 重做三首 90 秒純演奏配樂：管弦（競技場對決）、爵士（真樂團放克）、電子（合成器＋弦樂）。選單「音樂」改為 管弦／爵士／電子／關，預設管弦。
- 檔案 `mouse-toss/audio/music1~3.mp3`（換新檔名避免瀏覽器沿用舊快取），舊的 `bgm1.mp3`、`bgm2.mp3` 移除。

## 2026-12-04 辦公室丟鼠大賽：戰績紀錄與排行榜
- 補上先前提案的戰績榜：勝場、最準（命中率）、最會閃（閃躲率）、被老闆抓最多、最快下班；命中與閃躲要累計滿 20 次才列入。選單與結算卡都有「戰績榜」按鈕，結算卡顯示本場命中、閃掉、被抓次數。
- 登入設計需求系統的人上雲端榜（名字取自登入帳號，被設定為隱藏的人不顯示）；沒登入只在該裝置留紀錄。上榜從這版開始累計，之前玩過的場次沒有資料。
- 後端：Worker 新增 `mouseTossRank`（`worker/src/mouse-toss.ts`），資料只存 Durable Object storage。同一場重送不重複計、8 秒內不收第二場、數值超出合理範圍會拒收；成績由前端回報，不做防作弊驗證，也不發平台幣。

## 2026-12-04 遊戲幣第一階段：雲端錢包與小遊戲獲勝回饋
- 新增「遊戲幣」，和平台幣是兩個分開的錢包；數值以辦公室翻身記金幣為基準（使用者決定）。登入的人才有雲端錢包。
- 一場回饋：丟鼠大賽 勝 簡單200／普通300／困難450、敗50；對決、足球 勝300、敗或平手80；廢紙投籃、截稿倒數 分數÷10（50～400，100 分以下不給）；出氣擂台 分數÷20（50～300，500 分以下不給，同一局只補差額）；遠征隊 單場打贏 500、劇情五關打完一次 2500。翻身記以外合計每人每天最多 5,000。
- 這一階段只能累積、還不能花用。賽車與翻身記併入錢包是第二階段，槍戰重調經濟是第三階段。
- 遠征隊的 `expedition/index.html` 是部署腳本產生的檔案，這次沒有改：成績送出時伺服器照發，但遊戲畫面不會顯示提示，劇情模式也是整輪打完才發。
- 程式：`worker/src/game-gold.ts`（數值集中在 `goldFor`）、`gameGold` 動作、共用前端 `assets/game-gold.js`。對決、足球、丟鼠、出氣擂台的輸贏／分數由前端回報，靠每日上限與場次去重限制；廢紙投籃、截稿倒數用伺服器驗證過的分數。

## 2026-12-04　遊戲幣第二階段：翻身記與賽車併入同一個錢包
- 翻身記的金幣、辦公椅大亂鬥的金幣併入雲端遊戲幣錢包：登入帳號第一次開遊戲時，舊餘額併入一次（每個帳號每款只併一次），之後兩款遊戲與其他小遊戲看到同一個餘額。沒登入的人照舊存在這台裝置。
- 作法：存檔多一個 `gold` 欄位，記「這一批賺了多少、花了多少」，送上伺服器只補差額，斷線重送或另一台裝置帶著同一批不會重複算。翻身記要先讀到雲端存檔才對帳。
- 賽車賺到的遊戲幣計入小遊戲每日 5,000 上限（超過會提示）；翻身記不佔這個上限，另有每天 100,000 的防呆值。
- 賽車改裝升級價由 100／180／300／480／750 改為 500／1,000／2,000／3,500／6,000；道具與塗裝價格不變，已升級的等級保留。
- 翻身記用遊戲幣解除冷卻改為每天最多 10 次；翻身記畫面的「金幣」改稱「遊戲幣」。
- 第三階段（槍戰經濟重調）尚未做；小幫手知識庫等三階段完成後一起更新。

## 2026-12-04　辦公室槍戰暫時下架、辦公室丟鼠大賽上架到倉庫
- 辦公室槍戰：元宇宙的「小遊戲」清單與倉庫入口拿掉；直接開 `fps/` 網址會導到 `fps/offline.html` 說明頁（本機開發不受影響）。程式、存檔、排行榜資料都保留，`fps/voice/` 賽車與足球仍在用。
- 恢復上架：刪掉 `fps/index.html` 開頭的導向，把 `fps` 加回 `pixel-plaza/index.html` 的 `EXP_GAMES` 與一個倉庫入口。
- 辦公室丟鼠大賽：接手倉庫南側原本的紙靶位置（訂書機槍換成電腦滑鼠），點了直接開遊戲；「小遊戲」清單排到翻身記後面並用醒目樣式。
- 小幫手知識庫同步更新（新增丟鼠大賽、槍戰標示下架）。
- 遊戲幣第三階段（槍戰經濟重調）因槍戰下架暫停，尚未改任何程式。

## 2026-12-04　辦公室丟鼠大賽：道具商店、連線對戰；小遊戲都加上離開出口
- 道具商店（要登入，用遊戲幣）：零食包 150、公文夾護盾 120、藍牙追蹤滑鼠 150、滑鼠三件組 150、冷氣開太強 100、打小報告 200；最多帶 3 種。打爛對面紙箱後道具飛到自己這邊，撿起來才扣一個。咖啡與彩色電競滑鼠照舊免費出現；紙箱 14 秒後補新的。價格在 `worker/src/mouse-toss.ts`，畫面與效果在 `mouse-toss/items.js`、`index.html`。
- 連線對戰：快速配對（房間 MT0001～MT0008）、開房間（6 碼與邀請連結）、再戰。沿用辦公室對決的中繼房間，程式在 `mouse-toss/net.js`；各自判定自己的血量與道具，房主負責開局與老闆巡視。斷線或離開的場次不記戰績。
- 戰績只存雲端（移除本機紀錄），新增「連線勝場」榜；最快下班只算打電腦；連線贏 300、輸 80 遊戲幣。
- 離開出口：丟鼠、對決、足球、賽車、截稿倒數、投籃、遠征隊原本只有從元宇宙開啟才有「離開」，現在直接開網址也有（回網站首頁）；丟鼠選單另加一顆「離開」。翻身記本來就有。遠征隊頁面若之後用部署腳本重新產生，要把這個改動一併帶回產生來源。

## 2026-12-04 後台與小幫手的修改不公告

- 依使用者指示：後台、小幫手相關修改一律不發公告、不加公告標記，也不再建議發公告；先前小幫手選單那段紀錄的公告標記已移除。

## 2026-12-04　辦公室丟鼠大賽：換上五首 Suno 配樂
- 使用者提供 suno_d_1～5：1／2／3 換掉管弦、爵士、電子三首（`music1～3.mp3`），4 作下班鐘響後的倒數曲（`rush.mp3`），5 作選單大廳曲（`lobby.mp3`）。選單點曲目可先試聽；選「關」全部靜音。
- 轉成 112k MP3、音量對齊舊版、切掉尾端淡出以便循環。切換邏輯在 `mouse-toss/index.html` 的 `bgmTrack()`。

## 2026-12-04　丟鼠大賽：道具圖示與商店重新排版
- 八張道具圖示（Higgsfield GPT Image 2.6 高品質、透明背景，使用者同意約 10 點）放在 `mouse-toss/icons/`，256px WebP。場上道具、左側背包列、商店共用。
- 商店改成卡片格（電腦 3 欄、手機 2 欄）：大圖示、持有數、說明、買 1／買 5、帶上場；上方顯示遊戲幣與 3 格上場欄（點格子可拿下），下方列出場上免費掉落的咖啡與電競滑鼠。右上角 ✕ 關閉。

## 2026-12-04　辦公室賽車：仿真辦公椅與競速畫風改版
- 參考 Steam《Need for Seat》的畫面感（只參考風格，模型與貼圖都是自己用程式畫的）。改在 `kart/index.html`。
- 辦公椅重做：氣壓棒、五爪腳與雙輪腳輪、環形扶手，三種椅背（網背主管椅、電競椅、圓背事務椅，依座位顏色分配），外加細黑框；同事改成雙腿往前伸的坐姿。升級外型（頭枕、尾翼、火焰、皇冠）保留。
- 場景：打蠟木地板跑道、紅白路緣、米色隔間與暖光；起跑區紅白看板和同事啦啦隊看台、尾牙紅燈籠路段、彎道浮空箭頭；漂移噴扇形火花與灰塵。
- 介面：左上白色大名次與青綠 Lap 緞帶、上方計時、六角道具格、圓形時速表、無框小地圖（電腦版道具在右上、地圖在右下；手機版按鈕位置不變）。選單展示台改成辦公室一角，戰力卡改黃色員工卡。整體深紫改為深青綠。
- 順手修正：賽道上同事名牌太靠近鏡頭時會蓋住大半畫面。
- 規則、道具、獎金、車庫價格都沒有變。

## 2026-12-04　辦公室賽車：拿掉人物的立體雙腳
- 使用者覺得外加的雙腿很醜，整段移除；同事維持原本的角色圖坐在新版辦公椅上。之後不要再替角色圖補立體肢體。

## 2026-12-04　辦公室賽車改成「辦公椅甩尾王」
- 使用者要求：拿掉旋轉道具和一堆球，主要樂趣是瘋狂甩尾的競速感；跑道封閉、只有辦公室跑道地板，兩側沒有會卡住的障礙；甩尾越多分數越高。改在 `kart/index.html`。
- 移除：道具箱與所有道具、衝撞、跳躍、跳台、咖啡漬、紙箱與紙箱雨、滾椅／餐車／影印機轉臂、護盾球、飄浮光點、燈籠、起跑看台、跑道邊家具與雜物、柱子。保留平貼地面的加速板；辦公家具只放在護牆外遠處。
- 跑道：加寬（半寬 7.2→9.2），兩側連續隔間護牆；撞牆只會順著滑並把車頭帶回方向，彎道外側牆上有箭頭。
- 甩尾：車身甩角更大、胎痕、火花分四色、輪胎聲、鏡頭拉遠傾斜（鏡頭限制在護牆內）。分數依速度與甩角累積，連甩倍數最高 x5，放開 1.7 秒內可接續，貼牆 x1.6，正面重撞沒收未入帳分數。
- 勝負：甩尾分數＋衝線順序加分；電腦對手也會甩尾得分。
- 車庫：道具分頁取消（庫存按原價退回遊戲幣）；「衝撞模組」「防撞護甲」改為「甩尾模組」「氮氣瓶」（沿用原等級）；每日任務換新；戰力公式改用累計甩尾分數；同事排行改依單場最高甩尾分數（`worker/src/kart-save.ts`、`minigame-board.ts`）。小幫手知識庫同步改寫。
- 已用自動駕駛跑完整場（桌機與手機尺寸模擬）確認流程；真人手感與實機手機尚未試。

## 2026-12-04　修正：辦公室賽車雲端紀錄與遊戲幣一直連不上
- 原因：`worker/src/kart-save.ts` 檢查遊戲幣批次時用 `String(undefined)`，得到的 "undefined" 剛好符合格式，接著讀 `gold.id` 就出錯（HTTP 500）。第一次存檔一定還沒有批次，所以從上線以來沒有人存成功，遊戲幣對帳也跟著沒跑。
- 修正並補測試（`worker/test/kart-save.test.ts`）。各電腦／手機上原本存的紀錄還在，重新開遊戲就會自動補傳。

## 2026-12-05　辦公椅甩尾王：隔板跑道、集氣道具、角色與椅子、捷徑、線上對戰，大廳與記分板翻新
- 跑道兩側改成辦公室隔板，外面排滿辦公桌椅；加兩條捷徑（隔板缺口、小地圖黃線）與路上紙箱堆。
- 甩尾累積集氣條，放開回正依集氣量噴射；賽道上有幸運箱，道具為咖啡、公事包（追擊減速）、文件灑地。
- 角色可自由挑選，加三種辦公椅，每種組合的極速、加速、轉向、集氣、抗干擾不同。
- 新增「連線對戰」：房號／邀請連結，最多 8 位真人；`worker/src/duel-room.ts` 支援 `size` 人數與房主重開房間。連線完賽時間用實際經過時間比較。
- 使用者要求翻新視覺（美感交給 Codex，Claude 審查微調）：大廳改滿版左右分區、結算改頒獎台＋名單＋獎金欄、連線房間 8 格座位、車庫與排行榜同一套綠色黑框風格，深淺跟網站按鈕。很矮的手機橫向：大廳隱藏椅子說明、結算隱藏頒獎台只留名單。
- 小幫手知識庫 `game_kart` 已更新。
- 驗證：本機兩個分頁跑完連線整場（位置、分數、結算、回房間）；1280×720 與 740×360 截圖。尚未用手機實機與真實網路多人測試。

## 2026-12-05　辦公椅甩尾王：流暢度與手感
- 物理改成固定 1/60 秒步長，畫面在兩步之間內插；鏡頭平滑改成跟幀率無關。低到約 4 fps 以下才會變慢動作。特效一秒最多發 60 次。
- 自動畫質四級：比賽中每 2 秒看幀率，低於 48 降一級（解析度、遠處桌椅與霧距、對手特效），連續順暢約 10 秒升回；升了又掉就不再升，降兩級沒變快（例如省電模式鎖 30 fps）就還回去。等級存在 `kartQualV1`。
- 椅子零件依材質合併（`bakeStatic`），比賽開頭每畫面繪製次數約 976 降到 330；對手的輪子不再轉。重開比賽會釋放幾何。
- 修正：鏡頭震動的衰減那行被寫進註解，撞過或噴射一次後鏡頭會一直抖。
- 驗證：同一串操作在 60／120／144 fps 結果完全相同，20／30 fps 差 0.2 單位內；本機兩分頁連線同步；自動畫質邏輯用假幀率測。尚未在手機實機量幀率。

## 2026-12-05　辦公椅甩尾王：車手綁帳號、11 張椅子的商店、介面遊戲化
- 車手固定是登入帳號的角色（只在雲端角色清單裡的新同事，清單載入後再綁一次）；沒登入或沒有角色是透明人。拿掉角色挑選與角色特質，能力只看椅子與改裝。
- 新增 8 張商店椅子（遊戲幣）：摺疊鐵椅 1200、吧檯高腳椅 1800、瑜珈球椅 2400、實木會議椅 3000、老闆皮沙發 4500、全自動按摩椅 6000、噴射引擎椅 8000、黃金王座 12000，各有自己的立體造型與數值。原本三張免費。每多一張商店椅子戰力 +20。電腦對手外型隨機、數值只用基本三張。
- 車庫第一個分頁是「椅子」商店（稀有度分色、擁有／使用中／可解鎖），大廳左右箭頭切換擁有的椅子。矮螢幕（高度 430px 以下）卡片改左圖右資訊。介面遊戲化由 Codex 設計、Claude 審查。
- 存檔多了 `chairs`、`chair`：`worker/src/kart-save.ts` 只收白名單、`kartSaveSync` 取聯集，舊版頁面上傳不會洗掉已買的椅子；排行榜回傳椅子。
- 小幫手知識庫 `game_kart` 已更新。
- 驗證：本機 1280×720 與 740×360、深淺色截圖；11 張椅子逐一進比賽看過；購買與換上；未登入透明人；本機兩分頁連線房間與開跑。尚未用手機實機與正式網路多人測試。

## 2026-12-05　辦公椅甩尾王：不容易撞牆、可以大甩尾
- 使用者回報「太容易撞牆，且只能小甩尾」。跑道半寬 8.4→11.5、捷徑 4→5；甩尾轉向改成中立順彎、往內收緊、往外幾乎拉直（`DR_MID/DR_IN/DR_OUT`），車身甩出角度最大 55°→79°；鍵盤與按鈕方向改漸進。
- 新增貼牆輔助 `wallAssist`（快撞上才出力，方向硬往牆打時只幫一點，朝捷徑入口不干涉）；沒收分數的撞擊門檻由法向速度 11 提高到 18。
- 防刷分：持續磨牆超過 0.6 秒不加分且減速；前進速度太低（原地繞圈）不加分。基礎得分速率下修約三分之一，因為不再常被沒收。
- 驗證（鍵盤式測試腳本，只按放、反應慢 0.2 秒，跑兩圈）：碰牆約 31 次→不到 1 次、沒收 15 次→0、平均甩尾 2.1→2.9 秒。按住甩尾原地繞 30 秒只得 8 百多分。電腦對手三圈全數完賽、有走捷徑、沒有卡住。尚未用手機實機試手感。
- 注意：分數普遍比舊版容易拿高（少了沒收），舊的最高甩尾紀錄較容易被刷新。

## 2026-12-05　辦公椅甩尾王：12 關巡迴賽、改裝長期養成、改裝外觀重做
- 使用者回報「改裝後變很醜、改裝一下就買到頂、關卡太少很快膩」。
- 關卡：6 條賽道（開放辦公區、會議室迷宮、茶水間八彎、倉庫大直線、頂樓花園、老闆樓層）＋反向版共 12 關，各有兩條捷徑與地面／牆面色調。單人前三名解鎖下一關；星星 ★前三、★★冠軍、★★★普通以上奪冠且每圈甩尾 7000 以上。越後面獎金越高、電腦越強。連線跟著房主的賽道（客人會自動重新載入到該關），不給星。用 ?stage= 進未解鎖關卡不給星。
- 改裝：五項各 5 級改為 20 級，價格 150×1.21^i（一項滿約 31,600，五項約 158,000）；上限看總星星 0/8/18/28 對應 8/12/16/20 級。舊存檔乘 3 換算（最多 15 級），本機與 Worker（kart-save.ts，uv:2、stars）都做，跨裝置合併取最大。
- 外觀（Codex）：移除尾翼板、火焰錐、光圈、皇冠錐、飄浮星；改成保留椅型輪廓的金屬細邊、椅背飾線、貼地柔光、傳說金邊與小徽章（finishChair）。選關牆、賽道列、改裝頁（目前／下一階級預覽、四段上限條）、結算星章與「前往新關卡」重做；改裝展示區壓扁讓購買價格第一屏看得到。
- 驗證：本機 12 關各跑兩圈全部正常結束、無卡住與瞬移；舊存檔換算、買到上限停住、拿星解鎖下一關、本機兩分頁連線換賽道並開跑；1280×720 與 740×360、深淺色截圖；tsc 通過、Worker 測試 366/367（1 項既有逾時）。尚未用手機實機。

## 2026-12-06 元宇宙：加班時偷吃冰箱有上限了

- 回報：加班（下班時段）時從冰箱偷吃零食，可以一直吃。原因是下班時段只會跳「被抓到」，沒有另外的限制，只受一天 30 個的總上限。
- 現在下班時段（台北晚上 7 點到隔天早上 9 點、週末全天）每人最多偷吃 5 個，兩次之間至少隔 1 分鐘；四樓、五樓冰箱合計，跨午夜仍算同一晚，早上 9 點重算。白天規則不變。
- 被抓到時會顯示今晚還能偷吃幾個；額度用完或間隔不到，會顯示警衛的提示。
- 做法：Worker 新增 `fridge_night` 表與 `FRIDGE_NIGHT_LIMIT`／`FRIDGE_NIGHT_GAP`（minigame-board.ts），錯誤碼 `night-limit`／`night-wait`；前端 pixel-plaza 加提示文字；小黃知識庫補一句。
- 驗證：新增 Worker 測試（白天連拿不受限、加班第 2 個被擋 60 秒、5 個後跨午夜仍擋、別人分開算、早上恢復），minigame-board 測試全過、tsc 通過；全套 366/368，2 項既有逾時單獨重跑通過。

## 2026-12-06 辦公室翻身記：創意合成機與合成元件
- 使用者要求加入「道具合併機器」：放入道具後要等製作時間，做完生出新道具；並指定新道具是**過關任務要交的元件**，種類要多一點。
- 過第 5 關送一台「創意合成機」（舊存檔過了第 5 關會補發到寄放區）。點機器看配方，放入兩樣不同物品線的物品，等 15 分鐘到 2 小時，再點一下取出合成元件。
- 9 種合成元件：提神能量飲、冷卻沙漏、金幣存錢筒、萬用升級星、企劃提案書、智慧咖啡機、簡報直播組、設計金獎盃、翻身大獎座。第 7 關起每 3 關的過關任務多要一個，越後面越高級。圖鑑多一排「合成元件」。元件與機器都不能賣，元件不能合成。
- 美術：Higgsfield GPT Image 2.6（high、透明底、以 items/t3.png 為畫風參考）生成 10 張，共 12.5 點，使用者先同意報價。
- 做法：`logic.js` 新增 `CRAFT`／`RECIPES`／`craftNeed`／`startCraft`／`collectCraft`，物品線 `x`，存檔 `mach`、機器 `{ machine, job }`，`SAVE_VERSION` 6→7；`game.js` 合成機面板、倒數、取出動畫；`test.mjs` 新增情境並讓機器人玩家會用合成機。
- 驗證：`node office-merge/test.mjs` 全過（機器人打通 150 關＋加班挑戰，點產生器次數約多 3%）。

## 2026-12-06 辦公室翻身記：六條圖鑑各一台合成機
- 使用者要求每台合成機只對應一條圖鑑，所以改成六台：茶水、文具、IT、會議、設計、福利合成機，分別在第 5、10、15、20、25、30 關過關後送（舊存檔自動補發；原本那台變成茶水合成機）。
- 每台只吃自己那條線的物品，各做 4 種道具，共 24 種（新增下午茶點心塔、行動咖啡車、復古打字機、文具百寶箱、智慧手錶、遊戲主機、機器人助理、伺服器機櫃、視訊會議螢幕、全息投影機、3D 印表機、繪圖數位板、設計師工作燈、員工旅遊機票、年終紅包）。第 7 關起每 3 關的過關任務會輪流要各台的道具，越後面越高級。圖鑑改成每台一排。
- 也修正：新開的遊戲原本拿不到第一台合成機（會卡在第 7 關）。
- 美術：Higgsfield 生成 20 張（約 25 點），使用者說之後圖片直接生成不用先問。`SAVE_VERSION` 7→8。
- 驗證：`node office-merge/test.mjs` 全過（機器人用六台機器打通 150 關）；手機尺寸截圖看過棋盤、配方面板、圖鑑。

## 2026-12-06 辦公室翻身記：過關任務要更多合成道具
- 使用者要求過關任務多用合成機的道具，而且一關可以同時要不同合成機的道具。
- 現在：第 7～29 關隔一關要 1 個；第 30～59 關每關都要 1 個、每 3 關要 2 個；第 60 關起每關要 2 個不同合成機的道具。150 關共要 234 個（原本 48 個），越後面越高級，24 種都會輪到。
- 任務卡要 3、4 樣東西時，圖示改成兩行小圖，手機上不會擠出卡片。
- 驗證：`node office-merge/test.mjs` 全過；機器人打完 150 關要點產生器約 8.3 萬次（原本約 7.6 萬，多約 10%）。手機尺寸截圖確認任務卡。

## 2026-12-06 辦公室翻身記：合成道具任務提示更清楚、任務視窗跑版修正
- 使用者回報：合成道具要用哪些材料要反覆查看才知道，任務視窗 4 樣物品時被擠出畫面。
- 任務視窗的物品改成兩欄排列；合成道具會寫「某某合成機製作」，並直接列出兩樣材料的小圖（已經有的打勾）。
- 棋盤上：任務需要、還沒做出來的合成道具，它的材料會和一般任務物品一樣亮綠色；該用的合成機也亮綠色並掛紫色「任務」標籤，點選時下方說明寫出任務要做哪一個。
- 上方任務卡的合成道具圖示角落加上對應合成機的小圖。
- 驗證：手機尺寸（375×812）截圖看過棋盤與任務視窗；只改畫面，規則未動。

## 2026-12-06 翻身記：合成機提示再加強（任務標籤、拖進合成機、時鐘倒數）
- 棋盤上過關任務要交的物品，以及還沒做的合成道具所需材料，左上角會掛紫色「任務」標籤，不用再翻配方確認要用哪些。
- 可以把材料直接拖進同一線的合成機：另一樣材料也在棋盤或暫存格上就馬上開始製作（優先做過關要的那個）；缺材料會提示「還差某某」。拖動時可放的合成機會亮起來。規則在 `logic.js` 的 `loadCraft`／`canLoad`，測試在 `test.mjs`。
- 合成機倒數改成紫色時鐘轉圈（指針跟進度走）＋下方剩餘時間。
- 紫色過關任務卡要 3～4 樣時改成一排小圖，不再被下方「再 N 張」按鈕擋住；合成道具的小圖用淡紫底框標示。

## 2026-12-06 辦公椅甩尾王：塗裝改成椅子本身換顏色
- 車庫「塗裝」分頁改成直接展示目前椅子換色後的立體縮圖（原本只是一個小圖示），按鈕改為「購買／換上／使用中」。
- 新增顏色：銅色 400、銀色 600、金色 900、玫瑰金 800（金屬質感，連椅腳骨架一起換色）、霓虹綠／霓虹粉／霓虹藍 各 700（會發光）、紫紅 500（亮面烤漆）。原有的薄荷綠、櫻花粉、夢幻紫、黑曜、火焰橘保留；已買過「黃金」的人自動變成新的金屬金色。
- 網背主管椅換顏色時椅墊也跟著換（原本只有細邊變色）；比賽中自己與連線對手的椅子都會顯示選的顏色。
- 程式：`kart/index.html` 的 `FINISH`（顏色值 → 材質，金屬色用簡易漸層反射貼圖 `METAL_ENV`）、`paintOf`、`frameOf`；Worker `worker/src/kart-save.ts` 的 `KART_SKINS` 白名單同步加入新顏色 id（不加的話雲端存檔會把新顏色丟掉）。

## 2026-12-06 辦公椅甩尾王：椅子與塗裝漲價、新手只送基本椅
- 使用者覺得太容易一次買完，價格大約調成原本的 3～4 倍。一場比賽約賺 300～800 幣，全部椅子約 16.6 萬、全部顏色約 6 萬。
- 椅子：電競椅、圓背事務椅 各 2,500（原本免費）、摺疊鐵椅 5,000、吧檯高腳椅 7,000、瑜珈球椅 9,000、實木會議椅 12,000、老闆皮沙發 18,000、全自動按摩椅 25,000、噴射引擎椅 35,000、黃金王座 50,000。稀有度標籤門檻跟著調（≥18,000 稀有、≥35,000 傳說）。
- 顏色：薄荷綠／櫻花粉 1,500、夢幻紫／黑曜 2,000、火焰橘 2,500、紫紅 3,000、銅色 4,000、銀色 6,000、霓虹三色 各 7,000、玫瑰金 8,000、金色 10,000。
- 新玩家只有「網背主管椅」。之前已經拿到電競椅、圓背椅的人，存檔裡仍保有，不會被收回。Worker `kart-save.ts` 的 `BASIC_CHAIRS` 改為 1（戰力公式的「椅子」加分因此改成從第 2 張開始算，前後端一致）。

## 2026-12-06 元宇宙：傅思凱專屬老闆稱號
- 傅思凱（公司老闆）的名牌與角色介紹固定顯示「發薪大魔王」（先前是「董事長」），不隨等級或自選稱號改變。設定在 `pixel-plaza/index.html` 的 `BOSS_TITLES`，要換稱號或加其他人改那一行即可。

## 2026-12-07 元宇宙：排行榜「本週」、連續上線天數、零食次數修正
- **本週計次卡在 100 次**：原本「本週」記的是等級補發的認列次數（每天最多 100 次），舊紀錄比較多的人每天一開頁面就被認列 100 次，看起來每天都卡在 100。改成只算這週存檔時真的新增的次數（仍是每天最多 100 次），等級補發照舊。這週的「本週」從這次更新後重新累計（新欄位 `wWeek/wN`，舊的 `week/weekN` 只留給等級補發）。
- **連續上線天數跨裝置重複累加**：原本伺服器取「瀏覽器回報的天數」與「伺服器天數」較大者；裝置先收到伺服器的天數、自己又 +1 回報，就會多算。改成完全以伺服器（帳號）為準，同一個上班日不論幾台裝置、上線幾次只加一天；瀏覽器改成直接採用伺服器回傳的天數。另修正排行榜判斷「已經斷了」時日期格式不一致（YYYYMMDD 對 YYYY-MM-DD）而永遠不歸零的問題。已經被多算的天數不會自動改回。
- **零食次數被灌到破千次**：冰箱每人每天本來就只能拿 30 個（伺服器有擋），但排行榜與零食稱號用的是瀏覽器自己回報的次數，可以被灌水。改成以冰箱的伺服器紀錄（`fridge_stats`，12/1 起）為準：排行榜「零食」、零食稱號、單日最多、衝廁所次數都從那裡算，瀏覽器的數字會被校正回來。
- 程式：`worker/src/database-coordinator.ts`（`pixelOfficeMergeStreak`、`pixelLevelReward`、`pixelOfficeLeaderboard`、`pixelFridgeTotals`、`pixelSnackFromServer`）、`worker/src/minigame-board.ts`（`fridgeTotals`）、`pixel-plaza/index.html`（`streakAdopt`、`progApply`、排行榜說明文字）。

## 2026-12-07 元宇宙：吳冠賢的連續上線天數改回 6 天
- 使用者指定，其他人的連續天數保持現狀。用 Worker 一次性的資料修正（migration 26）把吳冠賢的連續上線天數設為 6、記為今天已算過；之後照正常規則每個上班日加一天。他的瀏覽器會自動採用伺服器的天數。

## 2026-12-07 元宇宙辦公室圖鑑加入翻身記合成機與合成道具
- 辦公室圖鑑新增一區「翻身記合成機與道具」，共 30 款（6 台合成機＋24 種合成道具），一排一台合成機接它做的 4 種道具。
- 只能從辦公室翻身記解鎖：拿到合成機、第一次做出合成道具，元宇宙圖鑑就會亮起並標 NEW；不會掉在辦公室地上。之前已經做過的道具，下次打開翻身記時會自動補記。
- 做法：接在地上圖鑑編號 51～80（`pixel-plaza/dex/floor/f51～f80.png`，從 office-merge 的圖縮成 128px），`FLOOR_DROP_N` 讓地上掉落只用前 50 款；對照表在 `office-merge/dexmap.js`（合成機的鍵是 `M`＋線）。圖鑑總數因此從 100 變 130。

## 2026-12-07 翻身記的合成機與道具改併進原本的圖鑑兩區
- 使用者要求不要另開一區：「翻身記合成機與道具」那一區拿掉，30 款併進原本兩區最後面。會議合成機和它的 4 種道具（冷卻沙漏、視訊會議螢幕、簡報直播組、全息投影機）放在「會議室遺落物」第 51～55 款，其他 25 款放在「地上的驚喜」第 51～75 款。
- 仍然只能從翻身記解鎖，不會掉在辦公室裡（`FLOOR_DROP_N`／`MEET_DROP_N` 讓掉落只用原本的 50 款）。圖檔 `pixel-plaza/dex/floor/f51～f75.png`、`meeting/m51～m55.png`；對照表 `office-merge/dexmap.js`。翻身記的同步紀錄鍵改成 `officeMergeDex2`，大家下次打開翻身記會照新編號重送一次。

## 2026-12-07 元宇宙：點人物的感應範圍縮小、優先順序放最後
- 使用者反映撿道具或點寵物時常點到人物。原因：人物的點選範圍是整張方形圖（含四周透明處），而且同時點到人物和其他東西時，程式會「優先選人物」。
- 改成：①人物只有點在「圖上真的有畫到的地方」才算（約 ±2 像素的寬容），透明邊不算；讀不到圖或 3D 模型人物改用身體中間的範圍。②優先順序改為：道具、筆記、寵物、寵物碗、便便、冰箱、投影幕、小遊戲入口等 → 人物 → 空椅子／馬桶、電梯感應箱。只點到人物時照常打開人物介紹。
- 程式：`pixel-plaza/index.html` 的 `pickOk`、`pickBest`、`charHitOk`、`PICK_RANK`（點擊、滑鼠移過、拖曳視角判斷共用）。

## 2026-12-07 元宇宙撿驚喜道具的平台幣回饋機率調降
- 撿到地上驚喜道具中 1 點平台幣的機率從 1/100（1%）降為 1/500（0.2%），Machi 覺得太常中（在 1/200 與 1/500 之間選了 1/500）。金額（1 點）、只發給第一個撿到的人、同一個道具只發一次都不變；翻身記能量 +1 不受影響。
- 改在 Worker 常數 `FUN_DROP_COIN_ODDS`（database-coordinator.ts），測試補上「舊機率會中、新機率不會中」的情況。

## 2026-12-07 元宇宙：冰箱零食吃完後不能再拿
- 使用者回報：冰箱零食歸零後，人物還是可以一直吃。
- 冰箱打開時，門內架上原本永遠畫滿全部零食，不管庫存剩多少，看起來像吃不完；面板上數量 0 的格子也還能點。
- 改成：①門內架上照後端庫存畫，數量 0 的位置是空的（自己拿、別人拿、每 2.5 秒同步都會更新）；②面板上數量 0 的格子不能點，點了只提示「空了……等人補貨」，不送出；③後端扣庫存改成「數量大於 0 才扣 1」一次完成，扣不到一律回「空了」、不記次數，庫存不會變負。
- 白天每人每天 30 個、下班時段每晚 5 個／間隔 60 秒的規則不變。
- 程式：`pixel-plaza/index.html`（`fridgeInner`、`fridgeInnerSync`、`fridgeGotStock`、`renderFridge`）、`worker/src/minigame-board.ts`（`fridgeAct` 的 take）；測試 `worker/test/minigame-board.test.ts` 加上「空了之後連續再拿都拿不到、不記次數」。

## 2026-12-07 元宇宙：走路圖比站姿舊時不再混用（吳冠賢走路閃爍）
- 症狀：吳冠賢走路時畫面在新舊兩個造型間閃。原因：站姿用雲端最新造型，走路影格卻用專案裡的舊靜態圖（`walk-manifest.json` 登記版本 5，低於雲端造型版本）。
- 修正（`pixel-plaza/index.html`）：登記的走路版本低於雲端造型版本時，不再載入舊的靜態走路圖，沒有可用的走路圖就退回彈跳搖擺；雲端走路圖若是最新的仍優先使用。
- 根本解法：用 `walk-make`（家裡電腦／Codex）依吳冠賢最新造型重畫走路影格並更新 manifest，之後就會恢復正常走路動畫。

## 2026-12-08 元宇宙：傅思凱走路改用影片版

傅思凱走路、跑步改播 8 格的走路圖（跑步就是加快），站著與坐著用原本的立繪；聖誕節場景開啟時仍是 3D 聖誕老人裝。

## 2026-12-08 元宇宙：傅思凱影片版走路補回搖晃感

加回走路時的彈跳與左右搖擺，步伐節奏也調回和其他人一樣快。

## 2026-12-08 元宇宙：傅思凱步伐加大、人物放大

重做走路圖（大步、抬腿），人物顯示放大 1.2 倍。

## 2026-12-08 元宇宙：傅思凱白色毛邊、切換回來後不走路

- 傅思凱站姿改用去掉淺色外緣的 `pixel-plaza/assets/walk-video/eric-stand.webp`（本人在雲端換新造型時仍以雲端圖為準）。
- 沒有指定座位的人：被別人操控過放手後會繼續自己走（不再被剛回報的位置定住）；本人離線超過 3 分鐘也恢復自己走（有座位的人維持原本停在原地的規則）。

## 2026-12-08 翻身記：手機、電腦交替玩的進度回朔
- 有人反應手機玩完回電腦，進度回到舊的或沒記到。修了：①手機切走的瞬間直接送出存檔；②網路回應漏接時不再退回自己的舊版；③電腦視窗開著沒切換時，隔 60 秒以上再操作會先讀雲端；④沒登入或登入過期時，畫面底部持續紅字提醒「進度只存在這台裝置」。

## 2026-12-08 信件自動暫存
- 寫信時打字就自動存在目前這台瀏覽器（localStorage，14 天），同一封信再打開會帶回並可「改回預設內容」；寄出或排程成功後清除。內嵌圖片與排程信修改不暫存。設計師回覆信的圖片／NAS／影片路徑區塊一律用這次備份的最新內容。

## 2026-12-08 卡牌與列表顯示修改的預計收到日
- 卡牌時間旁與列表「結束」欄下方新增「二修 12/09」標籤（有未確認的修改輪次，或狀態為修改中時顯示；過期才轉紅）；案件詳情多一列「修改預計收到日」，倒數天數移到這列。
- 修正：修改中但最新一輪已勾確認時，原本會退回用原結束日而顯示逾期，現在沿用最新一輪的預計收到日。
- 原本的開始／結束日期資料沒有改。

## 2026-12-08 卡牌的狀態膠囊可直接切換狀態
- 首頁與專案欄卡牌右上角的狀態膠囊，點下去會跳出跟列表一樣的「修改狀態」選單，走同一套狀態變更流程；不會展開卡牌。
- 權限與列表相同（設計部、且有改狀態權限、可編輯年度），沒有權限的人看到的仍是一般標籤。

## 2026-12-08 列表開時間軸時捲動跳動
- 原因：列表每列的捲動進出場動畫只套在左側表格，右側時間軸不動，捲動時兩邊錯開。開著時間軸時不再套用該動畫（關掉時間軸的列表照舊）。
- 自動載入下一批時，時間軸改在畫面繪製前就對齊列高與寬度，表格的左右捲動位置也保留。

## 2026-12-08 辦公椅甩尾王：辦公室多元宇宙、自動前進、金幣與掉落、椅子分級、新封面
- 場景：室內大廳與屏風隔板換成懸空跑道＋天空（漸層天幕與太陽、雲海、雲朵、彩虹、熱氣球），兩旁是 8 種辦公室宇宙浮島（隔間、叢林、太空、海底、金字塔、冰原、巨大咖啡、8-bit）；即時陰影（畫質降到第 3、4 級自動關閉）。深色模式為深綠天色。造型參考使用者指定的雲朵跑酷遊戲，模型全部自己用 three.js 做，沒有使用對方素材。
- 操作：椅子自動前進，只剩轉向、甩尾、跳（W／↑／J，手機「跳」鈕取代煞車）。
- 掉落：正常行駛與起甩前段路緣會帶回；甩太久衝出路緣掉下去，扣 $40（從本場獎金扣、最低 0）、沒收未入帳分數。
- 金幣：每枚 $2 直接進賽後獎金，紙箱上方要跳才吃得到。
- 椅子：11 張依價格逐級變快、轉向更跟手，新增「穩定防掉」(fE)：抓地、甩尾修正幅度、多撐多久才掉。模擬同一關：新手椅 83.8 秒／最高 177 km/h／起甩約 2.3 秒掉；黃金王座 72.8 秒／210 km/h／約 3.4 秒。商店卡片顯示與目前椅子的差異。
- 封面：全畫面 3D 場景，辦公椅是主角、不放人物；大標題、出發鈕、椅子能力與賽道設定。原本大廳的同事展示台移除，排行榜改標出各人使用的椅子。
- 檔案：`kart/index.html`、`worker/src/assistant-knowledge-pages.ts`。連線對戰只用模擬訊息驗證過跳躍／掉落同步，沒有實際兩台對打；手機觸控未做真機測試。

## 2026-12-08 辦公椅甩尾王：介面整套改版（浮動白色按鈕、粗圓體標題）
- 使用者不要綠底與黑框按鈕。介面改照他指定參考遊戲的形式：沒有大底板，白色圓角按鈕浮在場景上，主按鈕莓果粉，字深藍紫；車庫、選關、結算、連線房間為淡紫白底；深色模式改深藍紫（天空一起改）。
- 首頁右下角大面板拆掉，只留椅子切換、賽道、難度、圈數；五條能力條改在車庫看。
- 道具、金幣、操作、改裝與系統圖示換成立體圖示（`kart/assets/ui/`，Codex 生成）。
- 首頁標題用昭源圓體 Chiron GoRound TC Heavy（SIL OFL 1.1）轉成內嵌向量，不載入字型檔。
- 比賽結束時自動收起音效設定面板。
- 驗證：桌機、手機橫直、深淺色截圖與各關模擬。手機觸控未做真機測試。

## 2026-12-08 辦公椅甩尾王：首頁標題白邊加粗
- 淺色模式標題外框改純白、寬度約兩倍；深色模式維持深色外框。

## 2026-12-08 辦公椅甩尾王：椅子價格改為十萬起跳
- 使用者覺得椅子太容易買到。電競椅／圓背椅 10 萬、摺疊椅 15 萬、高腳椅 20 萬、瑜珈球 25 萬、實木椅 30 萬、皮沙發 40 萬、按摩椅 50 萬、噴射椅 70 萬、黃金王座 100 萬。
- 已擁有的椅子保留；改裝、塗裝價格與賽後獎金沒有變。稀有度標示門檻跟著調整。

## 2026-12-08 辦公椅甩尾王：翻車鐵櫃、彈飛機關、辦公室大風、電腦加強
- 鐵櫃（每圈 5 個）撞到翻車、可跳過；彈簧墊（3）彈上天吃金幣；彈簧拳套（3）與大彈力球（2）把人打飛，打飛期間路緣拉不住會掉下去。
- 大風：開賽 8 秒後每 19／15／12.5 秒（依難度）一次，預告 1.8 秒、吹約 3 秒；反向打舵抵銷大半，朝風甩尾完全定住。機關與風向都由比賽時間算出，連線不需同步（只多傳翻車姿勢）。
- 電腦：速度約快 6～8%、落後時追得更兇、更常閃避與跳過機關、會扛風、道具用得更快。
- 驗證：各機關模擬觸發與截圖、各關跑完整場。尚未做真機手感測試與實際兩台連線。

## 2026-12-08 辦公椅甩尾王：比賽中拿掉白色膠囊
- 提示訊息改成上方的描邊白字（原本在畫面中間的白底膠囊）；甩尾分數拿掉白底；設定／暫停／離開縮成半透明圖示；空道具框與大風預告改半透明深色。

## 2026-12-09 權限總覽補上新功能欄位
- 權限總覽原本只列 6 個頁面＋17 項功能。現在最右邊多了 16 個新功能欄位（唯讀）：設計部工具（行事曆、記事本、專案分配、案件進度、作品牆、短網址）、元宇宙與遊戲（元宇宙、小遊戲、角色與平台幣、午餐地圖）、小幫手（使用、教小幫手）、後台細項（設計列表設定、操作紀錄、權限總覽、備份與還原）。
- 這些功能不在「帳號權限」表，欄位是依前台目前的實際規則推算（`listPermissionOverview` 的 `features`）；新增或調整功能規則時，要同步改 `PERMISSION_FEATURE_LIST` 與推算條件。Worker 需部署才會生效。

## 2026-12-09 lens-shop（shop.emc-art.com）新增「揪飲料團」
- 使用者要把午餐探險隊的飲料團功能搬進團購站：開團時有飲料店清單、貼開團連結開團，**點餐與付款留在你訂／Uber Eats，團購站不做點單**，只記截止時間與跟團名單。
- 後端（`lens-shop/src/index.js`）：`POST /api/admin/campaigns` 接受 `linkGroup`（店名、平台、開團連結）建立 `linkOnly` 團購；新增 `POST /api/join`、`/api/leave`（需 Google 登入，名單存 kv `<id>:members`）；`/api/campaigns` 帶回 `linkOnly`、`platform`、`members`、`memberCount`、`joined`；`/api/orders` 對這種團購一律拒絕；結單時不代填、不寄明細信；刪除團購時一併清掉名單。
- 前端（`lens-shop/public/index.html`）：「我要開團」新增「揪飲料團」→ 飲料店清單（你訂／Uber Eats 分頁、搜尋）→ 開店家頁 → 貼連結＋選截止時間（含 1 小時／3 小時／今天 18:00／明天 12:00／3 天後 17:00）→ 建立；團購頁顯示倒數、「去下單」（自動記入名單）、「退出跟團」、跟團名單；選單隱藏購物車／訂單列表；團購選擇頁卡片顯示「N 人跟團」。
- 飲料店清單是從 map-emc-art 複製來的 `lens-shop/public/drink-stores.json`、`drink-ue.json`（公開店家資料）；那邊重掃後要再複製一份。
- 這個 Worker 不在自動部署裡，需在有登入 Cloudflare 的電腦於 `lens-shop/` 執行 `npx wrangler deploy`（不動 D1 資料與 secrets）。
- 午餐探險隊（地圖）的「想喝飲料」先保留，之後再改成導向團購站。尚未在實機測試。

## 2026-12-09 lens-shop：揪飲料團顯示你訂的目前訂單（機器人只讀）
- 團購頁（你訂的揪飲料團）新增「目前訂單」卡：每位同事點了什麼、金額、合計杯數，附「更新於」時間與「更新訂單」鈕。Uber Eats 之後再接。
- 做法：按「更新訂單」→ Worker 觸發私有 repo `lens-shop-filler` 的 `read-orders.yml` → `read-nidin.mjs` 以訪客身分只讀你訂的團單（不加入、不送出任何品項）→ 回報 Worker `POST /api/fill/orders`（用 `FILL_KEY`）→ 存在 kv `<id>:platOrders`。同事讀 `GET /api/plat-orders`（需登入），更新有 45 秒冷卻。
- 平台回傳的品項欄位（品名、杯數、選項）是依網站程式推測的，需用真實團單核對；`node read-nidin.mjs <團代號> --raw` 會印出原始結構。
- 需要：`lens-shop` 重新 `npx wrangler deploy`（Worker 已有 `GH_DISPATCH_TOKEN`、`FILL_KEY`）。

## 2026-12-09 lens-shop 改為推到 main 自動部署
- 新增 `.github/workflows/deploy-lens-shop.yml`：`lens-shop/` 有變動就語法檢查後 `wrangler deploy`（也可在 Actions 頁手動觸發）。沿用 `worker/` 那組 GitHub Secrets `CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`。
- 沒有跑 `npm test`：它讀 iMac 桌面上的 Excel 檔，在雲端一定失敗。

## 2026-12-09 你訂「目前訂單」欄位核對
- 用真實你訂團單核對：訂單在 `group_buy_head_order_info`（團主自己）與 `group_buy_follower_order_list`（跟團者）的 `product_simple`；品名 `name`、選項 `additional_name`（如「去冰/無糖」）、杯數 `amount`、單價 `price`、訂購人備註 `sticker_memo`。機器人（`lens-shop-filler/read-nidin.mjs`）已改成這些欄位並納入團主訂單。
- 跟團者的欄位只確認了團主那一筆，跟團者應為同樣結構，仍待有人跟團時再核對。

## 2026-12-09 lens-shop：揪飲料團「目前訂單」加入 Uber Eats
- 機器人新增 `lens-shop-filler/read-uber.cjs`：無頭瀏覽器以訪客加入揪團單（不加品項、不送單），呼叫 `getDraftOrderByUuidV2` 讀購物車再回報；`read-orders.yml` 依團購平台自動選你訂或 Uber Eats。Worker 的更新端點與前台「目前訂單」卡不再限你訂。
- Uber Eats 的欄位（誰點的、品項、選項）是推測的，尚未用真實揪團核對；`read-orders.yml` 可手動帶 `link`＋`raw=true` 印出原始結構。

## 2026-12-09 lens-shop：揪飲料團頁面改版
- 頂部改用一般團購頁同款的標題區與倒數面板（日期＋天／小時／分鐘／秒數字方塊，剩不到 1 小時變紅）。
- 「去下單」改成醒目的主按鈕「前往你訂／Uber Eats 點餐」，上方有兩步驟說明（到平台點餐 → 回來看訂單），「退出跟團」降為文字連結。
- 跟團名單與「目前訂單」分成兩張卡（手機上下排列）；訂單卡有人數／杯數／合計三格摘要，每人一列、品項與選項分行、金額靠右。

## 2026-12-09 lens-shop：揪飲料團不再需要登入、移除跟團名單
- 揪飲料團頁面不需要登入：讀取「目前訂單」與按「更新訂單」都不驗證身分（更新維持 45 秒冷卻）；「前往你訂／Uber Eats 點餐」直接開平台頁，不再自動記入名單。
- 移除左側跟團名單與「退出跟團」；人數改依機器人讀到的訂單列表計算，團購選擇頁卡片顯示「N 人點餐」。開團後不再自動把團主加入名單。`/api/join`、`/api/leave` 端點保留但前台不再使用。

## 2026-12-09 lens-shop：揪飲料團訂單自動更新（移除「更新訂單」鈕）
- 你訂：Worker 直接呼叫你訂 API 讀訂單（`src/nidin.js` 的 `readNidinOrders`，訪客帳號存在 kv `nidinGuest`，失效才重新註冊）；`GET /api/plat-orders` 發現資料超過 20 秒就即時重讀。實測首次約 2 秒、之後約 0.6 秒。不再經過 GitHub 機器人。
- Uber Eats：資料超過 90 秒且有人開著頁面時，由 `GET /api/plat-orders` 觸發雲端機器人（同一團 60 秒最多一次）。
- 前台頁面每 15 秒自動重抓（頁面在背景時暫停），移除「更新訂單」按鈕。已截止的團不再重讀，顯示最後一次的資料。

## 2026-12-09 lens-shop：揪飲料團下單按鈕移到綠色區塊左下
- 「前往你訂／Uber Eats 點餐」改成白底綠字的大按鈕，放在綠色標題區左下（手機版滿版置中），下方一行小字說明；移除原本的步驟說明卡。已截止的團不顯示按鈕。

## 2026-12-09 lens-shop：修正揪飲料團搜尋框無法用輸入法
- 原因：每輸入一個字就把整個視窗（含輸入框）重新畫，輸入法組字被打斷。改成只更新下方店家列表，輸入框不動，並在組字中（`isComposing`）暫不篩選、組字完成才篩選。用 Chromium 模擬輸入法組字實測焦點不丟、篩選正確。

## 2026-12-09 lens-shop：Uber Eats 訂單改由公司 iMac 讀取（準備階段）
- 雲端機器人（GitHub Actions）連 Uber Eats 會被 Cloudflare 擋在「Just a moment…」驗證頁，讀不到揪團單；不採用偽裝瀏覽器等繞過方式，改由公司 iMac（一般辦公室網路）讀。
- Worker：新增 `GET /api/fill/read-targets`（`x-fill-key` 驗證），列出進行中的 Uber Eats 揪飲料團；頁面每次讀取會記下「有人在看」（kv `<id>:platSeen`）。Uber Eats 不再觸發 GitHub 機器人。
- 私有 repo `lens-shop-filler` 新增 `ue-watch/`（`ue-watch.mjs` 背景程式、launchd plist、`INSTALL.md`）：不用 AI；有人在看且資料超過 45 秒才讀；只讀不下單。`read-uber.cjs` 補上 iMac 的 playwright 路徑。
- 尚待在 iMac 上安裝、用真實 Uber Eats 揪團核對欄位（誰點的、品名、選項、杯數）後才算完成。

## 2026-12-09 lens-shop：Uber Eats 揪飲料團改為只放下單按鈕（不顯示訂單）
- 公司 iMac 也被 Uber Eats 的 Cloudflare 驗證擋下，無法自動讀取，所以沒有安裝背景服務；不採用偽裝瀏覽器等繞過方式。
- Uber Eats 的揪飲料團頁面只保留倒數與「前往 Uber Eats 點餐」按鈕，說明改為「訂單請到 Uber Eats 的揪團單查看」；團購選擇頁卡片改顯示「Uber Eats／飲料團」。你訂團維持自動顯示訂單。
- 之前準備的 `read-targets` 端點與 `lens-shop-filler/ue-watch/` 保留但未啟用；之後若 Uber Eats 的驗證放寬或有其他可行來源再啟用。

## 2026-12-09 lens-shop：Uber Eats 揪飲料團「讀取本團」書籤
- 做法改為真人操作（Uber Eats 會擋機器人，不繞過）：已加入 Uber Eats 團購的同事把團購頁的「讀取本團」書籤存起來，在 Uber Eats 點開購物車（團購訂單）後按書籤，書籤會展開「群組中的其他人」，讀姓名、品項、規格、數量與金額，開啟團購站的預覽頁 `/g/<團>/import`；確認後按「確認送出」才寫回，頁面標示由誰讀取與時間。
- Worker：`GET /api/plat-orders/kit`（每團一組寫入金鑰，kv `<id>:platKey`）、`POST /api/plat-orders/report`（金鑰驗證、只收 Uber Eats 揪飲料團、截止後拒收）。Uber Eats 團頁面改回顯示「目前訂單」卡與書籤說明。
- 解析依實際截圖的文字結構寫成，用模擬畫面測試通過；尚未在真實 Uber Eats 頁面上跑過，欄位若對不上需依實際內容調整（`index.html` 的 `ueReaderFn`）。
- iMac 讀取程式（`lens-shop-filler/ue-watch`）與 `read-targets` 端點維持未啟用。

## 2026-12-09 lens-shop：Uber Eats「讀取本團」新增貼上備案
- 使用者回報書籤讀不到（Uber Eats 的網頁安全設定可能擋掉書籤的 `javascript:` 程式）。新增備案：團購頁「貼上購物車文字」，同事在 Uber Eats 展開購物車、複製文字貼上，用同一套解析（`ueParse`）後進預覽頁確認再送出。解析抽成共用函式，書籤與貼上共用。

## 2026-12-09 lens-shop：Uber Eats「讀取本團」改為直接讀購物車資料
- 依使用者在自己瀏覽器主控台印出的真實資料改寫：書籤在 Uber Eats 頁面（已加入團購者）以同網域呼叫 `getDraftOrderByUuidV2`，讀 `shoppingCart.groupedItems`（每人的 `name`、品項 `title`／`quantity`／`price`（分）、規格 `customizations`），本人由 `eaterUuid` 判斷；不再解析畫面文字，也不需展開購物車。揪團 UUID 從團購的開團連結帶入。
- 書籤被 Uber Eats 擋掉時，可「複製書籤程式碼」貼到瀏覽器主控台執行；原本的「貼上購物車文字」保留為最後備案。以使用者提供的資料結構做模擬測試通過；金額假設 `price` 為單杯金額（分），需用真實團確認。

## 2026-12-09 團購頁：Uber Eats 揪飲料團移除「讀取本團」，改為自動顯示並自動更新（lens-shop）

- 揪飲料團頁面拿掉「讀取本團」書籤、貼上購物車文字與確認預覽頁（`/import`）；Uber Eats 的訂單改由公司電腦自動讀取，頁面直接顯示。
- 頁面文字改為「這裡會自動顯示目前的訂單」，「目前訂單」每 15 秒自動更新，切回分頁時立刻更新一次（頁面開著也會通知電腦有人在看，才會去讀）。
- 後端的 `/api/plat-orders/kit`、`/report` 仍保留，沒有動。本機用測試資料確認：卡片已移除、新訂單 15 秒內自動出現、主控台無錯誤。

## 2026-12-09 團購後台：開團者可「取消訂單」／「恢復訂單」
- 團購後台訂單列表每筆多了「取消訂單」（可選擇是否寄信通知訂購人）與「恢復訂單」。取消後訂單保留紀錄、標示「取消」，不計入彙總與金額；恢復後重新計入。「刪除」仍是永久移除。
- 後端：`POST /api/admin/orders/:id/cancel`、`/restore`（`lens-shop/src/index.js`）。

## 2026-12-09 團購卡牌「團購中」膠囊配色對調
- 原本淺粉底＋粉紅字，改為粉紅底＋淺粉字。

## 2026-12-09 「餐飲團」改名「揪飲料團」
- 我要開團、後台、團購卡牌等畫面上的「餐飲團」一律改稱「揪飲料團」。

## 2026-12-09 「團購中」膠囊配色對調補修
- 上次被後面一條 !important 規則蓋掉，已改在該規則（全部團購、我參加過、後台共用）。

## 2026-12-09 我要開團：移除重複的「揪飲料團」（原餐飲團）選項
- 開團選單只留一個「揪飲料團」（貼 Uber Eats 連結、自動讀取訂單那個）。預設選「隱眼團」。

## 2026-12-09 「團購中」膠囊改醒目黃底
- 改為亮黃底（#ffd23f）深棕字，在綠色卡片上更醒目。

## 2026-12-09 我要開團：「自訂團」移到最右

## 2026-12-09 揪飲料團卡牌：顯示點餐人數、Uber Eats 滿 199 元開團成功
- Uber Eats 揪團卡牌改顯示「N 人點餐」，目標固定為滿 NT$199 開團成功（金額取自自動讀到的訂單，進度條與「開團成功」標籤同步）。你訂團沒有金額上限，卡牌註明「你訂沒有金額上限」。

## 2026-12-09 「揪飲料團」統一改稱「飲料團」

## 2026-12-09 飲料團後台顯示自動讀到的訂單；Uber Eats 團訂單最下方顯示匯款資訊
- 後台飲料團（Uber Eats／你訂）原本訂單表是空的（訂單在平台上），改為顯示機器人自動讀到的訂單（人數、杯數、合計、各人品項），「複製點餐清單」也改用這份。
- Uber Eats 團若在設定填了匯款資訊（銀行帳號或 LINE Pay），團購頁與後台訂單最下方會顯示匯款資訊。

## 2026-12-09 團購列表（/campaigns）自動更新 Uber Eats 訂單
- 之前列表頁沒人「看」團，機器人就不會去讀新訂單，卡牌人數／金額不更新。現在開著列表頁就會讓機器人持續讀取進行中的 Uber Eats 團，列表資料快取縮短為 10 秒。

## 2026-12-09 後台：歷史團購移到訂單下方

## 2026-12-09 匯款資訊：戶名沒填就不顯示

## 2026-12-09 飲料團卡牌左下角顯示已點餐的人名
- Uber Eats／你訂團卡牌之前永遠顯示「還沒有人下單」，改為顯示自動讀到的訂購人。

## 2026-12-09 團購列表頁上方導覽只留「全部團購」「管理」
- /campaigns 原本顯示隱眼團專用的開始選購、促銷活動、規格表等按鈕，現在移除。
## 2026-12-09 午餐探險隊的飲料團同步到團購平台
- 在午餐探險隊（map.emc-art.com）開飲料團（你訂／Uber Eats）時，團購平台（shop.emc-art.com）會自動多出一個對應的團（代號 `m-<揪團代碼>`，團名＝店名、截止時間＝午餐探險隊設定的截止、備註註明主揪）；結單時團購平台那團跟著結束，取消則整團刪除。
- 做法：團購站新增 `POST /api/map/group`（標頭 `x-map-key`，secret `MAP_SERVICE_KEY`）；午餐探險隊（repo map-emc-art）新增 `lib/shop-sync.ts`，在開團／結單／取消後通知團購站，失敗不影響揪團。
- **要生效需兩邊各設一次同一個值**：團購站資料夾 `npx wrangler secret put MAP_SERVICE_KEY`，午餐探險隊 `wrangler secret put MAP_SERVICE_KEY`（值自己產生，不要寫進檔案）；沒設定時兩邊都安靜略過。既有的團不會補同步，只對之後新開的團。

## 2026-12-09 未登入／團購列表頁不再帶入上一個團購
- 未登入的 /admin 只顯示登入頁，頁首顯示「凱曜團購平台」而不是上次的團名，不再自動跳進某一團；團購列表與登入頁不顯示即時聊天室。

## 2026-12-09 團購平台開的飲料團同步到午餐探險隊
- 在團購平台開 Uber Eats／你訂飲料團，午餐探險隊會多一個對應的飲料團（id 為 shop-團購代號）；團購平台結束該團、刪除該團時，午餐探險隊那邊也同步結束、取消。從午餐探險隊同步過來的團（m- 開頭）不會再回送，避免重複。
- 與先前午餐探險隊→團購平台共用同一組 MAP_SERVICE_KEY。

## 2026-12-10 飲料團選錯店家時以開團連結的店名為準
- 開團時點 A 店卻貼了 B 店的連結，團名會自動更正成連結實際的店：你訂在開團當下更正；Uber Eats 要等訂單讀取程式第一次讀到後更正（擴充功能需 0.1.3）。午餐探險隊的團名與地圖圖釘同步更正。

## 2026-12-10 飲料團訂單列表顯示單品價格
- 團購頁與後台的飲料團訂單，每個品項後面顯示金額（單價×數量）。

## 2026-12-10 飲料團杯數不計塑膠袋
- 塑膠袋、提袋等不算杯數，金額照常計入。

## 2026-12-10 飲料團訂單更新加快
- Uber Eats 訂單約每 15 秒讀一次（擴充功能 0.1.8），團購頁每 10 秒刷新。

## 2026-12-10 飲料團結單與到時自動下架
- 午餐探險隊的飲料團在結單或到截止時間後就從清單與地圖移除；在團購平台結單或刪除地圖開的團，地圖也同步。

## 2026-12-10 延長飲料團會同步到地圖
- 在團購平台修改截止時間或重新開團，午餐探險隊的團跟著更新、重新上架。

## 2026-12-10 飲料團列入「我參加過的團」
- 登入後在飲料團按「前往點餐」，該團會列在「我參加過的團」。

## 2026-12-10 開飲料團分個人團／福委團，可填收款資料
- 開團視窗可選個人團（今天截止）或福委團（指定日期，最長 30 天）。
- 可填匯款帳號與 LINE，勾選後記在帳號，下次自動帶入；填了就顯示在團購頁。

## 2026-12-10 福委團不顯示收款資料
- 開福委團時不用填匯款資訊。

## 2026-12-10 團購網站：飲料團名稱被改成上一團的店名
- 讀單擴充功能重複使用上一團的分頁時，把舊頁面的店名回報回來，系統誤把「序序茶」改成「迷客夏」。
- 擴充功能 0.1.9：換團時先重新開那一團的頁面才抓店名；網站只採用新版回報的店名。已把這一團改回序序茶。

## 2026-12-10 團購網站：Uber Eats 飲料團金額不對
- 原本把單杯價又除以杯數，也沒算加料與買一送一。讀單擴充功能 0.1.10 改用 UE 結帳畫面的實付金額（讀不到時用原價加料）。

## 2026-12-10 團購網站：飲料團卡片的分享文字
- 卡片上的分享改成和午餐探險隊一樣的簡短格式（主揪、店名、截止時間、想喝就按 +1、團購網址）。

## 2026-12-10 團購系統：時間截止就算結單

- 歷史團購裡，過了截止時間的團「結束時間」顯示截止時間（原本是「—」）。
- 歷史團購不再顯示「結束」按鈕（已經結單了）；要再開放用「延長」。

## 2026-12-10 午餐探險隊管理後台（試辦成效數據）
- 午餐探險隊（repo map-emc-art）新增 `/admin` 管理後台，只有管理者能進：數據總覽（覆蓋率、前後找餐耗時、回訪率與第 2／4 週留存、成團率、團後評分率、新店建檔與評分筆數、回饋修復天數、週趨勢、同事使用狀況）、回饋與回報（可標記已修復）、揪團紀錄、設定（試辦起始日、全公司人數、前測基準分鐘、覆蓋率目標，另含 Google Chat 串接）。
- 新增記錄「開啟網站」（每人 30 分鐘最多一筆）、新店建檔紀錄、回饋修復時間；這些只從上線後開始累積，所以試辦前的找餐耗時要靠手動基準。
- 使用前請到後台「設定」填試辦起始日與全公司人數。

## 2026-12-11 設計儀表板新增「合作統計」分頁
- 把「五位設計師分數大表」的內容做進儀表板：設計師總覽、月份分布、客戶排行、企劃組別 × 設計師分數、各設計師合作企劃、客戶明細（含專案明細）。
- 全部用儀表板目前的資料即時計算，不把大表數字寫進程式。可切「近 12 個月」（往回算到上方選的月份）或「整年度」，上方的設計師與搜尋篩選同樣有效。
- 企劃組別依設定表的部門／組別歸類；中文名、英文名、帳號用設定表比對成同一人，對不到的歸「其他組」。

## 2026-12-11 資料庫後台可查看歷史資料（唯讀）
- 現行資料庫維持只放最近三個月。「資料庫」頁籤篩選列新增「資料範圍」：最近三個月（可編輯）／歷史資料（唯讀）。
- 歷史資料透過 `sessionDataFile`（database_archive）讀取，排除現行資料庫已有的案件，支援搜尋、篩選、排序、分頁；不顯示編輯／刪除／新增。

## 2026-12-11 合作統計版面調整
- 「企劃組別 × 設計師分數」改名「依組別分數」，依組別合計分數高到低排列。
- 設計師卡片：登入帳號本人排第一，其餘依分數高到低（總覽卡、合作統計、客戶明細一致）。
- 客戶明細的設計師改為一列三位、由左至右，超過換下一列；展開專案明細的那張卡會變成整列寬。

## 2026-12-11 合作統計的月份分布改為新到舊
- 預設最新月份在最上面，點「月份」標題可切回舊到新。

## 2026-12-11 合作統計表格的設計師欄位順序比照卡片
- 月份分布、客戶排行、依組別分數的設計師欄位：本人排第一，其餘依分數高到低。

## 2026-12-11 合作統計的組別合併
- 「非企劃負責人」與「其他組」合併成「其他」。

## 2026-12-11 客戶明細的設計師卡片等高
- 同一個客戶底下的設計師卡片高度一致，「專案明細」固定在卡片底部。

## 2026-12-11 合作統計：卡片固定高度、專案明細新到舊
- 「設計師合作統計」卡片固定高度，卡片內可上下捲動，底部有白色漸層提示還有資料（捲到底漸層消失）。
- 客戶明細的專案明細依開始日期新到舊排列。

## 2026-12-11 小幫手補上午餐地圖「補登沒有點數」的說明

- 同仁問「補登評論為什麼沒有點數」時小幫手答不出來；知識庫午餐地圖主題補上打卡／補登只做記錄、不給平台幣，要拿點數需寫評論。

## 2026-12-11 後台問題回報改成清單呈現
- 原本的五欄看板很窄、不好閱讀，改成一則一張卡片（新到舊），上方依狀態篩選，預設「待處理」（回報中＋評估中＋處理中）。
- 卡片上直接回覆、修改回覆、刪除回覆、用下拉改狀態；刪除回報後會重新讀取，避免列號位移寫到別筆。
- 只改 json_database_admin.html，沿用既有的 replyIssueReport、updateIssueReportStatus。

## 2026-12-11 元宇宙：Lv.500 以上的新稱號與外框（最高 2000）

- 550～2000 每 50 級一個新稱號，共 30 個；最高是 Lv.2000「創世撿神」。
- 新外框：600 熔岩、800 極光、1000 黃金、1250 櫻花、1500 蒼穹、2000 創世。
- 後端同步等級上限由 999 放寬到 9999。升級速度未調整（另行討論）。

## 2026-12-11 元宇宙：500 級以上改成撿 10 次升 1 級

- 500 級以前照舊每 5 次升 1 級，500 級以後每 10 次升 1 級；經驗條、排行榜、里程碑平台幣一起套用。
- 改制時已超過 500 級的廖秦葦維持 600 級不倒扣，之後照新速度升。

## 2026-12-11 元宇宙：500 級以上升級難度改為等比加倍

- 500～800 級每 10 次升 1 級、800～1100 每 20 次、1100～1500 每 40 次、1500 以上每 80 次（原本 500 以上一律 10 次，升到 2000 級太快）。
- 一天撿 175 次的話，升到 2000 級約一年。廖秦葦維持 600 級。

## 2026-12-11 元宇宙：Lv.400 以上換成華麗圖片頭像框

- 400／500／600／800／1000／1250／1500／2000 各一款圖片外框（ChatGPT 生成），放在 `pixel-plaza/assets/frames/`（384px webp，中央圓洞＝圖寬一半，換圖時維持這個比例）。
- 取代原本用 CSS 畫的翅膀、光環與皇冠；左上角狀態卡、角色卡、同事介紹卡都套用。

## 2026-12-11 元宇宙：每款高等級頭像框有不同動態特效

- 400 冰晶掃光與星芒、500 彩虹流光與行星、600 火焰閃動與火星、800 極光流動與波紋、1000 金色光芒與反光、1250 櫻花飄落、1500 聖光脈動與白羽、2000 彩虹神光與星爆。系統開啟「減少動態效果」時停用。

## 2026-12-11 元宇宙寵物：餵食更好按、貓狗不一樣、逗貓動畫重做、心情看天氣

- 點寵物打開面板就能直接按「加飼料／換水」；點碗的範圍也加大，離太遠會自己走過去加。
- 逗貓棒重做：羽毛晃動 → 貓壓低扭屁股 → 飛撲三回合 → 抓到翻肚。
- 狗多了握手、轉圈圈、跟我散步；貓多了拍屁屁。靠近時貓喵、狗汪。
- 心情依台北天氣、有沒有吃飽喝足、今天有沒有人陪。
- 太久沒照顧，信任度與歸屬感會下降（超過 1 個上班日起每天扣，週末不算）。

## 2026-12-11 元宇宙寵物：互動時站在人旁邊

- 握手、餵點心、摸摸、叫牠、陪伴、丟球時，寵物改站在人物左右側（原本會疊進身體裡），狗的距離比貓遠。
## 2026-12-11 人物名牌（個人面板）整體放大
- 頭像框 82→112px、名字 24→34px、所在樓層 11→15px、稱號 13→18px、三格數字與標籤、狀態／心情下拉文字一併加大，面板寬度 400→500px。
- 手機（≤480px）頭像 84px、名字 26px，避免超出畫面。樣式在 `pixel-plaza/gameui.css`。

## 2026-12-11 人物名牌頭像框再放大
- 個人面板頭像框 112→150px（比照左上角人物牌的大頭像比例），等級徽章同步放大；手機 100px。

## 2026-12-11 元宇宙寵物：清便便、叼禮物、洗澡、打扮、日記

- 吃飽一陣子後會大便，點一下清掉；放太久心情變差。
- 信任度到「熟悉」以上，寵物偶爾叼一個圖鑑道具給你（每天一次）。
- 一週可以洗一次澡：狗甩水、貓逃跑。
- 可用平台幣買紅領巾、蝴蝶結、金鈴鐺項圈、派對帽、小皇冠，大家都看得到（聖誕節期間先穿聖誕裝）。
- 寵物面板多了「寵物日記」。
- 修好寵物碗點不到、飼料不會顯示的問題（上一版一行註解把後面的程式吃掉了）。

## 2026-12-11 寵物配件蓋過聖誕裝

- 寵物有戴配件時，現在就顯示配件（取代聖誕裝）；沒戴的照樣穿聖誕裝。12/24、12/25 一律只穿聖誕裝。

## 2026-12-11 寵物聖誕裝日期

- 只穿聖誕裝的日子改為整個聖誕週 12/21～12/25。
## 2026-12-11 人物名牌頭像框真正放大（修正）
- 先前調大無效：另一條規則 `.cp-av{width:60px!important}`（精簡版角色頁）一直蓋住個人面板的尺寸。改成加 `!important`，頭像框 132px（手機 84px），等級徽章與上下留白一併調整，比例接近左上角人物牌。


## 2026-12-11 寵物打扮：小圖、顏色、道具歸個人

- 打扮道具改用小圖顯示，每個道具有 9 種顏色可選。
- 道具歸購買的人：買一次四隻寵物都能戴，每個人都能幫寵物換上自己的道具，大家都看得到。先前買過的算在當時付款的人身上。
- 迎接動作：主人回來時，狗繞著人跑圈圈，貓停在人面前搖。

## 2026-12-11 貓咪搖屁股不再自己跑回去

- 貓在你面前搖（迎接、拍屁屁）時會留在原地，你走開或過 1 分鐘才回原本的地方。

## 2026-12-11 寵物日記記錄每一位同事

- 日記下面列出當天每位同事做了什麼，加飼料、換水也會記下來。

## 2026-12-11 寵物禮物有獎勵、信任度會爭寵

- 寵物叼禮物給你時，撿拾次數 +5、翻身記能量 +10（每隻每天一次，四隻最多 20 次撿拾、40 能量）。
- 有人跟寵物的信任度上升時，其他同事對那隻寵物少 1，每人每隻一天最多少 3。

## 2026-12-11 寵物飼料與水的進度條

- 飼料、水按鈕顯示剩多少（加滿是 100%，約 8 小時吃完），用完才能再加。

## 2026-12-11 人物名牌頭像框縮小三分之一
- 個人面板頭像框 132→88px（手機 84→56px），依使用者要求。

## 2026-12-11 限時動態：載入畫面、暫停與倒帶

- 載入中顯示轉圈，不再整片黑；載好才開始計時，載入失敗可以點一下重試。
- 可以暫停（按鈕或點畫面中間）、倒退／快轉 5 秒、拖曳進度條。左右兩側點一下仍是上一則／下一則。

## 2026-12-11 人物頭上的限時動態圖示放大

- 頭上的限時動態對話框圖示放大將近一倍，比較好點。

## 2026-12-11 首頁頭像的限時動態點不開
- 原因：首頁是叫隱藏的 2D 元宇宙視窗播放，該視窗 11/01 停用後點氣泡就沒反應。
- 改成首頁自己播放（`site.js` 的 `storyOpen`）：照片 6 秒、影片播完換下一則，可暫停、左右切換、按讚、留言，Esc 或點外面關閉。

## 2026-12-11 限時動態操作簡化

- 拿掉下面的播放控制列。上方進度條可以拖拉；點影片左邊倒退 5 秒、右邊快轉 5 秒、中間暫停；最左右兩側的箭頭切換上下一則（沒有就不顯示、不動作）。

## 2026-12-11 首頁限時動態同步更新

- 看過的限時動態再點一次直接播，不用重新載入。
- 操作和多元宇宙一樣：上方進度條可拖拉；點左半倒退 5 秒、右半快轉 5 秒、中間暫停；兩側箭頭換上下一則，沒有就不顯示。

## 2026-12-11 限時動態載入更快

- 多元宇宙的限時動態看過的不用重新載入。
- 會提前載：看這一則時先載下一則；首頁滑鼠移到限動圖示就開始載；多元宇宙進場幾秒後先載最多兩則沒看過的。
## 2026-12-11 合作統計客戶明細：點專案看作品
- 設計儀表板的客戶明細，點專案列會開視窗：左邊大圖，多圖時下方縮圖列可左右滑動（也能按箭頭、鍵盤方向鍵、手機滑動），右邊是案件資訊；同專案多件可在右欄切換。
- 圖片來自歷史與目前兩邊的修改紀錄，最新一輪排前面，未發信的圖不顯示。

## 2026-12-11 合作統計客戶明細：點企劃只看配合專案
- 在設計師卡片點某位配合企劃，專案明細只列和這位配合的專案；再點一次或點其他空白處解除。

## 2026-12-11 儀表板與資料庫後台加上載入緩衝畫面
- 和首頁同一款綠底 logo、進度條、語錄；資料讀完（或出現登入畫面）後淡出，最多 20 秒。程式在 emc-splash.js。

## 2026-12-11 後台：合作統計唯讀分享連結
- 管理者在儀表板「合作統計」右上按「分享連結」，可產生免登入的唯讀網址（7 天～1 年），可限定單一客戶，隨時停用。
- 打開連結只看得到合作統計。資料由 Worker 過濾（worker/src/collab-share.ts）：只給畫面需要的欄位，不含簡報／素材連結、修改內容、信箱；限定客戶時其他客戶不傳出；只給近三年。
- 連結的雜湊存在 Durable Object storage（collabShare:*），不寫進 JSON 快照。

## 2026-12-11 後台：分享連結可多選客戶
- 開放範圍改成勾選清單，可全選或選多個客戶；三個欄位高度一致。舊連結照常可用。

## 2026-12-11 手機版作品視窗關閉鈕移到右上角
- 原本在下方資訊欄，改到視窗右上角蓋在圖片上。

## 2026-12-11 作品視窗加上一篇／下一篇
- 電腦版在視窗左右兩側、手機版在視窗下方；照同一客戶的專案順序切換，有點選企劃時只在篩選結果裡切。

## 2026-12-12 合作統計：點企劃名字展開專案
- 「設計師合作統計」與「客戶明細」的配合企劃清單，點企劃名字會在名字下方展開和這位企劃配合的專案（專案名稱、最早開始日、件數、分數；設計師合作統計另外標客戶），再點一次收合，可同時展開多位。
- 展開的專案點下去一樣開作品視窗，上一篇／下一篇只在這份展開清單裡切換。
- 取代 12/11「點企劃只看配合專案」的篩選方式：客戶明細下方的「專案明細」恢復固定列出全部專案。

## 2026-12-12 網站不讓 Google 收錄
- 全站 37 個 HTML 頁面都加上 `<meta name="robots" content="noindex, nofollow">`（原本只有 404 與元宇宙 viewer 有 noindex，已統一成同一行）。
- 新增根目錄 `robots.txt`：暫時允許爬取，因為 Google 要讀得到頁面才看得到 noindex、把已收錄的頁面移除；若先用 `Disallow: /` 全擋，已收錄的頁面反而可能一直留在搜尋結果。等 Search Console 確認都移除後可改成全擋。
- GitHub Pages 無法設定 `X-Robots-Tag` 標頭，所以 .md、圖片等非 HTML 檔案無法逐一標 noindex；要加速移除請在 Google Search Console 用「移除網址」。
- 之後新增 HTML 頁面記得在 `<head>` 加同一行 meta。

## 2026-12-12 辦公室槍戰改成 3D 第三人稱（椅戰到底，測試中）
- 使用者要求參考坐辦公椅射擊的 roguelite 競技場生存遊戲架構重做辦公室槍戰：改成 3D 第三人稱、不要紙片人，只放進我們自己的角色與武器。先寫企劃 `fps/PLAN-3D.md` 再實作。
- 人物改用元宇宙的 6 位 3D 模型（Noise、Machi、Anna、Amber、Leona、傅思凱）坐在立體辦公椅上；武器沿用原本 6 把立體槍，怪物沿用舊版立體怪，另外新做垃圾桶、檔案櫃、仙人掌、暴走辦公椅與魔王「暴走影印機」。
- 玩法：一局 3 層樓（開放式隔間、員工餐廳、接待大廳），每層撐 3 分 30 秒，1 分 45 秒出小魔王，時間到出魔王，打倒後搭電梯下樓。擊倒掉光球、升級三選一（武器、毒火冰電、環繞訂書針、無人機、砲台、尖刺椅背、生存、加裝副武器），主武器傷害與射速升滿會進化。支線：打紙箱、撿垃圾、死亡圈守點。椅子技能三選一（旋轉、火箭椅、砸地），每位角色一招大絕。局外金幣在「椅子工坊」升級椅子、解鎖武器與 Perk（只存本機）。
- 舊版整份保留為 `fps/classic.html`；遊戲仍是下架狀態，新版用 `https://emc-art.com/fps/?beta=1` 測試（該裝置之後直接開 `fps/` 也能進）。要正式上架：刪掉 `fps/index.html` 開頭的導向，並把入口加回 `pixel-plaza/index.html` 的 `EXP_GAMES`。
- 技術：three.js r170（vendor）、`fps/tps/shim.js` 讓舊的 `kit.js`／`guns.js`／`mobs3d.js` 直接沿用。詳細在 `fps/README.md` 開頭的「3D 新版」一節；測試 `node fps/tps-test.mjs`。
- 驗證：headless Chromium 看過電腦 1280×800、手機橫式 844×390、直式 390×844、深淺色、三層樓、升級三選一、魔王戰與電梯；自動玩家打到第 100 秒約 9 級。真手機觸控手感、滑鼠鎖定、整局數值還沒實測。

## 2026-12-12 椅戰到底畫面升級成寫實光影（測試中）
- 使用者說 3D 版畫面太廉價，要有真實光影與真實物件的高級感，並指定用 Higgsfield 製作。
- 用 Higgsfield 生成 8 張寫實材質（地毯、大理石、水磨石、橡木、牆面、隔板布、天花板、窗外夕陽城市）與 6 件家具的 3D 模型（辦公桌、盆栽、影印機、販賣機、沙發、檔案櫃），約花 200 點。
- 三層樓重做成有落地窗、天花板嵌燈的寫實辦公室；加上即時陰影、環境反射、環境遮蔽、泛光、槍口與爆炸閃光；人物、怪物、槍、椅子都改成會吃燈光的材質。玩法與碰撞沒有改。
- 新增畫質「高／中／低」：電腦預設高、手機預設中，選單可切換。仍只在 `https://emc-art.com/fps/?beta=1` 測試，上架狀態沒動。細節在 `fps/README.md`「寫實畫質」一段。

## 2026-12-12 椅戰到底介面改成高級遊戲風（測試中）
- 使用者說遊戲的測控介面太廉價。血條、經驗、計時、任務、魔王血條、準心、技能按鈕全部重做成深色毛玻璃＋細線框＋切角的風格；技能鈕換成線條圖示，冷卻時會顯示扇形與剩餘秒數，大絕有充能外圈。
- 選單、椅子工坊、升級三選一、暫停與結算面板也改成同一套風格，仍跟網站的深淺色。玩法沒變，仍只在 `?beta=1` 測試。

## 2026-12-12 椅戰到底：人物套用帳號、一年養成、遊戲幣、多人合作、音樂音效（測試中）
- 人物自動套用登入帳號在元宇宙的 3D 人物，選單只選主武器、椅子與椅子技能；還沒有 3D 模型的同事與訪客先坐灰色「代班假人」。原本 6 位角色的被動與大絕改成跟著 6 張椅子走。
- 養成拉長到約一年：新增「職級（年資）」只能靠玩這款累積，職級決定能解鎖的椅子、武器、技能、Perk 與升級上限；椅子工坊擴充成 8 種零件各 30 級、6 把武器熟練度各 20 級、12 個 Perk、3 格 Perk 欄位；通關後開放「加班難度 1～20」。估算（一天 4 局）寫在 `fps/README.md`「一年養成估算」。
- 局內賺的與工坊花的改成小遊戲共用的遊戲幣（和賽車一起算每日 5,000 上限）。後端 `worker/src/game-gold.ts` 新增 `chair` 這款遊戲並補測試。
- 舊版槍戰入口移除，舊網址 `fps/classic.html` 會轉到新版。
- 新增多人合作闖關（2～4 人，快速配對或 6 碼房號，沿用對決的連線房間）：房主負責怪物，人越多怪物越多、越硬，魔王血量另外加；有人倒下撐到下一層樓就救回，全員倒下才結束。
- 加回舊版槍戰的背景音樂（選單就開始播），音效換成 Higgsfield 生成的 23 個音檔（約 140KB），「說明與音量」可分開調音樂與音效。
- 仍只在 `https://emc-art.com/fps/?beta=1` 測試，上架狀態沒動。驗證：`node fps/tps-test.mjs` 11 項通過；Worker 型別檢查通過、遊戲幣測試通過（全套另有 3 項既有失敗，與這次無關）；headless Chromium 看過選單、工坊、多人大廳、單人遊玩與結算，並用本機中繼開兩個視窗實測多人（怪物同步、魔王、下樓、倒下與全滅結算、回到房間）。

## 2026-12-12 椅戰到底：槍聲改得好聽、不刺耳
- 使用者說開槍聲太吵，要改成好聽一點的槍聲。用 Higgsfield（Mirelo）重新生成 6 把武器的槍聲，提示詞改成低頻、圓潤、不尖銳的玩具感；裁短（0.1～0.36 秒）、低通去掉高頻刺耳感、尾巴淡出。
- `fps/tps/sfx.js`：槍聲走獨立通道（低通 4.2kHz＋壓縮器），音量整體降約一半，連射武器（訂書機、滑鼠、雷射）最小、間隔拉長，同一把槍同時最多 2 聲（雷射 1 聲），每發音量與音高小幅隨機；命中與爆炸聲也略降。音量面板的音樂／音效仍可分開調。
- 檔案改名加版本參數（sfx.js?v=2、音檔 ?v=2）避免瀏覽器快取舊聲音。

## 2026-12-12 椅戰到底正式上架、大顆足球賽暫時下架、椅戰介面改成甩尾王風格
- 椅戰到底（辦公室槍戰新版）重新上架：拿掉 `fps/index.html` 開頭的測試網址限制（不用再加 `?beta=1`），刪掉 `fps/offline.html`；元宇宙「小遊戲」清單加回（醒目樣式），倉庫東南角原本的大顆健身球與球門換成武器架（深灰洞洞板掛黃色訂書機槍、粉色雷射筆、直尺，下層放滑鼠雙槍與電話榴彈砲），點了直接開遊戲。
- 大顆足球賽暫時下架：元宇宙清單與倉庫入口拿掉；正式網站直接開 `soccer/` 會導到 `soccer/offline.html`（本機不受影響）。程式、配樂、遊戲幣紀錄都保留。恢復上架：刪掉 `soccer/index.html` 開頭的導向，把 `soccer` 加回 `pixel-plaza/index.html` 的 `EXP_GAMES`，並把倉庫入口放回（足球原本的建模可從這次 commit 的上一版找回）。
- 椅戰介面改成辦公椅甩尾王同一套風格：白色圓角膠囊按鈕、主按鈕莓果粉、深藍紫字，深色模式深藍紫；標題粗體加白邊；遊戲中 HUD 改成白字描邊與半透明深紫圓角底，技能鈕紫色圓角方塊、大絕莓果粉。樣式在 `fps/tps-kart.css`（疊在 `tps.css` 後面）。主選單的「開始上班」等按鈕固定在左下，不用捲到底。
- 小幫手知識庫同步：倉庫 7 個入口改列椅戰到底，椅戰到底有完整玩法說明，足球標示暫時下架。

## 2026-12-12 椅戰到底：字型改成圓體
- 使用者要字型改圓體。椅戰到底全部介面（選單、工坊、面板、遊戲中 HUD、傷害數字、隊友名牌、載入畫面）改用 jf open 粉圓（Google Fonts 的 Huninn）。Google Fonts 會依畫面用到的字分段下載，不會一次載入整套中文字；載不到時退回系統字（蘋方、微軟正黑體）。
- 設定在 `fps/tps-kart.css` 的 `--round`，字型連結在 `fps/index.html`。

## 2026-12-12 椅戰到底：主選單的離開鈕點不到
- 使用者回報離開按鈕點不到。原因：上一版把「開始上班」那排按鈕固定在左下角，原本放在最底下的「回元宇宙」連結被那排按鈕蓋住，捲到底也點不到。
- 改成跟辦公椅甩尾王一樣，在主選單右上角放一顆白色「離開」膠囊鈕（在元宇宙裡開時一樣是關掉遊戲視窗）。用瀏覽器在電腦、手機橫拿、手機直拿逐一檢查主選單、多人、說明、工坊、遊戲中暫停、結算畫面的按鈕都點得到。

## 2026-12-12 椅戰到底：關卡改成往前推進的隔間辦公樓面
- 使用者要求：關卡改成在辦公室裡往前走的道路關，只有小魔王和魔王才停在一個範圍打；沿路紙箱要有小補包；而且不要只是長廊，要一整層樓有隔間、要過門。
- 每層樓現在是：起點房 → 兩間辦公室 → 小魔王區 → 兩間辦公室 → 魔王區 → 電梯。房間之間有隔間牆和玻璃自動門，走近就打開、開了不再關；怪物會找門繞過來，部分房間中間有長隔板分成左右兩條路。
- 走進小魔王區／魔王區時前後閘門會關上，打倒才開；畫面上方顯示離下一個戰區還有幾公尺。原本「每層撐 3 分半」與守點任務拿掉。
- 沿路紙箱約一半會掉粉紅十字補包，每包回 12% 血；掉不掉是固定的，所以不會無限補。
- 檢查：設定測試 11 項通過；瀏覽器實測門會開、補包會回血、閘門與魔王流程正常，三層樓都確認從起點走得到電梯。同步更新小幫手知識庫的遊戲說明。

## 2026-12-12 椅戰到底：難度調低
- 使用者說第一關都過不了。查到三個原因：小魔王血量疊了好幾層倍率（第一層約 6,800 血，一下打 46）、魔王血量也被樓層倍率放大（第二、三層要打 1 萬到 3.5 萬血）、還有怪物會擠在還沒開的隔間門後，一開門整群衝出來。
- 調整：第一層怪物變少、變弱、出得慢，小魔王約 1,600 血、魔王約 2,900 血；第二、三層逐層加難但不再誇張。玩家血量 120→150、回血加快、升級稍快；補包掉率提高、每包回 18%。還沒打開的房間不會先生怪。多人與加班的難度加成維持原本比例。
- 用自動玩家實測第一層可以順利通關。

## 2026-12-12 椅戰到底：多人選卡時顯示「無敵」提示
- 使用者問選技能時會不會被打。實際行為：單人選卡時整個遊戲暫停，不會被打；多人時世界不會停（隊友照常打），但選卡的人無敵、怪打不到，8 秒沒選會自動選第一張。
- 這次在多人選卡畫面加一行提示，寫明「選卡期間無敵、不會被打」並倒數秒數。

## 2026-12-13 椅戰到底：修正打完卡住的小怪與結算畫面出不去
- 關卡打完後有小怪停在原地、不會動也打不到：同一隻怪被移除兩次時，程式會誤把清單裡的最後一隻怪刪掉，但畫面上的模型還留著，變成殘影。已改成重複移除時不動作。
- 一樓打完的結算畫面回不了選單：魔王倒下後剛好升級，升級選卡畫面會壓在結算畫面底下，按「回選單」後選卡畫面還蓋著，點了也沒反應。現在結算時會先關掉選卡與暫停畫面，回選單時也會一併關掉。失敗、通關、多人結算走同一條路，都已涵蓋。

## 2026-12-13 椅戰到底：每層格局不同、有高低差，槍特效隨等級變強
- 使用者覺得每一關都長一樣、希望有高低差斜坡與閣樓，也希望槍升級後特效更厲害。
- 三層樓現在格局都不一樣：3F 有東側夾層辦公區和西側閣樓；2F 有兩階梯田式用餐區、東側高架走道；1F 有中央挑高廣場、西側二樓陽台和東側小舞台。隔間牆與門的位置每層也不同。低平台直接走上去，閣樓要走斜坡；怪物會繞去斜坡，在下面卡太久也會直接跳上來。
- 槍的特效分五個階段：升越多火力／連射／彈數，子彈會變大、拖光尾、槍口更亮，再往上子彈會帶電、命中放電，進化後電弧還會跳到旁邊的怪。隊友看到的子彈也會照對方的等級變化。
- 順便修正：被家具卡住的怪會自己往旁邊繞。

## 2026-12-13 椅戰到底：隊友血條、扶起隊友、地形玩法、結算數據表、大廳戰績榜
- 多人時畫面左上看得到隊友血條；隊友倒下，站到他旁邊 3 秒就能扶起來（每人每層樓 2 次，用完撐到下一層），全員倒下才失敗。
- 斜坡與閣樓不再只是擺設：閣樓上一定有補給箱（打破必掉補包），站在高處打怪傷害 +25%，遠程怪會從前方閣樓往下打。
- 每局結束列出每位玩家的傷害、擊倒、承傷、補血、扶起、倒下與貢獻百分比，貢獻最高的標 MVP；單人也有。
- 大廳新增「戰績榜」：戰力排行、線上玩家（戰鬥中／在大廳、武器、椅子、職級、戰力）、我的戰績（最近 10 局、MVP 次數、單局最高傷害）。後端在 Worker 新增 `/minigames/chairsave`（`minigame-board.ts` 的 `chair_prof` 表），沒登入只能看排行。
- 細節見 `fps/README.md`「第 6 輪」。

## 2026-12-13 椅戰到底：多人改成開放式房間
- 多人合作開房預設公開，連線大廳會列出所有公開房間（房主、人數、加班難度、是否戰鬥中），點「加入」就能進去。
- 想只跟朋友玩可以勾「私人房間」，不會出現在列表，朋友照舊輸入 6 碼房號加入。快速配對會先找等人中的公開房間。
- 後端在 Worker 新增 `/minigames/chairroom`（`chair_room` 表，30 秒沒回報就移除），細節見 `fps/README.md`「第 7 輪」。

## 2026-12-13 小幫手視窗：翻身記按鈕改成「小遊戲」選單
- 小幫手聊天視窗下方原本的「辦公室翻身記」按鈕改成「小遊戲」，點一下往上展開選單，列出目前所有小遊戲；選了就和以前點翻身記一樣，開新分頁並帶上自己的名字（闖關榜才認得）。
- 排序：辦公室翻身記固定第一，其他依上線時間新到舊：辦公室丟鼠大賽（12/04）、椅戰到底（11/15）、辦公椅甩尾王（11/14）、辦公室對決、廢紙投籃 3D、截稿倒數 2、設計部遠征隊（11/13）。點選單外的地方或再按一次按鈕會收起。
- 之後新增小遊戲：在 `site.js` 的 `AS_GAMES` 依上線日插到翻身記後面（和元宇宙的 `EXP_GAMES` 同一批遊戲）；小幫手知識庫 `assistant-knowledge.ts` 的小遊戲段落也一起改。「午餐探險隊」按鈕與招呼卡片上的翻身記捷徑不變。

## 2026-12-13 椅戰到底：字型改最粗圓體、標題換橘色、修主選單按鈕跑版
- 字型從 jf open 粉圓（Huninn，只有一種字重）改成 Google Fonts「Chiron GoRound TC」最粗字重 900，選單、工坊、HUD、傷害數字、名牌、結算都套用；仍由 Google 依用到的字分段下載，手機不會一次載整套。
- 標題「椅戰到底」從深藍紫改成活力橘（淺色 `#f26a12`、深色 `#ff9b45`，`shift.css` 的 `--title`），其他介面主色（莓果粉、紫色）不動。
- 主選單下方按鈕列：「椅子工坊」原本被遊戲幣擠成直排，現在四顆小鈕同寬同高、文字不換行，遊戲幣改成工坊按鈕右上角的小徽章；手機直拿時小鈕排成兩欄兩列。

## 2026-12-13 椅戰到底：標題只有「椅戰」兩字換莓果粉
- 使用者說只要「椅戰」兩字換色，而且橘色不搭：撤掉橘色，改成只有「椅戰」用介面原本的莓果粉（深色模式用亮一點的粉），「到底」維持原本深藍紫（深色模式是白字）。

## 2026-12-13 椅戰到底：擊退不會再把小魔王／魔王打出封鎖區
- 使用者回報：打小魔王時，擊退技能把小魔王打到封鎖區的安全門外面，他回不來、玩家也打不到，關卡卡住。
- 原因：安全門很薄，擊退或爆炸推力一大，或小魔王被一群小怪擠進門板裡，碰撞判斷會把他推到門的另一邊；小魔王不像魔王免疫擊退，所以特別容易發生。
- 修法（`fps/tps/game.js` 的 `fenceMobs`）：門關著時，每隻怪都只能待在這一幀開始時的那一側（擊退、爆炸、衝撞、互相推擠都算進去），小怪也不會被打出門外；保險：戰鬥中小魔王／魔王若還是跑到戰區外，會冒紅光直接拉回區內空位。魔王暴走時叫出來的小怪也改成只出現在魔王區裡。
- 實測（本機瀏覽器，單人與 4 人房主各一次）：舊版小魔王貼門猛擊退會飛到門外 8～14 公尺、被小怪擠也會出去；新版都停在門內，硬丟到區外也會被拉回來。多人由房主統一算怪物位置，隊友畫面跟著房主，所以一起修好。

## 2026-12-13 椅戰到底：鏡頭不再被天花板擋住
- 原因：第三人稱鏡頭被拉到天花板（5.2 公尺）以上。低頭瞄準、靠牆時鏡頭會往上抬，站在閣樓上又更高，鏡頭一穿出天花板就看到嵌燈、吊牌和隔間牆頂，人物常被擋住。
- 室內樓層（3F 開放隔間、2F 餐廳、1F 大廳，以及停車場、機房）鏡頭最高只到天花板下 0.6 公尺；超過時壓低高度、水平距離不變。屋頂與工地是戶外，不受限制。
- 隔間牆改用精確算法：鏡頭被牆擋住就停在牆前，不會再穿到牆後看門楣。
- 樓層吊牌、餐廳吊燈、大廳吊環改成「每一件各自淡出」：鏡頭靠近或擋在鏡頭和人物之間時那一件變透明，離開就恢復。閣樓、夾層、斜坡、居高臨下等玩法與碰撞都沒動（`fps/tps/game.js` 的 `stepCamera`／`fadeOverhead`，`world.js` 回傳 `ceil` 與 `overhead`）。

## 2026-12-13 椅戰到底：準心可以上下瞄準了
- 原因：原本的設計是「子彈一律水平飛、準心標在正前方胸口高度」，滑鼠／手指上下移動只會轉鏡頭，打出去的方向不變；而且鏡頭往下看時準心反而往畫面上方跑，看起來像被鎖住。上一版（鏡頭限制在天花板下）把鏡頭高度壓平後，上下轉動的感覺更不明顯。閣樓上的怪因此幾乎打不到（瞄準點也沒算進閣樓高度）。
- 現在：上下移動會改變瞄準仰角（往上最多約 34°、往下約 17°；預設仍是水平，平常玩法手感不變），準心會停在畫面中央附近、指到哪裡子彈就往哪裡飛；閣樓上的怪、從閣樓往下打都瞄得到。子彈碰到天花板會消失。
- 鏡頭碰到天花板（或往上看快碰到地板）時，改成沿著視線把鏡頭拉近，不再壓平俯仰角；拉到 4.5 公尺還不夠才貼在天花板下，所以天花板仍不會擋住視線。
- 多人：隊友畫面上看到的子彈也會跟著對方的上下瞄準角度（位置封包多帶一個俯仰值）。程式在 `fps/tps/game.js` 的 `PITCH`／`aimElev`／`aimRay`／`aimPoint`／`stepCamera`。

## 2026-12-13 椅戰到底：電腦和手機的養成進度同步
- 問題：椅戰到底的職級年資、椅子武器、零件、最高樓層等養成進度只存在各裝置的瀏覽器裡，所以在電腦玩到的進度，換手機打開看到的是手機自己那份（舊的或全新的），看起來像「分數跑回去」。手機在大廳回報的較低數字也會把戰績榜上的成績拉低。
- 修正：登入後進遊戲、結算、在工坊買東西或換裝備後，會把這台裝置的進度和雲端合併，取兩邊較高的進度（收集取聯集、裝備選擇看最後改的那台），再存回兩邊；舊裝置的低進度不會蓋掉雲端。遊戲幣仍是小遊戲共用錢包，每日上限不變。戰績榜的職級、戰力、場次也只增不減。
- 程式：`worker/src/chair-save.ts`（新表 `chair_save`）、`minigame-board.ts` 的 `chairSync` 多收 `save`；前台 `fps/tps/save.js` 的 `mergeSave`／`cloudPart`／`store.merge`、`game.js` 的 `chairCloud`。測試 `worker/test/chair-save.test.ts`、`fps/tps-test.mjs`。

## 2026-12-14 椅戰到底：電腦上的舊進度也會同步到雲端
- 問題：電腦版之前玩的進度沒有出現在雲端。進度在瀏覽器裡是依「名字」分開存的，而名字會隨進入方式不同（從元宇宙進來、從網站登入、或沒登入時算「訪客」），所以電腦上的舊進度常存在另一個名字底下；登入後讀到的是另一份（可能是空的），舊那份從來沒有被送上雲端。
- 修正：登入後打開椅戰到底，會把這台電腦上同一個人其他名字、以及沒登入時玩的進度一起合併進來（取較高值、收集取聯集，遊戲幣不動），接著自動和雲端合併；雲端較高的進度不會被蓋掉。沒登入時玩的那份被認領後就從這台電腦移除，不會被第二個帳號重複領走。
- 程式：`fps/tps/save.js` 的 `createStore`／`myAliases`，測試 `fps/tps-test.mjs`。

## 2026-12-14 Cloudflare 設定改用 cf CLI 1.0 格式
- 原因：Cloudflare 2026-12-08 發布 cf CLI 1.0，官方建議以 `cloudflare.config.ts` 取代 wrangler 設定檔。Machi 要求把系統上的設定改成新格式。
- Worker（`worker/`）：用 `cf migrate` 產生 `cloudflare.config.ts`，名稱、相容性日期與旗標、`go.emc-art.com` 網域、`emc-art.com/*` 路由、每分鐘 cron、20 個 vars、7 個 secret 名稱、5 個 Durable Object 綁定、observability、workers.dev／preview 網址都對應保留；Durable Object 由 `migrations`（v1–v5 皆 `new_sqlite_classes`）改成 `exports` 宣告（`storage: "sqlite"`）。`wrangler` 升到 4.173.1（cf 需 ≥ 4.163.0），新增 `cf` 1.1.0；package.json 腳本改成 `cf dev`／`cf build`／`cf deploy`；`.cloudflare/` 不進 Git。
- 團購站（`lens-shop/`）：同樣產生 `cloudflare.config.ts`（D1、靜態資源與 SPA 設定、smart placement、`shop.emc-art.com`、vars 全保留）與 `wrangler.config.ts`（靜態資源資料夾 `./public`）；secrets 不在設定檔裡，cf 重新部署會保留現有 secrets。
- GitHub Actions：兩個部署流程改成 `cf build` → `cf deploy --prebuilt --dry-run` → `cf deploy --prebuilt`，沿用原本的 `CLOUDFLARE_API_TOKEN`／`CLOUDFLARE_ACCOUNT_ID`。
- `wrangler.jsonc` 兩份都保留（加註解）：vitest 測試池、`wrangler secret`、`tools/drink-push.mjs` 的 `wrangler d1 execute` 仍讀它；改設定時兩邊要一致。
- 沒動：`shortener/`（已停用，網域 10/16 移給主 Worker）、所有 secrets、歷史紀錄裡的舊指令。
- 文件：CLAUDE.md、ASSISTANT.md、worker/README.md、lens-shop 的 README／CLAUDE.md 等改成新指令（設定 secret：`cf workers secrets update <名稱> --worker <Worker 名稱>`）。

## 2026-12-14 福利品平台幣競標平台（上架、後台、兌換、寄信）
- 依《公司福利品與平台幣流通 100 點競標提案》製作。注意：企劃書 PDF 的中文字在產生時遺失（字型缺失），只剩數字，所以規則是依數字推定、且每件都可在後台改：**100 點起標、每次加價 100、300 點封頂（出到封頂價立刻得標）、48 小時結標、得標後 30 天內兌換**。與企劃書不符之處請在後台調整，或告訴我改預設值。
- 運作：出價當下從平台幣帳本扣款（託管，帳本新增類型 `auction_hold`），被超標全額退回（`auction_refund`），得標者的託管款就是購買款；出價者不能連續自己加價；餘額不足不能出價。時間到（Cron 每分鐘 `runAuctionSweep`）自動結標、產生 8 碼兌換碼；無人出價流標。取消競標／取消得標都會退款並寫入帳本。
- 兌換：得標者在 `auction/index.html`「我的競標」看到兌換碼（也會收到信）；管理者在 `auction/admin.html`「兌換核銷」輸入碼或按鈕核銷，可延長期限、重寄通知、取消並退款。
- 後台 `auction/admin.html`（需 `database.manage`）：新增／編輯／預約開始／上架／提早結標／取消／刪除草稿、出價紀錄、得標訂單、寄信設定。已有人出價的品項只能改說明、圖片、兌換設定。
- 寄信：沿用系統既有的 Gmail 寄信機制。需要一個專用信箱（例如 emc.welfare@gmail.com）：在設計需求系統建立該信箱的帳號、登入後於「發信」連接 Gmail，再到後台「寄信設定」填入該信箱（DO storage `auctionMailAccount`）。沒設定時競標照常，只是不寄信。**我無法替你建立信箱，這步要你本人做。**
- 程式：`worker/src/auction.ts`（規則與資料表）、`database-coordinator.ts` 的 `auctionAction`（action 都以 `auction` 開頭，migration 27）、`index.ts` Cron、`coinAppendLocked`（同一把鎖寫帳本與競標資料）；前台 `auction/`；測試 `worker/test/auction.test.ts`。
- 需要部署 Worker 才會生效（推 `main` 自動部署）。

## 2026-12-14 福利品競標改用 welfare@emc-art.com 寄信（與團購站同一套）
- 競標通知信優先走 Brevo／Resend（Worker secret `BREVO_API_KEY` 或 `RESEND_API_KEY`，寄件人預設 `EMC 福利品競標 <welfare@emc-art.com>`，可用變數 `AUCTION_MAIL_FROM` 覆寫）；兩者都沒有才退回後台設定的 Gmail 帳號；都沒有就不寄信（競標照常）。
- 設定 secret：`cd worker && pnpm exec cf workers secrets update BREVO_API_KEY --worker machi-design-api`（金鑰同團購站那把），由使用者在有 Cloudflare 登入的電腦執行。

## 2026-12-14 福利品：新增「兌換制」＋介面改成 EMC 設計系統風格
- 新增第二種上架方式「兌換制」：每人每月最多兌換 N 次（預設 3 次，後台「設定」可改；台北時間每月 1 日重新計算，所有兌換品共用額度）、有庫存（份數）、可設定兌換所需平台幣（0＝免費）；按下兌換立即取得兌換碼並寄信，庫存用完自動標示「已兌完」。取消兌換會退回平台幣、庫存與當月次數。原本的「競標制」維持不變，兩者在同一個頁面分「兌換專區／競標專區」。品項建立後不能更改類型。
- 介面整個重做：沿用 EMC 系統的左側窄欄、品牌綠、白底卡片、深淺色（跟網站左側按鈕）；統一字級、8px 間距、按鈕與卡片規格。檔案：`auction/style.css`、`shop.js`、`admin.js`（原 index/admin.html 內的程式搬出）。
- 後端：`auction.ts` 的 `redeemNow`／`monthlyUsed`、資料表補 `mode／stock／cost` 欄（migration 28）、action `auctionRedeemNow`／`auctionSetLimit`；測試 `worker/test/auction.test.ts`。
- 沒有串接 Codex（這個環境沒有 Codex 可呼叫），介面由 Claude 直接依 EMC 系統樣式製作。

## 2026-12-14 福利品通知信改為靠左對齊
- 信件卡片原本置中（`margin:auto`），改成靠左（`worker/src/auction.ts` 的 `mailShell`）。

## 2026-12-14 福利品：寄件人名稱改為「EMC 福利品」、移除左側欄「首頁」
- 通知信寄件人 `EMC 福利品 <welfare@emc-art.com>`、信末改「EMC 福利品系統」；福利品前後台左側欄移除「首頁」（左上角 logo 仍可回首頁）。

## 2026-12-14 福利品：可上傳照片、後台網址改成不易猜的路徑
- 後台新增／編輯福利品時可直接上傳照片：瀏覽器先縮到最長邊 1200px、轉 JPEG（約數百 KB），存在 Worker 的 Durable Object SQL（`auction_images`，migration 29），品項的圖片欄記成 `img:<UUID>`；前台用 `GET /api/auction-image?id=…`（公開、隨機 UUID、長快取）顯示。仍接受舊的 https 圖片網址。
- 後台頁面從 `auction/admin.html` 改名為 `auction/mgr-aea92b210925.html`（程式檔同名 .js），舊網址已不存在。注意這只是「不容易被猜到」，真正的保護仍是後端的管理者權限檢查；前台左側欄的「後台」連結只有管理者看得到。

## 2026-12-14 福利品競標支援「多件一起競標，前 N 高者得標」
- 競標品新增「競標件數」（預設 1，後台新增競標品時填，已有人出價後鎖定）。件數 N 時：榜上最多 N 人，出價最高的前 N 位得標、各付自己的出價、各得一組兌換碼。
- 規則：榜未滿 → 起標價即可進榜；榜滿 → 要比榜上最低價高一階才擠得進去，被擠出的人平台幣立刻全額退回並收到通知信（同價者後出價的先被擠出）。已在榜上的人可以自己加價（原出價先退回再扣新價）；單件（N=1）仍維持「最高者不能再加價」。出到封頂價者立刻得標一件，名額用完就提早結束；時間到時榜上的人全部得標。取消競標會退回榜上所有人的款項。
- 前台卡片顯示「共 N 件・榜上 n 人」與「目前進榜價」；後台列表顯示件數與榜上名單。
- 程式：`worker/src/auction.ts`（`activeBids`／`minBidFor`／`placeBid`／`finalizeAuction`）、資料表補 `qty` 欄（migration 30）；測試 `worker/test/auction.test.ts`。

## 2026-12-14 福利品後台：帳號管理（個別額度、暫停參與、手動發放）
- 後台新增「帳號管理」分頁（管理者專用）：列出所有有平台幣的同仁與本月已用／額度。可對每位同仁調整：①每月兌換額度覆寫（空白＝跟全站預設）②本月加贈／扣減（僅當月有效，額度最低 0）③暫停參與（不能兌換也不能競標，需寫原因，同仁會看到原因）。
- 「手動發放兌換品」：管理者選同仁與兌換品，免費發放、不佔每月次數、不受暫停影響，會產生兌換碼並寄通知信、庫存照扣；訂單備註標「管理者發放」，不計入當月已用。
- 程式：`worker/src/auction.ts`（`userLimit`／`setAuctionUser`／`assertNotBlocked`／`grantItem`）、資料表 `auction_users`（migration 31）、action `auctionUserList`／`auctionUserSet`／`auctionGrant`；測試 `worker/test/auction.test.ts`。

## 2026-12-14 福利品：依企劃書補齊競標與營運規則
- 競標改為企劃書規則：出價先扣平台幣、加價只扣差額、截標前不會立刻得標（封頂也一樣）；截標時依出價排序，同價者「最久沒得標」優先（從未得標最先，仍同順位依姓名排序當固定輪替）；沒得標者全額退回並列候補（我的福利品顯示第幾順位）。得標者逾期未領會退幣，並依序遞補候補（餘額不足或被停權者略過），遞補成功會寄信。
- 兌換制新增「輪次」：每批第 1 輪每人限領 1 件，管理者按「開放第 N 輪」才開放多領（最多 3 輪，仍受每月次數限制）；可設領取截止日（當天 23:59 台北時間）。
- 上架前必須勾選「已確認非借測／待退／指定用途公關品」；設定頁新增「停開新標」開關（暫停時草稿可存、不能上架）。
- 設定頁新增「每月全員發放平台幣」（**預設關閉**，預設 100 點；以帳本 ref `welfare:YYYY-MM:姓名` 保證同月不重複，停權者不發；Cron 每分鐘檢查、每月只做一次，也可手動補發）。
- 新增「試行報表」分頁：本月發幣／扣款／退回／實際花掉（轉帳不算）、各部門出價與領取人數、得標集中度、庫存、帳本鏈檢查。
- 資料庫 migration 32（deadline／round／confirmed／bids.rank 欄位）。Worker 測試 `worker/test/auction.test.ts` 已依新規則改寫。

## 2026-12-15 EMC Asset 資產管理系統起手（emc-asset/）
- 使用者提供 `emc-asset-cloudflare.zip`（已建置好的第一階段預覽，PGlite 本機資料庫、無後端、無原始碼），原樣放進 `emc-asset/public/`，並比照 `lens-shop/` 加上 `cloudflare.config.ts`、`package.json`、`README.md`（Worker 名稱 `emc-asset`，純靜態資源）。
- 刻意**沒有**加自動部署 workflow、也沒綁網域：等使用者決定網域與是否上線。下一步見 `emc-asset/README.md`。

## 2026-12-15 EMC Asset 預覽部署
- 新增 `.github/workflows/deploy-emc-asset.yml`（`emc-asset/` 有變動推 main 就自動 `cf build` → dry-run → `cf deploy`），先部署到 workers.dev，尚未綁網域。

## 2026-12-15 EMC Asset 綁定網域
- `emc-asset` 綁定 `asset.emc-art.com`（custom domain），推 main 自動部署。

## 2026-12-15 EMC Asset 版面縮字與載入加速
- 無原始碼，故新增 `emc-asset/public/overrides.css` 覆蓋字級變數與固定像素字級、加大間距、側欄文字不換行；`index.html` 載入它，並預載 PGlite 的 wasm／資料檔、字型加 display=swap。之後若取得原始碼，這些要併回樣式。

## 2026-12-15 EMC Asset 改用中文姓名、移除頭像框、列表加寬鬆
- 依使用者提供的員工通訊錄，把預覽的示範員工改成中文姓名（編號、部門、職稱；**不放 Email／電話**，信箱用 `.demo@example.test` 佔位），共 94 人；原 6 個登入帳號對應：陳柏政（管理員）、張冬瀅（管理部）、鐘宏揚、許芷芸（設計部主管）、陳家蓁（盤點人）、田倚菁——後三者的對應為依角色推測，需使用者確認。
- 移除所有頭像圓框（元件直接回傳空）；列表列高加大。
- 預覽資料庫改名 `emc-asset-preview-v2`（舊瀏覽器資料不會帶過來，會重新種入新名單）；改過的檔案換新檔名，`/assets/*` 快取改為每次驗證。

## 2026-12-15 EMC Asset 套用凱曜 logo 與品牌色 #159e31
- 側欄／登入頁 logo 換成使用者提供的凱曜 logo（白色，放在 #159e31 圓角底版上），瀏覽器圖示同步（`emc-asset/public/favicon.svg`，原檔 `logo-emc-social.svg`）。
- 主色改為 #159e31（`overrides.css` 覆蓋 `--color-brand`／淡綠／深綠），主要檔案再換新檔名 `index-r4.js`。
## 2026-12-15 福利品：兌換專區可用點數兌換
- 兌換品除了每月免費次數，也能用 5 點平台幣加購：選 N 組時第 1 組用次數、其餘每組 5 點；或勾「全部用點數兌換」，不扣次數。同一件福利品每人每月最多 3 組（次數＋點數合計）。點數兌換的訂單備註「點數兌換」，不佔每月次數與輪次；取消訂單會退回點數。


## 2026-12-15 EMC Asset 列表縮圖與選框縮小、改蘋果系統字體
- `overrides.css`：列表縮圖 92×60 → 64×42、選框 18 → 15 px、操作鈕與狀態點縮小；英數字改用蘋果系統無襯線（-apple-system／SF Pro），中文接 PingFang／Noto Sans TC，資產編號不再用等寬字。

## 2026-12-15 EMC Asset 列表與詳情同畫面
- 寬螢幕（≥1280px）時左右兩欄各自限制在視窗高度內：中間列表自行捲動、右側詳情壓縮（縮圖、列距、依視窗高度縮放）到一頁看完，不再整頁捲動。

## 2026-12-15 EMC Asset 重建前端並接上 D1
- 舊預覽版（編譯檔、瀏覽器內 PGlite）改為原始碼重建：`emc-asset/web/`（React＋Vite）、`emc-asset/src/index.js`（Worker API）、D1 資料庫 `emc-asset`（id 08c36416-c480-4bde-86af-b7edc46d29c9，已建表；圖片存 `images` 表）。
- 新增登入：Worker 以 secret `SESSION_SECRET`／`ADMIN_PASSWORD`／`STAFF_PASSWORD` 驗證，未設定時所有 API 拒絕。**需使用者在有 Cloudflare 登入的電腦設定這三個 secret**（步驟見 `emc-asset/README.md`）。
- 新增「匯入清冊」：瀏覽器解析管理部提供的 .xlsx（文字＋嵌入圖片），分批上傳到 Worker；可重複上傳，不覆蓋人工改過的欄位。真實清冊不放進 repo。
- 版面依使用者提供的「EMC 管理系統」截圖：小字級、淡綠膠囊、深綠小按鈕。領用／歸還等舊預覽功能尚未移植。

## 2026-12-15 EMC Asset 修正網站圖示與 robots 遺漏
- `.gitignore` 的 `public` 誤擋到 `web/public`，導致線上缺少 favicon.svg、robots.txt、_headers（左上角 logo 顯示問號）；改成只擋根目錄的 `/public`（建置輸出），並補上這三個檔案。

## 2026-12-15 EMC Asset 補回側欄圖示、分頁籤、資產入庫與領用歸還
- 重建版漏掉的介面補回：側欄線條圖示與完整選單（總覽、資產管理、資產入庫、領用與歸還、借用、盤點、維修、報廢、報表、設定；未做的顯示「尚未開放」）、資產管理的狀態分頁籤（含數量）、表頭、「新增資產」鈕、列表／卡片切換。
- 新增（管理部限定）：資產入庫（單筆新增，`POST /api/assets`）、領用與歸還（`POST /api/assets/:id/issue|return`，寫入異動紀錄）。借用、盤點、維修、報廢、報表、設定仍待做。

## 2026-12-15 EMC Asset 下拉選單與輸入框同高、列表加回「⋯」操作選單
- 所有輸入框與下拉選單統一高度 34px（下拉改自訂箭頭）。
- 資產列表每列右側加回「⋯」選單（管理部）：編輯、變更狀態（使用中／在庫／維修中／已報廢），狀態變更寫入異動紀錄。

## 2026-12-15 EMC Asset 列表加回多選框、標題欄位可排序
- 列表每列加回勾選框（表頭可全選本頁），選取後出現批次列，可一次改為使用中／在庫／維修中／已報廢（`POST /api/assets/bulk`，每筆寫入異動紀錄，一次最多 200 筆）。
- 「資產名稱」「保管人／位置」「狀態」標題可點擊排序（再點切換升降，顯示 ▲▼），排序在伺服器端做，跨分頁一致（`/api/assets?sort=name|holder|status&dir=`）。
## 2026-12-15 福利品：展示期間不用登入也能瀏覽
- 福利品列表（`auctionList`）沒登入也能看，頁面顯示「訪客瀏覽」；出價、兌換、我的福利品、後台仍須登入（按鈕停用）。展示結束後若要恢復，移除 `auctionAction` 開頭的訪客分支與 `shop.js` 的登入閘門即可。

## 2026-12-15 福利品：頁面內直接用 Google 信箱登入
- 福利品前台與後台的登入改成頁面內的 Google 登入按鈕（沿用主站的 Google 登入、同一組憑證與後端 `googleLogin`），不再跳回 emc-art.com 首頁；登入成功後直接重新載入當頁。登入資料寫入與主站相同的 localStorage 欄位，兩邊互通。

## 2026-12-15 EMC Asset 排序箭頭改為細線圖示
- 標題欄位的 ▲▼ 文字改成細線上下箭頭（SVG）：未排序時兩個淺灰，目前排序方向以品牌綠標示。

## 2026-12-15 EMC Asset 表頭對齊縮圖、異動紀錄改細線箭頭
- 列表表頭「資產名稱」向左對齊下方縮圖；詳情的「異動紀錄」摺疊箭頭由系統預設三角形改為細線箭頭（展開時旋轉並轉品牌綠）。

## 2026-12-15 EMC Asset 編輯欄位補齊
- 資產編輯表單由 6 欄補齊為全部欄位：名稱、資產編號、類別、品牌、型號／序號、數量、採購單位、採購日期、採購金額、保固、存放位置、保管人、部門、狀態、備註（兩欄排版）；Worker `PATCH /api/assets/:id` 同步放行這些欄位。
## 2026-12-15 福利品：還原頁面內 Google 登入，改為「進站登入或輸入福利品密碼」
- 還原上一版的頁面內 Google 登入。沒登入時頁面上方顯示登入列：可按「進站登入」回主站登入，或直接輸入福利品密碼。
- 後台「設定」新增「福利品密碼」：管理者可新增／編輯（重設密碼、改權限）／刪除多組密碼，每組有名稱與權限（管理者＝可進後台；一般＝只能出價兌換，身分名稱＝組名）。密碼只存雜湊（DO storage `auctionPasswords`，不進 Git），登入後 12 小時失效，有登入次數限制。
- 密碼身分只能呼叫福利品的操作，不能讀主站資料；一般密碼身分沒有主站平台幣帳戶，餘額為 0（要出價需先有平台幣）。第一組管理者密碼需先用主站管理者帳號進後台設定。

## 2026-12-15 EMC Asset 額外欄位與圖片可編輯
- 編輯模式新增：「其他欄位」（匯入時收進規格的 CPU、RAM、顏色等）可改內容、刪除、新增；圖片可「更換」（瀏覽器先縮到最長邊 900px 再上傳）或「移除」。
- Worker `PATCH /api/assets/:id` 接受 `spec`（整組取代，最多 40 欄）與 `image_id`；換掉的舊圖若已無資產使用就一併刪除（匯入時同一張圖可能被多筆共用，所以不會誤刪）。
- 圖片縮放抽成 `web/src/img.js`，匯入與編輯共用。
## 2026-12-15 福利品：修正福利品密碼無法儲存
- 密碼表單有個欄位叫 `id`，蓋掉了表單本身的 `id`，造成送出時被瀏覽器當一般表單送出（密碼還跑進網址）。欄位改名為 `pid`，儲存正常。

## 2026-12-15 EMC Asset 資產入庫支援圖片與額外欄位
- 資產入庫表單加上圖片上傳與「其他欄位」，與編輯共用 `ImageField`／`SpecField` 元件；`POST /api/assets` 接受 `spec`、`image_id`。

## 2026-12-15 EMC Asset 匯入資料遺漏檢查與補強
- 比對兩份 Excel 與已上架資料（D1），原始碼解析端發現並修正：①電腦清單(舊)編號重複的 6 筆被覆蓋（現在重複編號加「#r列號」後綴各自保留）；②沒有名稱的資料列（相機 1 列、器材與設備清單 2 列）被略過（現在以「（未命名）…第N列」收錄）；③沒有表頭的欄位與第二層表頭（尺寸、相機備註2、舊清單的「4月10號」更新日期、桌機事業體）漏收；④更新日期與「已報廢」的狀態說明（例：113/6/12 報廢）原本丟棄。以上現在都收進「其他欄位」。
- 已上架的資料需**重新匯入同兩份檔案**才會補齊（重複匯入安全：以類別＋編號比對，只更新資料，不覆蓋人工改過的狀態／保管人／位置）。

## 2026-12-15 EMC Asset：直接補齊正式資料庫（不需手動重新匯入）
- 比對 Excel 與資料庫後，直接對正式 D1 補資料：新增 9 筆先前因編號重複或沒有名稱而漏掉的資產（電腦清單(舊) 6 筆、相機 1 筆、器材與設備 2 筆）。
- 補上先前被略過的欄位：尺寸、備註2、事業體、更新日期（261 筆）、已報廢的狀態說明（44 筆），既有的位置、保管人、狀態都沒動。
- 電腦清單(舊) 那 6 筆在原始 Excel 欄位整排左移一格，已手動對回正確欄位。
- 尚未補：相機#71、器材與設備 1 筆的照片（透過 SQL 傳圖片太大），可之後在系統內編輯上傳。資料庫目前共 641 筆。

## 2026-12-15 EMC Asset：開放第二、第三階段功能
- 第二階段：借用管理（登記借出／歸還、逾期標紅）、維修紀錄（報修後資產自動變「維修中」，完成後回「使用中」並可記費用）、資產盤點（建立盤點任務、逐項標示找到／遺失、顯示進度）。
- 第三階段：總覽（資產數量、狀態、待處理事項、各類別數量、最近異動）、報廢管理（先申請、管理者核准後才改為已報廢）、報表中心（下載資產清冊 CSV、查看異動紀錄）、系統設定（類別一覽與改名）。
- 以上寫入動作僅管理者可做，檢視帳號只能看；每個動作都會寫進資產的異動紀錄。新增資料表 `records`（已建立在正式資料庫，`schema.sql` 同步更新）。
- 本機用 wrangler dev 測過借出／重複借出／報修／盤點／報廢核准／檢視帳號被擋。

## 2026-12-15 EMC Asset：總覽版面與新增資產按鈕修正
- 總覽的「最近異動」移到右側欄；資產管理的「新增資產」按鈕跑版是新頁面的樣式名稱（.bar）撞到列表工具列，已改名修正。

## 2026-12-15 EMC Asset：總覽「最近異動」改成與頂端卡片齊高的右側面板
- 右側面板從頁面最上方開始、獨立捲動，不再被擠在左欄下方留白；頁面不再限制最大寬度。

## 2026-12-15 EMC Asset：總覽卡片與類別數量右側切齊
- 總覽上方兩排卡片改為平均撐滿左欄寬度，右邊界與「各類別數量」的數字欄對齊。

## 2026-12-15 EMC Asset：登入頁移除姓名欄位
- 登入只需輸入密碼；異動紀錄的操作者改顯示「管理部」（管理密碼）或「同仁」（檢視密碼）。

## 2026-12-15 EMC Asset：資產入庫欄位改為智慧欄位
- 照片：整塊可點擊選檔、可拖曳進來、也可直接貼上剪貼簿圖片。
- 類別、品牌、部門、保管人、存放位置、採購單位改為下拉選單（選項來自資料庫現有資料，依使用次數排序），找不到可選「＋ 新增…」自行輸入。
- 資產編號：選類別後可按「自動編號」，依該類別現有編號接續下一號。
- 採購日期、保固到期日改為日曆選取；填了採購日期後，保固可一鍵 +1／2／3 年。
- 數量改為 −／＋ 步進器（預設 1），採購金額只收數字並標示 NT$。新增 API `/api/options` 提供選項。

## 2026-12-15 EMC Asset：資產管理列表加入「類別」欄
- 列表新增可排序的「類別」欄；保管人／位置沒填時顯示淡色「未填」而不是空白。手機版只留名稱與狀態。

## 2026-12-15 EMC Asset：資產編輯頁套用智慧欄位
- 編輯頁與資產入庫共用同一組欄位元件（下拉選單、日曆、數量步進器、金額、自動編號、拖曳／貼上照片），之後改一處兩邊同步。
- 舊資料裡不是標準格式的日期（例如「110.06購入」）會先原樣顯示成文字，可按「改用日曆」換成日曆選取；非數字的數量／金額同理保留文字輸入，不會被清掉。

## 2026-12-15 EMC Asset：全系統套用智慧欄位、修正間距與整站測試
- 智慧欄位元件抽到 `web/src/Fields.jsx`，領用與歸還（領用人／部門下拉）、借用管理（借用人下拉、歸還日日曆＋7／14／30 天快捷）、維修紀錄（常見故障快捷鈕、廠商下拉）、報廢管理（原因快捷鈕）、資產盤點（任務名稱預設「年月盤點」）全部套用。
- 修正：報表中心按鈕與欄位貼太近（卡片內垂直間距、標籤與欄位間距統一）。
- 整站用瀏覽器自動測試：總覽、領用、借出／歸還、報修／完成、報廢申請／駁回、盤點、報表（CSV 下載、異動紀錄）、系統設定、資產入庫皆可正常運作，並修掉測試中發現的入庫頁「inp 未定義」錯誤。

## 2026-12-15 EMC Asset：依審查意見修正狀態失真、主檔污染與日常使用問題
- **P0 狀態**：直接修正正式資料庫——有保管人＝使用中、沒有＝在庫（辦公設備一律使用中、已報廢不動、「待修」改維修中、「遺失／賣出」改已報廢）。結果：使用中 183、在庫 406、維修中 1、已報廢 51。新匯入的資產也依同規則決定預設狀態。列表新增「對符合條件的全部 N 筆批次改狀態」，批次與單筆改狀態都有確認。
- **P1 主檔**：正式類別整併為 攝影器材／燈光器材／對講與收音器材／電腦設備／辦公設備／活動道具／器材設備（待分類）；品牌大小寫合併（Dell/DELL 等）並清掉「品牌」「型號」；部門欄裡的人名移到保管人、「報廢／遺失／賣出」等移進備註或清除；保管人欄的品牌名（HP/ASUS）清除。匯入程式內建同一份類別對照，之後重新匯入不會再冒出原清冊名。系統設定新增「主檔管理」（類別、品牌、部門、存放位置、保管人、採購單位皆可改名、合併、清除）。
- **P1 搜尋回饋**：領用／借用／維修／報廢共用的搜尋框新增「搜尋中」與「查無資料」說明；資產列表顯示「符合條件 N 筆＋清除條件」，載入時顯示骨架而非「沒有資料」。
- **異動紀錄**：編輯會記錄「欄位：舊值 → 新值」，沒有變動不再寫紀錄；總覽的最近異動把批次匯入合併成一筆。
- **P2**：資產詳情新增 QR Code 與「列印標籤」（手機相機掃描可直接開啟該筆資產，網址改為可分享的 `#/頁面`、`#/asset/編號`，上一頁可用）；總覽新增「保固 60 天內到期／已過期」與資產總價值（註明有填金額的涵蓋率）；領用與借用頁加上用途說明。
- **P3**：金額顯示千分位；系統設定移除 Cloudflare 變數名稱；新增「刪除資產」（需確認，連同異動紀錄一併移除）。
- 尚未做（需另行決定）：個人帳號與角色（目前仍是共用密碼，操作者顯示「管理部／同仁」）、手機相機直接掃碼領用／盤點、保固／逾期的 Email／LINE 提醒、個體資產與批量資產兩種模式、手機版版面實測。

## 2026-12-15 EMC Asset：資產清冊下載／上傳，領用與歸還頁補上資訊
- 資產清冊：資產管理頁新增「匯出清冊」「匯入清冊」；「匯入／匯出清冊」頁新增「系統清冊」流程——下載全部資產為 Excel（含 ID 欄），在 Excel 裡修改或新增列後上傳，先預覽「將新增／更新／無變動」與逐筆差異，確認後才套用；有 ID 的列更新該筆、沒有 ID 的列新增（欄位留空＝清空）。套用的變更會寫進異動紀錄（標示「清冊上傳」）。原本管理部格式（含圖片）的匯入保留為第二個分頁。報表中心可下載完整清冊 .xlsx 或篩選後的 .csv。
- 領用與歸還：頁面不再一片空白，新增「目前各保管人持有的資產」與「最近領用／歸還紀錄」。

## 2026-12-15 EMC Asset：載入加速與重新整理停留在原頁
- 速度：資產列表改用 200px 縮圖（約 6KB，原圖約 90KB，一頁 50 張圖從約 4.5MB 降到約 0.3MB）；正式資料庫已新增 `images.thumb` 欄位，管理者登入後會在背景自動為既有圖片補縮圖（第一次約需一兩分鐘，期間沒縮圖的先顯示原圖），新上傳的圖片自動帶縮圖。圖片快取改為一年不可變。列表與總覽的資料庫查詢改為同時執行。前端依頁面拆檔（QR、Excel 處理、各功能頁用到才載入），首次載入的主程式由 248KB 降到 177KB。
- 停留原頁：頁面網址帶頁面與選取的資產（`#/loans`、`#/assets/81`），重新整理會停在原本畫面；載入中顯示 Logo＋轉圈圈畫面，切換頁面時顯示轉圈圈，而不是空白。

## 2026-12-15 EMC Asset：主資料第二輪整理（類別／品牌／保管人／位置）
- 線上資料庫直接整理：待分類 193→2 筆（新增網路設備、線材與配件、視聽與會議設備、家電與生活設備）；品牌約 110→85 項；保管人合併大小寫與「姓名(英文名)」寫法、「○○使用」改為人名、部門類值移到部門欄，備註式內容移進備註；位置統一全形字母、去掉換行與「*1」，多地點只留第一個並把原文放備註。
- 匯入時依名稱關鍵字自動細分「待分類」（Worker `refineCat`）。
- 資產管理頁載入中，分頁籤數字顯示「…」，不再先閃 0。

## 2026-12-15 EMC Asset：公司通訊錄、保管人改中文、領用與歸還可看明細
- 匯入最新公司通訊錄（93 人，存在資料庫 `staff` 表，不放進 Git）。借用人、領用人改成只能從通訊錄選（領用會自動帶部門）。
- 資產保管人原本的英文名凡能唯一對上通訊錄的，已改為中文（Joyce、Sharon、Celine、Cindy、Kate、Cherry、Anna、Poppy、Machi、Emily、Noise 等）；Eric、Allen、Ivan 對到多人，Aaron、Louis、Hoho 等對不上，保留原樣。
- 「領用與歸還」：點保管人展開其持有的資產清單，點資產進詳情；點最近紀錄也可進該資產詳情。

## 2026-12-15 EMC Asset：領用與歸還明細改側欄、箭頭精緻化
- 保管人 Eric→傅思凱、Hoho→何韻雰。
- 領用與歸還：展開箭頭改成細線 SVG 並有旋轉動畫；點資產或最近紀錄改在右側滑出詳情（不跳頁），有「← 返回領用與歸還」按鈕、點背景或詳情的關閉鈕也可返回。

## 2026-12-15 EMC Asset：領用與歸還清單可直接改狀態、多選
- 展開保管人後，每筆資產旁有狀態下拉選單（改前會確認），前面有勾選框；可全選或勾選多筆，用上方按鈕批次改狀態。改成「已報廢」的資產會從持有清單消失。

## 2026-12-15 EMC Asset：狀態統一、首頁待辦直達、現場掃碼盤點
- **狀態統一**：借出、歸還、報修、維修完成、報廢、手動／批次改狀態，都經同一套規則（Worker `planStatus`），資產狀態與借用／維修紀錄一起更新。借出會把資產設為使用中並記住原狀態，歸還時還原；維修中、待核准報廢的資產不能借出；借出中的不能報修／報廢／改在庫（要先歸還）；維修完成還原報修前狀態（不再一律使用中）；手動改成維修中會自動建立維修紀錄。批次改狀態遇到借用中會略過並列出原因。紀錄表新增 `prev` 欄位。線上既有的借出中資產（X-T20、RX100）已補成使用中。
- 資產清單「保管人」欄在借出時顯示「借出中／已逾期：借用人」；明細最上方新增「保管人／目前位置／能不能借」摘要。
- **首頁待辦直達**：逾期未還→借用管理的「逾期未還」分頁；保固 60 天內到期／已過期→資產清單套好篩選並顯示到期日；數字為 0 的卡片不可點，註明沒有待辦。
- **現場掃碼盤點**：盤點任務可依位置、部門、類別建立；盤點頁可用手機鏡頭掃資產 QR（BarcodeDetector，沒有則用 jsQR）或輸入編號，掃到即標記找到並記錄現場位置／保管人；範圍外的資產也會記下。結案前可分頁複盤「未掃到、位置不符、保管人不符、範圍外」，並可一鍵把資產位置／保管人更新成現場所見；未掃到不會自動算遺失。

## 2026-12-16 聖誕雪橇可以坐上去兜風

- 聖誕佈置期間，點辦公室外面的麋鹿雪橇，人物就坐上去跟著繞一圈又一圈；按方向鍵或點地面就下車，回到上車的地方。別人也看得到你在雪橇上，一台坐一個人（每層樓兩台）。

## 2026-12-16 雪橇座位判定補強

- 坐著雪橇關掉網頁的人，3 分鐘後會讓出座位；兩個人幾乎同時上同一台時，只留一位，另一位自動下車。

## 2026-12-16 聖誕帽與麋鹿角、雪橇下車卡住修正

- 聖誕佈置期間大家的人物都戴聖誕帽；點自己的人物可以改戴麋鹿角或不戴，別人看到的一樣。
- 修正：坐雪橇時重新整理頁面，下車後卡在圍牆外走不動。現在會回到座位。

## 2026-12-16 坐雪橇離開後繼續兜風

- 坐上聖誕雪橇後離開元宇宙，人物會留在雪橇上，直到自己下車或聖誕佈置結束。本人不在線上時，別人點那台雪橇可以接手座位。

## 2026-12-15 EMC Asset：資料待補、整組借用點交、人員交接
- **資料待補**（新頁，首頁也有卡片）：依類別規則判斷缺漏——共用器材必填存放位置、個人配發的電腦必填保管人（在庫的電腦改要求位置）、不需要的欄位不算缺；規則存在 `cat_rules` 表，可在頁面最下方調整（預設：電腦設備要保管人，辦公設備／活動道具／線材配件不追蹤保固）。可依部門篩選、直接下拉補登、匯出 CSV 給部門補。保固分成「確定未到期（有日期且超過 60 天）」與「資料不足（沒填或非日期格式）」，到期與快到期仍由首頁保固卡片處理。
- **整組借用＋歸還點交**（借用管理頁）：可建立可重複使用的套組，一次借出，每件仍各有自己的借用紀錄與狀態；歸還時逐件勾選，沒勾的繼續算借出中、只追那幾件。新表 `kits`、`kit_items`、`loan_sets`。
- **人員交接**（新頁）：選一位同仁，列出長期保管資產與未還借用，逐項選轉交／收回／待補件，記下接手人與日期；待補件留在交接紀錄，補齊後按「待補已處理」。交接以 `records` 的 `handover` 類型保存。

## 2026-12-15 EMC Asset：刪除資產更好找、更安全
- 資產列表每列「⋯」選單新增「刪除…」（原本只在明細底部）；借出中的資產不能刪，需先歸還；刪除失敗會跳出原因；同時移除套組內的該資產。

## 2026-12-16 EMC Asset：實測報告修正（編號、時間、驗證、搜尋、盤點）
- 資產編號：新增／編輯時若已被其他資產使用就擋下；自動建議編號會跳過已用號碼；盤點掃到有多筆同編號時不亂選，要求改掃 QR。（既有資料中各類別各自從 1 起算的舊流水號仍重複，未更動。）
- 入庫：類別改為必填，補上「取消」按鈕與缺欄位提示。
- 時間：資料庫存 UTC，畫面一律換成台北時間顯示（異動紀錄、領用紀錄、借用日等）；異動紀錄動作改中文。
- 借用：預計歸還日必填且不能早於今天（整組借出同樣）；借出、歸還會顯示成功訊息。
- 領用：資產已有其他保管人時要確認「轉移」；部門不再自動帶入「負責人」；資產列表編輯時指定保管人，在庫會自動改為使用中。
- 搜尋：支援空白分隔多個關鍵字（名稱、編號、品牌、型號、保管人、位置、類別、部門都比對）；選取資產時若結果超過 8 筆會提示。
- 盤點：建立前即時顯示「應盤 N 筆」與排除的報廢數，0 筆不能建立；建立後表單重置；盤點任務可刪除。
- 其他：總覽「使用中／在庫」卡可點；網址打錯顯示「找不到這個頁面」；維修頁文案改為「還原成報修前狀態」；刪除失敗會顯示原因。
- 資料：部門「設計」併入「設計部」、清除被當成部門的「負責人」，並為維修中卻缺維修單的 EliteBook 820G1 補建維修單。

## 2026-12-16 EMC Asset：領用與歸還的人名下方統一顯示通訊錄的部門／組別
- 原本顯示的是資產自己的「部門」欄，沒填的人就沒有；改成優先用公司通訊錄的部門與組別（例如「凱曜專案部・Joyce組」），通訊錄找不到的人才退回資產的部門欄。

## 2026-12-16 團購系統：Uber Eats 外送進度

- 團主下單後，擴充功能（0.1.11）從團主自己的進行中訂單讀狀態、預計送達時間、進度段數，回報到 `/api/fill/track`。
- 飲料團頁面與地圖聊天室的揪團卡片顯示進度；連續 3 次不在進行中清單就顯示「外送已結束」。
- 只存狀態與時間，不存地址、外送員資料。

## 2026-12-16 外送進度加動態效果

- 目前這一段進度條會持續往前填、機車晃動、狀態後面的點跳動（團購頁與地圖聊天室卡片）。系統開啟「減少動態效果」時不播放。

## 2026-12-16 EMC Asset：手機版介面（響應式）
- 寬度 800px 以下：側欄收成頂端列＋右上漢堡選單（兩欄展開、換頁自動收合）；頁面改成整頁捲動；資產詳情滿版顯示；各頁表格改成直式卡片；按鈕列、分頁籤可換行或橫向滑動；輸入欄字級 16px（避免 iOS 自動放大）；總覽卡片兩欄。已用 390px 寬度逐頁檢查沒有橫向溢出。

## 2026-12-16 EMC Asset：下拉選單改依中英文排序
- 品牌等所有下拉選單（類別、品牌、位置、部門、保管人、通訊錄…）改為：數字／符號在最前，英文 A–Z（不分大小寫）次之，中文依注音在後；不再依使用次數排。

## 2026-12-16 外送送達自動通知團購聊天室

- 訂單送達時，在該團的「即時聊天室」自動貼一則「飲料送到了」（每團一次）。訂單很早就從 Uber Eats 消失時改提示可能已取消。

## 2026-12-16 外送送達也通知地圖午餐聊天室

- 團購站送達通知同時貼到 map.emc-art.com 午餐聊天室（不推到 Google Chat）。

## 2026-12-16 飲料團開好直接進團購頁

- 午餐探險隊按「開團」後直接跳到團購系統的開團頁，不再打開聊天室詢問。
- 團購系統的飲料團頁新增「分享給大家」按鈕，複製簡短分享文字。

## 2026-12-16 元宇宙聖誕節：走動中的麋鹿可以騎

聖誕佈置期間，點一下正在走的麋鹿（露台拉雪橇的、落單的、室內的）就能騎上去兜風，按方向鍵或點地面下來；一隻一人，離開元宇宙後人物也會繼續騎著，規則和雪橇相同。

## 2026-12-16 元宇宙聖誕節：騎麋鹿／坐雪橇很快就掉下來

修正：走路按著方向鍵時點上去、或連點兩下，不會立刻下來；座位存檔失敗時不再把自己拉下來，之後自動補存。

## 2026-12-16 元宇宙聖誕節：薑餅人點一下會跌倒

聖誕佈置期間，點走動中的薑餅人，他會撲倒、踢踢腳，再自己爬起來繼續走。

## 2026-12-16 首頁聖誕節頭像框
- 背景設成聖誕節且開啟「節慶頭像框」時，設計師頭像套聖誕框，四款依順序輪流：拐杖糖積雪、松枝花圈配聖誕帽、雪人與企鵝、麋鹿角與薑餅人；滑鼠移上去框會搖一下。
- 素材 `assets/festival/xmas-frame-1～4.webp`（Codex 生成）；樣式在 `site.css`。

## 2026-12-16 EMC Asset：選資產時右側顯示資產明細
- 借用管理、領用與歸還、維修紀錄、報廢管理的「選擇資產」：滑過搜尋結果會即時在畫面右側顯示該資產的照片、保管人、目前位置、能不能借與主要欄位；選定後明細欄保持顯示，可按 ✕ 收起。手機或窄螢幕改為顯示在選取列下方。
- 順手修正整組借用勾選列的排版。

## 2026-12-16 EMC Asset：資產明細欄改貼著表單右側
- 選資產時的明細欄原本固定在螢幕最右邊，寬螢幕離表單太遠；改成緊貼表單右緣（隨捲動與視窗大小調整位置），右邊放不下 320px 時才改成顯示在選取列下方。

## 2026-12-17 新小遊戲「頭頭是道」（辦公室大頭連連消）第一階段
- 網址 `heads/`（https://emc-art.com/heads/），元宇宙右上「小遊戲」面板多一個入口。手指或滑鼠拖過相鄰、同一張臉的大頭就能消除，連越長分數越高；連 7 顆以上會生出泡泡，點破會炸一圈；消滿 120 顆進 Fever。
- 角色是辦公室 20 位同事加上小幫手的 4 隻寵物，每位一個技能（例：Machi「拍板定案」消掉最多的那種、廖秦葦「時程凍結」停時間、坂本龍喵「午睡貓掌」一掌拍掉中央一大圈）。
- 第一次進來送 5 次免費轉蛋（保證是新角色），之後用遊戲幣轉；轉到重複的會升技能等級。開局道具也用遊戲幣買。遊戲幣和其他小遊戲共用、算在每日上限裡。
- 技術：Worker `gameGold` 的 `sync` 接受 `game: 'heads'`（不併入舊餘額，賺的算進每日 5,000 上限），新增 `worker/test/heads-gold.test.ts`。規則測試 `node heads/test.mjs`，技能數值用自動模擬每位跑 10 局對齊，說明在 `heads/README.md`。
- 還沒做（之後階段）：雲端存檔、排行榜、每日／每週任務、每月活動、平台幣快捷付款。企劃書：https://claude.ai/artifact/6mr9BaJ8kGqWsmwXAwA1Eq


## 2026-12-17 頭頭是道第二版：絨毛玩偶大頭、新介面、每週排名
- 大頭全部換成絨毛玩偶風（依每位同事最新造型用 Higgsfield 生成），掉下來會歪、會滾，看起來更像真的玩偶堆在瓶子裡。
- 連線更好勾：判定範圍變大，手指滑很快也不會漏掉中間的頭。
- 盤面偶爾會掉下「大頭」，一顆算 5 顆、分數 5 倍。
- 遊戲畫面改成綠色布面縫線框、圓形計時盤、分數膠囊、黃色暫停與洗牌鈕、大字 COMBO；放技能時畫面變暗、角色發光加彩色光芒；連線與消除加了發光、星星、頓格等效果。
- 收藏頁改成上方角色大圖與等級技能、下方角色格子（不分部門）；首頁新增每週排名，登入的同仁玩完一局會自動上榜。
- 技術：Worker 新增 `headsRank`（DO storage `heads-rank:<週>`，送成績要登入），測試在 `worker/test/index.test.ts`「頭頭是道每週排名」。細節見 `heads/README.md`。

## 2026-12-17 頭頭是道：玩偶大頭下巴縮小、盤面加顏色外框
- 19 位同事的絨毛玩偶大頭重做，照原本角色的臉型，下巴變小、不再是寬寬的包子臉（寵物與透明人不變）。
- 遊戲盤面上每一種頭都有自己的顏色外框（粉紅、橘黃、藍、綠、紫…），長得像的同事也一眼分得出來；連線的顏色跟著外框顏色。

## 2026-12-17 頭頭是道：連線兩端都能加長、新增「搖一搖」鈕
- 連線時往反方向拖也能繼續加長：手指拖回連線另一端，就能從那一頭接上新的頭（滑回連線上不會取消，放開時不滿 3 顆才不算）。
- 右下新增「搖一搖」鈕：頭不換種類，只把整瓶輕輕晃開、轉一下，卡住時用；可以一直按（間隔 0.6 秒）。原本的「洗牌」是換頭的種類。

## 2026-12-17 頭頭是道：頭像不再互相疊在一起
- 盤面上的頭畫出來的大小改成和實際佔的位置一樣，頭跟頭只會貼著、不會疊進彼此，比較好看清楚、也比較好連。

## 2026-12-17 頭頭是道：粗圓體遊戲字卡、更強的光影、最後 10 秒緊張感
- 字型換成粗圓體（Fredoka＋粉圓），分數、計時、按鈕、標題都是遊戲字。
- 遊戲字卡：開場「READY? → GO!」；連 7／10／14／20 顆以上跳出「讚！／超讚！／太神啦！／無敵啦！」；Fever 時跳「FEVER TIME!」；時間到跳「TIME UP!」。
- 光影更強：盤面有一道光帶慢慢掃過、光點往上飄（Fever 時變彩色），消除與 Fever 閃光更亮。
- 最後 10 秒：出現「最後 10 秒！」、每秒心跳聲、畫面四周紅光跟著心跳閃、計時盤與外框變紅跳動；最後 3 秒中間出現大大的 3、2、1。

## 2026-12-17 頭頭是道：立體胖圓按鈕與介面、新標題字
- 按鈕、分數膠囊、計時盤、面板、角色格子、排名列都改成有厚度的立體樣式：底下一層深色邊、上方亮面高光、白色厚邊，按下去會往下沉。
- 「頭頭是道」標題換成立體糖果字圖（Higgsfield 生成），會輕輕上下晃。

## 2026-12-17 頭頭是道：立體泡泡、大頭特效、時鐘泡泡、防誤放大
- 泡泡改成立體玻璃球：球體漸層、外圈發光、慢慢轉的彩虹反光、高光，中間是立體字，會軟軟地抖；戳破時有白色衝擊波與水滴噴開。
- 大頭：背後金色光暈＋旋轉光芒，右上角「×5」金色徽章；消掉時金色大圈爆開、閃光、震動、星星變多。
- 新增「時鐘泡泡」（綠色、時鐘面寫 +3）：連 9 顆以上一半機率出現、每 10 連擊必出；戳破 +3 秒並跳「+3 秒！」字卡，一局最多加 15 秒、場上最多 2 顆。
- Machi 回報玩太快時手機畫面會被放大：遊戲畫面全區 `touch-action:none`、非按鈕處的 touchstart 擋預設動作、多指觸控一律擋、擋 dblclick（仍不攔 touchend）。

## 2026-12-17 頭頭是道：分數與遊戲幣改成遊戲風
- 遊戲中分數框改成綠色立體膠囊，上方金色「SCORE」標籤，數字是白色粗圓體加深綠描邊；分數會一路滾上去，得分時框會彈一下並往下飄「+分數」（大分數變粉紅大字）。
- 遊戲幣改成掛在分數框右下的金色小膠囊，金幣有「$」印記，入帳時金幣轉一圈、數字也會滾動。
- 結算畫面：分數框改成立體大字，跑分時有滴滴聲，跑完彈一下；破紀錄時蓋上斜斜的「NEW RECORD!」粉紅印章並發光；接著遊戲幣從 0 跑到入帳數字、金幣轉圈落地；統計格依序跳出。
- 順便修好手機版 CSS 少了兩個右括號（工具鈕與字卡的手機尺寸先前沒套用）。

## 2026-12-17 頭頭是道：新轉蛋機與開蛋演出
- 轉蛋機換成 Higgsfield 生成的立體薄荷綠機台（`heads/gacha/machine.webp`）與粉紅搖桿（`crank.webp`），透明玻璃罩裡有一顆顆雙色膠囊。
- 轉蛋演出：搖桿轉兩圈、機台晃動、膠囊在罩子裡翻滾（滴答聲）→ 膠囊從出口彈出 → 放大到畫面中間搖晃 → 閃白開蓋 → 角色彈出、背後轉動光芒。
- 依結果分三種等級：新角色＝彩虹金膠囊、開蓋前會發光，金色光芒＋兩波彩帶＋粉紅「NEW! 新角色」；技能升級＝藍色膠囊、藍光、少量彩帶、「技能 UP! Lv.X」；技能已滿＝白色膠囊、「退 500 遊戲幣」。
- 新增「十連轉」（30,000 遊戲幣，新手免費轉蛋期間不顯示）：十顆膠囊依序打開，新角色的格子會發金光，最後跳出這次抽到幾位新角色。
- 按鈕改成「轉一次／十連轉」下方標金幣價格。

## 2026-12-17 頭頭是道：Fever 與技能好了的提示更明顯
- Fever 開始時：全畫面彩虹光芒＋斜斜的彩虹橫幅「FEVER TIME!」從右邊衝進來再飛走，下方寫「分數 ×3・時間暫停 3 秒」，手機會震動。
- Fever 進行中：整個遊戲畫面換成紫紅色系、四周發光，盤面外框彩虹跑馬燈閃爍，分數框發金光；FEVER 條改成倒數（從滿往下減）並顯示剩幾秒；結束時跳「FEVER 結束」。
- 技能集滿的那一刻：技能鈕外圈爆出白色光環、跳出黃色提示泡泡「技能 OK！點大頭放技能」、音效與手機震動。之後技能鈕會一直跳動、外圈旋轉彩虹光、頭像閃亮，下方「按我！」標籤彈跳，直到放出技能。

## 2026-12-17 頭頭是道正式上架
- 小幫手聊天視窗下方的「小遊戲」選單加入「頭頭是道」（排在辦公室翻身記之後、最新上線），點了開新分頁並帶登入者名字。
- 元宇宙右上角「小遊戲」選單原本就有「頭頭是道」（標 NEW）。
- 小幫手知識庫新增「頭頭是道」玩法說明（入口、連線消除、泡泡、時鐘泡泡、Fever、技能、轉蛋與十連轉、道具、每週排名），並更新小遊戲清單；Worker 推 main 後自動部署。

## 2026-12-17 小幫手小遊戲選單：頭頭是道加顏色與小圖示
- 小幫手「小遊戲」選單裡的「頭頭是道」比照辦公室翻身記：粉紅色字（深色模式淡粉紅）＋北泡泡絨毛玩偶小圖示。

## 2026-12-17 頭頭是道：轉蛋抽到的角色隔天不見（修正）
- 原因：遊戲用「認出的身分」決定存檔放哪一格。從元宇宙進來帶的身分 24 小時後過期，隔天直接開網址又沒登入網站時會被當成訪客，讀到一份全新的訪客存檔，看起來就像重算。
- 修正：①這台裝置記住上次認出的人，身分過期也沿用同一格存檔；②以前被當訪客時玩的進度，認出身分後會自動合併回來；③新增雲端存檔（Worker `headsSave`，DO storage `heads-save:<名字>`），登入網站的人角色收藏、等級、技能、免費轉蛋剩餘次數、最高分會同步到雲端，只增不減，換手機或清掉瀏覽器資料也找得回來。遊戲幣仍走共用錢包。

## 2026-12-18 頭頭是道：手機省電
- Machi 回報手機耗電很快。遊戲畫面最多每秒畫 60 格（iPhone 120Hz 螢幕原本會畫兩倍），暫停時不再重畫。
- 頭像、連線、泡泡的發光原本用 canvas `shadowBlur`（每格每顆都要做模糊運算，最耗電），改成預先畫好的光暈圖與多層半透明線條，看起來差不多。

## 2026-12-18 頭頭是道：補上邱品豪的絨毛頭像
- 邱品豪原本沒有絨毛玩偶大頭（用舊的圓頭），這次經 Machi 同意，從角色雲端取他的造型圖當參考，用 Higgsfield 生成小下巴絨毛頭（`heads/plush/邱品豪.webp`，256px 透明底，和其他人同規格）。

## 2026-12-18 頭頭是道：加入背景音樂
- Machi 用 Suno 做的 6 首音樂放進 `heads/music/`（轉成 AAC 96k，共約 4.6MB）：遊戲中 4 首（play1～4，每局輪流換下一首）、Fever 一首（Fever 時淡入切換，結束後回到原曲接著播）、結算一首（結算畫面播一次）。
- 首頁不放音樂（省電）；暫停、切到背景時音樂會停；首頁喇叭鈕關掉聲音時音樂也關。只載入當下要播的那首。
- 上傳時沒有檔名的那首（60 秒）當成「遊戲中 1」。

## 2026-12-18 頭頭是道：加入每日任務
- 首頁排名下方多一條黃色「每日任務」，每人每天 3 個任務（從 8 種裡抽，一定有「玩 3 局」），台北時間 00:00 換新；面板有進度條、倒數、完成時發光，打完一局有任務完成會提示「回首頁領獎勵」。
- 每個任務 300～400 遊戲幣，3 個都領完開大獎寶箱：轉蛋券 1 張＋500 遊戲幣。轉蛋券可免費單抽一次。一天最多約 1,600 遊戲幣（一張轉蛋券價值 3,000），遊戲幣仍算進小遊戲每日 5,000 上限，不會打亂經濟。
- 任務進度與轉蛋券存進雲端存檔（Worker `headsSave` 合併規則加上每日任務與轉蛋券），換裝置不會重算；小幫手知識庫 `game_heads` 補上每日任務說明。


## 2026-12-18 頭頭是道：排行榜頭像改回玩家本人
- 每週排名的大頭像改成玩家自己的大頭（沒有角色的人顯示問號玩偶），選用的主角改成名字下方的小頭＋角色名稱。

## 2026-12-18 辦公室翻身記：記住倍數點擊、參觀同事可切換上一位／下一位、加返回鈕
- 倍數點擊（×2／×4）選過之後會記在這台裝置，下次回來還是同一個倍數，不用重選；關卡還沒解鎖該倍數時自動回到 ×1。
- 參觀同事辦公桌時，上方多了「‹ 上一位」「下一位 ›」按鈕和目前第幾位，可以一路逛下去；順序跟著你進來的那份名單（大廳排行榜照名次，本週人氣／今日訪客照該名單）。
- 從大廳排行榜點頭像參觀時，上方有「返回排行榜」鈕；從人氣榜或訪客名單進來則是「返回本週人氣」／「返回今日訪客」。

## 2026-12-18 頭頭是道：聲音設定
- 首頁右上的喇叭鈕改成齒輪「設定」，可分別調音效、音樂大小聲，也能各自開關；遊戲中按暫停的視窗也多了「設定」按鈕，功能一樣。設定存在這台裝置上。

## 2026-12-18 頭頭是道：點排名看個人數據
- 首頁每週排名點任何一位，會跳出他的個人數據：本週名次、歷史最高分（含全站第幾名）、遊玩局數、累計分數、最長連線、放技能與 Fever 次數、收集角色數，以及目前的主角。沒有雲端存檔的人只顯示本週成績。

## 2026-12-18 頭頭是道：首頁載入變快
- 首頁不再等角色雲端回應才顯示大頭，改成直接讀遊戲自己的玩偶圖；排名同時開始讀，字型也不擋畫面。模擬手機測試，排名出現的時間從約 4.5 秒縮短到約 1.8 秒。

## 2026-12-20 頭頭是道每日任務改成全部累計
- Machi 反映部分每日任務太難，要求以「累計」為主。原本三個單局／連續型任務改成跨局累計：
  - 「單局拿到 150,000 分」→「累計拿到 250,000 分」
  - 「一次連 10 顆以上」→「累計連 7 顆以上 5 次」
  - 「最高連擊達到 15」→「累計連線消除 50 次」
- 其餘任務（玩 3 局、累計消掉 300 顆頭、進 Fever 2 次、放技能 3 次、戳破 6 顆泡泡）原本就是累計，不變。每天 3 個、獎勵 300～400 遊戲幣、全完成大獎（轉蛋券 1 張＋500）都不變。
- 做法：`heads/game.js` 一局結束多回報連線次數 `links` 與連 7 顆以上次數 `bigLinks`；`heads/logic.js` 的 `DAILY_POOL` 換新任務 id（scoreSum／bigLink／links），`dailyAfterGame` 全部加總；Worker `heads-save.ts` 的 `DAILY_IDS` 同步；小幫手知識庫描述更新。今天已抽到舊任務的人，舊任務會換成同位置的新任務。

## 2026-12-20 頭頭是道加入關卡怪物、三種難度、成串掉落與技能打怪效果
- 參考 Marvel Tsum Tsum：按「開始遊戲」會先選關卡，共 10 關、每關一隻怪（死線鬧鐘、開不完會章魚、暴走影印機、臭蟲大王、再改一版、報表巨人、加班幽靈、客訴火龍、KPI 魔像、年終大魔王），畫面上方有怪物血條，消除就會打怪，連越長傷害越高；60 秒內打倒就過關，剩下的秒數換分數，第一次通過有遊戲幣。
- 每關分簡單／普通／地獄：難度越高怪越硬、出招越快越狠，分數倍率也越高（×1／×1.25／×1.6）。怪物會出招：蓋章封印、廢紙轟炸、催稿扣時間、補血、搞混主角頭、防護罩。每隻怪有弱點技能類型，主角剛好剋制時傷害 +30%。
- 相同的頭改成一串一串掉下來（簡單 3～6 顆、普通 3～5、地獄 2～5），主角稍微多一點，比較容易連出長串（模擬最長連線約 13 → 21 顆）。
- 24 位角色技能各加上打怪用途（嚇呆怪物、停止出招、清封印與廢紙、光束傷害加倍、直接扣血、提高傷害等），Anna 改頭數量增加。
- 關卡進度存在雲端存檔（Worker `headsSave` 多存 `stages`，只增不減）；小幫手知識庫 `game_heads` 補上關卡說明。怪物圖目前是程式畫的胖圓玩偶風，之後可換成 Higgsfield 圖（放 `heads/monsters/`）。細節見 `heads/README.md`「關卡與怪物」。

## 2026-12-20 頭頭是道保留經典計分模式
- 選關畫面多一個「經典計分」分頁：沒有怪物、跟以前一樣 60 秒拚分數，頭照舊隨機掉落；分數一樣算進每週排名與每日任務。想打怪就切回簡單／普通／地獄。

## 2026-12-20 頭頭是道的怪物進到盤面裡、換成絨毛玩偶怪物圖
- 參考 Marvel Tsum Tsum：怪物會從上面跳進盤面，在大頭之間走來走去把頭推開，兩次出招中間還會「橫衝直撞」把頭撞亂。封印會蓋在怪物身邊的頭、廢紙從怪物身上丟出來。
- 在怪物旁邊消除（連線碰到怪）傷害 ×1.5，泡泡在怪物旁邊爆開也會炸到牠；坂本龍喵的貓掌、Noise 的系統備援會打在怪物身邊。
- 10 隻怪物換成 Higgsfield 生成的絨毛玩偶圖（`heads/monsters/`）。

## 2026-12-20 頭頭是道的遊戲幣不受每日 5,000 上限
- Machi：轉蛋一次 3,000，原本每天 5,000 的上限要存很久。頭頭是道賺的遊戲幣（每局、每日任務、過關獎勵）改成不算進小遊戲每天 5,000 的上限；其他小遊戲照舊。Worker 只留一天 10 萬的防呆上限（`HEADS_DAILY_SANITY`，跟翻身記一樣的做法）。

## 2026-12-20 頭頭是道：首頁分經典／闖關模式、闖關規劃 150 關（先開 50 關）
- 首頁上方多了「經典模式」「闖關模式」切換，兩邊各有自己的每週排行榜和最高分；點排行榜上的人，可以看他兩種模式的本週名次、歷史最高分，以及闖關在簡單／普通／地獄各過了幾關。
- 經典模式改成同一種大頭 2～4 顆一起掉，比較容易連出長串。
- 闖關模式規劃 150 關（15 章、每章 10 關），目前開放到第 50 關；選關畫面上方用章節切換，第 6 章以後顯示「敬請期待」。後面章節的怪換顏色、加稱號、更硬、出招更快，每章最後一關是大魔王。
- 技術：Worker `headsRank` 加 `mode:'stage'` 分榜、個人數據回傳 `stage` 區塊；雲端存檔加 `sbest/sweekBest`、關卡上限改 150。細節見 `heads/README.md`「首頁分模式、150 關規劃」。

## 2026-12-20 頭頭是道：每天最多 30,000 遊戲幣
- 頭頭是道賺的遊戲幣仍不算進小遊戲每天 5,000 的上限，但自己改成一天最多 30,000（原本只有 10 萬的防呆）。Machi 實際玩一天後決定的。
- 技術：Worker `game-gold.ts` 的 `HEADS_DAILY_SANITY` 改 30,000。

## 2026-12-20 頭頭是道：怪物招式變多、中魔王與大魔王
- 每關的怪招式組合都不一樣，新增去色光線（大頭變黑白）、大洗牌、亂入新人（多一種同事的頭）、無敵狀態。
- 每隻怪有一種特性（弱點）：怕連擊、怕長連線、怕炸彈、怕技能、怕 Fever、怕近身，打中會跳「弱點！」，選關畫面會寫清楚。
- 每章第 5 關是中魔王（半血暴怒、出招變快），第 10 關是大魔王（半血進入第二階段：無敵 2 秒、出招變快、多兩招），頭上有皇冠。
- 平衡用模擬調過：一般玩家前幾章打得過，越後面越需要練技能與照弱點打。細節在 `heads/README.md`。


## 2026-12-21　ERP 串接介面
- ERP 可用專用金鑰建案、改案、加修改需求、查進度；狀態或修改輪次變動時通知 ERP；ERP 寄出的信依 Message-ID 綁到案件，設計師照常回信。
- 未設定 ERP_API_KEY 時整組關閉；通知網址是 ERP_WEBHOOK_URL。廠商文件：docs/ERP串接文件.md。
- 原填單頁暫時保留，串接完成後再移除。

## 2026-12-21　案件新增「專案編號-名稱」欄位
- 由 ERP 寫入，後台看得到，前台不顯示；ERP 建案時必填。

## 2026-12-21　案件編號顯示加上「設計D」
- 畫面、信件主旨、回傳給 ERP 的編號顯示為 設計D＋原編號（例 設計D26120001）；資料庫、網址、圖片備份仍用原 8 位數字。搜尋兩種打法都找得到。

## 2026-12-22 頭頭是道：修正手機與電腦的角色不同步
- 打開比較舊的裝置時，會用那台的舊主角蓋掉另一台剛選的主角；新裝置第一次開也會把主角改回自己。現在只有真的換主角時才算數，新裝置會沿用雲端的主角與角色。
- 轉蛋後馬上關掉 App，新角色可能只留在那台；現在上傳中有新進度會再補傳一次，切回遊戲分頁也會重新抓雲端。
- 首頁下方會顯示這台裝置有沒有在同步（沒登入或登入過期會提示）。兩台都要登入設計需求系統才會同步。


## 2026-12-22 元宇宙：離職同仁改成玻璃人物

邱品豪已離職，人物改成玻璃材質（只剩淡淡輪廓），固定坐在原座位。名單在管理者工具的「離職人員」設定。

## 2026-12-22 元宇宙：操控中的人物設為離職時放開控制

原本正在操控的人被設為離職後仍可走動，改為自動換回自己的人物。

## 2026-12-22 元宇宙：玻璃人物的輪廓線調細

## 2026-12-22 元宇宙：玻璃人物更透明

## 2026-12-24　ERP 案件接收介面改版
- 依 ERP 規格 v0.1 改為 POST /api/erp/cases：新編號建立、同編號更新，案件編號以 ERP 為準；前一版介面移除。
- 新增欄位 ERP更新時間、ERP信件代碼（只在後台）。
- 回覆內容：docs/ERP回覆_2026-12-24.md。

## 2026-12-24　ERP 接收加上專案編號-名稱
- 欄位 erp_project 寫入「專案編號-名稱」。進度通知待 ERP 提供網址後設定 ERP_WEBHOOK_URL。
- 手動新增案件：等聯調通過後再關閉（預定 2027/1/1）。

## 2026-12-24 頭頭是道：主角等級改成結算分數倍數
- 每局結束時，總分會乘上主角等級的倍數（每升一級 +3%，Lv10 ×1.27、Lv30 ×1.87），結算畫面先跑原本的分數，再跳出「Lv 加成」把分數往上加。
- 原本每顆頭依角色等級多 4% 基礎分的規則拿掉，避免兩層加成疊太多。經驗值照原本的分數算。

## 2026-12-24 頭頭是道：技能最高開到 Lv10
- 轉到重複的角色，技能可以一路升到 Lv10（以前最高 Lv6），滿級才退 500 遊戲幣。
- Lv1～6 的效果完全不變；Lv7～10 每級的提升比較少，集氣量也只再少一點點，避免太強。幾個原本到 Lv6 就封頂的技能（謝榕、古晟如、Leona、周鈴真）都補上了 Lv7 以後的成長。

## 2026-12-24 頭頭是道：經典對戰、挑戰書、闖關雙打
- 首頁每日任務下方多一條綠色「經典對戰」（闖關模式時是「闖關雙打」）。
- 經典即時挑戰：快速配對或用 6 碼房間碼找同事，兩人同時玩 60 秒，比原始分數（不乘等級倍數），玩的時候看得到對方分數。
- 挑戰書（事後比分）：玩完經典模式在結算畫面按「用這個分數發起挑戰」，可指定同事或給大家，押上這局的遊戲幣；對方在「挑戰書」分頁應戰，一張只收一位，7 天沒人應戰退回。
- 獎勵：贏家拿雙方這局的遊戲幣，輸家 0，平手各拿各的，斷線拿回自己的。
- 闖關雙打（即時）：兩人一起打同一隻怪，怪的血量 1.8 倍、共用血條；分數不算排名，過關記進度（要已解鎖那關）。
- 技術：前端 `heads/net.js`＋`main.js` 雙人區塊；即時連線沿用 Worker `DuelRoom`；挑戰書是新的 Worker 動作 `headsChallenge`（DO storage，不進 Git）。


## 2026-12-24 頭頭是道：挑戰書可直接指定同事、對戰視窗按鈕不再被切
- 「經典對戰 › 挑戰書」分頁上方新增「指定同事發挑戰書」：選同事（或給大家）→ 按「玩一局，用分數挑戰」，玩完會自動跳出送出視窗。原本結算畫面的「用這個分數發起挑戰」照舊可用。
- 修正對戰視窗下方按鈕的立體底邊被裁掉。

## 2026-12-24 頭頭是道：即時對戰改成等待名單、挑戰書不用再選一次人
- 經典對戰與闖關雙打不再需要房間碼：打開視窗就會出現在等待名單，畫面列出正在等的同事，按「連線」就直接開始（闖關打等待者選的關卡）。關掉視窗就離開名單。
- 在挑戰書分頁先選好同事再玩的那局，結束後直接把挑戰書送給他，不用再選一次。
- 技術：Worker 新動作 `headsLobby`（DO 記憶體，25 秒沒更新就消失）。

## 2026-12-24 頭頭是道：手機玩比較不燙
- 手機上盤面解析度略降（看起來差不多），盤面沒在動時改成每秒畫 30 次，一動就回到 60 次。
- Fever 時的外框閃爍改成固定光框，減少手機一直重畫；分數、時間等數字沒變就不重寫。

## 2026-12-24 【同仁】頭頭是道：新增經典對戰、闖關雙打，手機玩更省電
- 經典對戰：首頁每日任務下方的綠色按鈕。打開就會看到正在等的同事，按「連線」兩人同時玩 60 秒比分數；也可以發「挑戰書」，指定同事事後來比。贏的人拿走雙方這局的遊戲幣，輸的人這局沒有，平手各拿各的。
- 闖關雙打：切到闖關模式後一樣按綠色按鈕，跟同事一起打同一隻怪（怪的血量比較多、兩人共用）。
- 手機省電：畫面靜下來時會自動放慢重畫、拿掉一直在跑的光效，手機比較不會發燙。


## 2026-12-24 資料庫後台新增「小遊戲統計」（含訪客）
- 後台左側「系統設定」多一個「小遊戲統計」：人氣排行、誰玩了多久（點名字看各遊戲）、每天與各時段時長、每次遊玩明細、匯出 CSV；可切期間、同仁／訪客、單一遊戲。只有管理者看得到。
- 人氣指數＝人數 40%＋總時長 40%＋次數 20%（各項和最高的那款比），比重在 `worker/src/play-log.ts` 的 `PLAY_SCORE`。
- 記錄方式：11 款小遊戲頁面都載入 `assets/play-log.js`，畫面看得到且 60 秒內有操作才計時，滿 5 秒開始回報、之後約每 30 秒一次。登入同仁由 Worker 驗證憑證認人；訪客只有隨機裝置碼，顯示成「訪客 #後四碼」。
- 資料存在 `MinigameBoard` 的獨立實例 `playlog`（SQLite），不進 Git，保留 365 天。從上線那一刻開始記，之前的沒有時長可補。
- 新增小遊戲時：頁面加 `<script src="../assets/play-log.js?v=1" data-game="代號"></script>`，並把代號與名稱加到 `PLAY_GAMES`。

## 2026-12-24 頭頭是道：遊戲裡新增公告
- 首頁右上角多一顆喇叭「公告」鈕，第一次進遊戲會自動跳出這次的更新（經典對戰、闖關雙打、手機省電），看過就不再跳，之後也能按喇叭再看。


## 2026-12-28　ERP 串接：指定設計師、分數通知、輪值查詢
- 新專案帶 designer_email 時指定該設計師並排到輪值最後。
- 進度通知加 score，分數變動也通知。
- 新增 GET /api/erp/rotation。

## 2026-12-28　每個案件有自己的網址
- 案件詳細頁網址是 emc-art.com/?case=案件編號，可用「複製案件連結」分享。
- 新寄出的需求信附上案件連結；小幫手回覆裡點案件編號直接進案件頁。

## 2026-12-28 小幫手案件通知

- 設計師收到新需求／新修改需求、提出需求的專案或企劃收到設計師回覆（過稿中）時，小幫手頭像顯示紅色數字並彈出氣泡，聊天視窗列出清單（去看看／知道了／點單筆直接跳到案件）。
- 判斷與已讀紀錄沿用左側「專案」紅點那一份；小幫手開著時不再另外跳右上角提示，關閉小幫手的人維持原本提示。
- 只在網站開著時收得到；背景分頁要靠「設定 › 系統通知」。已讀紀錄存在各瀏覽器。

## 2026-12-28　ERP：輪值跳過無信箱帳號、通知帶設計師
- 進度通知加 designer，換人也通知。

## 2026-12-28 角色頁：無法生成新角色
- 讀照片用的 OpenAI 模型 gpt-5-mini 在 12/11 停用，三視圖全部失敗；改用 gpt-6.1-terra（獨立 repo emc-ai-stage-classifier，已上線）。第一次免費生成失敗時會還回免費資格。
- 實測再發現「補 8 個角度」也失敗：iMac 的 Codex 設定被換成指令版不支援的模型。`local-worker.mjs`、`walk-make.mjs` 改成固定用 gpt-6-astra（可用環境變數 WALK_CODEX_MODEL 覆寫）。
- 角色頁同時改成：iMac 算圖失敗時自動改走雲端 API，不再卡在「重試」。

## 2026-12-28 回信寄給退信機器人，專案負責人收不到
- 案件 26120205：信件串最後一封是 Gmail 的退信通知，按「回信」時收件人被帶成 mailer-daemon@googlemail.com。畫面顯示已寄出、案件也變成過稿中，但專案負責人沒收到。
- 回信（含排程回信）的收件人、回覆對象與主旨改為跳過退信通知，以及先前誤寄給退信地址的信；暫存草稿或舊分頁帶著退信地址時也會換成正確的收件人。
- 信件串裡有退信通知時，上方會提示先前可能有信沒送達。

## 2026-12-28 回信更容易接回原信件串
- 設計師的信箱沒收到信件串最後一封時，改用同一串裡更早的信來接，不會直接寄成另一封。
- 真的接不回去時（例如信箱裡完全沒有原信），寄出後會提示，寄信紀錄也會寫原因；以前完全沒有提示。

## 2026-12-28 廖秦葦人物改回和大家一樣高
- 11/4 因聖誕樹造型的臉偏小，把廖秦葦放大 1.18 倍；但人物圖連同頭頂星星本來就和其他人一樣高，放大後高出約 18%，看起來比大家高一截。
- 移除元宇宙、辦公椅甩尾王、辦公室對決、丟滑鼠、踢球（下架中）與椅戰到底舊版畫面（`fps/view.js`，現行版沒有使用）的 1.18 倍設定。Leona、傅思凱的放大設定不變。

## 2026-12-28 元宇宙讀不到開關時不再預設顯示聖誕場景
- 聖誕場景已由管理者關閉，但第一次進元宇宙、又連不到後端（或超過 5 秒沒回應）時，程式會預設顯示聖誕場景。改成預設不顯示；連得到後端時仍以管理者的開關為準。

## 2026-12-28 角色頁：角色清單時間改顯示台北時間
- 角色清單卡片的「更新」時間原本直接顯示資料庫的 UTC 時間（慢 8 小時），改為換算成台北時間。修改在 emc-ai-stage-classifier（`app/outfit/character-admin.tsx`），已推送並部署。

## 2026-12-28 角色頁：廖家緯、何韻雰恢復一次免費生成角色
- 兩人 12/18、12/24 生成三視圖時因舊模型停用而失敗，免費資格卻被用掉（失敗退回的機制與換模型已在今天稍早的版本處理）。
- 正式資料庫把兩筆沒生成成功的製作單與免費紀錄改標記 `void:` 帳號（未刪除，可改回），兩人下次生成角色為首次免費。

## 2026-12-28 ERP 串接：啟用進度通知
- 通知接收網址（`ERP_WEBHOOK_URL`）設定為 `https://manage.emctaipei.com/api/webhooks/design-cases`；之前沒設定，所以 ERP 收不到通知。
- 通知的回應代碼現在會寫進 Worker 記錄（`erp notify <案號> <狀態> <代碼>`）。

## 2026-12-28 角色頁介面改版
- 依使用者的設計稿改版（emc-ai-stage-classifier `app/outfit/`，Codex 實作）：開場兩顆按鈕、四格分頁、四步驟進度、左操作右說明、角色清單；服裝／頭像等工具收在「更多造型工具」。流程、扣款與權限未改。

## 2026-12-28 角色頁影片：看不到就暫停
- 修正辦公室短劇捲出畫面後，因點頁面開聲音或影片剛載完而又播起來的問題（`pixel-plaza/cinema-video.html`，角色頁的版本號一併更新）。

## 2026-12-28 角色頁深色模式
- 修正深色模式下角色頁中間出現白底、文字看不見（子頁面與主站 iframe 的 color-scheme 要一致）。

## 2026-12-28 角色頁深淺模式即時切換
- 主站按「深色／淺色」時角色頁沒跟著換：子頁面只認舊網址的訊息，已加入 emc-art.com。

## 2026-12-28 ERP 串接：匯入的舊案件開啟進度通知
- 10～12 月整批匯入 ERP 的 622 件納入進度通知：啟用時只記下當下狀態、不補送，之後狀態、修改輪次、分數或設計師有變動才通知。

## 2026-12-29 辦公室翻身記：每日任務
- 每天 5 個任務，完成任 3 個就能領 100 點能量，台北時間 00:00 換新。固定：送同事辦公桌按讚 3 次、花費能量 100 點、購買 100 點能量 1 次、交付訂單 3 張；第 5 個每天輪流（合成 30 次、急件 1 張、送冷卻券 2 位）。
- 入口在棋盤上方「每日」和首頁底部「每日任務」，任務旁有「前往」。任選三個，不想花錢買能量也能完成。
- 進度跟著雲端存檔，換裝置會接續；小幫手知識庫同步補上說明。

## 2026-12-29 辦公室翻身記：遊戲公告
- 首頁左上新增「公告」，有新公告時每台裝置自動跳一次，看過後紅點消失，舊公告可回顧。第一則公告是今天上線的每日任務，可直接按「看每日任務」。

## 2026-12-29 元宇宙跨年場景「頂樓跨年派對」

- 12/30～1/8 自動換成跨年場景：傍晚天空（深色模式是夜晚）、露台派對、城市燈火、氣球與彩旗。聖誕場景維持關閉。
- 可以玩的：點亮 2027 燈牌（四個數字全亮放煙火，大家看到一樣）、坐熱氣球、撕逃跑的 2026 舊月曆、拉炮、倒氣泡飲塔、DJ 台一起跳舞、放許願氣球、看倒數高塔；人物戴派對帽，點自己可換 2027 眼鏡或不戴；投影機顯示倒數。
- 12/31 18:00 先彩排倒數，午夜正式倒數放煙火；平常每到整點放一小段。元旦當天第一個進元宇宙的人戴小皇冠。
- 管理者工具的「聖誕節場景」開關改成「節慶場景」選單：自動依日期、一般、聖誕節、跨年。後端新增 `pixelOfficeScene`，熱氣球沿用雪橇座位欄位（上限 15 改 31）。
- 所有互動即時同步：有人拉炮、撕月曆、倒飲塔、放氣球、開 DJ，線上每個人都看得到動作，旁邊會飄字說是誰做的（走原本的即時通道，不寫資料庫）。

## 2026-12-29 元宇宙跨年場景加強：派對地板、飛行香檳

- Machi 覺得跨年感不夠：地板改成紫金舞池磚（深色模式是深紫），有換色亮磚、掃過地面的彩光和飄落的彩紙。
- 新增飛行香檳，每層兩瓶停在金色光圈上，點一下騎上去低空飛奔、瓶口噴氣泡，線上每個人都看得到誰在飛。座位編號 22～25，後端 `ride` 上限改 63。
- 每 10 分鐘有 25 秒派對時刻，畫面附近的人一起跳舞。

## 2026-12-29 首頁背景新增「跨年」主題
- 藍紫夜空、金色煙火、紙花與大型年份；自動模式 12/26–1/1 套用，也可在「編輯背景」手動選。

## 2026-12-29 跨年背景加入 3D 物件
- 新增拉炮與開香檳（Microsoft Fluent Emoji 3D，MIT 授權），原有星星與亮點移到上方角落。

## 2026-12-29 元宇宙跨年 DJ 台：點了播跳舞音樂

- 點 DJ 台會從背景音樂換成舞曲，三首輪流（House、放克迪斯可、電子舞曲），一次 45 秒，再點換下一首；同一層樓線上的人一起聽、一起跳，播完接回背景音樂。
- 跨年場景的背景音樂換成〈New Year's Eve Rooftop〉（`bgm-nye.m4a`），其他場景不變。
- 使用者提供的 DJ 舞曲檔不完整、打不開，待重傳；目前三首是程式即時合成，收到音檔後填進 `pixel-plaza/dj.js` 的 `url` 就會改播音檔。

## 2026-12-29 元宇宙跨年：2027 燈泡字與燈光秀

- 新增會發亮的 2027 燈泡字：露台大燈牌放大換成圓燈泡、五樓兩根白柱子掛直式招牌、角落有立地招牌、兩層樓走道地板各一組大字（踩到的數字會變彩虹）。
- 新增鏡球、掃過地面的彩色光束、露台探照燈。點柱子或立地招牌上的 2027，全公司一起看 15 秒燈光秀。
- 地板字可以直接走過去；立地招牌放在原本氣球束的位置，沒有多擋走道。

## 2026-12-29 跨年背景改成翻牌倒數
- 年份下方顯示距離 1/1 00:00（台北時間）的天、時、分、秒翻牌；跨年後改顯示「新年快樂」。

## 2026-12-29 元宇宙跨年：地板踩了會變色

- 人物走過或跑過的地磚會變亮色，離開後馬上變回原色；同事走過的磚大家都看得到。

## 2026-12-29 跨年背景：立體香檳氣球與彩色煙火
- 香檳與紫、金氣球重新生成為立體版（assets/festival/nye/）；煙火改為多色，每次綻放隨機換顏色、大小與位置。

## 2026-12-29 元宇宙跨年 DJ 台換上〈New Year Countdown〉

- 使用者重傳的舞曲（60 秒）取代先前程式合成的三首；點 DJ 台播放，再點一次關掉，同一層樓的人一起聽、一起跳。

## 2026-12-29 元宇宙跨年：整體質感提升

- Machi 覺得場景有點廉價。原因是所有道具共用一種霧面材質、地板是大片純色塊。
- 道具分成金屬、玻璃、亮面、木頭等材質，有真正的反光；方塊加倒角、圓形更圓。地板改成深色亮面石材＋細金線與星芒，露台木板重畫，鏡球會反射、光束邊緣柔化，柱子上的 2027 改成上下兩排比較好認。
- 修正畫面後製在很亮的地方會出現綠色雜點的問題（所有場景都受惠）。
- 過年版沿用同一套材質。

## 2026-12-29 跨年背景香檳與氣球改回 3D emoji 風格
- 移除重新生成的香檳與氣球圖，改回原本的 Fluent 3D emoji。

## 2026-12-29 跨年背景加入繁星
- 夜空鋪上大小不一、各自閃爍的星點與少量十字星芒。

## 2026-12-29 元宇宙過年場景「羊年辦公室大團圓」

- 2027/1/25～2/19 自動換成過年場景：廟口牌樓、紅磚老街、燈籠、春聯、米白與硃紅的石材地板，背景音樂〈Lunar New Year Game〉。平常可用「節慶場景」選單提前預覽。
- 羊的互動：領頭羊帶小羊散步、可以騎的大綿羊、剪羊毛、餵草會跟著走、數羊。
- 其他：舞龍可坐、舞獅吐春聯、鞭炮嚇跑年獸掉金元寶、發財樹紅包、擲筊抽籤、橘子山、圍爐火鍋、天燈、財神爺散步、集五福。所有互動同步，線上的人都看得到。
- 紅包與籤詩只有吉祥話，不發平台幣。

## 2026-12-29 跨年版人物頭像框
- 四款 3D emoji 風格頭像框（拉炮、派對帽、星星煙火、香檳氣球）依順序輪流套用，可在「編輯背景」的節慶頭像框關閉。

## 2026-12-29 元宇宙過年：財神帽會上下晃

- 財神帽兩側的長翅會像彈簧片一樣上下彈動，走路時晃得更大；散步的財神爺也一樣。

## 2026-12-29 元宇宙過年：走路飄紅包袋

- 每個人走路或跑步時身邊會飄出紅包袋，線上的人都看得到；純裝飾，不能撿、不發平台幣。
- 財神帽改成走路、跑步或騎羊時才晃，站著不動就靜止。

## 2026-12-29 元宇宙跨年：DJ 台燈光秀、音樂只有附近聽得到

- 點 DJ 台後，周圍會輪流出現彩虹雷射、彩色光圈、星光漩渦、火花噴泉四種燈光，每 10 秒換一種，每點一次從下一種開始；線上的人都看得到。
- 跳舞音樂改成只有走到 DJ 台附近才聽得到，越靠近越大聲，走遠會接回背景音樂。

## 2026-12-29 元宇宙跨年：外面的建築換成賽博龐克城市

- 露台外的大樓改成霓虹燈條、發光窗戶、直式招牌與看板的賽博龐克街景，街上有飛行車來往，還有全息錦鯉繞著辦公室游、高塔外圍有 2027 光環。
- 純背景，不影響走路與互動；每個人看到的一樣，畫面負擔與原本相同。

## 2026-12-29 回信讀不到信件串時，收件人不再空白
- 案件 26120202：回信頁顯示「讀取信件串失敗：Load failed」，收件人是空的。收件人要等信件串讀完才帶得出來，而讀取時連線中斷就直接放棄。
- 連線中斷時會自動再試兩次（重試不抓信裡的圖片）；仍失敗時先帶入案件的專案負責人（修改需求則是設計負責人），並顯示「重新讀取」按鈕。
- 信件串圖片合計超過 15 MB 的部分不載入，避免圖片太多時整個讀取失敗。

## 2026-12-29　首頁填單入口：預告改用管理系統、2027/1/1 起導向管理系統
- 首頁填單列下方新增提示與「前往管理系統」連結（https://manage.emctaipei.com/dashboard）。
- 台北時間 2027/1/1 00:00 起，填單列與提示條收掉，只留一顆按鈕；按鈕文字為「前往填單」、無陰影，「新專案找我」標籤一併隱藏；其他進入填單頁或送出的路徑一併擋下（`FORM_CLOSE_AT`、`ERP_URL`，site.js）。編輯既有案件不受影響。
- 只改前台畫面，Worker 與 ERP 建案不變。小幫手知識庫同步補上這項異動。

## 2026-12-29 過年小遊戲：年貨大街與整點紅包雨（試玩版）
- 新增 `newyear/`：手機直式的年貨大街大廳，六個攤位對應六款過年遊戲，目前開放整點紅包雨，其他五款顯示準備中。
- 紅包雨 60 秒：拖曳接紅包疊在頭上，往下滑存進聚寶盆才算分，存越多加成越高；有金紅包、老闆的黑色紅包、鞭炮、改稿單、帳單、集字狂熱和親戚提問。
- 目前是手感試玩版：紀錄只存在自己的手機，還沒有排行與遊戲幣，也還沒從網站其他頁面放入口。圖用 Higgsfield 與 ChatGPT 製作，規則與改法見 `newyear/README.md`。

## 2026-12-29 紅包雨手感調整
- 紅包疊越高，急停時甩動與回彈越強、晃越久，疊很高時人也會被稍微扯動；疊 10 個以內仍不太會倒。
- 人物縮小約三成，紅包與道具一起縮小約兩成，左右跑動空間變大。
- 電腦版可用 A／D 移動、S 存紅包；中文輸入法或大寫鎖定時也有效，放開按鍵就停。

## 2026-12-29 紅包雨接上雲端排行與遊戲幣
- 登入後玩完一場，成績自動存到雲端，換手機、電腦都看得到；分本週、今日中午場、總榜三個排行。沒登入可以玩和看排行，不列入紀錄。
- 每場依分數給遊戲幣 50～400（分數 ÷20，不到 300 分不給），算在小遊戲每日 5,000 上限內。
- 成績要憑開場時伺服器給的編號才收，沒打滿時間、重複送出都不算；連不上時結算畫面可重新送出。中午場以伺服器時間為準。
- Worker 新增 `worker/src/newyear-rain.ts` 與動作 `newyearRain`；紀錄只存 Durable Object storage。

## 2026-12-29 年貨大街第二款：羊羊疊疊樂
- 年貨大街的羊牧場攤位開放「羊羊疊疊樂」：祥雲左右擺，點一下放下羊，比誰疊得高。共 3 盞燈，沒接到或整疊倒塌各扣一盞；連續 6 次完美補一盞。
- 五種特別的羊：小羊、金羊（多帶兩隻）、睡羊（讓塔安穩）、老闆羊（重、會晃）、加班羊（衝得快）；14 層後會有寒流。背景從牧場一路升到雲海、月宮，結束時鏡頭拉遠看整座塔。
- 排行榜改成兩款遊戲共用一個視窗切換；羊羊疊疊樂有本週與總榜，同層數比完美次數。遊戲幣＝層數 ×7，一場 50～400，不到 5 層不給，計入每日上限。要登入才列入紀錄。
- 圖片用使用者的 ChatGPT 生成。後端把紅包雨的動作改成兩款共用流程（`newyearSheep`），資料各自分開。
- 修正過程：疊歪當下立刻倒塌時，畫面會去找已經倒掉的羊而出錯，已改。

## 2026-12-29 元宇宙新增自拍
- 選單新增「自拍」（電腦可按 P）：鏡頭移到人物面前，拖曳調角度，滾輪、雙指或滑桿調遠近，可開關「看鏡頭」。
- 按快門會有喀喳聲與閃光，畫面中央出現一張白邊照片，可存檔、分享（不支援系統分享的電腦改為複製照片）、發限時動態或再拍一張。
- 坐在位子上時會自動找不被電腦螢幕擋住臉的角度；自拍中名牌與介面會隱藏，不會拍進照片。
- 新增 `pixel-plaza/selfie.js`，規格見 `pixel-plaza/UI-SPEC.md` §12；小幫手知識庫同步補上用法。

## 2026-12-29 年貨大街第三款：年獸來襲
- 年貨大街的山洞開放「年獸來襲」：60 秒內左右拖曳接鞭炮，接到就自動往上丟年獸；張嘴時丟進去傷害加倍、火球與改稿單要閃、福字擋一次、集滿氣敲鑼出動舞獅讓年獸暈 5 秒。
- 全公司共用一條 200 萬的血量，大街上的名牌會顯示還剩多少。1/25 前是試玩血量，正式開打時從頭算；正式季打跑後，出過手的人各領 2,000 遊戲幣。
- 排行有累計功勞、本週單場、單場最高。一場遊戲幣＝傷害 ÷20，最多 400，計入每日上限。要登入才列入。
- 後端把三款共用的流程整理成一張對照表（`newyear-games.ts`），之後加新遊戲只要加一列。
- 修正過程：第一版只有 20～34 格，改成把背景與光暈先畫好快取後穩定 60 格。圖片用使用者的 ChatGPT 生成。

## 2026-12-29 年貨大街第四款：搶紅包
- 年貨大街的財神廟開放「搶紅包」：2～4 人連線同場 90 秒，接紅包疊在頭上，輕點衝撞別人把他的紅包塔撞散再撿走，存進聚寶盆才算分；有財神帽、改稿單，最後 15 秒分數兩倍。
- 三種玩法：找同事一起搶（自動配對，等 15 秒，空位電腦補）、開房間（給房號或邀請連結）、和電腦打。沒登入也能玩，登入才列入排行與領遊戲幣。
- 連線沿用辦公室對決的中繼伺服器，沒有另外開服務；房主離開或切到背景時，其他人由電腦接手把那場打完。
- 排行有本週單場、搶贏次數、單場最高。遊戲幣＝分數 ÷7，一場最多 400，計入每日上限。圖片用使用者的 ChatGPT 生成。

## 2026-12-29 年貨大街第五款：年夜飯搶菜
- 年貨大街的辦桌棚開放「年夜飯搶菜」：四個人圍一張轉盤，上方長輩點什麼就夾什麼，誰先夾到算誰的；左右滑可以轉桌把菜搶過來，夾錯會被長輩唸還扣分，有帝王蟹與金元寶。
- 一樣可以找同事同桌、開房間或和電腦打，空位由電腦補；沒登入也能玩，登入才列入排行與領遊戲幣。
- 搶紅包與年夜飯搶菜共用同一套房間流程與成績格式。排行有本週單場、同桌第一、單場最高；遊戲幣＝分數 ÷13，一場最多 400，計入每日上限。
- 圖片用使用者的 ChatGPT 生成。

## 2026-12-29 自拍：人物卡片加入口、照片畫面加離開
- 點自己的人物，跳出的卡片裡多了「自拍」按鈕。
- 拍完看照片的畫面原本只能「再拍一張」，補上右上角 ✕ 和「離開」按鈕，按 Esc 也會直接回辦公室。

## 2026-12-29 首頁頭像：限時動態對話框不再被節日框蓋住
- 跨年頭像框和限時動態對話框原本在同一層，框比較晚畫，煙火、氣球就蓋到對話框上。把對話框移到框的上面，四款跨年框都看過；聖誕、萬聖節框同樣適用。
- 頭像下方的音樂鈕、右下角的加班圖示有同樣的問題，一併移到框上面。

## 2026-12-29 年貨大街第六款：麻將消消樂
- 年貨大街的麻將館開放「麻將消消樂」：點沒被壓住的牌收進七格牌架，三張一樣就碰掉，99 張全部消完就胡牌，比誰用時最短。
- 每天一副，全公司打同一副，可以重打、算最快的一次；另外有練習模式，不列入排行。退回、移出、洗牌各能用一次，每次加 10 秒。
- 每一副都驗證過解得開，難度每天自動挑在差不多的程度。排行有今天這副、胡牌天數、最快紀錄；胡牌給 150～400 遊戲幣，計入每日上限。
- 圖片用使用者的 ChatGPT 生成。年貨大街六款遊戲到這裡全部完成。

## 2026-12-29 年貨大街加上配樂
- 放進 Machi 用 Suno 做的五首曲子：大廳、整點紅包雨、羊羊疊疊樂、年獸來襲、搶紅包，進遊戲自動換曲、回大街換回來，循環播放接點不會斷。
- 暫停或切到別的 App 時音樂跟著停；限時的遊戲最後倒數時節奏會加快；結算時變小聲。右上角的聲音開關同時管音效和音樂。
- 年夜飯搶菜和麻將消消樂的曲子還沒做好，先借用紅包雨和大廳的音樂。

## 2026-12-29 年貨大街看得到在線的同事
- 大街上的人物縮小成原本的一半，畫面清爽一些。
- 登入後看得到誰也在年貨大街：在逛的人會沿著石板路散步，正在玩的人站在那款遊戲的攤位旁邊，換遊戲會自己走過去。
- 攤位名牌會顯示「幾人在玩」；搶紅包、年夜飯搶菜有人在快速配對等人時，顯示「有人在等」。右下角有目前線上人數。
- 沒登入只看得到人數，看不到名字。在線狀態不留紀錄，離開就消失。

## 2026-12-29 年貨大街往上長：山頂老夜市四款新遊戲
- 年貨大街可以往上滑，穿過雲海就到山頂老夜市，四個攤位：綿羊彈珠台、戳戳樂、套圈圈、撈元寶。自己的人物會跟著往上走，在線同事也會上去逛。
- 綿羊彈珠台：復古年畫彈珠台，拉弓把圓滾滾的羊彈出去，點亮「恭喜發財」三隻羊一起跑。
- 戳戳樂：戳破色紙，找三個一樣、連得起來的就消掉，像寵物連連看。
- 套圈圈：先畫圈讓竹圈轉起來再往上甩，順時針往右彎、逆時針往左彎，轉越多越彎、分數越高（照 Machi 的意思不放人物）。
- 撈元寶：紙網泡太久會破，見好就收。
- 四款都有本週與總榜，一場 50～400 遊戲幣，計入每日上限；沒登入也能玩。圖片用使用者的 ChatGPT 生成。

## 2026-12-29 後台小遊戲統計：年貨大街每一款分開看
- 原本整條年貨大街只算一項，現在十款遊戲各自一列（人數、時長、次數），逛大街的時間另外記一項；篩選多了「年貨大街（全部）」可以合起來看。
- 這天以前的紀錄沒有分款，全部留在「年貨大街・逛大街」，無法回頭拆開。

## 2026-12-29 年貨大街第十一款：年貨大亨
- 過年版的買地遊戲，在山頂老夜市最上面的亭子。Machi 選「慢慢玩版」：全公司同一張棋盤，每人每天 5 次骰子，隨時來玩，不用約人。
- 停在空店面可以開店、擴建成大樓，別人踩到要付過路費；別人的店可以加價頂讓。紅包能向首富討錢，籤詩有好有壞，年獸每 3 小時換地方、踩到會被搶錢。
- 離開之後店被頂走、收到過路費，下次進來會先看到「你不在的時候」。
- 租約兩天、一人最多 4 間、過路費有上限，晚加入的人也追得上。
- 1/18 前是試玩，之後自動換新棋盤，正式季除夕 18:00 結算，前五名有遊戲幣獎勵。
- 骰子與金額都由後端計算；後台小遊戲統計有獨立一列。圖片用使用者的 ChatGPT 生成。

## 2026-12-29 年貨大亨換成可以滑動的大地圖
- Machi 覺得棋盤太小、方格太規矩：改成一張約三個手機寬的夜晚庭園大地圖，一條環形步道走過踏石、石階、金雲廣場、紅橋、湖上木棧道，26 站沿路排開。
- 手指滑動就能逛整張地圖；上面一排是同事頭像和目前位置，點了就跳過去看，同事換位置會看到人物沿路走過去。右下角按鈕看全圖，每個人在哪一眼看完。
- 第一版自己拼的路太有手工感，重新用使用者的 ChatGPT 網頁版生成整張地圖，再照圖描路線。玩法、金額、進度都沒變。

## 2026-12-29 年貨大街：戳戳樂改成闖關，加入加分關
- 三個一組改成兩個一樣就消掉，仍要連得過去；一部分格子蓋著色紙，要先戳開。
- 改成一關一關打：板子越來越大、色紙越來越多、秒數越來越緊，時間到才結束。
- 每五關一次加分關：整板蓋住的翻牌配對，翻錯會蓋回去；清光時剩幾秒，接下來五關每關都多幾秒。可以略過，打到一半也能略過，沒過也能繼續闖關。加分關一次比一次大、時間更緊。
- 分數與遊戲幣換算沒變，之前試玩的成績仍留在排行榜。

## 2026-12-29 戳戳樂加分關：翻過的再翻一次看不到內容（已修）
- 原因：「翻開」事件的名稱被物件名稱蓋掉，畫面收不到通知；蓋回去之後再翻，畫面就一直停在蓋住的樣子。
- 修正後翻幾次都看得到，翻牌動畫、撕紙碎片和音效也恢復了（這三樣從戳戳樂上線起就沒出現過）。測試補上「翻開要通知畫面」。

## 2026-12-29 年貨大街：結算頁頭像爆開、頭像模糊（已修）
- 同事用 iPhone 玩年夜飯搶菜、搶紅包，結算頁的頭像變成一整排人物蓋住名字和分數。原本是把 12 個角度的長圖放進圓框、靠外框裁切，iPhone 有時不裁。
- 改成先裁出一張只有臉的小圖再放進圓框，長圖不再進入畫面，不會再整排跑出來。
- 頭像同時改從高解析人物圖裁（一格 60 → 240 像素），結算、座位、等待室、排行榜、年貨大亨都變清楚。裁好的臉存在手機裡，人物改版才會重抓。

## 2026-12-29 所有小遊戲與元宇宙：耗電檢查與修正
- 實測 13 個遊戲頁與元宇宙，耗電來源：選單／暫停／結算等沒在玩的畫面仍全速重畫；高更新率手機沒有上限；切走或鎖屏後音樂與聲音引擎沒停；音樂按靜音其實還在播；從元宇宙進小遊戲後，底下整棟辦公室還在全速畫。
- 新增共用模組 `assets/game-power.js`，每款在 `<head>` 最前面載入：高更新率螢幕最多約 60 格（144Hz 為 72 格）、切走就停聲音並在回來時接著播、靜音就真的停播。
- 各遊戲用 `emcPower.rate(() => 30 或 60)` 告訴它現在需要幾格：選單、暫停、結算半速，3 秒內碰過畫面一律全速；玩的時候維持全速。年貨大街的大亨、麻將、戳戳樂棋盤沒人碰時也半速。
- 元宇宙：小遊戲開著時辦公室只留每秒 4 格（繪圖量約降 93%）；自己沒動作 10 秒後半速、3 分鐘後 20 格，一動就恢復。切到別的分頁時，電腦上音樂照播，手機上會停。
- 「變慢就降畫質」的判斷（椅戰到底、辦公室對決）會看 `emcPower.slowed`，不會把省電誤認成手機跑不動。
- 頭頭是道、出氣擂台、辦公室翻身記原本就有做靜止不重畫，只補上聲音的部分。
- 遠征隊的 `expedition/index.html` 直接改在成品上；若之後從產生來源重新部署，要一併帶上這段。
- 新做的小遊戲都要載入這個模組。

## 2026-12-30 年貨大亨：地圖加大、骰子落地、五種新玩法
- Machi 覺得地圖還是太小：長寬各加大一倍（面積四倍），26 站變 48 站，分成糖果老街、港邊市集、花市庭園、染布坊、湖畔宴席、金玉滿堂六區，中間是一座湖。走進哪一區會報區名，看全圖也標出區名。
- 骰子原本停在半空中、影子離得很遠：改成丟進一個漆盤，會彈三下、滾一滾再平放停住，影子貼著骰子，並寫出走幾步。
- 新玩法：擲筊（聖筊一路加碼，見好就收）、渡船（直達對岸，順便釣魚）、寶箱（每 4 小時兩個，先經過先拿）、道具（如意骰、糯米路障、招財旗、免費券，可在雜貨鋪買）、廟會（每天一區過路費兩倍）。帶著鞭炮踩到年獸改成領賞。
- 一人最多 5 間店，過路費比例與街口獎金隨地圖加大一起調高；`rich-test.mjs` 模擬整季，晚一週加入的人仍追得上中段。
- 試玩中的店、現金、位置、骰子次數都自動搬到新地圖，每個人另外送兩張道具。地圖與道具圖用使用者的 ChatGPT 生成。

## 2026-12-30 年貨大亨：骰子每小時補、顧店、每日任務
- Machi 反映每天骰完五次就沒事做。原因是地圖加大後一圈 48 站，五次骰子平均只走 35 步，買賣又只能停在店門口才能做。
- 骰子改成每小時補 1 次，最多存 10 次；第一次來就有 10 次。補好的時間會顯示在擲骰子按鈕上。上線時骰子不到 6 次的人補到 6 次。
- 顧店：不用骰子也能玩。幫店裡進貨、選賣法（1、3、8 小時，越久賺越多），賣完回來收錢；同行行情每 4 小時換一次。同事踩到店會把貨一次買光。不在店門口也能擴建，貴兩成。
- 每個人都有一間自家攤位，別人搶不走，可以慢慢擴建到 6 級，沒搶到地圖上的店也有店可顧。
- 每日任務：每人每天三個，完成一個送一次骰子，三個都完成再送一張道具。
- 骰子變多，數值跟著調整：過路費比例、街口獎金調低，一人最多 4 間店（已經有 5 間的保留到租約到期），晚加入的人本錢加多。`rich-test.mjs` 模擬整季，一天來三次和整天掛著的人收入差不多。

## 2026-12-30 走春牧羊：可以帶羊走的試走版
- 新遊戲的第一步，給 Machi 看畫風：手指按住畫面帶路，14 隻羊（紅花白羊、梅花羊、金桔羊、財神羊）跟在後面，走過的草地會冒芽、長花苞、開花。
- 地圖是一座由程式算出來的大島，比年貨大亨的地圖大約 600 倍，有花田、竹林、雪山、沙灘、河流、石板路和兩百多個手繪景點。地形不存檔，每個人算出來都一樣。
- 只有知道網址 `newyear/herd.html` 才進得去，大廳沒有入口；種羊、派羊出門、全公司共用、明信片都還沒做，花也還不會保存。
- 圖都用使用者的 ChatGPT 生成。

## 2026-12-30 走春牧羊：種羊、存進度、開頭規則說明
- 路上會出現毛球（跟著箭頭找，走近就撿），種進花盆後走路就會長大，長好拔出小羊加入羊群。羊越多花盆越多，最多 4 個。關掉遊戲也會慢慢長。
- 羊從四種變八種，新增竹葉羊、雪花羊、貝殼羊、舞獅羊，要到不同地方才撿得到，每種羊開的花也不同。羊圈可以挑要帶哪幾隻出門。
- 進度存雲端，花種在全公司共用的島上，同事進來看得到；沒登入只存在自己的裝置。
- 每次打開先看到遊戲規則，遊戲中按「？」可以再看。
- 走到河邊或建築前會沿著邊滑過去，不再卡住；鋪地面的計算減少一半以上，走路更順。
- 大廳還是沒有入口。後台遊玩統計多一項「年貨大街・走春牧羊」。

## 2026-12-30 走春牧羊：派羊出門搬貨
- 路上多了四種貨物：大紅包、年糕、年貨籃、大桔子。跟著紅色箭頭走過去，選幾隻羊派出去，牠們會把貨扛回牧場，搬好點右邊的推車收貨。
- 越大的貨要越多羊（3、4、7、12 份力氣），財神羊和舞獅羊一隻抵兩隻；多派幾隻會更快回來。最多同時派 3 隊，關掉遊戲也會繼續搬，第一趟只要 40 秒。
- 大紅包給 30 遊戲幣，大桔子給 120 遊戲幣和一顆稀有毛球，年貨籃給兩顆毛球，年糕可以餵花盆，讓小羊少走 250 公尺。
- 這款的遊戲幣每天最多領 400，要登入才會入帳。
- 開頭的規則說明補上派羊搬貨。大廳還是沒有入口。

## 2026-12-30 走春牧羊：看到同事和他們的羊群
- 島上看得到其他同事和他們帶的羊。正在玩的人會走動，名牌亮綠點；沒在玩的人停在最後的位置休息，名牌上寫多久前來過。沒登入也看得到，但不能打招呼。
- 走近同事會出現「打招呼」按鈕，每人每天一次：自己拿到一顆對方羊群裡的毛球（每天前 5 位），對方收到一份年糕（每天前 3 次）。對方正在玩會跳通知，沒在玩的話下次打開會看到誰來過。
- 小地圖有同事的位置點，點開全島圖可以看到大家的頭像在哪裡。
- 開頭的規則說明補上「遇到同事」。設定裡隱藏的人物不會出現。大廳還是沒有入口。

## 2026-12-30 走春牧羊：開放新區
- 島的外圈起霧了，一開始只有牧場周邊走得到。全公司種的花加起來夠多，霧就散開一圈，一共 7 區：牧場周邊、茶亭竹林（8,000 朵）、雪山腳（30,000）、福安廟前（80,000）、瑞雪山（160,000）、牌樓古道（280,000）、金沙海岸（450,000，整座島）。
- 雪花羊要到雪山腳開放後才找得到，貝殼羊要等金沙海岸。
- 每開一區會有慶祝畫面，每個人都能領年糕 2 份，之後才上線的人也領得到。
- 點左上角的花可以看全公司進度、每一區有什麼，以及種最多花的前 5 名。左上角的小橫條也是進度。
- 沒登入種的花不算進全公司。開頭的規則說明補上「開放新區」。大廳還是沒有入口。

## 2026-12-30 走春牧羊：明信片
- 走到福安宮、大花市、羊咩牧場、紅磚老街、竹露茶亭、迎春牌樓，就能拿那個景點的明信片。六個景點各有白天和夜晚兩張，一共 12 張，夜晚的比較少見。
- 每個景點每天拿一次，每天最多 8 張；拿到重複的換年糕 1 份。集到 4 張送年糕 3 份，8 張送稀有毛球 1 顆，12 張送稀有毛球 2 顆。
- 可以選一句祝福寄給同事，每天 5 張、每位同事一張，寄出後自己也留著。對方打開遊戲就會看到，也會收進收藏冊。
- 右邊多一顆「明信片」按鈕，可以看收藏冊和同事寄來的。開頭的規則說明補上「收集明信片」。
- 沒登入也能收集，但不能寄。新手先拔過一隻羊，才會出現拿明信片的按鈕。大廳還是沒有入口。

## 2026-12-30 走春牧羊：走路有腳步、修掉黑影，補走路圖
- 走路改用元宇宙人物的走路圖，左右腳會交替跨出去；同事走路也一樣。
- 走到一半出現黑影，是 iPhone 的瀏覽器偶爾把地面材質貼成全黑。地面改成在背景先算好四周一圈，不再用會變黑的貼法；還沒準備好的地方先用全島圖頂著。
- 站著不動時畫面更新次數減半，比較省電。
- 補上訪客（透明人）和陳雅筠的走路圖。Leona 走路時還是舊服裝，照目前的造型重畫。元宇宙和其他會用到走路圖的遊戲一起更新。
- 走路圖工具 `walk-make.mjs` 可以做只在專案裡的人物，版本寫 `local:1`。

## 2026-12-30 小幫手的小遊戲選單改版
- 選單只留「辦公室翻身記」「頭頭是道」，新增「走春牧羊」，三款前面都有小圖示，字改成一般黑字（深色模式是淺色字）。
- 其他小遊戲先從選單隱藏，原本的網址照常能玩；要再放回來，把 `site.js` 的 `AS_GAMES` 那一行的 `off:1` 拿掉。

## 2026-12-30 小遊戲入口：訪客可以直接創建自己的人物
- 打開辦公室翻身記、頭頭是道、走春牧羊時，訪客或還沒有人物的同事會先看到一個視窗：「創建自己的人物」或「繼續使用訪客」。已經有人物的同事不會看到。同一次開啟選過就不再問。
- 登入、放照片、看草稿、等待、換上新人物都在同一個視窗完成。等的時候可以縮小先玩，畫面上方的小標籤會顯示進度，做好了點一下就換上。中途關掉，下次會從停下的地方接著做。
- 製作用的是設計系統「角色」頁的同一套流程與資料（角色頁 repo 的 `/outfit/quick`，畫面在 `app/outfit/quick/`），第一個人物免費、三視圖最多重畫 3 次等規則都一樣。
- 視窗程式是 `assets/player-gate.js`，要用在別的小遊戲，在遊戲主程式之前加一行 script 就好。人物清單連不上時不會擋人。
- 翻身記和頭頭是道原本只認得寫死的同事名單，現在新同事用登入的名字就能存進度、上榜；頭頭是道裡新同事的人物先用共用技能「新人報到」。Worker 的 `OFFICE_MERGE_NAMES` 之後加人不用再改。
- 從主畫面 App 登入 Google 會先跳到網站首頁，登入後自動回到原本的遊戲（`site.js` 的 `handleRedirectLogin`）。

## 2026-12-30 走春牧羊：新首頁、人物資訊、鍵盤走路
- 新增遊戲首頁：主視覺、標題、自己的人物和羊、目前成績、全公司種花進度，以及開始、玩法說明、我的資訊、島上同事、離開。訪客可以從這裡創建自己的人物。第一次玩按開始會先看玩法；遊戲裡右上角的小房子可以回首頁。
- 點自己或同事的人物會打開資訊卡：種的花和名次、走過的路、養的羊、明信片、派羊次數、現在在哪裡、離你多遠，可以直接打招呼或寄明信片，也能切換看其他同事。大地圖的頭像、種花排名也能點。離線同事的詳細數字要等對方下次進遊戲才會出現，之前先顯示「—」。
- 電腦可以用 WASD 或方向鍵走路，注音輸入法、大寫鎖定時也能用。放開後會多走一段的原因有三個：注音或大小寫讓放開的按鍵對不上、先前點過的目的地會接著走、鏡頭往回滑；都修掉了，放開約 0.1 秒停下。切換視窗也會停。

## 2026-12-30 走春牧羊：帶手機出門，真的走路人物就跟著走
- 手機上首頁多一顆「帶手機出門走走」，遊戲裡右邊也有腳印按鈕。拿著手機在路上走，人物會往同一個方向走，停下來人物也停。真的走 1 公尺，遊戲裡走 3 公尺。電腦看不到這個功能。
- 步數看手機晃動，方向看定位；沒開定位就看手機朝向，沒開動作權限就只靠定位。位置只在手機裡計算，不存檔、不上傳。
- 被河或霧擋住時人物會自己繞路，沒走到的距離照樣讓小羊長大。搭車、搖手機、站著不算。
- 網頁在收起手機時不能計步，重新打開會用前後位置補算直線距離（35 公尺以上、平均速度像走路才算）。遊戲被手機關掉就沒辦法補。
- 走路時 40 秒沒碰畫面會變暗省電，點一下回來；走路時畫面更新減半，螢幕不會自動關。

## 2026-12-30 走春牧羊：毛球可以丟掉
- 點右邊的毛球籃子，每種毛球下面有「丟掉」，再按一次「確定丟」才會真的丟 1 顆，連續按可以連續丟同一種。丟了拿不回來，也沒有補償。
- 籃子滿的時候，提示會說可以丟掉不要的。

## 2026-12-30 走春牧羊：散步模式
- 「帶手機出門走走」改名「散步模式」，加了三樣東西。
- 專用畫面：大字顯示這趟距離，下面是步數、時間、今天累計和目標進度，人物和羊群在中間走，其他按鈕收起來。按「遊戲畫面」回到平常的按鈕，再點腳印回來。
- 每日目標：今天走到 500 公尺送年糕 1 份、1 公里送年糕 2 份和毛球 1 顆、3 公里送稀有毛球 1 顆。走到會自動領，每天重新開始。
- 散步紀錄：今天、累積、最遠一天和最近七天長條圖；結束時有這趟的總結。人物資訊卡也有，同事看得到走了多遠，看不到走過哪裡。
- 後台依時間設上限（每秒 2.3 公尺），公尺數灌不進去。

## 2026-12-30 走春牧羊：看得出哪些景點今天拿過明信片
- 走近今天拿過的景點，會顯示灰色的「今天拿過了，明天再來」；拿滿 8 張時顯示「今天的明信片拿滿 8 張了」。以前是按鈕直接不見，看起來像壞掉。
- 點小地圖打開的全島圖，會標出已開放區域的景點：橘點還能拿、綠色打勾是今天拿過了，下面有今天拿了幾張。地圖預設放大到已開放的區域，按「看整座島」可以看全部。

## 2026-12-30 走春牧羊：小島換成台北街道
- 地圖換成縮小版的台北，街道、公園、河和路名來自午餐地圖用的 OpenStreetMap 資料，重新畫成遊戲的風格。起點是復興北路 231 巷的舊址辦公室。大地圖下方有資料來源標示。
- 新畫 8 種街屋（老公寓、騎樓、早餐店、手搖飲、咖啡店、便利商店、辦公大樓、水果行）、8 個景點（辦公室、小巨蛋、松山機場、行天宮、捷運站、夜市、松山文創園區、百貨公司）、8 張明信片和新的首頁。左上角會顯示現在在哪條路。
- 紀錄都保留：綿羊、花盆、毛球、年糕、明信片、種的花、走過的路、排名、已開放的區域。只有站的位置改到辦公室，同事也一樣。以前種的花留在原來的座標，剛好在路上或水裡的不畫出來，數量照算。
- 明信片從 12 張變 20 張，多了集滿 16 張和 20 張的禮物。七個開放區域改成台北的街區，需要的花數不變。
- 羊的出沒地點改成：梅花羊、金桔羊在街上，竹葉羊在公園，雪花羊在便利商店附近，貝殼羊在水邊。

## 2026-12-30 走春牧羊：景點大花
- 每個景點旁邊多一株大花。大家帶羊在景點旁邊走，每踩過一格花就加 1 點花力，全公司一起算；一般景點 1,000 點、小巨蛋這類大景點 2,000 點就會開。已經開滿花的地方也能繼續累積，不會因為沒空地就沒事做。
- 大花開 24 小時，走到的人都能收一顆毛球，毛球種類看開的是哪種花；出過 100 點以上的人多拿年糕 2 份。大景點有機會開出財神羊、舞獅羊的毛球。每人每天最多收 5 朵，花謝了會長下一朵。
- 在旁邊會看到開花的畫面，在別處會收到提示。點左上角的花可以看哪裡開了、離多遠、哪裡快開了；大地圖上開著的景點會直接顯示那朵花。
- 花力由後台照走的路給上限，要登入才算；沒登入也能收開著的大花，但只存在那台裝置。

## 2026-12-30 走春牧羊：街道變簡單，走在路上也會開花
- 雙向道都併成一條路，只分三種寬度：大馬路最寬、一般道路中等、巷弄最窄。太密的巷子只留一部分，弄、匝道、高架不畫，原本斷掉的路口接起來。
- 街上的房子全部拿掉，只留景點建築，路邊和街廓補回原本的花樹、金桔、灌木，毛球和年貨比較好找。原本在便利商店附近的雪白羊毛球改在大馬路旁出現。
- 人物走過的地方也會開花（以前只有羊會），路面也種得起來，沿著街道走會留下一條花路。
- 景點的名字、順序不變，少數往旁邊挪開新的路；明信片、花、羊和其他紀錄都沒有動。
- 街道資料改版要跑 `node tools/build-herd-taipei.mjs`，景點清單固定在 `tools/herd-places.json`。

## 2026-12-30 走春牧羊：人物走在路上，花開在兩旁草地
- 人物只能走在道路上，不能踩進草皮。拖曳或按方向鍵會順著路走，快到路口會自己轉進去；點地面會沿著路走過去。
- 走過的路，兩旁草地會開花，從路邊往裡面長，來回多走花田就越寬；路面保持乾淨。之前種在路面上的花不顯示，數量照算。
- 毛球都在路上、貨物在路邊，景點門口都貼著路，每個景點都走得到、拿得到明信片和大花的禮物。景點因此往旁邊挪了一些，名字、順序和紀錄不變。
- 說明文字（大花進度、景點名稱、要幾份力氣）加上底色並畫在最上層，不會再被花、樹或右邊的按鈕擋住；箭頭遇到文字也會讓開。
- 路窄時羊群會排成兩排跟著走；路南邊不種大樹，不會擋住人。貝殼羊毛球除了水邊，路上偶爾也會出現。

## 2026-12-30 走春牧羊：羊從 8 種增加到 32 種，加上圖鑑和能力值
- 新增 24 種羊（珍奶羊、辣椒羊、捷運羊、錦鯉羊、神木羊、鳳凰羊、金龍羊、月光羊等），每種都有正面、側面、背面和毛球圖。原本養的羊、種下的花和收集紀錄都不變。
- 分四級：常見 10 種、少見 11 種、稀有 7 種、傳說 4 種，撿到的機會約 62%、29%、8%、1%。越稀有長得越慢，搬貨力氣是 1、1、2、3。
- 不同地方撿得到的不一樣：巷子、大馬路、公園、水邊、景點附近；燈籠羊、煙火羊、月光羊只在晚上 8 點到早上 8 點出現。
- 每種羊有五行屬性（木剋土、土剋水、水剋火、火剋金、金剋木）和體力、攻擊、防禦、速度。同一級總強度相同、打法不同；同一種養越多星級越高、能力越強。這些是為之後可能做的對戰準備的，對戰本身還沒做。
- 羊圈多了「圖鑑」分頁，灰色的是還沒養過的，點一種看能力、哪裡撿得到、剋誰怕誰。毛球籃子只列手上有的。
- 羊的圖改成用到才讀，品種變多不會拖慢開啟。
- 平衡用模擬對打檢查：同級互打勝率都在 43%～57%；常見對傳說約 15%，剋屬性時約一半。數值在 `newyear/herd-breeds.js`。

## 2026-12-30 走春牧羊：公園草地可以走進去，道路統一寬度
- 所有道路改成同一個寬度，大馬路不再特別寬，走起來比較順；大馬路仍用偏灰的顏色和中線區分，撿得到的羊不變。
- 公園的草地（顏色較深的那一片）可以走進去，走到哪花就開到哪，適合種一大片花田。馬路旁的一般草地仍然不能走，只會開花。
- 離馬路比較遠的公園加了小路通進去；隔著水或太遠、走不到的幾座公園不再畫出來。地圖上 99 座公園都確認走得到。
- 公園裡也會有毛球，種類以公園出沒的羊為主；公園的樹種得比較鬆，空出來種花。
- 因為路變窄，部分景點往旁邊挪了一點，名字、順序、明信片和大花的紀錄不變。
- 改到走春牧羊的規則或地圖檔時，雲端程式現在會自動跟著部署。

## 2026-12-30 走春牧羊：公園花田、新景點、地圖看得清楚、搬貨和籃子變多
- 大地圖重做：分成景點、花田、大花、貨物、同事五頁，一次只看一種；可以拖、可以放大縮小，擠在一起的先合成一個數字，點一下會放大散開。街道改成直接照地圖資料畫，放大也清楚。點圖示會顯示名字、狀態、往哪走多遠。
- 公園花田：91 座公園（太小的不算）都有自己的花田進度，在公園裡種花、走過花叢都算花力，全公司一起算。到 30%、60%、100% 各有一份禮物，出過 150 點花力的人走進公園就能收；種滿會長出花羊、盛開 7 天，再從頭種下一輪。每天最多收 8 份。
- 新景點 8 處：台北田徑場、建國啤酒廠、國父紀念館、華山文創園區、台北市立美術館、三家巷弄咖啡店。都加在清單最後面，原本景點的紀錄不變。
- 明信片從 20 張增加到 36 張，其中 4 張公園明信片要花田盛開才拿得到；收集禮增加 24、28、32、36 張四級。
- 搬貨從 4 種增加到 10 種，新的有些指定五行屬性，那種屬性的羊力氣加倍。羊養到 20、45 隻可以同時派 4、5 隊。遊戲幣每天上限 400 沒有變。
- 毛球籃子從 10 顆變成 20 顆，羊養到 20、45 隻再變成 30、40 顆；同一種 3 顆可以換 1 顆高一級的，最高換到稀有。
- 新的圖用到才讀，開場讀的圖比以前少。

## 2026-12-30 走春牧羊：籃子和搬貨改成跟著能力升級
- 前一版直接把籃子變大、貨物全開，使用者要的是隨能力擴充，所以改成等級制，起點回到原本的大小。
- 採集能力看累計拔出幾隻小羊：籃子從 10 顆開始，6、15、35、65、105、150 隻各升一級，每級多 5 顆，最多 40 顆；Lv.3 起才能 3 顆換 1 顆高一級的。
- 搬貨能力看累計派羊幾趟：一開始是原本的四種貨、3 隊；5 趟會搬開運盆栽和鞭炮串、15 趟醃菜甕、30 趟年年有魚和 4 隊、55 趟開運銅鑼、90 趟聚寶箱和 5 隊。
- 籃子和推車的面板最上面有等級、進度和下一級會多什麼，還沒解鎖的貨物是灰色；升級當下會跳出畫面。
- 等級用原本就有的紀錄算，已經玩過的人直接有對應的等級。籃子裡超過上限的毛球不會消失，種掉或丟掉到上限以下才能再撿。路上貨物的總數不變，還沒解鎖的位置會換成原本那四種。

## 2026-12-30 走春牧羊：首頁加公告
- 遊戲首頁多一條「公告」，沒看過會有 NEW；點開看圖文內容。玩過的人進首頁會自動跳出一次，看過就不再跳；第一次玩的人和訪客不自動跳，避免和玩法說明、選人物的視窗疊在一起。
- 第一則寫這次新增的內容：公園花田、籃子和搬貨升級、六種新貨物、八個新景點、36 張明信片、大地圖。
- 內容都在 `newyear/herd-news.js`，新的加在最前面、換一個新的 id 就會再出現 NEW。這是遊戲自己的公告，和網站的系統公告分開。

## 2026-12-30 走春牧羊：資訊頁補上返回
- 原本往下捲，右上角的叉叉會跟著捲走，長的頁面找不到出口；從同事名單點進某個人，也只能整個關掉。
- 叉叉改成固定在右上角；人物資訊、同事名單、種花進度、羊圈、圖鑑、明信片、籃子、搬貨隊、散步模式下面固定一顆返回按鈕，寫明會回到哪裡（回首頁、返回遊戲、返回同事名單、返回圖鑑、返回收藏冊、返回地圖）。
- 從哪一頁點進來就回到哪一頁，也會回到剛才捲到的位置。從大地圖點同事看資訊，返回會回到地圖。

## 2026-12-30 走春牧羊：畫面即時更新
- 原本面板打開時內容是固定的：開著籃子撿到毛球，右邊按鈕已經變了，面板還是舊數字；首頁和大地圖打開時完全停住，不會跟雲端更新。
- 現在開著的面板（籃子、羊圈、搬貨隊、明信片、人物資訊、種花進度等）、首頁數字和大地圖都會自己更新。撿到毛球、拿到年糕或明信片、羊變多會馬上變；走路距離、種花數、同事位置約 2 秒跟一次。
- 只改有變的地方，不會跳回最上面；手指按著的時候先不動，放開再補上。
- 首頁和大地圖打開時也會繼續跟雲端更新；手機切到背景時一樣停住，不多耗電。
- 順便修正：打招呼連線失敗時，資訊頁的按鈕會一直灰著。

## 2026-12-30 走春牧羊：撿毛球時提示還差幾隻升級
- 撿到毛球的提示多兩行：這種羊再養幾隻升幾星、再拔幾隻小羊籃子變幾顆。拔出小羊的畫面也有。已經滿級的就不顯示。
- 有提示的時候停留久一點（約 3.4 秒）；跳出拔羊、收禮畫面時提示會先收起來，不蓋到圖。

## 2026-12-30 走春牧羊：商城、派羊面板、每日遊戲幣上限
- 新增商城（遊戲左上角和首頁都能進），用遊戲幣買：年糕 150（每天 3 份）、散步加速鈴 500（每天 1 個，30 分鐘內小羊長大快 1.5 倍）、指定毛球 300／600（每天 1 顆，養過的常見、少見才有）、羊的配件 800／1,200／2,000、花盆 1,000／1,500、祝福明信片四款各 300。
- 配件整群羊都會戴，同事也看得到；買一次永久，可以拿下來。不賣稀有、傳說毛球和能力等級，免得變成比誰的幣多。
- 要按兩次才會扣幣；扣幣和拿到東西同一次寫入，斷線重按不會扣兩次。扣款會記在遊戲幣紀錄裡。
- 派羊搬貨：打開就看得到系統選好的隊伍和「出發」，不用往下滑；想自己挑再按「換羊」，出發按鈕固定在下面。
- 走春牧羊每天能領的遊戲幣從 400 提高到 5,000，和其他小遊戲一樣；所有小遊戲合計每天 5,000 的上限沒有變。每種貨物給多少沒有改。
- 小手機首頁的羊縮小，不擋到標題。

## 2026-12-30 走春牧羊：澆花
- 走過已經開好的花會澆花，那一小塊地有幾朵就加幾朵到自己的花數，一塊最多 10 朵；同一塊地每天算一次，隔天可以再澆。
- 原因：辦公室門口的花已經種了八成多，花又不會謝，晚加入的同事在附近走幾乎加不到花數和排名。
- 只加自己的花數，全公司的總花數照舊只算真的種下的。空地上自己剛種的花，當天回頭走不會再算一次。
- 澆花會看到水滴和「+幾朵」；點左上角的花可以看今天澆花加了多少，玩法說明也有寫。
- 訪客畫面的「沒登入，只存在這台裝置」不會再被商城按鈕擋住。

## 2026-12-30 走春牧羊：省電與存檔修正
- 花開滿的地方每格要畫約一千朵花，走路時的運算量是一般地面的兩倍，而且花會越來越多。改成一排一排畫，模擬手機量到走路 26% → 12%、站著 15% → 9%、開著面板 17% → 7%，外觀不變。
- 開著面板、或放著一分鐘沒碰時，後面的畫面更新放慢；放著兩分鐘沒玩時，少問雲端。碰一下就恢復。
- 修正：存檔還沒回來就切到背景再回來，兩次回應互相干擾，可能弄丟剛做的動作（種、拔、派羊、裝扮）。
- 修正：螢幕轉向或改大小後圖可能變糊；櫻花瓣在站著時飄得比走路時慢。

## 2026-12-30 走春牧羊：地圖擴大到整個台北市區
- 原本只有辦公室周圍約 4.4 公里見方，現在往外接到整個台北市區（士林、北投、萬華、公館、南港、內湖、木柵、天母），山區不包含。街道資料來自 OpenStreetMap。
- 原本的地圖沒有動，種過的花、羊、明信片、公園花田都保留。少數毛球和貨物的位置和之前不同，它們本來每 6 小時就換一批。
- 新增 423 個景點、291 座公園花田；十個地標有新的建築圖和明信片：台北 101、台北車站、故宮、圓山大飯店、中正紀念堂、龍山寺、動物園、摩天輪、北投溫泉、台灣大學。明信片變成 46 張。
- 新區照全公司的花數開放：45 萬市中心、65 萬士林與公館、90 萬萬華與故宮、125 萬南港與文山、170 萬北投。目前 53 萬多朵，市中心這一圈直接開。
- 街道分成 40 塊，走到附近或打開大地圖才讀，每塊約 3～5 KB。大地圖可以縮到看見整個台北，還沒開放的區蓋淡霧。

## 2026-12-30 走春牧羊：籃子滿的提示、傳說毛球光暈、派羊力量最大
- 籃子滿了走到毛球旁邊，會說這種毛球還差幾顆可以換高一級的，以及哪一種現在就能換。之前每撿一顆就提示升級，是誤解需求，已拿掉。
- 傳說毛球在路上有金色光暈，毛球箭頭會優先指它。
- 派羊的自動分配改成力量最大的先派，加到「回來最快」為止（需要力氣的兩倍，再多派不會更快）。原本從力量最小的開始挑。
- 帶出門的羊如果沒有自己挑過，也改成力量大的先帶。

## 2026-12-30 走春牧羊：搭捷運
- 地圖變大後，從辦公室走到北投要十分鐘以上。現在走到捷運站旁邊按「搭捷運」，照五條路線選站，就直接到那一站。
- 免費、不限次數；還有霧的站不能去，搭車不算走路，小羊不會長大。沒登入也能搭。
- 台北車站、小巨蛋、松山機場也是停靠站。每一站會寫旁邊有什麼大景點，還沒開放的站會寫全公司要種到幾朵。
- 大地圖多了「捷運」一頁，方便找最近的站。

## 2026-12-30 走春牧羊：花開 7 天，澆水延長
- 種下的花開 7 天就會謝，空出來的地可以再種。有人走過澆水或補種，那一小塊地就重新算 7 天。
- 剩不到 2 天的花會變枯黃，走過去就能救回來。
- 謝掉的花不扣個人花數，也不扣全公司總數，已開放的街區不會關回去。
- 這次以前種的花沒有記時間，統一從 12 月 30 日晚上 11 點開始算，最早 1 月 6 日晚上 11 點才會謝。

## 2026-12-30 走春牧羊：圖鑑擴充到 108 種，貨物增加到 22 種並標示獎勵
- 圖鑑從 32 種變 108 種，分四頁：到處都有 32 種、地方限定 40 種（到特定景點附近才有）、節氣 24 種（每種約 15 天）、生肖 12 種（每月一種）。節氣和生肖收齊要一整年，錯過的可以從節氣禮盒或跟同事打招呼補回來。原本養的羊都不變。
- 還沒養過的限定羊，毛球會發光、箭頭優先帶路。圖鑑寫出每種羊在哪裡、什麼時候出現。
- 貨物從 10 種變 22 種，新的獎勵有小羊、明信片、加速鈴、花盆長大、地方羊毛球、節氣羊毛球、福袋驚喜。搬貨能力從 6 級加到 9 級（最多 6 隊），採集能力從 7 級加到 11 級（籃子最多 60 顆）。
- 搬貨獎勵直接寫在貨物上面、派羊按鈕、派羊畫面和搬貨隊名單。
- 模擬結果：隨意玩一個月約收集 42～50 種，一年 84～91 種，剩下的要專程去景點找。

## 2026-12-30 走春牧羊：籃子同一種毛球 3 顆疊一格
- 籃子改成算格子，同一種毛球 3 顆佔一格。30 格最多可以放 90 顆，滿級 60 格最多 180 顆。
- 格子都滿了，只要那一種還沒疊滿 3 顆就能繼續撿，箭頭也只帶去撿得下的毛球（傳說和還沒養過的限定羊照樣提示）。
- 籃子畫面寫用了幾格、共幾顆、每一種佔幾格。

## 2026-12-30 走春牧羊、年夜飯搶菜、麻將消消樂換上新配樂
- 走春牧羊第一次有配樂：台北時間 6 點到 18 點放白天那首，其餘時間放夜晚那首，走著走著時間到了會自動換。
- 走春牧羊首頁和遊戲中都多了聲音開關，配樂和音效一起關，設定和年貨大街共用。關掉就不會下載配樂，切到背景或鎖屏會停。
- 年夜飯搶菜、麻將消消樂原本借用別款的曲子，換成自己的。
- 配樂工具 `tools/newyear-bgm.py` 可以指定速度，循環長度只挑整數小節，接回去不會跳拍。

## 2026-12-31 走春牧羊：加入台北現在的天氣，封面有夜晚
- 遊戲跟著台北現在的天氣變：晴天有陽光、多雲和陰天有雲影、起霧、下雨和雷雨會撐傘、颱風天有斜雨和飛葉。左上角和首頁有天氣牌子，寫溫度和天氣，點了有說明。
- 首頁封面從一張變六張：晴天、陰天、雨天、夜晚、雨夜、颱風天，照天氣和日出日落自動換。配樂的白天／夜晚也改成照日出日落（原本固定 6 點和 18 點）。
- 天氣 10 分鐘更新一次，資料來自 Open-Meteo；颱風天看中央氣象署的陸上颱風警報，台北在警戒範圍才算。只送出台北的座標，沒有使用者資料。查不到天氣時照一般晴天顯示。
- 雷雨和颱風天開始散步模式會提醒先不要出門。天氣只是畫面，不影響撿毛球、種花和搬貨。

## 2026-12-31 走春牧羊：平衡調整（開區、等級、星級、遊戲幣）
- 上線第一天全公司就種了七十多萬朵花、開了七區，剩下三區的門檻提高：萬華與故宮 120 萬、南港與文山 300 萬、北投 600 萬。已經開放的不受影響。
- 籃子和搬貨能力各加 4 級，原本的等級門檻不動，沒有人會降級。籃子最多 80 格；搬貨 Lv.10、Lv.12 搬運時間少 10%、20%，Lv.11、Lv.13 能派 7 隊、8 隊。
- 同一種羊從最多五星變成十星（25、40、60、90、130 隻），多養的羊也有用。六到十星每星能力多 1%，滿星不會超過屬性相剋的優勢。
- 送遊戲幣的貨物給多一點：大紅包 50、鞭炮串 150、開運銅鑼 200、招財撲滿 400、聚寶箱 300、七福寶船 600；每天 5,000 的上限不變。

## 2026-12-31 走春牧羊：每日任務、一鍵收貨
- 畫面左邊多了卷軸按鈕「每日任務」：每天三項，從走路、養羊、外出三類各抽一項，全公司同一組，半夜 12 點換新。做完一項會提示，按鈕變成綠色「領獎」。
- 每項送 100 遊戲幣和年糕 1 份；三項都完成再送 300 遊戲幣和一顆少見毛球。每完成 7 天，那天換成稀有毛球，不用連續。遊戲幣算在每天 5,000 的上限裡。
- 點推車時，有兩隊以上回來就有「全部收貨」，一次收完，同樣的獎勵加在一起顯示。
- 沒登入也能做任務，但和搬貨一樣拿不到遊戲幣。

## 2026-12-31 走春牧羊：街道夜景
- 台北日落後，街道會在 30 分鐘內從黃昏慢慢變成夜晚，日出前 30 分鐘再慢慢亮起來。下雨、起霧、颱風的晚上也有對應的夜景。
- 路邊亮起紅燈籠路燈，公園裡是矮燈；景點、大花、毛球、貨物和人物身邊都有光，沒下雨時草地上有螢火蟲。
- 路燈只是佈景，不會擋路，晚上才出現。文字和按鈕不受夜色影響。
- 夜色先畫在很小的一張畫布上再放大，耗電和白天差不多。

## 2026-12-31 走春牧羊：羊群和圖鑑看得更清楚
- 每隻羊改成卡片：外框和上面的色帶是稀有度（常見綠、少見藍、稀有紫、傳說金紅加光暈，色帶也寫字），左上角是屬性，下面寫幾星、養了幾隻。圖鑑、帶出門、派羊用同一種卡片，還沒養過的是灰色剪影加虛線框。
- 帶出門：最上面一排是現在帶著的羊；可以只看傳說、稀有、少見或常見；傳說排最前面，同一級的照隻數排。卡片多了離下一顆星還差幾隻、搬貨力氣、幾隻在搬貨，手機一排從四隻改三隻。點羊的圖能看能力，再返回原本的位置。
- 圖鑑也改成傳說排最前面。單一種羊的頁面加上星級數字、能力加成和出沒類別。
- 小手機上太長的提示會換行，不再超出畫面。只改顯示，羊的能力和存檔都沒變。

## 2026-12-31 走春牧羊：種毛球看得出該種哪一顆
- 種毛球的畫面分成三組：「圖鑑還缺的」種了就多一種羊、「種了就升星」籃子裡的毛球夠升一顆星、「其他毛球」。最值得種的那顆標「推薦」：先補圖鑑，再升星，同一組挑稀有度高的。
- 每顆毛球旁邊直接畫出會長成哪隻羊，寫有幾顆、養了幾隻、幾星、要走多遠；花盆裡正在長的也會算進去，不會重複推薦。
- 籃子也換成同一種卡片，一排三格，換高一級或丟掉之前看得到這種羊還缺不缺。只改顯示，規則沒變。

## 2026-12-31 走春牧羊：帶出門和種毛球畫面簡化
- 帶出門：卡片只留圖、名字、星級、隻數和加減鈕，升星進度改成一條細線；力氣、還差幾隻這些點進去看。帶著的羊改成一排小圓圈，分級標題拿掉（卡片外框和篩選鈕已經看得出來），自動搭配移到最上面。沒帶的羊只顯示加號。
- 種毛球：每張卡片只留圖、名字、升星提示、幾顆和要走多遠，推薦標籤放在卡片上緣。
- 卡片改成細框、淡底色，稀有度寫在右上角，傳說維持金紅外框。圖鑑、籃子、派羊用同一套卡片，一起換。只改顯示。

## 2026-12-31 走春牧羊：補上特效
- 拔羊依稀有度分四種演出：常見是星點、少見多一圈藍光、稀有是紫色背景加蓄力和大字、傳說會先蓄力再閃光、光柱、震動、灑下屬性的東西（木葉子花瓣、火火焰、水水珠、金金幣、土寶石），音效也不同。升星時會跳出星星。
- 地圖上：傳說毛球多一道光柱，稀有毛球有紫色光暈；撿到時依稀有度爆出光點。帶著走的傳說羊腳下有屬性光圈、身邊飄著屬性的東西，稀有羊偶爾閃一下，同事的羊也看得到。加速鈴響著時人物腳邊有金色星點。
- 道具：商城買到的東西都有登場畫面（原本年糕、毛球、加速鈴、祝福明信片只有一行字）；三顆換一顆會轉在一起再變出新的毛球；戴配件、種下去、餵年糕、打招呼都有小爆點。
- 收貨和任務獎勵一項一項跳出來，有遊戲幣會灑金幣；大花和花田灑花瓣；開新區、集滿明信片、升級、走路目標灑彩帶。
- 羊卡片：傳說打開時有一道亮光掃過，單一種羊的頁面後面有轉動的光芒。
- 手機設定「減少動態效果」時不放。特效放完就停，出錯也不會影響遊戲。

## 2026-12-31 椅戰到底：6 張椅子全面改版
- 以前 6 張椅子只差在顏色，現在各有造型：標準辦公椅（圓潤軟墊、金屬腳）、主管皮椅（高背分格皮墊、金色扶手）、電競賽車椅（桶形椅背加肩翼）、茶水間沙發椅（圓扶手單人沙發、木腳）、人體工學網椅（白框透空網背加頭枕）、工程師高腳椅（踏腳圈、黃黑警示條、工具袋）。都有黑色外框，和人物同風格。
- 選單和椅子工坊的色塊換成椅子縮圖。椅子的能力、價格、解鎖職級都沒變，暴走辦公椅怪物也沒改。
- 做法：模型用 Sculta 腳本產生（`fps/tps/chairs-src/`），`tools/build-chairs.mjs` 合併零件並加外框；遊戲只下載用到的那張（約 270～480 KB），下載失敗會退回舊的簡單椅子。說明在 `fps/README.md`「椅子模型」。

## 2026-12-31 走春牧羊：特效全部重做
- 彩帶、星點、金幣雨、轉動的條紋光芒全部拿掉，換成 Higgsfield 做的逐格動畫，一共 15 段：傳說登場、稀有魔法陣、木火土金水、道具登場、升星、三換一、升級、花開、打擊光、傳說毛球光柱、腳下光環。
- 拔羊的節奏是蓄力、爆發、餘韻：羊先以白色剪影出現再顯色，傳說的「傳說」大字改成金屬質感。
- 地圖上傳說羊腳下是依屬性換色的能量環，前半圈會蓋在羊前面；加速鈴響著時人物腳下也有。
- 特效圖共約 3 MB，要用到才下載。耗電和前一版差不多。
- 影片原檔在 Higgsfield 帳號裡，轉檔程式是 `tools/herd-fx-sheets.py`。

## 2026-12-31 走春牧羊：音效重做，配合新特效
- 使用者要求音效跟著新特效一起重做。原本是程式即時合成的簡單音調，很多場合共用同一聲；改成 22 個專屬音效：傳說和稀有登場（各加一小段國樂樂句）、五種屬性、打擊、花盆晃動、羊跳出來、道具收貨、升星、三換一、升級、花開、撿毛球（一般、傳說）、種下、餵年糕、打招呼。用 Higgsfield 生成，花 95.3 點；使用者在試聽頁逐項選過（道具收貨、打招呼用 B 版，其他用 A 版）。
- 新檔 `newyear/herd-sfx.js`、`newyear/sfx/`（約 620 KB）、`tools/herd-sfx-cut.py`（修剪、去低頻、統一音量、轉檔）。每個聲音的爆發點對準畫面爆開的那一格；關掉登場畫面時聲音跟著收掉；聲音關著時不下載。
- `music.js` 多一個 `duck()`：重要音效響起時配樂先壓低再慢慢回來。其他小遊戲的音效、羊叫聲和按鈕聲不變。

## 2026-12-31 走春牧羊：手機版面跑版修正
- 使用者用 iPhone 截圖回報跑版。修正：卡片固定三欄（原本大手機變四欄，綠色標籤超出卡片、顆數和公尺折成兩行）、加減按鈕在 iPhone 被拉成橢圓、關閉鈕和標題沒對齊、五個花盆在窄手機左右被切掉、面板打開時壓住一半的天氣和功能按鈕（改成先收起來）。
- 圖片下載失敗會自動再試兩次，不再留下破圖。用 360、440 寬截圖檢查。
- 介面質感微調（`herd.html` 樣式最後一段）：使用者看過 ChatGPT 生的三個改版方向，全部不採用，也不要大改。版面和配色照舊，只把漸層、發光、粗金框換成純色和細線，關閉鈕改成淺色，紅色只留給主要按鈕，綠色只留給領取和完成，圓角與字級統一。

## 2026-12-31 走春牧羊：地上的毛球移除特效
- 使用者反映地上的毛球加了特效後看不清楚是哪一種羊。拿掉傳說毛球的金色光柱與光環、稀有毛球的紫色光環、所有毛球的白色擴散圈，夜裡的橘色光暈也拿掉，只留下照亮毛球的燈光。
- 撿到那一刻的特效、音效照舊；傳說羊和沒養過的限定羊仍由箭頭優先帶路，玩法說明的文字一併改成這樣。用不到的光柱圖（`fx/beam.webp`）刪除。
- 毛球改畫在旁邊的花和樹前面，不會被花叢蓋住。

## 2026-12-31 走春牧羊：公共頻道、私人訊息、走馬燈
- 畫面最上面多一條走馬燈，平常停在最近一則，有新消息就從右邊跑過去：公共頻道的訊息、誰上線了、誰得到傳說毛球或養出傳說羊、搬回七福寶船或聚寶箱、圖鑑收集到第幾種、新區開放、大花和花田盛開。重要的消息底色變金色。
- 點走馬燈打開訊息視窗，分「公共頻道」和「私人訊息」。私人訊息有未讀數字；點同事的人物資訊也能直接「傳訊息」。一則最多 60 字；公共留 7 天，私人留 30 天，只有兩個人看得到。沒登入的人看不到也不能傳。
- 上線半小時內只算一次，15 秒內最多傳 5 則；斷線重按不會變兩則。打字時人物不會走動，注音選字按 Enter 不會送出，iPhone 鍵盤打開時視窗會縮到鍵盤上面。
- 訊息只存在後端（DO storage），不進資料庫快照和 Git。
- 面板左右兩側加上細的金屬邊（使用者覺得單調）。

## 2026-12-31 走春牧羊：升星計算把花盆裡的羊算進去
- 「再幾隻升幾星」有的畫面算了花盆裡正在長的、有的沒算，數字對不起來。現在種毛球、毛球籃子、拔羊、商城挑毛球、羊的詳細頁都用同一個算法（養著的＋花盆裡的），並標出「花盆裡有幾顆」。

## 2026-12-31 走春牧羊：外框分顏色、帶出門改成羊群列表
- 種毛球、毛球籃子、商城挑毛球、圖鑑、羊的詳細頁的卡片，外框和底色都用稀有度的顏色：綠是常見、藍是少見、紫是稀有、紅是傳說。
- 「帶出門」從卡片改成列表，一列一種羊，直接看到星級、養了幾隻、體力、攻擊、防禦、速度和搬貨力氣。
- 可以篩選稀有度、屬性、幾星以上，也可以照稀有度、星級、數量、能力總和、單項能力、力氣排序（多到少），正在比的數字會變紅。
- 已經帶出門的羊群固定在列表上方，往下捲也看得到。

## 2026-12-31 所有小遊戲：手機切換分頁或 App 時的電子音
- 原因：切走時共用省電模組把聲音引擎直接凍住，沒播完的音效和配樂尾巴留在裡面，切回來那一瞬間才放出來，聽起來像一聲電子音。錄下實際輸出：回來的 0.3 秒內有接近滿音量的殘音。
- 修正在 `assets/game-power.js`（?v=2）：每個聲音引擎的出口多一道總音量閘門。切走先用 0.04 秒收小再停；切回來先靜音 0.35 秒把殘音放掉，再用 0.35 秒放大。離開頁面、來電中斷也一樣處理。
- 之後的小遊戲照常接 `ctx.destination` 就會經過閘門，不用另外處理。

## 2026-12-31 走春牧羊：立體金屬框、走馬燈變淡、按鈕可以收合
- 面板外框和圓形按鈕、小地圖改用 ChatGPT 生成的立體金屬框，取代原本用漸層畫的左右金邊。第一版 9px 太粗，改成 5px 細管。
- 走馬燈改成半透明白底，重要消息不再換成金底，只換字色。
- 小地圖旁邊多一個箭頭，按了會收起商城、任務、天氣、說明、首頁、聲音和右側整排按鈕，再按展開；下次打開會記得。收起時有東西可以收，箭頭上會有紅點。

## 2026-12-31 走春牧羊：金屬框提亮、花朵數量整顆當進度條
- 金屬框的暗部提亮，粗細不變。
- 左上角種花數量下方的細進度條拿掉，改成整顆底色從左邊填滿，代表離下一個新區還差多少。

## 2026-12-31 走春牧羊：按鈕加漸層
- 紅、綠、橘、粉、藍和白色按鈕都改成上亮下深的漸層，上緣一條細亮邊；不能按的按鈕維持灰色。顏色集中在 `herd.html` 的 `--gr／--gg／--go／--gp／--gb／--gw`。

## 2026-12-31 走春牧羊：字體改用蘋果黑體
- 介面和地圖上的文字都以蘋果黑體（蘋方 PingFang TC）為第一順位。iPhone、iPad、Mac 有內建；Windows 和 Android 沒有這個字體，也不能放到網站上給人下載，會改用思源黑體或微軟正黑體。

## 2026-12-31 走春牧羊：版面整理，標題與重點按鈕改特粗
- 遊戲畫面只留走馬燈、地點、種花數量、地圖、毛球籃子、搬貨和「設定」。羊群、每日任務、商城、明信片、散步模式、聲音、玩法說明、天氣、回首頁都收進設定面板；有任務可以領獎時設定鈕會亮紅點。之前小地圖旁的收合箭頭拿掉了。
- 下面一整排花盆收成右下角一顆，會寫「可拔幾隻／空幾盆／還要走幾公尺」，點了展開、可再收起，會記得。剛開始玩、還沒拔出 4 隻羊的人維持展開。
- 玩法說明和提示裡「點左邊、點右邊」的文字都改成新的位置。
- 標題和重點按鈕改用特粗黑體（思源黑體 Black，裁成 930 個字、166 KB，`tools/herd-title-font.py`），因為蘋方最粗只到中粗。
- 設定、種花數量、聲音、玩法說明、回首頁的圖示改用 ChatGPT 畫的立體圖，不再是線條圖。

## 2026-12-31 小遊戲：切換分頁或 App 時的爆音再修一次
- 原因：之前切走時先下「收小」的指令、0.09 秒後才停聲音，但手機一切走就可能立刻凍結網頁，聲音會在還很大聲時被硬切；回來時又馬上啟動，剛好碰到手機在重接喇叭。
- 改法（`assets/game-power.js`，全部小遊戲與元宇宙共用）：切走、換頁時在同一個動作裡收小並等 0.07 秒收完才停；回來先等 0.4 秒再啟動，靜音一小段後慢慢放大。所以回到遊戲約 1 秒後才會聽到聲音，是刻意的。
- 電腦上錄波形比較：舊版會錄到全音量被切斷，新版 6 次都是 0。還沒在 iPhone 實機確認。

## 2026-12-31 走春牧羊：羊群按鈕拿回畫面，右側四顆縮小
- 羊群從設定面板拿出來，放在籃子和搬貨之間；籃子、羊群、搬貨、設定四顆縮小三分之一（直徑 62 變 41），可點的範圍另外補大，不會難按。
- 每日任務當天還沒全部領完時，會出現在左側，大小跟右側四顆一樣，可以領獎時寫「領獎」；全部領完就收起來，設定裡仍找得到。設定鈕上的紅點因此拿掉。

## 2026-12-31 小遊戲：新人進來玩，大家看得到
- 使用者發現有新人玩翻身記，首頁大廳的排名卻沒有他。原因：完成第一張訂單後才會送成績，剛進來的人不會被列出；送成績被退時（登入過期、名字對不上）自己的畫面仍顯示有名次，看不出沒上榜。
- 翻身記：登入後一進遊戲就列入排名（第 1 關），也能被參觀。已經有雲端存檔但沒有成績的人，後端用存檔推算後直接列出，不用等他再開遊戲。成績被退時首頁會寫「你的成績還沒上榜，請回網站重新登入再進來」。沒登入的訪客、設定表標「隱藏人物」的人照舊不列。
- 頭頭是道：以前這台裝置沒開過元宇宙，就不認得新做好角色的同事，排名和雙人名單只顯示透明人。改成首頁出來後在背景讀最新人物清單，有新人就補上大頭。
- 丟鼠大賽、辦公室對決、大顆足球賽：沒有角色的新人會變成 Machi，改成透明人；足球賽的新角色要等雲端清單，清單到了再認一次。
- 檢查過不用改的：走春牧羊與年貨大街、辦公椅甩尾王、椅戰到底、廢紙投籃、截稿倒數、遠征隊（名單直接讀雲端，或用登入名字記分）。這些排行榜要玩完一局有成績才會上榜。

## 2026-12-31 自拍：坐飛行香檳、熱氣球時鏡頭跟著臉
- 原本自拍鏡頭只對準地面高度、方向也固定，坐騎飛高或轉彎就拍不到臉。
- 改成跟著人物的高度與坐騎方向移動，人物一直在取景框中間；雪橇、羊等坐騎一樣適用。

## 2026-12-31 走春牧羊：收貨提示動態、不能按時搖頭
- 羊搬完貨回來時，右側推車會跳動、往外擴金色光圈，並提示「羊搬回來了，點推車收貨」；貨運頁的收貨按鈕也會輕輕跳動。左側每日任務可以領獎時用同一套動態。
- 按到不能按的按鈕（灰色的、還沒開放的花盆、隊伍滿了、花盆還沒長好等）會快速左右搖頭 0.34 秒。滑動捲頁不會誤觸；手機設定「減少動態效果」時不播。

## 2026-12-31 頭頭是道：離職同仁下架、新同事自動有大頭
- 使用者回報新同事來不及做頭像、離職的還留著。補上蔡宜君的絨毛玩偶頭像（Higgsfield 生成）。
- 之後的新同事只要做好人物，遊戲會自動從造型圖剪出大頭來用，不必等人工製作玩偶圖。
- 離職名單改成跟元宇宙管理者工具的「離職人員」連動，設定後就從轉蛋、盤面、收藏、主角、排名下架。目前是邱品豪。
- 收集過離職同仁的玩家，每 1 級技能補 1 張轉蛋券（只補一次）；主角是他的會換回自己。存檔紀錄保留，取消離職就復原。

## 2026-12-31 走春牧羊：左右圓形按鈕加大
- 右側四顆和左側每日任務從直徑 41 加大 0.5 倍成 62，圖示和數字牌等比放大。大小集中在 `herd.html` 的 `--rb`，之後要調只改這個數字。高度 640 以下的矮螢幕用 50，才不會壓到「收起」。

## 2026-12-31 走春牧羊：上方訊息列有內容才出現
- 最上面的訊息列平常收起來；有新消息（上線、傳說道具、公共訊息等）才滑出來跑一遍，跑完自動收起。有沒看的私人訊息會留著提醒，看完就消失。那一條的位置固定空著，下面的按鈕不會跟著跳動。
- 設定面板新增「訊息」，隨時可以打開公共頻道和私人訊息，有未讀會顯示數量。圖示是 ChatGPT 畫的對話泡泡，訊息列上的小圖示也一起換。

## 2026-12-31 小遊戲：排行與遊戲幣自動更新
- 使用者回報遊戲紀錄要重新整理才會更新。頭頭是道、辦公椅甩尾王停在首頁，或翻身記停在大廳時，排行每 60 秒更新一次，切回分頁也會馬上更新。名單沒有變動時不重畫，畫面不會閃。
- 頭頭是道、甩尾王、椅戰到底切回分頁時，會更新在別款遊戲賺到或花掉的遊戲幣；甩尾王也會接上別台裝置的進度。
- 正在玩或分頁在背景時不讀取。只改前端，後端沒有變動。

## 2026-12-31 走春牧羊：導航包月
- 設定面板新增「導航」，每 30 天 5,000 遊戲幣，按兩次才扣。使用者要求：隨時可以停止扣款；到期時遊戲幣不夠就停用，也停止扣款，不會欠款，之後要自己再啟用。
- 小地圖點景點、大花、捷運站可以「加入路線」，最多 10 站，能調順序、移除。開始後地上出現發亮的指引線，人物沿著馬路自己走，到站停 4 秒（來得及拿明信片）再往下一站，小地圖和大地圖也畫得到路線。
- 左下角的控制列可以暫停、繼續、停止。想自己走就直接拖畫面或按鍵盤，放開後接回路線。
- 關掉遊戲或收起畫面時人物會繼續走，最多 12 小時；回來時告訴玩家走了多遠、經過哪裡。離線走的路讓小羊長大，距離由雲端照時間設上限。
- 圖示由 ChatGPT 生成。新檔案 `herd-nav.js`（找路）、`herd-guide.js`（自動走和指引線）、`herd-nav-test.mjs`。

## 2026-12-31 走春牧羊：首頁公告更新
- 使用者要求把今天的新功能整理成一份公告，介面和小調整不列。首頁公告新增一則：導航包月、公共頻道和私人訊息、每日任務、一鍵收貨、星級和能力加級、台北天氣和夜景。玩過的人下次進首頁會自動看到一次。
- 只發在遊戲首頁，沒有發全公司的系統公告。

## 2026-12-31 走春牧羊：離線導航也會種花、撿毛球
- 使用者要求離線時也要能種花和撿毛球。人物離線走過的路，由雲端照平常走路的規則補算：兩旁種花、替開著的花澆水、撿走路過的毛球（籃子滿了就不撿）。
- 回來時出現「歡迎回來」收穫卡：走了多遠、經過哪裡、幾朵花、哪些毛球、有幾顆因為籃子滿了沒撿到。走不到 100 公尺只跳一行提示。
- 種的花算進個人和全公司花數，同事也看得到。離線時間最多 12 小時，斷線重送不會多算。景點大花、公園花田仍要在線上才有。
- 新檔案 `newyear/herd-trek.js`，由 Worker 使用；一次讀寫超過 128 區花地時會分批。

## 2026-12-31 走春牧羊：離線導航也拿明信片、搬貨，可以指定只拿哪些
- 使用者要求離線時也能拿明信片與搬貨，並能設定只拿傳說、只搬某種類型的貨、明信片只收沒拿過的。
- 離線走過景點就拿明信片（每天 8 張上限），走過貨物就派羊去搬。隊伍滿了，先回來的會自動收貨再出發；最後還在路上或還沒收的，回來自己收。
- 導航頁多了「離線時幫我拿」：毛球選最低稀有度（可以只撿傳說），明信片選都拿、只拿沒拿過的、不拿，貨物可以選好幾類（傳說級、遊戲幣、毛球、年糕、明信片、小羊、加速長大）或不搬。
- 收穫卡加上明信片幾張、搬貨幾趟、收了幾份貨和得到多少遊戲幣。

## 2026-12-31 走春牧羊：修正導航人物卡住
- 原因：公園和建築旁有很窄、不能走的縫，算路線時只查每一格的頭尾，路線直接跨過縫，人物卻走不過去；重算三次還是同一條路，導航就自己暫停。例如台北流行音樂中心南、北基地。
- 修正：算路線時中間每一小步都檢查；到不了門口的景點就走到旁邊的馬路上。另加保險：重算過還是走不動，會直接跨到路線的下一個轉折點，不會停在原地。
- 用同一套走路程式模擬 1,032 段路：修正前 9 段會卡住，修正後 0 段。仰德大道花市的馬路要等下一區開放才接得上，導航會先跳過。

## 2026-12-31 走春牧羊：導航包月改成包一天，10,000 遊戲幣
- 使用者覺得包月（30 天 5,000）太划算，改為一天 10,000 遊戲幣，買了可以用 24 小時。
- 改成只扣一次、到期就停，不會自動續訂；還沒到期可以再加一天。斷線重按不會多扣；還開著舊畫面的人不會被扣新價錢，會提示重新整理。
- 已經付過包月的人可以用到原本的到期日，之後不會自動扣款。

## 2026-12-31 走春牧羊：導航一日券統一晚上 12:00 到期，每週最多買 3 張
- 使用者要求結算時間統一在晚上 12:00，一個禮拜限購 3 張。
- 一日券不管幾點買，都用到當天晚上 12:00（台北時間）；還沒到期再加一天，就往後到隔天晚上 12:00。購買畫面會寫明用到什麼時候、還剩多久。
- 每週從週一算到週日，照購買時間計算，最多 3 張，買完要等下週一。
- 先前買的 24 小時券和包月用到原本的時間，不算進這週的 3 張；之後再加一天會對齊到晚上 12:00。

## 2026-12-31 走春牧羊：開著遊戲導航時，也照設定撿毛球
- 「只撿稀有以上、只撿傳說」原本只套用在關掉遊戲後的導航，開著遊戲讓人物自己走時仍會撿少見的。現在兩種都照設定；自己帶路時全部都撿。
- 設定標題改成「導航時幫我拿」。

## 2026-12-31 小遊戲：切換網頁回來時的電子爆音，第三次修正
- 原因：切回來時聲音引擎還沒醒，這段時間觸發的音效（撿毛球、歡迎回來的畫面）改用電子合成音代替，還會積在引擎裡，約 0.8 秒後一次放出來。錄波形有錄到，音量接近平常。前兩次修的是切走時的雜音，沒處理到這裡。
- 修正（`assets/game-power.js` ?v=4、`newyear/sound.js`）：切走期間和剛回來約 1 秒內，觸發的音效直接不播。手機打開分頁列時，網頁一失去焦點就先收小聲音。
- 所有載入這個模組的小遊戲和元宇宙都一起套用。

## 2026-12-31 小遊戲：切換網頁的爆音，改用手機實測找原因
- 第三次修正後，使用者的手機仍有爆音；電腦錄音已經沒有，推測是手機系統切換聲音時造成的，電腦重現不了。
- 新增沒有入口的測試頁 `newyear/sound-test.html`，在手機上比較五種做法（現在的、關掉重建、系統播放器、完全不出聲、宣告播放類聲音），並記錄切換當下的動作順序。找到做法、修好後刪除。

## 2026-12-31 走春牧羊：取消類的按鈕改灰階
- 商店的「拿下來」「換回原本」原本是紅底深紅字，看不清楚，又和購買按鈕同色。改成灰底深灰字；導航的「停止」「停止並清掉」也一樣。

## 2026-12-31 小遊戲：依手機實測結果修正切換爆音
- 使用者用測試頁在手機實測：現在的切換方式（A）、系統播放器（C）、宣告播放類聲音（E）都沒有怪聲；切走就關掉聲音引擎、回來重建（B）切走和切回來都有。表示「先收音、再原地暫停」是對的，硬切和重建會有爆音。
- 走春牧羊和年貨大街：切換時不再停掉配樂重新起播，改成跟 A 一樣原地暫停。
- `assets/game-power.js`（?v=5）：切走時改成先收音再停播放器，翻身記這類用播放器放配樂的遊戲原本順序相反，會硬切。
- 之前就開著、沒有重新整理的遊戲分頁仍是舊版，切換時還是會有爆音，要關掉重開。

## 2026-12-31 走春牧羊：滑開網頁時一聲「嗯」的電子音
- 使用者指出只有走春牧羊會這樣，其他遊戲沒有。比對後，頭頭是道、翻身記和手機實測沒問題的測試頁都是把聲音直接送出，只有走春牧羊（和共用音效的年貨大街）多接了殘響和自動壓音量的即時運算。
- 推測手機滑開網頁時系統把網頁降速，這些運算來不及，喇叭重複播放最後一小段而變成「嗯」。電腦上無法重現，要以手機實測為準。
- 拿掉殘響和壓縮器，音效改用固定音量。之後的小遊戲也不要接這兩種。

## 2026-12-31 走春牧羊：滑開網頁的「嗯」聲沒有解決，先不修
- 拿掉殘響和壓縮器之後，使用者的手機上還是有「嗯」聲，所以上一段推測的原因不成立（或不是唯一原因）。使用者決定不再修，除非主動提起，不要再動。
- 已試過仍無效：切走前先收音、配樂原地暫停、回來先靜音再漸入、拿掉殘響和壓縮器。電腦上重現不了。還沒試過：在遊戲裡關掉聲音後再滑開，看是否還有。
- 手機測試頁 `newyear/sound-test.html` 已刪除，需要時可從 Git 歷史找回。

## 2026-12-31　首頁跨年煙火大秀
- 台北 2027/1/1 00:00～24:00，首頁上方整片連續放煙火，會蓋過中間文字但不擋點擊；時間到自動開始，不必重新整理。
- `site.js` 的 `fireworkShow`／`syncFinale`；切到背景暫停，系統「減少動態效果」開啟時不放。網址加 `?fireworks=1` 可提前試看。

## 2026-12-31　跨年煙火字
- 首頁跨年煙火裡輪流炸出「2027」「HAPPY NEW YEAR」「新年快樂」煙火字（`fireworkShow` 的 `WORDS`）。

## 2026-12-31　跨年煙火字改成左右錯落
- 煙火字不再固定排在中央：左右兩側輪流炸開，大小、高低、傾斜隨機，同時最多 3 組（手機 2 組）。

## 2026-12-31　跨年煙火字縮小、不蓋中間內容
- 煙火字縮小並限制在首頁左右兩側；手機沒有側欄，改放在左右上角。

## 2026-12-31　跨年煙火粒子調細
- 火花、升空彈、爆開閃光與煙火字的點都縮小，火花數量增加。

## 2026-12-31　首頁跨年倒數改為時、分、秒、毫秒
- 翻牌拿掉「天」，天數併入「時」（1 天 2 小時顯示 26 時）；最後一格新增「毫秒」，持續翻動。
- 毫秒牌約每 0.13 秒翻一張；倒數不在畫面上、分頁在背景或已跨年時不快速翻，省電。系統開啟「減少動態效果」時只換數字、不翻牌。

## 2026-12-31　首頁跨年倒數的毫秒改為兩位數、翻得更快
- 毫秒牌只顯示前兩位（00～99），和時、分、秒一致；翻牌從每 0.13 秒一張加快為每 0.07 秒一張。

## 2026-12-31 頭頭是道：24 位大頭全部重畫
- 原因：很多角色臉長得太像，在盤面上分不出來。
- 依每位的特徵（髮色、髮型、招牌配件）加上個人招式主題，用 ChatGPT 重新生成立體玩偶大頭，每位表情與輪廓都不同。放在 `heads/plush/<名字>.webp`（最長邊 320，透明底），網址版本改 `v=3`。邱品豪（已離職）與透明人沿用舊圖。
- 招式與動畫的改版計畫在 `heads/SKILLS-V2.md`。

## 2027-01-01 頭頭是道：24 位招式全部重做
- 原因：很多招式太相像（都是消一圈、消一批）。現在每位都有自己的玩法與畫面：蓋印章、拉霸、畫筆、掃描線、倒帶重開機、結冰碎裂、吹泡泡、喊集合、紅線通電、節奏遊戲、狂點吹大、畫軌道開火車、單車閃三角錐、倒茶、左右連打變火球、等化器高歌、便利貼蝴蝶、影印、反彈飛鏢、種花、三連貓掌、伸長身體、貪食蛇、合體成雲。
- 新檔 `heads/acts.js`；放招開場依角色換配色與登場動作；消除碎片、音效也各自不同；一般連線改成依序爆開；Fever 盤面外框有跑馬燈泡。
- 修正：加時間的招式一局最多 +18 秒，碎冰不再集氣（原本手很快時一局可以不結束）；暫停時招式不會偷跑。
- 以機器人測過 24 位的平均分數並調整強弱；工具 `heads/tools/balance.mjs`。

## 2027-01-01 頭頭是道：盤面光影加強
- Machi 反映光影特效要更有遊戲感。新增 `heads/fx.js`＋`heads/fx/hit.webp`（和走春牧羊共用的 24 格衝擊光動畫），開局先染成各角色的顏色，之後每格只貼一小塊圖。
- 連線：改成角色顏色的能量束，越連越粗，7 顆以上會放電；顏色光照在大頭背後，不蓋住臉；其他頭隨連線長度變暗。
- 消除：每顆有自己顏色的衝擊光與拖尾碎片，依序爆到最後一顆才是最大的一下；7 顆以上盤面先壓暗再打亮，10 顆以上多一層金光。全白閃光調弱。
- 打怪：光彈改成有尾巴的彗星，飛到了怪物才被打亮並出現衝擊光；打倒怪物與泡泡爆開也換成逐格光。大頭的旋轉光芒改成呼吸金光＋兩道能量弧。
- 省電：沒有用 shadowBlur 或整面混色，實測每格繪製平均約 0.4 毫秒，和改之前相同（電腦模擬手機尺寸，未實測真機）。分數與規則沒有改。

## 2027-01-01 頭頭是道：24 位放招開場改用專屬逐格特效
- 每位一支 Magnific（Kling 2.5，1080p 5 秒，每支 325 點）做的黑底特效影片，例如 Machi 印泥噴濺、廖秦葦冰晶、謝榕奶茶、蔡宜君花圈。用 `heads/tools/pack-cutin.py` 去背轉成 28 格透明圖 `heads/fx/cut/角色.webp`（每張約 0.3～0.9 MB），開局只載入自己主角那張；還沒載好就用原本的開場。
- 影片只有特效，大頭的動作仍由程式做，臉不會走樣。特效分前後兩層，`main.js` 的 `FRONT` 決定下緣從哪個高度開始畫在大頭前面。
- 開場由 1 秒改成 1.25 秒，放招延後 0.25 秒；倒數時間照樣暫停，連擊的時限也補回 0.25 秒，不會因此斷掉。

## 2027-01-01 頭頭是道：COMBO、金幣回饋與消除動態
- Machi 反映少了 TSUM TSUM 的連擊感與金幣回饋，消除時頭像也要有動態。
- COMBO：右上角數字越疊越大、分 5 種顏色，下面多一條「還剩多久會斷」的倒數；每 10 連擊跳出大字、金光與音效；每次連擊音階往上。
- 消除：一顆顆報數（1、2、3…）、音一路往上，最後才跳出分數；大頭會先壓扁、彈起、鼓起來再爆開，旁邊的頭被震得抖一下。
- 金幣：每次賺到就從消掉的地方飛出 3～8 枚進錢包，飛到了數字才跳。局中顯示改成從 0 累積（以前 5 萬分以前都停在 50 不動）；結算算法沒改，仍是每 1,000 分 1 枚、保底 50、上限 400。
- 順手修：局內錢包和首頁錢包用了同一個 id，局內的金幣一直沒有跳動效果；「超讚！」字卡偏左被切到。
- 分數與規則沒有改；繪製平均約 0.6 毫秒（電腦模擬手機尺寸，未實測真機）。

## 2027-01-01 頭頭是道：連線拖回來可以再接、Machi 招式畫面重做
- 連線：以前只有頭尾兩端能再加長，手指拖回中間時旁邊有同一種頭也接不上。改成連線上任何一顆都能接出去，畫線會分岔；滑回連線上一樣不會取消。用同一個手勢比較：舊版連到 4 顆、新版 6 顆。
- Machi「拍板定案」：拿掉程式畫的木頭章與平面「准」字，改成大頭自己砸進印泥（用開場那張逐格圖），印泥水滴甩到同一種頭身後炸開，再依序引爆。消除範圍、分數與暈怪沒有改，演出約多 0.3～0.8 秒（這段時間倒數本來就暫停）。
- `game.castArt()` 可以拿到主角的開場逐格圖，其他角色的招式之後也能用 `acts.js` 的 `castFrame` 畫在盤面上。

## 2027-01-01 頭頭是道：按鈕與分數頁重做、FEVER 對位、音效調整、洗牌合併
- 按鈕（新檔 `heads/ui.css`，疊在 `style.css` 後面）：維持立體胖圓，拿掉白色反光塊與粗白框；分主次：主行動黃橘、正向綠、次要白／深綠、放棄珊瑚色；分頁改成凹槽軌道＋浮起膠囊；關閉鈕改中性色。由 Codex 設計，審查後修正關卡卡片、小手機與厚度。
- 分數頁改成整頁：主角大頭＋緞帶標題、最大字分數、怪物資訊、四格數據、遊戲幣、經驗條，按鈕固定在底部。計分、遊戲幣、排行邏輯沒動。
- FEVER：盤面 `#board` 的 `fever` 狀態與計量條 `.fever` 同名，外框被套上 99px 圓角而切到大頭，已分開；技能頭像偏 3px 改置中，「按我！」不再遮臉。
- 音效：最後 10 秒的 110Hz 低音改成清脆滴答，警告聲與蓋章降音量，消除／連擊／金幣統一到同一個音階避免走音。
- 「搖一搖」與「洗牌」功能重疊，合併成一顆「洗牌」（彈開＋換位置，冷卻 1.5 秒、不限次數）。
- 結算標題的緞帶不好看，改成立體胖字逐字彈出：過關與下班暖黃、時間到珊瑚紅。
- 暫停選單「休息一下」的按鈕改回原本的立體呈現（亮面反光、淺色厚邊、深色底唇），只保留新配色。

## 2027-01-01 頭頭是道：結束畫面與 FEVER 改用 ChatGPT 生圖
- 結束畫面與 FEVER 的零件（標題字、卡片、分數底板、按鈕、金幣、橫幅、燈泡框）改用 ChatGPT 生的圖 `heads/ui/*.webp`，由 `heads/tools/pack-ui.py` 去背切圖；程式只疊分數、秒數與大頭。原則：細緻可愛、留白多，只用米白／深綠／暖黃，珊瑚色只給 FEVER 重點。
- 結束畫面只有分數與遊戲幣有底板，其餘是卡片上的文字；怪物列由紫色改深綠。
- FEVER：盤面上方固定顯示「分數 ×3」、剩餘秒數與倒數條；平常計量條顯示百分比；拿掉彩虹光。修正倒數條被樣式鎖成全滿、`.fever` 樣式名稱同時套到盤面與計量條（計量條改用 `#feverBar`）。

## 2027-01-01 頭頭是道：全部畫面換成同一套毛氈風格、FEVER 加搖晃
- 首頁、選關、暫停與其他視窗（開局道具、收藏、轉蛋、每日任務、設定、更新說明）改用同一套 ChatGPT 生的米白毛氈零件；綠色由墨綠改回明亮翠綠（`tools/pack-ui.py` 的 `bright()` 會調整舊零件）。
- FEVER：背景變亮黃、橫幅加大並左右搖晃、FEVER 字搖擺縮放、燈泡閃爍，進場大字快速抖動；盤面不搖，不影響連線。只動 transform／opacity，系統開「減少動態效果」時不動。
- 後續：FEVER 的亮黃背景影響視覺，拿掉，底色與平常遊戲中相同；搖晃橫幅與燈泡保留。
- 後續：深色模式的底色原本接近黑，調亮成中間綠（`#1f6146`），視窗後面的遮罩也放淡。這是頭頭是道自己的深色底，其他小遊戲不變。

## 2027-01-01 頭頭是道：按鈕改亮面果凍、面板改亮白、每日任務重做
- 使用者反映：圓角被壓扁、米白髒、每日任務還是舊的、叉叉跑到視窗外、按鈕不想點。
- 按鈕改用 ChatGPT 設計稿切出的亮面零件（`heads/tools/pack-mock.py` → `ui/k-*.webp`），只延伸中段，兩端固定正圓（`--h` 控制高度）；停用整張拉伸的毛氈底圖並刪除。
- 視窗與卡片改乾淨亮白＋翠綠邊；叉叉改珊瑚色圓鈕、收進視窗內右上角；主按鈕加大並輕輕縮放提示可點，首頁主按鈕文字改「▶ 開始遊戲」。
- 每日任務：每列加圖示、粗進度條、可領時整列變黃並顯示「領取」，全部完成大獎用寶箱圖。

## 2027-01-01 頭頭是道：每日任務圖示補齊
- 八種每日任務各有專屬圖示（手把、獎盃、Machi 大頭、七顆珠鏈、火焰、星光技能、戳泡泡、兩顆大頭相貼），寶箱也重畫成高解析；全部用 ChatGPT 生圖，同一套亮面風格。大頭依遊戲裡 Machi、Amber 的造型畫。
- 切圖工具 `heads/tools/pack-icons.py`（藍底去背 → `ui/i-*.webp`）；`pack-mock.py` 不再輸出圖示。
- 390px 以下的手機縮小任務與大獎文字，不再折行。

## 2027-01-01 頭頭是道：闖關輸了看得出來、贏了接「下一關」
- 使用者反映：闖關失敗的結算跟過關幾乎一樣。輸了改為珊瑚色「闖關失敗」標題與外框、主角頭上下雨、分數區轉灰、顯示怪物剩餘血量條，並改播下行的失敗音效（不放過關音樂）。圖由 ChatGPT 生成，`heads/tools/pack-lose.py` 切圖。
- 主按鈕：贏了是「下一關」（同難度往後一關，還沒解鎖就到第一個還沒過的關卡），輸了是「再挑戰一次」；兩者都直接開開局道具，不再繞回選關清單，道具視窗上方會寫是哪一關。經典模式與雙打隊友維持「再玩一次」。
- 重打已過的關卡，贏了也會往下一關（以前停在原關）。

## 2027-01-01 頭頭是道：耗電檢查
- 逐畫面量測瀏覽器各程序 CPU（電腦模擬手機尺寸，未實測真機），與改版前（`656f33f21`）對照：首頁、選單、遊戲中持平，FEVER 顯示負擔較低，闖關失敗的下雨動畫較高。
- 修正：開著視窗時後面畫面的動畫停住；暫停時遊戲迴圈由每秒 60 次改為 10 次；20 秒沒碰畫面，裝飾動畫停在原地（`#app.nap`），一碰就繼續，結算出現時會重新計時。

## 2027-01-01 頭頭是道：十隻怪的進場與招式全部重做、開局道具圖示
- 使用者反映每隻怪出招方式都一樣，參考 Tsum Tsum 魔王關（會預告、可以打斷）重新設計。取消共用的「橫衝直撞」與封印、廢紙、去色、洗牌等共用招式，改成每隻怪有自己的進場（2 秒，不扣時間、點一下跳過）、自己的走法、兩到三招專屬招式，共 21 招。
- 出招前頭上出現驚嘆號與倒數圈，盤面標出會被打到的地方；這時戳泡泡、放技能、一次連 7 顆、或在牠身邊連 4 顆就能打斷並讓牠暈 1.6 秒。第 3 章起與魔王半血後會兩招連出。血量與出招間隔沒動，但第一次出招提早（開場集氣從四成開始）。
- 行為拆到新檔 `heads/mon.js`，做法寫在 `heads/README.md` 檔尾。招式道具圖由 ChatGPT 生成（`heads/fx/mon.webp`）。
- 開局道具的文字圓圈換成專屬圖示：加時碼錶、分數星星、泡泡、四顆大頭（ChatGPT 生成，`heads/ui/it-*.webp`）。
- 小幫手知識庫的頭頭是道怪物說明一併更新。
- 難度用機器人模擬與改版前對照，整體相近；真機手感與雙打連線未實測。

## 2027-01-01 頭頭是道：寵物夥伴、人物頭像改回原本那組
- 闖關可以帶一隻寵物去打怪（一次一隻，要先轉到）。消頭集滿「默契條」，點右下的寵物就跑進來幫忙：坂本龍喵打斷、咪咪喵清一排、腸汪救被困的頭、北泡泡擋招。
- 一起打會累積親密度，共 5 級：2 級合體技（和主角技能一起放）、3 級多一個動作、4 級以後默契條更快。開局畫面、結算、收藏都看得到，跟著帳號存雲端。經典模式不能帶，排名維持公平。
- 矮螢幕手機的開局道具改成兩欄，出發鈕不用往下捲。
- 排名、個人數據、對戰名單、創建人物視窗改回原本比較像本人的頭像；新畫的毛氈頭只用在遊戲角色。換新頭那次是直接覆蓋同名檔案，所以排名也跟著變了。

## 2027-01-01 頭頭是道：遊戲內公告換成大改版內容
- 使用者要求把這次大改版公布在遊戲公告（首頁右上角喇叭鈕，不是系統公告）：寵物夥伴、親密度與合體技、新大頭與新招式、怪物預告出招、連線與回饋、畫面與操作整理。每台裝置進遊戲會自動跳一次。
- 公告改成左圖右文，清單可捲動，「知道了」固定在下方。公告編號 `NEWS_ID`＝`2027-01-01-pals`。

## 2027-01-01 頭頭是道：寵物集滿的提示做明顯
- 使用者反映寵物技能好了不明顯。原因是提示泡泡和音效一局只出現第一次。改成每次集滿都提醒：大隻寵物從按鈕跳出來、按鈕變黃放大、外圈光圈往外擴，接著跳出「我準備好了，點我！」（可合體時是「合體技好了，點我！」）；沒按的話每 7 秒再提醒。

## 2027-01-01 頭頭是道：寵物平衡調整
- 改測第 7～12 關後發現：1 級寵物幾乎沒幫助，滿級則坂本龍喵特別強。坂本龍喵第一掌加重、第二掌減弱；咪咪喵清掉的一排傷害提高；腸汪救出的頭更痛、回來時多打一下（1、2 級）；北泡泡不變。
- 調整後四隻打怪速度：1 級約快 3～8%，滿級約快 14～16%。機器人模擬，真機手感未測。

## 2027-01-01 頭頭是道：音效改用生成的錄音檔
- 使用者要求多加音效並用生成的。用 Higgsfield 做了 20 種各兩版（52 點），挑選裁切成 21 個音檔：寵物（準備好、四隻各自的叫聲與動作、合體技、親密度升級）、怪物（進場、出招預告、打中、被打斷、打倒）、盤面（爆開、長連線、泡泡、FEVER、金幣）、結果（過關、失敗、轉蛋開獎）。
- 原本怪物進場沒有共同的聲音、長連線最後一爆、過關和親密度升級沒有專屬聲音，這次補上。沿用設定裡的音效開關與音量；還沒下載好時用原本的合成音。
- 模擬跑四局錄下混音，沒有破音；手機喇叭的實際聽感未測。

## 2027-01-01 頭頭是道：連擊比較不容易斷
- 使用者反映連擊很容易被打斷。原因：2 秒倒數從放手算到下次放手，拉連線的時間也算在內；放技能、戳泡泡、叫寵物不算消除，幾乎一做就斷。
- 改成：手指拉連線時倒數暫停（一次最多 3 秒，免得按著不放）、放招演出時暫停、技能／泡泡／寵物會把倒數補滿但不加連擊數。2 秒長度不變，已經斷掉的救不回來。
- 機器人模擬分數約多 17～40%（手慢的受惠多），真人應該較少；本週已上榜的舊成績會相對吃虧，使用者知情後決定直接改。

## 2027-01-01 頭頭是道：三種難度拉開差距
- 評估發現一般玩家打簡單和普通的過關率是 100% 和 98%，幾乎沒差；高手打地獄 18 秒就結束。
- 簡單：每隻怪只出一招、血量少、同款頭掉得多。普通：血量逐步加厚。地獄：血量多五成到九成、兩招連著出、每隻怪半血都暴怒、打斷要連 9 顆（身邊 6 顆）。火龍、再改一版特別難，第 2 章起血量略減。
- 模擬過關率：一般玩家 100%／約 80%／約 12%；高手地獄約 65～80%。已通過的關卡與獎勵不變。
- 選關畫面標題下直接寫這個難度的特色，「挑戰」按鈕固定在底部不會被長說明擠掉。

## 2027-01-01 頭頭是道：個人數據改看單局最高
- 點排名看個人數據時，「累計分數」換成「最高連擊」；放技能、Fever 也改成單局最高，只有遊玩局數是累計。經典與闖關合在一起取最高。
- 最高連擊、單局技能、單局 Fever 以前沒有單獨記錄，從現在開始記，玩一局就會有數字；最長連線沿用舊紀錄。
- 收集角色的總數修正為 24（原本把離職下架的一位也算進去，變成 25）。

## 2027-01-01 辦公室翻身記：離職同仁下架
- 離職的同仁不再出現在訂單客人、闖關榜、串門子與送票名單。手上還沒交的訂單會換一位同事接手，需求和獎勵不變。
- 跟著元宇宙的離職名單走，以後標成離職就會自動下架；原本的進度仍保留，取消離職就會回來。

## 2027-01-01 新同事做好人物後，自動加入小遊戲
- 辦公室翻身記：新同事做好人物就會自動出現在訂單客人裡，不用再手動加名單。
- 頭頭是道：有新同事加入時，其他人開遊戲會看到一次「新夥伴加入！」，並送 1 張免費轉蛋券（每位新人一張，換裝置不會重複送；全新玩家不送）。
- 頭頭是道：新同事的入門招式從一種變五種，依名字固定分配：新人報到、準時打卡、熱血新鮮人、自我介紹、見面禮。

## 2027-01-01 頭頭是道：地獄難度再加重
- 使用者反映地獄沒什麼難度。等級高又帶寵物的玩家，原本第 1 關 5 秒、全部關卡半分鐘左右就打完，怪物幾乎沒出到招。
- 地獄血量大幅提高、出招預告縮短、打斷後暈得更短，半血暴怒後要打中兩下才斷招（放技能一下就斷）。
- 模擬的高手過關率從 100% 降到約 58%。簡單、普通不變，已通過的紀錄與獎勵保留。

## 2027-01-01 頭頭是道：地獄血量調回
- 使用者實測 85.9 萬分仍過不了地獄第 4 關（怪物剩 33% 血量）：上一版血量是照模擬機器人訂的，機器人打出的傷害比真人高很多。
- 地獄血量下修約四成（第 4 關 4,400 → 2,633）。簡單、普通不變。

## 2027-01-01 走春牧羊：景點可以佔領了（據點）
- 地圖上 28 個景點分大、中、小三級。走到旁邊可以派自己的羊守著，或挑戰同事：一路一隻對一隻，看能力與五行相剋，贏過半數就拿下。
- 每人最多守 3 處、一天挑戰 5 次、剛拿下有 12 小時保護、守 3 天羊自己回家，羊不會少。
- 守到隔天每天有獎勵；守著的人可以寫話給同事，大據點的公告在大地圖「據點」分頁就看得到。

## 2027-01-02 頭頭是道：26 個角色資料整理成一份
- 新增 `heads/CHARACTERS.md`：每位的招式、各等級數值、圖檔與程式位置，加上修改守則，方便接手的人或其他工具修正。由 `heads/tools/char-doc.mjs` 從程式產生。遊戲本身沒有改動。
