/**
 * Group #4 PDF polish:
 *
 *  a) Home "Four steps to get started" — prepend the PDF timeframes to each
 *     step body ("Under 5 minutes. …", "In 24 hours. …", etc.).
 *  b) Home — insert the Lead Magnet readyWhenYouAre block after the steps
 *     ("New to Investing? Start With the Right Knowledge.").
 *  c) /enrichers-team/ teamGrid — remove "Muhammad Nabeel" (PDF: Nabeel Pasha).
 *  d) Unpublish standalone profile pages for Hassan Mehmood and Nabeel per
 *     PDF ("remove … names, images and other remaining details"). Reversible
 *     — set _status='draft' rather than deleting.
 *
 *   NODE_ENV=development npx tsx scripts/patch-home-and-team.ts
 *
 * Idempotent.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const TIMEFRAMES: Record<string, string> = {
  Register: 'Under 5 minutes.',
  Verify: 'In 24 hours.',
  Fund: 'Under 2 minutes.',
  Invest: 'Under 2 minutes.',
}

const LEAD_MAGNET_HEADING = 'New to investing? Start with the right knowledge.'
const LEAD_MAGNET_BODY =
  "Understand the basics before you invest. Download our beginner's guide to explore financial markets, learn about different investment options, understand the risks involved and discover how to take your first steps with confidence."

const REMOVE_NAMES = ['Muhammad Nabeel', 'Nabeel Pasha', 'Hassan Mehmood']
const UNPUBLISH_SLUGS = ['muhammad-nabeel-2', 'muhammad-hasssan']

async function main() {
  const payload = await getPayload({ config })
  const context = { context: { skipRevalidate: true } as any }

  // --- (a) + (b) HOME ---
  const home = await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0 })
  const homeDoc: any = home.docs[0]
  if (homeDoc) {
    const layout = [...(homeDoc.layout as any[])]
    let homeTouched = false

    // (a) timeframes
    const stepsIdx = layout.findIndex((b: any) => b.blockType === 'accountOpeningSteps')
    if (stepsIdx >= 0) {
      const block = { ...layout[stepsIdx] }
      const steps = (block.steps || []).map((s: any) => {
        const tf = TIMEFRAMES[s.title?.trim()]
        if (!tf) return s
        const already = typeof s.body === 'string' && s.body.startsWith(tf)
        if (already) return s
        const trimmed = typeof s.body === 'string' ? s.body.replace(/^Under \d+ (minute|hour)s?\.\s*|^In \d+ hours?\.\s*/i, '') : ''
        return { ...s, body: `${tf} ${trimmed}`.trim() }
      })
      if (JSON.stringify(steps) !== JSON.stringify(block.steps)) {
        block.steps = steps
        layout[stepsIdx] = block
        homeTouched = true
        console.log('home: timeframes added to accountOpeningSteps')
      }
    }

    // (b) lead-magnet insert, after the steps block, idempotent via heading match
    const hasLead = layout.some(
      (b: any) =>
        b.blockType === 'readyWhenYouAre' &&
        typeof b.heading === 'string' &&
        b.heading.toLowerCase().startsWith('new to investing'),
    )
    if (!hasLead) {
      const leadBlock = {
        blockType: 'readyWhenYouAre',
        heading: LEAD_MAGNET_HEADING,
        variant: 'compact',
        body: LEAD_MAGNET_BODY,
        riskNotice: '',
        buttons: [
          { blockType: 'primaryButton', label: "The Beginner's Guide", url: '/open-account/' },
          { blockType: 'secondaryButton', label: 'Talk to an advisor', url: '/contact-us/#consultation' },
        ],
      }
      const insertAt = stepsIdx >= 0 ? stepsIdx + 1 : layout.length
      layout.splice(insertAt, 0, leadBlock as any)
      homeTouched = true
      console.log(`home: inserted lead-magnet block at [${insertAt}]`)
    }

    if (homeTouched) {
      await payload.update({ collection: 'pages', id: homeDoc.id, data: { layout } as any, ...context })
    } else {
      console.log('home: no change')
    }
  }

  // --- (c) team grid removal ---
  const team = await payload.find({ collection: 'pages', where: { slug: { equals: 'enrichers-team' } }, limit: 1, depth: 0 })
  const teamDoc: any = team.docs[0]
  if (teamDoc) {
    const layout = [...(teamDoc.layout as any[])]
    const gridIdx = layout.findIndex((b: any) => b.blockType === 'teamGrid')
    if (gridIdx >= 0) {
      const grid = { ...layout[gridIdx] }
      const before = (grid.members || []).length
      grid.members = (grid.members || []).filter((m: any) => !REMOVE_NAMES.some((n) => m?.name?.toLowerCase().includes(n.toLowerCase())))
      const after = grid.members.length
      if (before !== after) {
        layout[gridIdx] = grid
        await payload.update({ collection: 'pages', id: teamDoc.id, data: { layout } as any, ...context })
        console.log(`team: removed ${before - after} member(s) from /enrichers-team/`)
      } else {
        console.log('team: no matching members to remove')
      }
    }
  }

  // --- (d) unpublish profile pages ---
  for (const slug of UNPUBLISH_SLUGS) {
    const r = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 0 })
    const d: any = r.docs[0]
    if (!d) {
      console.log(`unpublish: /${slug}/ not found`)
      continue
    }
    if (d._status !== 'published') {
      console.log(`unpublish: /${slug}/ already not published`)
      continue
    }
    await payload.update({ collection: 'pages', id: d.id, data: { _status: 'draft' } as any, ...context })
    console.log(`unpublish: /${slug}/ -> draft`)
  }

  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
