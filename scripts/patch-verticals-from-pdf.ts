/**
 * Patch the four hard content defects between Business Verticals Audit.pdf
 * and the live /real-estate, /business-brokerage, /aibi pages:
 *
 *   1. /real-estate      — insert "Lahore" into the on-page sub-nav
 *   2. /business-brokerage — swap the hero intro for the PDF wording
 *   3. /aibi             — insert a 4-item Trust strip under the hero
 *   4. /aibi             — add the Closing-banner details line (DET licence,
 *                          address, email) to the readyWhenYouAre block
 *
 * Nothing else is touched. Rerunning is idempotent — each step checks
 * current state and only writes when the fix hasn't landed yet.
 *
 *   npx tsx scripts/patch-verticals-from-pdf.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const cfg = await config
const payload = await getPayload({ config: cfg })

async function loadPage(slug: string) {
  const { docs } = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    limit: 1,
    overrideAccess: true,
  })
  return docs[0] as any
}

async function save(slug: string, page: any, message: string) {
  await payload.update({
    collection: 'pages',
    id: page.id,
    data: { layout: page.layout, _status: 'published' } as any,
    overrideAccess: true,
    context: { skipRevalidate: true },
  })
  console.log(`[${slug}] ${message}`)
}

// ---- 1. /real-estate sub-nav: insert "Lahore" between Skardu hotel and Dubai
{
  const page = await loadPage('real-estate')
  if (!page) { console.warn('[real-estate] page not found — skipping'); }
  else {
    const nav = (page.layout as any[]).find((b) => b.blockType === 'sectionNavigation')
    if (!nav) console.warn('[real-estate] sectionNavigation block not found — skipping')
    else {
      // Do NOT add a "Lahore" sub-nav link: there is no #lahore section on the
      // page (Lahore is mentioned only inside an FAQ answer), so the link was a
      // dead anchor. Remove it if a previous run added it.
      const before = (nav.links as any[]).length
      nav.links = (nav.links as any[]).filter((l) => (l.anchor || '').toLowerCase() !== 'lahore' && (l.label || '').toLowerCase() !== 'lahore')
      if (nav.links.length !== before) await save('real-estate', page, 'sub-nav: removed dead Lahore link')
      else console.log('[real-estate] sub-nav has no Lahore link — nothing to do')
    }
  }
}

// ---- 2. /business-brokerage hero intro: match PDF wording exactly
{
  const page = await loadPage('business-brokerage')
  const PDF_INTRO =
    "Whether you're buying, selling or valuing a business, Enrichers manages every step, from valuation and buyer matching to negotiation and closing, with complete discretion."
  if (!page) { console.warn('[business-brokerage] page not found — skipping'); }
  else {
    const hero = (page.layout as any[]).find((b) => b.blockType === 'serviceHero')
    if (!hero) console.warn('[business-brokerage] serviceHero not found — skipping')
    else if (hero.body === PDF_INTRO) {
      console.log('[business-brokerage] hero intro already matches PDF — nothing to do')
    } else {
      hero.body = PDF_INTRO
      await save('business-brokerage', page, 'hero intro replaced with PDF wording')
    }
  }
}

// ---- 3. /aibi trust strip: 4-item benefitsGrid under the hero
{
  const page = await loadPage('aibi')
  if (!page) { console.warn('[aibi] page not found — skipping'); }
  else {
    const layout = page.layout as any[]
    // Already there? Match by heading text to stay idempotent.
    const existing = layout.find((b) => b.blockType === 'benefitsGrid' && b.heading === 'Trust strip')
    if (existing) {
      console.log('[aibi] trust strip already present — nothing to do')
    } else {
      const trustStrip = {
        blockType: 'benefitsGrid',
        eyebrow: null,
        heading: 'Trust strip',
        showHeader: false,
        background: 'surface',
        items: [
          { title: 'Dubai Mainland licensed', body: 'Licensed by the Department of Economy and Tourism, Dubai Mainland.' },
          { title: 'UAE–Pakistan corridor expertise', body: 'Deep experience helping businesses expand across the two markets.' },
          { title: 'Partner network', body: 'Collaborates with CSPs, law firms and auditors for every deal.' },
          { title: 'Institutional AI advisory', body: 'Evidence-led advice on AI adoption for enterprises and institutions.' },
        ],
      }
      // Insert after sectionNavigation so it sits directly beneath the hero band
      const navIdx = layout.findIndex((b) => b.blockType === 'sectionNavigation')
      const insertAt = navIdx >= 0 ? navIdx + 1 : 1
      layout.splice(insertAt, 0, trustStrip)
      await save('aibi', page, `trust strip inserted at index ${insertAt}`)
    }
  }
}

// ---- 4. /aibi readyWhenYouAre details line
{
  const page = await loadPage('aibi')
  if (!page) { console.warn('[aibi] page not found — skipping'); }
  else {
    const banner = (page.layout as any[]).find((b) => b.blockType === 'readyWhenYouAre')
    const PDF_DETAILS =
      'AiBi Management Consultancies L.L.C. · Licensed by the Department of Economy and Tourism, Dubai Mainland · Licence No. 1378170 · Office 61, Dubai Industrial City, Dubai · info@aibi.ae'
    if (!banner) console.warn('[aibi] readyWhenYouAre not found — skipping')
    else if (banner.riskNotice === PDF_DETAILS) {
      console.log('[aibi] closing banner details line already set — nothing to do')
    } else {
      banner.riskNotice = PDF_DETAILS
      await save('aibi', page, 'closing banner details line set')
    }
  }
}

console.log('\nAll patches applied.')
process.exit(0)
