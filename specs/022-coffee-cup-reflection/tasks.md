# Tasks：咖啡杯獨白重寫

**對應**：[plan.md](./plan.md) · 決策 `runs/decisions/2027-01-01-coffee-cup-only.md`、
`runs/decisions/2027-01-01-coffee-visual-fixes.md`
**任務級距**：L3 Heavy
**狀態**：特寫五項修復已規劃，按本表 T-021–T-027 執行

每項可獨立驗收，依序勾選。

---

## 文件與決策

- [ ] **T-001** `runs/decisions/2027-01-01-coffee-cup-only.md` 三段式決策已寫（背景／選項與決定／影響）
- [ ] **T-002** `specs/022-coffee-cup-reflection/plan.md` + `tasks.md` 已建立，不覆寫 021 歷史

## 清空失敗層

- [ ] **T-003** 刪 `NewspaperStack.tsx` 與 `NewspaperStack.test.ts`，`App.tsx` 移除對應 import 與 `flatSection`/`isPageFlat` 耦合
- [ ] **T-004** 刪 `river-backdrop`、`time-spine`、`story-column` JSX 與 `tokens.css` 對應區塊
- [ ] **T-005** `CoffeeCupScene.tsx` 刪 9×9 木桌平面、杯墊 Ring、木紋貼圖載入；刪 `wood-color.webp`、`wood-bump.png`、`scripts/bake-wood-textures.mjs`；陰影改 ShadowMaterial 小接影面或停用接收
- [ ] **T-006** `progress.ts` 改極簡總滾動距來源並改寫 `progress.test.ts`

## i18n 與文案

- [ ] **T-007** i18n 由 `ja` 改 `es`（刪 `ja.json`、新增 `es.json`，`index.ts` 同步）；`?lang=es` 生效
- [ ] **T-008** 三語新增 `segments`（9–10 段、`time`＋`line`＋`axis`）與 `visit`（地址／地圖 alt／假電話／disclaimer），移除舊 `sections`/`masthead`/`times`
- [ ] **T-009** `StoryOverlay` 依 `p` 顯示短詩、15:30→17:00 標籤與 `p>=0.92` 資訊紙卡；背景色隨 `p` 由暖米緩移傍晚藍灰

## 節奏與物理

- [ ] **T-010** 滾動軌道 600–800svh、阻尼 0.06–0.08（拖曳不經阻尼）、段落 plateau、相機 closeup 進退拉寬
- [ ] **T-011** RED→GREEN：`cityReflectionAmount(p)` 鐘形曲線邊界與可逆性
- [ ] **T-012** RED→GREEN：`windShield(dragDeg)` 降低蒸氣偏轉與倒影搖晃

## 3D 視覺與資訊卡

- [ ] **T-013** `LATTE_FRAGMENT` 新增 `sdSegment`/`sdBox`/欄杆刻痕與 `uCity`，morph 成橋＋天際線倒影，倒影隨 curl/slosh 搖晃，結尾碎點淡化
- [ ] **T-014** C-lite：指標風向、拖曳 shield、點按 aroma boost 不逆轉液位；三語提示改「護住它」
- [ ] **T-015** 到店資訊紙卡：實心米紙、1px 線、零圓角零陰影、抽象 SVG 地圖 ≤30KB 無外部圖磚、假電話純文字無 `tel:`、虛構標籤醒目

## 響應式、效能與驗證

- [ ] **T-016** ≥1024 左文右杯 42%、768–1023 約 60/40、≤767 杯下 42svh 文上；校準 `cameraPose` mobile/desktop
- [ ] **T-017** three.js 動態 import + `CupStatic` 占位、pixelRatio 2/1.5、行動關 antialias、陰影 512/1024、dispose 完整；`gsap` 無引用則移除
- [ ] **T-018** demo `npm run typecheck`/`test`/`build`、專案 gates（isolation/tsconfig/tokens/release-authority）全綠
- [ ] **T-019** reduced-motion 不載入 three.js；375/768/1024/1440 四寬度視覺回歸；無外部地圖請求與無 `tel:` 連結
- [x] **T-020** 列出 `git status --short` 交付清單，不 commit/push/deploy

