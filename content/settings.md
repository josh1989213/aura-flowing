---
# Settings global content, both locales.
# English keys are the field names; a zh-prefixed key is the zh-TW value.
# Rows of localized arrays (skills, processSteps) declare an id once; the
# seed appends -zh for the zh-TW row because the row id is one primary key
# shared by all locales (reusing it fails with a UNIQUE constraint error).
# Paragraphs inside a rich-text field are separated by ||.

tagline: Ink, indigo, flow, space, seep
zhTagline: 墨、藍、流、間、滲

siteName: AURA FLOWING
zhSiteName: AURA FLOWING

aboutIntro: I build interactive web experiences: motion engineering, real-time 3D and the frontend systems that hold them together.||Freelance, based in Taipei, working remotely with teams anywhere.
zhAboutIntro: 我做互動網頁體驗：動效工程、即時 3D，以及把兩者撐起來的前端系統。||自由接案，定居台北，與各地團隊遠端合作。

skill1Id: skill-motion
skill1Name: GSAP / ScrollTrigger
zhSkill1Name: GSAP / ScrollTrigger
skill1Note: Scroll narratives and interaction choreography
zhSkill1Note: 滾動敘事與互動編排
skill1Level: 92

skill2Id: skill-webgl
skill2Name: three.js / WebGL
zhSkill2Name: three.js / WebGL
skill2Note: Ink-wash scenes, particles, instanced geometry
zhSkill2Note: 墨暈場景、粒子、實例化幾何
skill2Level: 80

skill3Id: skill-frontend
skill3Name: React / Next.js
zhSkill3Name: React / Next.js
skill3Note: App Router, server components, Payload CMS
zhSkill3Note: App Router、server components、Payload CMS
skill3Level: 90

skill4Id: skill-typescript
skill4Name: TypeScript
zhSkill4Name: TypeScript
skill4Note: End-to-end types from schema to UI
zhSkill4Note: 從 schema 到 UI 的端到端型別
skill4Level: 88

skill5Id: skill-performance
skill5Name: Performance
zhSkill5Name: 效能
skill5Note: Core Web Vitals, profiling, adaptive rendering
zhSkill5Note: Core Web Vitals、效能剖析、自適應渲染
skill5Level: 84

processStep1Id: step-brief
processStep1Title: Brief
zhProcessStep1Title: 需求訪談
processStep1Note: What the site must achieve, who reads it, what "done" means.
zhProcessStep1Note: 先聊清楚網站要達成什麼、給誰看、怎樣算完成。

processStep2Id: step-quote
processStep2Title: Proposal & quote
zhProcessStep2Title: 提案與報價
processStep2Note: An approach and scope, agreed together, aiming for a deal that satisfies both sides.
zhProcessStep2Note: 提出做法與範圍，與您互相協議，目標是雙方都滿意的局面。

processStep3Id: step-contract
processStep3Title: Contract
zhProcessStep3Title: 合約簽訂
processStep3Note: Scope, timeline, fees and payment terms in writing; work starts once both sides sign.
zhProcessStep3Note: 把範圍、時程、費用與付款方式寫成合約，雙方簽訂後才動工。

processStep4Id: step-deposit
processStep4Title: Deposit
zhProcessStep4Title: 訂金
processStep4Note: With the contract signed, a deposit secures the slot so the project can begin.
zhProcessStep4Note: 合約簽訂後收取訂金，確保專案可以正式展開。

processStep5Id: step-build
processStep5Title: Build
zhProcessStep5Title: 開發
processStep5Note: A progress report every week; each milestone is signed off before the next one starts.
zhProcessStep5Note: 每週寄出進度報告；每個里程碑驗收後才進入下一關。

processStep6Id: step-handover
processStep6Title: Final payment & handover
zhProcessStep6Title: 尾款與交付
processStep6Note: Payment terms are flexible: pay and receive at each milestone, or settle the balance after final sign-off; agreed in the contract.
zhProcessStep6Note: 付款方式可以協調：逐個里程碑驗收付款並交付，或全部驗收後一次結清尾款再交付，合約中談定。

seoTitle: AURA FLOWING - interactive portfolio
zhSeoTitle: AURA FLOWING — 互動作品集
seoDescription: Interactive demo projects, motion engineering and real-time 3D.
zhSeoDescription: 互動展示專案、動效工程與即時 3D。
---
