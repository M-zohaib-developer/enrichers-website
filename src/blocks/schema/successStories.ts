import type { Block } from 'payload'
import { buttonsField } from './shared'

/**
 * Written client testimonials plus a set of client-meeting photographs,
 * focused on client education and collaboration (home page "Success Stories").
 * All copy, names and images are editor-managed.
 */
export const successStories: Block = {
  slug: 'successStories',
  labels: { singular: 'Success Stories', plural: 'Success Stories' },
  fields: [
    { name: 'sectionId', type: 'text', defaultValue: 'success-stories', label: 'Section ID' },
    { name: 'eyebrow', type: 'text', defaultValue: 'Success stories' },
    { name: 'heading', type: 'text', required: true, defaultValue: 'What our clients say' },
    { name: 'intro', type: 'textarea', label: 'Intro text (optional)' },
    {
      name: 'background',
      type: 'select',
      defaultValue: 'surface',
      options: [
        { label: 'White surface', value: 'surface' },
        { label: 'Sunken band', value: 'sunken' },
      ],
    },
    {
      name: 'testimonials',
      type: 'array',
      label: 'Written testimonials',
      minRows: 1,
      admin: { description: 'Add the approved client testimonials. Four is the designed count.' },
      fields: [
        { name: 'quote', type: 'textarea', required: true, label: 'Testimonial text' },
        { name: 'name', type: 'text', label: 'Client name (optional)' },
        { name: 'role', type: 'text', label: 'Client role / company (optional)' },
      ],
    },
    {
      name: 'images',
      type: 'array',
      label: 'Client-meeting images (optional)',
      admin: {
        description:
          'Photographs of client meetings — focus on client education and collaboration. 2–4 images render as a strip below the testimonials.',
      },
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
                clientProps: { size: '800 × 600', ratio: 1.33, hint: 'Client-meeting photo' },
              },
            },
          },
        },
        { name: 'alt', type: 'text', required: true, label: 'Image alt text' },
        { name: 'caption', type: 'text', label: 'Caption (optional)' },
      ],
    },
    { ...buttonsField, label: 'Call to action (optional)' },
  ],
}
