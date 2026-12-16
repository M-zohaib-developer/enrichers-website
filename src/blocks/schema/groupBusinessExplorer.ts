import type { Block } from 'payload'
import { buttonsField } from './shared'
export const groupBusinessExplorer: Block = {
  slug: 'groupBusinessExplorer',
  labels: { singular: 'Group Business Explorer', plural: 'Group Business Explorers' },
  fields: [
    { name: 'eyebrow', type: 'text', defaultValue: 'Beyond brokerage' },
    { name: 'heading', type: 'text', defaultValue: 'Part of a diversified investment group' },
    {
      name: 'body',
      type: 'textarea',
      defaultValue:
        'Enrichers also builds real assets — land, farms and hospitality — and advises on buying and selling businesses.',
    },
    { ...buttonsField, defaultValue: [
      { blockType: 'primaryButton', label: 'Explore business', url: '/' },
      { blockType: 'secondaryButton', label: 'Book a consultation', url: '/contact-us/' },
    ] },
    {
      name: 'items',
      type: 'array',
      fields: [
        { name: 'label', type: 'text' },
        { name: 'eyebrow', type: 'text' },
        { name: 'title', type: 'text' },
        { name: 'quote', type: 'text' },
        { name: 'body', type: 'textarea' },
        {
          name: 'tags',
          type: 'text',
          label: 'Category line (optional)',
          admin: {
            description: 'Dot-separated list of sub-areas shown under the body, e.g. "Baab-ul-Ilm Research · Arid Land Development · Smart Farming".',
          },
        },
        { name: 'url', type: 'text' },
        {
          name: 'icon',
          type: 'select',
          defaultValue: 'document',
          options: [
            { label: 'Document', value: 'document' },
            { label: 'Development', value: 'development' },
            { label: 'Agriculture', value: 'agriculture' },
            { label: 'Research', value: 'research' },
            { label: 'Hospitality', value: 'hospitality' },
          ],
        },
        {
          name: 'image',
          type: 'upload',
          relationTo: 'media',
          label: 'Panel image (LP:2) — optional',
          admin: {
            description: 'Fills the portrait panel for this business. Leave empty to show the icon instead.',
            components: {
              Description: {
                path: '@/fields/ImageGuide#ImageGuide',
                clientProps: { size: '800 × 1000', ratio: 0.8, hint: 'Portrait business photo 4:5 (LP:2) — falls back to the icon' },
              },
            },
          },
        },
        {
          // Extends `image` rather than replacing it, exactly like
          // marketHero.heroImages: one picture stays one picture, and the panel
          // only becomes a slider once a second row is added. Empty keeps the
          // single Panel image above.
          name: 'images',
          label: 'Panel slider images (optional)',
          type: 'array',
          maxRows: 6,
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
                    clientProps: { size: '800 × 1000', ratio: 0.8, hint: 'Slide image (4:5) — contained on the navy panel' },
                  },
                },
              },
            },
          ],
          admin: {
            description:
              'Add two or more rows to turn the portrait panel into a slider. One row, or none, renders the single Panel image above instead.',
          },
        },
        { ...buttonsField },
      ],
    },
  ],
}
