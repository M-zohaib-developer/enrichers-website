import type { Block } from 'payload'
import { buttonsField } from './shared'
export const readyWhenYouAre: Block = {
  slug: 'readyWhenYouAre',
  labels: { singular: 'Ready When You Are CTA', plural: 'Ready When You Are CTAs' },
  fields: [
    { name: 'heading', type: 'text', defaultValue: 'Ready when you are.' },
    { name: 'variant', type: 'select', defaultValue: 'darkCard', options: [{ label: 'Dark card', value: 'darkCard' }, { label: 'Compact light band', value: 'compact' }] },
    {
      name: 'body',
      type: 'textarea',
      defaultValue: 'Open a PSX or PMEX account online, or speak to our team first.',
    },
    { ...buttonsField, defaultValue: [
      { blockType: 'primaryButton', label: 'Open an account', url: '/open-account/' },
      { blockType: 'secondaryButton', label: 'Talk to our experts', url: '/contact-us/#consultation' },
    ] },
    {
      name: 'offices',
      type: 'array',
      label: 'Office locations (optional)',
      admin: {
        description:
          'Each office renders as a link that opens its Google Maps location in a new tab. Leave empty to hide.',
      },
      fields: [
        { name: 'label', type: 'text', required: true, label: 'Office label (e.g. Lahore)' },
        {
          name: 'mapUrl',
          type: 'text',
          required: true,
          label: 'Google Maps URL',
          admin: { description: 'Full Google Maps link for this office.' },
        },
      ],
    },
    {
      name: 'riskNotice',
      type: 'textarea',
      defaultValue:
        'Trading in futures and financial markets carries inherent risk. No guaranteed returns. Regulated by the SECP.',
    },
  ],
}
