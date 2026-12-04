/**
 * Brand literals for HTML metadata.
 *
 * `<meta name="theme-color">` is read by the browser chrome before any CSS is
 * parsed, so its value must be a literal colour — a `var(--ds-*)` reference
 * does not resolve there. That makes this the one place a hex literal is
 * legitimate, and why this file is listed in EXCLUDE_FILE_NAMES in
 * scripts/check-hardcoded-colors.mjs.
 *
 * Keep this in sync with `--e-midnight-950` in src/app/(frontend)/globals.css.
 * Do not import it into components — components use Tailwind tokens.
 */

/** Mirrors `--e-midnight-950`, the brand navy used for browser/PWA chrome. */
export const THEME_COLOR = '#07111f'
