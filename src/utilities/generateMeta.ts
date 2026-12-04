import type { Metadata } from 'next'

import type { Media, Page } from '../payload-types'
import { getCachedGlobal } from './getGlobals'
import { mergeOpenGraph } from './mergeOpenGraph'
import {
  buildPageTitle,
  sanitizeSeoText,
  SITE_TITLE_FALLBACK,
  TITLE_SEPARATOR_FALLBACK,
} from './siteTitle'

/**
 * Per-page keyword arrays, hardcoded in code — these never require admin input
 * and ensure every important page is discoverable even on a fresh database.
 *
 * Rules:
 *  - Use lowercase, comma-separated search phrases people actually type.
 *  - Include the brand name on every high-value page.
 *  - Put the most specific phrase first (long-tail wins over head terms).
 *  - No outcome promises — "guaranteed returns" etc. are a compliance violation.
 */
const KEYWORDS_BY_PATH: Record<string, string[]> = {
  '/': [
    'Enrichers Investment Group',
    'Enrichers',
    'EIG Pakistan',
    'investment company Pakistan',
    'investment company Lahore',
    'SECP regulated broker Pakistan',
    'licensed broker Pakistan',
    'PMEX broker Pakistan',
    'PSX broker Pakistan',
    'open trading account Pakistan',
    'financial markets Pakistan',
    'Pakistan stock market broker',
    'commodity trading Pakistan',
    'gold trading Pakistan',
    'oil trading Pakistan',
    'US stocks trading Pakistan',
  ],
  '/stock-broking': [
    'PSX broker Pakistan',
    'stock broker Pakistan',
    'Pakistan Stock Exchange broker',
    'open PSX account Pakistan',
    'stock trading account Pakistan',
    'stock market broker Pakistan',
    'online stock trading Pakistan',
    'share trading Pakistan',
    'equity broker Pakistan',
    'licensed stock broker Pakistan',
    'Enrichers PSX broker',
    'Enrichers stock broking',
  ],
  '/commodity-brokerage': [
    'PMEX broker Pakistan',
    'commodity broker Pakistan',
    'licensed PMEX broker',
    'commodity futures trading Pakistan',
    'Pakistan Mercantile Exchange broker',
    'gold futures broker Pakistan',
    'silver trading Pakistan',
    'crude oil trading Pakistan',
    'currency trading Pakistan',
    'regulated commodity broker Pakistan',
    'Enrichers PMEX broker',
    'Enrichers commodity brokerage',
  ],
  '/open-account': [
    'open trading account Pakistan',
    'open PSX account Pakistan',
    'open PMEX account Pakistan',
    'trading account Pakistan',
    'online trading account Pakistan',
    'stock market account Pakistan',
    'commodity trading account Pakistan',
    'open brokerage account Pakistan',
    'open investment account Pakistan',
    'Enrichers trading account',
  ],
  '/about-us': [
    'about Enrichers Investment Group',
    'Enrichers company profile',
    'Enrichers Lahore',
    'SECP licensed broker Pakistan',
    'investment group Pakistan',
    'brokerage company Pakistan',
    'financial services Pakistan',
    'Enrichers history',
    'Enrichers Investment Group EIG',
  ],
  '/contact-us': [
    'contact Enrichers Investment Group',
    'Enrichers contact number',
    'Enrichers Lahore office',
    'investment broker contact Pakistan',
    'PMEX broker contact',
    'PSX broker contact',
    'Enrichers phone number',
    'Enrichers whatsapp',
  ],
  '/regulation': [
    'SECP licensed broker Pakistan',
    'regulated broker Pakistan',
    'PMEX member Pakistan',
    'PSX member Pakistan',
    'Enrichers SECP registration',
    'broker regulation Pakistan',
    'financial regulator Pakistan',
    'compliant broker Pakistan',
  ],
  '/disclaimer': [
    'investment risk disclaimer Pakistan',
    'trading risk disclaimer',
    'Enrichers disclaimer',
    'SECP licensed disclaimer',
    'financial risk notice Pakistan',
  ],
  '/privacy-policy': [
    'Enrichers privacy policy',
    'investment broker privacy Pakistan',
    'data protection broker Pakistan',
  ],
  '/terms-of-use': [
    'Enrichers terms of use',
    'broker terms and conditions Pakistan',
    'trading platform terms Pakistan',
  ],
  '/complaints': [
    'Enrichers complaints',
    'broker complaint Pakistan',
    'SECP complaint procedure Pakistan',
    'investment complaint Pakistan',
  ],
  '/faqs': [
    'investment FAQ Pakistan',
    'trading FAQ Pakistan',
    'how to invest in Pakistan',
    'trading questions Pakistan',
    'Enrichers FAQ',
    'stock trading questions Pakistan',
    'commodity trading questions Pakistan',
  ],
  '/download-metatrader-5-for-your-device': [
    'download MetaTrader 5 Pakistan',
    'MT5 download Pakistan',
    'MetaTrader 5 app Pakistan',
    'MT5 mobile app',
    'trading platform Pakistan',
    'MT5 for iPhone Pakistan',
    'MT5 for Android Pakistan',
    'MT5 for Windows Pakistan',
    'Enrichers MT5',
  ],
  '/mt5-app': [
    'MetaTrader 5 app Pakistan',
    'MT5 mobile trading Pakistan',
    'trading app Pakistan',
    'MT5 iOS Android Pakistan',
    'Enrichers trading app',
  ],
  '/latest-insight': [
    'market research Pakistan',
    'investment insights Pakistan',
    'financial research Pakistan',
    'stock market analysis Pakistan',
    'commodity market analysis Pakistan',
    'Enrichers market insights',
    'Pakistan market reports',
  ],
  '/blogs': [
    'investment articles Pakistan',
    'trading articles Pakistan',
    'financial education Pakistan',
    'investment blog Pakistan',
    'stock market blog Pakistan',
    'Enrichers blog',
  ],
  '/agriculture': [
    'agriculture investment Pakistan',
    'corporate farming Pakistan',
    'agricultural sector Pakistan',
    'Enrichers agriculture',
    'farm investment Pakistan',
    'agri business Pakistan',
  ],
  '/school-of-agriculture-research-centre': [
    'agriculture research centre Pakistan',
    'farm research Pakistan',
    'agricultural science Pakistan',
    'Enrichers agriculture research',
    'smart farming Pakistan',
  ],
  '/arid-land-development': [
    'arid land development Pakistan',
    'barren land investment Pakistan',
    'land development Pakistan',
    'Enrichers land development',
    'reclaim barren land Pakistan',
  ],
  '/real-estate': [
    'real estate investment Pakistan',
    'property investment Pakistan',
    'Enrichers real estate',
    'real estate Pakistan',
  ],
  '/tourism-hospitality': [
    'tourism investment Pakistan',
    'hospitality investment Pakistan',
    'Enrichers tourism',
    'Pakistan tourism investment',
    'hotel investment Pakistan',
  ],
  '/skardu-riverside-hotel': [
    'Skardu Riverside Hotel',
    'hotel Skardu Pakistan',
    'luxury hotel Skardu',
    'investment Skardu hotel',
    'Enrichers Skardu hotel',
    'hotel project Skardu',
  ],
  '/business-brokerage': [
    'business brokerage Pakistan',
    'business broker Lahore',
    'buy sell business Pakistan',
    'M&A Pakistan',
    'Enrichers business brokerage',
  ],
  '/enrichers-team': [
    'Enrichers Investment Group team',
    'Enrichers management team',
    'Enrichers staff Pakistan',
    'investment group team Pakistan',
  ],
  '/careers': [
    'careers Enrichers Investment Group',
    'jobs investment company Pakistan',
    'finance jobs Lahore',
    'broker jobs Pakistan',
    'Enrichers jobs',
  ],
  '/financial-glossary': [
    'financial terms Pakistan',
    'investment glossary Pakistan',
    'trading glossary Pakistan',
    'stock market terms Pakistan',
    'commodity terms Pakistan',
    'finance dictionary Pakistan',
  ],
  '/video-gallery': [
    'Enrichers videos',
    'investment group video Pakistan',
    'Enrichers Investment Group gallery',
  ],
  '/aibi': [
    'AiBi Management Consultancies',
    'business consultancy Pakistan',
    'management consultancy Lahore',
    'Enrichers AiBi',
  ],
  '/strategicpartner': [
    'strategic partner Enrichers',
    'investment partnership Pakistan',
    'business partnership Enrichers',
    'partner with investment group Pakistan',
  ],
}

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
    siteDescription = sanitizeSeoText(settings?.siteDescription) || undefined
  } catch {
    // keep the fallbacks
  }

  // sanitizeSeoText strips any compliance-violating copy before the fallback
  // chain runs — a banned meta.title must not shadow a clean doc.title.
  const titleSource =
    sanitizeSeoText((doc as any)?.meta?.title) ||
    sanitizeSeoText(doc?.title) ||
    undefined
  const title = buildPageTitle(titleSource, { siteTitle, separator })

  // --- description (three-tier fallback) ---
  const description =
    sanitizeSeoText((doc as any)?.meta?.description) ||
    extractPageDescription(doc) ||
    siteDescription

  // --- images ---
  const ogImage = getImageURL((doc as any)?.meta?.image ?? extractPageImage(doc))
  const canonicalURL = getCanonicalURL(pathname)

  // --- keywords: code-level map, never requires admin input ---
  const keywords = KEYWORDS_BY_PATH[pathname]

  // --- article timestamps (og:type article only) ---
  const publishedTime =
    ogType === 'article' && typeof (doc as any)?.publishedAt === 'string'
      ? (doc as any).publishedAt
      : undefined
  const modifiedTime =
    ogType === 'article' && typeof (doc as any)?.updatedAt === 'string'
      ? (doc as any).updatedAt
      : undefined

  return {
    title,
    ...(description ? { description } : {}),
    ...(keywords ? { keywords } : {}),
    robots: { index: true, follow: true },
    alternates: {
      canonical: canonicalURL,
    },
    openGraph: await mergeOpenGraph({
      title,
      ...(description ? { description } : {}),
      images: [{ url: ogImage }],
      url: canonicalURL,
      ...(ogType === 'article'
        ? {
            type: 'article' as const,
            ...(publishedTime ? { publishedTime } : {}),
            ...(modifiedTime ? { modifiedTime } : {}),
          }
        : {}),
    }),
    twitter: {
      card: 'summary_large_image',
      title,
      ...(description ? { description } : {}),
      images: [ogImage],
    },
  }
}