## 特寫五項修復（2027-01-01）

- [x] **T-021** 移除一般模式 `CupStatic` 照片佔位，3D 首幀以 900ms `opacity`/`scale` 柔和淡入
- [x] **T-022** 重寫 `LATTE_FRAGMENT`：highp、刪 `fbm`/`citySparks`/`windowLights` 方格噪點，改寫意平滑水波與清晰橋＋天際線＋欄杆倒影
- [x] **T-023** RED→GREEN：校準特寫俯角 ≥ 30°、z ≥ 3.4（`cameraPose.test.ts`）
- [x] **T-024** 以 `--closeup` 連續擴展 `cup-stage` 至 100% 寬並淡出左欄詩句，補償 `cup-affordance` 位置
- [x] **T-025** `lang-switch` / `back-link` 移至 `z:10` 固定控制層並設 `pointer-events:auto`，修復點擊
- [x] **T-026** 重跑 demo typecheck/test/build + 專案 gates + 四寬度視覺回歸與 i18n 實測點擊
- [x] **T-027** 列出 `git status --short` 交付清單，不 commit/push/deploy

## 第二輪修正：無欄位浮出版面（2027-01-01）

- [x] **T-028** `runs/decisions/2027-01-01-coffee-visual-fixes-2.md` 三段式決策已寫並補 T-028–T-036
- [x] **T-029** 消除閃爍：量化 p 更新（Δ≥0.004）、CSS 變數直寫 ref、ResizeObserver 節流、dt 改實際 delta
- [x] **T-030** RED→GREEN：`fitDistance(baseZ, aspect, fovY)` 窄畫面完整入框，全寬舞台不再裁切
- [x] **T-031** 無欄位版面：杯全畫面置中、拆分左右欄 CSS，手機／平板／桌機共用同一構圖
- [x] **T-032** RED→GREEN：`segmentSide(i)` 與 `closeupTextScale(closeup)`，詩句左右交替浮出、特寫縮小保留
- [x] **T-033** 移動裝置：手機杯佔寬 75–85%、詩句上方 12–25% 安全區，平板三種浮出位置區分
- [x] **T-034** RED→GREEN：360° 搖桿二維向量物理（`cupTiltVec2`/`sloshStepVec2`/`liquidSurfaceYVec2`/`windShieldVec2`、`uSloshVec`），搖桿區優先不捲頁
- [x] **T-035** 裝置傾斜：首次搖桿互動請求 iOS 權限、搖桿隨晃動面旋轉、桌面無感測降級
- [x] **T-036** 驗證：typecheck/test/build + gates + 四寬度回歸 + 搖桿/傾斜實測 + 閃爍連續幀檢查，列交付清單，不 commit/push/deploy

## 第三輪修正：繁體守衛、白話引導、放大下層字、杯面刻名、蒸氣粒子化（2027-01-01）

- [x] **T-037** `runs/decisions/2027-01-01-coffee-visual-fixes-3.md` 三段式決策已寫並補 T-037–T-043
- [x] **T-038** RED→GREEN：zh-TW「赶」→「趕」；`i18n.test.ts` 簡體字掃描守衛（「只」不在禁列）＋三語 guide 齊全斷言
- [x] **T-039** 每段白話引導：`Segment.guide` 三語 10 段文案＋`StoryOverlay` 渲染 `.story-guide`（與詩句同進退場）
- [x] **T-040** 放大下層字：`.story-axis` 0.88rem、`.disclaimer` 0.82rem、新增 `.story-guide` 1.05rem；`closeupTextScale` 下限 0.6→0.72 並更新測試
- [x] **T-041** 杯面刻店名：CanvasTexture 深棕 `#3B2618` 印字 Esquerra del Riu 正面置中（offset 校準），把手純色材質
- [x] **T-042** 蒸氣粒子化：刪 ribbon 改 `THREE.Points` 懸浮粒子；GSAP 只控濃度/出生間隔參數曲線；`steamPush` 純函式遇文字推開＋沿字緣切線飄走；生命週期消散
- [x] **T-043** 驗證：typecheck/test/build + gates + 三語/四寬度視覺覆核 + 蒸氣互動實測，列交付清單，不 commit/push/deploy

