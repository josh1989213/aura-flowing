# 2026-12-27 DEV — 首頁「五筆落款」自我介紹段落

## 完成內容

- 決策：`runs/decisions/2026-12-27-home-maker-signature.md`
- 規格／決策索引：`design-system/pages/home.md` 插入 `02 / The Maker` 並重編 03–07；`design-system/DECISIONS.md` 新增 `UX-031`（原預定 UX-030 已被靈感庫標題決策佔用）
- 雙語文案：`apps/web/messages/{zh-TW,en}.json` 新增 `home.maker*`（含 AI 時代引子與五筆）
- 元件：`apps/web/components/home/MakerSection.tsx`（server）+ `MakerSignature.tsx`（client）+ `MakerSignature.test.tsx`（5 tests），接入 `apps/web/app/(frontend)/[locale]/(site)/page.tsx`
- 媒體上傳：`apps/web/scripts/sync-core.ts` 與 `local-client.ts` 新增 `SYNC_SECTIONS=media`，將未受限於 collection 欄位的肖像影片／poster 顯式上傳至 R2

## 影片轉檔驗收門檻

ffmpeg 9.1（Gyan.FFmpeg，winget 已安裝，PATH 未更新故以完整路徑呼叫）：

```
ffmpeg -i "C:\Users\user\Desktop\819983558.688188.mp4" `
  -c:v libx264 -crf 32 -preset slow -pix_fmt yuv420p `
  -vf "scale=720:-2" -an -movflags +faststart -y `
  "content/media/maker-portrait.mp4"
ffmpeg -sseof -0.1 -i "content/media/maker-portrait.mp4" `
  -frames:v 1 -c:v libwebp -quality 80 -y `
  "content/media/maker-portrait.webp"
```

- crf 30 實測 455,917 bytes（445.2 KB）> 400 KB 門檻，改 crf 32（仍在 plan 的 30–32 範圍）後 369,274 bytes（360.6 KB）< 400 KB
- `maker-portrait.mp4`：369,274 bytes、`avc1`、`mp4a = -1`（無音軌）、`moov < mdat`（faststart）、720×1280、2.73 秒
- `maker-portrait.webp`：22,408 bytes（21.9 KB）< 60 KB、RIFF/VP8、末幀

## 驗證輸出

- `pnpm typecheck`：exit 0
- `pnpm lint`：exit 0（0 errors、4 warnings，其中 1 個為 `MakerSignature.tsx` 的 `<img>` 提示，其餘為既有檔案）
- `pnpm test`：34/35 檔、239/239 tests 通過；唯一失敗為既有 `scripts/local-payload.test.ts` 在 jsdom 下載入 wrangler/esbuild 的 `TextEncoder instanceof Uint8Array` 環境不相容（獨立執行亦復現，與本次改動無關）
- `node scripts/check-all.mjs`：8 gates 全 PASS（contrast / tokens / rules / pages / mcp / ports / local-seed / demo-isolation）
- `pnpm --filter web build`：exit 0（22/22 static pages）
- `pnpm --filter web build:worker` + `npx wrangler deploy`：exit 0，version `a1c1af34-44c0-44ac-a82b-37192fc5dc05`
- 本機：`/` 與 `/zh-TW` 200，五筆 `aria-controls` 5 個、poster 與 AI 引子正確；`/api/media/file/maker-portrait.mp4`（369,274 bytes）與 `.webp`（22,408 bytes）皆 200
- 正式站：`SYNC_SECTIONS=media` 上傳；`/`、`/zh-TW`、`/api/media/file/maker-portrait.mp4`、`/api/media/file/maker-portrait.webp` 全數 200
- `CHECK_PROD_PARITY=1 SEED_BASE_URL=https://aura-flowing.com node scripts/check-prod-parity.mjs`：PASS（BUILD_ID + assets SHA256 一致）

## 建築事務所「精選作品」改版（6 件像素風完工建築＋方案 B）

- 決策：`runs/decisions/2026-12-27-architecture-works.md`
- 規格：`specs/002-demo-repertoire/architecture-studio/uiux-spec.md`
- 像素畫生成：`apps/demos/architecture-studio/scripts/generate-works-art.mjs`
  產出 6 張 512×384 無損 WebP（`monolith` 376 B／`terraced` 370 B／`brutal-tower` 412 B／
  `timber-pavilion` 294 B／`cantilever` 406 B／`courtyard` 318 B，各 12–15 色）
- 三語 `worksContent.projects` 各 6 筆不同虛構國度／城市／建案名＋結構概念
- `WorksSection.tsx` 實作方案 B 港灣式抽屜／焦點放大，鍵盤／觸控／reduced-motion 降級
- 驗證輸出（見下節）

