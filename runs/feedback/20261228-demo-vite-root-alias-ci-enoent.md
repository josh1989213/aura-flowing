# Feedback：demo Vite alias 指向 root node_modules 導致 CI ENOENT

## 背景

commit `141fb27` 為了解決本機 `WorksSection.test.tsx` 的雙 React 錯誤，在
`apps/demos/architecture-studio/vite.config.ts` 加了 6 條 `resolve.alias`，
把 `react` / `react-dom` / `jsx-runtime` 全部指向
`workspaceRoot/node_modules/...`。本機建置與測試全綠，但 Workers Builds 的
`pnpm build:worker` → `build-demos.mjs` → `npm run build` 失敗：

```
[commonjs--resolver] Could not load /opt/buildhome/repo/node_modules/react/jsx-runtime.js: ENOENT
```

## 根因

1. CI root 是 pnpm symlink 佈局，沒有 `/opt/buildhome/repo/node_modules/react/jsx-runtime.js`
   這個實體檔；demo 自己 `npm install` 的 React 18 在 demo 目錄下。
2. 之前改 alias 是為了解決root `@testing-library/react` (React 19) 與 demo
   React 18 的雙實例衝突，等於用 CI 會炸的寫法掩蓋本機測試依賴缺口。
3. `check-demo-tsconfig.mjs` 原本只檢查 `tsconfig` 排除測試檔與裸 import 宣告，
   沒擋 production Vite config 跨到 root `node_modules`。

## 修法

- 移除 `apps/demos/architecture-studio/vite.config.ts` 所有 production `resolve.alias`
  與 `dedupe`，回到 Vite 預設解析（從 demo 自己的 `node_modules` 解析 React 18）。
- 在 demo `package.json` 的 `devDependencies` 補上 `@testing-library/react`: `^16.3.3`
  並更新 demo `package-lock.json`，讓 Vitest 直接從 demo 自己的 `node_modules`
  解析 RTL，自然綁到 demo React 18；不需要任何 alias。
- 在 `scripts/check-demo-tsconfig.mjs` 加檢查：production Vite config 不得
  alias 或 dedupe 到 root `node_modules`（排除 `test: {}` block，允許 test-only
  配置），並用負向探針驗證違規 config 會 fail。

## 學習

本機雙 React 測試錯誤的正解是補齊該 demo 的測試依賴並更新其 lockfile，
不是加跨 root `node_modules` 的 Vite alias。independent `npm install` 的 demo
必須維持解析邊界：production config 只能看見自己目錄下的套件；
靜態 gate 要同時擋 `tsconfig` 漏 excludes、未宣告 import 與跨 root alias。
