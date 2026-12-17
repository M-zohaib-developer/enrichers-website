/**
 * Client feedback fix: Vision & Mission was duplicated — a standalone
 * /vision-mission page repeating the Vision, Mission, founder statement and
 * core values that already live on /about-us. Per the PDF requirement the
 * About dropdown has no separate Vision & Mission entry, so this:
 *
 *   1. removes the "Vision & Mission" item from the Header About › Company menu
 *      (the content stays reachable via the existing "Our Story" → /about-us/ link), and
 *   2. deletes the duplicate /vision-mission page.
 *
 * Idempotent. Run the dev-revalidate curls afterwards (see end of file).
 *
 *   NODE_ENV=development npx tsx scripts/remove-vision-mission-page.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const run = async () => {
  const payload = await getPayload({ config })

  // 1. Drop the "Vision & Mission" nav item from About › Company.
  const header: any = await payload.findGlobal({ slug: 'header', depth: 0 })
  const navItems = Array.isArray(header?.navItems) ? [...header.navItems] : []
  let navTouched = false
  for (const item of navItems) {
    if (item?.label !== 'About') continue
    for (const group of item.groups ?? []) {
      const before = (group.items ?? []).length
      group.items = (group.items ?? []).filter((sub: any) => sub?.label !== 'Vision & Mission' && sub?.href !== '/vision-mission/')
      if (group.items.length !== before) navTouched = true
    }
  }
  if (navTouched) {
    await payload.updateGlobal({ slug: 'header', data: { navItems } as never, context: { skipRevalidate: true } as never })
    payload.logger.info('Header: removed About › "Vision & Mission" item')
  } else {
    payload.logger.info('Header: no "Vision & Mission" item found (already removed)')
  }

  // 2. Delete the duplicate /vision-mission page.
  const existing = await payload.find({ collection: 'pages', where: { slug: { equals: 'vision-mission' } }, limit: 1 })
  if (existing.docs[0]) {
    await payload.delete({ collection: 'pages', id: existing.docs[0].id, context: { skipRevalidate: true } as never })
    payload.logger.info(`Deleted /vision-mission page (id=${existing.docs[0].id})`)
  } else {
    payload.logger.info('/vision-mission page not found (already deleted)')
  }

  process.exit(0)
}

run()
