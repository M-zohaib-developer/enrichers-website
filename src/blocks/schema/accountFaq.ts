import type { Block } from 'payload'
import { bandBackgroundOptions } from './shared'
export const accountFaq: Block = {
  slug: 'accountFaq',
  labels: { singular: 'Frequently Asked Questions', plural: 'Frequently Asked Questions' },
  fields: [
    {
      name: 'background',
      type: 'select',
      defaultValue: 'default',
      options: bandBackgroundOptions,
      admin: { description: 'Section background. "Fades up" ends blue, so it can sit directly above a "fades down" band.' },
    },
    { name: 'eyebrow', type: 'text', defaultValue: 'Questions' },
    { name: 'heading', type: 'text', defaultValue: 'Before you open an account' },
    {
      name: 'categories',
      type: 'array',
      fields: [
        { name: 'label', type: 'text' },
        {
          name: 'items',
          type: 'array',
          fields: [
            { name: 'question', type: 'text' },
            { name: 'answer', type: 'textarea' },
          ],
        },
      ],
    },
  ],
}
