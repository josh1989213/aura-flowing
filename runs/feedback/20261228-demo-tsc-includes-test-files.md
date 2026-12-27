# Feedback：demo production tsc 把測試檔編進 CI build

## 背景

建築事務所新增 `WorksSection.test.tsx` 後，本機 `pnpm test` 44/44、
`pnpm typecheck`、`node scripts/check-all.mjs` 全綠，但 Workers Builds 在
`prebuild:worker` → `build-demos.mjs` → `architecture-studio` 的 `npm run build`
（`tsc && vite build`）失敗：

```
src/components/WorksSection.test.tsx(3,57): error TS2307:
Cannot find module '@testing-library/react' or its corresponding type declarations.
```

## 根因

1. `apps/demos/architecture-studio/tsconfig.json` 的 `include: ["src"]` 把
   `*.test.tsx` 納入 production `tsc`，而 `@testing-library/react` 只存在 root
   pnpm workspace；CI 在 demo 目錄跑 `npm install`，看不到 root 套件。
2. 本機 Node 會向上查找 root `node_modules`，所以同一份程式碼本機過、CI 不過。
3. 不能把 `@testing-library/react` 裝進 demo 求解：demo 用 React 18、root 用
   React 19，双 React 實例會讓元件測試炸 `Objects are not valid as a React child`；
   实测验证过并还原。
4. `pnpm typecheck` 與 `pnpm test` 都是 `--filter web`，不含 `apps/demos/*`；
   10 支 gate 也沒有任何一支檢查 demo 的 `tsconfig` 排除或套件宣告。

## 修法

- `apps/demos/architecture-studio/tsconfig.json` 加
  `"exclude": ["src/**/*.test.ts", "src/**/*.test.tsx"]`。
- 新增第 11 支 gate `scripts/check-demo-tsconfig.mjs`：若 demo `scripts.build`
  跑 `tsc`，要求 `tsconfig.json` 排除 `*.test.*` / `*.spec.*`；並掃描非測試
  `src/**/*.{ts,tsx}` 的裸套件 import 是否都在 demo `package.json` 宣告。
  接進 `scripts/check-all.mjs` 與根 `package.json` 的 `check:demo-tsconfig`。
- 同步 `.cursor/rules/030-workflow-conventions.mdc`（8.3 節與提交前清單）、
  `041-tdd.mdc`（Demo 測試的建置隔離）、`042-verification.mdc`（驗證表與
  `typecheck` / `test` 覆蓋範圍註記）、`043-uiux-gate.mdc`（11 gates）與
  `AGENTS.md` 7.4／8／9。

## 學習

「本機全綠」不等於「CI 會過」。獨立 `npm install` 的 demo 必須在靜態 gate
層檢查兩件事：`tsconfig.json` 是否把測試檔排除於 production `tsc` 之外，
以及正式原始碼 import 的套件是否都在該 demo 的 `package.json` 宣告。
不要把 root workspace 的測試依賴塞進 React 版本不同的 demo；這會把一個
`TS2307` 換成更難查的雙 React 渲染錯誤。
