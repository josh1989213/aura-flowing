# 規格：應用骨架（P1）

**狀態**：已實作
**任務級距**：L3 Heavy
**建立日期**：2026-12-15

---

## 背景

在 P0 完成規則與規格後，專案還沒有任何可執行的程式碼。
需要一個能跑起來的骨架：Next.js 主站 + Payload 後台 + D1/R2 binding + 一支遵守設計
token 的頁面，後續 P2–P5 才有地方落地。

本規格不含前台各頁、demo 實作、three.js/GSAP 動效、語系前綴路由、Cloudflare Access。

## 使用者情境

1. 開發者在本機執行 `pnpm dev`（5174）與 `wrangler dev`（8789），兩個伺服器都能啟動。
2. 開發者開啟 `/admin`，以第一組帳密登入，能建立草稿文章與一個產業 demo 專案。
3. 開發者開啟 `/`，看到一支遵守 AURA 設計 token 的 smoke 頁。
4. 訪客透過 `/api/projects` 取得已發佈的專案（REST，不需 GraphQL）。
5. 任何人在送出視覺改動前跑 `node scripts/check-all.mjs`，六個 gate 全數通過。

## 可測需求

| ID | 需求 | 驗收方式 |
|---|---|---|
| R-1 | `apps/web` 能啟動 `next dev -p 5174` | 5174 回應 200 |
| R-2 | `/admin` 可載入並登入 | 登入回傳 token、`/admin` 200 |
| R-3 | Payload 連上本機 D1（`DB` binding） | migration 已套用，`sqlite_master` 有 Payload 資料表 |
| R-4 | `media` 走 R2（`MEDIA` binding） | config 含 R2 plugin；上傳待 R2 啟用後驗證 |
| R-5 | 內容模型含五個品牌 demo 欄位 | migration 有 `industry`、`design_concept`、`card_video_id`、`card_poster_id`、`demo_kind` |
| R-6 | smoke 頁只用 token，不硬編碼 hex | `check-visual-tokens.mjs` 0 違規 |
| R-7 | token 定義檔豁免不掩蓋其他違規 | 負向探針：其他檔案的 hex 仍被擋（exit 1） |
| R-8 | 全部 gate 通過 | `check-all.mjs` exit 0 |
| R-9 | 型別檢查通過 | `pnpm typecheck` exit 0 |
| R-10 | Workers bundle 可建置 | `pnpm build:worker` exit 0 |

## 成功標準

- 六個 gate 全 PASS（tokens 不再 SKIP）。
- `/admin` 能登入並儲存草稿。
- smoke 頁在 375 / 768 / 1024 / 1440 四寬度不破版。

## 不在本規格範圍

- 前台各頁（home / works / blog / about / contact / 404 / error）
- 五個 demo 的實作與卡片影片（`specs/002-demo-repertoire`）
- three.js Hero 與 GSAP 動效
- zh-TW 前綴路由（Payload `localization` 已開，路由後續接）
- Cloudflare Access 與正式部署
