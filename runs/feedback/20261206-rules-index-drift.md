# Feedback：規則引用與磁碟實體斷裂

## 背景

P0 階段遷移 SAOME-REBUILD 的方法論後，盤點專案時發現三個斷裂：

1. `.cursor/skills/aura-self-improvement/SKILL.md` 寫著
   `node scripts/check-rules-index.mjs`，但這支腳本不存在
2. 同一個 skill 與 `040-methodology.mdc` 都指向 `runs/feedback/`、
   `runs/decisions/`，這兩個目錄不存在
3. `AGENTS.md` 第 7 節的規則索引只列了 3 份 `.mdc`，
   磁碟上卻有 8 份 rule 與 3 份 skill

第 3 點就是 SAOME-REBUILD 的原始事故型態：索引宣稱有規則，
下一個 session 依索引去找，找不到。

## 根因

**規則文件寫「引用某個檔案」時，沒有任何機制確認那個檔案存在。**

這不是「忘了寫腳本」，是流程缺口。文件之間的引用關係靠人眼維護，
人眼在大約十個交叉引用之後就會漏掉。

第二層根因：AGENTS.md 與 rules 有大量重複內容（紅線寫兩份），
兩份各自演化，索引就會與實體分離。紅線重複是刻意的取捨，
但索引漂移不是可以接受的副作用。

## 修法

1. 新增 `scripts/check-rules-index.mjs`，檢查三件事：
   磁碟上的 rule/skill 是否都在索引表、索引表的路徑是否都存在、
   規則與 skill 內引用的 repo 路徑是否都存在
2. 新增 `scripts/check-all.mjs` 作為 orchestrator，
   統一 PASS / FAIL / SKIP 語意（exit 2 = 無可掃描內容，不算失敗）
3. 新增 `scripts/check-mcp-calls.mjs`，把 SAOME 第二次生產事故
   （`CallMcpTool` 包 pre-listed 工具）變成 grep
4. 建立 `runs/feedback/` 與 `runs/decisions/`，各附一份 README
   說明格式與路徑分工
5. 更新 `AGENTS.md` 索引、第 7 節新增 skills 與規格體系表、
   新增第 8 節「檢查指令」

## 學習

**引用即引用。** 文件裡寫出檔案路徑的那一刻，就等於宣告那個檔案存在。
寫完之後要有一支 gate 去確認這件事，而不是等下個 session 發現。

**規則與腳本要對得上，不是各寫各的。** 遷移過程中 `043-uiux-gate.mdc`
宣稱 token gate 會攔截 `animated-property`，實際腳本根本沒實作；
宣稱無可掃描內容時 exit 2，實際回傳 0；白名單只看行內容，
CSS 選擇器與宣告不同行時就漏判。每一處都是「文件與實作分離」。

**gate 本身要用違規檔測過。** 只跑合規檔案的 gate 是沒驗證過的 gate。
這次用暫存的違規 CSS 與 TSX 探針測出 camelCase 漏判、
白名單漏判、`z-index` 漏判三個實際缺陷，
再改成合規寫法測試不會誤判，最後刪掉探針。

**先寫腳本再寫規則。** 規則要引用驗證指令，順序反過來會讓規則
引用不存在的指令——這正是這次踩到的坑。
