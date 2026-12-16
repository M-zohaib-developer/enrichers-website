import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const run = async () => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection:'pages', limit:200, depth:0, overrideAccess:true, draft:true, pagination:false })
  const map: Record<string,string[]> = { articleList:[], teamGrid:[], processSteps:[] }
  for (const p of res.docs as any[]) for (const b of (p.layout||[])) if (map[b.blockType]) map[b.blockType].push(p.slug)
  for (const k of Object.keys(map)) console.log(`${k}: ${map[k].join(', ')}`)
  process.exit(0)
}
run().catch(e=>{console.error(e);process.exit(1)})
