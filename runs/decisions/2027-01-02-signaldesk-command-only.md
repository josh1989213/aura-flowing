# Decision：SignalDesk 改為 Command-only 單一視圖與 3D 決策翻卡

## 背景

使用者實測 SignalDesk 後回報兩點：(1) `Workbench`／`Command` 切換在操作上感覺不出功能差異；(2) 跑完 Run 按 Approve 後畫面只剩 TopBar、Inspector、縮放 pill 與戳印。

現場以 Playwright 驗證根因：兩模式共用同一份狀態機、Inspector、Terminal 與節點卡，實際只差畫布底色與 Command 三張統計卡；而 TopBar 的 `Approval pending · N-07` chip 呼叫 `setMobileTab('inspect')`，這個手機頁籤狀態在桌機也控制 `.canvas-viewport`／`.terminal-drawer` 的 `display: none`，`onApproval()` 又沒還原，造成畫布與 8 個節點永久消失且桌機無 `MobileTabs` 可切回。

## 選項與決定

- **模式裁切**：選項 A 保留雙模式但強化 Command 差異／選項 B 為 Command 加獨立互動（篩選／鑽取）／**決定：選項 C 拿掉切換，只留下 Command 深藍藍圖**。理由：使用者已明確表示感受不到差異，與其為兩個相似畫面再堆功能，不如收斂成單一、清楚的 Command 監控視圖，並讓三張統計卡常駐承擔總覽。
- **核准後回饋**：選項 A 回畫布並給完成回饋／B 只修回畫布／C 桌機一律顯示畫布／**決定：選 A＋C 精神和並**：`showCanvas`／`showInspect`／`showLogs` 在 `>=768px` 一律為 true，並在 `onApproval` 與 `locateNode` 設 `setMobileTab('canvas')`，從根源避免手機頁籤狀態藏掉桌機面板；完成時給予可見回饋。
- **立體登場**：提供 3 種方案（A 藍圖戳印翻卡／B 空間深度堆疊／C 立體印章落印），**決定：選項 A 藍圖翻卡**。以 `perspective: 900px` + `rotateX(-72deg → 0deg)` + `translateZ(-60px → 0)` + `scale(0.88 → 1)` 520ms `power3.out` 進場、停駐 2.5s、240ms 收回，讓人一眼注意到「人已經做了決定」；`prefers-reduced-motion` 直接靜態顯示，不違反動效預算。

## 影響

- 移除 `Mode` 型別、`TopBar` 的 `.mode-switch`、`SpaceLayer` 的 `mode` prop；App root 固定 `command-mode app-root`，`CommandOverview` 常駐。
- 新增 `domain/decision-card.ts` 純函式與 `components/DecisionFlipCard.tsx`；`onApproval` 觸發翻卡並飛向 delivery。
- 同步 `specs/002-demo-repertoire/ai-outbound-workspace/uiux-spec.md`（demo 設計唯一來源）、`specs/002-demo-repertoire/spec.md` FR-012、`specs/023-ai-outbound-workspace/spec.md` FR-002／FR-007／FR-007a／FR-016 與 `content/projects/saas-dashboard.md` 中英展示文案，消除雙模式殘留描述。
- 更新 `scripts/verify-signaldesk.mjs`、重建 `apps/web/public/demos/ai-outbound-workspace/`，並重錄 3 秒卡片影片與 poster。
