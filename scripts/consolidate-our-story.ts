/**
 * Client feedback / audit follow-up: /our-story was a dead, orphaned page —
 * published in the DB but unreachable because next.config.ts permanently
 * redirects /our-story → /about-us, and its content is a strict subset of
 * /about-us. This:
 *
 *   1. relabels the Header About › Company menu item "Our Story" → "About Us"
 *      (per the PDF, which specifies an "About Us" entry at /about-us/; the
 *      link already points there), and
 *   2. deletes the orphaned /our-story page.
 *
 * The /our-story → /about-us redirect in next.config.ts stays, so any old
 * inbound links still resolve. Idempotent. Run the dev-revalidate curls after.
 *
 *   NODE_ENV=development npx tsx scripts/consolidate-our-story.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const run = async () => {
  const payload = await getPayload({ config })

  // 1. Relabel About › "Our Story" -> "About Us" (keep its /about-us/ href).
  const header: any = await payload.findGlobal({ slug: 'header', depth: 0 })
  const navItems = Array.isArray(header?.navItems) ? [...header.navItems] : []
  let navTouched = false
  for (const item of navItems) {
    if (item?.label !== 'About') continue
    for (const group of item.groups ?? []) {
      for (const sub of group.items ?? []) {
        if (sub?.label === 'Our Story') {
          sub.label = 'About Us'
          sub.href = '/about-us/'
          navTouched = true
        }
      }
    }
  }
  if (navTouched) {
    await payload.updateGlobal({ slug: 'header', data: { navItems } as never, context: { skipRevalidate: true } as never })
    payload.logger.info('Header: relabelled About › "Our Story" -> "About Us" (/about-us/)')
  } else {
    payload.logger.info('Header: no "Our Story" item found (already relabelled)')
  }

  // 2. Delete the orphaned /our-story page.
  const existing = await payload.find({ collection: 'pages', where: { slug: { equals: 'our-story' } }, limit: 1 })
  if (existing.docs[0]) {
    await payload.delete({ collection: 'pages', id: existing.docs[0].id, context: { skipRevalidate: true } as never })
    payload.logger.info(`Deleted orphaned /our-story page (id=${existing.docs[0].id})`)
  } else {
    payload.logger.info('/our-story page not found (already deleted)')
  }

  process.exit(0)
}

run()
