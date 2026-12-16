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
  const page = (await payload.find({ collection: 'pages', where: { slug: { equals: 'strategicpartner' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  const gbe = page.layout.find((b: any) => b.blockType === 'groupBusinessExplorer')
  const changes: string[] = []
  for (const it of gbe.items) {
    it.buttons = [
      { blockType: 'primaryButton', label: 'Explore this business', url: it.url },
      { blockType: 'secondaryButton', label: 'Book a consultation', url: '/contact-us/#consultation' },
    ]
    changes.push(`${it.title}  ->  Explore this business = ${it.url}`)
  }
  await payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(page.layout), _status: 'published' } as any, ...SKIP })
  console.log('Per-item Explore links set:\n' + changes.join('\n'))
  process.exit(0)
}
run()
