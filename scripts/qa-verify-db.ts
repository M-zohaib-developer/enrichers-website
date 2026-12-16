import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const run = async () => {
  const payload = await getPayload({ config })
  const g = async (s:string,d:boolean)=> (await payload.find({collection:'pages',where:{slug:{equals:s}},limit:1,depth:0,overrideAccess:true,draft:d})).docs[0] as any
  for (const draft of [false,true]) {
    const oa = await g('open-account',draft)
    const ipc = oa.layout.find((b:any)=>b.blockType==='investmentPathCards')
    console.log(`\n[open-account draft=${draft}]`)
    ipc.cards.forEach((c:any,i:number)=>console.log(`  card${i} title=${JSON.stringify(c.title)} actionLabel=${JSON.stringify(c.actionLabel)} url=${JSON.stringify(c.url)} buttons=${JSON.stringify(c.buttons)}`))
  }
  const sp = await g('strategicpartner',false)
  const gbe = sp.layout.find((b:any)=>b.blockType==='groupBusinessExplorer')
  console.log('\n[strategicpartner published] item0 buttons:', JSON.stringify(gbe.items[0].buttons), 'url=', gbe.items[0].url)
  console.log('item1 buttons url:', JSON.stringify(gbe.items[1]?.buttons?.map((b:any)=>b.url)))
  process.exit(0)
}
run().catch(e=>{console.error(e);process.exit(1)})
