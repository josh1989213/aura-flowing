# Decision：五筆落款回放修復與工具描述擴充

## 背景

上線後本機與正式站的「再看一次」按鈕都沒有作用；使用者另要求在肖像正中央
加入回放按鈕符號，並在第五筆「畫具」描述補上 Next.js、Node.js、Hono 等現代技術棧、
Cloudflare／AWS／Azure／GCP 等 serverless 部署，以及 TypeScript、Tailwind CSS、
PostgreSQL、SQL。

## 選項與決定

- 重播的根因與修復：
  - 根因：`playPortrait()` 對舊 `<video>` 呼叫 `play()` 後 `setReplayCount(n + 1)`
    使 `<video key={replayCount}>` 卸載重建；新元素無 `autoPlay`，且
    `useEffect` 的 `hasAutoPlayed` 守衛已生效，故重播完全不播放。
  - **決定**：移除 `replayCount` 與 `key`，保持同一個 `<video>` DOM node，
    重播時直接 `currentTime = 0` + `play()`；`hasAutoPlayed` 維持「集滿只自動播一次」。
    另以 unmount cleanup `pause()` 釋放媒體。
- 中央回放按鈕：
  - **決定**：影片 `ended` 後在肖像窗正中央顯示 `1px --indigo-300` 方框、
    零圓角零陰影、inline SVG 回放箭頭的按鈕（`--indigo-300` on `--sumi-800`
    對比 6.30，不用朱色、不觸犯白名單），與下方 `[ 再看一次 ]` 共用
    `playPortrait()`；播放中／reduced-motion／`onError` 時不渲染。
- 工具描述：
  - **決定**：雙語 `home.makerStrokes.tools.body` 補入上述技術與平台名稱，
    但明確表述為「工程直覺與落地能力」，**不改成承攬後端或客戶資料庫服務**，
    與 `design-system/pages/home.md` 既有定位界線一致。

## 影響

- `apps/web/components/home/MakerSignature.tsx`、`MakerSignature.test.tsx`
- `apps/web/messages/{zh-TW,en}.json` 的 `home.makerStrokes.tools.body`
- `design-system/pages/home.md` 五筆落款段、`design-system/DECISIONS.md` 的 `UX-031`
- 不新增 Payload schema／欄位，不變動影片檔或 `/api/media/file/maker-portrait.*`
