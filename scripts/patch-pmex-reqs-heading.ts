import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') { const o: any = {}; for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val); return o }
  return v
}

const run = async () => {
  const payload = await getPayload({ config })
  const page = (await payload.find({ collection: 'pages', where: { slug: { equals: 'commodity-brokerage' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  const rc = page.layout.find((b: any) => b.blockType === 'requirementsChecklist')
  const before = rc.heading
  rc.heading = 'Documents to open a PMEX account'
  await payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(page.layout), _status: 'published' } as any, ...SKIP })
  console.log(`heading: "${before}" -> "${rc.heading}"`)
  console.log('tabs:', rc.groups.map((g: any) => `${g.title} (${g.items.length} items)`).join(' | '))
  process.exit(0)
}
run()
