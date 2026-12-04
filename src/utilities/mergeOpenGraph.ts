import type { Metadata } from 'next'

import { getCachedGlobal } from './getGlobals'
import { SITE_TITLE_FALLBACK, SITE_NAME_FALLBACK } from './siteTitle'

const DEFAULT_OG_IMAGE = '/brand/enrichers-logo-enhanced.png'

/**
 * Merges per-page Open Graph values over the site-wide defaults read from
 * the site-settings global (Settings → Site Identity in the admin).
 *
 * Async because the defaults come from the DB, not from constants, so an
 * admin can change the site name or default share text without a redeploy.
 */
export const mergeOpenGraph = async (
  og?: Metadata['openGraph'],
): Promise<Metadata['openGraph']> => {
  let siteTitle = SITE_TITLE_FALLBACK
  let siteName = SITE_NAME_FALLBACK
  let description: string | undefined

  try {
    const settings = (await getCachedGlobal('site-settings', 0)()) as any
    siteTitle = settings?.siteTitle?.trim() || siteTitle
    siteName = settings?.siteName?.trim() || siteName
    description = settings?.siteDescription?.trim() || undefined
  } catch {
    // keep the fallbacks — metadata must never 500 the page
  }

  const defaults: Metadata['openGraph'] = {
    type: 'website',
    locale: 'en_PK',
    siteName,
    title: siteTitle,
    ...(description ? { description } : {}),
    images: [{ url: DEFAULT_OG_IMAGE }],
  }

  return {
    ...defaults,
    ...og,
    // A present-but-empty description must fall through to the site default
    // rather than blanking out the OG tag.
    description: (og as any)?.description || defaults.description,
    images: (og as any)?.images ?? defaults.images,
  }
}
