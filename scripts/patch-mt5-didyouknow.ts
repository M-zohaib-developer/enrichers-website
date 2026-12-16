/**
 * Insert the PDF "Did You Know? Enrichers Introduced MT5 to Pakistan in
 * 2015" callout between the hero and the Key Features block on
 * /download-metatrader-5-for-your-device/.
 *
 *   NODE_ENV=development npx tsx scripts/patch-mt5-didyouknow.ts
 *
 * Idempotent — skipped if a richTextBlock with this heading already exists.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const HEADING = 'Did you know? Enrichers introduced MT5 to Pakistan in 2015.'

// Minimal Lexical root for the body copy — paragraph with one text node.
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
  const slug = 'download-metatrader-5-for-your-device'
  const res = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 0 })
  const doc: any = res.docs[0]
  if (!doc) throw new Error(`/${slug}/ not found`)

  const layout = [...(doc.layout as any[])]
  if (layout.some((b: any) => b.blockType === 'richTextBlock' && b.heading === HEADING)) {
    console.log('callout already present — nothing to do')
    process.exit(0)
  }

  const callout = {
    blockType: 'richTextBlock',
    sectionId: 'pioneer',
    eyebrow: 'A Pakistan first',
    heading: HEADING,
    background: 'notice',
    showAccentBar: true,
    body: bodyLexical(
      "In 2015, Enrichers pioneered the introduction of MetaTrader 5 (MT5) to Pakistan's trading landscape through PMEX. This landmark initiative brought globally recognised trading technology and advanced analytical tools to Pakistani traders, marking a significant milestone in the evolution of the country's trading ecosystem.",
    ),
  }

  // Insert after the hero (serviceHero) so the callout lands just before Key Features.
  const heroIdx = layout.findIndex((b: any) => b.blockType === 'serviceHero')
  const insertAt = heroIdx >= 0 ? heroIdx + 1 : 0
  layout.splice(insertAt, 0, callout as any)

  await payload.update({
    collection: 'pages',
    id: doc.id,
    data: { layout } as any,
    context: { skipRevalidate: true } as any,
  })
  console.log(`OK /${slug}/ -> inserted callout at [${insertAt}]`)
  process.exit(0)
}

main().catch((e) => { console.error(e); process.exit(1) })
