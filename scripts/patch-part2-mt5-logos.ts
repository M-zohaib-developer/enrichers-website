/**
 * Part 2 — set platform-logo icons on the MT5 hero CTAs. The download-card
 * buttons derive their logo from the platform name automatically (no content
 * change). Requires the serviceHero button `icon` schema field. Run with
 * NODE_ENV=development so Payload's dev push adds the additive columns locally.
 *
 *   NODE_ENV=development npx tsx scripts/patch-part2-mt5-logos.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') {
    const o: any = {}
    for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val)
    return o
  }
  return v
}

const run = async () => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'pages', where: { slug: { equals: 'download-metatrader-5-for-your-device' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
  const page: any = res.docs[0]
  if (!page) throw new Error('MT5 page not found')
  const layout: any[] = JSON.parse(JSON.stringify(page.layout))

  const hero = layout.find((b) => b.blockType === 'serviceHero')
  if (!hero) throw new Error('serviceHero not found')
  // Match each CTA to its platform by its existing label/url.
  const pick = (btn: any): string => {
    const t = `${btn?.label || ''} ${btn?.url || ''}`.toLowerCase()
    if (/windows|\.exe/.test(t)) return 'windows'
    if (/google ?play|play\.google/.test(t)) return 'googlePlay'
    if (/app ?store|apps\.apple|ios|iphone|ipad|mac/.test(t)) return 'appStore'
    return 'none'
  }
  for (const key of ['primary', 'secondary', 'tertiary', 'quaternary']) {
    if (hero[key]?.label) hero[key].icon = pick(hero[key])
  }

  await payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(layout), _status: 'published' } as any, ...SKIP })
  console.log('MT5 hero CTA icons:', ['primary', 'secondary', 'tertiary', 'quaternary'].map((k) => `${hero[k]?.label || '—'}=${hero[k]?.icon || 'none'}`).join(' | '))
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
