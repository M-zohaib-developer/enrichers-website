/**
 * Patch header nav + add PDF-required pages.
 *
 *   NODE_ENV=development npx tsx scripts/patch-pdf-nav.ts
 *
 * Idempotent. Re-run safely.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const cfg = await config
const payload = await getPayload({ config: cfg })

/* ------------------------------------------------------------- header nav */

const navItems = [
  {
    label: 'Markets',
    href: '',
    groups: [
      {
        heading: 'Brokerage',
        items: [
          { label: 'PSX', href: '/stock-broking/', description: 'Equities, IPOs and portfolio management on the Pakistan Stock Exchange.' },
          { label: 'PMEX', href: '/commodity-brokerage/', description: 'Gold, silver, currencies and index futures on the Pakistan Mercantile Exchange.' },
          { label: 'Get Started', href: '/open-account/', description: 'Open a single account and trade across both venues.' },
          { label: 'Strategic Partners', href: '/strategicpartner/', description: 'Institutional and advisor partnerships that extend our reach.' },
        ],
      },
    ],
    feature: {
      enabled: true,
      eyebrow: 'New to investing',
      title: "A beginner's guide to Pakistan's markets",
      href: '/open-account/',
      linkLabel: 'Download the guide',
    },
  },
  {
    label: 'Business Verticals',
    href: '',
    groups: [
      {
        heading: 'Our verticals',
        items: [
          { label: 'Financial Brokerage', href: '/financial-brokerage/', description: 'PSX and PMEX brokerage through SECP-regulated group companies.' },
          { label: 'Real Estate', href: '/real-estate/', description: 'Communities in Lahore, a riverside hotel in Skardu, brokerage in Dubai.' },
          { label: 'Agriculture', href: '/agriculture/', description: 'Arid-land development, smart farms and agricultural research across Pakistan.' },
          { label: 'Business Brokerage', href: '/business-brokerage/', description: 'Buying and selling businesses, from valuation to closing.' },
          { label: 'AiBi', href: '/aibi/', description: 'AI, digital transformation and compliance consulting in Dubai.' },
        ],
      },
    ],
    feature: {
      enabled: true,
      eyebrow: 'Explore the group',
      title: 'One group, five regulated verticals',
      href: '/about-us/',
      linkLabel: 'About Enrichers',
    },
  },
  {
    label: 'Platforms',
    href: '',
    groups: [
      {
        heading: 'Trading platforms',
        items: [
          { label: 'MT5', href: '/download-metatrader-5-for-your-device/', description: 'MetaTrader 5 for desktop, web and mobile — charts, indicators and order flow.' },
          { label: 'EClear', href: '/e-clear/', description: 'Clearing and settlement workflow built for PMEX participants.' },
        ],
      },
    ],
    feature: {
      enabled: true,
      eyebrow: 'Platform support',
      title: 'Download MT5 for your device',
      href: '/download-metatrader-5-for-your-device/',
      linkLabel: 'Pick your platform',
    },
  },
  {
    label: 'Knowledge Hub',
    href: '',
    groups: [
      {
        heading: 'Research & insights',
        items: [
          { label: 'Market research & insights', href: '/latest-insight/', description: 'Daily commentary, sector notes and model portfolios from our research desk.' },
          { label: 'PSX glossary', href: '/psx-glossary/', description: 'Equity, IPO and portfolio terms you will meet on the Pakistan Stock Exchange.' },
          { label: 'PMEX glossary', href: '/pmex-glossary/', description: 'Commodities, futures and margin terms you will meet on PMEX.' },
        ],
      },
      {
        heading: 'Learn',
        items: [
          { label: 'Educational videos', href: '/video-gallery/', description: 'Short lessons on products, order types and risk.' },
          { label: 'Articles', href: '/blogs/', description: 'Long-form explainers, how-tos and market context.' },
        ],
      },
    ],
    feature: {
      enabled: true,
      eyebrow: "Beginner's guide",
      title: 'Start with the right knowledge',
      href: '/latest-insight/',
      linkLabel: 'Open the hub',
    },
  },
  {
    label: 'About',
    href: '',
    groups: [
      {
        heading: 'Company',
        items: [
          { label: 'Our Story', href: '/our-story/', description: 'Fourteen years of building regulated, research-led brokerage in Pakistan.' },
          { label: 'Team', href: '/enrichers-team/', description: 'Advisors, research analysts and operators behind every Enrichers account.' },
          { label: 'Vision & Mission', href: '/vision-mission/', description: 'Why Enrichers exists, and what we are building towards.' },
        ],
      },
      {
        heading: 'Trust',
        items: [
          { label: 'Regulation & disclosures', href: '/regulation/', description: 'SECP licences, audit letters and client-asset disclosures.' },
        ],
      },
    ],
    feature: {
      enabled: true,
      eyebrow: 'Talk to us',
      title: 'Book a free consultation',
      href: '/contact-us/#consultation',
      linkLabel: 'Schedule a call',
    },
  },
  { label: 'Careers', href: '/careers/' },
  { label: 'Contact', href: '/contact-us/' },
]

