/**
 * PRD alignment patch — Business Verticals Audit + Nav & Risk-strip audit.
 *
 * Content-only + globals changes. No schema/component edits here.
 * Rerunning is idempotent — each step checks state and writes only when needed.
 *
 *   npx tsx scripts/patch-prd-reports.ts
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

async function savePage(slug: string, page: any, msg: string) {
  await payload.update({
    collection: 'pages',
    id: page.id,
    data: { layout: page.layout, _status: 'published' } as any,
    overrideAccess: true,
    context: { skipRevalidate: true },
  })
  console.log(`[page:${slug}] ${msg}`)
}

/* ============================================================
 * Business Verticals Audit
 * ========================================================== */

// A. /business-brokerage hero secondary: "Our services" → "Get a valuation"
{
  const page = await loadPage('business-brokerage')
  if (page) {
    const hero = (page.layout as any[]).find((b) => b.blockType === 'serviceHero')
    if (hero?.secondary) {
      if (hero.secondary.label === 'Get a valuation') {
        console.log('[page:business-brokerage] hero secondary already "Get a valuation"')
      } else {
        hero.secondary.label = 'Get a valuation'
        hero.secondary.url = '#consultation'
        await savePage('business-brokerage', page, 'hero secondary → "Get a valuation" (#consultation)')
      }
    }
  }
}

// B. /business-brokerage: remove block "Your sale stays private …" (not in PDF)
{
  const page = await loadPage('business-brokerage')
  if (page) {
    const idx = (page.layout as any[]).findIndex(
      (b) => b.blockType === 'agricultureFeature' && /your sale stays private/i.test(b.heading || ''),
    )
    if (idx < 0) {
      console.log('[page:business-brokerage] "Your sale stays private" block already removed')
    } else {
      page.layout.splice(idx, 1)
      await savePage('business-brokerage', page, `removed agricultureFeature block at #${idx}`)
    }
  }
}

// C. /aibi trust strip titles — 3 of 4 need PDF wording
{
  const page = await loadPage('aibi')
  if (page) {
    const trust = (page.layout as any[]).find((b) => b.blockType === 'benefitsGrid' && b.heading === 'Trust strip')
    if (trust && Array.isArray(trust.items)) {
      const want: Record<number, string> = {
        0: 'Dubai Mainland licensed (DET)',
        2: 'Partner network of CSPs, law firms and auditors',
        3: 'Institutional AI and evidence advisory',
      }
      let changed = false
      for (const [i, title] of Object.entries(want)) {
        const idx = Number(i)
        if (trust.items[idx] && trust.items[idx].title !== title) {
          trust.items[idx].title = title
          changed = true
        }
      }
      if (changed) await savePage('aibi', page, 'trust strip titles updated to PDF wording')
      else console.log('[page:aibi] trust strip titles already match')
    }
  }
}

// D. /aibi teamGrid leadership CTA
{
  const page = await loadPage('aibi')
  if (page) {
    const tg = (page.layout as any[]).find((b) => b.blockType === 'teamGrid')
    if (tg) {
      if (tg.leadershipCtaLabel === 'Meet the team ↗' && tg.leadershipCtaUrl === '/enrichers-team/') {
        console.log('[page:aibi] leadership CTA already set')
      } else {
        tg.leadershipCtaLabel = 'Meet the team ↗'
        tg.leadershipCtaUrl = '/enrichers-team/'
        await savePage('aibi', page, 'teamGrid leadership CTA set → /enrichers-team/')
      }
    }
  }
}

// E. /agriculture Mudarabah block — drop the extra secondary button
{
  const page = await loadPage('agriculture')
  if (page) {
    const mud = (page.layout as any[]).find(
      (b) => b.blockType === 'agricultureFeature' && /mudarabah/i.test(b.heading || ''),
    )
    if (mud && Array.isArray(mud.buttons)) {
      const beforeLen = mud.buttons.length
      mud.buttons = mud.buttons.filter(
        (btn: any) => !(btn.blockType === 'secondaryButton' && /research centre, baab-ul-ilm/i.test(btn.label || '')),
      )
      if (mud.buttons.length !== beforeLen) await savePage('agriculture', page, 'Mudarabah: removed extra "Our research centre" button')
      else console.log('[page:agriculture] Mudarabah already has only the primary button')
    }
  }
}

/* ============================================================
 * Nav & Risk-strip Audit — header
 * ========================================================== */

