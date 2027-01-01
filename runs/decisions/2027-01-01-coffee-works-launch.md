# Decision：咖啡杯 Demo 第二十輪（正式站連結上線：hover 影片轉檔＋作品卡文案）

## 背景

使用者要求咖啡 demo 頁可在正式站被連結，並提供 `/works` hover 影片原始檔 `C:\Users\user\Desktop\0101.mp4` 與作品卡文案新方向（咖啡館的景色、優雅、緩慢，帶入咖啡杯、流動的咖啡、棲鳥、輪船、建築光影）。

查證結果：

- **程式接線已齊**：`content/projects/coffee-brand.md` 已有 `demoSlug: coffee-roastery`、`demoKind: embedded`、`status: published`；`ProjectCard` 以 `isDemoReady` 判定；`/demo/[slug]` 路由與 `build-demos.mjs` 複製皆已存在，前一 commit 已 push 觸發 Workers Builds。
- **正式站仍顯示 Coming soon 與舊文案**：實抓 `aura-flowing.com/works` 顯示 "Warm paper and deep sumi…"＋Coming soon，`/demo/coffee-brand` 回 Coming soon 頁。肇因是正式 D1 仍為舊列，未以新 frontmatter seed，而非程式缺線。
- **原始影片不符規則 051**：`0101.mp4` 為 H.264 1400×720@30fps、3.018 秒、含 AAC 音軌、約 3.53 MB；規則 051 要求 MP4/H.264/yuv420p/faststart/無音軌/3 秒/CRF 30/<500 KB。
- **現行作品卡文案已與 demo 脫節**：仍寫六頁報紙翻頁、Huila/Guji 菜單與 Left Bank Special 配方，但 demo 已改為杯獨白十分段（15:30–17:00 河岸午後）。

## 選項與決定

- **影片落點（使用者裁定）**：`0101.mp4` 轉為 `content/media/coffee-roastery-preview.mp4` 取代現行 `coffee-roastery-preview.webm`（全 repo 唯一引用僅 `coffee-brand.md` 的 `cardVideo`，改指後刪除 webm）。不另加 scale/crop：已知良好預覽同為 1400×720，卡片以 `object-cover` 裁切；體積超標才調高 CRF。poster `cover: coffee-roastery-preview.webp` 維持不動。
- **文案範圍（使用者裁定）**：只改作品卡 `content/projects/coffee-brand.md`（summary/zhSummary、designConcept/zhDesignConcept、tech、interactions/zhInteractions、正文英中兩段），朝景色/優雅/緩慢主軸並帶入咖啡杯、流動咖啡、棲鳥、輪船、建築光影；demo 內三語 locale 詩句不動。不動 `demoSlug`/`demoKind`/`slug`/`zhSlug`/`cover`/`status`。
- **上線邊界（052/045/046）**：本機 seed＋目視由 agent 執行；commit/push 須使用者明確下達後 agent 代為限定範圍執行；正式站 seed（寫入正式 D1/R2）一律禁止 agent 執行，由使用者以環境變數（帳密不存檔）執行 `SEED_BASE_URL=https://aura-flowing.com`＋`SYNC_SECTIONS=projects,media`。程式無改動，故內容上線不需重新部署，只需正式站 seed。

## 影響

- `content/media/coffee-roastery-preview.mp4` 新建、刪除 `coffee-roastery-preview.webm`；`content/projects/coffee-brand.md` 改 `cardVideo` 並改寫英中文案。
- `specs/022-coffee-cup-reflection/tasks.md` 補第十九輪以外之第二十輪 T-123–T-128。
- 不動：本站程式碼（ProjectCard、demo 路由、build-demos）、demo 原始碼與三語詩句、正式站密碼不入任何檔案。
