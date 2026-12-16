import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

// Home "One group, many ways to build wealth" (groupBusinessExplorer) — PDF p6
// means ONE image per tab, not a slider. This:
//   - Real Estate: empties images[] (keeps its single image, 7.png)
//   - Agriculture: image -> vertical-agriculture-plantation.webp (p8 tree plantation)
//   - AiBi Management Consultancies: image -> vertical-community-book.webp (p10 open-book city)
// Business Brokerage and Financial Brokerage are left untouched. Matches cards by
// title, media by filename, idempotent, and touches no other card/field/hero.
const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') { const o: any = {}; for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val); return o }
  return v
}
const IMAGE_TARGETS = [
  { title: 'Agriculture', filename: 'vertical-agriculture-plantation.webp' },
  { title: 'AiBi Management Consultancies', filename: 'vertical-community-book.webp' },
]
const EMPTY_SLIDER = ['Real Estate']
const mediaId = (rel: any): number | undefined => (rel && typeof rel === 'object' ? rel.id : rel)

const run = async () => {
  const payload = await getPayload({ config })
  // depth:0 — relations stay as plain IDs so stripIds never corrupts a media object.
  const page = (await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  const gbe = (page.layout ?? []).find((b: any) => b.blockType === 'groupBusinessExplorer')
  if (!gbe) { console.error('groupBusinessExplorer block not found'); process.exit(1) }
  const cardBy = (title: string) => (gbe.items ?? []).find((it: any) => it.title === title)

  let changed = false

  for (const t of IMAGE_TARGETS) {
    const media = (await payload.find({ collection: 'media', where: { filename: { equals: t.filename } }, limit: 1, overrideAccess: true })).docs[0] as any
    if (!media) { console.error(`media "${t.filename}" not found — aborting, no changes written`); process.exit(1) }
    const card = cardBy(t.title)
    if (!card) { console.error(`card "${t.title}" not found`); process.exit(1) }
    const current = mediaId(card.image)
    if (current === media.id) { console.log(`= "${t.title}" image already ${t.filename} (${media.id}) — skip`); continue }
    console.log(`~ "${t.title}" image ${current} -> ${media.id} (${t.filename})`)
    card.image = media.id
    changed = true
  }

  for (const title of EMPTY_SLIDER) {
    const card = cardBy(title)
    if (!card) { console.error(`card "${title}" not found`); process.exit(1) }
    const n = (card.images ?? []).length
    if (n === 0) { console.log(`= "${title}" slider already empty — skip`); continue }
    console.log(`~ "${title}" slider [${n} rows] -> [] (keeps image ${mediaId(card.image)})`)
    card.images = []
    changed = true
  }

  if (!changed) { console.log('No changes — all cards already aligned.'); process.exit(0) }
  await payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(page.layout), _status: 'published' } as any, ...SKIP })
  console.log('Published home.')
  process.exit(0)
}
run()
