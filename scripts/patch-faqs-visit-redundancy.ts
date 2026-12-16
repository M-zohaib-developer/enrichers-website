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
  const page = (await payload.find({ collection: 'pages', where: { slug: { equals: 'faqs' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  const cd = page.layout.find((b: any) => b.blockType === 'contactDetails')
  const changes: string[] = []

  // 1. Remove the redundant single "Lahore — head office" card (duplicate of the Visit channel)
  changes.push(`offices: removed ${cd.offices.length} redundant card(s) [${cd.offices.map((o: any) => o.name).join(', ')}]`)
  cd.offices = []

  // 2. Make the "Visit" channel the single consolidated link to the all-offices page
  const visit = cd.channels.find((c: any) => c.label === 'Visit')
  const before = `${visit.description} | ${visit.meta} | ${visit.url}`
  visit.description = 'View all our office locations'
  visit.meta = 'Lahore · Islamabad · UAE'
  visit.url = '/contact-us/#offices'
  changes.push(`Visit card: "${before}" -> "${visit.description} | ${visit.meta} | ${visit.url}"`)

  await payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(page.layout), _status: 'published' } as any, ...SKIP })
  console.log(changes.join('\n'))
  process.exit(0)
}
run()
