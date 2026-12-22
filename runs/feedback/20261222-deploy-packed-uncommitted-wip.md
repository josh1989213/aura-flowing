# 教訓：deploy 只打包現成產物，工作區的 WIP 會一起上線

## 事實

`opennextjs-cloudflare deploy` 不會重新建置，它只打包當時的 `.open-next`。
我在 dev server 還開著時重建，`.next` 被兩個程序同時寫入而壞掉，
清掉 `.next` / `.open-next` 重建才過。但工作區當時還有未提交的 WIP
（`MaskHeading`、`lib/motion`、`messages/*.json`），它們一起被推上正式站，
首頁開始 500。

## 造成的後果

- `https://aura-flowing.com/` 與 `/zh-TW` 從 13:01 UTC 起回 500
- 我在同一段時間內又部署了兩次，把壞掉的版本延續下去
- 直到退回上一個正常版本（`10b58444`）才恢復

## 怎麼避免

1. **部署前先 `git status --short`**。工作區不乾淨就先 stash，
   或明確確認哪些改動要一起上線。
2. **部署的產物必須能對應到某個 commit**。`deploy` 前記下 `git rev-parse HEAD`，
   工作區不乾淨時不要直接 deploy。
3. **dev server 開著時不要跑 production build**，兩者共用 `apps/web/.next`。
4. 隔離問題時，用 `git stash` 把 WIP 拿掉、從 committed HEAD 重建，
   而不是在混合狀態下猜。
5. 部署後**一定**驗證 `https://aura-flowing.com/` 與 `/zh-TW` 都是 200，
   不只看 wrangler 的 exit code。
6. 出事時先退回上一個正常版本（`wrangler versions deploy <id>@100% --yes`），再查原因。

## 參照

- `decideLogs/01-deployment.md` — 部署流程
- `.cursor/rules/042-verification.mdc` — 完工前驗證
