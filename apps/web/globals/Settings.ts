import type { GlobalConfig } from 'payload'

export const Settings: GlobalConfig = {
  slug: 'settings',
  access: {
    read: () => true,
    update: ({ req }) => Boolean(req.user),
  },
  fields: [
    { name: 'siteName', type: 'text', required: true, localized: true },
    { name: 'tagline', type: 'text', required: true, localized: true },
    { name: 'aboutIntro', type: 'richText', required: true, localized: true },
    {
      name: 'skills',
      type: 'array',
      required: true,
      localized: true,
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'note', type: 'text', required: true },
        {
          name: 'level',
          type: 'number',
          required: true,
          min: 0,
          max: 100,
          admin: { description: '0–100，對應技能指示線的填充比例。' },
        },
      ],
    },
    {
      name: 'processSteps',
      type: 'array',
      required: true,
      localized: true,
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'note', type: 'text', required: true },
      ],
    },
    { name: 'email', type: 'text', required: true },
    {
      name: 'whatsappNumber',
      type: 'text',
      required: true,
      admin: { description: 'E.164，不含 +、-、空白。例如 886912345678。' },
    },
    {
      name: 'socialLinks',
      type: 'array',
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'url', type: 'text', required: true },
      ],
    },
    {
      name: 'seoDefaults',
      type: 'group',
      localized: true,
      fields: [
        { name: 'title', type: 'text' },
        { name: 'description', type: 'textarea' },
        { name: 'ogImage', type: 'upload', relationTo: 'media' },
      ],
    },
  ],
}
