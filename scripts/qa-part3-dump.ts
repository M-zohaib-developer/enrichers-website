import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const T = (v: any, n = 90) => { const s = typeof v === 'string' ? v : JSON.stringify(v); if (s == null) return ''; return s.length > n ? s.slice(0, n) + '…' : s }
const KEYS = ['eyebrow','heading','headingLineTwo','headingAccent','title','subtitle','subheading','body','description','label','url','heading2','heading1']
const dumpBlock = (b: any, i: number) => {
  console.log(`  [${i}] ${b.blockType}`)
  for (const k of KEYS) if (b[k]) console.log(`       ${k}: ${T(b[k])}`)
  for (const k of ['primary','secondary','tertiary','quaternary','cta','cta1','cta2']) {
    if (b[k]?.label || b[k]?.url) console.log(`       ${k}: "${b[k].label||''}" -> ${b[k].url||''}`)
  }
  // arrays of cards/items/links/tabs
  for (const [k, v] of Object.entries(b)) {
    if (Array.isArray(v) && v.length && typeof v[0] === 'object') {
      console.log(`       ${k}[${v.length}]:`)
      for (const row of v as any[]) {
        const bits: string[] = []
        for (const kk of ['title','label','heading','name','eyebrow','platform','url','href','link','role']) if (row?.[kk]) bits.push(`${kk}=${T(row[kk],40)}`)
        if (row?.link?.url || row?.link?.label) bits.push(`link=${row.link.label||''}->${row.link.url||''}`)
        if (bits.length) console.log(`         - ${bits.join('  ')}`)
      }
    }
  }
}
const run = async () => {
  const payload = await getPayload({ config })
  const slugs = (process.argv.slice(2))
  for (const slug of slugs) {
    const res = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
    const page: any = res.docs[0]
    if (!page) { console.log(`\n##### ${slug}: NOT FOUND`); continue }
    console.log(`\n##### ${slug}  [${page._status}]  "${page.title}"`)
    ;(page.layout||[]).forEach(dumpBlock)
  }
  process.exit(0)
}
run().catch(e=>{console.error(e);process.exit(1)})
