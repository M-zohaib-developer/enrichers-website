import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const txt = (node: any): string => {
  if (!node) return ''
  if (node.text) return node.text
  if (Array.isArray(node.children)) return node.children.map(txt).join('')
  return ''
}
const dumpRich = (body: any) => {
  const root = body?.root
  if (!root) return
  for (const n of root.children ?? []) {
    console.log(`    <${n.type}${n.tag ? ' '+n.tag : ''}> ${txt(n).slice(0,120)}`)
  }
}

async function main() {
  const payload = await getPayload({ config })
  const get = async (slug: string) => (await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any

  const vm = await get('vision-mission')
  console.log('=== vision-mission richTextBlocks ===')
  vm.layout.filter((b: any) => b.blockType === 'richTextBlock').forEach((b: any) => {
    console.log(`\n[richTextBlock] sectionId=${b.sectionId} eyebrow=${JSON.stringify(b.eyebrow)} heading=${JSON.stringify(b.heading)} bg=${b.background} accentBar=${b.showAccentBar}`)
    dumpRich(b.body)
    if (b.button?.label) console.log(`    button: ${b.button.label} -> ${b.button.url}`)
  })

  const about = await get('about-us')
  const ps = about.layout.find((b: any) => b.blockType === 'processSteps')
  console.log('\n=== about-us processSteps (Vision & mission) ===')
  console.log(`eyebrow=${JSON.stringify(ps.eyebrow)} heading=${JSON.stringify(ps.heading)} intro=${JSON.stringify(ps.intro)} layoutVariant=${ps.layoutVariant}`)
  ;(ps.steps ?? []).forEach((s: any, i: number) => console.log(`  step ${i}: ${JSON.stringify(s.title)} — ${JSON.stringify((s.body||'').slice(0,100))}`))

  const bg = about.layout.find((b: any) => b.blockType === 'benefitsGrid')
  console.log('\n=== about-us benefitsGrid (Core values) ===')
  console.log(`heading=${JSON.stringify(bg.heading)}`)
  ;(bg.items ?? bg.benefits ?? []).forEach((s: any, i: number) => console.log(`  item ${i}: ${JSON.stringify(s.title)} — ${JSON.stringify((s.body||s.description||'').slice(0,80))}`))
  process.exit(0)
}
main()
