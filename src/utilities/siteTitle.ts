/**
 * Pure title helpers — no Payload config import.
 *
 * Both the seoPlugin generateTitle callback (which is part of payload.config.ts)
 * and the frontend generateMeta utility need these. Keeping this file free of
 * any @payload-config import prevents a circular dependency.
 */

export const SITE_TITLE_FALLBACK = 'Enrichers Investment Group (EIG)'
export const SITE_NAME_FALLBACK = 'Enrichers'
export const TITLE_SEPARATOR_FALLBACK = '-'

/**
 * Compliance guard for a regulated broker: metadata must never carry an
 * outcome promise — "guaranteed", "risk-free", "safe" — regardless of who
 * typed the copy into the CMS. A match discards the whole string; the caller
 * falls through to the next fallback rather than publishing misleading copy.
 */
const RISK_WORDING = /\b(guarantee(?:d)?|risk[- ]?free|safe(?:ly)?)\b/i

export const sanitizeSeoText = (text: string | null | undefined): string | undefined => {
  const trimmed = text?.trim()
  if (!trimmed) return undefined
  return RISK_WORDING.test(trimmed) ? undefined : trimmed
}

/** Google truncates a result title around this length. */
export const MAX_TITLE_LENGTH = 60

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Returns true when the page title already contains the site name, so we don't
 * append it a second time and produce "About - Enrichers - Enrichers".
 *
 * Uses non-alphanumeric lookaround rather than \b so a site title that ends
 * with punctuation (e.g. "(EIG)") still matches. Case-insensitive.
 */
const carriesSiteTitle = (title: string, siteTitle: string): boolean => {
  if (!siteTitle.trim()) return false
  return new RegExp(
    `(?<![A-Za-z0-9])${escapeRegExp(siteTitle.trim())}(?![A-Za-z0-9])`,
    'i',
  ).test(title)
}

/** Cuts at the last whole word within budget rather than mid-word. */
const truncateAtWord = (text: string, max: number): string => {
  if (text.length <= max) return text
  const ellipsis = '…'
  const budget = Math.max(max - ellipsis.length, 0)
  const slice = text.slice(0, budget)
  const lastSpace = slice.lastIndexOf(' ')
  const cut = lastSpace > budget * 0.6 ? slice.slice(0, lastSpace) : slice
  return `${cut.trimEnd()}${ellipsis}`
}

/**
 * Builds the full <title> tag value.
 *
 * Rules:
 *  - Home page (slug "home") or when docTitle equals the site title → bare site title.
 *  - Title already contains the site name → use as-is (truncated).
 *  - Otherwise → "Page Name <sep> Site Title" (truncated).
 */
export const buildPageTitle = (
  docTitle: string | null | undefined,
  { siteTitle, separator }: { siteTitle: string; separator: string },
): string => {
  const name = docTitle?.trim()
  if (!name || name.toLowerCase() === 'home' || name === siteTitle) {
    return truncateAtWord(siteTitle, MAX_TITLE_LENGTH)
  }
  if (carriesSiteTitle(name, siteTitle)) return truncateAtWord(name, MAX_TITLE_LENGTH)

  const full = `${name} ${separator} ${siteTitle}`
  if (full.length <= MAX_TITLE_LENGTH) return full

  const suffix = ` ${separator} ${siteTitle}`
  const budget = MAX_TITLE_LENGTH - suffix.length
  if (budget < 12) return truncateAtWord(full, MAX_TITLE_LENGTH)

  return `${truncateAtWord(name, budget)}${suffix}`
}
