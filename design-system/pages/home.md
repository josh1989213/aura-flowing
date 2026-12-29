# 覆寫：首頁 `/`

> 繼承 [MASTER.md](../MASTER.md)。本頁規則優先。
> 路由：`/`（en）與 `/zh-TW`（zh-TW）。見
> [`decideLogs/07-i18n-routing.md`](../../decideLogs/07-i18n-routing.md)。

## 區段順序與背景

| # | 區段 | 背景 | 直排標籤 |
|---|---|---|---|
| 01 | Hero | `--sumi-900`（three.js 墨暈場景） | `00 / Portfolio` |
| 02 | 服務理念 | `--sumi-900` | `01 / Service Principle` |
| 03 | 五筆落款（自我介紹） | `--sumi-900` | `02 / The Maker` |
| 04 | 精選展示專案 | `--sumi-900` | `03 / Selected Works` |
| 05 | 能力 | `--sumi-900` → `--sumi-800` 分界 | `04 / Capabilities` |
| 06 | 合作流程 | `--sumi-900` | `05 / Process` |
| 07 | 最新文章 | `--paper`（淺色區，與暗色形成呼吸） | `06 / Journal` |
| 08 | CTA | 無背景（透出 `--sumi-900`，墨團在右側聚合成朱印） | `07 / Contact` |

第 07 區是全站**唯一**的淺色區塊（首頁），第 08 區回到墨底，
以墨聚合成朱印收尾。
其餘頁面各自的淺色區規則見各頁覆寫。

## Hero

```
┌──────────────────────────────────────────────────────────┐
│  ■ AURA FLOWING  Work   Blog   About   Contact   [WhatsApp]│
│                                                          │
│  00                        ██ three.js 墨暈場景 ██        │
│  / Portfolio                                             │
│                    FRONTEND                               │
│                    MOTION                                 │
│                    ENGINEERING        ← Noto Serif 500   │
│                    變成                             │
│                                                          │
│                    GSAP × three.js for the web           │
│                    立足台北 · 服務全球                     │
│                                                          │
│                    [ 查看展示專案 ]  [ WhatsApp 聊聊 ]     │
└──────────────────────────────────────────────────────────┘
```

- 主文案佔 **左 7 欄**，右 5 欄留白（這就是「間」的結構，不是置中）
- 字級 `--type-display`，`tracking -0.03em`，`line-height 0.95`
- 場景在右 5 欄區域內，或全幅但只在前 7 欄有文字
- 場景**不疊加漸層遮罩**，靠文字本身的對比（18.97）勝出
- 底部一行 `立足台北 · 服務全球` 用 mono label 12px，`--ink-500`
- 標題是**逐字遮罩由中擴散**（見下節「動效注意」）：漢字一字一單位、
  標點黏在前一字、拉丁以單字為單位；`aria-label` 給完整標題，
  字元 span 皆 `aria-hidden`
- 主標讀 `Settings.tagline`（五字訣「墨、藍、流、間、滲」），message 檔的
  `home.heroTitle` 只是 fallback，兩者必須一致

## 服務理念

來源：五字訣見 `design-system/MASTER.md` 第一節與 `DECISIONS.md` UX-023；
本區的職責是把五字翻成**客戶聽得懂的服務承諾**，不是解釋視覺手法。

