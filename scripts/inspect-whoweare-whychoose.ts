import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const txt = (node: any): string => {
  if (!node) return ''
  if (typeof node === 'string') return node
  if (Array.isArray(node)) return node.map(txt).join('')
  if (node.text) return node.text
  if (node.root) return txt(node.root)
  if (node.children) return txt(node.children)
  return ''
}

const run = async () => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
  const home: any = res.docs[0]
  for (const b of home.layout ?? []) {
    if (b.blockType === 'richTextBlock' && b.sectionId === 'who-we-are') {
      console.log('=== WHO WE ARE (richTextBlock / who-we-are) ===')
      console.log('eyebrow:', JSON.stringify(b.eyebrow))
      console.log('heading:', JSON.stringify(b.heading))
      console.log('body text:', JSON.stringify(txt(b.body ?? b.content ?? b.richText)))
      console.log('FULL KEYS:', Object.keys(b).join(', '))
    }
    if (b.blockType === 'clientServices') {
      console.log('\n=== WHY CHOOSE (clientServices) ===')
      console.log('eyebrow:', JSON.stringify(b.eyebrow))
      console.log('heading:', JSON.stringify(b.heading))
      console.log('intro:', JSON.stringify(b.intro))
      console.log('FULL KEYS:', Object.keys(b).join(', '))
    }
  }
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
