import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const run = async () => {
  const payload = await getPayload({ config })
  const find = async (slug: string) => (await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any

  const oa = await find('open-account')
  const ipc = oa.layout.find((b:any)=>b.blockType==='investmentPathCards')
  console.log('### open-account investmentPathCards')
  console.log('block cardActionLabel:', JSON.stringify(ipc.cardActionLabel))
  ipc.cards.forEach((c:any,i:number)=>console.log(`  card[${i}] eyebrow=${JSON.stringify(c.eyebrow)} title=${JSON.stringify(c.title)}\n     body=${JSON.stringify(c.body)}\n     supportingLabel=${JSON.stringify(c.supportingLabel)} actionLabel=${JSON.stringify(c.actionLabel)} url=${JSON.stringify(c.url)}`))

  const ab = await find('about-us')
  const fs = ab.layout.find((b:any)=>b.blockType==='founderStatement')
  console.log('\n### about-us founderStatement')
  console.log('  quote:', JSON.stringify(fs.quote))
  console.log('  body:', JSON.stringify(fs.body))
  console.log('  authorName:', JSON.stringify(fs.authorName), 'authorRole:', JSON.stringify(fs.authorRole))
  const bg = ab.layout.find((b:any)=>b.blockType==='benefitsGrid')
  console.log('\n### about-us benefitsGrid (Core Values) items')
  bg.items.forEach((it:any,i:number)=>console.log(`  [${i}] ${it.title}: ${JSON.stringify(it.body)}`))

  const li = await find('latest-insight')
  const rl = li.layout.find((b:any)=>b.blockType==='researchLibrary')
  const cats = Array.from(new Set((rl.notes||[]).map((n:any)=>n.category)))
  console.log('\n### latest-insight researchLibrary distinct categories:')
  cats.forEach((c:any)=>console.log('  -', JSON.stringify(c), '  count=', rl.notes.filter((n:any)=>n.category===c).length))

  const vg = await find('video-gallery')
  const v = vg.layout.find((b:any)=>b.blockType==='videoGallery')
  console.log('\n### video-gallery videoGallery')
  console.log('  heading:', JSON.stringify(v.heading))
  console.log('  body:', JSON.stringify(v.body))
  console.log('  channelName:', JSON.stringify(v.channelName), 'channelUrl:', JSON.stringify(v.channelUrl))
  console.log('  channelLogo (id):', JSON.stringify(v.channelLogo), 'channelStats:', JSON.stringify(v.channelStats))
  process.exit(0)
}
run().catch(e=>{console.error(e);process.exit(1)})
