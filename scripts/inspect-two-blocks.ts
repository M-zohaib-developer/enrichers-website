import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const run = async () => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
  const layout: any[] = (res.docs[0] as any).layout
  for (const b of layout) {
    if (b.blockType === 'groupBusinessExplorer') {
      console.log('===== groupBusinessExplorer FULL =====')
      console.log(JSON.stringify(b, null, 2))
    }
    if (b.blockType === 'accountOpeningSteps') {
      console.log('\n===== accountOpeningSteps FULL =====')
      console.log(JSON.stringify(b, null, 2))
    }
  }
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
