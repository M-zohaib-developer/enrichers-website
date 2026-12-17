/**
 * Places the artwork from the client's "Website Images" document onto the pages
 * it was drawn against.
 *
 * Unlike the other seed scripts this one does not rebuild a layout. Each page
 * already carries copy that was signed off separately, so the script reads the
 * stored layout, sets one image field on one block, and writes the same array
 * back. Rebuilding the layout here would silently revert that copy.
 *
 * Images are matched to blocks by block type and, where a page has more than
 * one candidate, by position — the same way the document pairs a screenshot of
 * a slot with the picture that belongs in it.
 */
import 'dotenv/config'
import path from 'path'
import { fileURLToPath } from 'url'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const BRAND = path.resolve(dirname, '../public/brand')

/** file in public/brand -> alt text stored on the media document. */
const ASSETS = {
  'hero-slider-markets.webp': 'Pakistan Stock Exchange and MetaTrader quotes on two phones, with gold, oil and wheat',
  'dubai-skyline.webp': 'Dubai skyline with the Burj Khalifa',
  'hero-slider-bull-bear.webp': 'Paper bull and bear facing each other on a phone showing a price chart',
  'hero-slider-arid-land.webp': 'Cracked arid land with bare trees under a clear sky',
  'vertical-real-estate-sketch.webp': 'Architectural sketch of a glass office building',
  'vertical-agriculture-plantation.webp': 'Aerial view of a tree plantation with birds overhead',
  'meeting-table-hex.webp': 'Hexagonal boardroom table with six chairs and the Enrichers mark inlaid',
  'vertical-aibi-book.webp': 'Open book with a school, hospital and city rising from its pages',
  'psx-laptop.webp': 'Laptop showing the Pakistan Stock Exchange market summary',
  'commodities-basket.webp': 'Sacks of grain and cotton beside oil barrels and metal bars',
  'mt5-devices.webp': 'MetaTrader 5 running on a desktop, laptop, tablet and phone',
  'agriculture-sprout.webp': 'Green seedling growing from a disc of cracked earth',
  'aibi-robot.webp': 'Robot presenting a tasks, automation and completion workflow',
  'research-magnifier.webp': 'Magnifying glass over a phone showing live quotes, with gold and wheat',
  'video-clapperboard.webp': 'Film clapperboard in front of a reel of Enrichers footage',
  'glossary-book.webp': 'Open book showing market data, with company logos floating around it',
  'articles-podium.webp': 'Three people seated before a giant phone showing market quotes',
  'about-verticals-hex.webp': 'Hexagon collage of trading screens, commodities, farmland and housing',
  'regulation-shield.webp': 'Shield and checkmark over a scroll of regulatory text',
  'team-hex-collage.webp': 'Hexagon collage of Enrichers team photographs and company events',
  'partners-robot-hand.webp': 'Robotic hand holding banknotes above a crowd of people',
  'open-account-phone.webp': 'Hand holding a phone showing the PMEX digital account opening form',
  'careers-arrow.webp': 'Person standing on a curving path that rises into an upward arrow',
} as const

type Asset = keyof typeof ASSETS

/**
 * One instruction: on this page, find this block, and set this image.
 *
 * `occurrence` picks the nth matching block (0-based) for the pages that carry
 * more than one of the same type.
 */
type Placement = {
  slug: string
  blockType: string
  occurrence?: number
  note?: string
} & (
  | { field: 'heroImage'; asset: Asset }
  | { field: 'heroImages'; assets: Asset[] }
  | { field: 'items'; byLabel: Record<string, Asset> }
)

