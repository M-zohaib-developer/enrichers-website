import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@/payload.config'

async function dump(payload: any, slug: string) {
  const res = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    depth: 0,
    limit: 1,
    draft: false,
    overrideAccess: true,
  })
  const doc = res.docs[0] as any
  if (!doc) { console.log(`\n=== ${slug} MISSING ===`); return }
  console.log(`\n=== ${slug} (id=${doc.id}) ===`)
  for (const b of doc.layout ?? []) {
    console.log(`\n-- blockType: ${b.blockType}`)
    const keys = ['eyebrow','heading','subheading','body','intro','formIntro','title']
    for (const k of keys) if (b[k] != null) console.log(`  ${k}: ${JSON.stringify(b[k]).slice(0,300)}`)
    if (b.primary) console.log(`  primary: label=${JSON.stringify(b.primary.label)} url=${JSON.stringify(b.primary.url)}`)
    if (b.secondary) console.log(`  secondary: label=${JSON.stringify(b.secondary.label)} url=${JSON.stringify(b.secondary.url)}`)
    if (b.buttons) for (const [i,btn] of b.buttons.entries()) console.log(`  buttons[${i}]: label=${JSON.stringify(btn.label)} url=${JSON.stringify(btn.url)}`)
    if (b.tabs) for (const [i,t] of b.tabs.entries()) console.log(`  tabs[${i}]: label=${JSON.stringify(t.label)} heading=${JSON.stringify(t.heading)} body=${JSON.stringify((t.body||'').slice(0,200))}`)
    if (b.steps) for (const [i,s] of b.steps.entries()) console.log(`  steps[${i}]: title=${JSON.stringify(s.title)} body=${JSON.stringify((s.body||'').slice(0,160))}`)
    if (b.groups) for (const [i,g] of b.groups.entries()) {
      console.log(`  groups[${i}].title=${JSON.stringify(g.title)}`)
      for (const [j,it] of (g.items||[]).entries()) console.log(`    items[${j}]=${JSON.stringify(it.label)}`)
    }
    if (b.items && !b.groups) for (const [i,it] of b.items.entries()) console.log(`  items[${i}]: title=${JSON.stringify(it.title)} body=${JSON.stringify((it.body||'').slice(0,200))}`)
    if (b.cards) for (const [i,c] of b.cards.entries()) {
      console.log(`  cards[${i}]: title=${JSON.stringify(c.title)} body=${JSON.stringify((c.body||'').slice(0,200))}`)
      if (c.buttons) for (const [j,btn] of c.buttons.entries()) console.log(`    buttons[${j}]: label=${JSON.stringify(btn.label)} url=${JSON.stringify(btn.url)}`)
    }
    if (b.highlights) for (const [i,h] of b.highlights.entries()) console.log(`  highlights[${i}]=${JSON.stringify(h.label)}`)
    if (b.notes) {
      const cats = new Set(b.notes.map((n: any) => n.category))
      console.log(`  notes.categories=${JSON.stringify(Array.from(cats))}`)
    }
    if (b.leaders) console.log(`  leaders=${JSON.stringify(b.leaders.map((l:any)=>l.name))}`)
    if (b.members) console.log(`  members=${JSON.stringify(b.members.map((m:any)=>m.name))}`)
  }
}

async function main() {
  const payload = await getPayload({ config })
  const slugs = ['home','stock-broking','commodity-brokerage','open-account','download-metatrader-5-for-your-device','faqs','about-us','latest-insight','strategicpartner','enrichers-team','careers','video-gallery']
  for (const s of slugs) await dump(payload, s)
  process.exit(0)
}
main().catch(e => { console.error(e); process.exit(1) })
