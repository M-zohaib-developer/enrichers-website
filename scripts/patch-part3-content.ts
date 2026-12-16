import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') { const o: any = {}; for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val); return o }
  return v
}
const AOF = 'https://www.aof.com.pk/'
const CONSULT = '/contact-us/#consultation'

const run = async () => {
  const payload = await getPayload({ config })
  const get = async (slug: string) => {
    const r = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
    return r.docs[0] as any
  }
  const save = async (page: any) => payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(page.layout), _status: 'published' } as any, ...SKIP })
  const findBlock = (page: any, t: string) => page.layout.find((b: any) => b.blockType === t)

  // ---- A. video-gallery ----
  {
    const p = await get('video-gallery'); const l = JSON.parse(JSON.stringify(p.layout)); p.layout = l
    const v = findBlock(p, 'videoGallery')
    v.heading = 'Explore the Enrichers Video Library'
    v.body = 'Explore videos from the Enrichers Investment Group YouTube channel, featuring market updates, educational content and insights across financial markets and trading.'
    await save(p); console.log('A. video-gallery: heading+body updated')
  }

  // ---- B. strategicpartner: per-item explore links + hero accent ----
  {
    const p = await get('strategicpartner'); const l = JSON.parse(JSON.stringify(p.layout)); p.layout = l
    const hero = findBlock(p, 'serviceHero')
    if (hero && String(hero.heading || '').includes('New Opportunities')) hero.headingAccent = 'New Opportunities.'
    const gbe = findBlock(p, 'groupBusinessExplorer')
    gbe.items = (gbe.items || []).map((it: any) => ({
      ...it,
      buttons: [
        { blockType: 'primaryButton', label: 'Explore this business', url: it.url },
        { blockType: 'secondaryButton', label: 'Book a consultation', url: CONSULT },
      ],
    }))
    await save(p); console.log(`B. strategicpartner: hero accent + ${gbe.items.length} per-item explore links -> ${gbe.items.map((i:any)=>i.url).join(', ')}`)
  }

  // ---- C. about-us founder complete message ----
  {
    const p = await get('about-us'); const l = JSON.parse(JSON.stringify(p.layout)); p.layout = l
    const fs = findBlock(p, 'founderStatement')
    fs.body = [
      'We are committed to providing our clients with the necessary tools and resources to make informed investment decisions, hence helping them to achieve financial success. We recognize that financial markets are a dynamic blend of liquidity, transparency, and diversity.',
      'To assist our clients in achieving their financial objectives, we offer a broad array of investment options that cater to diverse investment styles, preferences, and risk appetites. Our dedicated team of professionals plays an instrumental role in our continued growth and success. I extend my heartfelt gratitude to our clients for their trust and confidence in us, and we remain committed to serving them as a trusted partner in their journey towards financial freedom.',
      'As a visionary company, we aspire to establish an agriculture-based investment bank founded on the principles of Musharakah. This initiative reflects our commitment to contributing to Pakistan’s economic growth and prosperity.',
      'To love your losses is to love the journey itself, recognizing that both profit and loss come from the Giver. It is a journey of self-discovery, growth, and learning to navigate the complexities of the process with grace and resilience, guided by the understanding that ultimately, success and failure are in His hands.',
    ].join('\n\n')
    await save(p); console.log('C. about-us: founder complete message set')
  }

  // ---- D. open-account hero + market cards ----
  {
    const p = await get('open-account'); const l = JSON.parse(JSON.stringify(p.layout)); p.layout = l
    const hero = findBlock(p, 'serviceHero')
    hero.heading = 'Open Your Trading Account'
    hero.body = 'Select your preferred market, prepare the required documents and complete your account opening online through the respective exchange portal. Overseas Pakistanis can also apply online.'
    const ipc = findBlock(p, 'investmentPathCards')
    for (const c of ipc.cards) {
      const e = String(c.eyebrow || '').toUpperCase()
      if (e === 'PSX') { c.title = 'PSX Account'; c.body = 'Enrichers Securities (Pvt.) Ltd. is a Trading Right Entitlement Certificate (TREC) holder of the Pakistan Stock Exchange (PSX).'; c.actionLabel = 'Open My PSX Account'; c.url = AOF }
      else if (e === 'PMEX') { c.title = 'PMEX Account'; c.body = 'Enrichers (Pvt.) Ltd. is a Corporate Member of the Pakistan Mercantile Exchange (PMEX).'; c.actionLabel = 'Open My PMEX Account'; c.url = AOF }
      else { c.title = 'Not Sure Which One?'; c.actionLabel = 'Get Help From Advisor'; c.url = CONSULT }
    }
    await save(p); console.log('D. open-account: hero + 3 cards updated')
  }

  process.exit(0)
}
run().catch(e => { console.error(e); process.exit(1) })
