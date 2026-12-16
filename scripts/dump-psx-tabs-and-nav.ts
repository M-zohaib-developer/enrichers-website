import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const run = async () => {
  const payload = await getPayload({ config })

  // Canonical PSX Normal/Sahulat items from the Part-1 stock-broking page.
  const psx = (await payload.find({ collection: 'pages', where: { slug: { equals: 'stock-broking' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  const rc = (psx?.layout || []).find((b: any) => b.blockType === 'requirementsChecklist')
  console.log('=== stock-broking requirementsChecklist ===')
  console.log('displayAs:', rc?.displayAs)
  ;(rc?.groups || []).forEach((g: any) => {
    console.log(`\n[${g.title}]`)
    ;(g.items || []).forEach((it: any) => console.log('  -', it.label))
  })

  // Header nav
  const header = (await payload.findGlobal({ slug: 'header', overrideAccess: true })) as any
  console.log('\n\n=== HEADER navItems ===')
  ;(header.navItems || []).forEach((n: any, i: number) => {
    console.log(i, n.label, n.href ? `(${n.href})` : '')
    ;(n.groups || []).forEach((g: any) => {
      console.log('    group:', g.label || '(no label)')
      ;(g.links || []).forEach((l: any) => console.log('       -', l.label, `-> ${l.href}`))
    })
    if (n.feature) console.log('    feature:', n.feature.label || '', n.feature.href || '')
  })
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
