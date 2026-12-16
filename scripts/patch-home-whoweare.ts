/**
 * Insert the PDF "Who We Are / About Enrichers" block on the home page
 * between the market hero and the licensing credentials strip.
 *
 *   NODE_ENV=development npx tsx scripts/patch-home-whoweare.ts
 *
 * Idempotent (keyed on heading).
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const HEADING = 'About Enrichers'

const bodyLexical = (text: string) => ({
  root: {
    type: 'root',
    format: '' as const,
    indent: 0,
    version: 1,
    direction: 'ltr' as const,
    children: [
      {
        type: 'paragraph',
        format: '' as const,
        indent: 0,
        version: 1,
        direction: 'ltr' as const,
        textFormat: 0,
        textStyle: '',
        children: [
          {
            type: 'text',
            mode: 'normal' as const,
            text,
            format: 0,
            style: '',
            detail: 0,
            version: 1,
          },
        ],
      },
    ],
  },
})

async function main() {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0 })
  const doc: any = res.docs[0]
  if (!doc) throw new Error('home not found')

  const layout = [...(doc.layout as any[])]
  if (layout.some((b: any) => b.blockType === 'richTextBlock' && b.heading === HEADING)) {
    console.log('Who We Are block already present')
    process.exit(0)
  }

  const block = {
    blockType: 'richTextBlock',
    sectionId: 'who-we-are',
    eyebrow: 'Who we are',
    heading: HEADING,
    background: 'white',
    showAccentBar: true,
    body: bodyLexical(
      'Enrichers Investment Group is a diversified conglomerate with a presence across financial markets, real estate, management consultancy, business brokerage and agriculture. Since its inception in 2011, the Group has pursued a strategy of identifying strategic opportunities, building enduring enterprises, and advancing a vision of sustainable growth and industry leadership.',
    ),
  }

  const heroIdx = layout.findIndex((b: any) => b.blockType === 'marketHero' || b.blockType === 'serviceHero')
  const insertAt = heroIdx >= 0 ? heroIdx + 1 : 0
  layout.splice(insertAt, 0, block as any)

  await payload.update({
    collection: 'pages',
    id: doc.id,
    data: { layout } as any,
    context: { skipRevalidate: true } as any,
  })
  console.log(`OK home -> inserted "Who we are / About Enrichers" at [${insertAt}]`)
  process.exit(0)
}

main().catch((e) => { console.error(e); process.exit(1) })
