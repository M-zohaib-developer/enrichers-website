/**
 * Populate the new tertiary + quaternary MT5 hero CTAs per PDF:
 * "third and fourth CTA: Get it on App Store and Get it on iOS".
 *
 * App Store (iPhone) and the iOS web landing — both point to the MT5 App
 * Store listing. Pair them so both wording choices in the PDF are honoured
 * without duplicating any outbound destination silently.
 *
 *   NODE_ENV=development npx tsx scripts/patch-mt5-hero-ctas.ts
 *
 * Idempotent.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const APP_STORE_URL = 'https://apps.apple.com/app/metatrader-5/id413251709'

async function main() {
  const payload = await getPayload({ config })
  const slug = 'download-metatrader-5-for-your-device'
  const res = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 0 })
  const doc: any = res.docs[0]
  if (!doc) throw new Error(`/${slug}/ not found`)

  const layout = [...(doc.layout as any[])]
  const idx = layout.findIndex((b: any) => b.blockType === 'serviceHero')
  if (idx < 0) throw new Error('no serviceHero on MT5 page')

  const hero = { ...layout[idx] }
  hero.tertiary = { label: 'Get it on the App Store', url: APP_STORE_URL, variant: 'secondary' }
  hero.quaternary = { label: 'Download for iOS', url: APP_STORE_URL, variant: 'secondary' }
  layout[idx] = hero

  await payload.update({
    collection: 'pages',
    id: doc.id,
    data: { layout } as any,
    context: { skipRevalidate: true } as any,
  })
  console.log('OK MT5 hero: 4 CTAs set (Windows · Play · App Store · iOS)')
  process.exit(0)
}

main().catch((e) => { console.error(e); process.exit(1) })
