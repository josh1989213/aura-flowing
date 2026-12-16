# Feedback：負向探針沒改到檔案時，會誤判成 gate 失效

## 背景

為 `scripts/check-page-specs.mjs`（路由 ↔ 頁面規格 ↔ Payload collection
三方對應 gate）寫負向探針時，九個探針裡有兩個回報「gate exited 0」：

- 「同一條路由出現兩次」
- 「pages README 漏列一份規格」

看起來像 gate 有洞。實際上兩個都是**探針自己沒改到檔案**：

1. 路由表是 CRLF 換行，探針用 `text.replace('...|\n', ...)` 當錨點，
   換行是 `\r\n`，字串比對失敗 → 檔案沒變 → gate 當然通過
2. README 漏列探針同樣用 `\n` 當錨點，同樣沒改到

修法是讓探針先在檔案裡找出目標行（用 `.split(/\r?\n/).find(...)`），
再用整行取代，而不是拿字串片段去 replace。

## 根因

**探針的失敗模式與 gate 的失敗模式長得太像：兩者都是「exit 0」。**

第一版 gate 還有一個真實缺陷：路由表的列如果少一欄，
`if (cells.length <= Math.max(routeIndex, specIndex)) continue;`
會把它**靜默跳過**——不報錯、不計入、當作不存在。
於是「少一欄的路由列」既不會被 gate 擋下，也不會讓探針的訊息
指出真正的問題（探針預期的是「重複路由」，實際檔案卻是「壞掉的列」）。

**根因是兩層的：**
1. 探針層：把「檔案沒被改到」與「gate 沒抓到」混為同一個訊號
2. gate 層：對壞掉的輸入採取「靜默跳過」而非「報錯」

## 修法

1. gate 對欄位數不足的路由列**報錯**而不是跳過：

   ```js
   const required = Math.max(routeIndex, specIndex, sourceIndex) + 1;
   if (cells.length < required) {
     problem(`a route table row has ${cells.length} cell(s) but ${required} are required`);
     continue;
   }
   ```

2. 探針改成以「整行」為單位操作，且在 mutate 後**驗證檔案真的變了**：

   ```js
   const line = text.split(/\r?\n/).find((l) => l.includes('`/error`'));
   const next = text.replace(line, `${line}\r\n${line}`);
   if (next === text) throw new Error('probe did not change the file');
   ```

3. 每個探針的斷言分成兩段：**exit code 非 0** + **輸出符合預期原因**。
   只有 exit code 的探針會把「因為別的原因失敗」誤判成通過。

## 學習

**探針必須先確認自己動到了檔案。** 用字串片段 replace 當錨點時，
換行符（CRLF vs LF）、空白、表格對齊都可能讓比對失敗，
而失敗是靜默的——檔案沒變，探針卻宣稱測過了。

**gate 對壞掉的輸入要報錯，不要跳過。**
`continue` 掉解析不出來的列，等於宣告「這個資料不存在」，
而資料其實存在，只是壞了。壞掉的資料和遺失的資料需要不同的處理。

**「exit 0」不足以代表探針有效。** 斷言要檢查 gate 的輸出是否為
預期的那個原因。否則探針會把「因為 A 原因失敗」誤判成
「因為 B 原因通過」，讓 gate 的真實覆蓋率變得不可知。

延伸自 `runs/feedback/20261206-rules-index-drift.md` 的
「gate 本身要用違規檔測過」：那一篇講的是要寫探針，
這一篇講的是**探針寫錯時會怎麼騙你**。
