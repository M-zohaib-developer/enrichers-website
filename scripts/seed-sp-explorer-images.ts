/**
 * Puts a matching picture on each tab of the Strategic Partner page's
 * "Seven businesses to refer into" explorer (groupBusinessExplorer).
 *
 * The block already supports a per-item `image` (the 4:5 portrait panel); the
 * seven items simply had none, so they fell back to the line icon. This reuses
 * the same brand assets the individual business pages already carry, matched to
 * each business by its item label. The canonical record of this mapping also
 * lives in scripts/seed-website-images.ts — keep the two in step.
 *
 * Targeted on purpose: it reads the published Strategic Partner layout, sets the
 * image on the explorer items, and writes it straight back (published), so no
 * other page's draft is disturbed. Local only.
 *
 *   NODE_ENV=production npx tsx scripts/seed-sp-explorer-images.ts
 */
import 'dotenv/config'
import path from 'path'
import { fileURLToPath } from 'url'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const BRAND = path.resolve(dirname, '../public/brand')

/** file in public/brand -> alt text stored on the media document (matches seed-website-images.ts). */
const ASSETS: Record<string, string> = {
  'psx-laptop.webp': 'Laptop showing the Pakistan Stock Exchange market summary',
  'commodities-basket.webp': 'Sacks of grain and cotton beside oil barrels and metal bars',
  'meeting-table-hex.webp': 'Hexagonal boardroom table with six chairs and the Enrichers mark inlaid',
  'hero-slider-arid-land.webp': 'Cracked arid land with bare trees under a clear sky',
  'vertical-agriculture-plantation.webp': 'Aerial view of a tree plantation with birds overhead',
  'vertical-aibi-book.webp': 'Open book with a school, hospital and city rising from its pages',
  'dubai-skyline.webp': 'Dubai skyline with the Burj Khalifa',
}

/** explorer item label -> brand asset filename. */
const BY_LABEL: Record<string, string> = {
  'Stock Broking': 'psx-laptop.webp',
  'Commodity Brokerage': 'commodities-basket.webp',
  'Business Brokerage': 'meeting-table-hex.webp',
  'Arid Land Development': 'hero-slider-arid-land.webp',
  Agriculture: 'vertical-agriculture-plantation.webp',
  'Agriculture Research Centre': 'vertical-aibi-book.webp',
  'Tourism & Hospitality': 'dubai-skyline.webp',
}

const run = async () => {
  const payload = await getPayload({ config })

  // Reuse the already-uploaded media (keyed on alt), uploading from
  // public/brand only if a record is somehow missing.
  const mediaId = new Map<string, number>()
  for (const [filename, alt] of Object.entries(ASSETS)) {
    const existing = await payload.find({ collection: 'media', where: { alt: { equals: alt } }, limit: 1 })
    const doc =
      existing.docs[0] ??
      (await payload.create({ collection: 'media', data: { alt }, filePath: path.join(BRAND, filename) }))
    mediaId.set(filename, doc.id as number)
    payload.logger.info(`${existing.docs[0] ? 'reused  ' : 'uploaded'} ${filename} -> media ${doc.id}`)
  }

  const found = await payload.find({ collection: 'pages', where: { slug: { equals: 'strategicpartner' } }, limit: 1, depth: 0 })
  const page = found.docs[0]
  if (!page) throw new Error('Strategic Partner page not found.')

  const layout = structuredClone(page.layout ?? []) as Record<string, unknown>[]
  const block = layout.find((b) => b.blockType === 'groupBusinessExplorer')
  if (!block) throw new Error('groupBusinessExplorer block not found on /strategicpartner.')

  const items = (block.items ?? []) as Record<string, unknown>[]
  let set = 0
  for (const [label, filename] of Object.entries(BY_LABEL)) {
    const item = items.find((i) => i.label === label)
    if (!item) {
      payload.logger.error(`  MISSING ITEM "${label}"`)
      continue
    }
    item.image = mediaId.get(filename)
    set += 1
  }

  await payload.update({
    collection: 'pages',
    id: page.id,
    data: { title: page.title, slug: page.slug, layout, _status: 'published' } as never,
    context: { skipRevalidate: true },
  })

  payload.logger.info(`Strategic Partner explorer: set ${set}/${Object.keys(BY_LABEL).length} tab images (published).`)
  process.exit(0)
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
