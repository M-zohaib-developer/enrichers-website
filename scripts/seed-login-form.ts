import 'dotenv/config'

import { getPayload } from 'payload'

import config from '../src/payload.config'

/**
 * Creates (or updates) the "Get Started" form that the header Login modal
 * submits to. Fields match the brief: name, phone, email.
 *
 * The modal looks this form up by title at runtime, so the title here
 * (GET_STARTED_FORM_TITLE) must stay in sync with the constant the modal uses.
 * Re-running is safe — it updates the existing form in place rather than
 * creating a duplicate.
 */

const GET_STARTED_FORM_TITLE = 'Get Started'

const message = (text: string) => ({
  root: {
    type: 'root',
    version: 1,
    children: [
      {
        type: 'paragraph',
        version: 1,
        children: [{ text, type: 'text', version: 1 }],
      },
    ],
  },
})

const run = async () => {
  const payload = await getPayload({ config })

  const fields = [
    { blockType: 'text', name: 'name', label: 'Full name', required: true, width: 100 },
    { blockType: 'text', name: 'phone', label: 'Phone number', required: true, width: 100 },
    { blockType: 'email', name: 'email', label: 'Email address', required: true, width: 100 },
  ]

  const common = {
    title: GET_STARTED_FORM_TITLE,
    fields,
    submitButtonLabel: 'Create my profile',
    confirmationType: 'message' as const,
    confirmationMessage: message('Thank you. Your profile is saved — our team will be in touch shortly.'),
    emails: [],
  }

  const existing = await payload.find({
    collection: 'forms',
    where: { title: { equals: GET_STARTED_FORM_TITLE } },
    limit: 1,
  })

  if (existing.docs[0]) {
    await payload.update({ collection: 'forms', id: existing.docs[0].id, data: common as any })
    console.log(`Updated form "${GET_STARTED_FORM_TITLE}" (id ${existing.docs[0].id}).`)
  } else {
    const created = await payload.create({ collection: 'forms', data: common as any })
    console.log(`Created form "${GET_STARTED_FORM_TITLE}" (id ${created.id}).`)
  }

  process.exit(0)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
