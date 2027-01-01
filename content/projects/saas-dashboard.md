---
title: SaaS Dashboard
zhTitle: SaaS 儀表板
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
tech: [Blueprint node canvas with draggable fixed-wiring workflow, Deterministic signal scoring & compliance suppression, GSAP single-timeline Run with human approval gate, Lazy-loaded Three.js dual grid shader, InstancedMesh data packets & SVG fallback]
interactions:
  - Drag a node => Wiring follows from shared world coordinates; pan and zoom the blueprint
  - Adjust the three knobs (weights / threshold / tone) and Run => Qualified list, score breakdown and terminal log update deterministically
  - Approve, Revise v2 or Skip at the human gate => Draft status, delivery queue and CRM feedback change with a 3D blueprint flip card, then the full canvas stays visible
  - Click a Command stat or log line => The camera flies to its node; pan and zoom the navy blueprint
zhInteractions:
  - 拖曳節點 => 固定接線由共用 world 座標即時跟隨；可平移縮放圖紙
  - 調三個旋鈕（權重／門檻／語氣）再按 Run => 合格名單、分數拆解與終端 log 以確定性結果更新
  - 在人工核准閘門按核准／退回 v2／略過 => 草稿狀態、寄送佇列與 CRM 回饋真實改變，並立體彈出 3D 藍圖翻卡，畫布完整保留
  - 點 Command 統計卡或 log 行 => 鏡頭飛向對應節點；可自由平移縮放深藍圖紙
summary: SignalDesk — a playable AI outbound workflow workbench where a deterministic signal-to-approval pipeline turns 312 raw candidates into reviewable, evidence-backed drafts.
zhSummary: SignalDesk——一個可實際操作的 AI 業務開發工作流操作台：確定性訊號管線把 312 筆原始候選，整理成附證據、可供人工核准的草稿。
designConcept: "Blueprint engineering drawing in Command navy: deep navy paper and blueprint-blue 1px lines. Nodes carry drawing numbers N-01…N-08, version stamps icp_v14 / scoring_v2.4 and a bottom-right blueprint stamp stating plainly: fictional product demo · no real data. Decisions flip out as a 3D blueprint card. Three.js 與 SVG 備援共用同一套深藍實體點線畫法，降級沒有視覺斷層。"
zhDesignConcept: 「Command 深藍工程圖紙」：深藍底配圖紙藍 1px 線。節點帶 N-01…N-08 圖號、icp_v14／scoring_v2.4 版本戳記與右下藍圖戳印，如實標示「虛構產品展示，不傳送真實資料」；人工決策以 3D 立體翻卡登場。Three.js 與 SVG 備援共用同一套深藍實體點線畫法，降級沒有視覺斷層。
status: published
---

This is the **SignalDesk — AI Outbound Workspace** demo: a fixed-viewport workbench you can actually operate, showing what a professional signal-to-outbound workflow feels like. It is a deterministic simulation — no real APIs, no emails sent, no CRM connected.

## What to try

- Drag any of the eight workflow nodes; fixed wiring follows from shared world coordinates, and you can pan or zoom the blueprint
- Open the inspector and adjust Fit / Intent / Timing weights, the qualified threshold and draft tone, then press **Run**: 312 raw candidates dedupe to 116, get scored (`Fit + Intent + Timing + Accessibility − Risk`), pass the compliance suppression gate, and produce evidence-backed drafts
- At the **Human Approval** gate, choose Approve, Revise v2 or Skip; each writes a real state change into the terminal log and delivery queue, flips out a 3D blueprint decision card, and keeps the full canvas visible
- Click a **Command** stat or log line to fly the camera back to its node; watch data packets flow along the wiring

<!--:zh-TW-->

這是 **SignalDesk — AI 業務開發操作台**展示專案：一個固定視窗、可以動手操作的工作台，呈現專業的「訊號到業務開發」流程該有的樣子。它是確定性模擬——不接真實 API、不寄信、不連 CRM。

## 可以試試

- 拖曳八個流程節點任一個；固定接線由共用 world 座標即時跟隨，也可以平移縮放整張圖紙
- 在檢查器調整 Fit／Intent／Timing 權重、合格門檻與草稿語氣，再按 **Run**：312 筆原始候選去重為 116 筆，經加權評分（`Fit + Intent + Timing + Accessibility − Risk`）、合規抑制閘門，產出附證據的草稿
- 在 **人工核准** 閘門選擇核准、退回 v2 或略過；三種動作都會真實寫入終端 log 與寄送佇列，立體翻出 3D 藍圖決策卡，並保留完整畫布
- 點 **Command** 統計卡或 log 行可讓鏡頭飛回對應節點；觀看資料包沿固定接線流動
