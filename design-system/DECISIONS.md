# UI/UX 決策紀錄 (Design Decisions)

> 這份檔案記錄 **design-system 層級**的每一個 UI/UX 決策：決策了什麼、為什麼、
> 捨棄了哪些選項、會影響哪些檔案。
>
> 與 [`decideLogs/`](../decideLogs/) 的分工：
> - `decideLogs/` 記錄**架構層**決策（部署、技術棧、頁面結構、視覺方向）
> - 本檔記錄**介面層**決策（色彩、字體、版面裝置、動效、元件行為）
> - [`MASTER.md`](./MASTER.md) 是兩者合併後的**可實作規格**（token 與 CSS 值）
>
> **衝突時的優先序**：`pages/<頁面>.md` > `MASTER.md` > 本檔。
> 若本檔與 `MASTER.md` 的數值不一致，以 `MASTER.md` 為準（那裡的數值是實測過的）。

---

## 索引

| ID | 主題 | 狀態 | 日期 |
|---|---|---|---|
| [UX-001](#ux-001) | 東亞印記用排版原則，不用符號 | 已定案 | 2026-12-05 |
| [UX-002](#ux-002) | 暗色為主畫布 | 已定案 | 2026-12-05 |
| [UX-003](#ux-003) | 藍主朱輔（色彩階層） | 已定案 | 2026-12-05 |
| [UX-004](#ux-004) | 朱色使用白名單 | 已定案 | 2026-12-05 |
| [UX-005](#ux-005) | 印記內容與形式（AF） | 已定案 | 2026-12-05 |
| [UX-006](#ux-006) | 部落格雙底色 | 已定案 | 2026-12-05 |
| [UX-007](#ux-007) | 零圓角、零陰影 | 已定案 | 2026-12-05 |
| [UX-008](#ux-008) | 12 欄格線與 1px 髮絲線 | 已定案 | 2026-12-05 |
| [UX-009](#ux-009) | 三個東亞版面裝置 | 已定案 | 2026-12-05 |
| [UX-010](#ux-010) | Noto Serif JP 兼作拉丁標題字 | 已定案 | 2026-12-05 |
| [UX-011](#ux-011) | 字體自架不走 Google Fonts | 已定案 | 2026-12-05 |
| [UX-012](#ux-012) | 動效參數與節奏 | 已定案 | 2026-12-05 |
| [UX-013](#ux-013) | reduced-motion 降級策略 | 已定案 | 2026-12-05 |
| [UX-014](#ux-014) | 每視窗最多 2 個動畫元素 | 已定案 | 2026-12-05 |
| [UX-015](#ux-015) | focus ring 改用藍色 | 已定案 | 2026-12-05 |
| [UX-016](#ux-016) | 聯絡頁不設表單 | 已定案 | 2026-12-05 |
| [UX-017](#ux-017) | 金色降為備用 | 已定案 | 2026-12-05 |
| [UX-018](#ux-018) | 不做 scroll-jacking | 已定案 | 2026-12-05 |
| [UX-019](#ux-019) | 語言切換保留路徑 | 已定案 | 2026-12-05 |
| [UX-020](#ux-020) | 雙語 locale 路由（預設語系無前綴） | 已定案 | 2026-12-07 |
| [UX-021](#ux-021) | 頁面清單與內容模型的權威來源 | 已定案 | 2026-12-07 |
| [UX-022](#ux-022) | 第一階段展示專案定為 4 個（已被 UX-024 取代） | 已取代 | 2026-12-07 |
| [UX-023](#ux-023) | 流的方向語意（第六條原則） | 已定案 | 2026-12-15 |
| [UX-024](#ux-024) | 展示專案改為五個品牌敘事 | 已定案 | 2026-12-15 |
| [UX-025](#ux-025) | Demo 卡片＝hero 影片 + hover scrub | 已定案 | 2026-12-15 |
| [UX-026](#ux-026) | 行動按鈕朱紅掃光（白名單第 6 處） | 已定案 | 2026-12-20 |
| [UX-027](#ux-027) | 服務理念卡牌：首頁 01 的釘住捲動例外 | 已定案 | 2026-12-22 |
| [UX-028](#ux-028) | Hero 標題放緩：`power3.out` 與 0.8s 例外 | 已定案 | 2026-12-22 |
| [UX-029](#ux-029) | 靈感庫 demo 編號朱印（白名單第 7 處） | 已定案 | 2026-12-23 |
| [UX-030](#ux-030) | 靈感庫標題＝效果名稱，舞台必須可玩 | 已定案 | 2026-12-24 |
| [UX-031](#ux-031) | 五筆落款：2 秒肖像只播一次，不 scrub／不 loop | 已定案 | 2026-12-27 |
| [UX-032](#ux-032) | FAQ 問答劇場與導覽錨點化 | 已定案 | 2026-12-29 |

---

<a id="ux-001"></a>
## UX-001 東亞印記用排版原則，不用符號

**決策**：視覺上的「亞洲感」全部來自排版與空間觀念（留白作為結構、格線作為紀律、
層次靠明度差、縦書き側標、印章），**不使用**燈籠、富士山、浮世繪插畫、毛筆字 PNG、
和風紋樣等具象符號。

**理由**：來訪者是來評估能不能做商業級動效的業主與工程師，不是來找「日式裝飾」。
符號堆砌會立刻掉進刻板印象，並拉低專業度。而排版原則（間・格線・無陰影）
同時是東亞設計與瑞士網格／編輯排版的共通語言，所以看起來是「專業設計」而不是
「裝飾過的模板」。

**捨棄的選項**
- 燈籠／鳥居／富士山 SVG → 刻板印象，直接否決
- 浮世繪風插畫作為 hero → 與「作品本身才是賣點」衝突
- 毛筆字體作為標題 → 與 Noto Serif JP 的編輯體調性重疊且不專業

**影響**：`MASTER.md` 第五節版面裝置、第七節元件。

---

<a id="ux-002"></a>
## UX-002 暗色為主畫布

**決策**：展示區（Hero、作品、能力、流程、聯絡）一律 `--sumi-900` 墨底；
部落格與關於頁用淺色畫布，兩者之間以明度落差切換，不加漸層過場。

**理由**
1. three.js 作品在暗底上對比最好 — 展示專案本身就是賣點
2. 明暗交替讓長頁面有呼吸節奏，避免整頁同一密度
3. 部落格長文在暖白和紙底上閱讀比暗底舒服

**捨棄的選項**
- 全站淺色 → 作品展示對比不足
- 全站暗色 → 部落格閱讀疲勞，且失去節奏

**影響**：`pages/home.md`（第 05 區是首頁唯一淺色區塊）、
`pages/blog.md`（paper → washi 雙底色）。

---

<a id="ux-003"></a>
## UX-003 藍主朱輔（色彩階層）

**決策**：色彩階層改為 **四層**：

| 層級 | 角色 | 色 | 全站面積 |
|---|---|---|---|
| 底 | 墨與紙 | `#0A0A0A`～`#FAFAFA` | — |
| **主** | **藍染 indigo** | `#1B3A6B`～`#8FB0DC` | 承載所有互動狀態 |
| **輔** | **朱 vermilion** | `#FF3D00` | **< 3%**（白名單限定） |
| 備 | 金 gold | `#C8A96A` | **< 1%**（僅獲獎標記） |

主色（藍）負責：CTA 按鈕、連結、focus ring、選取狀態、直排編號、篩選選中項、
區塊編號。次色（朱）只出現在白名單（見 UX-004）。

**理由**
- 藍染是東亞傳統工藝的主色（藍染布），朱是印章的稀有色 — 真實的印記邏輯就是
  主色大量、印記稀有。改為藍主朱輔後，朱色因為被壓縮，辨識度反而**提高**
- 冷色（藍）鋪底 + 暖色（朱）點綴，是東西方都讀得懂的層級關係，
  比單一暖色主調更適合偏冷、偏技術的定位
- 實測支撐：`#1B3A6B` on `#FAFAFA` = 10.79（AAA），
  可作淺底正文／連結色

**關鍵限制（實測發現）**
- 深藍 `#1B3A6B` 壓在墨底 `#0A0A0A` 只有 **1.76** → 幾乎看不見。
  所以**暗底的藍一律用淺階**：`#6E93C9`（對比 6.30，AA）或 `#8FB0DC`（8.87，AAA）
- 朱色壓在藍底只有 **3.18** → 朱色**不可**放在藍底上，只能放在墨底或紙底
- 淺底藍色必須用 `#1B3A6B`：淺階藍 `#6E93C9` on `#F5F2EC` 只有 2.81（不合格）

**捨棄的選項**
- 朱主藍輔（原案）→ 朱色在暗底與藍底都有對比問題，且朱色若要大面積使用
  就得用淺底限定版，語意混雜
- 藍朱綠三色 → 無層級，等於沒節制
- 單一藍色無次色 → 印記失去「稀有性」，辨識度下降

**影響**：`MASTER.md` 第三節色彩、第七節元件；
所有 `pages/*.md` 中原本標為朱色的**互動**元素改藍。

---

<a id="ux-004"></a>
## UX-004 朱色使用白名單

**決策**：朱色只允許出現在以下五類位置，其餘一律不得使用。全站朱色面積 **< 3%**。

| # | 位置 | 說明 |
|---|---|---|
| 1 | **AF 朱印** | 導覽列、文章文末、About 頁（共 3 處） |
| 2 | 卡片 hover 掃光 | 縮圖上一道低透明度暖光，20% 峰值 |
| 3 | 部落格引用左側直線 | 2px 直線 |
| 4 | Demo 載入環 | 1px 圓環旋轉 |
| 5 | 語系切換「非當前」提示 | 極細下劃線 |

**明確禁止**
- ❌ 朱色 CTA 按鈕（已改藍）
- ❌ 朱色 focus ring（已改藍）
- ❌ 朱色底的大面積區塊（首頁第 06 區）
- ❌ 朱色大面積背景、漸層
- ❌ 朱色放在藍底上（對比 3.18，不合格）
- ❌ 淺底上的朱色正文（`#FF3D00` on `#FAFAFA` = 3.40，
  `#D63300` on `#F5F2EC` = 4.34 不達 AA；淺底正文一律墨色）

**理由**：白名單比「不要用太多」可執行。禁用清單比允許清單更難被視覺檢查工具
與人工審查攔截，所以兩者並列。

**影響**：`MASTER.md` 3.3 節、`pages/blog.md`（引用線保留朱）、
`pages/demo.md`（載入環保留朱）。白名單後來擴充為六處，見 [UX-026](#ux-026)。

---

<a id="ux-005"></a>
## UX-005 印記內容與形式（AF）

**決策**：印記內容為 **AF**（Aura Flowing 首字母），形式為
**朱文方印**：`#FF3D00` 實心方塊 + `#0A0A0A` 刻字 + 內縮 1px 刻邊 + `rotate(-3deg)`。
字樣採 **縱向堆疊**（A 在上、F 在下），JetBrains Mono 600、13px、`line-height: 1`。

**理由**
- 「AF」是英文首字母縮寫，在英文網站上比單字或中文名更自然，
  也直接對應品牌 AURA FLOWING
- 縱排（上下堆疊）符合真實二字方印的排法，且填滿方形、比橫排更像印章；
  也呼應全站縦書き側標（UX-009a）的字向系統
- `rotate(-3deg)`：真實印章按壓不會是正的
- 內縮刻邊線模擬篆刻的邊界感

**對比驗證**：`#0A0A0A` on `#FF3D00` = **5.58**（AA，達文字標準）；
印記本體與墨底 `#0A0A0A` 的對比 = **5.58**，邊界清晰。

**尺寸與用量**
| 位置 | 尺寸 | 說明 |
|---|---|---|
| 導覽列 logo | 44 × 44 | 文字 logo 右側或左側 |
| 文章文末簽名 | 52 × 52 | 略大，作為落款 |
| About 頁 | 44 × 44 | |

**全站僅這三處。**

**捨棄的選項**
- 單字 `A` → 與 AURA 的 A 重複，資訊量低
- 完整英文名縮寫 `AFS` → 44px 方印塞不下
- 圓形印 → 方形是方印的正規形制，圓形偏「現代Logo」而非印記

**影響**：`MASTER.md` 5.4(b)、`pages/blog.md` 文末簽名。

---

<a id="ux-006"></a>
## UX-006 部落格雙底色

**決策**：`/blog` 列表頁用 `--paper` (`#FAFAFA`)；
`/blog/[slug]` 文章頁用 `--washi` (`#F5F2EC`)。

**理由**：兩頁之間的色差本身就是分節，不需要額外色塊或分隔元件。
和紙暖白降低長文閱讀疲勞，中性白讓列表封面縮圖在視覺上更突出。

**捨棄的選項**
- 兩頁都用 washi → 列表與文章無區別感
- 兩頁都用 paper → 失去和紙的閱讀質感

**影響**：`pages/blog.md` 色彩區隔段。

---

<a id="ux-007"></a>
## UX-007 零圓角、零陰影

**決策**：`border-radius: 0` 套用所有元件（含卡片、按鈕、輸入框、modal、iframe）；
`box-shadow: none`，唯一的例外是 focus ring（用 `outline` 而非 `box-shadow`）。

**理由**：平面印刷傳統沒有陰影，層次靠明度階梯（`#0A0A0A → #141414 → #1E1E1E`）
或顏色反轉製造。圓角＋陰影是 SaaS 模板語言，會與整體的編輯排版調性打架。

**影響**：`MASTER.md` 5.3 節與第七節全部元件。

---

<a id="ux-008"></a>
## UX-008 12 欄格線與 1px 髮絲線

**決策**：12 欄格線、gap 24px（桌機）／16px（平板）／12px（手機）；
容器最大寬度 1440px，頁邊距 `clamp(20px, 5vw, 80px)`。
區塊之間用 1px 線分隔而非陰影。

**理由**：障子紙門的分格結構是「格線即紀律」的核心；
「間（ま）是結構」的具體做法是讓內容刻意偏置於特定欄位，而非置中。

**注意**：1px 線作為**裝飾性分隔線**可用 `--sumi-600` (#262626)；
但作為**元件邊界**（次要按鈕的框線）必須 ≥ 3:1 對比，
所以次要按鈕邊框改用 `--indigo-300`（對比 6.30），不使用 `--sumi-600`。

**影響**：`MASTER.md` 5.1、5.2、7.1。

---

<a id="ux-009"></a>
## UX-009 三個東亞版面裝置

**決策**：保留三個裝置，作為全站的視覺簽名。

**(a) 縦書き直排側標**
每個 section 左緣一個直排標籤（`01 / Selected Works`）。
桌機 sticky 於左緣，手機改為水平置於標題上方。
`writing-mode: vertical-rl; text-orientation: mixed;` JetBrains Mono 12px、
`letter-spacing: 0.28em`、uppercase。**編號部分用 `--indigo-300`**，
其餘文字用 `--ink-500`。

**(b) AF 朱印**
見 UX-005。

**(c) 墨流し Hero 場景**
three.js 渲染**單色**墨水擴散（噪聲驅動的滲透邊界），不做多色漸層、不加 bloom。
這既是視覺識別，也直接就是第一個展示專案。

**理由**：這三個是「最有效且最不廉價」的東亞感來源 — 全部靠排版與幾何，
沒有任何具象裝飾素材。

**影響**：`MASTER.md` 5.4 節。

---

<a id="ux-010"></a>
## UX-010 Noto Serif JP 兼作拉丁標題字

**決策**：Display 字體 = **Noto Serif JP**（500–700）；
Body = **Noto Sans JP**（300–500）；標籤／等寬 = **JetBrains Mono**（400）。

**理由**
- Noto Serif JP 的 Latin 子集（Source Han Serif Latin）本身就是優秀的編輯體明朝體，
  英文排版有氣質，不會像 Noto Sans 那樣平淡
- 同一套字體涵蓋 Latin / TC / JP，**切換語系不需要換字體堆疊**，
  避免兩套字並排的排版斷裂感
- 搭 JetBrains Mono 做技術標籤 → 「設計師的工程師」定位，與 GSAP + three.js 的調性一致

**影響**：`MASTER.md` 第四節、4.3 語系差異表（中文行高 1.85、行寬 40ch）。

---

<a id="ux-011"></a>
## UX-011 字體自架不走 Google Fonts

**決策**：用 `next/font` 在建置時下載字體並自架，走自己的網域 + Cloudflare CDN。
每個語系只載入需要的子集（Latin / TC / JP）。

**理由**：台灣連 Google Fonts 延遲不穩；自架可完全控制字重子集與快取標頭，
且與 Cloudflare Workers 架構一致。

**影響**：`decideLogs/02-tech-stack.md`、實作階段的 layout 設定。

---

<a id="ux-012"></a>
## UX-012 動效參數與節奏

**決策**

| 項目 | 值 |
|---|---|
| 進場 easing | `expo.out` = `cubic-bezier(0.16, 1, 0.3, 1)` |
| 離場 easing | `power1.in` = `cubic-bezier(0.55, 0.085, 0.68, 0.53)` |
| 進場長度 | 400–700ms |
| 離場長度 | 200–300ms（**永遠比進場快**） |
| 位移量 | 8–24px（超過就變成「滑」而不是「浮」） |
| stagger | 0.02–0.06s |
| 微互動 | 150–300ms |

**理由**：離場比進場慢會讓 back/forward 感覺遲鈍。
位移量上限是為了避免動畫變成位移遊戲。

**影響**：`MASTER.md` 第六節。

---

<a id="ux-013"></a>
## UX-013 reduced-motion 降級策略

**決策**：`prefers-reduced-motion: reduce` 時 → 全部動畫停用、
**three.js 不載入**（改顯示靜態墨暈 PNG）、取消磁吸游標與視差。

**理由**：動效密集的站若不提供降級路徑，對前庭敏感使用者是硬障礙。
不載入 three.js 也直接省下頻寬與 CPU。

**影響**：`MASTER.md` 6.3、8 節無障礙檢查表。

---

<a id="ux-014"></a>
## UX-014 每視窗最多 2 個動畫元素

**決策**：同一視窗同時可見的動畫元素上限為 2 個。

**理由**：超過就會造成注意力渙散，而且動畫之間互相競爭視覺焦點，
最終等於沒有焦點。Hero 場景佔掉一個名額，所以精選區在場景離場後才啟動。

**影響**：`pages/home.md` 動效注意段。

---

<a id="ux-015"></a>
## UX-015 focus ring 改用藍色

**決策**：focus ring = `outline: 2px solid var(--indigo-300)` + `outline-offset: 2px`。
暗底用 `--indigo-300` (#6E93C9)，淺底用 `--indigo-800` (#1B3A6B)。

**理由**：focus ring 是**互動狀態**，依 UX-003 的色彩階層屬於主色（藍）的職責，
朱色保留給印記這類稀有符號。原案的朱色 focus ring 在藍主方案下會變成
「暖色搶走焦點」，與 hierarchy 衝突。

**對比驗證**：`#6E93C9` on `#0A0A0A` = 6.30；
`#1B3A6B` on `#FAFAFA` = 10.79。皆 ≥ 3:1（focus 指示器需求）與 AA。

**影響**：`MASTER.md` 7.1、8 節。

---

<a id="ux-016"></a>
## UX-016 聯絡頁不設表單

**決策**：**不設聯絡頁，也不設表單**；WhatsApp 與 email 入口落在首頁 `#cta` 區。

**理由**
- 使用者明確指定：客戶只透過通訊軟體與 email 聯繫
- 表單需要後端處理、驗證、防垃圾信，是純成本
- WhatsApp 是東亞與台灣客戶的實際慣用溝通管道，轉換率比表單高
- Wise 連結若寫在前台，等同公開收款資訊；由使用者在聊天視窗手打較安全

**影響**：首頁 `#cta` 區、`decideLogs/03-site-layout.md`（由 `/contact` 308 轉址而來）。

---

<a id="ux-017"></a>
## UX-017 金色降為備用

**決策**：`--gold` (#C8A96A) 保留但**不參與主色階層**，
只允許用於「獲獎標記」這一類單一用途，全站面積 < 1%。

**理由**：藍主朱輔已經是兩層強調色，再讓金色參與主色會讓
「唯一的彩色符號」規則失去可執行性。但金在獲獎標記這種極小用途上
能補上一點儀式感，且對比 `#C8A96A` on `#0A0A0A` = 8.80（AAA）、
on `#1B3A6B` = 5.01（AA）都可安全使用。

**明確禁止**：金色大面積背景、金色 CTA、金色與朱色同時出現在同一元件。

**影響**：`MASTER.md` 3.1 色票。

---

<a id="ux-018"></a>
## UX-018 不做 scroll-jacking

**決策**：只允許被動視差（`scrub`），**禁止**攔截滾輪或強制捲動。

**理由**：scroll-jacking 會造成使用者失去對頁面的控制感，
是明確的負面體驗，且在觸控裝置上幾乎無法接受。

**影響**：`MASTER.md` 6.3 強制規則。
**後續**：首頁 01 卡牌堆疊是唯一例外，見 [UX-027](#ux-027)。

---

<a id="ux-019"></a>
## UX-019 語言切換保留路徑

**決策**：右上角 mono 切換器（EN / 中文），切換時**保留當前路徑**
（`/blog/xxx` → `/zh-TW/blog/xxx`），不回首頁。

**理由**：使用者在文章中間切換語系，多半是為了對照閱讀同一篇內容；
跳回首頁會讓人重新尋找，屬於不必要的摩擦。

**影響**：首頁 `#cta` 區（`/contact` 已移除並 308 轉址）、`decideLogs/03-site-layout.md`。

---

<a id="ux-020"></a>
## UX-020 雙語 locale 路由（預設語系無前綴）

**決策**：站有兩種語系（`en`、`zh-TW`）。**預設語系 `en` 的 URL 不帶前綴**，
`zh-TW` 帶 `/zh-TW` 前綴。

```
/works                → 英文
/zh-TW/works          → 繁中
/en/works             → 308 → /works
```

- 預設語系無前綴的頁面，其導覽列語系切換器切換時加上 `/zh-TW` 前綴
- 非預設語系的頁面，切換時移除前綴
- 路由前綴只影響**可見 URL**，內部渲染時的 locale 參數不受影響

**理由**：

1. 英文是接案的主要語系（報價、技術討論、WhatsApp 對話都是英文），
   作品集網址會被貼到報價單與提案信裡。裸路徑最短，不會被截斷，
   也不會讓人覺得「這是外國站」
2. SEO 上，預設語系不帶前綴是主流做法（Next.js i18n 官方範例、
   MDN 多語路由建議皆如此）
3. 對稱的前綴結構（`/en/...` 與 `/zh-TW/...`）雖然好讀，
   但會讓所有英文頁面的網址白長 3 個字元，且既有分享連結全部要重建

**捨棄的選項**
- 全部帶前綴（`/en/works`、`/zh-TW/works`）→ 英文網址變長，
  且既有連結全部失效
- 用 cookie 決定語系而 URL 不變 → URL 與內容不符，
  分享連結會開到錯誤語系，SEO 也無法分別索引兩種語系
- 用副網域區分（`zh.example.com`）→ 跨網域的 cookie 與權重傳遞更複雜，
  且對這個規模的站是過度設計

**影響**：`decideLogs/07-i18n-routing.md`（完整規則）、
`decideLogs/03-site-layout.md` 路由表、
所有 `design-system/pages/*.md` 的語系段。

---

<a id="ux-021"></a>
## UX-021 頁面清單與內容模型的權威來源

**決策**：頁面與內容有**明確的單一真實來源**，且對應關係由 gate 驗證：

| 問題 | 唯一來源 |
|---|---|
| 有哪些路由、路由對應哪個語系 | `decideLogs/03-site-layout.md` 的路由表 |
| 這個頁面怎麼排 | `design-system/pages/<key>.md` |
| 這個頁面有哪幾個區塊、吃哪些資料 | 該頁規格檔的「內容來源」段落 |
| Payload 有哪些 collection 與欄位 | `decideLogs/08-content-model.md` |
| 查表入口（實作者從這裡開始） | `design-system/pages/README.md` |

`scripts/check-page-specs.mjs` 驗證三件事：
路由表裡的每條頁面路由都有規格檔、每份規格檔都在路由表有對應路由、
規格檔引用的 collection 名稱都存在於 `decideLogs/08`。

**理由**：

1. 這份專案已經吃過一次「索引宣稱有檔案、檔案卻不存在」的教訓
   （`runs/feedback/20261206-rules-index-drift.md`）。同樣的斷裂如果發生在
   頁面規格上，結果是 P3 實作時某頁沒有規格，agent 只能臨場發明
2. 「頁面清單」放在規格檔裡會造成同一份清單散落多處；
   放在 decideLog 裡是因為路由是架構層的事實，不是介面層的偏好
3. 欄位定義放在 decideLog 而不是規格檔，是因為欄位是 Payload schema 的事，
   與視覺無關；放進 `design-system/` 會讓兩層的職責混淆

**捨棄的選項**
- 只寫文件不寫 gate → 這正是 `20261206-rules-index-drift` 的根因，
  人眼維護交叉引用在大約十個之後就會漏掉
- 把路由表放進 `design-system/pages/README.md` → 路由是架構層決策，
  放進介面層會讓 `decideLogs/` 失去「架構事實來源」的定位
- 每頁一份獨立規格（`/works` 與 `/works/[slug]` 各一份）→ 規格數量翻倍，
  且兩份檔案會各自漂移（同一個專案在兩頁的呈現必須一致）

**影響**：`design-system/pages/README.md`（新增）、
`decideLogs/03-site-layout.md`、`decideLogs/08-content-model.md`（新增）、
`scripts/check-page-specs.mjs`（新增）、
`specs/001-site-inventory/`。

---

<a id="ux-022"></a>
## UX-022 第一階段展示專案定為 4 個

> **已由 [UX-024](#ux-024) 取代（2026-12-15）**。以下內容保留作為歷史紀錄。

**決策**：第一階段做 **4 個**展示專案：
`particle-morph`、`scroll-product`、`magnetic-cursor`、`shader-gradient`。

| 展示專案 | 展示的能力 | 難度 |
|---|---|---|
| 粒子 morph 變形 | three.js Points + 滑鼠互動 + 幾何體間變形 | 中 |
| 滾動式產品展示 | GSAP ScrollTrigger 驅動 3D 場景切換 | 中高 |
| 磁吸游標 + 平滑滾動 | Lenis + 自訂游標，展現手感細節 | 低 |
| 動態 Shader 漸層背景 | GLSL fragment shader，展現 WebGL 深度 | 中 |

3D 文字排版與效能展示頁留到第二階段。

**理由**：

1. **能力要互補，不能同質**。四個分別展示 three.js 幾何、GSAP 捲動、
   互動手感、WebGL 著色器，涵蓋四種不同的客戶需求
2. **每個都要能獨立 stand alone 玩**。客戶點進去自己操作滑鼠與滾輪，
   比任何錄影都有說服力
3. 4 個是「網格排起來有視覺差異」的最小數量。3 個排不滿錯位網格，
   5 個以上在沒有真實作品集的情況下會稀釋每個的完成度
4. 與 `decideLogs/02-tech-stack.md` 的目錄結構一致，避免兩份文件寫不同的數字

**捨棄的選項**
- 3 個 → 錯位網格排不滿，視覺節奏撐不起來
- 6 個（原本的候選清單全做）→ 每個都要獨立開發與維護，
  在沒有真實作品集的情況下，品質會被稀釋
- 先做 1 個做到極致 → 客戶無從比較，看不出能力廣度

**影響**：`decideLogs/03-site-layout.md` 展示專案表、
`decideLogs/02-tech-stack.md` 目錄結構、
`apps/demos/` 的目錄（P4 建立）。

---

<a id="ux-023"></a>
## UX-023 流的方向語意（第六條原則）

**決策**：把「Flowing」從動效的副作用升為正式設計原則。

1. **概念五字訣**：由「墨、藍、間」擴為「**墨・藍・流・間**」，再擴為
   「**墨・藍・流・間・滲**」，對應謝赫六法的
   「氣韻生動」：氣＝墨暈、韻＝節奏、生動＝流動。
2. **兩個動效動詞**：全站動效只允許
   - **滲 permeate**：無方向、由邊界向外擴、濃度先起（文字遮罩、淡入、hover、掃光）
   - **流 current**：有方向、具慣性、可被拖曳或隨捲動推進（視差、線繪、磁吸、頁面轉場）
3. **宣告方式**：實作時以 `data-motion="permeate"` / `data-motion="current"` 標在元素上。
4. **功能性循環例外**：載入指示（demo 的朱色 1px 圓環）是回饋不是裝飾，允許循環；
   裝飾性的無限循環（水紋背景、持續自轉場景）禁止。

參數不新增任何 token，全部沿用 `MASTER.md` 6.1 已定的 easing 與時長。

**理由**

- 專案名含 Flowing，但現有東亞語彙（紙、墨、印、間）全是「乾」的元素，
  流動感目前只靠零散的 `scrub` / `lerp` 撐著，沒有可審查的定義
- 兩個動詞足以涵蓋全站，且不新增 token、色票或字體
- 以 `data-motion` 宣告後，未來可被靜態掃描，比「感覺流動」可執行

**捨棄的選項**

- 用水紋／青海波紋樣表達水 → 具象符號，違反 [UX-001](#ux-001)
- 新增藍綠色（水色）→ 破壞藍主朱輔的單一色相
- 用 bloom／發光表達 Aura → 與「深度靠明度差」衝突，且是效能負擔
- 把「水」寫成第三種強調色 → 強調色只有藍主朱輔兩層

**影響**

- `MASTER.md` 第一、二、六節
- `.cursor/rules/010-visual-system.mdc` 第六節
- `AGENTS.md` 4.2 紅線
- `design-system/pages/*.md` 的動效段落

**已知缺口（誠實註記）**：目前**沒有對應的 gate**。`data-motion` 是否真的被標上、
動效是否落在允許的時長內，現階段只能靠人工審查與視覺回歸。未來以
`scripts/check-motion-vocabulary.mjs` 補上（另案，屬 L3，需先立規格）。
在那支腳本存在前，本原則只有文件約束力。

---

## UX-024 展示專案改為五個品牌敘事

**決策**：第一階段展示專案改為 **五個**，每個都是一頁式品牌敘事
（單頁長捲動 + 2–3 個招牌互動）：

| 產業 | slug | 招牌互動 |
|---|---|---|
| 本站 | `aura-flowing` | Hero 墨暈場景、錯位網格 batch、能力標籤磁吸 |
| 建築事務所 | `architecture-studio` | 藍圖線稿繪製、水平專案牆、平面圖 hover 揭露 |
| 咖啡烘焙 | `coffee-roastery` | 烘焙曲線與豆色演變、風味輪 hover、沖煮 sticky 時間軸 |
| SaaS 產品 | `saas-product` | 落地頁變形為儀表板、圖表繪製與數字滾動、方案切換 |
| 保養品品牌 | `skincare-brand` | 遮罩揭露、原料影像序列、產品卡 tilt 與質地微光 |

舊的四個技術型 demo（`particle-morph`、`scroll-product`、`magnetic-cursor`、
`shader-gradient`）全部退役，`?preview=1` 的 iframe 預覽模式一併退役。

**品牌約束**：四個產業 demo 各自是獨立品牌宇宙，可使用自己的色票、圓角、字體，
**不套用本站設計系統**；本站 demo 仍受 `MASTER.md` 約束。五個 demo 共用同一套
技術（Vite + React + GSAP + three.js）、`prefers-reduced-motion` 降級與
「每視窗 ≤ 2 個動畫元素」預算。

**理由**
1. 客戶評估的是「你能不能做出我這個產業的網站」，只證明「會動」說服力不足
2. 同一個網格裡看到五種品牌樣貌，才知道技術能適應不同產業
3. 保留本站作為 demo，等於把首頁的動效也列進作品清單
4. 一頁式讓每個 demo 的完成度可控，不必為每個產業做完整多頁流程

**捨棄的選項**
- 保留技術型 demo 再加產業型 → 超過五個會稀釋完成度，且兩種敘事無法比較
- 所有 demo 都用 AURA 的品牌外觀 → 無法展示「同一套技術做出不同品牌」
- 多頁式完整流程（列表 → 詳情 → 轉換）→ 工作量過高，且一頁式已足以展示

**影響**：`decideLogs/02`、`03`、`07`、`08`；`pages/works.md`、`home.md`、`demo.md`、
`admin.md`；`010-visual-system.mdc` 的 globs 收斂至 `apps/web/**`；
`specs/002-demo-repertoire/`。

---

<a id="ux-025"></a>
## UX-025 Demo 卡片＝hero 影片 + hover scrub

**決策**：`/works` 與首頁精選的 demo 卡片改為：

- 結構：hero 影片（16:10）→ 標題 + 產業標籤 → 設計構想文字（2–3 行）→ CTA
- 桌機 hover：
  - 影片播放，`video.currentTime` 隨滑鼠 X 位置 scrub（`requestAnimationFrame` 節流）
  - 卡片微傾斜（`rotateX/rotateY` 依游標位置，上限 3deg）
  - 「View demo」標籤跟隨游標（`gsap.quickTo`）
- 同一時間最多一張卡片播放影片
- 手機：點一下播放，再點一下進 demo；不做 scrub
- `prefers-reduced-motion: reduce`：只顯示 poster，不載入影片
- 無 `cardVideo` 時退回 poster，不出現破損的 `<video>`

**理由**
- hover scrub 讓訪客用滑鼠「操縱」網站，互動感遠高於看 loop
- 影片取代 iframe 預覽：不必為每個 demo 寫 preview 模式，手機也能播
- 影片由 Playwright 錄製（`scripts/record-demos.mjs`），可重錄、可版本化

**捨棄的選項**
- 靜態縮圖 → 展示不出動感（原本的規格）
- 自動循環播放 → 五張卡同時動，違反「每視窗 ≤ 2 個動畫元素」
- iframe `?preview=1` 預覽 → 每個 demo 要多寫一套模式，手機無法用

**影響**：`pages/works.md`、`pages/home.md`；`08-content-model.md` 的
`cardVideo` / `cardPoster`。

---

<a id="ux-026"></a>
## UX-026 行動按鈕朱紅掃光（白名單第 6 處）

**決策**：首頁「所有作品」CTA 與 `/blog` 的「閱讀」按鈕，hover / focus 時
在既有的藍底掃入（250ms）或底線生長（200ms）之後，再疊一道朱紅掃光：

- 光層是一個 `aria-hidden` 的絕對定位 `<span>`，105° 漸層，
  朱色峰值 20%（`color-mix(in srgb, var(--vermilion) 20%, transparent)`）
- 雙層實作：收窄的 20% 核心疊在較寬的 10% 外圈光暈之上，
  峰值不變但看起來更亮
- 由 GSAP 以 `xPercent` 從 -100 掃到 100，300ms，`power1.out`
- 離場 150ms，與底線／藍底一起收回，重設為 `xPercent: -100`
- 只動 `transform`；`prefers-reduced-motion: reduce` 下不建立任何 tween，
  光層靜止於框外

**理由**

- 朱是例外不是規則。把它用在「按鈕被看見的一瞬間」，比用在任何靜態元素
  都更符合印章的語意：蓋下去才出現。
- 沿用卡片既有掃光的漸層參數，全站朱光只有一種長相。
- 疊加而非取代：藍底仍承載按鈕的可辨識性（10.79 對比），朱光只是裝飾。

**捨棄的選項**

- 取代藍底、只掃朱光 → 按鈕的可辨識性與對比都下降
- 藍底與朱光同時掃 → 兩道光互相干擾，看不出先後
- 朱光先行、藍底後填 → 與「蓋章」的語意相反

**影響**：`MASTER.md` 3.4（白名單六處，並為「朱不壓藍底」加掃光例外）、
`pages/home.md`、`pages/blog.md`、`scripts/check-visual-tokens.mjs` 的
`VERMILION_ALLOWED`、`apps/web/app/(frontend)/globals.css` 的
`.action-hover-sweep`。

---

<a id="ux-027"></a>
## UX-027 服務理念卡牌：首頁 01 的釘住捲動例外

**決策**：首頁 01「服務理念」改成五張堆疊卡牌。在 **≥1024px** 以
`ScrollTrigger` 的 `pin` + `scrub` 釘住約兩個視窗高，隨捲動依序翻開，
翻完才看到下一段。**<1024px 不釘住**，改為橫向 `snap-x` 滑動；
`prefers-reduced-motion` 不建立任何 tween，退回一般清單。

這是 [UX-018](#ux-018)「不做 scroll-jacking」的**唯一例外**。

**理由**

- 使用者明確要求「翻完五張才看下一段」，只有釘住能做到。
- 以最佳 UX 參數執行：短釘住距離、3D 僅 60–75 度、無 Z 軸位移、
  縮到 0.85、可倒捲、快速捲動自然追上、完整 reduced-motion 降級。
- 手機不釘住：觸控慣性與 `pin` 交錯最容易頓挫。

**捨棄的選項**

- 不釘住、卡片進視窗時各自翻開 → 無法保證「翻完才看下一段」
- 完整頁面吸附（full-page snap）→ 這才是 UX-018 真正要防的失控感
- 110 度大翻轉 + 深度位移 → 動暈風險高

**影響**：`MASTER.md` 6.2、6.3（標註例外）、`pages/home.md`、
`apps/web/components/home/PrincipleCardStack.tsx`、
`runs/decisions/2026-12-22-principle-card-stack.md`。
01 段落同時移除 `data-motion="permeate"`：`useMotion` 的 WAAPI
`fill: 'both'` 會留下 transform，使段落成為 fixed 子元素的 containing block，
釘住會失效。

---

<a id="ux-028"></a>
## UX-028 Hero 標題放緩：`power3.out` 與 0.8s 例外

**決策**：首頁 Hero 的五字標題（「墨、藍、流、間、滲」）使用
`0.8s`、`stagger 0.09`、`delay 0.25`、`power3.out`；<768px 為
`0.7s / 0.06 / 0.15`，其餘動效仍守 6.1 的 400–700ms 與 `expo.out`。

**理由**：五字總長原本約 0.84s，`expo.out` 尾段幾乎瞬間收斂，讀起來像
「彈出」而不是墨暈開。放慢並改用尾段較綿長的 `power3.out`，讓五字依
「流 → 間/藍 → 墨/滲」由中向外依序落定。手機沒有墨場景，標題是唯一動畫，
因此仍比桌機短。

**捨棄的選項**

- 只改 stagger 到上限 0.06 → 變化太小，看不出差異
- 全站改用 `power3.out` → 會連帶改動 `MotionAction`、`ProcessLine`、頁面轉場
- 用 `expo.inOut` → 起步太慢，第一字出現前有空白感

**影響**：`MASTER.md` 6.1（例外列）與 6.2、`pages/home.md`、
`apps/web/lib/motion/config.ts` 的 `MOTION.hero`、
`apps/web/components/hero/MaskHeading.tsx`、
`runs/decisions/2026-12-22-hero-title-slowdown.md`。

---

<a id="ux-029"></a>
## UX-029 靈感庫 demo 的編號朱印（白名單第 7 處）

**決策**：靈感庫成果舞台內的 3D 卡片堆疊 demo，每張卡正中央一枚數字方印
（01–05），納入朱色白名單第 7 處。

- 單枚尺寸 ≤ 64px，置於卡片正中央，五枚合計面積在 3% 上限內
- 朱底 `--vermilion`，數字用 `--washi`
- 數字是**圖形標記**不是正文：容器 `role="img"` +
  `aria-label="Card 1 of 5"`（`MASTER.md` 5.4(b) 的同一原則）
- 卡片上的可讀文字一律墨色或藍色 token，不疊在朱底上

**理由**

- 朱是印章的稀有色。編號卡本身就是「第幾枚」的概念，用印記表達比純數字
  更符合東亞印記的語意（UX-001）。
- 對比：`--washi` on `--vermilion` 約 2.8，未達文字 AA，因此只能當圖形標記。
  這與 AF 朱印的既有處理完全一致，不是新標準。

**捨棄的選項**

- 藍色數字標籤 → 失去「章」的語意，且與直排側標的藍色編號重複。
- 外部 PNG 印章圖 → 無法隨 token 換色，也過不了 `hardcoded-hex` 與資產檢查。
- 朱色數字直接當正文 → 對比不足且違反白名單精神。

**影響**：`MASTER.md` 3.4、`scripts/check-visual-tokens.mjs` 的
`VERMILION_ALLOWED`、`apps/web/components/inspiration/demos/CardStack3D.tsx`、
`design-system/pages/inspiration.md`、`specs/015-inspiration-card-stack-3d/`。

---

<a id="ux-030"></a>
## UX-030 靈感庫標題＝效果名稱，舞台必須可玩

**決策**：靈感庫（`/inspiration`）的條目標題永遠是「這個效果的名稱」
（英文原詞 + 中文對應），技術論述放 `excerpt` 與正文；且文章頁右欄的
成果舞台必須是**可互動**的，不能只是自動播放。

- 展牆 hover 預覽：均速播放 3 秒，抽走前 1–2 張卡後停住，不隨游標位置跳段。
- 文章頁舞台（`compact`、`pinned=false`）：右側一條垂直捲軸 bar，
  往下拖抽卡、往上拖回卡，並支援方向鍵；不使用移入即跳到中段的指標效果。
- reduced motion：靜態堆疊，不建立 tween。

**理由**

- 靈感庫是「可執行的技術筆記」，展牆是一份效果清單。句子標題讓清單無法
  掃讀，也讓同一效果的英中版本變成兩句話。
- 一個不能玩的 demo 與一張截圖無異，違反本頁「看得到、玩得到、抄得走」
  的定位（`design-system/pages/inspiration.md`）。
- 本條取代同文件 AEO 規範中「標題是明確的問題或任務」的舊條文，後者導致
  標題被寫成文章式句子。

**捨棄的選項**

- 標題保留句子以換取 SEO 長尾 → 關鍵詞改由 `excerpt`、正文 H2 與
  `decideLogs/09-seo.md` 的主查詢承擔。
- 舞台只做自動播放 → 讀者無法重現，也無法驗證倒捲。

**影響**：`design-system/pages/inspiration.md`、`content/inspirations/*.md`、
`.cursor/rules/050-inspiration-authoring.mdc`、
`.cursor/skills/aura-inspiration-post/SKILL.md`、
`apps/web/components/inspiration/demos/*.tsx`、
`apps/web/lib/motion/card-stack.ts`。

---

<a id="ux-031"></a>
## UX-031 五筆落款：2 秒肖像只播一次，不 scrub／不 loop

**決策**：首頁 02「五筆落款」的 2 秒本人比 YA 肖像，桌機維持左右並排，
五筆（1989／水瓶座／資訊工程系／十年的經驗／畫具）全部被點開時才靜音播一次
作為落款（`muted playsInline`、`loop={false}`），停在末幀；播完後肖像正中央浮現
`1px --indigo-300` 方框回放箭頭，與肖像下方 `[ 再看一次 ]` 讓訪客
主動重播同一個 `<video>`（`currentTime = 0` + `play()`，不以 `key` 重建元素）。
**<768px 手機**改以 CSS `order` 把五筆排在肖像之前，讓肖像落在五筆正下方，
並在肖像正中央提供 1px 方框播放／回放按鈕：集滿前可提前手動播放
（`home.makerPlay` 播放三角形），播完切換回放圓箭頭（`home.makerReplay`）；
手動播過就不在集滿時重複自動播。座標仍在肖像窗中央，不另設浮動按鈕。
`prefers-reduced-motion` 下只顯示 poster。影片以 `-an` 移除音軌。

**理由**

- 2 秒靜態感肖像沒有時間軸上的變化可探索：逐幀拖曳只會像抖動照片，
  自動 loop 則違反 `MASTER.md`「禁止裝飾性無限循環」，也失去落款的分量。
- 「五筆累積 → 一次落款」呼應首頁 CTA「墨聚合成朱印、最後蓋下」的既有動作，
  不需引入小遊戲化或 pin（`UX-027` 明定服務理念卡牌是首頁唯一釘住例外）。
- 資工／十年經驗只作背景底子與判斷力；AURA FLOWING 對外不強調全端、
  不碰客戶資料庫，專注藝術與互動前端。

**捨棄的選項**

- `video.currentTime` scrub → 2 秒比 YA 肖像無可探索內容
- 進場自動播放或 loop → 落款被稀釋，且衍生無限循環
- 手機進場自動播放／sticky 肖像固定上方 → 稀釋「五筆累積 → 一次落款」的分量，
  且 sticky／pin 會觸犯 `UX-027`（首頁唯一釘住例外是服務理念卡牌）；
  改以手機排序 + 中央播放按鈕，讓肖像在五筆正下方、按一下才播
- 集滿解鎖小遊戲 → 破壞 `MASTER.md`「動畫是呼吸，不是表演」的沉靜氣質
- 釘住捲動 → 需另立 `UX-027` 例外
- 以 `key` 重建 `<video>` 來重播 → 舊元素先 `play()` 立刻被卸載，新元素無
  `autoPlay` 且 `hasAutoPlayed` 守衛已生效，造成本機與正式站重播皆無效。

**影響**：`design-system/pages/home.md`、
`runs/decisions/2026-12-27-home-maker-signature.md`、
`apps/web/components/home/MakerSignature.tsx`、
`apps/web/messages/{zh-TW,en}.json`、
`content/media/maker-portrait.mp4` 與 `maker-portrait.webp`。

---

<a id="ux-032"></a>
## UX-032 FAQ 問答劇場與導覽錨點化

**決策**：移除 `/about`、`/contact` 獨立頁並以 308 永久轉址接住舊連結；
導覽「關於」改指首頁 `#maker`、「聯絡」改指首頁 `#cta`，新增「常見問題」→ `/faq`。
`/faq` 採靜態 SSG 的「AEO 問答劇場」：TL;DR＋A–F 六組共 28 題 H2/H3 完整問句、
答案第一句即結論、全部文字由伺服器輸出在初始 HTML，配 `FAQPage` 與
`BreadcrumbList` JSON-LD，以及兩項受控 GSAP 動效（`FaqAccordion` 的「滲」與
`FaqProcessLine` 的「流」，不 pin、不設路由層 `loading.tsx`）。

**理由**

- 關於與聯絡的實質內容都已存在首頁，獨立頁只會造成多一次跳轉與權重分散。
- 潛在客戶在委託前需要一個能自助釐清報價、原始碼、技術與保固界線的公開頁面；
  問句標題與首句結論便于 humans 與 AI 問答引擎直接抽取。
- 答案若收在摺疊或 Suspense 後，爬蟲可能讀不到；因此內容先於動效存在，
  動效只做視覺層次的加分。

**捨棄的選項**

- 保留 `/about`、`/contact` 只加 FAQ → 維持重複頁面與多餘跳轉。
- FAQ 放 Payload collection → 需動 collection／D1／seed，對固定商務說明成本過高。
- 問答以 `display: none` 或 client-only 渲染 → 違反初始 HTML 可讀的 AEO 要求。

**影響**：`design-system/pages/faq.md`、`decideLogs/03-site-layout.md`、
`decideLogs/09-seo.md`、`apps/web/middleware.ts`、
`apps/web/components/layout/Nav.tsx`、`apps/web/components/home/MakerSignature.tsx`、
`apps/web/app/(frontend)/[locale]/(site)/page.tsx`、`apps/web/app/(frontend)/[locale]/(site)/faq/page.tsx`、
`apps/web/components/faq/{FaqAccordion,FaqProcessLine}.tsx`、
`apps/web/messages/{en,zh-TW}.json`、`specs/020-nav-consolidation-faq/`。

---

## 附錄：本檔的決策來源

| 方法 | 用途 |
|---|---|
| ui-ux-pro-max skill（style / color / typography / landing / gsap / ux） | 樣式、字體配對、動效參數、UX 檢查表 |
| WCAG 2.1 相對亮度公式（腳本實測，非估算） | 所有對比值 |
| GSAP 官方文件查證 | 授權狀態、SplitText 3.13 能力 |
| 與業主訪談 | 印記字母、藍主朱輔、部落格雙底色 |

所有對比值皆為腳本計算，原始資料見 `decideLogs/04-visual-design.md` 的對比表。
