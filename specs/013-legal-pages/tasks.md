# 任務：服務條款與隱私權政策頁

- [x] `messages/en.json` / `zh-TW.json` 新增 `legal` 命名空間與 `footer` 連結文案
- [x] `lib/legal.ts`：`LEGAL_UPDATED_AT`、節順序陣列、`formatLegalDate`
- [x] `components/legal/LegalDocument.tsx` 共用版面
- [x] `/terms` 頁（metadata + alternates + `t.rich` 聯絡連結）
- [x] `/privacy` 頁（同上）
- [x] `Footer.tsx` 加法務連結；`Footer.test.tsx` 驗證
- [x] `sitemap.ts` `STATIC_PATHS` 加 `/terms`、`/privacy`
- [x] `decideLogs/03-site-layout.md` 路由表與對照表
- [x] `design-system/pages/terms.md`、`privacy.md`、`README.md`
- [x] `runs/decisions/2026-12-22-legal-pages.md`
- [x] `node scripts/check-page-specs.mjs` 通過
- [x] `node scripts/check-visual-tokens.mjs` 通過
- [x] `pnpm typecheck`、`pnpm lint`、`pnpm test` 通過（136/136）
- [ ] `node scripts/check-all.mjs` 全綠（ports gate 失敗：`scripts/ga-mcp-login.cjs` 用 8765，與本次無關）
- [x] 本機 `/terms`、`/zh-TW/privacy` 回 200，頁尾連結在 `/about` 上也出現（375 / 768 / 1440 版面為既有 responsive utility，未逐寬度截圖）
- [ ] 確認條款內文中的準據法與法律敘述經使用者同意
