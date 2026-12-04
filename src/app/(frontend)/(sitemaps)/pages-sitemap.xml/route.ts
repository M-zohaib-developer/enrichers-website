import { getServerSideSitemap } from 'next-sitemap'
import { getPayload } from 'payload'
import { unstable_cache } from 'next/cache'

import config from '@payload-config'

const SITE_URL =
  process.env.NEXT_PUBLIC_SERVER_URL ||
  process.env.VERCEL_PROJECT_PRODUCTION_URL ||
  'https://enrichers.com.pk'

const getPagesSitemap = unstable_cache(
  async () => {
    const payload = await getPayload({ config })

    const results = await payload.find({
      collection: 'pages',
      overrideAccess: false,
      draft: false,
      depth: 0,
      limit: 1000,
      pagination: false,
      where: { _status: { equals: 'published' } },
      select: { slug: true, updatedAt: true },
    })

    const dateFallback = new Date().toISOString()

    return (results.docs ?? [])
      .filter((page) => Boolean(page?.slug))
      .map((page) => {
        const slug = page.slug as string
        // "home" → "/", "blogs/X" → "/blogs/X", everything else → "/<slug>"
        const loc = slug === 'home' ? `${SITE_URL}/` : `${SITE_URL}/${slug}`
        return { loc, lastmod: page.updatedAt || dateFallback }
      })
  },
  ['pages-sitemap'],
  { tags: ['pages-sitemap'] },
)

export async function GET() {
  const sitemap = await getPagesSitemap()
  return getServerSideSitemap(sitemap)
}
