# Decision：手機不載入 Hero 墨暈 shader

## 背景

Hero 的墨暈（`InkScene`，three.js + fragment shader）是首頁的識別，
但它在手機上的成本與收益不對等。同一個設計語言可以由靜態 SVG
（`InkStatic`）承接，而動態的那一格在 375px 寬、觸控、有限電力的裝置上
付不出自己的代價。相關決策見 `2026-12-19-motion-system.md`、
`2026-12-19-cta-seal-narrative.md`，本文只記錄「移動端為何不開」。

## 選項與決定

- 選項 A：手機也載入 three.js，只降低解析度與 `setPixelRatio`。
  仍然要下載並解析整包 three.js、編譯 shader，並在頁面開著期間長期佔用 GPU。
- **決定**：選項 B，768px 以下不載入 three.js，改顯示靜態墨暈 SVG（`InkStatic`）。

理由：

1. **下載成本**：three.js 是全站最大的延遲 chunk，
   `import()` 只在需要時發生；手機的解析與編譯成本最高。
2. **耗電與發熱**：WebGL 背景層在頁面開著時持續佔用 GPU，
   對「沒人要求互動」的效果不划算。
3. **沒有 hover**：觸控沒有指標停留，墨的「流」少了一半的互動來源。
4. **動畫預算**：每視窗最多 2 個動畫元素，手機的小螢幕更該把預算留給內容。
5. **降級不是妥協**：靜態 SVG 已能表達同一種墨暈語言，
   手機拿到的是同一個設計語言，只是少了那一格動態。

判斷條件集中在一個 `matchMedia`：

```ts
const mql = window.matchMedia('(min-width: 768px)')
const sync = () => setLive(mql.matches)
sync()
mql.addEventListener('change', sync)
return () => mql.removeEventListener('change', sync)
```

`prefers-reduced-motion: reduce` 走同一條降級路徑，程式只有一個分支，
不是兩套 fallback。

## 影響

- 手機看不到墨的聚合與蓋章效果：朱印以 DOM 章（`SealStamp`）呈現，
  進入畫面 1200ms 後 fallback 直接蓋下（有 shader 時改等 `ink:seal-converged`）。
- 設計語彙由 `InkStatic` 的靜態 SVG 承接，色彩與構圖與 shader 同源。
- 部落格文章「從同心圓到朱印」第六段引用同一份理由清單。
