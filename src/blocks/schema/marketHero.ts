import type { Block } from 'payload'
import { buttonsField } from './shared'

export const marketHero: Block = {
  slug: 'marketHero',
  labels: { singular: 'Market Hero', plural: 'Market Heroes' },
  fields: [
    { name: 'eyebrow', type: 'text', defaultValue: 'SECP-regulated broker · Lahore, since 2011' },
    {
      name: 'heading',
      type: 'text',
      required: true,
      defaultValue: "Trade Pakistan's markets with a licensed broker beside you.",
    },
    { name: 'headingAccent', type: 'text', defaultValue: 'with a licensed broker beside you.' },
    { name: 'headingLineOne', type: 'text', defaultValue: "Trade Pakistan's" },
    { name: 'headingLineTwo', type: 'text', defaultValue: 'markets with a licensed' },
    { name: 'headingLineThree', type: 'text', defaultValue: 'broker beside you.' },
    {
      name: 'body',
      type: 'textarea',
      defaultValue:
        'Invest in PSX equities, or trade gold, oil, currencies and US index futures on PMEX — with research, risk management and client support 24/5.',
    },
    { name: 'showButtons', type: 'checkbox', defaultValue: true, label: 'Show hero buttons' },
    { ...buttonsField, defaultValue: [
      { blockType: 'primaryButton', label: 'Open an account', url: '/open-account/' },
      { blockType: 'secondaryButton', label: 'Talk to our experts', url: '/contact-us/#consultation' },
    ] },
    {
      name: 'heroImage',
      label: 'Hero image',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: 'Trading-floor image shown beside the hero content.',
        components: {
          Description: {
            path: '@/fields/ImageGuide#ImageGuide',
            clientProps: { size: '1600 × 1280', ratio: 1.25, hint: 'Trading-floor or market photo (5:4) — Editor Guide spec is 1600 × 1280' },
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
                clientProps: { size: '1600 × 1280', ratio: 1.25, hint: 'Slide image (5:4) — Editor Guide spec is 1600 × 1280' },
              },
            },
          },
        },
      ],
      admin: {
        description:
          'Add two or more rows to turn the hero image into a slider. One row, or none, renders the single Hero image above instead.',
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
      name: 'badges',
      type: 'array',
      fields: [{ name: 'label', type: 'text' }],
      defaultValue: [
        { label: 'PSX TREC holder' },
        { label: 'PMEX corporate member' },
        { label: 'Regulated by the SECP' },
      ],
    },
  ],
}