- 五字：**墨・藍・流・間・滲**
- 區段編號 `01 /`，標題走 `home.principle`（「服務理念」）
- 開頭一句 `home.principleLead`：發案給我能拿到什麼
- 五張**堆疊卡牌**（`PrincipleCardStack`），每張卡：
  - 左 3 欄：mono 編號在上、漢字（Noto Serif 56px）在下
  - 中間 1 欄：1px `--sumi-600` 縱線（僅 `md` 以上），串起漢字與文字
  - 右 8 欄：`quality` 作 mono 小標（`--ink-500`），`detail` 作正文（`--ink-100`，
    行寬上限 46ch）
  - 卡面**透明**、只有 1px `--sumi-600` 邊框（不遮住背後的 three.js 墨暈），
    零圓角零陰影；卡高由內容決定（`min-h`），垂直置中
  - **框線常駐、文字分層**：堆疊中每張卡的邊框永遠可見（看得到下一張的邊緣），
    但只有最上層那張的文字可讀，其餘 `opacity: 0`；翻卡時上一張的文字
    0.2s 淡出、下一張淡入
  - 每張卡的翻轉只佔該段的前半，後半是停留期；快速捲動時由 `snap`
    吸附到整數卡位，不會停在半翻狀態
  - 最後一張「滲」不翻走，停在最上層直到本區結束，收尾不是空白
- **不寫實作手段**（技術棧、動畫參數、色票名稱、遮罩做法）。那些屬於
  作品集卡片的「設計理念」與「動態解說」，不屬於首頁。
- 不用磁吸、不用 hover 反轉：這一區是閱讀區，不是操作區
- 堆疊卡牌動效（`PrincipleCardStack.tsx`，client wrapper）：
  - **≥1024px**：段落（含標題與 lead）被釘住約兩個視窗高，捲動以 `scrub`
    驅動五張卡依序翻開；翻完才會看到下一段。可倒捲。翻開方向依序為
    墨 左上、藍 右、流 右下、間 左、滲 右上；以「離開方向的邊」為鉸鏈，
    所以右翻時右邊先縮小（近到遠）。3D 幅度 60–75 度、無 Z 軸位移、
    縮到 0.85，避免動暈。翻走的卡落到堆疊最底層，只留邊緣。
  - **<1024px（手機／平板）**：不釘住。橫向 `snap-x` 滑動，當前卡以
    `IntersectionObserver` 做輕微 `scale`／`opacity` 過場；垂直捲動不受影響。
  - **reduced-motion**：不建立任何 tween、不釘住；`motion-reduce` 下顯示
    一般垂直清單，五張全部可見。
  - 釘住是 `UX-018` 的唯一例外，見 `UX-027`
  - 決策 chain 見 `runs/decisions/2026-12-22-principle-card-stack.md`

## 五筆落款（自我介紹）

來源：[`runs/decisions/2026-12-27-home-maker-signature.md`](../../runs/decisions/2026-12-27-home-maker-signature.md)。
區段編號 `02 /`，標題走 `home.makerTitle`（「我把網站當作畫布」），
其下是「AI 時代的引子」：AI 能一分鐘生出十個版本，
但十幾年寫程式的經驗才知道哪一筆該留白、哪個互動值得做、哪裡必須停手；
加上水瓶座不照牌理出牌的創意，做出別人複製不來、只屬於客戶的網站。

- **定位界線**：資工背景與十年經驗只作「程式的底子」與「判斷力」，
  主力是互動前端與動效工程；`WordPress` 整站／`WordPress SaaS` 不承接，
  其他全棧、後端或資料庫需求另行報價（詳見 `/faq` 3.3 與
  `runs/decisions/2026-12-29-nav-consolidation-and-faq.md`）。
- **版面**：12 欄格線，左 5 欄肖像窗（`--sumi-800` 底、`1px --sumi-600` 框、
  零圓角零陰影、下方 mono `1989 / TAIPEI`），右 7 欄定義列表
  （`dl` + `1px --sumi-600` 分隔線）。
- **五筆**  （1989／水瓶座／資訊工程系／十年的經驗／畫具）：每筆為可點、
  可 tap、可鍵盤操作的 `<button>`；active 時該列轉 `--indigo-800` 底
  `--ink-100` 字，底線以 `scaleX` 畫過（`流`，`MOTION.enter`），
  內文以 `滲` 淡入；`aria-expanded` / `aria-controls` 完備。
  第 05 筆「畫具」除 React · React Native · GSAP · three.js · JavaScript 外，
  並列 Next.js、Node.js、Hono、TypeScript、Tailwind CSS，以及
  Cloudflare／AWS／Azure／GCP serverless 部署與 PostgreSQL／SQL 底子；
  表述定位為**工程直覺與落地能力**，不是對外承攬後端或客戶資料庫服務。
