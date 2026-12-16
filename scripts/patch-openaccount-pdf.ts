import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') { const o: any = {}; for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val); return o }
  return v
}

const run = async () => {
  const payload = await getPayload({ config })
  const page = (await payload.find({ collection: 'pages', where: { slug: { equals: 'open-account' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  const changes: string[] = []

  const hero = page.layout.find((b: any) => b.blockType === 'serviceHero')
  changes.push(`hero.heading: "${hero.heading}" -> "Open Your Brokerage Account"`)
  hero.heading = 'Open Your Brokerage Account'
  hero.body = "Whether you're looking to trade shares on the Pakistan Stock Exchange or commodities on the Pakistan Mercantile Exchange, getting started is simple. Choose your market and complete your account application online."
  changes.push('hero.body updated')

  const cards = page.layout.find((b: any) => b.blockType === 'investmentPathCards')
  const byTitle = (t: string) => cards.cards.find((c: any) => c.title === t)

  const psx = byTitle('PSX Account')
  psx.title = 'Pakistan Stock Exchange'
  psx.body = 'with Enrichers Securities (Pvt.) Ltd. - License & TREC Holder of the Pakistan Stock Exchange.'
  psx.buttons[0].label = 'Open PSX Account'
  changes.push(`card01 -> "${psx.title}" / CTA "${psx.buttons[0].label}" (url kept: ${psx.buttons[0].url})`)

  const pmex = byTitle('PMEX Account')
  pmex.title = 'Pakistan Mercantile Exchange'
  pmex.body = 'with Enrichers (Pvt.) Ltd. - Licensed & Corporate Member of the Pakistan Mercantile Exchange.'
  pmex.buttons[0].label = 'Open PMEX Account'
  changes.push(`card02 -> "${pmex.title}" / CTA "${pmex.buttons[0].label}" (url kept: ${pmex.buttons[0].url})`)

  const help = byTitle('Not Sure Which One?')
  help.title = 'Not Sure Where to Start?'
  help.buttons[0].label = 'Talk to an Advisor'
  changes.push(`card03 -> "${help.title}" / CTA "${help.buttons[0].label}" (url kept: ${help.buttons[0].url})`)

  await payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(page.layout), _status: 'published' } as any, ...SKIP })
  console.log(changes.join('\n'))
  process.exit(0)
}
run()
