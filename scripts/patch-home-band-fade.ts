import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

// Both bands use the flat colours-PDF light blue.
const DESIRED: Record<string, string> = { skarduHotelFeature: 'tint', accountFaq: 'tint' }

const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') { const o: any = {}; for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val); return o }
  return v
}

const run = async () => {
  const payload = await getPayload({ config })
  const page = (await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  let changed = false
  for (const block of page.layout) {
    const want = DESIRED[block.blockType]
    if (want && block.background !== want) { console.log(`${block.blockType}: ${block.background} -> ${want}`); block.background = want; changed = true }
  }
  if (!changed) { console.log('No changes — already aligned'); process.exit(0) }
  // revalidatePath only works inside the Next server; publish Home once in the admin afterwards to clear its cache.
  await payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(page.layout), _status: "published" } as any, overrideAccess: true, context: { skipRevalidate: true } as any })
  console.log('Home published')
  process.exit(0)
}
run()
