import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

// Reverts the prior-session Real Estate card slider: the PDF never called for a
// 4-image slider on the "One group, many ways to build wealth" Real Estate card,
// so this clears images[] and the card falls back to its single `image` (7.png).
// Idempotent: if the slider is already empty, it reports and exits.
const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') { const o: any = {}; for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val); return o }
  return v
}
const CARD_TITLE = 'Real Estate'

const run = async () => {
  const payload = await getPayload({ config })
  const page = (await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  const gbe = (page.layout ?? []).find((b: any) => b.blockType === 'groupBusinessExplorer')
  if (!gbe) { console.error('groupBusinessExplorer block not found'); process.exit(1) }
  const card = (gbe.items ?? []).find((it: any) => it.title === CARD_TITLE)
  if (!card) { console.error(`card "${CARD_TITLE}" not found`); process.exit(1) }

  const current = (card.images ?? []).map((r: any) => (typeof r.image === 'object' ? r.image?.id : r.image))
  if (current.length === 0) { console.log('No changes — Real Estate card slider already empty (single image only).'); process.exit(0) }

  card.images = []
  await payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(page.layout), _status: 'published' } as any, ...SKIP })
  console.log(`Reverted "${CARD_TITLE}" slider: removed ${current.length} images [${current.join(', ')}] -> single image only.`)
  process.exit(0)
}
run()