- **影片落款（UX-031）**：2 秒本人比 YA 肖像（720×1280 直式、無音軌、
  < 400 KB、`+faststart`）**不在進場時自動播放**。桌機左右並排，
  五筆全開時播一次（`muted playsInline`、`loop={false}`），停在末幀；
  **<768px 手機將五筆排在肖像之前**，讓 Portrait 出現在五筆正下方、
  不會在點五筆時捲出視窗，並在肖像正中央提供 `1px --indigo-300` 方框
  播放／回放按鈕（零圓角零陰影、`--indigo-300` on `--sumi-800`）：
  集滿前可提前手動播放（播放三角形，走 `home.makerPlay`），
  播完後切換回放圓箭頭（走 `home.makerReplay`）；手動播過後集滿五筆
  不再重複自動播。中央按鈕與肖像下方 `[ 再看一次 ]` 共用同一個
  `<video>` 元素（`currentTime = 0` + `play()`，不以 `key` 重建元素）。
  poster 用末幀 WebP（< 60 KB），`onError` 時安靜退回 poster。
- 不 pin（避開 `UX-027` 唯一例外）、不 scrub、不 loop、不用朱色；
  每個視窗最多 2 個動畫元素。`prefers-reduced-motion: reduce` 時
  五筆全部攤開、不建立任何 tween、不播放影片，只顯示 poster。

## 精選展示專案（3 個）

- 卡片規格與 `/works` 相同：hero 影片 + hover scrub + 設計構想（見 `works.md`）
- 錯位網格：第一列 2 個大卡（各 6 欄），第二列 1 個大卡（8 欄）偏右
- 卡片 hover：縮圖 `scale(1.04)` + 朱色掃光由左至右 400ms（峰值 20%，白名單第 2 項）
- 右下角 `[ 體驗 → ]` 以 `--indigo-300` 呈現，hover 轉藍底白字
- 「看全部 →」放區段右上角，mono label
- 網格下方另有「所有作品」按鈕（`MotionAction`，`sweep` 方案，置中／
  桌機靠左），與右上角連結並存。動效屬 **流**：進場上浮 12px、
  hover 時靛藍色塊由左掃滿 250ms 並轉白字、離場 180ms；
  `prefers-reduced-motion` 下不建立任何 tween
- 藍底掃滿後，同一道 20% 朱紅掃光掠過一次（300ms，白名單第 6 處，UX-026）

## 能力

- 不用卡片，用**分隔線 + 標籤列**（更接近排版語言）
- 技術名稱用 Noto Serif 24px，下面小字說明你用在哪
- hover 標籤時轉為藍底白字（`--indigo-800` 底 + `--ink-100` 字）

## 合作流程

- 6 步：需求 → 提案報價 → 合約簽訂 → 訂金 → 開發 → 尾款與交付
- SVG 線條由上而下繪製（`scrub: true`，`end: 'bottom bottom'`），最後 10% 收筆漸淡至 0.7；步驟端點 8px 墨點隨線淡入，文字依序淡入
- 步驟編號用 mono，`01 02 03 04 05 06`（兩語系一致）
- zh-TW 另顯示起承轉合標記（起／承／轉／合，於階段起始時出現），不進入 `Settings.processSteps`

## CTA

- 無背景，透出 `--sumi-900`（墨的 canvas 是全視窗 fixed 層，白底會遮住它）
- 文字 `--ink-100`（標題）、`--ink-300`（說明）、`--indigo-300`（email 連結）
- 大標語 + WhatsApp 主按鈕（藍底白字 `--indigo-800` + `--ink-100`）
  + email 純文字連結