## 第四輪修正：粒子縮小加密、液面橫線、杯面文字下移（2027-01-01）

- [x] **T-044** `runs/decisions/2027-01-01-coffee-visual-fixes-4.md` 三段式決策已寫並補 T-044–T-049
- [x] **T-045** 粒子縮小加密：STEAM_COUNT 300/170、`steamSizeAt` 純函式（最大 ~0.36）＋測試、柔邊減泡泡感、出生點偏中心
- [x] **T-046** 液面橫線：LATTE_FRAGMENT 水平 sine 改二維波紋＋振幅減半、`aa` 下限 0.010、橋面/欄杆邊緣柔化
- [x] **T-047** 杯面拆分：外壁貼圖（FrontSide）／內壁純色，UV 依世界 y 重映射（uv.y=y/1.36）
- [x] **T-048** 印字下移：主行 y 500→640、副行 580→712，落在杯腹中下段，內壁無鏡像字
- [x] **T-049** 驗證：typecheck/test/build + gates + 三段視覺覆核（粒子/橫線/杯面），列交付清單，不 commit/push/deploy

## 第五輪修正：Billboard 蒸氣、深咖啡背景、杯面文字歸位（2027-01-01）

- [x] **T-050** `runs/decisions/2027-01-01-coffee-visual-fixes-5.md` 三段式決策已寫並補 T-050–T-056
- [x] **T-051** 蒸氣 Billboard 化：刪 Points 改 3 張（手機 2 張）Billboard＋fbm shader（上升絲＋侵蝕消散）
- [x] **T-052** 避讓改 fragment 層：uTextRect/uViewport SDF 侵蝕＋切線平移沿字緣滑走；移除 steamSizeAt/steamAlphaAt/steamPush 與測試
- [x] **T-053** 深咖啡背景：`stageBgAt(p)` 純函式＋測試，--stage-bg #4A3423→#241407；html/body 預設深底
- [x] **T-054** 浮層翻色：詩句/引導/軸標/時間/免責/語系/返回/搖桿改奶油色系並驗對比 ≥4.5（紙卡維持）
- [x] **T-055** 杯面歸位：offset.x 0.25、剖面加密、主行 canvas y≈422＋measureText 限寬 410px、杯口去重疊＋shadow bias
- [x] **T-056** 驗證：typecheck/test/build + gates + 三段視覺覆核（蒸氣/背景/杯面），列交付清單，不 commit/push/deploy

## 第六輪修正：熱氣柔化繞流、杯字置中、H1 店名蒸氣凝字（2027-01-01）

- [x] **T-057** `runs/decisions/2027-01-01-coffee-visual-fixes-6.md` 三段式決策已寫並補 T-057–T-063
- [x] **T-058** 熱氣柔化：RoundedBox SDF＋寬羽化乘法衰減，移除墊高門檻硬崖
- [x] **T-059** 切線連續化：SDF 梯度法向＋朝上切線＋循環相位平移、pillar 柔邊
- [x] **T-060** 杯字置中：offset.x 0.25→0.243 校正相機偏角
- [x] **T-061** H1 店名：左上角品牌標 h1＋GSAP 蒸氣凝字 stagger（reduced-motion 直顯）
- [x] **T-062** 語意修正：到店卡 h1 降級 p（單一 h1）、document.title 去重複
- [x] **T-063** 驗證：typecheck/test/build + gates + 單一 h1 檢查 + 視覺覆核，列交付清單，不 commit/push/deploy

## 第七輪修正：河岸露台中遠景＋Tier 1+2+3 互動（2027-01-01）

