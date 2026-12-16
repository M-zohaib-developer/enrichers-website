import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

async function main() {
  const payload = await getPayload({ config })
  for (const slug of ['about-us', 'latest-insight', 'vision-mission']) {
    const res = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
    const page = res.docs[0] as any
    if (!page) { console.log(`\n### ${slug}: NOT FOUND`); continue }
    const layout = (page.layout ?? []) as any[]
    console.log(`\n### ${slug} (id=${page.id}, ${layout.length} blocks)`)
    layout.forEach((b, i) => {
      const label = b.heading || b.eyebrow || b.title || ''
      console.log(`  [${i}] ${b.blockType}  ${JSON.stringify(label).slice(0,70)}`)
    })
  }
  process.exit(0)
}
main()
