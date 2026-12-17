/**
 * Seeds /financial-brokerage as a hub page for the two regulated brokerage
 * venues — PSX (stock broking) and PMEX (commodity brokerage).
 *
 * The live enrichers.com.pk has no single "Financial Brokerage" page: it splits
 * into /stock-broking and /commodity-brokerage. This hub ties both together
 * ("one onboarding, one advisor, two regulated venues") and routes visitors to
 * the right market. All copy is reused from the already-built brokerage pages
 * (scripts/seed-stock-broking.ts and scripts/seed-commodity-brokerage.ts).
 *
 * Replaces the generic three-block stub that scripts/seed-missing-pages.ts
 * writes for every unbuilt route. Reuses existing media by alt — uploads
 * nothing new. Safe to re-run.
 *
 *   npm run seed:financial-brokerage
 */
import 'dotenv/config'

import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const ctx = { context: { skipRevalidate: true } }

const run = async () => {
  const payload = await getPayload({ config })

  /** Finds the media row by alt, or uploads it. Keeps the script re-runnable.
   *  The markets image already exists (shared with the home hero slider), so
   *  nothing new is uploaded. */
  const media = async (alt: string, file: string) => {
    const found = await payload.find({ collection: 'media', where: { alt: { equals: alt } }, limit: 1 })
    return (
      found.docs[0] ??
      (await payload.create({
        collection: 'media',
        data: { alt },
        filePath: path.resolve(dirname, `../public/brand/${file}`),
      }))
    )
  }

  const heroImage = await media(
    'Pakistan Stock Exchange and MetaTrader quotes on two phones, with gold, oil and wheat',
    'hero-slider-markets.webp',
  )

  const layout = [
    {
      blockType: 'serviceHero',
      theme: 'dark',
      breadcrumbs: [
        { label: 'Home', url: '/' },
        { label: 'Financial Brokerage', url: '' },
      ],
      eyebrow: 'Financial Brokerage',
      heading: 'Two regulated markets, one Enrichers relationship',
      body: 'Trade equities on the PSX and commodities on PMEX through a single Enrichers relationship — one onboarding, one dedicated advisor and two properly licensed, SECP-regulated venues.',
      heroImage: heroImage.id,
      primary: { label: 'Open an account', url: '/open-account', variant: 'primary' },
      secondary: { label: 'Talk to an advisor', url: '#consultation', variant: 'secondary' },
      badges: [
        { label: 'PSX TREC holder' },
        { label: 'PMEX corporate member' },
        { label: 'SECP regulated' },
      ],
    },
    {
      blockType: 'sectionNavigation',
      ariaLabel: 'On this page',
      links: [
        { label: 'Markets', anchor: 'markets', active: true },
        { label: 'Why Enrichers', anchor: 'why' },
        { label: 'How to open', anchor: 'process' },
        { label: 'FAQ', anchor: 'faq' },
      ],
      cta: { label: 'Open an account', url: '/open-account' },
    },
    {
      blockType: 'investmentPathCards',
      sectionId: 'markets',
      eyebrow: 'Two markets, one firm',
      heading: 'Pick your market',
      body: "Choose the market you want to trade — or tell us your goals and we'll recommend a path.",
      cards: [
        {
          eyebrow: 'PSX',
          title: 'Stock Market',
          body: 'Equity trading, IPO subscriptions and portfolio management on the Pakistan Stock Exchange, through a licensed TREC holder with in-house research.',
          buttons: [{ blockType: 'secondaryButton', label: 'Explore stock broking', url: '/stock-broking' }],
        },
        {
          eyebrow: 'PMEX',
          title: 'Commodities',
          body: 'Gold, silver, currencies and US index futures on the Pakistan Mercantile Exchange, backed by a Centralized Trading Unit for margin, rollovers and settlement.',
          buttons: [{ blockType: 'secondaryButton', label: 'Explore commodity brokerage', url: '/commodity-brokerage' }],
        },
      ],
    },
    {
      blockType: 'benefitsGrid',
      sectionId: 'why',
      eyebrow: 'Why Enrichers',
      heading: 'One relationship across both venues',
      body: 'Whichever market you trade, you get the same regulated channel, the same research and the same people to call.',
      background: 'sunken',
      items: [
        { title: 'Two regulated venues', body: 'A PSX TREC holder and a PMEX corporate member, both regulated by the SECP — your account, trades and money move through a properly licensed channel.' },
        { title: 'One onboarding', body: 'Open once and trade across both markets. A single account opening process, with a dedicated agent assigned to you throughout.' },
        { title: 'Centralized Trading Unit', body: "You're never left guessing about margin calls, rollovers or settlement — direct access to people who explain each step in plain language." },
        { title: 'In-house research', body: 'Market insights, technical analysis, fundamental reports and trading ideas from our own research team.' },
        { title: 'A real person to call', body: 'Dedicated client support after your account is open — not just at sign-up.' },
        { title: 'Risk managed, not promised', body: 'We help you identify and limit potential losses. Markets move: investing carries risk and returns are never guaranteed.' },
      ],
    },
    {
      blockType: 'processSteps',
      sectionId: 'process',
      layoutVariant: 'editorial',
      eyebrow: 'Account opening',
      heading: 'One onboarding, step by step',
      intro: 'From form to first investment, with a dedicated agent assigned to you — the same process whether you trade PSX, PMEX or both.',
      steps: [
        { title: 'Form submitted', body: 'You submit an account opening form.' },
        { title: 'Documentation', body: 'You submit the necessary documents.' },
        { title: 'Agent assigned', body: 'A dedicated agent is assigned to assist you throughout onboarding.' },
        { title: 'Compliance verification', body: 'OTP, KYC and AML checks verify your identity and financial background.' },
        { title: 'Customer onboarded', body: 'Once payment is confirmed, your trading account is activated.' },
        { title: 'Initial investment', body: 'You receive bank details or payment options for your initial investment.' },
      ],
    },
    {
      blockType: 'faqAccordion',
      sectionId: 'faq',
      heading: 'Financial brokerage FAQs',
      items: [
        { question: 'How do I open an account with Enrichers?', answer: 'Open your trading account online or by visiting our office. Provide your CNIC, proof of income and bank account details; our team guides you through KYC and account opening step by step. One onboarding gives you access to both the PSX and PMEX.' },
        { question: 'Can beginners start investing?', answer: 'Yes. Our specialists guide beginners with personalised support, educational resources and risk-controlled strategies suitable for all experience levels.' },
        { question: 'What is the security of my deposited funds?', answer: 'Client funds for commodities are held at the Pakistan Mercantile Exchange (PMEX), and equity holdings are kept through the regulated PSX market infrastructure — both licensed and regulated by the SECP.' },
        { question: 'Do you provide research and market insights?', answer: 'Yes. Our research team publishes market insights, technical analysis, fundamental reports and trading ideas across both equities and commodities.' },
        { question: 'Is my investment safe with Enrichers?', answer: 'Enrichers is a TREC holder of the Pakistan Stock Exchange and a corporate member of PMEX, regulated by the SECP. Client holdings are kept through regulated market infrastructure. Market prices still move: investing carries risk and returns are not guaranteed.' },
      ],
    },
    {
      blockType: 'readyWhenYouAre',
      heading: 'Ready to begin?',
      variant: 'darkCard',
      body: 'Open a single account and trade across both venues.',
      buttons: [
        { blockType: 'primaryButton', label: 'Open an account', url: '/open-account' },
        { blockType: 'secondaryButton', label: 'Talk to our experts', url: '/contact-us/#consultation' },
      ],
      riskNotice: 'Trading in futures and financial markets carries inherent risk. No guaranteed returns. Regulated by the SECP.',
    },
  ]

  const existing = await payload.find({ collection: 'pages', where: { slug: { equals: 'financial-brokerage' } }, limit: 1 })
  const data = { title: 'Financial Brokerage', slug: 'financial-brokerage', layout, _status: 'published' } as never
  if (existing.docs[0]) await payload.update({ collection: 'pages', id: existing.docs[0].id, data, ...ctx })
  else await payload.create({ collection: 'pages', data, ...ctx })

  payload.logger.info('Seeded /financial-brokerage')
  process.exit(0)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
