import 'dotenv/config'

import { getPayload } from 'payload'

import config from '../src/payload.config'

/**
 * Publishes the drafts written by `seed-website-images` — LOCAL DEVELOPMENT ONLY.
 *
 * Normally a human publishes from the admin panel. This exists so the pages can
 * be checked at real breakpoints, which is impossible while they are drafts:
 * the Next draft-mode cookie is httpOnly, so a browser session cannot be put
 * into draft mode from outside the admin.
 *
 * The guard below refuses to run against anything but a database on this
 * machine. Publishing production content is a human decision and this script
 * must never be the thing that makes it.
 */

const dbUrl = process.env.DATABASE_URL ?? ''
const host = (() => {
  try {
    return new URL(dbUrl).hostname
  } catch {
    return ''
  }
})()

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1']
if (!LOCAL_HOSTS.includes(host)) {
  console.error(
    `Refusing to run: DATABASE_URL points at "${host || '(unparseable)'}", not a local database.\n` +
      'Publishing anywhere other than this machine is a human decision — use the admin panel.',
  )
  process.exit(1)
}

/** The pages touched by `seed-website-images.ts`; keep the two lists in step. */
const SLUGS = [
  'home',
  'stock-broking',
  'commodity-brokerage',
  'download-metatrader-5-for-your-device',
  'agriculture',
  'arid-land-development',
  'real-estate',
  'tourism-hospitality',
  'business-brokerage',
  'aibi',
  'latest-insight',
  'video-gallery',
  'financial-glossary',
  'blogs',
  'about-us',
  'regulation',
  'enrichers-team',
  'strategicpartner',
  'open-account',
  'careers',
]

const run = async () => {
  const payload = await getPayload({ config })

  for (const slug of SLUGS) {
    const found = await payload.find({
      collection: 'pages',
      where: { slug: { equals: slug } },
      limit: 1,
      draft: true,
    })
    const page = found.docs[0]
    if (!page) {
      console.log(`✗ /${slug} — no draft found`)
      continue
    }
    // Sending only `_status` is not enough. The draft lives in a separate
    // version row, so flipping the flag on the main row republishes whatever
    // the main row already held — the old copy. The draft's own layout has to
    // be written across explicitly.
    await payload.update({
      collection: 'pages',
      id: page.id,
      data: {
        title: page.title,
        slug: page.slug,
        layout: page.layout,
        _status: 'published',
      } as never,
      // `revalidatePath` only works inside a Next request; from a plain script it
      // throws "static generation store missing". Restart the dev server (or let
      // the page's own revalidate window lapse) to see the change.
      context: { skipRevalidate: true },
    })
    console.log(`✓ /${slug} — published locally (${(page.layout ?? []).length} blocks)`)
  }

  console.log(`\nLocal database only (${host}). Nothing was sent anywhere else.`)
  process.exit(0)
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
