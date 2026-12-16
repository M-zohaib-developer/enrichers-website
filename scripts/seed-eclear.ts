/**
 * Seed /e-clear/ — Enrichers' PSX trading platform page.
 *
 * Mirrors the MT5 page structure (hero → key features → access → process
 * steps → FAQ → CTA). PDF spec: "A page for E-Clear to be designed exactly
 * in the same format as MT5, which is our current stock trading platform."
 *
 *   NODE_ENV=development npx tsx scripts/seed-eclear.ts
 *
 * Idempotent.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const PORTAL_URL = 'https://aof.eclear.com.pk/espl'

async function main() {
  const payload = await getPayload({ config })

  const layout = [
    {
      blockType: 'serviceHero',
      theme: 'dark',
      heroVariant: 'standard',
      breadcrumbPosition: 'top',
      breadcrumbs: [
        { label: 'Home', url: '/' },
        { label: 'Platforms', url: '' },
        { label: 'E-Clear', url: '' },
      ],
      eyebrow: 'Trading platform',
      heading: 'E-Clear — our stock-trading platform for PSX.',
      headingAccent: 'our stock-trading platform for PSX.',
      body: 'Open your account, place orders on the Pakistan Stock Exchange and track your portfolio from one web-based terminal — built and run by Enrichers Securities.',
      primary: { label: 'Open PSX Account', url: PORTAL_URL, variant: 'primary' },
      secondary: { label: 'Talk to an Advisor', url: '/contact-us/#consultation', variant: 'secondary' },
      badges: [{ label: 'PSX edition · SECP-regulated' }],
    },
    {
      blockType: 'clientServices',
      layoutVariant: 'featureList',
      eyebrow: 'Why E-Clear',
      heading: 'Key features',
      body: '',
      items: [
        { title: 'PSX equity trading', body: 'Place orders on the Pakistan Stock Exchange with real-time quotes.', icon: 'chart' },
        { title: 'IPO subscriptions', body: 'Subscribe to new listings and track allocations from the same portal.', icon: 'ledger' },
        { title: 'Portfolio tracking', body: 'See holdings, gains and dividends across your PSX positions.', icon: 'compass' },
        { title: 'Research alongside', body: 'Enrichers research notes and company fundamentals in-context.', icon: 'chart' },
        { title: 'Dedicated advisor', body: 'A relationship manager is one message away during market hours.', icon: 'globe' },
      ],
      buttons: [],
    },
    {
      blockType: 'clientServices',
      sectionId: 'access',
      layoutVariant: 'featureList',
      eyebrow: 'Access E-Clear',
      heading: 'Trade from anywhere, no download needed',
      body: 'E-Clear runs in your web browser on desktop and mobile. Log in from any device with your Enrichers Securities credentials.',
      items: [
        { title: 'Desktop browser', body: 'Open E-Clear from any laptop or desktop in Chrome, Safari, Edge or Firefox.', icon: 'compass' },
        { title: 'Mobile browser', body: 'The portal is responsive — check positions and place orders from your phone.', icon: 'globe' },
      ],
      buttons: [{ blockType: 'primaryButton', label: 'Open the portal', url: PORTAL_URL }],
    },
    {
      blockType: 'processSteps',
      sectionId: 'getting-started',
      layoutVariant: 'timeline',
      eyebrow: 'No account yet?',
      heading: 'From sign-up to first trade',
      intro: 'You log into E-Clear with your Enrichers Securities PSX account.',
      steps: [
        { title: 'Register your PSX Account', body: 'Complete the online account opening form through E-Clear with your personal and banking details.' },
        { title: 'Verify your identity', body: 'Complete OTP authentication, KYC and AML checks to verify your identity and financial background.' },
        { title: 'Fund your Account', body: 'Transfer capital to your Enrichers Securities account using the payment instructions provided.' },
        { title: 'Start trading on PSX', body: 'Log into E-Clear using your Enrichers credentials and begin placing orders on the Pakistan Stock Exchange.' },
      ],
      buttons: [{ blockType: 'primaryButton', label: 'Open a PSX account', url: PORTAL_URL }],
    },
    {
      blockType: 'faqAccordion',
      sectionId: 'faq',
      eyebrow: 'Questions',
      heading: 'Trading on PSX with E-Clear',
      items: [
        {
          question: 'Is E-Clear regulated?',
          answer: 'E-Clear is operated by Enrichers Securities (Pvt.) Ltd., a Trading Right Entitlement Certificate (TREC) holder of the Pakistan Stock Exchange, licensed and supervised by the SECP.',
        },
        {
          question: 'Do I need to download anything?',
          answer: 'No. E-Clear runs entirely in your web browser on desktop and mobile. There is no installer or app store download.',
        },
        {
          question: 'Where are my funds held?',
          answer: 'Client funds are held through regulated market infrastructure. Securities are maintained in your CDC sub-account; cash is routed via NCCPL for settlement.',
        },
        {
          question: 'Can I subscribe to IPOs through E-Clear?',
          answer: 'Yes — new PSX listings open for subscription through the portal, and allocations appear in your account once the book-building closes.',
        },
      ],
    },
    {
      blockType: 'readyWhenYouAre',
      heading: 'Ready to start trading PSX?',
      variant: 'darkCard',
      body: 'Open your PSX account through E-Clear and start placing orders on the Pakistan Stock Exchange.',
      buttons: [
        { blockType: 'primaryButton', label: 'Open PSX Account', url: PORTAL_URL },
        { blockType: 'secondaryButton', label: 'Talk to an Advisor', url: '/contact-us/#consultation' },
      ],
      riskNotice: 'Trading in equities and financial markets carries inherent risk. No guaranteed returns. Regulated by the SECP.',
    },
  ]

  const slug = 'e-clear'
  const existing = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1 })
  const data = { title: 'E-Clear — PSX Trading Platform', slug, _status: 'published', layout } as never
  const context = { context: { skipRevalidate: true } }

  if (existing.docs[0]) {
    await payload.update({ collection: 'pages', id: existing.docs[0].id, data, ...context })
    payload.logger.info(`Updated /${slug}/`)
  } else {
    await payload.create({ collection: 'pages', data, ...context })
    payload.logger.info(`Created /${slug}/`)
  }
  process.exit(0)
}

main().catch((e) => { console.error(e); process.exit(1) })
