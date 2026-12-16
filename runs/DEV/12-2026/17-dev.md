# Dev Log — 2026-12-17

## 做了什麼

處理 Workers Builds 失敗（`aura-flowing` 綁 GitHub 的 Worker），並把
首次部署收斂到單一 Worker + 正式網域。

**問題清查**

- Workers Builds 失敗原因：`aura-flowing` 的 build trigger `root_directory` 是 `/`，
  在 monorepo 根目錄跑 `npx wrangler deploy` →
  `[ERROR] The Cloudflare application detection logic has been run in the root of a workspace instead of targeting a specific project.`
  且 `build_command` 為空，沒有先跑 OpenNext build。
- 昨天手動部署建立了第二顆 Worker `aura-web`（`wrangler.jsonc` 的 `name`），
  與綁 GitHub 的 `aura-flowing` 無關，才會有兩顆。
- `aura-flowing.com` zone 已存在但沒有指向 Worker：apex 無 A/AAAA/CNAME；
  `www` 的 CNAME 指向舊 systeme.io 頁面（CloudFront）。

**修正**

- `apps/web/wrangler.jsonc`：`name` 改回 `aura-flowing`；加 `routes` custom domain
  `aura-flowing.com` 與 `www.aura-flowing.com`；跑 `wrangler types`。
- Workers Builds 設定（API PATCH `/accounts/.../builds/workers/<script_tag>`）：
  `root_directory: /apps/web`、`build_command: pnpm build:worker`、
  `deploy_command: npx wrangler deploy`、preview 用 `npx wrangler versions upload`。
- 刪除 `aura-web` Worker；`PAYLOAD_SECRET` 重新設定在 `aura-flowing`。
- 移除 `www` 舊 CNAME；掛上兩個 custom domain（Cloudflare 自動建立 apex/www
  的 placeholder AAAA + 憑證）；zone 層 Redirect Rule 把 www 301 到 apex。

**驗證**

- `https://aura-flowing.com/` → 200、`/api/projects` → 200（`totalDocs: 0`）、
  `/admin` → 200
- `https://www.aura-flowing.com/foo?x=1` → 301 `https://aura-flowing.com/foo?x=1`
- `node scripts/check-all.mjs` → all gates passed

## 結論

部署走單一 Worker `aura-flowing`，由 GitHub push → Workers Builds 自動建置部署；
正式入口是 `https://aura-flowing.com`，`www` 301 導向 apex。