- AF 朱印 52px 在 WhatsApp 按鈕正上方（所有寬度一致），可點擊開 WhatsApp；
  墨團捲到此區時聚合成一團**不規則圓形、比章淡**的朱色並**停留**在章的位置，
  聚合完成後章才蓋下，讀作蓋章時從邊緣溢出的朱色
  （`data-seal-anchor`，墨半徑為章的 `SEAL_SPILL` 1.7 倍；墨與章在同一個
  含 warp 的座標空間，四邊均勻溢出）
- 底部 1px `--sumi-600` 的頁尾列：版權、語系切換、社交連結

## 動效注意

每個動效依 `MASTER.md` 6.0 標上動詞（滲 `permeate` / 流 `current`）：

- Hero 標題字元遮罩上升 → **滲**（逐字遮罩，`stagger from: 'center'` 由中向外；
  `power3.out`；≥768px 0.8s / 0.09 / delay 0.25 / scale 0.94，
  <768px 0.7s / 0.06 / 0.15 / scale 0.97（UX-028 例外）；
  `origin-bottom`，遮罩 `pb/-mb 0.15em` 防切字；reduced-motion 輸出純文字）
- 服務理念堆疊卡牌 → **滲**（進場翻開；<1024px 為橫向滑動過場，
  reduced-motion 下直接顯示清單），見 `PrincipleCardStack.tsx`
- 服務理念釘住捲動 → **流**（`pin` + `scrub`，`UX-027` 唯一例外，僅 ≥1024px）
- 五筆落款藍底線 `scaleX` 與影片一次落款 → **流**（不 pin、不 loop）；五筆內文淡入 → **滲**；
  reduced-motion 下五筆全攤開、只顯示 poster
- Hero 場景滑鼠視差 → **流**；只做**一次**進場動畫，不要持續旋轉到訪客離開
- 精選區的 ScrollTrigger `batch` stagger 0.06 → **滲**
- 能力標籤磁吸 → **流**
- 合作流程 SVG 線繪（`scrub`）→ **流**
- 頁面轉場 → **流**（進場 400ms、離場 250ms，離場更快）
- 能力區、流程區每個視窗只保留一個動畫元素

## 語系

- 導覽列右側的語系切換器（EN / 中文）在**兩個語系下都在**，
  位置固定：導覽列右側，WhatsApp 按鈕左邊
- 頁尾列也有一個語系切換器，兩者行為一致（切換保留當前路徑）
- 本頁是 `/` → `/zh-TW`，切換是首頁對首頁，不涉及路徑保留

## 內容來源

| 區塊 | 內容來源 | 欄位用途 |
|---|---|---|
| Hero | `Settings.siteName` `Settings.tagline` | 站名與副標 |
| 服務理念 | 靜態 | 走 next-intl message 檔（`home.principle*`） |
| 五筆落款 | 靜態 | 走 next-intl message 檔（`home.maker*`）；影片與 poster 走 `Media` collection（`/api/media/file/maker-portrait.mp4` 與 `/api/media/file/maker-portrait.webp`） |
| 精選展示專案 | `Projects.title` `Projects.designConcept` `Projects.cardVideo` `Projects.cardPoster` `Projects.techTags` | 取 `featured = true` 者，依 `order` 排序取 3 個 |
| 能力 | 靜態 | 走 next-intl message 檔 |
| 合作流程 | `Settings.processSteps` | 陣列，每項的 `title` / `note` 對應一步 |
| 最新文章 | `Posts.title` `Posts.excerpt` `Posts.cover` `Posts.publishedAt` `Posts.readingTime` | 取已發佈（`_status = published`）最新 3 篇 |
| CTA | `Settings.email` `Settings.whatsappNumber` | email 與 WhatsApp 連結的號碼 |

- `readingTime` 是 derived 值（由 `content` 字數推導），不存資料
- 本頁**不讀** `Categories`（分類篩選是部落格列表頁的事）
- 社交連結取 `Settings.socialLinks`，顯示在頁尾列
- collection 的欄位定義見
  [`decideLogs/08-content-model.md`](../../decideLogs/08-content-model.md)
