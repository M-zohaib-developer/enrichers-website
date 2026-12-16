/**
 * PSX page content — split "What you'll need" into PSX Normal / PSX Sahulat
 * tabs and add Lahore + Islamabad office Google Maps links to the closing CTA.
 *
 * Idempotent, additive, through the Payload Local API (never raw SQL).
 * skipRevalidate because the revalidate hook's revalidatePath() throws outside
 * a Next request scope; the dev server re-reads on the next request.
 *
 *   npx tsx scripts/patch-psx-documents.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const stripIds = (value: any): any => {
  if (Array.isArray(value)) return value.map(stripIds)
  if (value && typeof value === 'object') {
    const out: any = {}
    for (const [k, v] of Object.entries(value)) if (k !== 'id') out[k] = stripIds(v)
    return out
  }
  return value
}

const run = async () => {
  const payload = await getPayload({ config })

  const res = await payload.find({
    collection: 'pages',
    where: { slug: { equals: 'stock-broking' } },
    limit: 1,
    depth: 0, // relationships/uploads as plain ids so stripIds can't break them
    overrideAccess: true,
    draft: true,
  })
  const psx: any = res.docs[0]
  if (!psx) throw new Error('stock-broking page not found')
  const layout: any[] = JSON.parse(JSON.stringify(psx.layout ?? []))

  const SAHULAT_ITEMS = [
    'CNIC Copy',
    'Mobile Number',
    'Valid Email Address',
    "Mother's Name",
    '24 Digit IBAN',
    'Cheque Book Picture',
    'Source of Income',
    'Zakaat Declaration Form (Optional)',
  ].map((label) => ({ label }))

  for (const b of layout) {
    if (b.blockType === 'requirementsChecklist') {
      b.displayAs = 'tabs'
      const groups: any[] = Array.isArray(b.groups) ? b.groups : []
      if (groups[0]) groups[0].title = 'PSX Normal'
      if (!groups.some((g) => /sahulat/i.test(g.title ?? ''))) {
        groups.push({
          title: 'PSX Sahulat',
          items: SAHULAT_ITEMS,
          buttons: groups[0]?.buttons ? JSON.parse(JSON.stringify(groups[0].buttons)) : [],
        })
      }
      b.groups = groups
    }
    if (b.blockType === 'readyWhenYouAre' && /psx account online/i.test(b.heading ?? '')) {
      if (!Array.isArray(b.offices) || b.offices.length === 0) {
        b.offices = [
          { label: 'Lahore', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Enrichers+High+Q+Tower+Gulberg+Lahore' },
          { label: 'Islamabad', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Enrichers+Islamabad+Office' },
        ]
      }
    }
  }

  await payload.update({
    collection: 'pages',
    id: psx.id,
    data: { layout: stripIds(layout), _status: 'published' } as any,
    overrideAccess: true,
    context: { skipRevalidate: true },
  })

  console.log('PSX documents: Normal/Sahulat tabs + office links applied and published')
  process.exit(0)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
