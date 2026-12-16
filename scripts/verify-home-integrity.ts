import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const run = async () => {
  const payload = await getPayload({ config })
  const res = await payload.find({
    collection: 'pages',
    where: { slug: { equals: 'home' } },
    limit: 1, depth: 0, overrideAccess: true, draft: true,
  })
  const home: any = res.docs[0]
  console.log('home _status:', home._status, '| updatedAt:', home.updatedAt)
  console.log('block count:', home.layout.length)
  console.log('\n--- layout order ---')
  home.layout.forEach((b: any, i: number) =>
    console.log(String(i).padStart(2), b.blockType, b.sectionId ? `(${b.sectionId})` : '', b.heading ? `· ${String(b.heading).slice(0, 48)}` : ''))

  const exp = home.layout.find((b: any) => b.blockType === 'groupBusinessExplorer')
  if (exp) {
    console.log('\n--- Our Businesses verticals ---')
    exp.items.forEach((it: any, i: number) => console.log(' ', i, it.label || it.title))
    const fb = exp.items.find((it: any) => /financial brokerage/i.test(it.title || it.label || ''))
    if (fb) {
      console.log('\n--- Financial Brokerage block (live copy) ---')
      console.log('label :', fb.label)
      console.log('eyebrow:', fb.eyebrow)
      console.log('title :', fb.title)
      console.log('quote :', fb.quote)
      console.log('body  :', fb.body)
      console.log('tags  :', fb.tags)
      console.log('url   :', fb.url, '| icon:', fb.icon, '| image:', fb.image)
      console.log('buttons:', JSON.stringify((fb.buttons || []).map((x: any) => ({ label: x.label, url: x.url }))))
    }
  }
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
