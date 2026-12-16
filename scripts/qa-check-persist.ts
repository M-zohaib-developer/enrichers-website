import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const run = async () => {
  const payload = await getPayload({ config })
  for (const draft of [false, true]) {
    const res = await payload.find({ collection: 'pages', where: { slug: { equals: 'download-metatrader-5-for-your-device' } }, limit: 1, depth: 0, overrideAccess: true, draft })
    const page: any = res.docs[0]
    const hero = (page.layout as any[]).find((b)=>b.blockType==='serviceHero')
    console.log(`\n[draft=${draft}] status=${page._status}`)
    for (const k of ['primary','secondary','tertiary','quaternary']) {
      console.log(`  ${k}: label=${JSON.stringify(hero[k]?.label)} url=${JSON.stringify(hero[k]?.url)}`)
    }
  }
  process.exit(0)
}
run().catch(e=>{console.error(e);process.exit(1)})
