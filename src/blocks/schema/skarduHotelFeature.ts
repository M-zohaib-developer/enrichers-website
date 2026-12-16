import type { Block } from 'payload'
import { bandBackgroundOptions, buttonsField } from './shared'
export const skarduHotelFeature: Block = {
  slug: 'skarduHotelFeature',
  labels: { singular: 'Skardu Riverside Hotel Feature', plural: 'Skardu Riverside Hotel Features' },
  fields: [
    {
      name: 'background',
      type: 'select',
      defaultValue: 'default',
      options: bandBackgroundOptions,
      admin: { description: 'Section background. "Fades up" ends blue, so it can sit directly above a "fades down" band.' },
    },
    { name: 'eyebrow', type: 'text', defaultValue: 'Flagship project' },
    { name: 'heading', type: 'text', defaultValue: 'Skardu Riverside Hotel' },
    {
      name: 'body',
      type: 'textarea',
      defaultValue:
        'A purpose-built 5-star luxury hotel on 40 kanals of riverside land in Skardu, Gilgit-Baltistan.',
    },
    {
      name: 'status',
      type: 'text',
      defaultValue: 'Design Stage',
      admin: { description: 'Shown as "Status: <value>". Leave blank to hide.' },
    },
    {
      name: 'image', type: 'upload', relationTo: 'media',
      admin: {
        components: {
          Description: {
            path: '@/fields/ImageGuide#ImageGuide',
            clientProps: { size: '1200 × 900', ratio: 1.33, hint: 'Architectural render or site photography' },
          },
        },
      },
    },
    {
      name: 'imageCaption',
      type: 'text',
      defaultValue: 'Architectural visualisation',
      admin: {
        description: 'Overlaid on the bottom of the image. Leave blank to hide the caption.',
      },
    },
    {
      name: 'facts',
      type: 'array',
      fields: [
        { name: 'value', type: 'text' },
        { name: 'label', type: 'text' },
      ],
    },
    { ...buttonsField, defaultValue: [{ blockType: 'primaryButton', label: 'Explore Skardu Riverside Hotel', url: '/skardu-riverside-hotel/' }] },
  ],
}
