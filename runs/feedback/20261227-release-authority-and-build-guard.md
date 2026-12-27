# Feedback：送出授權與 production build 守衛未接線

## 背景

建築事務所改版後，使用者在正式站看不到變化；同時本機反覆出現
`Cannot find module './vendor-chunks/lexical.js'`，dev servers 被撞壞、
`.next` 必須手動清除。使用者明確要求：commit / push 必須由本人下達，
且不該由本機 production build 干擾開發環境。

## 根因

1. 規則與 skills 把 `git commit`（`aura-self-improvement` Step 4）、
   `pnpm --filter web build:worker` + `npx wrangler deploy`（046、
   `aura-blog-post`、`aura-inspiration-post`）寫成 agent 流程，沒有送出授權界線。
2. `042-verification.mdc` 與 `AGENTS.md` 7.4 把 `pnpm build` 列為常態完工驗證，
   但 `045-local-dev.mdc` 三之一節禁止 dev server 開著時跑 production build；
   兩條規則互相矛盾，且沒有 listener 守衛接線。
3. Workers Builds 已由 GitHub push 自動建置部署（`prebuild:worker` 會建 demos），
   本機 `build:worker` + `check-prod-parity.mjs` 的舊慣性是多餘的撞損來源。

## 修法

新增 `.cursor/rules/052-release-authority.mdc`（alwaysApply）確立「agent 一律不自行
commit / push / deploy」，同步修正 AGENTS.md 4.5／7.4／7.5／8／9 與 042/045/046/
020/040/041/030 及 6 個 skills。新增 `scripts/build-guard.mjs` 探測 5174／8789 並
接進根與 `apps/web` 的 `build`／`prebuild:worker`；新增
`scripts/check-build-guard.mjs`、`scripts/check-release-authority.mjs` 並接進
`check-all.mjs`（10 gates）。

## 學習

宣告禁止不等於接線。`runs/feedback/20261224-seed-breaks-dev-webpack.md` 已提過
「要有 listener 守衛或 gate」，但只接了 seed 沒接 build。凡是「不能同時跑」的
制片約束，都要在指令入口用 listener 守衛直接擋；凡是「誰可以送出」的授權，
都要寫成 alwaysApply 紅線並用靜態 gate 防止規則回退。