- [x] **T-064** `runs/decisions/2027-01-01-coffee-riverbank-backdrop.md` 三段式決策已寫並補 T-064–T-070
- [x] **T-065** 新增 `RiverbankBackdrop.tsx`：遠景河＋天際線（對齊拉花 7 棟輪廓）＋窗燈批次＋渡輪＋霧帶＋棲鳥、中景欄杆橋拱 SVG，`aria-hidden`；純函式 `parallaxOffsets`/`backdropDimAt` RED→GREEN
- [x] **T-066** 接線：App 渲染 z2 圖層、既有量化 rAF 直寫 `--parallax-far/mid`、`--city-glow`、`--backdrop-dim`；tokens.css z2 堆疊與圖層 transform/opacity
- [x] **T-067** Tier 1+2+3 互動：雙遲滯視差、窗燈波浪點亮＋偶發 flicker、GSAP quickTo 指標/orientation 視差、tap 驚鳥、渡輪橫越、霧帶橫移（皆 DOM/GSAP，不進 three.js）
- [x] **T-068** 降級：reduced-motion 圖層隱藏且互動全停、結尾段 dim；≤767px 單層錨下＋停用渡輪霧帶、768–1023px 中景折衷
- [x] **T-069** 驗證：typecheck/test/build + gates + 效能/互動覆核（無手寫新 rAF、three 零改動、GSAP 皆可 kill）+ 三寬度視覺覆核
- [x] **T-070** 列出 `git status --short` 交付清單，不 commit/push/deploy

## 第八輪修正：河岸露台剪影可讀性（懸索橋＋連續岸線＋河面歸位）（2027-01-01）

- [x] **T-071** `runs/decisions/2027-01-01-coffee-riverbank-fix.md` 三段式決策已寫並補 T-071–T-076
- [x] **T-072** 天際線連續化：`BUILDINGS` 加寬收緊（間距約 8px）＋`roof` 退台／尖塔／斜頂變化＋共用岸基長條；河面實色段＋每棟窗燈倒影直條（`riverbank-window-reflect` 吃 `--city-glow`）＋波光加粗加亮
- [x] **T-073** 懸索橋：刪深拱弧兩 path，新增雙塔（x≈420／1020、頂 y≈468）、主索垂曲線＋兩側錨定、吊索 5 根；橋面欄杆保留加深
- [x] **T-074** 渡輪放大約 1.3 倍下移河面（App `gsap.set` y 同步至 592）＋棲鳥 path 重畫約 1.6 倍側影停欄杆橫桿（`BIRD_HOME`／落點 y 同步至 574）
- [x] **T-075** 驗證：typecheck/test/build + 11 gates + 效能覆核（three 零改動、無新 rAF）+ 三寬度視覺覆核（岸線／河面／懸索橋／渡輪／鳥可辨）
- [x] **T-076** 列出 `git status --short` 交付清單，不 commit/push/deploy

## 第九輪修正：棲鳥朝畫面右邊飛（2027-01-01）

- [x] **T-077** `runs/decisions/2027-01-01-coffee-birds-fly-right.md` 三段式決策已寫並補 T-077–T-080
- [x] **T-078** 鳥形：`Bird` 新增 `riverbank-bird-wing` 翅膀 path（靜止貼身、飛行可扇）；`scareBirds` 改兩段式右飛循環（左→右落棲、右→出畫淡出→重置淡入）＋stagger 0.1s＋扇翅清理
- [x] **T-079** 驗證：typecheck/test/build + 11 gates + 效能覆核（three 零改動、無新 rAF、扇翅皆可 kill）+ 互動覆核（兩段 tap 皆向右、連點不堆疊、reduced-motion 不飛）
- [x] **T-080** 列出 `git status --short` 交付清單，不 commit/push/deploy

## 第十輪修正：看見棲鳥起飛＋窗燈全程閃爍（2027-01-01）

- [x] **T-081** `runs/decisions/2027-01-01-coffee-birds-windows-fix.md` 三段式決策已寫並補 T-081–T-085
- [x] **T-082** 鳥看得見＋觸得到：`Bird` 放大描邊微光、畫面 tap 監聽＋滑入 p≈0.3 自動驚飛、高弧拉長時長、飛行守衛
- [x] **T-083** 窗燈全程閃爍：`tokens.css` 保底公式、窗燈 `data-building`、flicker 拆獨立 effect 分幕明滅（波浪只管重播）
- [x] **T-084** 驗證：typecheck/test/build + 11 gates + 效能覆核（three/cupPhysics 零改動、無新 rAF、定時鏈與監聽皆有 cleanup）+ 互動覆核（三觸發、靜止停留 20s 閃爍、reduced-motion）
- [x] **T-085** 列出 `git status --short` 交付清單，不 commit/push/deploy

