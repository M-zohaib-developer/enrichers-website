import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const run = async () => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection:'pages', limit:200, depth:0, overrideAccess:true, draft:true, pagination:false })
  for (const p of res.docs as any[]) {
    for (const b of (p.layout||[])) {
      if (b.blockType==='consultationQualifier') {
        const hit = JSON.stringify(b).includes('These answers help our team')
        console.log(`${p.slug}: consultationQualifier  subheading=${JSON.stringify(b.subheading)}  ${hit?'<-- HAS TARGET TEXT':''}`)
        for (const [k,v] of Object.entries(b)) if (typeof v==='string' && v.includes('These answers help')) console.log(`     field '${k}': ${JSON.stringify(v)}`)
      }
    }
  }
  process.exit(0)
}
run().catch(e=>{console.error(e);process.exit(1)})
