/**
 * Reorder the homepage so the PDF-specified sections run in the exact PDF
 * sequence. Non-destructive: blocks are only reordered (no content changes,
 * nothing dropped). Any block not named by the PDF is kept, in its original
 * relative order, after the Beginner's Guide lead magnet.
 *
 * PDF order (pages 2–5):
 *   Hero → Who We Are → Why Choose → Success Stories → Leadership →
 *   Awards → Licenses/Regulation → How to Get Started → Beginner's Guide
 *
 *   npx tsx scripts/reorder-home.ts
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

  const res = await payload.find({
    collection: 'pages',
    where: { slug: { equals: 'home' } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    draft: true,
  })
  const home: any = res.docs[0]
  if (!home) throw new Error('home page not found')
  const blocks: any[] = JSON.parse(JSON.stringify(home.layout ?? []))

  const used = new Set<number>()
  const take = (pred: (b: any) => boolean) => {
    const i = blocks.findIndex((b, idx) => !used.has(idx) && pred(b))
    if (i === -1) return null
    used.add(i)
    return blocks[i]
  }

  // Exact PDF order. Each picker grabs the first still-unused matching block.
  const pickers: Array<(b: any) => boolean> = [
    (b) => b.blockType === 'marketHero', // 1. Hero
    (b) => b.blockType === 'richTextBlock' && b.sectionId === 'who-we-are', // 2. Who We Are
    (b) => b.blockType === 'clientServices', // 3. Why Choose Enrichers
    (b) => b.blockType === 'successStories', // 4. Success Stories
    (b) => b.blockType === 'teamGrid' && b.sectionId === 'leadership', // 5. Leadership
    (b) => b.blockType === 'licensingCredentials' && b.sectionId === 'awards', // 6. Awards
    (b) => b.blockType === 'licensingCredentials' && b.sectionId !== 'awards', // 7. Licenses/Regulation
    (b) => b.blockType === 'accountOpeningSteps', // 8. How to Get Started
    (b) => b.blockType === 'readyWhenYouAre' && /new to investing/i.test(b.heading ?? ''), // 9. Beginner's Guide
  ]

  const ordered: any[] = []
  for (const p of pickers) {
    const b = take(p)
    if (b) ordered.push(b)
  }
  // Keep every remaining block (not named by the PDF) in original order.
  blocks.forEach((b, idx) => {
    if (!used.has(idx)) ordered.push(b)
  })

  await payload.update({
    collection: 'pages',
    id: home.id,
    data: { layout: stripIds(ordered), _status: 'published' } as any,
    overrideAccess: true,
    context: { skipRevalidate: true },
  })

  console.log('Home reordered to PDF sequence:')
  ordered.forEach((b, i) => console.log('  ', i, b.blockType, b.sectionId ? `(${b.sectionId})` : ''))
  process.exit(0)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
