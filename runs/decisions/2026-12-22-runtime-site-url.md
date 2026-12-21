# Decision：把 NEXT_PUBLIC_SITE_URL 設為 Worker runtime var

## 背景

正式站兩次在成功部署後又被另一筆 wrangler 部署覆蓋，回到 build-time
沒有 `NEXT_PUBLIC_SITE_URL` 的 bundle。結果 `siteUrl()` 回 `null`，
robots 回 `Disallow: /`、sitemap 回空 `<urlset>`、GSC 報「一般 HTTP 錯誤」。
只靠 build 時指定 env 無法防止後續部署把正式站變回保護模式。

OpenNext 的 runtime init 會先把 Cloudflare Worker bindings（`env`）寫入
`process.env`，再用 build-time 的 `next-env.mjs` 補缺口（`??=`），
所以 runtime var 的優先序高於 build-time 值。

## 選項與決定

- 選項 A：每次部署都手動帶 build-time env，並要求所有 agent 比照辦理。
- 選項 B：在 `apps/web/wrangler.jsonc` 宣告
  `vars.NEXT_PUBLIC_SITE_URL=https://aura-flowing.com`，讓 worker binding
  在 runtime 注入，任何 bundle 都讀得到正式網域。
- **決定**：選項 B（消除人為部署流程依賴；生態系既有優先序保證 runtime 覆蓋 build-time）。

## 影響

- `apps/web/wrangler.jsonc` 新增 `vars` 區塊。
- 本機 `wrangler dev` 也會拿到正式 URL，是本機 dev 與正式站一致的行為；
  本機 next dev 仍由 `.env` / shell env 決定（皆是正式 URL）。
- 若未來更換正式網域，必須同步更新 wrangler vars、`.env`、`decideLogs/09-seo.md`。
- 部署後 Cloudflare Worker settings 的 bindings 會多一筆 plain_text。
- 不受後續沒有 build-time env 的部署影響；robots / sitemap / canonical
  不再退化成保護模式。
