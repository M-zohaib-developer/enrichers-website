import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const txt = (n: any): string => !n ? '' : typeof n === 'string' ? n : Array.isArray(n) ? n.map(txt).join('') : n.text || (n.root ? txt(n.root) : n.children ? txt(n.children) : '')
const J = (v: any) => JSON.stringify(v)
const run = async () => {
  const payload = await getPayload({ config })
  const header: any = await payload.findGlobal({ slug: 'header', overrideAccess: true })
  console.log('===== NAV (with groups/feature) =====')
  for (const item of header.navItems ?? []) {
    console.log(`\n• ${item.label}  href=${J(item.href)}`)
    for (const g of item.groups ?? []) {
      console.log(`   group: ${J(g.label)}`)
      for (const l of g.links ?? []) console.log(`      - ${l.label}  -> ${l.href ?? l.url}`)
    }
    if (item.feature) console.log('   feature:', J(item.feature.label ?? item.feature))
  }

  const res = await payload.find({ collection: 'pages', where: { slug: { equals: 'stock-broking' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
  const psx: any = res.docs[0]
  console.log('\n===== PSX serviceHero + tab bodies =====')
  for (const b of psx.layout ?? []) {
    if (b.blockType === 'serviceHero') {
      console.log('serviceHero keys:', Object.keys(b).join(', '))
      console.log('  buttons:', J(b.buttons))
      console.log('  ctas:', J(b.ctas))
      console.log('  actions:', J(b.actions))
      console.log('  primaryCta:', J(b.primaryCta), 'secondaryCta:', J(b.secondaryCta))
      console.log('  badges/trust:', J(b.badges ?? b.trustMarkers ?? b.pills))
    }
    if (b.blockType === 'tabbedContent') {
      ;(b.tabs ?? []).forEach((t: any, i: number) => console.log(`  tab[${i}] ${J(t.label ?? t.title)} :: ${txt(t.body ?? t.content ?? t.description).slice(0,160)}`))
    }
    if (b.blockType === 'consultationQualifier') {
      console.log('consultationQualifier keys:', Object.keys(b).join(', '))
      console.log('  subheading:', J(b.subheading))
      console.log('  formNote/footnote:', J(b.formNote ?? b.footnote ?? b.formSubtext ?? b.note))
    }
  }
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
