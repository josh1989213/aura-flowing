import type { Block, CollectionConfig } from 'payload'

/**
 * Inspiration Library (design-system/pages/inspiration.md,
 * decideLogs/08-content-model.md).
 *
 * Shaped like Posts (localized title/slug/excerpt/content, drafts, cover) but
 * the body is meant to carry two custom blocks: a runnable demo stage and a
 * code sample. Stack tags reuse the `tags` collection rather than a second
 * taxonomy.
 */
export const demoStageBlock: Block = {
  slug: 'demoStage',
  labels: { singular: '成果舞台', plural: '成果舞台' },
  fields: [
    {
      name: 'mode',
      type: 'radio',
      required: true,
      defaultValue: 'inline',
      options: [
        { label: '內嵌元件（React registry）', value: 'inline' },
        { label: '獨立頁面（sandbox iframe）', value: 'iframe' },
      ],
    },
    {
      name: 'inlineKey',
      type: 'select',
      admin: {
        condition: (_, siblingData) => siblingData?.mode === 'inline',
        description: '必須對應 registry.ts 中存在的 demo key，否則前台顯示 fallback。',
      },
      options: [
        { label: 'Hover Ink（GSAP）', value: 'hover-ink' },
        { label: 'Ink Particles（three.js）', value: 'ink-particles' },
        { label: 'Ring to Ink（three.js shader）', value: 'ring-to-ink' },
        { label: 'Card Stack 3D（GSAP ScrollTrigger）', value: 'card-stack' },
        { label: 'Section-Weighted Daylight（分段日照進度）', value: 'daylight-sections' },
        { label: 'Tower Yaw × Shadow Sweep（塔體微轉與影子）', value: 'tower-shadow' },
        { label: 'Dusk Visibility（暮色可見性）', value: 'dusk-visibility' },
        { label: 'Coffee Cup Slosh（搖桿傾杯與液面晃動）', value: 'coffee-cup-slosh' },
        { label: 'Dual-Damping Scroll Progress（快慢雙阻尼進度）', value: 'dual-damping-progress' },
      ],
    },
    {
      name: 'demoPath',
      type: 'text',
      admin: {
        condition: (_, siblingData) => siblingData?.mode === 'iframe',
        description: '同源路徑，必須以 /inspiration-demos/ 開頭，例如 /inspiration-demos/ink-particles/。',
      },
    },
    {
      name: 'caption',
      type: 'textarea',
      localized: true,
      admin: { description: '操作步驟以文字寫出（AEO）：讀者在這段成果上做什麼。' },
    },
    {
      name: 'code',
      type: 'code',
      admin: { description: '選填：舞台旁的關鍵程式碼，按「看程式碼」展開。' },
    },
  ],
}

export const codeSampleBlock: Block = {
  slug: 'codeSample',
  labels: { singular: '程式碼區塊', plural: '程式碼區塊' },
  fields: [
    {
      name: 'language',
      type: 'select',
      defaultValue: 'ts',
      options: ['ts', 'tsx', 'js', 'glsl', 'css', 'json', 'bash'].map((value) => ({
        label: value,
        value,
      })),
    },
    { name: 'filename', type: 'text' },
    { name: 'code', type: 'code', required: true },
  ],
}

export const Inspirations: CollectionConfig = {
  slug: 'inspirations',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'stack', 'publishedAt', '_status'],
  },
  versions: {
    drafts: true,
  },
  access: {
    read: ({ req }) => {
      if (req.user) return true
      return { _status: { equals: 'published' } }
    },
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      localized: true,
      admin: { description: 'URL 片段。中文 slug 可手動輸入。' },
    },
    { name: 'excerpt', type: 'textarea', required: true, localized: true },
    { name: 'cover', type: 'upload', relationTo: 'media', required: true },
    {
      name: 'ogImage',
      type: 'upload',
      relationTo: 'media',
      admin: { description: '社群分享圖（1200×630）。未填時 OpenGraph 退回使用封面。' },
    },
    { name: 'content', type: 'richText', required: true, localized: true },
    {
      name: 'stack',
      type: 'relationship',
      relationTo: 'tags',
      hasMany: true,
      admin: { description: '技術棧。沿用 tags collection，不另建 taxonomy。' },
    },
    {
      name: 'publishedAt',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'related',
      type: 'relationship',
      relationTo: 'inspirations',
      hasMany: true,
      admin: { description: '選填：手動指定相關筆記，未填時自動取同技術棧。' },
    },
    {
      name: 'sourceProject',
      type: 'relationship',
      relationTo: 'projects',
      admin: {
        description: '選填：舞台效果所屬或濃縮自的可玩作品。前台會組出 /works/<slug> 與 /demo/<slug>。',
      },
    },
    {
      name: 'sourcePath',
      type: 'text',
      admin: {
        description:
          '內部溯源欄位，僅供後台／content/ 查阅：效果實作的單一真實來源檔案路徑（如 apps/web/lib/motion/daylight-cluster.ts）。禁止在前台 UI／正文／JSON-LD／metadata 揭露。',
      },
    },
  ],
}
