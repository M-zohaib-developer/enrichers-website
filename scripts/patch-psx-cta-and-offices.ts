/**
 * Client audit fixes (two items):
 *
 *  1. PSX page — the "Open PSX Account" CTAs should route DIRECTLY to the PSX
 *     account-opening portal (like the PMEX page does), not to the /open-account
 *     chooser first. Repoints every CTA on the stock-broking page whose label
 *     mentions a PSX account and whose url is the /open-account chooser.
 *
 *  2. FAQ "Visit" card — points to /contact-us/#offices, but the live contact
 *     page had an EMPTY offices grid, so the anchor landed on nothing. Restores
 *     the three real offices (Lahore · Islamabad · UAE) on the contact page's
 *     contactDetails block. The ContactDetails component already renders an
 *     `#offices` grid where each card links to Google Maps, so this makes the
 *     FAQ "Visit" link work exactly as the audit asked.
 *
 * Idempotent — safe to run more than once. Live DB only; does not touch schema.
 *
 *   NODE_ENV=development npx tsx scripts/patch-psx-cta-and-offices.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const PSX_PORTAL = 'https://aof.eclear.com.pk/espl'
const CHOOSER_URLS = new Set(['/open-account', '/open-account/'])

const OFFICES = [
  {
    name: 'Head Office — Lahore',
    address: '3rd Floor, High Q Tower, Gulberg 5, Lahore, Pakistan',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Enrichers+High+Q+Tower+Gulberg+5+Lahore',
    phone: '(042) 111 111 333',
    hours: 'Monday – Friday 24/5',
  },
  {
    name: 'Islamabad Office',
    address: 'Office G5, Ground Floor, Islamabad Stock Exchange Building, 55-B Jinnah Avenue, Islamabad',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Islamabad+Stock+Exchange+Building+55-B+Jinnah+Avenue+Islamabad',
    phone: '(051) 111 333 333',
  },
  {
    name: 'UAE Office',
    address: 'Enrichers Foodstuff Trading LLC, Office 13, Al-Habai Building, Ras Al Khor Third, Dubai, UAE',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Al+Habai+Building+Ras+Al+Khor+Dubai',
  },
]

// Recursively repoint any { label, url } CTA that opens a PSX account via the
// /open-account chooser. Leaves "Talk to an Expert" and non-PSX CTAs untouched.
function repointPsxCtas(node: any): number {
  let changed = 0
  if (Array.isArray(node)) {
    for (const item of node) changed += repointPsxCtas(item)
  } else if (node && typeof node === 'object') {
    if (
      typeof node.url === 'string' &&
      CHOOSER_URLS.has(node.url) &&
      typeof node.label === 'string' &&
      /psx account/i.test(node.label)
    ) {
      node.url = PSX_PORTAL
      changed += 1
    }
    for (const key of Object.keys(node)) {
      if (key === 'url' || key === 'label') continue
      changed += repointPsxCtas(node[key])
    }
  }
  return changed
}

const run = async () => {
  const payload = await getPayload({ config })
  const ctx = { context: { skipRevalidate: true } as never }

  // 1. PSX page — route "Open PSX Account" CTAs straight to the portal.
  const psx = await payload.find({ collection: 'pages', where: { slug: { equals: 'stock-broking' } }, limit: 1, depth: 0 })
  if (psx.docs[0]) {
    const layout = JSON.parse(JSON.stringify(psx.docs[0].layout ?? []))
    const n = repointPsxCtas(layout)
    if (n > 0) {
      await payload.update({ collection: 'pages', id: psx.docs[0].id, data: { layout } as never, ...ctx })
      payload.logger.info(`PSX: repointed ${n} "Open PSX Account" CTA(s) → ${PSX_PORTAL}`)
    } else {
      payload.logger.info('PSX: no chooser-bound "Open PSX Account" CTA found (already direct)')
    }
  } else {
    payload.logger.warn('PSX: stock-broking page not found')
  }

  // 2. Contact page — restore the three offices so /contact-us/#offices works.
  const contact = await payload.find({ collection: 'pages', where: { slug: { equals: 'contact-us' } }, limit: 1, depth: 0 })
  if (contact.docs[0]) {
    const layout = JSON.parse(JSON.stringify(contact.docs[0].layout ?? []))
    const block = layout.find((b: any) => b?.blockType === 'contactDetails')
    if (block) {
      const before = Array.isArray(block.offices) ? block.offices.length : 0
      block.offices = OFFICES
      await payload.update({ collection: 'pages', id: contact.docs[0].id, data: { layout } as never, ...ctx })
      payload.logger.info(`Contact: set ${OFFICES.length} offices on contactDetails (was ${before})`)
    } else {
      payload.logger.warn('Contact: no contactDetails block found')
    }
  } else {
    payload.logger.warn('Contact: contact-us page not found')
  }

  process.exit(0)
}

run()
