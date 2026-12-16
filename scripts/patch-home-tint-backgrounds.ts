import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

// Colours mockup: paint four Home bands in the light-blue tint. Sets
// background: 'tint' on the home layout blocks below (matched by index AND
// expected blockType so a reorder can never tint the wrong block). Idempotent,
// depth 0, publishes. Touches no other block or field.
const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') { const o: any = {}; for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val); return o }
  return v
}
const TARGETS = [
  { index: 7, blockType: 'licensingCredentials' },
  { index: 11, blockType: 'consultationQualifier' },
  { index: 13, blockType: 'skarduHotelFeature' },
  { index: 14, blockType: 'accountFaq' },
]

const run = async () => {
  const payload = await getPayload({ config })
  const page = (await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  const layout = (page.layout ?? []) as any[]

  let changed = false
  for (const t of TARGETS) {
    const block = layout[t.index]
    if (!block || block.blockType !== t.blockType) {
      console.error(`layout[${t.index}] is not ${t.blockType} (found ${block?.blockType ?? 'nothing'}) — aborting, no changes written`)
      process.exit(1)
    }
    if (block.background === 'tint') { console.log(`= [${t.index}] ${t.blockType} already tint — skip`); continue }
    console.log(`~ [${t.index}] ${t.blockType} background ${block.background ?? '(default)'} -> tint`)
    block.background = 'tint'
    changed = true
  }

  if (!changed) { console.log('No changes — all four bands already tint.'); process.exit(0) }
  await payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(page.layout), _status: 'published' } as any, ...SKIP })
  console.log('Published home.')
  process.exit(0)
}
run()