## 第十一輪修正：手機渡輪、Hover 驚鳥、窗燈恆亮（2027-01-01）

- [x] **T-086** `runs/decisions/2027-01-01-coffee-eleventh-round.md` 三段式決策已寫並補 T-086–T-089
- [x] **T-087** 手機渡輪：`tokens.css` 解除 `.riverbank-ferry` 手機隱藏（霧帶維持隱藏）、`App` 手機啟動渡輪橫越；鳥去光圈＋`riverbank-bird-hit` 命中熱區＋桌面 Hover 整群驚飛（手機 tap-anywhere/自動不變）
- [x] **T-088** 窗燈恆亮：CSS `calc(0.30 + glow*0.62)`、刪波浪淡出到 0 分支、所有 cleanup `clearProps` 清 inline、閃爍 base 對齊；驗證：typecheck/test/build + 11 gates + 效能覆核（three/cupPhysics 零改動）+ 互動覆核（375 渡輪可見、1440 Hover 整群飛、燈光捲回頂不卡暗）
- [x] **T-089** 列出 `git status --short` 交付清單，不 commit/push/deploy

## 第十二輪修正：深色剪影棲鳥＋每窗獨立呼吸燈光（2027-01-01）

- [x] **T-090** `runs/decisions/2027-01-01-coffee-bird-silhouette-windows.md` 三段式決策已寫並補 T-090–T-093
- [x] **T-091** 鳥：`RiverbankBackdrop` 剪影路徑重畫（去白邊/頭喙尾分明）＋間距拉開至 x148/200/252/304/356、微轉個體差；`App` BIRD_HOME 與右落點（1080+i×50）同步
- [x] **T-092** 燈光：`tokens.css` 呼吸/開關燈 keyframes（filter brightness）、窗燈 seeded 週期與負 delay（約 10% 開關燈窗）；`App` 刪除舊整幕 flicker effect，波浪保留
- [x] **T-093** 驗證：typecheck/test/build + 11 gates + 效能覆核（three/cupPhysics 零改動、無新 rAF）+ 375/1440 覆核（鳥可辨不連成麵包、懸停各窗不同步呼吸、捲動底盤不熄滅）；列交付清單，不 commit/push/deploy

## 第十三輪修正：鳥翅展開、燈光不全滅、文案去風、搖桿長推轉杯（2027-01-01）

- [x] **T-094** `runs/decisions/2027-01-01-coffee-thirteenth-round.md` 三段式決策已寫並補 T-094–T-098
- [x] **T-095** 鳥翅＋燈光：`RiverbankBackdrop` 展開型翅膀＋靜止預旋 +52°、`App` 起飛展開段後扇翅與波浪只動 scale、`tokens.css` 開關燈窗熄滅點軟化為 brightness 0.45
- [x] **T-096** 文案去風：zh-TW/en/es 三語改 `affordanceHint`（含旋轉說明）、16:20 guide、16:40 line/guide 為搖晃/轉動杯子語意
- [x] **T-097** 搖桿長推轉杯：`cupPhysics` 新增 `yawInputForStick`/`stepYaw` 純函式＋單測、`CoffeeCupScene` yaw 積分（30°/s、±80°、回正 20°/s）、`CupAffordance` 推邊滿 1 秒判定
- [x] **T-098** 驗證：typecheck/test/build + 11 gates + grep 無風殘留＋效能覆核＋ 375/1440 覆核（展翅、燈光不全滅、文案含旋轉說明、長推轉杯放開回正）；列交付清單，不 commit/push/deploy

## 第十四輪修正：鳥翼貼身、杯名回正面（2027-01-01）

