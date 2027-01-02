---
title: AI agents workflow SaaS Demo
zhTitle: AI agents 工作流 SaaS Demo
slug: saas-dashboard
zhSlug: SaaS 儀表板
industry: saas
order: 3
featured: true
demoSlug: ai-outbound-workspace
demoKind: embedded
cover: ai-outbound-workspace-preview.webp
cardVideo: ai-outbound-workspace-preview.mp4
tags: [gsap, three.js]
tech: [AI agents workflow built as a deterministic 8-node pipeline, GSAP single-timeline Run with camera flights and 3D decision flip card, Lazy-loaded Three.js dual-grid shader and InstancedMesh data packets, Human approval gate with real state changes, Blueprint engineering drawing UI with collapsible toolbar and mobile stats chip]
interactions:
  - Drag a node => Fixed wiring follows from shared world coordinates; pan and zoom the blueprint
  - Tune Fit / Intent / Timing weights, threshold and tone, then Run => 312 raw candidates dedupe to 116, get scored, pass suppression and become evidence-backed drafts
  - Approve, Revise v2 or Skip at the human gate => Draft status, delivery queue and terminal log change, with a 3D blueprint flip card
  - Open Reports or click a Command stat / log line => Live parameter theater updates the charts, or the camera flies to its node
zhInteractions:
  - 拖曳節點 => 固定接線由共用 world 座標即時跟隨；可平移縮放圖紙
  - 調整 Fit／Intent／Timing 權重、門檻與語氣再按 Run => 312 筆原始候選去重為 116 筆，經加權評分與抑制閘門產出附證據草稿
  - 在人工核准閘門按核准／退回 v2／略過 => 草稿狀態、寄送佇列與終端 log 真實更新，並立體翻出 3D 藍圖決策卡
  - 切換 Reports 或點 Command 統計卡／log 行 => 即時參數劇場更新圖表，或鏡頭飛向對應節點
summary: AI agents workflow SaaS Demo — SignalDesk turns 312 raw candidates into reviewable, evidence-backed outbound drafts through a playable deterministic agent pipeline.
zhSummary: AI agents 工作流 SaaS Demo——SignalDesk 以可實際操作的確定性 agent 管線，把 312 筆原始候選整理成附證據、可供人工核准的業務開發草稿。
designConcept: "GSAP + Three.js divide the work cleanly: GSAP drives one Run timeline, camera flights to nodes, the 3D blueprint decision flip card and Reports' live parameter theater; lazy-loaded Three.js draws the analytic dual-grid shader, single-geometry wiring and up to 120 InstancedMesh data packets, with an SVG fallback for reduced motion or missing WebGL. UI/UX follows a Command navy engineering blueprint: 1px lines, zero radius and zero shadow, N-01…N-08 drawing numbers and icp_v14 / scoring_v2.4 version stamps, a collapsible categorized node toolbar, edge handles on tablet and collapsible mobile stats chips so the canvas stays the protagonist."
zhDesignConcept: 「GSAP + Three.js 分工明確：GSAP 負責單一 Run 時間軸、鏡頭飛向節點、3D 藍圖決策翻卡與 Reports 即時參數劇場；延遲載入的 Three.js 繪製解析式雙層格線著色器、單一幾何接線與最多 120 個 InstancedMesh 資料包，並在減少動態或無 WebGL 時降級 SVG。UI/UX 採 Command 深藍工程圖紙取向：1px 線、零圓角零陰影、N-01…N-08 圖號與 icp_v14／scoring_v2.4 版本戳記、可收合的分類節點工具列、平板邊緣把手與手機折疊統計晶片，讓畫布始終是主角。」
status: published
---

This is **SignalDesk — AI agents workflow SaaS Demo**: a fixed-viewport workbench you can actually operate, showing how a professional signal-to-outbound agent pipeline feels. It is a deterministic simulation — no real APIs, no emails sent, no CRM connected.

## The AI agents workflow

