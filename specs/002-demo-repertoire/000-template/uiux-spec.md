# [Demo Name] — UIUX 規格

> 本檔由 `ui-ux-pro-max` 產出，存放於 `specs/002-demo-repertoire/<slug>/uiux-spec.md`。
> **本檔是 demo 的設計系統單一真實來源。** 本站的 `design-system/MASTER.md` 不適用於本 demo。

## 品牌識別

- **名稱**：[品牌名稱]
- **風格**：[風格關鍵字，例如 Concrete Brutalism]
- **敘事**：[一句話描述品牌敘事]

## 色票

| Token | Hex | 用途 |
|---|---|---|
| `--xxx-900` | `#XXXXXX` | 主背景 |
| `--xxx-800` | `#XXXXXX` | 卡片、抬升面 |
| `--xxx-100` | `#XXXXXX` | 主文字 |
| `--accent` | `#XXXXXX` | 強調色（< 5%） |

## 字體

- **Display**：[字體名稱]
- **Body**：[字體名稱]
- **Mono**：[字體名稱]
- **中文**：[字體名稱]

## 版面模式

[描述版面結構、格線系統、間距階梯]

## 動效規範

| 項目 | 值 |
|---|---|
| 進場 easing | [easing] |
| 進場長度 | [ms] |
| 離場長度 | [ms] |
| 每視窗動畫元素 | ≤ 2 |

## i18n

- URL query: `?lang=en|zh-TW|ja`
- 預設：en
- 文案：`src/i18n/locales/{en,zh-TW,ja}.json`

## 返回本站

- 右下角固定浮動按鈕
- 文案：`← Back to AURA FLOWING`
- 行為：`window.open('https://aura-flowing.com', '_blank')`

## 不使用（與本站區隔）

- 朱印（AF）
- 直排標籤
- 墨暈（ink wash）
- 藍染（indigo）
- 滲/流 動詞分類
- 和紙紋理

## 反模式（Anti-patterns）

[ui-ux-pro-max 產出的 anti-patterns 列表]

## 本站汙染檢查

- [ ] 無本站 CSS token 引用
- [ ] 無本站元件引用
- [ ] 無本站字體堆疊
- [ ] 無本站 Tailwind theme 引用
- [ ] `node scripts/check-demo-isolation.mjs` 通過