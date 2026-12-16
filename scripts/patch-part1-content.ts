/**
 * Part 1 content patch — idempotent, additive, non-destructive.
 *
 * Writes through the Payload Local API (same path an editor's save takes),
 * never raw SQL. Uses skipRevalidate because the revalidate hook's
 * revalidatePath() throws outside a Next request scope; the running dev server
 * re-reads on the next request and the real admin publish flow revalidates
 * correctly in production.
 *
 * What it does:
 *   Header  — disable the top risk-notice strip (PDF: remove it).
 *   Footer  — ensure the risk wording lives in the disclosure block.
 *   Home    — add timeframes to the 4 get-started steps; insert Success
 *             Stories, Leadership and Awards sections (placeholders, flagged).
 *   PSX     — split documents into PSX Normal / PSX Sahulat tabs; add Lahore
 *             and Islamabad office links (Google Maps) to the closing CTA.
 *
 *   npx tsx scripts/patch-part1-content.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const

/** Remove `id` keys recursively — a draft read carries version-row ids that
 *  fail validation when written back to the published table. Payload
 *  regenerates fresh ids; block content is untouched. */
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
  const log: string[] = []

  /* ---------------------------------------------------------------- HEADER */
  const header = (await payload.findGlobal({ slug: 'header', overrideAccess: true })) as any
  await payload.updateGlobal({
    slug: 'header',
    data: { riskNotice: { ...(header.riskNotice ?? {}), enabled: false } },
    ...SKIP,
  } as any)
  log.push('Header: risk-notice strip disabled')

  /* ---------------------------------------------------------------- FOOTER */
  const footer = (await payload.findGlobal({ slug: 'footer', overrideAccess: true })) as any
  const paras = Array.isArray(footer.legalParagraphs)
    ? footer.legalParagraphs.map((p: any) => ({ lead: p.lead, body: p.body }))
    : []
  const RISK_BODY =
    'Trading in futures and financial markets carries inherent risk. No guaranteed returns. Enrichers operates under SECP regulatory oversight; content is for information and education, not personalised advice.'
  if (!paras.some((p: any) => (p.body ?? '').toLowerCase().includes('inherent risk'))) {
    paras.push({ lead: 'Risk notice.', body: RISK_BODY })
    await payload.updateGlobal({ slug: 'footer', data: { legalParagraphs: paras }, ...SKIP } as any)
    log.push('Footer: risk wording added to disclosures')
  } else {
    log.push('Footer: risk wording already present — skipped')
  }

  /* ------------------------------------------------------------------ HOME */
  const homeRes = await payload.find({
    collection: 'pages',
    where: { slug: { equals: 'home' } },
    limit: 1,
    depth: 0, // relationships/uploads as plain ids so stripIds can't break them
    overrideAccess: true,
    draft: true,
  })
  const home: any = homeRes.docs[0]
  if (!home) throw new Error('home page not found')
  const homeLayout: any[] = JSON.parse(JSON.stringify(home.layout ?? []))

  // Step timeframes (PDF p.4)
  const DURATIONS: Record<string, string> = {
    Register: 'Under 5 minutes',
    Verify: 'In 24 hours',
    Fund: 'Under 2 minutes',
    Invest: 'Under 2 minutes',
  }
  for (const b of homeLayout) {
    if (b.blockType === 'accountOpeningSteps' && Array.isArray(b.steps)) {
      for (const s of b.steps) if (DURATIONS[s.title]) s.duration = DURATIONS[s.title]
    }
  }

  const SUCCESS_STORIES = {
    blockType: 'successStories',
    sectionId: 'success-stories',
    eyebrow: 'Success stories',
    heading: 'Client success stories',
    intro:
      'Placeholder testimonials — replace with approved client quotes before launch.',
    background: 'sunken',
    testimonials: [
      { quote: 'The team walked me through opening my first PSX account and answered every question patiently.', name: 'Client name (placeholder)', role: 'PSX investor, Lahore' },
      { quote: 'They took the time to educate me on the commodity markets before I invested.', name: 'Client name (placeholder)', role: 'PMEX trader, Islamabad' },
      { quote: 'A dedicated advisor who understands my goals — not just a call centre.', name: 'Client name (placeholder)', role: 'Portfolio client' },
      { quote: 'Onboarding was quick and the research support has been genuinely useful.', name: 'Client name (placeholder)', role: 'Equities investor' },
    ],
    images: [],
    buttons: [],
  }

  const LEADERSHIP = {
    blockType: 'teamGrid',
    sectionId: 'leadership',
    eyebrow: 'Leadership',
    heading: 'Led by an experienced team',
    body: 'Placeholder leadership — replace names, roles and photos with approved profiles.',
    displayVariant: 'legacy',
    leadershipCtaLabel: 'Meet the team',
    leadershipCtaUrl: '/enrichers-team/',
    leaders: [],
    members: [
      { name: 'Leadership name (placeholder)', role: 'Chairman (placeholder)' },
      { name: 'Leadership name (placeholder)', role: 'Chief Executive (placeholder)' },
      { name: 'Leadership name (placeholder)', role: 'Director (placeholder)' },
    ],
  }

  const AWARDS = {
    blockType: 'licensingCredentials',
    sectionId: 'awards',
    eyebrow: 'Recognition',
    heading: 'Awards & recognition',
    body: 'Placeholder awards — replace with approved recognitions and certificates.',
    layoutVariant: 'cards',
    items: [
      { title: 'Award title (placeholder)', body: 'Recognition details — pending business confirmation.', note: 'Year', variant: 'documents', linkLabel: 'View' },
      { title: 'Award title (placeholder)', body: 'Recognition details — pending business confirmation.', note: 'Year', variant: 'documents', linkLabel: 'View' },
      { title: 'Award title (placeholder)', body: 'Recognition details — pending business confirmation.', note: 'Year', variant: 'documents', linkLabel: 'View' },
    ],
  }

  // Insert the three sections immediately before "How to Get Started"
  // (accountOpeningSteps), matching the PDF flow. Idempotent by sectionId.
  const alreadyHas = (type: string, sectionId?: string) =>
    homeLayout.some((b) => b.blockType === type && (!sectionId || b.sectionId === sectionId))

  const toInsert: any[] = []
  if (!alreadyHas('successStories')) toInsert.push(SUCCESS_STORIES)
  if (!alreadyHas('teamGrid', 'leadership')) toInsert.push(LEADERSHIP)
  if (!alreadyHas('licensingCredentials', 'awards')) toInsert.push(AWARDS)

  if (toInsert.length) {
    let anchor = homeLayout.findIndex((b) => b.blockType === 'accountOpeningSteps')
    if (anchor < 0) anchor = homeLayout.length
    homeLayout.splice(anchor, 0, ...toInsert)
    log.push(`Home: inserted ${toInsert.map((b) => b.sectionId).join(', ')}`)
  } else {
    log.push('Home: Success/Leadership/Awards already present — order left intact')
  }

  await payload.update({
    collection: 'pages',
    id: home.id,
    data: { layout: stripIds(homeLayout), _status: 'published' } as any,
    ...SKIP,
  })
  log.push('Home: saved (durations + sections) and published')

  /* ------------------------------------------------------------------- PSX */
  const psxRes = await payload.find({
    collection: 'pages',
    where: { slug: { equals: 'stock-broking' } },
    limit: 1,
    depth: 0, // relationships/uploads as plain ids so stripIds can't break them
    overrideAccess: true,
    draft: true,
  })
  const psx: any = psxRes.docs[0]
  if (!psx) throw new Error('stock-broking page not found')
  const psxLayout: any[] = JSON.parse(JSON.stringify(psx.layout ?? []))

  const SAHULAT_ITEMS = [
    'CNIC Copy',
    'Mobile Number',
    'Valid Email Address',
    "Mother's Name",
    '24 Digit IBAN',
    'Cheque Book Picture',
    'Source of Income',
    'Zakaat Declaration Form (Optional)',
  ].map((label) => ({ label }))

  for (const b of psxLayout) {
    if (b.blockType === 'requirementsChecklist') {
      b.displayAs = 'tabs'
      const groups: any[] = Array.isArray(b.groups) ? b.groups : []
      if (groups[0]) groups[0].title = 'PSX Normal'
      const hasSahulat = groups.some((g) => /sahulat/i.test(g.title ?? ''))
      if (!hasSahulat) {
        groups.push({
          title: 'PSX Sahulat',
          items: SAHULAT_ITEMS,
          buttons: groups[0]?.buttons ? JSON.parse(JSON.stringify(groups[0].buttons)) : [],
        })
      }
      b.groups = groups
    }
    if (b.blockType === 'readyWhenYouAre' && /psx account online/i.test(b.heading ?? '')) {
      if (!Array.isArray(b.offices) || b.offices.length === 0) {
        b.offices = [
          { label: 'Lahore', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Enrichers+High+Q+Tower+Gulberg+Lahore' },
          { label: 'Islamabad', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Enrichers+Islamabad+Office' },
        ]
      }
    }
  }

  await payload.update({
    collection: 'pages',
    id: psx.id,
    data: { layout: stripIds(psxLayout), _status: 'published' } as any,
    ...SKIP,
  })
  log.push('PSX: documents tabs (Normal/Sahulat) + office map links saved and published')

  console.log('\n=== Part 1 content patch ===')
  log.forEach((l) => console.log(' •', l))
  process.exit(0)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
