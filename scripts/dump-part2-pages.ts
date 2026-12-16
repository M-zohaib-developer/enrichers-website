import 'dotenv/config'
import fs from 'fs'
import path from 'path'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const SLUGS = ['commodity-brokerage', 'open-account', 'download-metatrader-5-for-your-device', 'e-clear', 'faqs']
const OUT = '/tmp/claude-1000/-home-m-sohail-afzal-Documents-playnow/07dbe6cc-9203-4644-928a-6213ece475df/scratchpad'

const run = async () => {
  const payload = await getPayload({ config })
  for (const slug of SLUGS) {
    const res = await payload.find({
      collection: 'pages', where: { slug: { equals: slug } },
      limit: 1, depth: 0, overrideAccess: true, draft: true,
    })
    const page: any = res.docs[0]
    if (!page) { console.log('MISSING:', slug); continue }
    fs.writeFileSync(path.join(OUT, `part2-${slug.replace(/\//g, '_')}.json`), JSON.stringify(page.layout, null, 2))
    console.log(`\n================= ${slug} (${page.layout.length} blocks) =================`)
    page.layout.forEach((b: any, i: number) => {
      const bits: string[] = [String(i).padStart(2), b.blockType]
      if (b.sectionId) bits.push(`#${b.sectionId}`)
      if (b.eyebrow) bits.push(`eyebrow="${b.eyebrow}"`)
      if (b.heading) bits.push(`heading="${String(b.heading).slice(0, 60)}"`)
      console.log(' ', bits.join(' '))
    })
  }
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
