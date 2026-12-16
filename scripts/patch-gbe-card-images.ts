import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

// Idempotent fix for the home "One group, many ways to build wealth"
// (groupBusinessExplorer) cards:
//   1. Agriculture card .image  -> agriculture-sprout.webp (p19 unified image),
//      replacing 8.png (tree plantation, p8, which belongs to the RE slider).
//   2. Business Brokerage card .image -> meeting-table-hex.webp,
//      replacing 23.png (white halo from background removal).
// Matches cards by title, matches media by filename, skips if already aligned.
// Touches nothing else on the page.
const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') { const o: any = {}; for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val); return o }
  return v
}

const TARGETS = [
  { cardTitle: 'Agriculture', filename: 'agriculture-sprout.webp' },
  { cardTitle: 'Business Brokerage', filename: 'meeting-table-hex.webp' },
]

const mediaId = (rel: any): number | undefined => (rel && typeof rel === 'object' ? rel.id : rel)

const run = async () => {
  const payload = await getPayload({ config })
  // depth:0 keeps relationship fields as plain IDs — stripIds must never touch
  // a populated media object (it would strip its `id` and corrupt the relation).
  const page = (await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  const gbe = (page.layout ?? []).find((b: any) => b.blockType === 'groupBusinessExplorer')
  if (!gbe) { console.error('groupBusinessExplorer block not found'); process.exit(1) }

  const fname = async (id?: number) => {
    if (id == null) return '(none)'
    const m = (await payload.find({ collection: 'media', where: { id: { equals: id } }, limit: 1, overrideAccess: true })).docs[0] as any
    return m?.filename ?? '?'
  }
  console.log('--- current cards ---')
  for (const [i, it] of (gbe.items ?? []).entries()) {
    const id = mediaId(it.image)
    console.log(`  [${i}] ${it.title} -> image ${id} (${await fname(id)})`)
  }

  let changed = false
  for (const t of TARGETS) {
    const media = (await payload.find({ collection: 'media', where: { filename: { equals: t.filename } }, limit: 1, overrideAccess: true })).docs[0] as any
    if (!media) { console.error(`media "${t.filename}" not found — aborting, no changes written`); process.exit(1) }
    const card = (gbe.items ?? []).find((it: any) => it.title === t.cardTitle)
    if (!card) { console.error(`card "${t.cardTitle}" not found`); process.exit(1) }
    const current = mediaId(card.image)
    if (current === media.id) {
      console.log(`= "${t.cardTitle}" already uses ${t.filename} (media ${media.id}) — skip`)
      continue
    }
    console.log(`~ "${t.cardTitle}" image ${current} -> ${media.id} (${t.filename})`)
    card.image = media.id
    changed = true
  }

  if (!changed) { console.log('No changes — all target cards already aligned.'); process.exit(0) }

  await payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(page.layout), _status: 'published' } as any, ...SKIP })
  console.log('Published home with updated groupBusinessExplorer card images.')
  process.exit(0)
}
run()
