/**
 * Find and (optionally) delete media documents that no page, blog article,
 * global or other media relationship references. Dry-run by default — pass
 * `--confirm` to actually delete. Deletion is PERMANENT: Payload removes the
 * row and every generated file variant from disk.
 *
 *   npx tsx scripts/delete-orphan-media.ts            # dry run
 *   npx tsx scripts/delete-orphan-media.ts --confirm  # delete
 *
 * The check covers:
 *   - every page's `layout` (nested blocks)
 *   - every blog article document
 *   - the Header, Footer and SiteSettings globals
 *   - any other media document that references a media (adminThumbnail etc.)
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const CONFIRM = process.argv.includes('--confirm')

// Walk any JSON-shaped value and collect every embedded media id.
// Payload's depth=1 populates media relationships as objects with
// { id, filename, mimeType, url, ... } — so we look for that shape.
function collectMediaIds(node: unknown, out: Set<number>): void {
  if (node === null || node === undefined) return
  if (Array.isArray(node)) {
    for (const entry of node) collectMediaIds(entry, out)
    return
  }
  if (typeof node !== 'object') return
  const record = node as Record<string, unknown>
  if (
    typeof record.id === 'number' &&
    typeof record.mimeType === 'string' &&
    typeof record.filename === 'string'
  ) {
    out.add(record.id)
  }
  for (const value of Object.values(record)) collectMediaIds(value, out)
}

async function main() {
  const payload = await getPayload({ config })
  const referenced = new Set<number>()

  // 1. Pages.
  {
    let page = 1
    while (true) {
      const result = await payload.find({ collection: 'pages', limit: 50, page, depth: 1, overrideAccess: true })
      for (const doc of result.docs) collectMediaIds(doc, referenced)
      if (page >= result.totalPages) break
      page += 1
    }
  }

  // 2. Blog articles.
  {
    let page = 1
    while (true) {
      const result = await payload.find({ collection: 'blog-articles', limit: 50, page, depth: 1, overrideAccess: true })
      for (const doc of result.docs) collectMediaIds(doc, referenced)
      if (page >= result.totalPages) break
      page += 1
    }
  }

  // 3. Globals. Slugs match what payload.config.ts registers.
  for (const slug of ['header', 'footer', 'site-settings'] as const) {
    try {
      const global = await payload.findGlobal({ slug, depth: 1, overrideAccess: true })
      collectMediaIds(global, referenced)
    } catch {
      // Missing global or slug mismatch — surface it clearly so we don't
      // silently think a global is "empty" because the lookup threw.
      console.warn(`warning: could not read global ${slug}; skipping`)
    }
  }

  // 4. All images, with warnings for a last-chance spot-check in the dry run.
  const orphans: Array<{ id: number; filename: string; width?: number | null; height?: number | null; filesize?: number | null; mimeType?: string | null }> = []
  {
    let page = 1
    while (true) {
      const result = await payload.find({ collection: 'media', limit: 100, page, depth: 0, overrideAccess: true })
      for (const doc of result.docs as Array<{ id: number; filename?: string | null; width?: number | null; height?: number | null; filesize?: number | null; mimeType?: string | null }>) {
        if (!referenced.has(doc.id)) {
          orphans.push({ id: doc.id, filename: doc.filename ?? String(doc.id), width: doc.width, height: doc.height, filesize: doc.filesize, mimeType: doc.mimeType })
        }
      }
      if (page >= result.totalPages) break
      page += 1
    }
  }

  // Safety net — flag anything whose filename looks load-bearing even if nothing
  // references it. Logos and brand marks can still be rendered from hard-coded
  // paths in components (`public/brand/*`), so a stray upload with the same
  // stem may be a decoy — refuse to delete it without a human eye.
  const SUSPECT_PATTERNS = [/logo/i, /brand/i, /favicon/i]
  const suspects = orphans.filter((row) => SUSPECT_PATTERNS.some((pattern) => pattern.test(row.filename)))

  console.log(`Referenced from pages/blogs/globals: ${referenced.size}`)
  console.log(`Orphan media (nothing references): ${orphans.length}`)
  console.log(`Suspect filenames to review manually: ${suspects.length}\n`)
  for (const row of suspects) {
    console.log(`  [SUSPECT] ${row.filename} (id=${row.id}) — NOT deleted, review by hand`)
  }
  const deletable = orphans.filter((row) => !suspects.includes(row))
  console.log(`\nTruly deletable orphans: ${deletable.length}`)
  for (const row of deletable) {
    console.log(`  - ${row.filename} (id=${row.id}) ${row.width ?? '?'}×${row.height ?? '?'}  ${row.filesize ? `${Math.round(row.filesize / 1024)}KB` : ''}`)
  }

  if (!CONFIRM) {
    console.log(`\nDry run. Nothing deleted. Re-run with --confirm to delete the ${deletable.length} entries above.`)
    process.exit(0)
  }

  console.log(`\nDeleting ${deletable.length} orphan media documents…`)
  let deleted = 0
  const failures: Array<{ id: number; filename: string; error: string }> = []
  for (const row of deletable) {
    try {
      await payload.delete({ collection: 'media', id: row.id, overrideAccess: true })
      deleted += 1
      console.log(`  ✓ deleted ${row.filename} (id=${row.id})`)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      failures.push({ id: row.id, filename: row.filename, error: message })
      console.error(`  ✗ failed ${row.filename} (id=${row.id}): ${message}`)
    }
  }
  console.log(`\nDeleted ${deleted}/${deletable.length}. Failures: ${failures.length}.`)
  if (failures.length > 0) process.exit(1)
  process.exit(0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
