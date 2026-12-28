# Decision：建築事務所 Demo 尾段暮灰可見度修正

## 背景

12/28 的分段日照進度修正把 `p` 從全頁總長改為五個 `data-daylight-anchor` 等權分配，
並已把 `--sky-dusk-horizon` 由 `#e55a2b` 降飽和至 `#b85c48`、加上仰角下限 18°、
`warmth ≤ 0.65`、`intensity ≥ 0.70` 與 hemi 0.55 + fill 0.28 補光。
但使用者於本機實覽仍看到最後的表格／Contact 段落「大樓被整片橘光吞噬」。

核算後確認兩個未解法：

1. `skyAt(1)` Gaussian 混合（σ=0.35）實為 `dawn 0.000 / noon 0.115 / dusk 0.885`，
   而 `sky.test` 門檻仅锁 `dusk < 0.96`，0.885 照樣通過；
    Contact 區（`p=0.8 → 1.0`）几乎全段為 dusk 主導的陶土橘 `#b85c48`。
2. `App.tsx` Contact、`CredentialsSection.tsx` 與 `WorksSection.tsx` 使用
   全幅 `rgba(44,44,44,0.55)` scrim，在 Hero 水平漸層（右側 transparent）之外
   又將右側大樓壓暗一層，深色鋼材（`#2A3340` / `#1A1F28`）與橘天對比喪失。
3. 既有的 headless Chrome 視覺回歸每進度點只等 1.6s，`TowerScene.tsx` 的
   `p += (targetP - p) * 0.08` 阻尼在 SwiftShader 下未收斂（有效 `p ≈ 0.68`），
   因此 DEV log 記錄的 `dusk 0.08 / 0.30` 低估了真實端點 0.885。

## 選項與決定

- 選項 A：只再降 `--sky-dusk-horizon` 飽和度 → 捨棄，不處理 `dusk` 權重過高與全幅 scrim。
- 選項 B：只把 Contact / Credentials scrim 改為水平漸層 → 捨棄，背景仍為暖橘主導。
- 選項 C（**決定**）：**中性暮灰端點 + 暖光收斂 + 右側水平透出 + 收斂式視覺回歸**：
  1. `--sky-dusk-zenith: #202228`、`--sky-dusk-horizon: #55504e`（低飽和暮灰，
     僅保留極輕微暖調）；`skyAt` 收緊使 `skyAt(1).dusk ≤ 0.55`（σ 由 0.35 改
     0.5 並加入 noon 下限／正午偏好，讓 `p=1` 合成地平線落在中性灰帶）。
  2. `sunAt` 的 `warmth` 上限由 0.65 收斂至 `≤ 0.40`，保留仰角下限 18°、
     `intensity ≥ 0.70` 與既有 hemi / fill 補光。
  3. Contact / Credentials / Process / Works 的 section scrim 改為與 Hero 同向的
     水平漸層（`--scrim-strong 0% → --scrim-soft 60% → transparent 100%`），
     文字靠左維持 ≥ 4.5:1 對比，卡片的 `--scrim-strong` 底色不變。
  4. `sun.test.ts` 把 `dusk < 0.96` 收緊為 `≤ 0.55`，新增 `sunAt(1).warmth ≤ 0.40`
     與尾段 `p=0.8/0.9/1` 不過橘的斷言；視覺回歸改為等待阻尼收斂再截圖，
     避免重蹈低估端點的盲點。

## 影響

- `apps/demos/architecture-studio/src/scene/sun.ts`：`skyAt`、`sunAt` 曲線與下限常數。
- `apps/demos/architecture-studio/src/scene/sun.test.ts`：收緊日落可見性門檻。
- `apps/demos/architecture-studio/src/styles/tokens.css`：暮灰 sky token、section scrim class。
- `apps/demos/architecture-studio/src/App.tsx`、`WorksSection.tsx`、`CredentialsSection.tsx`：
  改用水平 scrim class，移除 inline `rgba(44,44,44,0.55)`。
- `specs/002-demo-repertoire/architecture-studio/uiux-spec.md`：同步色票與 scrim 規則。
- `apps/web/public/demos/architecture-studio/`（gitignored 建置產出）：鏡射新 `dist/`，
  使 `http://localhost:5174/demos/architecture-studio/` 取得最新 bundle。
