/**
 * Seeds the two pop-up forms in the Forms collection and points the
 * Settings → Pop-ups config at them:
 *
 *   1. "Newsletter Signup"   — a single email field (5s newsletter pop-up)
 *   2. "Investment Enquiry"  — Full Name, Contact Number, Preferred Market
 *                              (PSX / PMEX / Both) for the 30s enquiry pop-up
 *
 * Submissions go to Form Submissions and fire the branded notification email,
 * exactly like every other form. Safe to re-run — forms are matched by title.
 *
 * Run with push disabled so a fresh getPayload does not try to sync schema:
 *   NODE_ENV=production npx tsx scripts/seed-popup-forms.ts
 */
import 'dotenv/config'

import { getPayload } from 'payload'
import config from '../src/payload.config'

const ctx = { context: { skipRevalidate: true } } as const

const message = (text: string) => ({
  root: {
    type: 'root',
    version: 1,
    children: [
      { type: 'paragraph', version: 1, children: [{ text, type: 'text', version: 1 }] },
    ],
  },
})

const run = async () => {
  const payload = await getPayload({ config })

  const upsertForm = async (title: string, data: Record<string, unknown>) => {
    const existing = await payload.find({ collection: 'forms', where: { title: { equals: title } }, limit: 1 })
    const payloadData = { title, ...data } as never
    return existing.docs[0]
      ? payload.update({ collection: 'forms', id: existing.docs[0].id, data: payloadData })
      : payload.create({ collection: 'forms', data: payloadData })
  }

  const newsletterForm = await upsertForm('Newsletter Signup', {
    fields: [{ blockType: 'email', name: 'email', label: 'Email Address', required: true, width: 100 }],
    submitButtonLabel: 'Subscribe to Our Newsletter',
    confirmationType: 'message',
    confirmationMessage: message('Thank you for subscribing. Market insights are on their way to your inbox.'),
    emails: [],
  })

  const enquiryForm = await upsertForm('Investment Enquiry', {
    fields: [
      { blockType: 'text', name: 'fullName', label: 'Full Name', required: true, width: 100 },
      { blockType: 'text', name: 'contactNumber', label: 'Contact Number', required: true, width: 100 },
      {
        blockType: 'select',
        name: 'preferredMarket',
        label: 'Preferred Market',
        required: true,
        width: 100,
        defaultValue: 'PSX',
        options: [
          { label: 'PSX – Pakistan Stock Exchange', value: 'PSX' },
          { label: 'PMEX – Pakistan Mercantile Exchange', value: 'PMEX' },
          { label: 'Both', value: 'Both' },
        ],
      },
    ],
    submitButtonLabel: 'Submit',
    confirmationType: 'message',
    confirmationMessage: message('Thank you. An Enrichers representative will be in touch shortly.'),
    emails: [],
  })

  await payload.updateGlobal({
    slug: 'site-settings',
    data: {
      newsletterPopup: {
        enabled: true,
        form: newsletterForm.id,
        delaySeconds: 5,
        // A plain close reappears on the next refresh; only submitting the form
        // or ticking "Don't show again" hides it permanently.
        frequency: 'always',
        eyebrow: 'ENRICHERS INVESTMENT GROUP',
        heading: 'Stay Ahead of the Market.',
        body: 'Get the latest market insights, investment research, financial news and updates delivered straight to your inbox.',
        consentText:
          'By subscribing, you agree to receive email communications from Enrichers Investment Group. You can unsubscribe at any time.',
        dismissLabel: 'Maybe Later',
      },
      enquiryPopup: {
        enabled: true,
        form: enquiryForm.id,
        delaySeconds: 30,
        // A plain close reappears on the next refresh; only submitting the form
        // or ticking "Don't show again" hides it permanently.
        frequency: 'always',
        eyebrow: 'ENRICHERS INVESTMENT GROUP',
        heading: "Let's Talk About Your Investment Goals.",
        body: 'Interested in exploring investment opportunities? Share your details and our representative will get in touch.',
        consentText:
          'By submitting, you agree to be contacted by an Enrichers representative regarding your enquiry.',
        dismissLabel: 'Maybe Later',
      },
    } as never,
    ...ctx,
  })

  payload.logger.info(
    `Seeded pop-up forms (Newsletter #${newsletterForm.id}, Investment Enquiry #${enquiryForm.id}) and enabled both pop-ups`,
  )
  process.exit(0)
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
