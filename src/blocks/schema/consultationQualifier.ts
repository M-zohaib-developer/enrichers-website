import type { Block } from 'payload'
import { bandBackgroundOptions } from './shared'

export const consultationQualifier: Block = {
  slug: 'consultationQualifier',
  labels: { singular: 'Consultation / Qualifier Form', plural: 'Consultation / Qualifier Forms' },
  fields: [
    {
      name: 'background',
      type: 'select',
      defaultValue: 'default',
      options: bandBackgroundOptions,
      admin: { description: 'Section background. Default is the standard light-blue band; the two light blue options choose which way it fades.' },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            { name: 'eyebrow', type: 'text', defaultValue: 'Investor enquiries' },
            { name: 'heading', type: 'text', defaultValue: 'Talk to us about the project' },
            { name: 'subheading', type: 'textarea', label: 'Subheading (optional)', admin: { description: 'Shown below the main heading when provided.' } },
          ],
        },
        {
          label: 'Contact',
          fields: [
            { name: 'phone', type: 'text', defaultValue: '(042) 111 111 333' },
            { name: 'phoneHref', type: 'text', defaultValue: 'tel:+9242111111333' },
            { name: 'whatsappUrl', type: 'text', defaultValue: 'https://api.whatsapp.com/send?phone=9242111111333' },
            { name: 'whatsappLabel', type: 'text', defaultValue: 'WhatsApp our client support' },
            { name: 'email', type: 'text', defaultValue: 'connect@enrichers.com.pk' },
            { name: 'emailHref', type: 'text', defaultValue: 'mailto:connect@enrichers.com.pk' },
            { name: 'hours', type: 'text', defaultValue: 'Monday – Friday, 24/5 · Saturday, Sunday & public holidays closed' },
            { name: 'address', type: 'textarea', label: 'Office address (optional)', admin: { description: 'Shown under the contact details.' } },
          ],
        },
        {
          label: 'Form',
          fields: [
            {
              name: 'formMode',
              type: 'select',
              defaultValue: 'wizard',
              options: [
                { label: 'Guided multi-step form', value: 'wizard' },
                { label: 'Single-page enquiry form', value: 'singlePage' },
              ],
            },
            { name: 'formStepLabel', type: 'text', defaultValue: 'Step 1 of 4 · Demo — nothing is submitted' },
            { name: 'formHeading', type: 'text', defaultValue: "Let's find the right investment path for you" },
            { name: 'formIntro', type: 'text', defaultValue: "Just a few quick questions, so we don't waste your time." },
            {
              name: 'reassurance',
              type: 'text',
              label: 'Reassurance line (optional)',
              admin: {
                description:
                  'The small line beside the submit button, e.g. "Your details stay confidential and are used only to reply to you." The component already read this field; it was never declared here, so anything set was dropped and the placeholder "Demo form — nothing is submitted from this preview." showed instead.',
              },
            },
            { name: 'termsUrl', type: 'text', label: 'Terms URL (optional)' },
            { name: 'termsLabel', type: 'text', label: 'Terms link label (optional)', defaultValue: 'Terms & Conditions' },
            {
              name: 'form',
              type: 'relationship',
              relationTo: 'forms',
              required: true,
              admin: { description: 'Select the form document managed in the Forms collection.' },
            },
          ],
        },
      ],
    },
  ],
}
