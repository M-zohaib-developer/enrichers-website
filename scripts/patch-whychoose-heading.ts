/**
 * Align the home "Why Choose" section heading with the PDF (page 3):
 * "What you get with Enrichers" -> "Why Choose Enrichers?".
 * Only that one field on the clientServices block changes. Local API.
 *   npx tsx scripts/patch-whychoose-heading.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const stripIds = (value: any): any => {
  if (Array.isArray(value)) return value.map(stripIds)
  if (value && typeof value === 'object') {
    const out: any = {}
    for (const [k, v] of Object.entries(value)) if (k !== 'id') out[k] = stripIds(v)
    return out
  }
  return value
}

const run = async () => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
  const home: any = res.docs[0]
  const layout: any[] = JSON.parse(JSON.stringify(home.layout ?? []))
  let done = false
  for (const b of layout) {
    if (b.blockType === 'clientServices') { b.heading = 'Why Choose Enrichers?'; done = true }
  }
  if (!done) throw new Error('clientServices block not found')
  await payload.update({
    collection: 'pages', id: home.id,
    data: { layout: stripIds(layout), _status: 'published' } as any,
    overrideAccess: true, context: { skipRevalidate: true },
  })
  console.log('Why Choose heading -> "Why Choose Enrichers?"')
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
