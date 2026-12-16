import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const run = async () => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'pages', limit: 200, depth: 0, overrideAccess: true, draft: true, pagination: false })
  console.log(`total pages: ${res.docs.length}`)
  for (const p of (res.docs as any[]).sort((a,b)=>String(a.slug).localeCompare(b.slug))) {
    const blocks = (p.layout||[]).map((b:any)=>b.blockType).join(', ')
    console.log(`\n• ${p.slug}  [${p._status}]  "${p.title}"`)
    console.log(`    blocks: ${blocks}`)
  }
  process.exit(0)
}
run().catch(e=>{console.error(e);process.exit(1)})
