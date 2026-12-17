/**
 * Applies the remaining Website-Audit PDF fixes (everything except Vision &
 * Mission, which is pending a client decision). Authoritative: sets the final
 * correct values directly, so it wins over the older overlapping patches
 * (patch-website-audit.ts / patch-openaccount-pdf.ts). Idempotent.
 *
 *   - Open Account (PDF p33): hero "Open Your Trading Account" + new body;
 *     card CTAs "Open My PSX/PMEX Account"; card 3 "Not Sure Which One?" /
 *     "Get Help From Advisor".
 *   - Team (PDF p28): Leadership body -> "The individuals shaping the group's
 *     businesses, operations and strategic direction."
 *   - Real Estate (Business Verticals): remove the dead "Lahore" sub-nav link
 *     (#lahore has no section).
 *
 *   NODE_ENV=production npx tsx scripts/patch-pdf-remaining-fixes.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const OPEN_ACCOUNT_BODY =
  'Select your preferred market, prepare the required documents and complete your account opening online through the respective exchange portal. Overseas Pakistanis can also apply online.'
const TEAM_BODY = 'The individuals shaping the group’s businesses, operations and strategic direction.'

const run = async () => {
  const payload = await getPayload({ config })
  const changes: string[] = []

  const load = async (slug: string) =>
    (await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, overrideAccess: true })).docs[0] as any
  const save = async (page: any, note: string) => {
    await payload.update({ collection: 'pages', id: page.id, data: { layout: page.layout } as never, context: { skipRevalidate: true } as never })
    changes.push(note)
  }

  // 1. Open Account ---------------------------------------------------------
  const oa = await load('open-account')
  if (oa) {
    const hero = oa.layout.find((b: any) => b.blockType === 'serviceHero')
    if (hero) { hero.heading = 'Open Your Trading Account'; hero.body = OPEN_ACCOUNT_BODY }
    const cards = oa.layout.find((b: any) => b.blockType === 'investmentPathCards')
    for (const c of cards?.cards ?? []) {
      if (/pakistan stock exchange/i.test(c.title) && c.buttons?.[0]) c.buttons[0].label = 'Open My PSX Account'
      if (/pakistan mercantile exchange/i.test(c.title) && c.buttons?.[0]) c.buttons[0].label = 'Open My PMEX Account'
      if (/not sure/i.test(c.title)) { c.title = 'Not Sure Which One?'; if (c.buttons?.[0]) c.buttons[0].label = 'Get Help From Advisor' }
    }
    await save(oa, 'open-account: hero + card CTAs updated')
  }

  // 2. Team -----------------------------------------------------------------
  const team = await load('enrichers-team')
  if (team) {
    const tg = team.layout.find((b: any) => b.blockType === 'teamGrid')
    if (tg) { tg.leadershipBody = TEAM_BODY; tg.body = TEAM_BODY }
    await save(team, 'enrichers-team: leadership body updated')
  }

  // 3. Real Estate — drop dead "Lahore" sub-nav link ------------------------
  const re = await load('real-estate')
  if (re) {
    const nav = re.layout.find((b: any) => b.blockType === 'sectionNavigation')
    if (nav?.links) {
      const before = nav.links.length
      nav.links = nav.links.filter((l: any) => (l.anchor || '').toLowerCase() !== 'lahore' && (l.label || '').toLowerCase() !== 'lahore')
      if (nav.links.length !== before) await save(re, 'real-estate: removed dead Lahore sub-nav link')
    }
  }

  payload.logger.info('Remaining PDF fixes applied:\n - ' + changes.join('\n - '))
  process.exit(0)
}

run()
