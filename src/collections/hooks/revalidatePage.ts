import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'
import { revalidatePath, revalidateTag } from 'next/cache'

// After busting the cache, pre-warm it so the first real visitor gets a
// cached response rather than triggering an on-demand re-render themselves.

// Per-path debounce: track the last warm time so rapid successive publishes
// (e.g. editor saves 5 times in 3 s) don't fire 5 redundant concurrent fetches.
const lastWarm = new Map<string, number>()
const WARM_DEBOUNCE_MS = 2000

const warmCache = (path: string) => {
  const now = Date.now()
  const last = lastWarm.get(path) ?? 0
  if (now - last < WARM_DEBOUNCE_MS) return
  lastWarm.set(path, now)

  const base = (process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/$/, '')
  fetch(`${base}${path}`, { cache: 'no-store' }).catch((err) => {
    // Non-critical but log so PM2 captures misconfigured SERVER_URL or transient errors.
    console.error(`[warmCache] failed to warm ${path}:`, err instanceof Error ? err.message : err)
  })
}

/**
 * Busts the cache for a page after it is edited.
 *
 * Without this the homepage is prerendered at build time and never changes
 * again: an editor saves in admin, the database updates, and the live page
 * keeps serving the build-time copy until the next deploy. It only looks
 * correct in `next dev`, which does not cache that way — which is exactly why
 * it is easy to miss. The Header and Footer globals have had their own
 * revalidate hooks all along; this is the collection equivalent.
 */
const pathFor = (slug?: string | null) => (slug === 'home' ? '/' : slug ? `/${slug}` : null)

/**
 * Bust BOTH cache layers for a page's slug:
 *  - `revalidatePath` clears the prerendered / ISR route (the full HTML).
 *  - `revalidateTag` clears the `unstable_cache` published-page data (see
 *    `getCachedPageBySlug` in `src/utilities/getCachedDocument.ts`).
 *
 * Both are required. Without the tag bust, `revalidatePath` would regenerate the
 * route but `getCachedPageBySlug` would still return the stale cached document,
 * so the live page would keep showing the old content. The home route does not
 * use the cached fetch, so only its path is revalidated (tag is harmless/no-op).
 */
const revalidateSlug = (slug?: string | null, bustSitemap = false) => {
  const path = pathFor(slug)
  if (path) {
    revalidatePath(path)
    warmCache(path)
  }
  if (slug) revalidateTag(`pages_${slug}`, 'max')
  if (bustSitemap) revalidateTag('pages-sitemap', 'max')
}

export const revalidatePage: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  req,
}) => {
  const { payload, context } = req
  // Standalone scripts (the seeders) have no Next request store, so
  // revalidatePath() throws there and would abort the write.
  if (context?.skipRevalidate) return doc

  // Only bust caches when the PUBLISHED output can have changed. Draft saves —
  // including the 400ms autosaves fired continuously while someone types in
  // the admin panel — leave the published version untouched, so evicting the
  // prerendered route and data cache for them only forces pointless dynamic
  // re-renders for every public visitor (and clears the client router cache,
  // making navigation slow site-wide while anyone is editing).
  const isPublished = doc?._status === 'published'
  const wasPublished = previousDoc?._status === 'published'

  // A draft save (REST `?draft=true` — every admin-panel autosave and "Save
  // Draft" click) writes ONLY to the versions table; the published copy in the
  // main table is untouched, so there is nothing to revalidate. Crucially, a
  // draft saved ON TOP of a published page also arrives here as
  // `previousDoc._status === 'published' && doc._status === 'draft'` — the exact
  // same shape as a real unpublish — so the query flag is the discriminator.
  // Real unpublishes (reject / request-changes via ReviewControls, or the admin
  // Unpublish action) are non-draft updates and keep draft !== 'true'.
  const queryDraft = (req as { query?: { draft?: unknown } })?.query?.draft
  const isDraftSave = queryDraft === 'true' || queryDraft === true

  if (isPublished) {
    // Publish, approve (guard flips _status to published), or an admin edit to
    // a live page — the public content changed, bust it.
    payload.logger.info(`Revalidating page ${pathFor(doc?.slug) ?? '(no slug)'}`)
    // Bust sitemap on first publish (draft→published) so the new URL appears
    // immediately; editing an already-live page doesn't need a sitemap bust.
    const isFirstPublish = !wasPublished
    revalidateSlug(doc?.slug, isFirstPublish)

    // A renamed slug leaves the old URL and old data tag cached, so clear those too.
    if (previousDoc?.slug && previousDoc.slug !== doc?.slug) {
      payload.logger.info(`Revalidating old page path ${pathFor(previousDoc.slug)}`)
      revalidateSlug(previousDoc.slug, true)
    }
  } else if (wasPublished && !isDraftSave) {
    // Unpublish / reject / request-changes on a live page: the cached copy must
    // stop being served, so bust the slug it was published under.
    payload.logger.info(`Revalidating unpublished page ${pathFor(previousDoc?.slug) ?? '(no slug)'}`)
    revalidateSlug(previousDoc?.slug, true)
    if (doc?.slug && doc.slug !== previousDoc?.slug) revalidateSlug(doc.slug)
  }
  // Draft → draft (autosaves, submissions for approval, editor saves): nothing
  // public changed — keep every cache layer intact.

  return doc
}

export const revalidatePageAfterDelete: CollectionAfterDeleteHook = ({
  doc,
  req: { context },
}) => {
  if (context?.skipRevalidate) return doc
  revalidateSlug(doc?.slug, true)
  return doc
}
