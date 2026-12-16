import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const txt = (n: any): string => !n ? '' : typeof n === 'string' ? n : Array.isArray(n) ? n.map(txt).join('') : n.text || (n.root ? txt(n.root) : n.children ? txt(n.children) : '')
const J = (v: any) => JSON.stringify(v)

const run = async () => {
  const payload = await getPayload({ config })

  /* ---------- HEADER ---------- */
  const header: any = await payload.findGlobal({ slug: 'header', overrideAccess: true })
  console.log('############## HEADER ##############')
  console.log('riskNotice.enabled:', J(header.riskNotice?.enabled))
  console.log('ctaButton:', J(header.ctaButton))
  console.log('loginCta:', J(header.loginCta))
  console.log('NAV ITEMS:')
  for (const item of header.navItems ?? []) {
    const l = item.link ?? item
    console.log(`  • ${l.label ?? item.label}  (type=${item.type ?? 'link'})`)
    const subs = item.dropdown ?? item.children ?? item.subItems ?? item.links ?? []
    for (const s of subs) {
      const sl = s.link ?? s
      console.log(`      - ${sl.label ?? s.label}  -> ${sl.url ?? sl.reference ?? ''}`)
    }
  }
  console.log('NAV RAW KEYS:', Object.keys(header.navItems?.[0] ?? {}).join(', '))

  /* ---------- FOOTER ---------- */
  const footer: any = await payload.findGlobal({ slug: 'footer', overrideAccess: true })
  console.log('\n############## FOOTER ##############')
  for (const p of footer.legalParagraphs ?? []) console.log('  §', J(p.lead), '::', (p.body ?? '').slice(0, 120))

  /* ---------- helper to dump a page ---------- */
  const dumpPage = async (slug: string) => {
    const res = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
    const page: any = res.docs[0]
    console.log(`\n############## PAGE /${slug}  (${(page?.layout ?? []).length} blocks) ##############`)
    ;(page?.layout ?? []).forEach((b: any, i: number) => {
      const bits: string[] = [`[${i}] ${b.blockType}`]
      if (b.sectionId) bits.push(`#${b.sectionId}`)
      console.log(bits.join(' '))
      if (b.eyebrow) console.log('     eyebrow:', J(b.eyebrow))
      if (b.headline) console.log('     headline:', J(b.headline))
      if (b.heading) console.log('     heading:', J(b.heading))
      if (b.subheading) console.log('     subheading:', J(b.subheading))
      const body = txt(b.body ?? b.description ?? b.intro)
      if (body) console.log('     body:', J(body.slice(0, 220)))
      if (Array.isArray(b.buttons) && b.buttons.length) console.log('     buttons:', J(b.buttons.map((x: any) => `${x.label}->${x.url || x.type}`)))
      if (b.button) console.log('     button:', J(`${b.button.label}->${b.button.url || b.button.type}`))
      if (Array.isArray(b.steps)) b.steps.forEach((s: any, j: number) => console.log(`     step[${j}]: ${J(s.title)} dur=${J(s.duration)} :: ${txt(s.body ?? s.description).slice(0,80)}`))
      if (Array.isArray(b.tabs)) b.tabs.forEach((t: any, j: number) => console.log(`     tab[${j}]: ${J(t.label ?? t.title)}`))
      if (b.displayAs) console.log('     displayAs:', J(b.displayAs))
      if (Array.isArray(b.groups)) b.groups.forEach((g: any, j: number) => console.log(`     group[${j}]: ${J(g.title)} items=${J((g.items ?? []).map((x: any) => x.label))}`))
      if (Array.isArray(b.offices)) console.log('     offices:', J(b.offices.map((o: any) => `${o.label}:${(o.mapUrl||'').slice(0,40)}`)))
      if (Array.isArray(b.items) && ['clientServices','licensingCredentials','investmentPathCards','productRange','tabbedContent'].includes(b.blockType))
        b.items.forEach((it: any, j: number) => console.log(`     item[${j}]: ${J(it.title ?? it.label)} :: ${txt(it.body ?? it.description).slice(0,70)}`))
      if (Array.isArray(b.testimonials)) console.log('     testimonials:', b.testimonials.length, b.testimonials.map((t:any)=>t.name))
      if (Array.isArray(b.images)) console.log('     images:', b.images.length)
      if (Array.isArray(b.members)) console.log('     members:', J(b.members.map((m: any) => `${m.name} / ${m.role}`)))
      if (Array.isArray(b.leaders)) console.log('     leaders:', J(b.leaders.map((m: any) => `${m.name} / ${m.role}`)))
    })
  }

  await dumpPage('home')
  await dumpPage('stock-broking')
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
