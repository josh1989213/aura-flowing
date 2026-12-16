# Feedback — session 教訓記錄

本資料夾記錄每次 session 結束前、或同一類錯誤第二次出現時，
從實務中萃取出來的教訓。寫在這裡是為了讓**下個 session** 不會重蹈覆轎。

## 為什麼需要這個資料夾

Agent 的 session 之間不共享記憶。沒有落地成文字的教訓，等於不存在。
`AGENTS.md` 與 `.cursor/rules/` 寫了不等於 runtime 看得見——
只有把教訓寫回磁碟並在規則中加上容易觸發的關鍵字，下一個 session 才會避開。

> SAOME-REBUILD 曾發生 spec-kit merge 誤刪 12 條 rules，
> 已寫入 `AGENTS.md` 的引用路徑全部失效，下個 session 引用不到規則而重複犯錯。
> 這是「規則檔被引用但磁碟上不存在」的原始案例。

## 檔名格式

```
runs/feedback/YYYYMMDD-<topic>.md
```

日期為本地日期，topic 用小寫連字號，取問題的核心名詞
（例：`20261206-rules-index-drift.md`）。

## 內容格式

```markdown
# Feedback：<主題>

## 背景
什麼情境下發生

## 根因
是根因，不是症狀

## 修法
這次具體做了什麼

## 學習
下次怎麼預防
```

寫法：raw data 優先，簡短，不要 AI 痕跡，不要 emoji。

## 什麼時候必須寫

1. session 結束、要關掉 Cursor 之前
2. 同一個結構性問題第二次出現（root cause 重複）
3. 使用者明確要求「反省」「檢討」「改善」
4. `.cursor/rules/` 或 `.cursor/skills/` 內任何檔案被引用，卻發現磁碟上不存在
5. 連續 2 次出現同類錯誤

## 寫完之後

教訓若屬於「規範本身缺失或過時」，必須同步回
`.cursor/rules/` 或 `.cursor/skills/`，**並更新 `AGENTS.md` 的規則索引**，
然後跑：

```bash
node scripts/check-rules-index.mjs
```

確認索引與磁碟實體一致。這一步不可省略。

## 參照

- `.cursor/skills/aura-self-improvement/SKILL.md` — 完整流程
- `.cursor/rules/040-methodology.mdc` — 分流表
- `.cursor/rules/042-verification.mdc` — 完工前驗證