const PLACEMENTS: Placement[] = [
  // The document's first page points an arrow at the home hero box and asks for
  // the four pictures that follow it to run as a slider there.
  {
    slug: 'home',
    blockType: 'marketHero',
    field: 'heroImages',
    assets: [
      'hero-slider-markets.webp',
      'dubai-skyline.webp',
      'hero-slider-bull-bear.webp',
      'hero-slider-arid-land.webp',
    ],
  },
  // "The next four images will be displayed in this box" — the card beside the
  // vertical tabs, in the order the tabs are listed.
  {
    slug: 'home',
    blockType: 'groupBusinessExplorer',
    field: 'items',
    byLabel: {
      'Real Estate': 'vertical-real-estate-sketch.webp',
      Agriculture: 'vertical-agriculture-plantation.webp',
      'Business Brokerage': 'meeting-table-hex.webp',
      'AiBi Management Consultancies': 'vertical-aibi-book.webp',
    },
  },
  // Strategic Partner → "Seven businesses to refer into" explorer. Each tab's
  // portrait panel gets the picture that matches that business, reusing the
  // same brand assets the individual business pages already carry.
  {
    slug: 'strategicpartner',
    blockType: 'groupBusinessExplorer',
    field: 'items',
    byLabel: {
      'Stock Broking': 'psx-laptop.webp',
      'Commodity Brokerage': 'commodities-basket.webp',
      'Business Brokerage': 'meeting-table-hex.webp',
      'Arid Land Development': 'hero-slider-arid-land.webp',
      Agriculture: 'vertical-agriculture-plantation.webp',
      'Agriculture Research Centre': 'vertical-aibi-book.webp',
      'Tourism & Hospitality': 'dubai-skyline.webp',
    },
  },

  { slug: 'stock-broking', blockType: 'serviceHero', field: 'heroImage', asset: 'psx-laptop.webp' },
  { slug: 'commodity-brokerage', blockType: 'serviceHero', field: 'heroImage', asset: 'commodities-basket.webp' },
  {
    slug: 'download-metatrader-5-for-your-device',
    blockType: 'serviceHero',
    field: 'heroImage',
    asset: 'mt5-devices.webp',
  },

  { slug: 'agriculture', blockType: 'serviceHero', field: 'heroImage', asset: 'agriculture-sprout.webp' },
  {
    slug: 'arid-land-development',
    blockType: 'serviceHero',
    field: 'heroImage',
    asset: 'agriculture-sprout.webp',
    note: 'Document: the agriculture ventures merge into one vertical, so this page shares the Agriculture image.',
  },

  { slug: 'real-estate', blockType: 'serviceHero', field: 'heroImage', asset: 'dubai-skyline.webp' },
  {
    slug: 'tourism-hospitality',
    blockType: 'serviceHero',
    field: 'heroImage',
    asset: 'dubai-skyline.webp',
    note: 'Document: filler until the designer supplies the merged Real Estate image.',
  },

  { slug: 'business-brokerage', blockType: 'serviceHero', field: 'heroImage', asset: 'meeting-table-hex.webp' },
  { slug: 'aibi', blockType: 'serviceHero', field: 'heroImage', asset: 'aibi-robot.webp' },

  { slug: 'latest-insight', blockType: 'serviceHero', field: 'heroImage', asset: 'research-magnifier.webp' },
  { slug: 'video-gallery', blockType: 'serviceHero', field: 'heroImage', asset: 'video-clapperboard.webp' },
  { slug: 'financial-glossary', blockType: 'serviceHero', field: 'heroImage', asset: 'glossary-book.webp' },
  { slug: 'blogs', blockType: 'serviceHero', field: 'heroImage', asset: 'articles-podium.webp' },

  {
    slug: 'about-us',
    blockType: 'serviceHero',
    field: 'heroImage',
    asset: 'about-verticals-hex.webp',
    note: 'Replaces the reception photograph that was there before.',
  },
  { slug: 'regulation', blockType: 'serviceHero', field: 'heroImage', asset: 'regulation-shield.webp' },
  { slug: 'enrichers-team', blockType: 'serviceHero', field: 'heroImage', asset: 'team-hex-collage.webp' },
  { slug: 'strategicpartner', blockType: 'serviceHero', field: 'heroImage', asset: 'partners-robot-hand.webp' },
  { slug: 'open-account', blockType: 'serviceHero', field: 'heroImage', asset: 'open-account-phone.webp' },
  { slug: 'careers', blockType: 'serviceHero', field: 'heroImage', asset: 'careers-arrow.webp' },
]

const run = async () => {
  const payload = await getPayload({ config })

  // Upload once, reuse everywhere. Two pages share the Dubai skyline and two
  // share the boardroom table, so keying on alt text avoids duplicate records.
  const mediaIds = new Map<Asset, number>()
  for (const [filename, alt] of Object.entries(ASSETS) as [Asset, string][]) {
    const existing = await payload.find({ collection: 'media', where: { alt: { equals: alt } }, limit: 1 })
    const doc =
      existing.docs[0] ??
      (await payload.create({
        collection: 'media',
        data: { alt },
        filePath: path.join(BRAND, filename),
      }))
    mediaIds.set(filename, doc.id as number)
    console.log(`${existing.docs[0] ? 'reused' : 'uploaded'}  ${filename}`)
  }

  const bySlug = new Map<string, Placement[]>()
  for (const placement of PLACEMENTS) {
    bySlug.set(placement.slug, [...(bySlug.get(placement.slug) ?? []), placement])
  }

  let failures = 0
  for (const [slug, placements] of bySlug) {
    const found = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 0 })
    const page = found.docs[0]
    if (!page) {
      console.error(`MISSING PAGE  /${slug}`)
      failures += 1
      continue
    }

    const layout = structuredClone(page.layout ?? []) as Record<string, unknown>[]
    const applied: string[] = []

    for (const placement of placements) {
      const matches = layout.filter((block) => block.blockType === placement.blockType)
      const block = matches[placement.occurrence ?? 0]
      if (!block) {
        console.error(`  MISSING BLOCK  /${slug} -> ${placement.blockType}[${placement.occurrence ?? 0}]`)
        failures += 1
        continue
      }

      if (placement.field === 'heroImages') {
        block.heroImages = placement.assets.map((asset) => ({ image: mediaIds.get(asset) }))
        applied.push(`${placement.blockType}.heroImages (${placement.assets.length} slides)`)
      } else if (placement.field === 'heroImage') {
        block.heroImage = mediaIds.get(placement.asset)
        applied.push(`${placement.blockType}.heroImage = ${placement.asset}`)
      } else {
        const items = (block.items ?? []) as Record<string, unknown>[]
        for (const [label, asset] of Object.entries(placement.byLabel)) {
          const item = items.find((candidate) => candidate.label === label)
          if (!item) {
            console.error(`  MISSING ITEM  /${slug} -> ${placement.blockType} "${label}"`)
            failures += 1
            continue
          }
          item.image = mediaIds.get(asset)
        }
        applied.push(`${placement.blockType}.items (${Object.keys(placement.byLabel).length} cards)`)
      }

      if (placement.note) applied.push(`   note: ${placement.note}`)
    }

    // Saved as a draft on purpose. Publishing is a separate, reviewed step —
    // `scripts/publish-website-images.ts` does it, and only against a local
    // database.
    await payload.update({
      collection: 'pages',
      id: page.id,
      data: { layout } as never,
      draft: true,
      context: { skipRevalidate: true },
    })
    console.log(`\n/${slug}`)
    applied.forEach((line) => console.log(`  ${line}`))
  }

  console.log(
    failures === 0
      ? '\nDone. Every page is saved as a DRAFT — publish after review.'
      : `\nDone with ${failures} problem(s) above.`,
  )
  process.exit(failures === 0 ? 0 : 1)
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