{
  const header = (await payload.findGlobal({ slug: 'header', overrideAccess: true })) as any

  const before = JSON.stringify(header.navItems) + '|' + JSON.stringify(header.riskNotice)

  // 1. Risk strip — disable
  if (header.riskNotice) header.riskNotice.enabled = false

  // 2. Build the new navItems array
  const marketsItems = (header.navItems || []).find((n: any) => n.label === 'Markets')
  if (marketsItems?.groups) {
    // Drop "MT5 platform" from Markets → Get started (it moves to Platforms)
    for (const g of marketsItems.groups) {
      g.items = (g.items || []).filter((it: any) => !/mt5 platform/i.test(it.label || ''))
    }
  }

  // Business Verticals: FM / RE / Agri / BB / AiBi only
  const bvIdx = (header.navItems || []).findIndex((n: any) => n.label === 'Business Verticals')
  if (bvIdx >= 0) {
    header.navItems[bvIdx] = {
      ...header.navItems[bvIdx],
      label: 'Business Verticals',
      href: '',
      groups: [
        {
          heading: 'Our verticals',
          items: [
            { label: 'Financial Brokerage', href: '/stock-broking/', description: 'PSX stocks and PMEX commodities' },
            { label: 'Real Estate', href: '/real-estate/' },
            { label: 'Agriculture', href: '/agriculture/' },
            { label: 'Business Brokerage', href: '/business-brokerage/' },
            { label: 'AiBi', href: '/aibi/' },
          ],
        },
      ],
      feature: header.navItems[bvIdx].feature ?? { enabled: false },
    }
  }

  // About: remove Strategic partners
  const aboutIdx = (header.navItems || []).findIndex((n: any) => n.label === 'About')
  if (aboutIdx >= 0) {
    for (const g of header.navItems[aboutIdx].groups || []) {
      g.items = (g.items || []).filter((it: any) => !/strategic partners/i.test(it.label || ''))
    }
  }

  // Platforms: insert new mega-menu if absent
  const hasPlatforms = (header.navItems || []).some((n: any) => n.label === 'Platforms')
  if (!hasPlatforms) {
    const platforms = {
      label: 'Platforms',
      href: '',
      groups: [
        {
          heading: 'Trading platforms',
          items: [
            { label: 'MT5', href: '/download-metatrader-5-for-your-device/', description: 'MetaTrader 5 for PMEX' },
            // EClear page does not exist yet — temporary href to contact-us; replace once the page lands.
            { label: 'EClear', href: '/contact-us/', description: 'Coming soon' },
          ],
        },
      ],
      feature: { enabled: false },
    }
    // Insert after Business Verticals (index bvIdx), or after Markets, or at end.
    const anchorIdx = bvIdx >= 0 ? bvIdx : (header.navItems as any[]).findIndex((n) => n.label === 'Markets')
    const insertAt = anchorIdx >= 0 ? anchorIdx + 1 : header.navItems.length
    header.navItems.splice(insertAt, 0, platforms)
  }

  // Partners: insert new top-level entry if absent
  const hasPartners = (header.navItems || []).some((n: any) => n.label === 'Partners')
  if (!hasPartners) {
    const partners = { label: 'Partners', href: '/strategicpartner/', groups: [], feature: { enabled: false } }
    const aIdx = (header.navItems as any[]).findIndex((n) => n.label === 'About')
    const insertAt = aIdx >= 0 ? aIdx + 1 : header.navItems.length
    header.navItems.splice(insertAt, 0, partners)
  }

  const after = JSON.stringify(header.navItems) + '|' + JSON.stringify(header.riskNotice)
  if (before === after) {
    console.log('[global:header] no changes needed')
  } else {
    await payload.updateGlobal({ slug: 'header', data: header, overrideAccess: true, context: { skipRevalidate: true } as any })
    console.log('[global:header] navItems + riskNotice updated')
  }
}

/* ============================================================
 * Nav & Risk-strip Audit — footer
 * ========================================================== */

{
  const footer = (await payload.findGlobal({ slug: 'footer', overrideAccess: true })) as any
  const before = JSON.stringify({ t: footer.tradeInvest, g: footer.theGroup, c: footer.company })

  // tradeInvest: remove "MT5 platform"
  if (footer.tradeInvest?.links) {
    footer.tradeInvest.links = footer.tradeInvest.links.filter(
      (l: any) => !/mt5 platform/i.test(l?.link?.label || ''),
    )
  }

  // theGroup: replace with the 5 PRD verticals
  if (footer.theGroup) {
    footer.theGroup.label = footer.theGroup.label || 'The group'
    footer.theGroup.links = [
      { link: { label: 'Financial Brokerage', url: '/stock-broking/' } },
      { link: { label: 'Real Estate', url: '/real-estate/' } },
      { link: { label: 'Agriculture', url: '/agriculture/' } },
      { link: { label: 'Business Brokerage', url: '/business-brokerage/' } },
      { link: { label: 'AiBi', url: '/aibi/' } },
    ]
  }

  // company: remove Strategic partners
  if (footer.company?.links) {
    footer.company.links = footer.company.links.filter(
      (l: any) => !/strategic partners/i.test(l?.link?.label || ''),
    )
  }

  const after = JSON.stringify({ t: footer.tradeInvest, g: footer.theGroup, c: footer.company })
  if (before === after) {
    console.log('[global:footer] no changes needed')
  } else {
    await payload.updateGlobal({ slug: 'footer', data: footer, overrideAccess: true, context: { skipRevalidate: true } as any })
    console.log('[global:footer] tradeInvest / theGroup / company updated')
  }
}

console.log('\nAll PRD patches applied.')
process.exit(0)