- [x] **T-099** `runs/decisions/2027-01-01-coffee-fourteenth-round.md` 三段式決策已寫並補 T-099–T-102
- [x] **T-100** 鳥翼＋店名：`RiverbankBackdrop` 翅膀 `rotate(-52 0 -10)`、刪除 `tokens.css` 預旋規則、`App` 改 `svgOrigin:'0 -10'` 與 −52 折疊角；`CoffeeCupScene` `offset.x` 0.243→0.49 並更正 Lathe UV 註解
- [x] **T-101** 驗證：typecheck/test/build + 11 gates＋效能覆核（無新增循環、刪除 CSS transform、offset 常數）
- [x] **T-102** 375/1440 覆核（翅膀貼背無分離、起飛展開、店名正面置中、yaw 轉杯）；列交付清單，不 commit/push/deploy

## 第十五輪修正：杯身店名清晰化（2027-01-01）

- [x] **T-103** `runs/decisions/2027-01-01-coffee-fifteenth-round.md` 三段式決策已寫並補 T-103–T-105
- [x] **T-104** 貼圖清晰化：`CoffeeCupScene` 畫布改 2048×448、文字字級/位置依世界尺寸換算、`MAX_TEXT_W` 改 530、`anisotropy` 用 renderer 上限
- [x] **T-105** 驗證：typecheck/test/build + 11 gates＋效能覆核＋ 375/1440 目視覆核（筆畫銳利、不拉寬、不溢杯耳側、yaw 轉杯可辨、無接縫色差）；列交付清單，不 commit/push/deploy

## 第十六輪修正：文字壓杯時才換深色（2027-01-01）

- [x] **T-106** `runs/decisions/2027-01-01-coffee-overlap-ink.md` 三段式決策已寫並補 T-106–T-109
- [x] **T-107** 門檻＋換色：`cameraPose` 新增 `storyOverlapsCup` 純函式＋單測、`StoryOverlay` 依門檻加 over-cup class、`tokens.css` 新增 `--on-cup` 與四層換色規則＋250ms 字色淡變（story-time 排除）
- [x] **T-108** 驗證：typecheck/test/build + 11 gates（css token 掃描確認走 token）
- [x] **T-109** 375/1440 目視覆核（特寫四層字可讀、非特寫原色、門檻淡變無跳色、手機與 reduced-motion）；列交付清單，不 commit/push/deploy

## 第十七輪修正：只有壓到杯子的字變色（逐字）（2027-01-01）

- [x] **T-110** `runs/decisions/2027-01-01-coffee-per-glyph-ink.md` 三段式決策已寫並補 T-110–T-114
- [x] **T-111** 投影純函式：`cameraPose` 新增 `cupScreenPolygon`（scene 同公式投影＋凸包）與 `rectIntersectsPolygon` 並補單測，移除 `storyOverlapsCup`
- [x] **T-112** 逐字接線：`StoryOverlay` 五層字串拆 `story-char` span＋layout effect 量測 toggle on-cup class、`tokens.css` 刪 over-cup 規則改 `.story-char--on-cup`
- [x] **T-113** 驗證：typecheck/test/build + 11 gates
- [x] **T-114** 375/1440 逐段目視覆核（跨界字變色、深底字原色、捲動逐字淡變、en/es 不斷詞、reduced-motion）；列交付清單，不 commit/push/deploy

## 第十八輪修正：杯耳孔洞與杯口邊界字誤判修正（2027-01-01）

- [x] **T-115** `runs/decisions/2027-01-01-coffee-handle-hole-rim-fix.md` 三段式決策已寫並補 T-115–T-118
- [x] **T-116** 幾何精修：`cameraPose` 改雙多邊形（杯身凹輪廓＋杯耳 ribbon，孔洞不填）＋ `rectCenterInsidePolygons` 中心判定並補單測（含孔洞負向探針），移除 `convexHull`／`CUP_HANDLE_EXTREMES`／`rectIntersectsPolygon`
- [x] **T-117** 接線與驗證：`StoryOverlay` 量測改字元中心點判定；typecheck/test/build + 11 gates
- [x] **T-118** 375/1440 目視覆核（16:50 孔洞與「只剩一圈」深底可讀、16:20/16:00 迴歸、en/es、reduced-motion）；列交付清單，不 commit/push/deploy

