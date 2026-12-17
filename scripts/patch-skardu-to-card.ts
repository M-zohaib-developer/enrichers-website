/**
 * Rebuild the /real-estate Skardu flagship section as the same card design used
 * on the home/hero page (skarduHotelFeature): a single bordered card with the
 * image + "Architectural visualisation" caption, the status pill, Features and
 * Nearby chips, the design-partner line, and the figures inside the card.
 *
 * Replaces the old agricultureFeature block (#skardu) AND the separate statsBand
 * (#skardu-stats, not referenced by the section nav) with one skarduHotelFeature
 * block that keeps the #skardu anchor (used by the hero button + section nav).
 *
 * Idempotent: no-ops if the card is already in place.
 *
 *   NODE_ENV=development npx tsx scripts/patch-skardu-to-card.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const run = async () => {
  const payload = await getPayload({ config })
  const page: any = (await payload.find({ collection: 'pages', where: { slug: { equals: 'real-estate' } }, limit: 1, overrideAccess: true })).docs[0]
  if (!page) { console.log('real-estate page not found'); process.exit(1) }

  const layout: any[] = page.layout ?? []
  const oldIdx = layout.findIndex((b) => b.blockType === 'agricultureFeature' && b.sectionId === 'skardu')
  if (oldIdx === -1) {
    if (layout.some((b) => b.blockType === 'skarduHotelFeature' && b.sectionId === 'skardu')) {
      console.log('Skardu card already in place — no change')
      process.exit(0)
    }
    console.log('Skardu agricultureFeature block not found; aborting')
    process.exit(1)
  }

  // Carry the existing image across from the old block.
  const oldBlock = layout[oldIdx]
  const card = {
    blockType: 'skarduHotelFeature',
    sectionId: 'skardu',
    eyebrow: 'Flagship project · Hospitality',
    heading: 'Skardu Riverside Hotel',
    image: oldBlock.image ?? null,
    imageCaption: 'Architectural visualisation',
    body: 'A purpose-built luxury hotel on 40 kanals of riverside land in Skardu, Gilgit-Baltistan, where global hospitality standards meet the soul of Baltistan.',
    status: 'Design stage',
    features: [
      { label: 'Luxury rooms' },
      { label: 'Balti-style signature huts' },
      { label: 'Riverside experience' },
      { label: 'Architecture inspired by local heritage' },
    ],
    nearby: [
      { label: 'Shigar Valley' },
      { label: 'Gateway to K2 Base Camp' },
      { label: 'Sarfaranga Cold Desert' },
      { label: 'Deosai Plains' },
      { label: 'Sadpara Lake' },
    ],
    designPartner: 'Designed by Abid Ali & Associates, led by Mr. Abid Ali Dada and Mr. Nayyar Ali Dada, under a formal MoU with Enrichers.',
    facts: [
      { value: '40 kanal', label: 'Riverside land' },
      { value: '100+', label: 'Rooms planned' },
      { value: '6 km', label: 'From Skardu city' },
      { value: '20 km', label: 'From Skardu International Airport' },
    ],
    buttons: [
      { blockType: 'primaryButton', label: 'Explore the hotel', url: '/skardu-riverside-hotel/' },
      { blockType: 'secondaryButton', label: 'Partner with us', url: '#consultation' },
    ],
  }

  // Replace the agricultureFeature block, and drop the adjacent #skardu-stats band.
  const next = layout.filter((b) => !(b.blockType === 'statsBand' && b.sectionId === 'skardu-stats'))
  const replaceIdx = next.findIndex((b) => b.blockType === 'agricultureFeature' && b.sectionId === 'skardu')
  next.splice(replaceIdx, 1, card)

  await payload.update({ collection: 'pages', id: page.id, data: { layout: next } as never, context: { skipRevalidate: true } as never })
  console.log(`Skardu section rebuilt as skarduHotelFeature card (dropped #skardu-stats band). ${layout.length} -> ${next.length} blocks`)
  process.exit(0)
}

run()
