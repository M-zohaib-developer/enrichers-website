import type { Block } from 'payload'
import { buttonsField } from './shared'

export const requirementsChecklist: Block = {
  slug: 'requirementsChecklist',
  labels: { singular: 'Requirements Checklist', plural: 'Requirements Checklists' },
  fields: [
    { name: 'sectionId', type: 'text', defaultValue: 'documents', label: 'Section ID' },
    { name: 'eyebrow', type: 'text', defaultValue: 'Documentation' },
    { name: 'heading', type: 'text', defaultValue: "What you'll need", required: true },
    {
      name: 'displayAs',
      type: 'select',
      defaultValue: 'list',
      label: 'Display groups as',
      options: [
        { label: 'Side-by-side lists', value: 'list' },
        { label: 'Switchable tabs', value: 'tabs' },
      ],
      admin: {
        description:
          'Tabs: each group becomes its own tab (e.g. "PSX Normal" and "PSX Sahulat"). The group title is the tab label.',
      },
    },
    {
      name: 'groups',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        { name: 'title', type: 'text', required: true, label: 'Group title' },
        {
          name: 'items',
          type: 'array',
          required: true,
          fields: [{ name: 'label', type: 'text', required: true }],
        },
        { ...buttonsField, label: 'Group buttons' },
      ],
    },
  ],
}
