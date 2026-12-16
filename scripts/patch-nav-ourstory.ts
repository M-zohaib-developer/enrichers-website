/**
 * Point the About mega-menu "Our Story" entry at /about-us/ now that
 * /our-story/ is redirected (see next.config.ts redirects). Idempotent.
 *
 *   NODE_ENV=development npx tsx scripts/patch-nav-ourstory.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

async function main() {
  const payload = await getPayload({ config })
  const header: any = await payload.findGlobal({ slug: 'header', depth: 0 })
  const navItems = Array.isArray(header?.navItems) ? [...header.navItems] : []
  let touched = false
  for (const item of navItems) {
    if (item?.label !== 'About') continue
    for (const group of item.groups ?? []) {
      for (const sub of group.items ?? []) {
        if (sub.label === 'Our Story' && sub.href !== '/about-us/') {
          sub.href = '/about-us/'
          touched = true
        }
      }
    }
  }
  if (!touched) {
    console.log('no change (already aligned)')
    process.exit(0)
  }
  await payload.updateGlobal({
    slug: 'header',
    data: { navItems } as any,
    context: { skipRevalidate: true } as any,
  })
  console.log('header nav: About › "Our Story" -> /about-us/')
  process.exit(0)
}

main().catch((e) => { console.error(e); process.exit(1) })
