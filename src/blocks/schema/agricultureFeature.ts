import type { Block } from 'payload'
import { buttonsField } from './shared'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import {
  BoldFeature,
  FixedToolbarFeature,
  HeadingFeature,
  InlineToolbarFeature,
  ItalicFeature,
  LinkFeature,
  OrderedListFeature,
  ParagraphFeature,
  UnorderedListFeature,
} from '@payloadcms/richtext-lexical'

export const agricultureFeature: Block = {
  slug: 'agricultureFeature',
  labels: { singular: 'Agriculture Feature', plural: 'Agriculture Features' },
  fields: [
    { name: 'sectionId', type: 'text', label: 'Section ID' },
    { name: 'eyebrow', type: 'text', label: 'Eyebrow (optional)' },
    { name: 'heading', type: 'text', required: true },
    {
      name: 'image', type: 'upload', relationTo: 'media', required: true,
      admin: {
        components: {
          Description: {
            path: '@/fields/ImageGuide#ImageGuide',
            clientProps: { size: '1200 × 800', ratio: 1.5, hint: '3:2 landscape — field, farm, or project photography (Editor Guide spec)' },
          },
        },
      },
    },
    { name: 'imageAlt', type: 'text', label: 'Image alt text' },
    { name: 'imagePosition', type: 'select', defaultValue: 'right', options: [{ label: 'Image right', value: 'right' }, { label: 'Image left', value: 'left' }] },
    {
      name: 'body', type: 'richText', required: true,
      editor: lexicalEditor({ features: [ParagraphFeature(), HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }), BoldFeature(), ItalicFeature(), LinkFeature(), UnorderedListFeature(), OrderedListFeature(), FixedToolbarFeature(), InlineToolbarFeature()] }),
      admin: { description: 'Use paragraphs, links, bold text, and arrow-style bullet lists.' },
    },
    {
      name: 'chipGroups',
      type: 'array',
      label: 'Chip groups (optional)',
      admin: { description: 'Pill lists shown above the buttons — e.g. Features, Nearby attractions, Focus areas.' },
      fields: [
        { name: 'heading', type: 'text', label: 'Group heading (optional)' },
        { name: 'chips', type: 'array', fields: [{ name: 'label', type: 'text', required: true }] },
      ],
    },
    { ...buttonsField, label: 'Feature buttons' },
  ],
}
