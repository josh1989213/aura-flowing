import type { CollectionConfig } from 'payload'

export const Projects: CollectionConfig = {
  slug: 'projects',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'industry', 'demoKind', 'featured', 'order'],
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
    {
      name: 'title',
      type: 'text',
      required: true,
      localized: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      localized: true,
    },
    {
      name: 'summary',
      type: 'textarea',
      required: true,
      localized: true,
    },
    {
      name: 'designConcept',
      type: 'textarea',
      required: true,
      localized: true,
      admin: {
        description: '設計構想含美術方向。卡片下方預設 2 行，可展開看全文。',
      },
    },
    {
      name: 'industry',
      type: 'select',
      required: true,
      admin: {
        description: '卡片標籤與 /works 篩選依據。',
      },
      options: [
        { label: 'Portfolio (本站)', value: 'portfolio' },
        { label: 'Architecture', value: 'architecture' },
        { label: 'Coffee', value: 'coffee' },
        { label: 'SaaS', value: 'saas' },
        { label: 'Skincare', value: 'skincare' },
      ],
    },
    {
      name: 'description',
      type: 'richText',
      required: true,
      localized: true,
    },
    {
      name: 'thumbnail',
      type: 'upload',
      relationTo: 'media',
      required: true,
    },
    {
      name: 'cardVideo',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: '卡片 hero 影片（WebM/AV1，H.264 fallback）。8–12 秒、< 2 MiB。',
      },
    },
    {
      name: 'cardPoster',
      type: 'upload',
      relationTo: 'media',
      required: true,
      admin: {
        description: '影片 poster；無影片或 reduced-motion 時顯示。',
      },
    },
    {
      name: 'heroMedia',
      type: 'upload',
      relationTo: 'media',
      required: true,
    },
    {
      name: 'techTags',
      type: 'relationship',
      relationTo: 'tags',
      hasMany: true,
      required: true,
    },
    {
      name: 'interactionNotes',
      type: 'array',
      required: true,
      localized: true,
      fields: [
        { name: 'action', type: 'text', required: true },
        { name: 'result', type: 'text', required: true },
      ],
    },
    {
      name: 'techBreakdown',
      type: 'array',
      fields: [{ name: 'item', type: 'text', required: true }],
    },
    {
      name: 'results',
      type: 'richText',
    },
    {
      name: 'demoSlug',
      type: 'text',
      admin: {
        description: '對應 /demos/{demoSlug}/。不含前綴。demoKind = site 時留空。',
      },
    },
    {
      name: 'demoKind',
      type: 'select',
      required: true,
      defaultValue: 'embedded',
      options: [
        { label: 'Embedded (/demo/[slug])', value: 'embedded' },
        { label: 'Site (/)', value: 'site' },
      ],
    },
    {
      name: 'featured',
      type: 'checkbox',
      required: true,
      defaultValue: false,
    },
    {
      name: 'order',
      type: 'number',
    },
  ],
}
