import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const run = async () => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'pages', limit: 200, depth: 0, overrideAccess: true, draft: true,
    sort: 'slug',
  })
  console.log(`TOTAL PAGES: ${docs.length}\n`)
  for (const p of docs as any[]) {
    const blocks = Array.isArray(p.layout) ? p.layout.map((b: any) => b.blockType + (b.sectionId ? `#${b.sectionId}` : '')) : []
    console.log(`▶ ${p.slug}   [${p._status}]   title="${p.title}"`)
    console.log(`   blocks: ${blocks.join(' | ') || '(none)'}`)
  }
  process.exit(0)
}
run()
