import type { Block } from 'payload'
const buttonFields = [
  { name: 'label', type: 'text' as const },
  { name: 'url', type: 'text' as const },
  {
    name: 'variant',
    type: 'select' as const,
    defaultValue: 'primary',
    options: [
      { label: 'Primary (white solid)', value: 'primary' },
      { label: 'Secondary (outline)', value: 'secondary' },
    ],
    admin: { description: 'Primary renders white on dark; secondary renders outline.' },
  },
  {
    name: 'icon',
    type: 'select' as const,
    defaultValue: 'none',
    options: [
      { label: 'No icon', value: 'none' },
      { label: 'Windows', value: 'windows' },
      { label: 'Google Play', value: 'googlePlay' },
      { label: 'App Store / Apple', value: 'appStore' },
    ],
    admin: { description: 'Optional platform logo shown before the label (used on download heroes such as MT5).' },
  },
]

export const serviceHero: Block = {
  slug: 'serviceHero',
  labels: { singular: 'Service Hero', plural: 'Service Heroes' },
  fields: [
    {
      name: 'theme',
      type: 'select',
      defaultValue: 'dark',
      options: [
        { label: 'Dark (inverse navy — service pages)', value: 'dark' },
        { label: 'Light (white — open account, regulation etc.)', value: 'light' },
      ],
    },
    {
      name: 'heroVariant',
      type: 'select',
      defaultValue: 'standard',
      options: [
        { label: 'Standard service hero', value: 'standard' },
        { label: 'Platform download hero', value: 'platform' },
      ],
      admin: { description: 'Use the platform variant for product download pages with feature highlights.' },
    },
    {
      name: 'breadcrumbs',
      type: 'array',
      label: 'Breadcrumb trail',
      admin: { description: 'Items shown above the heading. First item is usually Home.' },
      defaultValue: [
        { label: 'Home', url: '/' },
      ],
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'url', type: 'text' },
      ],
    },
    {
      name: 'breadcrumbPosition',
      type: 'select',
      defaultValue: 'top',
      options: [
        { label: 'Above heading', value: 'top' },
        { label: 'Below heading', value: 'bottom' },
      ],
      admin: { description: 'Use below heading for split product/platform heroes.' },
    },
    {
      name: 'showBottomBorder',
      type: 'checkbox',
      defaultValue: true,
      label: 'Show bottom border',
    },
    {
      name: 'eyebrow',
      type: 'text',
      admin: { description: 'Small text above the heading with a junction-mark icon.' },
    },
    {
      name: 'heading',
      type: 'text',
      required: true,
    },
    {
      name: 'headingLineTwo',
      type: 'text',
      label: 'Second-line heading (optional)',
      admin: { description: 'Rendered on a new line in the accent colour — used across the vertical heroes for the location / outcome half of the title.' },
    },
    {
      name: 'headingAccent',
      type: 'text',
      label: 'Highlighted heading segment (optional)',
      admin: { description: 'The exact text is rendered in the accent color inside the platform hero.' },
    },
    {
      name: 'tagline',
      type: 'text',
      label: 'Tagline (optional)',
      admin: {
        description:
          'A short line sitting between the heading and the body, shown in quotes. Used for a brand promise such as "There is always a bid for every ask."',
      },
    },
    {
      name: 'body',
      type: 'textarea',
      label: 'Body text',
    },
    {
      name: 'heroImage',
      type: 'upload',
      relationTo: 'media',
      label: 'Right-side hero image (optional)',
      admin: {
        description: 'Adds a responsive image beside the hero content. Add rows to the slider below to rotate through several images.',
        components: {
          Description: {
            path: '@/fields/ImageGuide#ImageGuide',
            clientProps: { size: '1600 × 1480', ratio: 1.08, hint: 'Right-side hero image — upload at least 1600 px wide so retina screens stay sharp' },
          },
        },
      },
    },
    {
      // Extends `heroImage` rather than replacing it: one picture stays one
      // picture, and the box only turns into a slider once a second row is
      // added. Leaving this empty keeps the hero exactly as it was.
      name: 'heroImages',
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
                clientProps: { size: '1600 × 1480', ratio: 1.08, hint: 'Slide image — upload at least 1600 px wide to keep retina/full-HD screens sharp' },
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
      name: 'heroImagesIntervalMs',
      label: 'Slide every (ms)',
      type: 'number',
      min: 800,
      max: 20000,
      defaultValue: 5000,
      admin: {
        description:
          'How long each slide stays visible before advancing. 2000 = 2 seconds, 5000 = 5 seconds. Only applies when two or more slider images are set.',
      },
    },
    {
      name: 'primary',
      type: 'group',
      label: 'Primary button',
      fields: buttonFields,
    },
    {
      name: 'secondary',
      type: 'group',
      label: 'Secondary button',
      fields: buttonFields,
    },
    {
      name: 'tertiary',
      type: 'group',
      label: 'Tertiary button (optional)',
      admin: { description: 'Third CTA pill — leave label/url blank to hide. Used for additional download stores on platform heroes.' },
      fields: buttonFields,
    },
    {
      name: 'quaternary',
      type: 'group',
      label: 'Quaternary button (optional)',
      admin: { description: 'Fourth CTA pill — leave label/url blank to hide.' },
      fields: buttonFields,
    },
    {
      name: 'badges',
      type: 'array',
      label: 'Credential badges',
      admin: { description: 'Shield-icon pills shown below the buttons (e.g. PSX TREC holder).' },
      fields: [{ name: 'label', type: 'text', required: true }],
      defaultValue: [],
    },
    {
      name: 'heroBenefits',
      type: 'array',
      label: 'Platform hero benefits',
      admin: { description: 'Optional highlights shown in the platform download hero.' },
      fields: [
        {
          name: 'icon',
          type: 'select',
          defaultValue: 'fast',
          options: [
            { label: 'Fast / lightning', value: 'fast' },
            { label: 'Shield / secure', value: 'secure' },
            { label: 'Devices', value: 'devices' },
            { label: 'Markets / chart', value: 'markets' },
          ],
        },
        { name: 'title', type: 'text', required: true },
        { name: 'body', type: 'text', required: true },
      ],
    },
  ],
}
