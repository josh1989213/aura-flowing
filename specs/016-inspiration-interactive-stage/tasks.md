# 任務清單：靈感庫互動舞台

**對應計畫**：[`plan.md`](plan.md)
**任務級距**：L3 Heavy

- [x] 1. `content/inspirations/card-stack-3d.md` 標題改為 `Card Stack 3D` / `卡片堆疊 3D`，`zhSlug` 改 `卡片堆疊3D`，摘要與 caption 改寫成操作步驟
- [x] 2. `content/inspirations/card-stack-3d.md` 內文加「怎麼玩」段落，英中同步
- [x] 3. 寫 failing test：`progressFromPointer`、`advanceProgress`（7 個案例，確認 RED）
- [x] 4. `apps/web/lib/motion/card-stack.ts` 實作兩個純函式
- [x] 5. 重跑測試確認 GREEN（20/20）
- [x] 6. `CardStack3D.tsx`：`draw(progress)` 抽出；`preview` 改指標追隨並保留 `budgetMs`；`pinned=false` 改互動模式（指標、點擊、鍵盤、sr-only 說明、`tabIndex`／`role`／`aria-label`）；`pinned` 維持 ScrollTrigger
- [x] 7. `typecheck`、`lint` 通過
- [x] 8. 新增 `.cursor/rules/050-inspiration-authoring.mdc`
- [x] 9. 新增 `.cursor/skills/aura-inspiration-post/SKILL.md`
- [x] 10. `AGENTS.md` 規則與技能索引各加一列，4.5 加紅線
- [x] 11. `046-content-publishing.mdc` 註明只管 `/blog`；`aura-blog-post` Step 0 導向靈感庫流程
- [x] 12. `design-system/pages/inspiration.md`：AEO 第 1 條、舞台互動說明、demo 清單
- [x] 13. `design-system/DECISIONS.md` 新增 `UX-030` 與目錄列
- [x] 14. `runs/decisions/2026-12-24-card-stack-interactive.md`
- [x] 15. `specs/016-inspiration-interactive-stage/plan.md` 與本檔
- [x] 16. `check:rules` 通過（14 rules / 7 skills）
- [ ] 17. 本機同步並目視兩語系頁面、展牆 hover、舞台互動、reduced-motion
- [ ] 18. `pnpm test`、`pnpm check`、`pnpm build`
- [x] 19. 負向探針：不存在的 `inlineKey` 顯示 fallback
- [ ] 20. 部署、刪除正式站舊 `/blog/card-stack-3d`、同步正式站並驗證（需正式站密碼）

## 2026-12-24 視覺修正（card_stack_visual_fix）

- [x] 21. `card-stack.ts`：改 `progressFromVertical`、新增 `previewProgress`，7 個新案例 RED → GREEN（24/24）
- [x] 22. `CardStack3D.tsx`：重建五張和紙色中央朱印 01–05 卡片，比照封面 `deckLayers`
- [x] 23. `preview` 改均速 3 秒抽走 1–2 張，移除 `pointermove` 跳轉
- [x] 24. `pinned=false` 改右側靛藍捲軸 bar（拖曳、點擊、鍵盤、slider ARIA）
- [x] 25. 同步 `content/inspirations/card-stack-3d.md`、`design-system/pages/inspiration.md`、`DECISIONS.md` UX-030、`.cursor/rules/050`、`specs/016/plan.md`
- [x] 26. 新增 `runs/decisions/2026-12-24-card-stack-scrollbar.md`
- [ ] 27. headless Chrome 目視展牆 hover 與舞台捲軸 bar 截圖
- [ ] 28. 全套 gate、test、typecheck、lint、build

## 2026-12-24 內文主軸重寫（card_stack_copy_rewrite）

- [x] 29. `content/inspirations/card-stack-3d.md` 英中內文改為「捲軸 bar 是一種預算」＋「Hover 是定時預覽」，修正 6 處與實作矛盾
- [x] 30. `runs/decisions/2026-12-24-card-stack-copy-rewrite.md`
- [ ] 31. gates、本機同步、正式站同步並驗證英中兩頁
