import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const run = async () => {
  const payload = await getPayload({ config })
  const header: any = await payload.findGlobal({ slug: 'header', overrideAccess: true })
  for (const item of header.navItems ?? []) {
    console.log(`\n• ${item.label}`)
    console.log('  groups raw:', JSON.stringify(item.groups))
  }
  const res = await payload.find({ collection: 'pages', where: { slug: { equals: 'stock-broking' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
  const hero: any = (res.docs[0] as any).layout.find((b: any) => b.blockType === 'serviceHero')
  console.log('\nPSX hero CTAs:')
  for (const k of ['primary','secondary','tertiary','quaternary']) console.log(`  ${k}:`, JSON.stringify(hero[k]))
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
