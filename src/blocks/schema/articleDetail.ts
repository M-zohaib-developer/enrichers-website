import type { Block } from 'payload'
import { BlockquoteFeature, BoldFeature, FixedToolbarFeature, HeadingFeature, InlineToolbarFeature, ItalicFeature, LinkFeature, OrderedListFeature, UnderlineFeature, UnorderedListFeature, lexicalEditor } from '@payloadcms/richtext-lexical'

export const articleDetail: Block = {
  slug: 'articleDetail',
  labels: { singular: 'Article detail', plural: 'Article details' },
  fields: [
    { name: 'heading', type: 'text', required: true, label: 'Article title' },
    { name: 'category', type: 'text', defaultValue: 'Trading', required: true },
    { name: 'summary', type: 'textarea', required: true },
    { name: 'published', type: 'text', required: true },
    { name: 'author', type: 'text', defaultValue: 'Enrichers', required: true },
    { name: 'topic', type: 'text', defaultValue: 'Trading', required: true },
    { name: 'readingTime', type: 'text', defaultValue: '4 min', required: true },
    {
      name: 'featuredImage', type: 'upload', relationTo: 'media',
      admin: {
        components: {
          Description: {
            path: '@/fields/ImageGuide#ImageGuide',
            clientProps: { size: '800 × 600', ratio: 1.33, hint: 'Shown in the article sidebar on desktop' },
          },
        },
      },
    },
    {
      name: 'body', type: 'richText', required: true, label: 'Article content',
      editor: lexicalEditor({ features: ({ rootFeatures }) => [
        ...rootFeatures, HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }), BoldFeature(), ItalicFeature(), UnderlineFeature(), LinkFeature(), UnorderedListFeature(), OrderedListFeature(), BlockquoteFeature(), FixedToolbarFeature(), InlineToolbarFeature(),
      ] }),
    },
    { name: 'related', type: 'array', fields: [
      { name: 'title', type: 'text', required: true },
      { name: 'url', type: 'text', required: true },
      { name: 'summary', type: 'text' },
      { name: 'category', type: 'text' },
      { name: 'published', type: 'text' },
    ] },
    {
      name: 'inArticleCta',
      type: 'group',
      label: 'In-article CTA (end of article body)',
      fields: [
        { name: 'label', type: 'text', defaultValue: 'Book Consultation' },
        { name: 'url', type: 'text', defaultValue: '/contact-us/#consultation' },
      ],
    },
    {
      name: 'allArticlesLink',
      type: 'group',
      label: 'All-articles link (shown beside the in-article CTA)',
      fields: [
        { name: 'label', type: 'text', defaultValue: 'All articles' },
        { name: 'url', type: 'text', defaultValue: '/blogs/' },
      ],
    },
    {
      name: 'closingCta',
      type: 'group',
      label: 'Closing call-to-action box',
      fields: [
        { name: 'heading', type: 'text', defaultValue: 'Ready to Begin Your Investment Journey?' },
        { name: 'body', type: 'textarea', defaultValue: 'Open your PMEX or PSX trading account online with guidance from our team throughout the account opening process.' },
        { name: 'buttonLabel', type: 'text', defaultValue: 'Open My Account' },
        { name: 'buttonUrl', type: 'text', defaultValue: '/open-account/' },
      ],
    },
  ],
}
