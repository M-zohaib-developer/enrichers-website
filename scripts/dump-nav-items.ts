import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const run = async () => {
  const payload = await getPayload({ config })
  const header = (await payload.findGlobal({ slug: 'header', overrideAccess: true })) as any
  ;(header.navItems || []).forEach((n: any) => {
    console.log('#', n.label)
    ;(n.groups || []).forEach((g: any) => {
      console.log('  group:', g.heading || '(no heading)')
      ;(g.items || []).forEach((l: any) => console.log('     -', l.label, '->', l.href))
    })
  })
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
