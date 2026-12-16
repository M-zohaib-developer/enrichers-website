import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

// Restores the Real Estate card slider on the home "One group, many ways to
// build wealth" (groupBusinessExplorer) block: images[] = 4 slides, in order.
// Matches the card by title, matches each slide media by filename, and is
// idempotent (skips if the array already holds exactly these 4 ids in order).
// Touches ONLY the Real Estate card's images[] — no other card or field.
const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') { const o: any = {}; for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val); return o }
  return v
}
const CARD_TITLE = 'Real Estate'
const SLIDES = [
  'vertical-real-estate-sketch.webp',
  'vertical-agriculture-plantation.webp',
  'meeting-table-hex.webp',
  'vertical-community-book.webp',
]
const mediaId = (rel: any): number | undefined => (rel && typeof rel === 'object' ? rel.id : rel)

const run = async () => {
  const payload = await getPayload({ config })
  // depth:0 — relationship fields stay as plain IDs so stripIds never touches a
  // populated media object (which would strip its `id` and corrupt the relation).
  const page = (await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  const gbe = (page.layout ?? []).find((b: any) => b.blockType === 'groupBusinessExplorer')
  if (!gbe) { console.error('groupBusinessExplorer block not found'); process.exit(1) }
  const card = (gbe.items ?? []).find((it: any) => it.title === CARD_TITLE)
  if (!card) { console.error(`card "${CARD_TITLE}" not found`); process.exit(1) }

  const ids: number[] = []
  for (const filename of SLIDES) {
    const m = (await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, overrideAccess: true })).docs[0] as any
    if (!m) { console.error(`media "${filename}" not found — aborting, no changes written`); process.exit(1) }
    ids.push(m.id)
  }

  const current = (card.images ?? []).map((r: any) => mediaId(r.image))
  if (current.length === ids.length && current.every((v: number, i: number) => v === ids[i])) {
    console.log(`No changes — "${CARD_TITLE}" slider already [${ids.join(', ')}].`); process.exit(0)
  }

  card.images = ids.map((id) => ({ image: id }))
  await payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(page.layout), _status: 'published' } as any, ...SKIP })
  console.log(`Restored "${CARD_TITLE}" slider: [${current.length ? current.join(', ') : '(empty)'}] -> [${ids.join(', ')}]`)
  process.exit(0)
}
run()
