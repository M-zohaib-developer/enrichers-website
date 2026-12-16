import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') { const o: any = {}; for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val); return o }
  return v
}

const APP_STORE = 'https://apps.apple.com/app/metatrader-5/id413251709'

const run = async () => {
  const payload = await getPayload({ config })
  const page = (await payload.find({ collection: 'pages', where: { slug: { equals: 'download-metatrader-5-for-your-device' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  const changes: string[] = []

  // 1. Hero: add 4th CTA "Get it on iOS" (PDF: third & fourth CTA = App Store + iOS)
  const hero = page.layout.find((b: any) => b.blockType === 'serviceHero')
  hero.quaternary = { label: 'Get it on iOS', url: APP_STORE, variant: 'secondary', icon: 'appStore' }
  changes.push(`hero.quaternary -> "Get it on iOS" (icon appStore, ${APP_STORE})`)

  // 2. iOS download card button label -> "Download for iOS" (match PDF + siblings)
  const dl = page.layout.find((b: any) => b.blockType === 'platformDownloads')
  const ios = dl.platforms.find((p: any) => p.platform === 'iOS')
  const before = ios.buttons[0].label
  ios.buttons[0].label = 'Download for iOS'
  changes.push(`iOS card button: "${before}" -> "Download for iOS" (url kept: ${ios.buttons[0].url})`)

  // 3. Pioneer heading casing -> match PDF
  const pioneer = page.layout.find((b: any) => b.blockType === 'richTextBlock' && b.sectionId === 'pioneer')
  const phBefore = pioneer.heading
  pioneer.heading = 'Did You Know? Enrichers Introduced MT5 to Pakistan in 2015.'
  changes.push(`pioneer.heading: "${phBefore}" -> "${pioneer.heading}"`)

  await payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(page.layout), _status: 'published' } as any, ...SKIP })
  console.log(changes.join('\n'))
  process.exit(0)
}
run()
