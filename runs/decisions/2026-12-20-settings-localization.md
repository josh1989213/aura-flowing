# Decision：Settings 內容移進 content/settings.md 並雙語 seed

## 背景

`/zh-TW` 的 Hero 主標（「Ink, indigo, flow, space」）與合作流程四步顯示英文。
根因不是翻譯檔缺失，而是這些字來自 CMS 的 `settings` global：
`seed.ts` 只寫英文，`payload.config.ts` 又開了 `localization.fallback: true`，
缺中文時安靜回退英文，沒有任何錯誤訊息。`messages/zh-TW.json` 本身是完整的。

## 選項與決定

- **填中文內容**：選項 A 只在 `/admin` 手改、選項 B 寫進 repo 再 seed。
  **決定**：B。只改 admin 的話，下一次 seed 會覆蓋，而且新環境無法重建。
  新增 `content/settings.md`，沿用 `content/` 的 repo-first 慣例，
  英中成對（`zh` 前綴）。
- **四字訣**：曾用「紙、墨、印、間」與「墨、藍、間」，現行官方是
  **墨・藍・流・間**（`MASTER.md` 第一節、DECISIONS UX-023）。
  **決定**：Hero 中文用「墨、藍、流、間」。
- **陣列列 id**：localized 陣列的列 id 是所有語系共用的單一主鍵
  （`settings_skills.id text PRIMARY KEY`）。zh-TW 重用英文 id 會
  `UNIQUE constraint failed`。**決定**：zh-TW 的列 id 加 `-zh` 後綴。

## 影響

- 新增 `content/settings.md`
- `apps/web/scripts/seed.ts`：從 settings.md 讀設定，先寫 en 再 `translateGlobal` 寫 zh-TW
- `apps/web/scripts/sync-core.ts`：新增 `translateGlobal`（global 用 POST）
- `.cursor/rules/046-content-publishing.mdc`：新增「Settings 也是內容」段落
- 本機 D1 的 settings 需重新 seed；正式站依 046 流程同步
