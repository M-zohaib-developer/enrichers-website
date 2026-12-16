import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') { const o: any = {}; for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val); return o }
  return v
}

// Explicit Google Maps pin URLs, matched by office name (idempotent).
// Leave an entry empty ('') to keep mapUrl blank — the component then
// auto-generates a Google Maps link from the office address, so the address
// stays the single source of truth. Paste a real pin URL here once the client
// provides one, then re-run to apply it.
const MAP_URLS: Record<string, string> = {
  'Head Office — Lahore': '',
  'Islamabad Office': '',
  'UAE Office': '',
}

const run = async () => {
  const payload = await getPayload({ config })
  const page = (await payload.find({ collection: 'pages', where: { slug: { equals: 'contact-us' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  const cd = page.layout.find((b: any) => b.blockType === 'contactDetails')
  if (!cd) { console.error('contactDetails block not found'); process.exit(1) }

  const changes: string[] = []
  for (const office of cd.offices ?? []) {
    const desired = MAP_URLS[office.name] ?? '' // unknown office → leave blank (auto-generate)
    const current = office.mapUrl ?? ''
    if (current === desired) continue
    office.mapUrl = desired || undefined
    changes.push(`${office.name}: "${current || '(empty)'}" -> "${desired || '(empty, auto-generate)'}"`)
  }

  if (!changes.length) { console.log('No changes — already aligned.'); process.exit(0) }

  await payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(page.layout), _status: 'published' } as any, ...SKIP })
  console.log(changes.join('\n'))
  process.exit(0)
}
run()
