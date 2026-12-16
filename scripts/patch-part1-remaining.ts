/**
 * Part 1 — two remaining PDF mismatches (non-destructive, Local API):
 *
 *  1. Our Businesses ("One group, many ways to build wealth")
 *     - move the block to immediately after About Enrichers / Who We Are
 *     - add Financial Brokerage (PSX & PMEX) as the FIRST vertical
 *     - keep Real Estate, Agriculture, Business Brokerage, AiBi
 *     - refresh the intro so it covers everything, inclusive of brokerage
 *     (no duplication — the single existing block is moved and extended)
 *
 *  2. How to Get Started
 *     - heading "Four steps to get started" -> "How to Get Started"
 *     - step titles: Register / Verify / Add Capital / Start
 *     - descriptions aligned word-for-word with the PDF
 *     - timeframes kept as an independent per-step field (duration)
 *
 *   npx tsx scripts/patch-part1-remaining.ts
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

// New vertical — mirrors the shape of the existing four items so the design
// is preserved. image 159 = "PSX and MetaTrader quotes… gold, oil and wheat"
// (covers both exchanges); editable in Payload like every other field.
const FINANCIAL_BROKERAGE = {
  label: 'Financial Brokerage',
  eyebrow: 'Brokerage · PSX & PMEX',
  title: 'Financial Brokerage',
  quote: 'Two regulated markets, one account.',
  body:
    'Trade Pakistan’s capital and commodity markets through our SECP-regulated group companies. ' +
    'On the Pakistan Stock Exchange (PSX) — equities, IPOs and portfolio management; on the ' +
    'Pakistan Mercantile Exchange (PMEX) — gold, silver, currencies and index futures. Research, ' +
    'insights and a dedicated advisor come with every account.',
  tags: 'PSX Equities · IPOs · Portfolio Management · PMEX Commodities & Futures',
  url: '/financial-brokerage/',
  icon: 'research',
  image: 159,
  buttons: [
    { label: 'Explore Financial Brokerage', url: '/financial-brokerage/', blockType: 'primaryButton' },
    { label: 'Open an Account', url: '/open-account/', blockType: 'secondaryButton' },
  ],
}

// PDF p.4–5 wording. Titles and durations are independent fields.
const STEPS = [
  { title: 'Register', duration: 'Under 5 minutes',
    body: 'Complete the online account opening form with your personal and banking details to begin your registration.' },
  { title: 'Verify', duration: 'Within 24 hours',
    body: 'Verify your details using the OTP sent by NCCPL to your registered mobile number and complete the required KYC documentation.' },
  { title: 'Add Capital', duration: 'Under 2 minutes',
    body: 'Transfer capital to your PMEX account using the payment instructions and account details provided.' },
  { title: 'Start', duration: 'Under 2 minutes',
    body: 'Log into the dedicated platform using your Enrichers provided credentials and begin your financial growth journey.' },
]

const run = async () => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
  const home: any = res.docs[0]
  let layout: any[] = JSON.parse(JSON.stringify(home.layout ?? []))

  /* --- 2. How to Get Started --- */
  const steps = layout.find((b) => b.blockType === 'accountOpeningSteps')
  if (!steps) throw new Error('accountOpeningSteps not found')
  steps.heading = 'How to Get Started'
  steps.steps = STEPS.map((s) => ({ ...s }))

  /* --- 1. Our Businesses: extend, de-dupe guard, then move --- */
  const explorerIdx = layout.findIndex((b) => b.blockType === 'groupBusinessExplorer')
  if (explorerIdx < 0) throw new Error('groupBusinessExplorer not found')
  const explorer = layout[explorerIdx]
  const items: any[] = Array.isArray(explorer.items) ? explorer.items : []
  const hasFinBrokerage = items.some((it) => /financial brokerage/i.test(it.title ?? it.label ?? ''))
  if (!hasFinBrokerage) items.unshift({ ...FINANCIAL_BROKERAGE })
  explorer.items = items
  explorer.body =
    'Enrichers spans financial brokerage on the PSX and PMEX, real estate, agriculture, business ' +
    'brokerage and management consultancy — one group, with many ways to build and protect wealth.'

  // Move the (single) explorer block to just after the Who We Are section.
  layout.splice(explorerIdx, 1) // remove from current position
  const whoIdx = layout.findIndex((b) => b.blockType === 'richTextBlock' && b.sectionId === 'who-we-are')
  const insertAt = whoIdx >= 0 ? whoIdx + 1 : 1
  layout.splice(insertAt, 0, explorer)

  await payload.update({
    collection: 'pages', id: home.id,
    data: { layout: stripIds(layout), _status: 'published' } as any,
    overrideAccess: true, context: { skipRevalidate: true },
  })

  console.log('New home order:')
  layout.forEach((b, i) => console.log('  ', i, b.blockType, b.sectionId ? `#${b.sectionId}` : '', b.blockType === 'accountOpeningSteps' ? `heading="${b.heading}"` : ''))
  console.log('\nOur Businesses verticals:', explorer.items.map((x: any) => x.title).join(' | '))
  console.log('Steps:', steps.steps.map((s: any) => `${s.title} (${s.duration})`).join(' | '))
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
