/**
 * Patch v2 — fixes verifier findings on the website-audit patch:
 *   1) video-gallery.readyWhenYouAre — PDF p.22 heading/body/CTAs
 *   2) about-us.teamGrid — remove "Muhammad Hassan Mehmood" (and Nabeel Pasha if present)
 *      from both leaders and members arrays.
 *
 * Fix #1 from the verifier (tabbedContent tab heading) is a schema finding only:
 * the schema has `label`, not `heading`, and the stock-broking labels already
 * match ("Stock Market", "IPO Subscriptions", "Portfolio Management"), so no DB
 * write is needed.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@/payload.config'

type Patch = (b: any) => void

async function patchPage(payload: any, slug: string, patches: Record<string, Patch>) {
  const res = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    depth: 0,
    limit: 1,
    draft: false,
    overrideAccess: true,
  })
  const doc = res.docs[0] as any
  if (!doc) { console.log(`SKIP ${slug} — page missing`); return }
  const layout = (doc.layout as any[]).map((b) => {
    const p = patches[b.blockType]
    if (p) { try { p(b) } catch (e) { console.error(`  patch error on ${b.blockType}:`, e) } }
    return b
  })
  await payload.update({
    collection: 'pages',
    id: doc.id,
    data: { layout } as any,
    overrideAccess: true,
    context: { skipRevalidate: true } as any,
  })
  console.log(`OK ${slug}`)
}

const REMOVE_NAMES = new Set(['Muhammad Hassan Mehmood', 'Nabeel Pasha'])

async function main() {
  const payload = await getPayload({ config })

  await patchPage(payload, 'video-gallery', {
    readyWhenYouAre: (b) => {
      b.heading = 'Take the Next Step Towards Investing.'
      b.body =
        'Open a PSX or PMEX trading account online, or connect with our team for guidance through the account opening process.'
      const btns = b.buttons ?? []
      if (btns[0]) { btns[0].label = 'Open an Account'; btns[0].url = '/open-account/' }
      if (btns[1]) { btns[1].label = 'Speak to Our Team'; btns[1].url = '/contact-us/#consultation' }
    },
  })

  await patchPage(payload, 'about-us', {
    teamGrid: (b) => {
      const before = (b.leaders ?? []).map((l: any) => l.name)
      b.leaders = (b.leaders ?? []).filter((l: any) => !REMOVE_NAMES.has(l?.name))
      b.members = (b.members ?? []).filter((m: any) => !REMOVE_NAMES.has(m?.name))
      const after = b.leaders.map((l: any) => l.name)
      console.log(`  about-us teamGrid leaders: ${JSON.stringify(before)} -> ${JSON.stringify(after)}`)
    },
  })

  console.log('\nDone.')
  process.exit(0)
}

main().catch((e) => { console.error(e); process.exit(1) })
