import 'dotenv/config'

import { getPayload } from 'payload'

import config from '../src/payload.config'

/**
 * Read-only check on the four business-vertical drafts.
 *
 * Payload drops any field a block schema does not declare, without warning, so
 * "the seed script ran" is not evidence the content arrived. This walks the
 * saved draft and reports what is actually stored, plus anything that looks
 * empty.
 */

const SLUGS = ['agriculture', 'real-estate', 'business-brokerage', 'aibi']

// Fields that carry visible copy, by block. If one is blank the section renders
// as an empty shell even though the page returns 200.
const EXPECT: Record<string, string[]> = {
  serviceHero: ['eyebrow', 'heading', 'body'],
  sectionNavigation: ['links'],
  benefitsGrid: ['heading', 'items'],
  serviceOfferings: ['heading', 'items'],
  processSteps: ['heading', 'steps'],
  statsBand: ['stats'],
  requirementsChecklist: ['heading', 'groups'],
  agricultureFeature: ['heading', 'image', 'body'],
  richTextBlock: ['heading', 'body'],
  tabbedContent: ['heading', 'tabs'],
  teamGrid: ['heading', 'members'],
  guideAccordion: ['heading', 'items'],
  faqAccordion: ['heading', 'items'],
  consultationQualifier: ['heading', 'form'],
  readyWhenYouAre: ['heading'],
  businessGroupCards: ['heading', 'items'],
}

const size = (value: unknown) => {
  if (value === null || value === undefined) return 0
  if (Array.isArray(value)) return value.length
  if (typeof value === 'string') return value.trim().length
  if (typeof value === 'object') return 1
  return 1
}

const run = async () => {
  const payload = await getPayload({ config })
  let problems = 0

  for (const slug of SLUGS) {
    const result = await payload.find({
      collection: 'pages',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 1,
      draft: true,
    })
    const page = result.docs[0]
    if (!page) {
      console.log(`\n✗ /${slug} — NOT FOUND`)
      problems += 1
      continue
    }

    const layout = (page.layout ?? []) as Array<Record<string, unknown>>
    console.log(`\n── /${slug}  (${page._status}, ${layout.length} blocks)`)

    layout.forEach((block, index) => {
      const type = String(block.blockType)
      const expected = EXPECT[type] ?? []
      const empty = expected.filter((field) => size(block[field]) === 0)
      const label = String(block.heading ?? block.ariaLabel ?? '').slice(0, 52)
      const counts = expected
        .map((field) => `${field}=${size(block[field])}`)
        .join(' ')
      const mark = empty.length ? '✗' : '✓'
      if (empty.length) problems += 1
      console.log(
        `  ${mark} ${String(index).padStart(2)} ${type.padEnd(24)} ${label.padEnd(54)} ${counts}` +
          (empty.length ? `  ← EMPTY: ${empty.join(', ')}` : ''),
      )
    })

    // Every "#anchor" on the page must match a sectionId that exists, or the
    // link silently scrolls nowhere. A 200 response hides this completely.
    // `consultationQualifier` declares no sectionId field — ConsultationQualifier.tsx
    // renders `<section id="consultation">` unconditionally — so its anchor
    // exists even though nothing is stored on the block.
    const HARDCODED_IDS: Record<string, string> = { consultationQualifier: 'consultation' }
    const sectionIds = new Set(
      layout
        .map((b) => String(b.sectionId ?? HARDCODED_IDS[String(b.blockType)] ?? ''))
        .filter(Boolean),
    )
    const anchors: Array<{ where: string; target: string }> = []
    const collect = (where: string, url: unknown) => {
      const value = String(url ?? '')
      if (value.startsWith('#')) anchors.push({ where, target: value.slice(1) })
    }
    layout.forEach((block, index) => {
      const at = `${index}:${block.blockType}`
      collect(at, (block.primary as any)?.url)
      collect(at, (block.secondary as any)?.url)
      collect(at, (block.cta as any)?.url)
      ;(block.links as any[] | undefined)?.forEach((l) =>
        anchors.push({ where: at, target: String(l?.anchor ?? '') }),
      )
      ;(block.buttons as any[] | undefined)?.forEach((b) => collect(at, b?.url))
    })
    const dangling = anchors.filter((a) => a.target && !sectionIds.has(a.target))
    if (dangling.length) {
      problems += dangling.length
      dangling.forEach((a) =>
        console.log(`     ✗ ${a.where} links to #${a.target} — no such section`),
      )
    } else {
      console.log(`     anchors            : ${anchors.length} checked, all resolve`)
    }

    // The two fields added for this document — confirm they survived the write.
    const hero = layout.find((b) => b.blockType === 'serviceHero')
    if (hero) console.log(`     hero.tagline       : ${hero.tagline ? `"${hero.tagline}"` : '(none)'}`)
    if (hero) console.log(`     hero.headingAccent : ${hero.headingAccent ? `"${hero.headingAccent}"` : '(none)'}`)
    const cards = layout.find((b) => b.blockType === 'businessGroupCards')
    if (cards) {
      const items = (cards.items ?? []) as Array<Record<string, unknown>>
      console.log(`     group card icons   : ${items.map((i) => i.icon).join(', ')}`)
      const selfLink = items.find((i) => String(i.url).replace(/\//g, '') === slug)
      if (selfLink) {
        console.log(`     ✗ card links to its own page: ${selfLink.url}`)
        problems += 1
      }
    }
  }

  console.log(problems === 0 ? '\nAll checks passed.' : `\n${problems} problem(s) found.`)
  process.exit(problems === 0 ? 0 : 1)
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
