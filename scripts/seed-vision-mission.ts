/**
 * Seeds /vision-mission with the real content from enrichers.com.pk.
 *
 * There is no standalone Vision & Mission page on the live site or the
 * Candidate A demo — the content lives on the live about-us page. This rebuilds
 * the route as a focused, dedicated page around that content, reusing the same
 * blocks and the same already-approved copy that scripts/seed-about-us.ts ships.
 *
 * Replaces the generic three-block stub that scripts/seed-missing-pages.ts
 * writes for every unbuilt route. Reuses existing media by alt — uploads
 * nothing new. Safe to re-run.
 *
 *   npm run seed:vision-mission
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
   *  The three alts below already exist (shared with /about-us), so nothing
   *  new is uploaded. */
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

  const heroImage = await media('Enrichers group MOU ceremony', 'about-group.webp')
  const verticals = await media('Hexagon collage of trading screens, commodities, farmland and housing', 'about-verticals-hex.webp')
  const founder = await media('Syed Abdullah Bukhari, Founder and Chairman', 'about-reference-founder.webp')

  const layout = [
    {
      blockType: 'serviceHero',
      theme: 'light',
      breadcrumbs: [{ label: 'Home', url: '/' }, { label: 'About', url: '' }, { label: 'Vision & Mission', url: '' }],
      eyebrow: 'What drives us',
      heading: 'Vision & Mission',
      body: 'Why Enrichers exists, who we answer to, and what we commit to on every mandate — the principles behind a knowledge-centric investment group.',
      heroImage: heroImage.id,
      primary: { label: 'Open an account', url: '/open-account/' },
      secondary: { label: 'Meet our leadership', url: '/enrichers-team/' },
    },
    {
      blockType: 'imageTextFeature',
      sectionId: 'vision',
      eyebrow: 'Our vision',
      heading: 'A distinctive investment group, making each day better than yesterday',
      body: 'To be a distinctive investment group with a goal of making each day better than yesterday — contributing towards Pakistan’s social and economic development, and providing diversified yet water-tight investment solutions.',
      highlights: [
        { label: 'Diversified yet water-tight investment solutions' },
        { label: 'Contributing to Pakistan’s social & economic development' },
        { label: 'Better than yesterday, every single day' },
      ],
      image: verticals.id,
      imageAlt: 'Hexagon collage of trading screens, commodities, farmland and housing',
      imagePosition: 'right',
      // The verticals collage is a graphic, not a photo — show it whole, no crop.
      portrait: true,
      imageFit: 'contain',
      background: 'surface',
    },
    {
      blockType: 'processSteps',
      sectionId: 'mission',
      eyebrow: 'Our mission',
      heading: 'What we commit to',
      intro: 'Our mission is lived through clear commitments — to the people who invest with us and the people who build Enrichers.',
      layoutVariant: 'grid',
      steps: [
        { title: 'Comply with all government regulations.' },
        { title: 'Raise a consortium of new opportunities to meet clients’ diversified needs.' },
        { title: 'Keep an all-weather approach to ongoing market trends.' },
        { title: 'Provide customized yet water-tight investment solutions.' },
        { title: 'Educate clients to make smart financial choices.' },
        { title: 'Serve every client with integrity, objectivity and the highest level of professional competence.' },
        { title: 'Enrich employees through continuous character and capability development.' },
        { title: 'Foster a leadership-centric culture across the organisation.' },
      ],
    },
    {
      blockType: 'statsBand',
      sectionId: 'at-a-glance',
      eyebrow: 'Enrichers at a glance',
      background: 'inverse',
      stats: [
        { value: '40+', label: 'Years of market experience' },
        { value: '8,000+', label: 'Projects delivered' },
        { value: '95%', label: 'Client satisfaction' },
      ],
      footnote: 'Regulated by the Securities & Exchange Commission of Pakistan (SECP).',
    },
    {
      blockType: 'founderStatement',
      sectionId: 'founder',
      eyebrow: 'Message from the Founder & Chairman',
      quote: 'Enrichers Investment Group is a knowledge-centric company that believes in empowering clients through financial education.',
      body: 'We are committed to providing our clients with the necessary tools and resources to make informed investment decisions, hence helping them to achieve financial success. We recognize that financial markets are a dynamic blend of liquidity, transparency, and diversity.\n\nAs a visionary company, we aspire to establish an agriculture-based investment bank founded on the principles of Musharakah. This initiative reflects our commitment to contributing to Pakistan’s economic growth and prosperity.',
      authorName: 'Syed Abdullah Bukhari',
      authorRole: 'Founder & Chairman',
      portrait: founder.id,
      imagePosition: 'right',
      buttons: [{ blockType: 'secondaryButton', label: 'About Enrichers', url: '/about-us/' }],
    },
    {
      blockType: 'benefitsGrid',
      sectionId: 'core-values',
      eyebrow: 'Core values',
      heading: 'Integrity, ownership, one team',
      background: 'gradient',
      items: [
        { title: 'Integrity', body: 'Commitment and honesty that runs from the executive to every tier of the organisation — to be truthful inside out.' },
        { title: 'Ownership', body: 'Complete responsibility for the quality and timeliness of every outcome. Every employee is an individual contributor.' },
        { title: 'One Team', body: 'No personal agendas and no divisions — collaboration and shared accountability across every department.' },
      ],
    },
    {
      blockType: 'readyWhenYouAre',
      heading: 'Ready to begin?',
      variant: 'darkCard',
      body: 'Open a PSX or PMEX account online, or speak to our team first.',
      buttons: [
        { blockType: 'primaryButton', label: 'Open an account', url: '/open-account/' },
        { blockType: 'secondaryButton', label: 'Talk to our experts', url: '/contact-us/' },
      ],
      riskNotice: 'Trading in futures and financial markets carries inherent risk. No guaranteed returns. Regulated by the SECP.',
    },
  ]

  const existing = await payload.find({ collection: 'pages', where: { slug: { equals: 'vision-mission' } }, limit: 1 })
  const data = { title: 'Vision & Mission', slug: 'vision-mission', layout, _status: 'published' } as never
  if (existing.docs[0]) await payload.update({ collection: 'pages', id: existing.docs[0].id, data, ...ctx })
  else await payload.create({ collection: 'pages', data, ...ctx })

  payload.logger.info('Seeded /vision-mission')
  process.exit(0)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
