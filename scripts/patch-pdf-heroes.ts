/**
 * PDF-driven hero copy fixes.
 *
 *   NODE_ENV=development npx tsx scripts/patch-pdf-heroes.ts
 *
 * - /open-account:    "Brokerage" -> "Trading" per PDF Open Account section
 * - /arid-land-development, /school-of-agriculture-research-centre,
 *   /tourism-hospitality: subline merged into `heading` string; split out
 *   into `headingLineTwo` so the renderer draws it as the blue second line.
 *
 * Idempotent.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

type Fix = {
  slug: string
  heading: string
  headingLineTwo: string | null
  headingAccent?: string | null
  body?: string
  eyebrow?: string
}

const FIXES: Fix[] = [
  {
    slug: 'open-account',
    heading: 'Open Your Trading Account',
    headingLineTwo: null,
    headingAccent: null,
    body: 'Select your preferred market, prepare the required documents and complete your account opening online through the respective exchange portal. Overseas Pakistanis can also apply online.',
  },
  {
    slug: 'arid-land-development',
    heading: 'Arid land development',
    headingLineTwo: 'Turning barren landscapes into flourishing fields.',
    headingAccent: null,
  },
  {
    slug: 'school-of-agriculture-research-centre',
    heading: 'Agriculture Research Centre',
    headingLineTwo: 'Bridging research and practice.',
    headingAccent: null,
  },
  {
    slug: 'tourism-hospitality',
    heading: 'Tourism & hospitality',
    headingLineTwo: "Northern Pakistan's untapped potential.",
    headingAccent: null,
  },
]

async function main() {
  const payload = await getPayload({ config })
  for (const fix of FIXES) {
    const res = await payload.find({
      collection: 'pages',
      where: { slug: { equals: fix.slug } },
      limit: 1,
      depth: 0,
    })
    const doc: any = res.docs[0]
    if (!doc) {
      console.log(`SKIP  /${fix.slug}/ not found`)
      continue
    }
    const layout = Array.isArray(doc.layout) ? [...doc.layout] : []
    const first: any = layout[0]
    if (!first || first.blockType !== 'serviceHero') {
      console.log(`SKIP  /${fix.slug}/ first block is not serviceHero (${first?.blockType})`)
      continue
    }
    const next = {
      ...first,
      heading: fix.heading,
      headingLineTwo: fix.headingLineTwo,
      headingAccent: 'headingAccent' in fix ? fix.headingAccent : first.headingAccent,
      ...(fix.body ? { body: fix.body } : {}),
      ...(fix.eyebrow ? { eyebrow: fix.eyebrow } : {}),
    }
    layout[0] = next
    await payload.update({
      collection: 'pages',
      id: doc.id,
      data: { layout } as any,
      context: { skipRevalidate: true } as any,
    })
    console.log(`OK    /${fix.slug}/  -> "${fix.heading}"${fix.headingLineTwo ? ` / "${fix.headingLineTwo}"` : ''}`)
  }
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
