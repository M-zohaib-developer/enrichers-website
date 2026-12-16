/**
 * Part 2 — add the "Ask Us" WhatsApp CTA to the FAQs hero (knowledgeHero).
 * Requires the knowledgeHero.cta schema field (added in schema/knowledgeHero.ts).
 * Run with NODE_ENV=development so Payload's dev push creates the additive
 * columns on the LOCAL database before the content write.
 *
 *   NODE_ENV=development npx tsx scripts/patch-part2-faq-cta.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') {
    const o: any = {}
    for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val)
    return o
  }
  return v
}

const run = async () => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'pages', where: { slug: { equals: 'faqs' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
  const page: any = res.docs[0]
  if (!page) throw new Error('faqs not found')
  const layout: any[] = JSON.parse(JSON.stringify(page.layout))

  const hero = layout.find((b) => b.blockType === 'knowledgeHero')
  if (!hero) throw new Error('knowledgeHero not found on faqs')
  hero.cta = {
    label: 'Ask Us',
    url: 'https://api.whatsapp.com/send?phone=9242111111333',
    showWhatsAppIcon: true,
  }

  await payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(layout), _status: 'published' } as any, ...SKIP })
  console.log('faqs: hero "Ask Us" WhatsApp CTA set and published')
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
