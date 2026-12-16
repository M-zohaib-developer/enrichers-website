import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') { const o: any = {}; for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val); return o }
  return v
}
const SLUG = 'blogs/business-leadership'
const SENTINEL = 'EDITCHECK — Begin Your Journey'
const DEFAULT = 'Ready to Begin Your Investment Journey?'
async function main() {
  const mode = process.argv[2] // 'set' | 'revert'
  const payload = await getPayload({ config })
  const page = (await payload.find({ collection: 'pages', where: { slug: { equals: SLUG } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  const ad = page.layout.find((b: any) => b.blockType === 'articleDetail')
  const before = { status: page._status, related: (ad.related||[]).length, hasBody: !!ad.body, metaTitle: page.meta?.title, closing: ad.closingCta?.heading }
  ad.closingCta = { ...(ad.closingCta||{}), heading: mode === 'revert' ? DEFAULT : SENTINEL }
  await payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(page.layout), _status: 'published' } as any, ...SKIP })
  const after = (await payload.find({ collection: 'pages', where: { slug: { equals: SLUG } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  const ad2 = after.layout.find((b: any) => b.blockType === 'articleDetail')
  console.log('mode:', mode)
  console.log('BEFORE:', JSON.stringify(before))
  console.log('AFTER :', JSON.stringify({ status: after._status, related: (ad2.related||[]).length, hasBody: !!ad2.body, metaTitle: after.meta?.title, closing: ad2.closingCta?.heading }))
  process.exit(0)
}
main()