const header = (await payload.findGlobal({ slug: 'header', overrideAccess: true })) as any
header.navItems = navItems
header.loginCta = { link: { label: 'Login', url: '/login/' } }
header.ctaButton = { link: { label: 'Open an account', url: '/open-account/' } }
await payload.updateGlobal({ slug: 'header', data: header, overrideAccess: true, context: { skipRevalidate: true } as any })
console.log('[header] nav restructured; Login + Open Account CTAs set')

/* ------------------------------------------------------------- lexical helpers */

const paragraph = (text: string, bold = false) => ({
  type: 'paragraph', format: '', indent: 0, version: 1, direction: 'ltr', textFormat: 0, textStyle: '',
  children: [{ type: 'text', format: bold ? 1 : 0, mode: 'normal', style: '', text, version: 1, detail: 0 }],
})
const richText = (paragraphs: Array<{ text: string; bold?: boolean }>) => ({
  root: { type: 'root', format: '', indent: 0, version: 1, direction: 'ltr',
    children: paragraphs.map((p) => paragraph(p.text, p.bold)) },
})

/* ------------------------------------------------------------- page upserts */

type BlockData = Record<string, any>
async function upsertPage(slug: string, title: string, blocks: BlockData[]) {
  console.log(`[upsert] ${slug}…`)
  const existing = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, overrideAccess: true })
  if (existing.docs[0]) {
    await payload.update({
      collection: 'pages', id: (existing.docs[0] as any).id,
      data: { title, layout: blocks, _status: 'published' } as any,
      overrideAccess: true, context: { skipRevalidate: true } as any,
    })
    console.log(`[${slug}] updated`)
    return
  }
  await payload.create({
    collection: 'pages',
    data: { title, slug, layout: blocks, _status: 'published' } as any,
    overrideAccess: true, context: { skipRevalidate: true } as any,
  })
  console.log(`[${slug}] created`)
}

/* Financial Brokerage — hub pointing to PSX + PMEX */
await upsertPage('financial-brokerage', 'Financial Brokerage', [
  {
    blockType: 'serviceHero',
    theme: 'light',
    eyebrow: 'Core brokerage',
    heading: 'Financial Brokerage',
    body: 'Trade equities on PSX and commodities on PMEX through a single Enrichers relationship — one onboarding, one advisor, two regulated venues.',
    primaryCta: { label: 'Open an account', url: '/open-account/' },
    secondaryCta: { label: 'Talk to an advisor', url: '/contact-us/#consultation' },
  },
  {
    blockType: 'investmentPathCards',
    eyebrow: 'Two markets, one firm',
    heading: 'Pick your market',
    cards: [
      { title: 'PSX — Stock Market', body: 'Equities, IPOs and portfolio management on the Pakistan Stock Exchange.', cta: { label: 'Explore PSX', url: '/stock-broking/' } },
      { title: 'PMEX — Commodities', body: 'Gold, silver, currencies and index futures on the Pakistan Mercantile Exchange.', cta: { label: 'Explore PMEX', url: '/commodity-brokerage/' } },
    ],
  },
  { blockType: 'readyWhenYouAre', heading: 'Ready to begin?', body: 'Open a single account and trade across both venues.', primaryCta: { label: 'Open an account', url: '/open-account/' } },
])

