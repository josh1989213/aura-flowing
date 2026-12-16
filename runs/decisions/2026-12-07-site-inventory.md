# Decision：網站頁面清單與內容模型

## 背景

本次任務要把「架構層有 9 條路由的表格、介面層有 5 份頁面規格」之間的落差補齊，
並補上缺失的 `/about`、`/admin`、404/error 頁面規格與 Payload collection 欄位規格。

盤點後發現六個缺口：locale 路由未定義、`/about` 無獨立規格、`/admin` 無規格、
404 / error 無規格、Payload collection 欄位未定義、以及**沒有任何 gate 檢查
「路由表的頁面是否都有規格」**。

最後一項是關鍵。專案已經吃過一次「索引宣稱有檔案、檔案卻不存在」的教訓
（`runs/feedback/20261206-rules-index-drift.md`）。同一種斷裂如果發生在頁面規格上，
結果是 P3 實作時某頁沒有規格可依循，agent 只能臨場發明版面。

規格與計畫見 `specs/001-site-inventory/spec.md` 與 `plan.md`。

---

## 選項與決定

### 1. 頁面清單放在哪裡

- 選項 A：放進 `design-system/pages/README.md`
- 選項 B：放進 `decideLogs/03-site-layout.md`，另在 pages 目錄做一份摘要
- **決定**：選項 B。路由是**架構層**的事實（哪些頁存在、對應哪個語系），
  不是介面層的偏好。`decideLogs/` 的定位是「架構事實來源」，
  路由表放在那裡才不會出現兩份路由定義。
  `design-system/pages/README.md` 是給實作者的**查表入口**，
  內容是摘要 + 指標，並由 gate 驗證與 03 一致。

### 2. 預設語系要不要帶前綴

- 選項 A：`/en/works`、`/zh-TW/works`（全部帶前綴）
- 選項 B：`/works`、`/zh-TW/works`（預設語系無前綴）
- **決定**：選項 B。英文是接案的主要語系，作品集網址會被貼到報價單與提案信裡。
  裸路徑最短、不會被截斷。SEO 上預設語系無前綴也是主流做法。
  代價是 `/en/*` 要做 308 轉址。

### 3. Payload 多語欄位的實作方式

- 選項 A：Payload 原生 `localized: true`（每語系一列）
- 選項 B：自訂 `locale` select 欄位（一列一語系）
- **決定**：**暫定選項 A（原生 `localized: true`）**，但這是**暫定**。
  A 有兩個未實測的點：unique slug 在 localized 下的行為、
  relationship 在多語下的查詢是否需帶 locale 條件。
  這兩點需要對照 Payload 3.x 官方文件實測，已列進 spec 的 NEEDS CLARIFICATION。
  **P1 初始化時實測後定案**，屆時若結論為 B，需要同步修改
  `decideLogs/08` 與所有頁面規格的「內容來源」段落（gate 會擋住漏改的）。

### 4. `readingTime` 存不存

- 選項 A：數字欄位，可手動填
- 選項 B：由 `content` 字數推導，不儲存
- **決定**：選項 B。內容改了但閱讀時間沒更新，是訪客最容易發現的資料漂移。
  代價是無法手動微調，且中英文字元加權規則待實作階段定案。

### 5. Wise 付款連結放哪裡

- 選項 A：放進 Payload `settings`
- 選項 B：不放進任何 collection
- **決定**：選項 B。`settings` 是**前台公開讀取**的 global，
  放進去等於公開，直接違反 `AGENTS.md` 4.4 的紅線。
  原本 `decideLogs/03` 寫著「可考慮只存在 Payload 的 settings 中方便複製」，
  本次明確收回這句。若未來確實要留存，唯一允許的形式是 `admin` access
  的獨立 collection，本次不建立（沒有需求）。

### 6. 展示專案數量

- 選項 A：3 個 / 4 個 / 6 個
- **決定**：**4 個**（`particle-morph`、`scroll-product`、`magnetic-cursor`、
  `shader-gradient`）。3 個排不滿錯位網格；6 個在沒有真實作品集的情況下
  會稀釋每個的完成度。3D 文字排版與效能展示頁留到第二階段。

### 7. Gate 的實作方式

- 選項 A：另建一份 YAML/JSON 的機器可讀路由表
- 選項 B：直接解析 markdown 表格
- **決定**：選項 B。**另建一份資料格式，就等於多一個要同步的地方**，
  而「同一件事有兩份來源」正是這次要消除的問題。
  gate 直接解析 `decideLogs/03` 的路由表與 `decideLogs/08` 的 collection 表，
  解析規則寫在 gate 裡（用 exact 的 header cell 比對，不靠行號或位置）。

