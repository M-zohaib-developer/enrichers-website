import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') { const o: any = {}; for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val); return o }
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
  const t = hero.tertiary, q = hero.quaternary
  const dup = t?.label && q?.label && (q.url || '').trim() === (t.url || '').trim()
  if (dup) {
    // Clear the quaternary button; blank label/url hides it (schema: "leave label/url blank to hide").
    hero.quaternary = { label: '', url: '', variant: q?.variant || 'primary', icon: 'none' }
    await payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(layout), _status: 'published' } as any, ...SKIP })
    console.log(`Removed duplicate quaternary button (was "${q.label}" -> ${q.url}).`)
  } else {
    console.log('No duplicate found; nothing changed. tertiary=', t?.url, 'quaternary=', q?.url)
  }
  // report remaining hero CTAs
  for (const k of ['primary','secondary','tertiary','quaternary']) {
    if (hero[k]?.label) console.log(`  hero.${k}: "${hero[k].label}" -> ${hero[k].url} [${hero[k].icon||'none'}]`)
  }
  process.exit(0)
}
run().catch(e=>{console.error(e);process.exit(1)})
