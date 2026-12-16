import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const txt = (n: any): string => !n ? '' : typeof n === 'string' ? n : Array.isArray(n) ? n.map(txt).join('') : n.text || (n.root ? txt(n.root) : n.children ? txt(n.children) : '')
const run = async () => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
  for (const b of (res.docs[0] as any).layout ?? []) {
    if (b.blockType === 'clientServices') {
      console.log('body:', JSON.stringify(txt(b.body)))
      console.log('items:')
      ;(b.items ?? []).forEach((it: any, i: number) => console.log(`  [${i}] ${JSON.stringify(it.title)} — ${JSON.stringify(txt(it.body ?? it.description))}`))
    }
  }
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
