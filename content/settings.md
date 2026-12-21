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
processStep2Title: Quote
zhProcessStep2Title: 報價
processStep2Note: Scope, timeline, fixed price or a range with assumptions listed.
zhProcessStep2Note: 範圍、時程，固定價或附假設條件的區間價。

processStep3Id: step-build
processStep3Title: Build
zhProcessStep3Title: 開發
processStep3Note: Design system first, then pages in reviewable increments.
zhProcessStep3Note: 先立設計系統，再以可審查的增量交付頁面。

processStep4Id: step-handover
processStep4Title: Handover
zhProcessStep4Title: 交付
processStep4Note: Deploy, CMS training, and maintenance terms.
zhProcessStep4Note: 部署、CMS 教學，以及後續維護條件。

seoTitle: AURA FLOWING - interactive portfolio
zhSeoTitle: AURA FLOWING — 互動作品集
seoDescription: Interactive demo projects, motion engineering and real-time 3D.
zhSeoDescription: 互動展示專案、動效工程與即時 3D。
---
