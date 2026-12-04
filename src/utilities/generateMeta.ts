import type { Metadata } from 'next'

import type { Media, Page } from '../payload-types'
import { getCachedGlobal } from './getGlobals'
import { mergeOpenGraph } from './mergeOpenGraph'
import {
  buildPageTitle,
  SITE_TITLE_FALLBACK,
  TITLE_SEPARATOR_FALLBACK,
} from './siteTitle'

/**
 * The authoritative canonical origin.
 *
 * NEXT_PUBLIC_SERVER_URL is used as the metadataBase so relative paths in OG
 * images resolve correctly in development. The canonical href always uses the
 * production domain so staging/preview deployments don't generate alternate
 * canonical tags that compete with the live ones.
 */
const CANONICAL_ORIGIN = 'https://enrichers.com.pk'

export const getServerSideURL = (): string =>
  process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

export const getCanonicalURL = (pathname: string): string => {
  const path = pathname.startsWith('/') ? pathname : `/${pathname}`
  return new URL(path, CANONICAL_ORIGIN).toString()
}

const getImageURL = (image?: Media | number | null): string => {
  const fallback = getCanonicalURL('/brand/enrichers-logo-enhanced.png')
  if (!image || typeof image !== 'object') return fallback
  const ogUrl = (image as Media).sizes?.og?.url
  return getCanonicalURL(ogUrl || (image as Media).url || '/brand/enrichers-logo-enhanced.png')
}

/**
 * Walks the first few blocks of a page's layout looking for a plain-text
 * field that can serve as a natural description when no explicit SEO
 * description has been set.
 *
 * Only plain-text / textarea fields are considered — Lexical richText nodes
 * require a full serialiser and are skipped. Blocks after the first three
 * are ignored; the description should come from opening content, not buried
 * copy. `role` is included last so team-member profile pages fall back to
 * the person's title when no longer introductory copy is available.
 */
const DESCRIPTION_FIELDS = ['summary', 'body', 'intro', 'description', 'subheading', 'excerpt', 'role'] as const
const MAX_DESCRIPTION_LENGTH = 160

const extractPageDescription = (doc: Partial<Page> | null | undefined): string | undefined => {
  const layout = (doc as any)?.layout
  if (!Array.isArray(layout) || layout.length === 0) return undefined

  for (const block of layout.slice(0, 3)) {
    if (!block || typeof block !== 'object') continue
    for (const field of DESCRIPTION_FIELDS) {
      const val = (block as Record<string, unknown>)[field]
      if (typeof val !== 'string') continue
      const text = val.trim()
      if (text.length < 20) continue // too short to be useful
      if (text.length <= MAX_DESCRIPTION_LENGTH) return text
      const cut = text.slice(0, MAX_DESCRIPTION_LENGTH - 1)
      const lastSpace = cut.lastIndexOf(' ')
      return (lastSpace > MAX_DESCRIPTION_LENGTH * 0.6 ? cut.slice(0, lastSpace) : cut) + '…'
    }
  }
  return undefined
}

/**
 * Walks all layout blocks looking for the first populated image that can
 * serve as the Open Graph image when no explicit meta.image has been set.
 *
 * Checks the common image field names used across blocks (heroImage on hero
 * blocks, featuredImage on article blocks, photo on team-member profiles,
 * image on feature/showcase blocks). The document must be loaded at depth ≥ 1
 * so upload relations are populated as objects rather than raw IDs.
 */
const IMAGE_FIELDS = ['heroImage', 'featuredImage', 'photo', 'image'] as const

const extractPageImage = (doc: Partial<Page> | null | undefined): Media | undefined => {
  const layout = (doc as any)?.layout
  if (!Array.isArray(layout) || layout.length === 0) return undefined

  for (const block of layout) {
    if (!block || typeof block !== 'object') continue
    for (const field of IMAGE_FIELDS) {
      const val = (block as Record<string, unknown>)[field]
      if (val && typeof val === 'object' && typeof (val as any).url === 'string') {
        return val as Media
      }
    }
  }
  return undefined
}

/**
 * Builds a Next.js Metadata object for a page or blog article.
 *
 * Title strategy: use the page's own meta.title first, fall back to the
 * page's title field, then the site title. No silent sanitisation — if an
 * editor types a title it appears as-is. The plugin's "Generate" button
 * creates a draft value they can review and edit before saving.
 *
 * Description strategy (three tiers):
 *  1. Page-specific meta.description (SEO tab)
 *  2. Introductory content extracted from the first few layout blocks
 *  3. Site-wide siteDescription from site-settings (final fallback)
 * Pages without any of these omit the description tag rather than emitting
 * a blank or misleading string.
 */
export const generateMeta = async (args: {
  doc: Partial<Page> | null | undefined
  pathname: string
  /** Pass 'article' for blog articles so og:type is set correctly. Defaults to 'website'. */
  ogType?: 'website' | 'article'
}): Promise<Metadata> => {
  const { doc, pathname, ogType = 'website' } = args

  // --- title ---
  let siteTitle = SITE_TITLE_FALLBACK
  let separator = TITLE_SEPARATOR_FALLBACK
  let siteDescription: string | undefined

  try {
    const settings = (await getCachedGlobal('site-settings', 0)()) as any
    siteTitle = settings?.siteTitle?.trim() || siteTitle
    separator = settings?.titleSeparator?.trim() || separator
    siteDescription = settings?.siteDescription?.trim() || undefined
  } catch {
    // keep the fallbacks
  }

  // meta.title comes from the SEO plugin tab; fall through to the page title.
  const titleSource =
    (doc as any)?.meta?.title?.trim() || doc?.title?.trim() || undefined
  const title = buildPageTitle(titleSource, { siteTitle, separator })

  // --- description (three-tier fallback) ---
  const description =
    (doc as any)?.meta?.description?.trim() ||
    extractPageDescription(doc) ||
    siteDescription

  // --- images ---
  const ogImage = getImageURL((doc as any)?.meta?.image ?? extractPageImage(doc))
  const canonicalURL = getCanonicalURL(pathname)

  return {
    title,
    ...(description ? { description } : {}),
    robots: { index: true, follow: true },
    alternates: {
      canonical: canonicalURL,
    },
    openGraph: await mergeOpenGraph({
      title,
      ...(description ? { description } : {}),
      images: [{ url: ogImage }],
      url: canonicalURL,
      ...(ogType === 'article' ? { type: 'article' as const } : {}),
    }),
    twitter: {
      card: 'summary_large_image',
      title,
      ...(description ? { description } : {}),
      images: [ogImage],
    },
  }
}
