# Dev Log — 2026-12-07

## 做了什麼

執行已核准的 `site-inventory-spec` 計畫。核心目標是建立權威頁面清單與
Payload 內容模型規格，並補上一支 gate 防止路由表與頁面規格漂移。

**新增檔案**

- `specs/001-site-inventory/spec.md` — 背景、四個使用者情境、FR-001～FR-012、
  SC-001～SC-009、假設與邊界、三個待確認事項
- `specs/001-site-inventory/plan.md` — 技術選型、檔案異動清單、資料流、
  實作順序、設計系統對應表、測試計畫
- `specs/001-site-inventory/tasks.md` — 八階段原子步驟與驗收紀錄
- `decideLogs/07-i18n-routing.md` — locale 前綴路由、`/en/*` 308 轉址、
  語系偵測、hreflang/canonical、slug 雙語、雙語渲染策略
- `decideLogs/08-content-model.md` — 6 個 collection 的完整欄位規格、
  共用欄位規則、明確排除的欄位（Wise 不放 settings）、D1 對內容模型的影響
- `design-system/pages/README.md` — 頁面規格索引與頁面清單總表
- `design-system/pages/about.md` — About 頁獨立規格
- `design-system/pages/admin.md` — Payload 後台版面與欄位分組
- `design-system/pages/not-found.md` — 404 / 500 / loading 三種狀態
- `scripts/check-page-specs.mjs` — 第六支 gate
- `runs/decisions/2026-12-07-site-inventory.md` — 九項工作期決策

**修改檔案**

- `decideLogs/03-site-layout.md` — 路由表改為 locale 化（en + zh-TW 兩欄）、
  補 404/error/admin/sitemap/robots/og、demo 數量定案 4、
  收回「Wise 放進 settings」的說法、補 `/demo/` vs `/demos/` 用語表、
  補頁面 × 內容來源對照表
- `design-system/pages/home.md` / `works.md` / `blog.md` / `demo.md` /
  `contact.md` — 補「內容來源」段與語系規則；`contact.md` 重寫，
  `/about` 內容移出
- `design-system/DECISIONS.md` — 新增 UX-020（雙語 locale 路由）、
  UX-021（權威來源）、UX-022（demo 數量 4）與索引表三列
- `design-system/MASTER.md` — 第九節補 404/error 用色（沿用既有 token，未新增色票）
- `AGENTS.md` — 第 3 節索引新增 07/08/pages README、第 7.4 節新增
  `check:pages`、第 8 節規格體系表新增本 spec、第 9 節 gate 表新增一列、
  P3 階段產出補 404/error
- `decideLogs/README.md` — 索引新增 07、08；pages 說明更新；gate 表改六支
- `decideLogs/05-agent-rules.md` — gate 表補上頁面規格與埠號兩支
- `.cursor/rules/030` / `042` / `043` / `045` — gate 清單與 Payload locale
  欄位規則同步
- `specs/README.md` — gate 清單同步
- `scripts/check-all.mjs` — 掛入 `check-page-specs.mjs`
- `package.json` — 新增 `check:pages` 指令

## 驗證輸出

```
node scripts/check-all.mjs
  PASS  contrast  (MASTER.md 對比表與跨檔配色組合)
  SKIP  tokens    (token 合規掃描) — nothing to check yet
  PASS  rules     (規則索引與磁碟一致性)
  PASS  pages     (路由 ↔ 頁面規格 ↔ 內容模型對應)
  PASS  mcp       (MCP 工具呼叫方式)
  PASS  ports     (本機埠號一致且已接線)
  all gates passed    exit 0
```

**負向探針（用暫存探針，測完已刪）**

| 探針 | 預期 | 結果 |
|---|---|---|
| 路由表指到不存在的規格檔 | 被擋 | 被擋 |
| 有一份規格檔沒被任何路由指到 | 被擋 | 被擋 |
| 內容來源寫了不存在的 collection | 被擋 | 被擋 |
| 內容來源寫了 collection 上不存在的欄位 | 被擋 | 被擋 |
| 規格缺「內容來源」段落 | 被擋 | 被擋 |
| zh-TW 路由不符合 `/zh-TW` 前綴規則 | 被擋 | 被擋 |
| 同一條路由出現兩次 | 被擋 | 被擋 |
| 路由表某列少一欄 | 被擋 | 被擋 |
| pages README 漏列一份規格 | 被擋 | 被擋 |
| 全部還原 | PASS | PASS |

探針跑完後 `scripts/probe-page-specs.mjs` 已刪除。

## 留下的問題

1. **Payload 多語欄位方案尚未實測定案**。目前以原生 `localized: true`
   為預設，但 unique slug 在 localized 下的行為、relationship 在多語下的
   查詢條件都還沒實測。P1 初始化時需對照 Payload 3.x 官方文件確認，
   若結論改用自訂 `locale` select，`decideLogs/08` 與 8 份頁面規格的
   「內容來源」段落都要重寫（gate 會擋住漏改的）。
2. **`readingTime` 的中英文字元換算規則未定**。目前只定案「由 content
   字數推導、不儲存」，實際換算公式留到實作階段。
3. **OG 圖片的產生方式未定**。預先產生寫入 R2 或請求時即時繪製，
   兩者的取捨已在 spec 與 decideLogs/08 列為待確認。
4. **gate 只驗結構不驗內容**。它擋得住「規格檔不存在」「欄位名寫錯」，
   擋不住「版面描述寫得不好」，後者仍靠人工審查。
5. **`git` 仍未初始化**，本輪所有文件變更只在磁碟上，沒有版本歷史。
