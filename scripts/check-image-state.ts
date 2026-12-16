/**
 * Read-only report: for every page the images document touches, does the
 * PUBLISHED row carry the artwork, or is it still sitting in the draft?
 *
 * Writes nothing. Exists so the state of the local database can be stated as a
 * fact rather than assumed from whichever seed was run last.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const SLUGS = [
  'home',
  'stock-broking',
  'commodity-brokerage',
  'download-metatrader-5-for-your-device',
  'agriculture',
  'arid-land-development',
  'real-estate',
  'tourism-hospitality',
  'business-brokerage',
  'aibi',
  'latest-insight',
  'video-gallery',
  'financial-glossary',
  'blogs',
  'about-us',
  'regulation',
  'enrichers-team',
  'strategicpartner',
  'open-account',
  'careers',
]

/** Every filename the seed script places, so a layout can be scanned for them. */
const EXPECTED = [
  'hero-slider-markets',
  'dubai-skyline',
  'hero-slider-bull-bear',
  'hero-slider-arid-land',
  'vertical-real-estate-sketch',
  'vertical-agriculture-plantation',
  'meeting-table-hex',
  'vertical-aibi-book',
  'psx-laptop',
  'commodities-basket',
  'mt5-devices',
  'agriculture-sprout',
  'aibi-robot',
  'research-magnifier',
  'video-clapperboard',
  'glossary-book',
  'articles-podium',
  'about-verticals-hex',
  'regulation-shield',
  'team-hex-collage',
  'partners-robot-hand',
  'open-account-phone',
  'careers-arrow',
]

const hits = (layout: unknown) => {
  const text = JSON.stringify(layout ?? [])
  return EXPECTED.filter((name) => text.includes(name))
}

const run = async () => {
  const payload = await getPayload({ config })

  for (const slug of SLUGS) {
    const live = await payload.find({
      collection: 'pages',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 2,
    })
    const draft = await payload.find({
      collection: 'pages',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 2,
      draft: true,
    })

    const page = live.docs[0]
    if (!page) {
      console.log(`✗ /${slug} — page not found`)
      continue
    }

    const liveHits = hits(page.layout)
    const draftHits = hits(draft.docs[0]?.layout)
    const status = (page as { _status?: string })._status ?? '(none)'
    const mark = liveHits.length > 0 ? '✓' : draftHits.length > 0 ? '~' : '✗'
    console.log(
      `${mark} /${slug}  status=${status}  published-images=${liveHits.length}  draft-images=${draftHits.length}` +
        (liveHits.length === 0 && draftHits.length > 0 ? `  [draft only: ${draftHits.join(', ')}]` : ''),
    )
  }

  console.log('\n✓ = visible on the local site   ~ = in the draft only   ✗ = not set')
  process.exit(0)
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