## 驗證輸出

- `apps/demos/architecture-studio`：`npx vitest run` → 6 檔 / 44 tests 全綠；`npx tsc --noEmit` exit 0；`npm run build` exit 0
- `node scripts/build-demos.mjs architecture-studio`：exit 0，`dist/` 已鏡像至 `apps/web/public/demos/architecture-studio/`
- `node scripts/check-all.mjs`：8 gates 全 PASS（contrast / tokens / rules / pages / mcp / ports / local-seed / demo-isolation）
- `pnpm typecheck`：exit 0；`pnpm lint`：exit 0（0 errors、4 warnings）
- `pnpm test`：34/35 檔、242/242 tests 通過；既有 `scripts/local-payload.test.ts` 因 jsdom 的 `TextEncoder instanceof Uint8Array` 環境不相容失敗（與本次改動無關，昨日 DEV log 已有相同紀錄）
- 最終复验：`tokens.css` reduced-motion 補強 `.works-section .axonometric-offset` 停用軸測 hover 位移；`npm test` 44/44、`tsc --noEmit` exit 0、`build-demos architecture-studio` exit 0、`check-all.mjs` 8/8 PASS

## 規則、Skills 與 AGENTS.md 送出授權與建置守衛

- 決策／教訓：`runs/feedback/20261227-release-authority-and-build-guard.md`
- 新增 `.cursor/rules/052-release-authority.mdc`（alwaysApply）：agent 一律不自行 commit / push / deploy，正式上線由使用者 push → Workers Builds
- 修正 `AGENTS.md` 4.5／7.4／7.5／8／9 與 042/045/046/020/040/041/030 及 6 個 skills 的矛盾措辭
- 新增 `scripts/build-guard.mjs`（5174／8789 listener 守衛）接進根與 `apps/web` 的 `build`／`prebuild:worker`
- 新增 `scripts/check-build-guard.mjs`、`scripts/check-release-authority.mjs` 並接進 `check-all.mjs`（10 gates）；更新 `decideLogs/01-deployment.md` 第 7 條

### 驗證輸出（2026-12-27 晚）

- `node scripts/check-all.mjs`：10/10 gates PASS
- 負向探針：`build-guard.mjs` 在 5174／8789 有 listener 時 exit 1 且 Output 鍵包含 `dev server(s) listening on port(s) 5174, 8789`；
  在 `.cursor/rules/041-tdd.mdc` 注入 `commit 由 agent 自行 git push 送出` 後 `check-release-authority.mjs` exit 1 且指名該行，移除探針後 exit 0
- `pnpm typecheck`：exit 0；`pnpm lint`：exit 0（0 errors、4 warnings）
- `pnpm test`：34/35 檔、242/242 tests 通過；既有 `scripts/local-payload.test.ts` 因 jsdom `TextEncoder instanceof Uint8Array` 環境不相容失敗（與本次改動無關）

### CI 建置失敗修正：architecture-studio tsconfig 排除測試檔（2026-12-28）

- **根因**：CI（`pnpm build:worker` → `prebuild:worker` → `build-demos.mjs` → demo `npm run build` = `tsc && vite build`）
  在 `apps/demos/architecture-studio` 下用 `npm install` 裝獨立套件；`tsconfig.json` 的 `include: ["src"]`
  把新增的 `WorksSection.test.tsx` 納入 `tsc`，但 demo 的 `package.json` 沒有 `@testing-library/react`。
  本機能過是因為 Node 向上查找到 root pnpm workspace 的 `@testing-library/react`（React 19），
  而 demo 自身是 React 18，把 `@testing-library/react` 加進 demo 還會引發雙 React 版本的
  `Objects are not valid as a React child`，因此不應把測試依賴塞進 demo production 依賴。
- **修正**：`apps/demos/architecture-studio/tsconfig.json` 加
  `"exclude": ["src/**/*.test.ts", "src/**/*.test.tsx"]`，讓 `tsc && vite build` 只檢查正式原始碼；
  測試仍由 `pnpm test`（Vitest + root RTL）執行。
- **驗證**：demo `npm run build` exit 0（`index-BAYZvzMV.js`）、`pnpm test` 44/44 pass、
  `pnpm typecheck` exit 0、`node scripts/check-all.mjs` 10/10 PASS、CI-like isolated `tsc` exit 0。
- **防護落地**：新增第 11 支 gate `scripts/check-demo-tsconfig.mjs`（排除測試檔 +
  正式原始碼僅 import 已宣告套件），接進 `check-all.mjs` 與根 `package.json`；
  同步 030／041／042／043／`AGENTS.md` 與 feedback
  `runs/feedback/20261228-demo-tsc-includes-test-files.md`。


