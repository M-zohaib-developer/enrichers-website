import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const run = async () => {
  const payload = await getPayload({ config })
  for (const slug of ['download-metatrader-5-for-your-device','open-account','commodity-brokerage','faqs']) {
    const res = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
    const page: any = res.docs[0]
    if (!page) { console.log(`\n### ${slug}: NOT FOUND`); continue }
    console.log(`\n### ${slug} (status=${page._status})`)
    for (const b of page.layout as any[]) {
      if (b.blockType === 'serviceHero') {
        for (const k of ['primary','secondary','tertiary','quaternary']) {
          if (b[k]?.label) console.log(`  hero.${k}: label="${b[k].label}" url="${b[k].url}" icon="${b[k].icon||'none'}"`)
        }
      }
      if (b.blockType === 'platformDownloads') {
        for (const p of (b.platforms||[])) {
          console.log(`  download card: platform="${p.platform}" title="${p.title}"`)
          for (const btn of (p.buttons||[])) console.log(`      btn: label="${btn.label}" url="${btn.url}"`)
        }
      }
      if (b.blockType === 'requirementsChecklist') {
        console.log(`  requirementsChecklist displayAs=${b.displayAs} groups=${(b.groups||[]).length}`)
        for (const g of (b.groups||[])) console.log(`      tab: "${g.title}" items=${(g.items||[]).length}`)
      }
      if (b.blockType === 'knowledgeHero' && b.cta) {
        console.log(`  knowledgeHero.cta: label="${b.cta.label}" url="${b.cta.url}" wa=${b.cta.showWhatsAppIcon}`)
      }
    }
  }
  process.exit(0)
}
run().catch(e=>{console.error(e);process.exit(1)})