### 8. 路由表的機讀標記

- 選項 A：在 03 的文件開頭加 `<!-- routes:source -->` 標記
- 選項 B：靠 heading 文字與表格結構推斷
- **決定**：選項 A。沿用 `decideLogs/06` 的 `<!-- ports:source -->` 慣例，
  讓 gate 知道「從這裡開始解析」是宣告出來的，不是猜的。
  同時 gate 仍要求表格 header 必須精確含 `路由` 與 `規格檔`，
  避免抓到文件裡其他用途的表格。

### 9. gate 掛在哪裡、驗證範圍

- **決定**：掛進 `scripts/check-all.mjs`，成為第六支 gate。
  驗證八件事：規格檔存在、規格檔有被路由指到、規格檔有「內容來源」段、
  collection 與欄位都存在於 `decideLogs/08`、路由表列的 collection 被規格涵蓋、
  zh-TW 路由等於 `/zh-TW` + en 路由、路由不重複、
  pages README 有列出每份規格檔。

---

## 影響

### 新增檔案

| 檔案 | 影響 |
|---|---|
| `specs/001-site-inventory/` | 本次工作的 SDD 三階段 |
| `decideLogs/07-i18n-routing.md` | 路由結構的唯一說明；P1 的 `middleware.ts` 依此實作 |
| `decideLogs/08-content-model.md` | Payload schema 的唯一說明；P1 建 collection 時依此建 |
| `design-system/pages/README.md` | 實作者的查表入口 |
| `design-system/pages/about.md` | P3 About 頁的實作依據 |
| `design-system/pages/admin.md` | P1/P5 後台欄位分組的依據 |
| `design-system/pages/not-found.md` | P3 404 / 500 / loading 的實作依據 |
| `scripts/check-page-specs.mjs` | 第六支 gate |

### 修改檔案

| 檔案 | 影響 |
|---|---|
| `decideLogs/03-site-layout.md` | 路由表改為 locale 化；補 404/error/admin/sitemap/robots/og；demo 數量定案 4；收回 Wise 放 settings 的說法 |
| `design-system/pages/*.md`（5 份既有） | 補「內容來源」段與語系規則；`contact.md` 移除 `/about` 內容 |
| `design-system/DECISIONS.md` | 新增 UX-020 / UX-021 / UX-022 |
| `design-system/MASTER.md` | 第九節補 404/error 的用色（沿用既有 token，未新增色票） |
| `AGENTS.md` | 第 3 節索引新增 07、08、pages/README；第 7.4 節新增 `check:pages`；第 8 節規格體系表新增本 spec；第 9 節 gate 表新增一列；P3 階段產出補 404/error |
| `decideLogs/README.md` | 索引新增 07、08；pages 說明更新；gate 表改為六支 |
| `.cursor/rules/030` / `042` / `043` | gate 清單與 Payload locale 欄位規則同步 |
| `specs/README.md` | gate 清單同步 |
| `scripts/check-all.mjs` | 掛入新 gate |
| `package.json` | 新增 `check:pages` 指令 |

### 對後續階段的影響

| 階段 | 受影響的事 |
|---|---|
| P1 | `middleware.ts` 的 locale 前綴與 `/en/*` 轉址（依 07）；Payload 6 個 collection 的 schema（依 08）；**多語欄位實作方式需先實測定案** |
| P2 | 無（本次未新增 token） |
| P3 | 8 份頁面規格可直接實作；`/zh-TW/*` 路徑要一併產出 |
| P4 | 4 個展示專案的目錄名已定案，與 `projects.demoSlug` 對應 |
| P5 | 後台欄位分組依 `pages/admin.md` |

### 已知限制

1. **gate 只驗結構，不驗內容正確性**。它擋得住「規格檔不存在」「欄位名寫錯」，
   但擋不住「版面描述寫得不好」。後者靠人工審查。
2. **`decideLogs/08` 的欄位表要靠 gate 對應**。欄位改名時，
   `decideLogs/08` 與各頁規格的「內容來源」段落都要改，gate 會擋住漏改的。
3. **多語欄位方案尚未定案**。若 P1 實測結論改用自訂 `locale` select，
   `decideLogs/08` 與 8 份頁面規格的「內容來源」段落需要重寫。
4. **中文 slug 必須手動輸入**。這是 UX-020 與 07 的已知代價，
   實作階段若覺得太笨重可改（07 待確認小項目 1）。
5. **`git` 仍未初始化**，`runs/decisions/` 這類紀錄目前只有磁碟上的檔案，
   沒有版本歷史。
