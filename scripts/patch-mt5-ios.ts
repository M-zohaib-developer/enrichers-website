/**
 * Add the iOS platform card to /download-metatrader-5-for-your-device/
 * platformDownloads block (PDF: "add an option for iPhone Users").
 *
 *   NODE_ENV=development npx tsx scripts/patch-mt5-ios.ts
 *
 * Idempotent — skips if an iOS card already exists.
 * Reuses media id 9 (mt5-app) as the card image since we don't have a
 * dedicated iOS screenshot yet; replace via admin when one lands.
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
  const idx = layout.findIndex((b: any) => b.blockType === 'platformDownloads')
  if (idx < 0) throw new Error('no platformDownloads block')

  const block = { ...layout[idx] }
  const platforms = [...(block.platforms || [])]
  if (platforms.some((p: any) => /ios|iphone/i.test(p.platform || ''))) {
    console.log('iOS card already present — nothing to do')
    process.exit(0)
  }

  // Reuse mt5-app media (id 9) as a stand-in until a real iOS screenshot is uploaded.
  const iosImage = 9

  platforms.push({
    platform: 'iOS',
    title: 'Download for iOS',
    description: 'Trade currencies and indices on your iPhone or iPad with charts, multiple order types and real-time quotes.',
    image: iosImage,
    buttons: [{ blockType: 'secondaryButton', label: 'Get it on the App Store', url: APP_STORE_URL }],
  })

  block.platforms = platforms
  layout[idx] = block
  await payload.update({
    collection: 'pages',
    id: doc.id,
    data: { layout } as any,
    context: { skipRevalidate: true } as any,
  })
  console.log(`OK /${slug}/ -> platforms: ${platforms.map((p: any) => p.platform).join(', ')}`)
  process.exit(0)
}

main().catch((e) => { console.error(e); process.exit(1) })
