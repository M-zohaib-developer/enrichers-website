/**
 * Single source of truth for the site's public origin.
 *
 * This value drives every absolute URL the site emits for SEO: canonical tags,
 * Open Graph / Twitter URLs, JSON-LD @id and url fields, the sitemap, and
 * /llms.txt.
 *
 * It was previously duplicated as a hardcoded literal across six files, and one
 * of them (generateMeta's CANONICAL_ORIGIN) ignored the env var entirely — so
 * canonical tags kept pointing at a domain that served a different site. Keep
 * this as the only definition.
 *
 * NOTE: this is NOT used for media URLs. Payload deliberately returns relative
 * media paths so images resolve against whatever origin serves the page — see
 * the note at the top of src/payload.config.ts.
 */

/** Public origin, no trailing slash. Set NEXT_PUBLIC_SERVER_URL to override. */
export const SITE_ORIGIN = (
  process.env.NEXT_PUBLIC_SERVER_URL || 'https://enrichers-final.innovidio.com'
).replace(/\/$/, '')

/** Absolute URL for a path on this site. `getAbsoluteURL('/faqs')` → `https://…/faqs` */
export const getAbsoluteURL = (pathname: string): string => {
  const path = pathname.startsWith('/') ? pathname : `/${pathname}`
  return new URL(path, SITE_ORIGIN).toString()
}
