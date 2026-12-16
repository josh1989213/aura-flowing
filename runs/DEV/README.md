# DEV — 開發流水帳

本資料夾記錄每次 session 實際做了什麼。逐日一檔，路徑格式：

```
runs/DEV/<MM>-YYYY/<DD>-dev.md
```

- `<MM>-YYYY` 是月份與年份，例：`12-2026`
- `<DD>` 是兩位數日期，例：`06`

## 與 `runs/feedback/` 的差別

| 資料夾 | 性質 | 寫什麼 |
|---|---|---|
| `runs/DEV/` | 逐日流水帳 | 這次 session 做了什麼、驗證結果、留下的問題 |
| `runs/feedback/` | 教訓蒸餾 | 從這次學到什麼、根因是什麼、下次怎麼防 |

流水帳是「發生了什麼」，feedback 是「學到什麼」。
一個 session 通常兩份都要寫。

## 內容格式

```markdown
# Dev Log — <YYYY-MM-DD>

## 做了什麼
<實際改動，附檔案路徑>

## 驗證輸出
<指令與 exit code>

## 留下的問題
<沒解決的、留給下次 session 的>
```

寫法：raw data 優先，簡短，不要 AI 痕跡，不要 emoji。

## 參照

- `.cursor/skills/aura-self-improvement/SKILL.md` — 完整流程
- `runs/feedback/README.md` — 教訓記錄格式
- `.cursor/rules/042-verification.mdc` — 驗證指令清單
