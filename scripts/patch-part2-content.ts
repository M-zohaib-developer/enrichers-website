/**
 * Part 2 content patch — idempotent, additive, non-destructive.
 * Writes through the Payload Local API (same path an editor's save takes),
 * never raw SQL. skipRevalidate because the revalidate hook throws outside a
 * Next request scope; the running dev server re-reads on the next request.
 *
 * Covers the PDF-flagged content gaps on pages 11–15 that need no schema change:
 *   commodity-brokerage — PMEX docs → Normal/Sahulat tabs; hero CTA → PMEX portal
 *   open-account        — hero heading + body; card bodies; docs → 4 tabs
 *   MT5 pioneer         — disable showAccentBar (standing constraint)
 *
 *   npx tsx scripts/patch-part2-content.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const PMEX_PORTAL = 'https://www.aof.com.pk/'

const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') {
    const o: any = {}
    for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val)
    return o
  }
  return v
}
const items = (...labels: string[]) => labels.map((label) => ({ label }))

// Canonical document lists (kept consistent with the Part-1 stock-broking page).
const PSX_NORMAL = items('CNIC Copy', 'Mobile Number', 'Valid Email Address', "Mother's Name", '24 Digit IBAN', 'Cheque Book Picture', 'Source of Income', 'Zakaat Declaration Form (Optional)', 'Proof of Income (Income Tax Return or Salary Slip)')
const PSX_SAHULAT = items('CNIC Copy', 'Mobile Number', 'Valid Email Address', "Mother's Name", '24 Digit IBAN', 'Cheque Book Picture', 'Source of Income', 'Zakaat Declaration Form (Optional)')
const PMEX_NORMAL = items('CNIC Copy', 'Mobile Number', 'Valid Email Address', 'Marital Status', "Mother's Name", '24 Digit IBAN', 'Cheque Book Picture', 'Proof of Income (Income Tax Return or Salary Slip)')
const PMEX_SAHULAT = items('CNIC Copy', 'Mobile Number', 'Valid Email Address', 'Marital Status', "Mother's Name", '24 Digit IBAN', 'Cheque Book Picture')

const loadPage = async (payload: any, slug: string) => {
  const res = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
  const page = res.docs[0]
  if (!page) throw new Error(`${slug} not found`)
  return page
}
const savePage = (payload: any, page: any, layout: any[]) =>
  payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(layout), _status: 'published' } as any, ...SKIP })

const run = async () => {
  const payload = await getPayload({ config })
  const log: string[] = []

  /* ------------------------------------------------ commodity-brokerage (PMEX) */
  {
    const page = await loadPage(payload, 'commodity-brokerage')
    const layout: any[] = JSON.parse(JSON.stringify(page.layout))

    const hero = layout.find((b) => b.blockType === 'serviceHero')
    if (hero?.primary && hero.primary.url !== PMEX_PORTAL) {
      hero.primary.url = PMEX_PORTAL
      log.push('commodity-brokerage: hero CTA "Open PMEX Account" → PMEX portal')
    }

    const rc = layout.find((b) => b.blockType === 'requirementsChecklist')
    if (rc) {
      rc.displayAs = 'tabs'
      const g0 = rc.groups?.[0]
      if (g0) g0.title = 'PMEX Normal'
      if (!rc.groups.some((g: any) => /sahulat/i.test(g.title ?? ''))) {
        rc.groups.push({ title: 'PMEX Sahulat', items: PMEX_SAHULAT, buttons: g0?.buttons ? JSON.parse(JSON.stringify(g0.buttons)) : [] })
        log.push('commodity-brokerage: added PMEX Sahulat tab (now Normal/Sahulat tabs)')
      } else {
        log.push('commodity-brokerage: PMEX Sahulat tab already present')
      }
    }
    await savePage(payload, page, layout)
  }

  /* --------------------------------------------------------------- open-account */
  {
    const page = await loadPage(payload, 'open-account')
    const layout: any[] = JSON.parse(JSON.stringify(page.layout))

    const hero = layout.find((b) => b.blockType === 'serviceHero')
    if (hero) {
      hero.heading = 'Open Your Brokerage Account'
      hero.body = "Whether you're looking to trade shares on the Pakistan Stock Exchange or commodities on the Pakistan Mercantile Exchange, getting started is simple. Choose your market and complete your account application online."
      log.push('open-account: hero heading + description → PDF')
    }

    const cards = layout.find((b) => b.blockType === 'investmentPathCards')
    for (const c of cards?.cards ?? []) {
      if (/psx/i.test(c.eyebrow ?? '')) c.body = 'with Enrichers Securities (Pvt.) Ltd. - License & TREC Holder of the Pakistan Stock Exchange.'
      if (/pmex/i.test(c.eyebrow ?? '')) c.body = 'with Enrichers (Pvt.) Ltd. - Licensed & Corporate Member of the Pakistan Mercantile Exchange.'
    }
    log.push('open-account: PSX/PMEX card descriptions → PDF')

    const rc = layout.find((b) => b.blockType === 'requirementsChecklist')
    if (rc) {
      rc.displayAs = 'tabs'
      rc.groups = [
        { title: 'PSX Normal', items: PSX_NORMAL, buttons: [] },
        { title: 'PSX Sahulat', items: PSX_SAHULAT, buttons: [] },
        { title: 'PMEX Normal', items: PMEX_NORMAL, buttons: [] },
        { title: 'PMEX Sahulat', items: PMEX_SAHULAT, buttons: [] },
      ]
      log.push('open-account: Documents Required → 4 tabs (PSX Normal/Sahulat, PMEX Normal/Sahulat)')
    }
    await savePage(payload, page, layout)
  }

  /* ----------------------------------------------------------------------- MT5 */
  {
    const page = await loadPage(payload, 'download-metatrader-5-for-your-device')
    const layout: any[] = JSON.parse(JSON.stringify(page.layout))
    const pioneer = layout.find((b) => b.blockType === 'richTextBlock' && b.sectionId === 'pioneer')
    if (pioneer && pioneer.showAccentBar) {
      pioneer.showAccentBar = false
      log.push('MT5: pioneer showAccentBar → false (standing constraint)')
    } else {
      log.push('MT5: pioneer accent bar already off')
    }
    await savePage(payload, page, layout)
  }

  console.log('\n=== Part 2 content patch ===')
  log.forEach((l) => console.log(' •', l))
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
