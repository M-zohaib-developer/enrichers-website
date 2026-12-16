import type { Block } from 'payload'

export const knowledgeHero: Block = {
  slug: 'knowledgeHero',
  labels: { singular: 'Knowledge Hero', plural: 'Knowledge Heroes' },
  fields: [
    {
      name: 'breadcrumbs',
      type: 'array',
      label: 'Breadcrumb trail',
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'url', type: 'text' },
      ],
      defaultValue: [{ label: 'Home', url: '/' }, { label: 'FAQs', url: '' }],
    },
    { name: 'eyebrow', type: 'text', defaultValue: 'Knowledge center' },
    { name: 'heading', type: 'text', required: true, defaultValue: 'Frequently Asked Questions' },
    { name: 'body', type: 'textarea', label: 'Supporting text' },
    {
      name: 'cta',
      type: 'group',
      label: 'Hero button (optional)',
      admin: {
        description:
          'Optional call-to-action shown under the supporting text. Leave the label blank to hide it. Use a WhatsApp link (e.g. https://api.whatsapp.com/send?phone=…) to point visitors at chat.',
      },
      fields: [
        { name: 'label', type: 'text', admin: { description: 'e.g. "Ask Us". Blank hides the button.' } },
        { name: 'url', type: 'text', admin: { description: 'Where the button links.' } },
        { name: 'showWhatsAppIcon', type: 'checkbox', label: 'Show WhatsApp icon', defaultValue: true },
      ],
    },
    {
      name: 'image', type: 'upload', relationTo: 'media', label: 'Hero image',
      admin: {
        description: 'Single image shown beside the heading. Add slider rows below to rotate through several images.',
        components: {
          Description: {
            path: '@/fields/ImageGuide#ImageGuide',
            clientProps: { size: '1000 × 1000', ratio: 1, hint: 'Square image — Editor Guide spec is 1000 × 1000' },
          },
        },
      },
    },
    { name: 'imageAlt', type: 'text', label: 'Image alt text' },
    {
      name: 'images',
      label: 'Hero slider images (optional)',
      type: 'array',
      fields: [
        {
          name: 'image',
          type: 'upload',
          relationTo: 'media',
          required: true,
          admin: {
            components: {
              Description: {
                path: '@/fields/ImageGuide#ImageGuide',
                clientProps: { size: '1000 × 1000', ratio: 1, hint: 'Square slide image — Editor Guide spec is 1000 × 1000' },
              },
            },
          },
        },
      ],
      admin: {
        description:
          'Upload as many slides as you like. Two or more rows turns the hero image into an auto-rotating slider; one row (or none) keeps the single image above.',
      },
    },
    {
      name: 'imagesIntervalMs',
      label: 'Slide every (ms)',
      type: 'number',
      min: 800,
      max: 20000,
      defaultValue: 5000,
      admin: {
        description:
          'How long each slide stays visible. 2000 = 2 seconds. Only applies when two or more slider images are set.',
      },
    },
  ],
}
