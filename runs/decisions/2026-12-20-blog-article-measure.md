# Decision：部落格文章頁的閱讀寬度與行內程式碼樣式

## 背景

文章頁（`/blog/[slug]`）在桌機上標題與內文全擠在左側一條細線。根因有兩層：

1. 頁面上 header、正文、標籤、WhatsApp CTA、上下篇全部寫死 `max-w-[40ch]`。
2. `ch` 是拉丁字母「0」的寬度，中文用 `40ch` 一行只放得下約 20 個漢字，
   在 1440px 容器裡看起來像被壓扁。

另外行內程式碼是 `bg-sumi-800`（近黑底）卻沿用繼承的 `--sumi-text`（墨字），
形成黑底黑字，必須選取反白才看得到。

## 選項與決定

- 選項 A：維持 40ch 不動，只改間距 → 不解決「擠成一條線」。
- 選項 B：改成 12 欄格線，左 metadata 欄 + 右閱讀欄 → 結構更豐富，
  但這次只是 UI 修正，不需要重做版面骨架。
- **決定：選項 C（單純加寬，維持左對齊）**
  - 正文／標籤／CTA／上下篇：`max-w-[65ch]`
  - 標題：`max-w-[52rem]`（約 1.3 倍正文寬），長標題自然斷行、靠左
  - 全域中文段落：`max-width: 40em`（≈ 40 個漢字）取代 `40ch`
- **行內程式碼**：`bg-border-on-light`（淡米底）+ `text-sumi-text`（墨字），
  區塊程式碼 `pre` 維持 `bg-sumi-900` + `text-ink-300` 不動。

## 影響

- `apps/web/app/(frontend)/[locale]/(site)/blog/[slug]/page.tsx`
- `apps/web/app/(frontend)/globals.css`（中文段落行寬，全站生效；
  首頁等頁面多數段落自帶 `max-w`，不受影響）
- `apps/web/components/blog/RichText.tsx`（行內程式碼）
- 文件同步：`design-system/pages/blog.md`、`design-system/MASTER.md` 4.3、
  `.cursor/rules/010-visual-system.mdc`