Eight fixed-wiring nodes (N-01…N-08) form one deterministic pipeline: ICP definition, deduplication, enrichment, multi-factor scoring (`Fit + Intent + Timing + Accessibility − Risk`), suppression and compliance gate, evidence-backed draft generation, human approval gate, then CRM / delivery sync. Adjust the Fit / Intent / Timing weights, qualified threshold and draft tone in the inspector, press **Run**, and watch 312 raw candidates become 116 scored accounts, gated drafts and a live terminal log. Approve, Revise v2 or Skip at the approval gate writes a real state change into the delivery queue and flips out a 3D blueprint decision card.

## What GSAP and Three.js do

**GSAP** owns orchestration and camera choreography: a single timeline sequences the Run step by step, `flyToNode` tweens the camera from a Command stat or log line, the decision card flips in 3D, and Reports tweens live parameters across the charts. **Three.js** owns the spatial layer: it is lazy-loaded to draw the analytic dual-grid blueprint shader, single-geometry wiring, account clusters with risk tinting and one `InstancedMesh` for up to 120 data packets flowing along active edges. Under `prefers-reduced-motion: reduce` or when WebGL is unavailable, Three.js is not loaded and the same navy blueprint renders in SVG with no visual break.

## UI/UX direction

The visual language is a **Command navy engineering blueprint** — deep navy paper, blueprint-blue 1px lines, zero border-radius and zero shadow. Drawing numbers (N-01…N-08), version stamps (`icp_v14` / `scoring_v2.4`) and a bottom-right stamp stating plainly "fictional product demo · no real data" make the workbench read like a real tool rather than a decorative mockup. A categorized node toolbar collapses when not in use, tablet uses an edge handle, and mobile stats fold into compact chips so every viewport gives the canvas room to breathe.

<!--:zh-TW-->

這是 **SignalDesk — AI agents 工作流 SaaS Demo**：一個固定視窗、可以動手操作的工作台，呈現專業「訊號到業務開發」agent 管線該有的樣子。它是確定性模擬——不接真實 API、不寄信、不連 CRM。

## AI agents 工作流

八個固定接線節點（N-01…N-08）組成一條確定性管線：ICP 定義、去重、資料 enrichment、多因子評分（`Fit + Intent + Timing + Accessibility − Risk`）、抑制與合規閘門、附證據草稿生成、人工核准閘門，再到 CRM／寄送同步。在檢查器調整 Fit／Intent／Timing 權重、合格門檻與草稿語氣後按 **Run**，312 筆原始候選會變成 116 筆已評分帳戶、經閘門篩選的草稿與即時終端 log；在核准閘門選擇核准／退回 v2／略過，會真實改寫寄送佇列並立體翻出 3D 藍圖決策卡。

## GSAP 與 Three.js 的角色

**GSAP** 負責編排與鏡頭：單一時間軸逐步執行 Run，點 Command 統計卡或 log 行時以 `flyToNode` 飛向對應節點，決策卡以 3D 翻轉登場，Reports 則以補間即時改寫圖表參數。**Three.js** 負責空間圖層：延遲載入後繪製解析式雙層格線藍圖著色器、單一幾何接線、帶風險著色的帳戶集群，以及單一 `InstancedMesh` 承載最多 120 個沿活躍接線流動的資料包。在 `prefers-reduced-motion: reduce` 或 WebGL 不可用時不載入 Three.js，由 SVG 以同一套深藍點線畫法無縫降級。

## UI/UX 設計取向

視覺語言是 **Command 深藍工程圖紙**：深藍底、圖紙藍 1px 線、零圓角、零陰影。圖號（N-01…N-08）、版本戳記（`icp_v14`／`scoring_v2.4`）與右下角如實標示「虛構產品展示，不傳送真實資料」的藍圖戳印，讓工作台讀起來像真正的專業工具，而非裝飾性假畫面。分類節點工具列可收合，平板改用邊緣把手，手機統計收成緊湊晶片，讓各種視窗都把空間留給畫布本身。