/* Our Story — pulls About content */
const about = (await payload.find({ collection: 'pages', where: { slug: { equals: 'about-us' } }, limit: 1, overrideAccess: true })).docs[0] as any
const aboutHero = about?.layout?.find((b: any) => b.blockType === 'serviceHero')
await upsertPage('our-story', 'Our Story', [
  {
    blockType: 'serviceHero',
    theme: 'light',
    eyebrow: 'About Enrichers',
    heading: 'Our Story',
    body: aboutHero?.body ?? 'Enrichers Investment Group has helped Pakistani investors reach their financial goals since 2011 — PSX brokerage first, PMEX second, then real estate, agriculture and advisory.',
    primaryCta: { label: 'Meet the team', url: '/enrichers-team/' },
  },
  {
    blockType: 'richTextBlock',
    sectionId: 'founder',
    eyebrow: 'From the founder',
    heading: 'Message from the Chairman',
    background: 'white',
    showAccentBar: true,
    body: richText([
      { text: 'We built Enrichers to give retail Pakistani investors the same access, discipline and research-led decisions that institutional investors have taken for granted for decades.', bold: false },
      { text: 'Fourteen years in, that mission has not changed — only the number of families whose wealth we help protect and grow.', bold: false },
    ]),
  },
  { blockType: 'readyWhenYouAre', heading: 'Ready to begin?', body: 'Book a conversation with one of our advisors.', primaryCta: { label: 'Book a Consultation', url: '/contact-us/#consultation' } },
])

/* Vision & Mission — two-column via two richTextBlocks */
await upsertPage('vision-mission', 'Vision & Mission', [
  {
    blockType: 'serviceHero',
    theme: 'light',
    eyebrow: 'What drives us',
    heading: 'Vision & Mission',
    body: 'Why Enrichers exists, and what we are building towards.',
  },
  {
    blockType: 'richTextBlock', sectionId: 'vision', eyebrow: 'Vision',
    heading: 'Converting intent into real wealth', background: 'white', showAccentBar: true,
    body: richText([{ text: 'To be Pakistan’s most trusted investment partner — the firm families turn to first when they move from saving to investing.' }]),
  },
  {
    blockType: 'richTextBlock', sectionId: 'mission', eyebrow: 'Mission',
    heading: 'Research-led access, honestly priced', background: 'gradient', showAccentBar: true,
    body: richText([{ text: 'Give every Pakistani investor direct access to PSX and PMEX markets, backed by advisors who are paid to be right, not to churn.' }]),
  },
  { blockType: 'readyWhenYouAre', heading: 'Ready to begin?', primaryCta: { label: 'Open an account', url: '/open-account/' } },
])

/* Split glossary: build fresh PSX + PMEX pages (point to /financial-glossary/
   for full term list until the split content is authored). */
const glossaryStub = (heading: string, body: string, eyebrow: string) => [
  { blockType: 'serviceHero', theme: 'light', eyebrow, heading, body,
    primaryCta: { label: 'View full glossary', url: '/financial-glossary/' } },
  { blockType: 'readyWhenYouAre', heading: 'Want to put these terms to work?',
    primaryCta: { label: 'Open an account', url: '/open-account/' } },
]
await upsertPage('psx-glossary', 'PSX Glossary',
  glossaryStub('PSX Glossary',
    'Equities, IPO and portfolio-management terms you will meet on the Pakistan Stock Exchange.',
    'Knowledge Hub · PSX'))
await upsertPage('pmex-glossary', 'PMEX Glossary',
  glossaryStub('PMEX Glossary',
    'Commodities, futures and margin terms you will meet on the Pakistan Mercantile Exchange.',
    'Knowledge Hub · PMEX'))

/* Login — simple capture page. Form wiring is a later task. */
await upsertPage('login', 'Login', [
  {
    blockType: 'serviceHero', theme: 'light', eyebrow: 'Account access',
    heading: 'Log in to your Enrichers profile',
    body: 'Enter the email you used when you opened your Enrichers account. We will send a sign-in link and keep you posted on research and market updates.',
    primaryCta: { label: 'New here? Open an account', url: '/open-account/' },
    secondaryCta: { label: 'Talk to support', url: '/contact-us/' },
  },
  {
    blockType: 'richTextBlock', sectionId: 'login-note', eyebrow: 'Coming soon',
    heading: '', background: 'notice', showAccentBar: false,
    body: richText([
      { text: 'Secure sign-in: ', bold: true },
      { text: 'Email-based access is rolling out to existing clients this quarter. In the meantime, contact your advisor for account enquiries.' },
    ]),
  },
])

console.log('\n[done] nav patched, pages upserted. Restart the dev-revalidate curl for /our-story, /vision-mission, etc.')
process.exit(0)
