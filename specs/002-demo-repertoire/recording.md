# 規格：卡片影片錄製腳本 `scripts/record-demos.mjs`

**狀態**：規格已定，實作待 demo 建置完成後（P4）
**建立日期**：2026-12-15
**父規格**：[spec.md](./spec.md)
**相關決策**：`design-system/DECISIONS.md` UX-025

---

## 目的

`/works` 與首頁精選的 demo 卡片需要一段短影片作為 hero，並支援 hover scrub。
影片必須可重錄（改了 demo 就重跑一次）、可版本化（產出進 repo 或 R2），
且不依賴人工錄影。

## 輸入

| 輸入 | 來源 |
|---|---|
| demo 清單與 slug | `apps/demos/*` 目錄 |
| 每個 demo 的錄製腳本 | `scripts/record-demos/<slug>.mjs`（每個 demo 一支，選用；沒有就用預設捲動） |
| 本機伺服器 | 每個 demo 的 Vite dev server（`vite --port <port>`） |

## 流程

對每個 demo：

1. 啟動該 demo 的 dev server（或使用已建置的 `apps/web/public/demos/<slug>/`）
2. 以 Playwright 開 Chromium，viewport `1440×900`、`deviceScaleFactor: 1`
3. `browser.newContext({ recordVideo: { dir, size: { width: 1440, height: 900 } } })`
4. 執行錄製腳本：
   - 依序捲動到 demo 的關鍵段落（每個段落停留 1.5–2 秒）
   - 模擬滑鼠軌跡（hover 卡片、左右移動觸發 scrub 類互動）
   - 等待動效結束（用 `page.waitForTimeout` 而非猜測）
5. 關閉 context 取得 WebM
6. `ffmpeg` 轉檔：
   - AV1/WebM（主格式）：`-c:v libsvtav1 -crf 34 -an`
   - H.264/MP4（Safari fallback）：`-c:v libx264 -crf 30 -pix_fmt yuv420p -movflags +faststart -an`
   - poster：取第 1 秒畫面，輸出 WebP 與 JPEG
7. 輸出到 `apps/web/public/media/demo-cards/<slug>.{webm,mp4,webp}`

## 產出規格

| 項目 | 值 |
|---|---|
| 長度 | 8–12 秒 |
| 解析度 | 1440×900（16:10） |
| 幀率 | 30fps |
| 大小 | 每段 < 2 MiB（scrub 時 seek 才不會卡） |
| 音訊 | 無（`-an`） |
| 命名 | `<slug>.webm`、`<slug>.mp4`、`<slug>.webp` |

## 依賴

- `@playwright/test`（devDependency）＋ `npx playwright install chromium`
- 系統安裝 `ffmpeg`（含 `libsvtav1` 與 `libx264`）

## 失敗處理

- 單一 demo 錄製失敗不中斷其他 demo；結束時彙總失敗清單並 exit 1
- 轉檔後大小超過 2 MiB：印出警告與建議的 `crf` 調整值，但**不自動重錄**
  （自動重錄會讓每次結果不一致）
- 找不到 `ffmpeg`：立即 exit 2 並提示安裝方式

## 驗收

- 五段影片皆存在、皆 < 2 MiB、長度在 8–12 秒
- 每段都有對應 poster
- 重跑一次得到的檔案大小誤差在合理範圍（可重現）
- `ffprobe` 確認 codec 為 AV1/WebM 與 H.264/MP4

## 不做

- 不做逐幀精修的動畫錄製（那是 After Effects 的工作）
- 不做字幕或旁白
- 不在 CI 錄製（需要真實瀏覽器與大量時間，改為手動在 P4 執行一次）
