# Decision：repo-first 內容流程與正式站 admin 上線

## 背景

正式站的 D1 是空的（users / posts / projects 皆 0），首頁的「精選作品」與
「最新文章」因 SSG 在 build 時就讀不到資料而整段消失。同時希望之後的內容由
Cursor 寫好、提交進 repo，再同步到 CMS，而不是在後台手打。

首次註冊 admin 時還撞到一個 Workers 限制：`first-register` 回 500，
observability 日誌顯示
`This environment does not support 600000 PBKDF2 iterations for password hashing`。

## 選項與決定

- 選項 A：只在後台手動建立內容。
- 選項 B：內容存在 CMS，repo 不保存。
- **決定**：選項 C，repo 為準。`content/posts/*.md`、`content/projects/*.md`、
  `content/media/` 是內容的來源；`pnpm --filter web sync:content` 以 slug upsert
  到 CMS。理由：內容可以 diff、可以 review、可以跟著程式碼一起提交，
  而且 CMS 仍是最終顯示層。

配套決定：

- **`auth.passwordHashIterations: 100_000`**：Workers 只支援到 100,000 次
  PBKDF2 迭代，Payload 預設 600,000。這是正式站註冊失敗的根因，不是網路問題。
- **Settings 的聯絡資訊不覆寫**：`seed.ts` 只在提供 `SEED_EMAIL` / `SEED_WHATSAPP`
  時才寫入，避免示範內容蓋掉正式站的 email 與 WhatsApp。
- **zh-TW 陣列帶固定 id**：`skills` / `processSteps` 的陣列列由兩個語系共用，
  zh-TW 更新若省略 id，Payload 會產生新 id 並撞 primary key。
- **Markdown → Lexical 自己寫**：`lib/lexical-from-markdown.ts` 只支援實際用到的
  區塊（段落、h2/h3、引言、清單、程式碼），不引入整個編輯器相依。
- **維持 SSG**：內容更新後重新部署，而不是改成全動態。
- **密碼不進 repo**：admin 帳密只存在使用者端，由 `SEED_ADMIN_EMAIL` /
  `SEED_ADMIN_PASSWORD` 環境變數帶入。

## 影響

- 首頁、`/works`、`/about`、`/contact` 的內容更新需要一次重新部署；
  文件見 `decideLogs/07-i18n-routing.md`。
- `apps/web/scripts/seed.ts` 不再持有內容資料，改由 `content/` 與
  `scripts/sync-core.ts` 共用同步邏輯。
- 新增 `content/` 目錄成為內容的唯一入口；`apps/web/public/demos/` 仍是建置產出。
- 之後新增內容的流程：寫 `content/**/*.md` → `sync:content` → 需要時重新部署。
