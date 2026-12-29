# 決策記錄索引

本資料夾記錄 aura-flowing 作品集網站的架構決策。每份文件對應一個決策主題，
內含「決策內容 / 理由 / 已確認的技術事實 / 取捨」四個部分。

| 文件 | 主題 | 狀態 |
|---|---|---|
| [01-deployment.md](./01-deployment.md) | 部屬方式 | 已定案 |
| [02-tech-stack.md](./02-tech-stack.md) | 技術棧 | 已定案 |
| [03-site-layout.md](./03-site-layout.md) | 網站布局 | 已定案 |
| [04-visual-design.md](./04-visual-design.md) | 視覺設計（藍與朱） | 已定案 |
| [05-agent-rules.md](./05-agent-rules.md) | Agent 規則與工作框架 | 已定案 |
| [06-local-dev-environment.md](./06-local-dev-environment.md) | 本機開發環境（埠號、GitHub 遠端、Cloudflare 帳號與資源現況） | 已定案 |
| [07-i18n-routing.md](./07-i18n-routing.md) | 國際化路由（locale 前綴、hreflang、語系切換） | 已定案 |
| [08-content-model.md](./08-content-model.md) | Payload 內容模型（collection 與欄位規格） | 已定案 |
| [09-seo.md](./09-seo.md) | SEO（robots、sitemap、JSON-LD、關鍵詞表） | 已定案 |

## 設計系統

實作時的視覺真實來源在 [`design-system/`](../design-system/)：

- [`design-system/MASTER.md`](../design-system/MASTER.md) — 全站色彩、字體、版面、
  動態、元件規格與無障礙檢查表（**實作依據**）
- [`design-system/DECISIONS.md`](../design-system/DECISIONS.md) — UI/UX 決策紀錄：
  每個決策了什麼、為什麼、捨棄哪些選項、影響哪些檔案
- [`design-system/pages/`](../design-system/pages/) — 各頁面覆寫規則
  （`home.md` / `works.md` / `blog.md` / `inspiration.md` / `demo.md` / `faq.md` /
  `terms.md` / `privacy.md` / `not-found.md` / `admin.md`）
- [`design-system/pages/README.md`](../design-system/pages/README.md) —
  頁面清單總表，實作者查表時的入口

## Agent 規則

Agent 的常駐指令與分域規則：

- [`AGENTS.md`](../AGENTS.md) — 常駐紅線、事實來源索引、P0–P5 工作流程與驗收關卡
- [`.cursor/rules/`](../.cursor/rules/) — 九份分域規則：
  `010-visual-system`（視覺）／`020-cloudflare-platform`（平台）／
  `030-workflow-conventions`（開發慣例）／`040-methodology`（方法論）／
  `041-tdd`（測試）／`042-verification`（完工驗證）／`043-uiux-gate`（視覺 gate）／
  `044-mcp-pattern`（MCP 呼叫）／`045-local-dev`（本機開發環境）
- [`.cursor/skills/`](../.cursor/skills/) — 四份流程 skill：
  `aura-task-router`（任務分流）／`aura-spec-workflow`（SDD 三階段）／
  `aura-self-improvement`（教訓閉環）／`aura-dev-servers`（開發伺服器操作）

## 規格與工作期紀錄

- [`specs/`](../specs/) — SDD 規格體系（spec → plan → tasks），撰寫規範見
  [`specs/README.md`](../specs/README.md)
- [`runs/decisions/`](../runs/decisions/) — L3 任務的工作期決策（三段式）
- [`runs/feedback/`](../runs/feedback/) — session 教訓記錄（四段式）
- [`runs/DEV/`](../runs/DEV/) — 逐日開發流水帳

六支可執行的 gate（`scripts/`）：

| 指令 | 檢查什麼 |
|---|---|
| `node scripts/check-contrast.mjs` | 重算 `MASTER.md` 對比表、規則檔對比值與跨檔配色組合 |
| `node scripts/check-visual-tokens.mjs` | 掃描 hard-code hex、圓角、陰影、間距、朱色越界 |
| `node scripts/check-rules-index.mjs` | `AGENTS.md` 索引與磁碟實體一致性、frontmatter 解析 |
| `node scripts/check-page-specs.mjs` | 路由表 ↔ 頁面規格 ↔ Payload collection 三方對應 |
| `node scripts/check-mcp-calls.mjs` | `CallMcpTool` 是否包住 pre-listed server |
| `node scripts/check-dev-ports.mjs` | 埠號在事實來源與各消費檔案間一致，且開機腳本確實把埠號傳出去 |

或一次跑完：`node scripts/check-all.mjs`（P1 後為 `pnpm check`）。

> 分工：`decideLogs/` 記架構層決策，`design-system/DECISIONS.md` 記介面層決策，
> `design-system/MASTER.md` 是合併後的可實作規格，`AGENTS.md` 與 `.cursor/rules/`
> 是把上述決策轉成 Agent 可執行約束的規則層。
> 衝突時優先序：`pages/<頁面>.md` > `MASTER.md` > `DECISIONS.md` > `decideLogs/`。

## 專案一句話

一個以互動展示專案為核心的接案作品集網站。客戶從作品網格點進去，可以**直接操作**
真的能玩的 GSAP + three.js 展示專案，而不是看錄影。附部落格（SEO 帶流量）與
WhatsApp 聯絡入口，不串金流。

## 需求原始條件

- 展示 GSAP + three.js 前端作品集，用途為接案
- 需要部落格功能
- 連結 WhatsApp 與對方聯繫、報價；Wise 付款要求連結由使用者手打
  （因此前台不放付款資訊）
- 後台只有使用者本人可登入（更新文章用）；客戶只透過通訊軟體與 email 聯繫，
  所以沒有公開註冊入口
- 沒有作品集，因此要先製作數個展示專案讓客戶體驗

## 決策摘要

- **部署**：Cloudflare 全家（Workers + D1 + R2 + Static Assets）
- **技術棧**：Next.js + Payload CMS + GSAP + three.js
- **CMS**：Payload CMS（官方 Cloudflare D1 範本）
- **渲染策略**：混合 SSG / 動態渲染
- **後台認證**：Payload users + Cloudflare Access 雙層防護
