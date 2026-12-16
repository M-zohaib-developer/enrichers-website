/**
 * One-off: show the images currently attached to the home-page
 * `groupBusinessExplorer` verticals and to every page's hero block, with
 * the recommended ImageGuide size and whether the current source clears
 * the floor. Read-only — writes nothing.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config'

const RECOMMENDED: Record<string, string> = {
  marketHero: '2000 × 1600',
  serviceHero: '1600 × 1480',
  knowledgeHero: '1400 × 1400',
  groupBusinessExplorer: '800 × 1000',
}

type Media = { id: number; filename?: string; width?: number; height?: number; filesize?: number; alt?: string }

function fmt(image: Media | undefined, target: string) {
  if (!image) return 'MISSING'
  const [targetWidth] = target.split('×').map((n) => Number(n.trim()))
  const ok = image.width && image.width >= targetWidth
  return `${image.filename} ${image.width}×${image.height} (${Math.round((image.filesize ?? 0) / 1024)} KB) ${ok ? '[ok]' : `[below ${target}]`}`
}

async function main() {
  const payload = await getPayload({ config })
  const pages = await payload.find({ collection: 'pages', limit: 100, depth: 2, overrideAccess: true })

  for (const doc of pages.docs as Array<{ id: number; slug: string; title?: string; layout?: Array<Record<string, unknown>> }>) {
    const layout = doc.layout ?? []

    for (const block of layout) {
      const blockType = block.blockType as string
      if (blockType === 'marketHero' || blockType === 'serviceHero' || blockType === 'knowledgeHero') {
        const target = RECOMMENDED[blockType]
        const single = (block.heroImage ?? block.image) as Media | undefined
        const slides =
          (block.heroImages as Array<{ image?: Media }> | undefined) ??
          (block.images as Array<{ image?: Media }> | undefined) ??
          []
        console.log(`\n/${doc.slug}  ${blockType}  (target ${target})`)
        if (slides.length > 0) {
          slides.forEach((row, index) => console.log(`  slide[${index}]: ${fmt(row.image, target)}`))
        } else {
          console.log(`  single:    ${fmt(single, target)}`)
        }
      }
      if (blockType === 'groupBusinessExplorer') {
        const target = RECOMMENDED.groupBusinessExplorer
        const verticals = (block.verticals ?? block.businesses ?? block.items ?? []) as Array<Record<string, unknown>>
        console.log(`\n/${doc.slug}  groupBusinessExplorer  (target ${target})`)
        verticals.forEach((vertical, index) => {
          const image = (vertical.image ?? vertical.photo) as Media | undefined
          const label = (vertical.title ?? vertical.name ?? vertical.label ?? `#${index}`) as string
          console.log(`  ${index}. ${label}: ${fmt(image, target)}`)
        })
      }
    }
  }
  process.exit(0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
