# 佐藤清十郎建築設計事務所 — UIUX 規格

## 品牌識別

- **名稱**：佐藤清十郎建築設計事務所（さとうせいじゅうろうけんちくせっけいじむしょ）
- **風格**：Concrete Brutalism（混凝土粗野主義）
- **敘事**：結構即美，展現施工圖、材料質感、空間重量

## 色票

| Token | Hex | 用途 |
|---|---|---|
| `--concrete-900` | `#2C2C2C` | 主背景（混凝土灰） |
| `--concrete-800` | `#3A3A3A` | 卡片、抬升面 |
| `--concrete-100` | `#FFFFFF` | 主文字（純白） |
| `--marker-orange` | `#FF6B35` | 施工標記橙（<5%） |
| `--grid-line` | `rgba(58,58,58,0.3)` | 格線 |

## 字體

- **Display/Body**：Helvetica Neue / Inter
- **Mono**：JetBrains Mono
- **中文**：Noto Sans TC
- **日文**：Noto Sans JP

## 三種結構美學呈現

### 1. Grid Exposure（格線外顯）
- 12 欄格線永遠可見
- 區塊之間用 2px 粗線分隔
- Hover 時格線亮起

### 2. Material Stack（材料堆疊）
- 混凝土 noise texture 背景
- 1px 底邊線，hover 變粗

### 3. Axonometric View（軸測視圖）
- 區塊偏移排列
- 1px 斜線連接
- Hover 時斜線延伸

## i18n

- URL query: `?lang=en|zh-TW|ja`
- 預設：en
- 文案：`src/i18n/locales/{en,zh-TW,ja}.json`

## 返回本站

- 右下角固定浮動按鈕
- 文案：`← Back to AURA FLOWING` / `← 返回 AURA FLOWING` / `← AURA FLOWING に戻る`
- 行為：`window.open('https://aura-flowing.com', '_blank')`

## 不使用（與本站區隔）

- 朱印（AF）
- 直排標籤
- 墨暈（ink wash）
- 藍染（indigo）
- 滲/流 動詞分類
- 和紙紋理