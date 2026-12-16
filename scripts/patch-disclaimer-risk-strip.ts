/**
 * Prepend a highlighted risk-notice strip to /disclaimer, using the richTextBlock
 * `background: 'notice'` variant. Mirrors the text that used to live in the
 * header's riskNotice strip (now disabled).
 *
 * Idempotent.  NODE_ENV=development npx tsx scripts/patch-disclaimer-risk-strip.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const cfg = await config
const payload = await getPayload({ config: cfg })

const header = (await payload.findGlobal({ slug: 'header', overrideAccess: true })) as any
const lead = header?.riskNotice?.lead || 'Risk notice:'
const body = header?.riskNotice?.body || 'Trading in futures and financial markets carries inherent risk. No guaranteed returns. Enrichers operates under SECP regulatory oversight; content is for information and education, not personalised advice.'

const noticeBlock = {
  blockType: 'richTextBlock',
  sectionId: 'risk-notice',
  eyebrow: 'RISK NOTICE',
  heading: '',
  background: 'notice',
  showAccentBar: false,
  body: {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      direction: 'ltr',
      children: [
        {
          type: 'paragraph',
          format: '',
          indent: 0,
          version: 1,
          direction: 'ltr',
          textFormat: 0,
          textStyle: '',
          children: [
            { type: 'text', format: 1, mode: 'normal', style: '', text: lead + ' ', version: 1, detail: 0 },
            { type: 'text', format: 0, mode: 'normal', style: '', text: body, version: 1, detail: 0 },
          ],
        },
      ],
    },
  },
}

const { docs } = await payload.find({ collection: 'pages', where: { slug: { equals: 'disclaimer' } }, limit: 1, overrideAccess: true })
const page = docs[0] as any
if (!page) { console.error('No /disclaimer page found'); process.exit(1) }

const layout: any[] = Array.isArray(page.layout) ? page.layout : []
const existingIdx = layout.findIndex((b) => b?.blockType === 'richTextBlock' && b?.sectionId === 'risk-notice')

if (existingIdx === 0) {
  console.log('[disclaimer] risk-notice strip already in position 0 — nothing to do')
  process.exit(0)
}

if (existingIdx > 0) layout.splice(existingIdx, 1)
layout.unshift(noticeBlock)

await payload.update({
  collection: 'pages',
  id: page.id,
  data: { layout, _status: 'published' } as any,
  overrideAccess: true,
  context: { skipRevalidate: true } as any,
})

console.log('[disclaimer] prepended risk-notice strip (sectionId=risk-notice, background=notice)')
process.exit(0)
