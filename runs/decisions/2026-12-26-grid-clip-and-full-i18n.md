# Decision：建築事務所 demo 格線裁切與三語完整翻譯

## 背景

使用者回報建築事務所 demo 有兩個問題：

1. 一個動效會把畫面「撐寬」，喜歡該效果但希望不要撐開畫面。
   根因是 `.grid-exposure::before`（12 欄格線）以 `transform: translate(var(--grid-offset-x), var(--grid-offset-y))`
   隨滑鼠移動，而 `.grid-exposure` 與祖先皆無 overflow 裁切，正向位移撐大
   `document.documentElement.scrollWidth`，水平捲動條反覆出現造成閃爍感。
2. i18n 翻譯不完整：`App.tsx` 只有 8 個 key 的 inline 字典，
   Works / Process / Materials / Contact 與語系切換按鈕皆為硬編碼英文，
   `<html lang>` 與 `document.title` 也不隨語系更新。
   規格 `uiux-spec.md` 承諾的 `src/i18n/locales/{en,zh-TW,ja}.json` 並不存在。

## 選項與決定

- **格線撐寬**
  - 選項 A：移除或停用 `GridExposure` 的 RAF 位移。捨棄：使用者明確喜歡該效果。
  - **決定**：保留 `GridExposure.tsx` 所有 RAF / lerp 與 `::before` 的 `translate`，
    只在 [tokens.css](../../apps/demos/architecture-studio/src/styles/tokens.css)
    加 `.grid-exposure { overflow: clip; }` 與 `html, body { overflow-x: clip; }`。
    `clip` 不建立捲動容器，只裁掉超出框的格線，效果完整保留且不撐寬。
- **i18n 範圍**
  - 選項 A：連主站 `DemoShell.tsx` 一起改，讓 `/zh-TW/demo/architecture-studio`
    自動帶 `?lang=zh-TW`。使用者已明確選擇不改主站。
  - **決定**：只修 demo 本身，維持 `?lang=en|zh-TW|ja` 與預設 `en`；
    新增三語 JSON 字典並重構 `App.tsx`，補齊所有可見字串，
    同步 `document.documentElement.lang` 與 `document.title`，
    非法 `?lang=` fallback `en`。Contact 表單只翻譯、不移除（使用者決定）。

## 影響

- 格線視覺位移幅度不變，但不會再超出容器造成水平溢出；
  `.axonometric-offset` 的 1rem 右移仍被 `.demo-section` padding 容納。
- 三語字典與 `uiux-spec.md` 對齊，新增 `src/i18n/locales.test.ts`
  驗證 key 完整性，避免日後漏翻。
- 主站 `/zh-TW/demo/architecture-studio` 仍由 demo 右上角切換語言；
  `decideLogs/07-i18n-routing.md` 的「靜態 demo 不國際化」決策未更動，
  但本 demo 自有三語的事實於 `uiux-spec.md` 明確記錄。
