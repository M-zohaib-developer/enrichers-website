import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const run = async () => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({ collection: 'media', limit: 500, depth: 0, overrideAccess: true })
  const hits = (docs as any[]).filter(m => /logo|icon|brand|enrich|mark/i.test(`${m.filename} ${m.alt}`))
  console.log(`media matching logo/icon/brand (${hits.length}):`)
  for (const m of hits) console.log(`  id=${m.id}  ${m.filename}  (${m.width}x${m.height})  alt="${m.alt}"`)
  process.exit(0)
}
run()
