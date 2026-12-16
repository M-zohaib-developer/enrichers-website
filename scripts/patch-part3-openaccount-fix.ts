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
  const r = await payload.find({ collection: 'pages', where: { slug: { equals: 'open-account' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
  const p: any = r.docs[0]; const layout = JSON.parse(JSON.stringify(p.layout))
  const ipc = layout.find((b: any) => b.blockType === 'investmentPathCards')
  const relabel: Record<string,string> = {
    'Open PSX Account': 'Open My PSX Account',
    'Open PMEX Account': 'Open My PMEX Account',
    'Talk to an Advisor': 'Get Help From Advisor',
  }
  for (const c of ipc.cards) {
    // The real CTA mechanism is the per-card `buttons` array; relabel it to the PDF wording
    // (URLs untouched — card0 keeps the real PSX portal https://aof.eclear.com.pk/espl).
    for (const btn of (c.buttons || [])) if (relabel[btn.label]) btn.label = relabel[btn.label]
    // Clear the dead actionLabel/url fallback I set earlier (buttons array wins; keep one source of truth).
    c.actionLabel = null; c.url = null
  }
  await payload.update({ collection: 'pages', id: p.id, data: { layout: stripIds(layout), _status: 'published' } as any, ...SKIP })
  console.log('open-account card buttons:')
  ipc.cards.forEach((c:any,i:number)=>console.log(`  card${i} ${c.title}: ${(c.buttons||[]).map((b:any)=>`"${b.label}"->${b.url}`).join(' | ')}  (actionLabel=${c.actionLabel})`))
  process.exit(0)
}
run().catch(e => { console.error(e); process.exit(1) })