## 第十九輪修正：壓到咖啡液面的字清晰化（光暈＋加粗＋透明度回滿）（2027-01-01）

- [x] **T-119** `runs/decisions/2027-01-01-coffee-liquid-glyph-clarity.md` 三段式決策已寫並補 T-119–T-122
- [x] **T-120** CSS 清晰化：`tokens.css` 將 opacity 下放逐字、`.story-char--on-cup` 加米白光暈＋`font-weight: 700`＋`opacity: 1`、story-time 分隔線透明度補規則，新增 `--on-cup-halo` token
- [x] **T-121** 驗證：typecheck/test/build + 11 gates
- [x] **T-122** 375/1440 目視覆核（16:20 液面三底色皆清晰、僅壓杯字變化、迴歸 16:50/16:00/en/es/reduced-motion）；列交付清單，不 commit/push/deploy

## 第二十輪：正式站連結上線（hover 影片轉檔＋作品卡文案）（2027-01-01）

- [x] **T-123** `runs/decisions/2027-01-01-coffee-works-launch.md` 三段式決策已寫並補 T-123–T-128
- [x] **T-124** 影片轉檔：依規則 051 將 Desktop `0101.mp4` 轉為 `content/media/coffee-roastery-preview.mp4`（H.264/yuv420p/faststart/無音軌/3 秒/CRF 30/<500 KB），ffprobe 驗收；`cardVideo` 改指 mp4，確認無其他引用後刪除舊 webm
- [x] **T-125** 作品卡文案：只改 `content/projects/coffee-brand.md` 英中欄位與正文兩段，朝咖啡館景色/優雅/緩慢敘事，帶入咖啡杯、流動咖啡、棲鳥、輪船、建築光影，移除脫節的報紙/菜單敘述；demo 三語詩句不動
- [x] **T-126** 驗證：typecheck/test/build + 11 gates
- [x] **T-127** 本機 seed 目視：`/works` 與 `/zh-TW/works` 新文案＋View demo 可點、hover 播放新 mp4 約 3 秒、reduced-motion 只 poster、`/api/media/file/coffee-roastery-preview.mp4` 200、`/demo/coffee-brand` 可玩；列交付清單，不 commit/push/deploy
- [x] **T-128** 上線：使用者下達後限定範圍 commit+push（`838397f`）；依修訂後 052 授權閘門由 agent 代為執行正式站 seed（`SYNC_SECTIONS=projects,media`，憑證只走環境變數不存檔）；正式站 `/works`、`/zh-TW/works`、`/demo/coffee-brand`、mp4 與 `/demos/coffee-roastery/` 已驗 200 且為新文案

## 第二十一輪：本機咖啡 demo 刷新＋作品卡封面圖重做（2027-01-01）

- [x] **T-129** 重建 coffee-roastery 並複製到 `apps/web/public/demos/coffee-roastery`，移除本機舊畫面（gitignored 產物，不入 git；public bundle `index-tz2zmkV2.js` 與 dist 一致）
- [x] **T-130** 從 `coffee-roastery-preview.mp4` 第 1 秒抽幀覆寫 `content/media/coffee-roastery-preview.webp`（1280×800 WebP q80，等比放大裁切避免拉伸，29.7 KB）並目視驗收
- [x] **T-131** 驗證：typecheck exit 0、test 302/302、11 gates；本機 `/demos/coffee-roastery/index.html` 已為新 bundle、`/works` 與 `/zh-TW/works` 含新 webp/mp4；列交付清單
- [x] **T-132** 上線：使用者明確下達後限定範圍 commit+push（`4946c9b`）；正式站 media seed 後實測 REST PATCH 未覆寫 R2 bytes，改以 `POST /api/media` 上傳新封面（id 260、30,424 bytes）並 `PATCH /api/projects/3` 重連 `thumbnail`/`cardPoster`/`heroMedia`，清除 `-1` 殘檔；正式站 `/api/media/file/coffee-roastery-preview.webp` 與本機逐位元組一致，`/works`、`/zh-TW/works`、mp4 與 `/demos/coffee-roastery/` 全 200

