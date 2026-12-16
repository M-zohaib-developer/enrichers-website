/**
 * Read-only audit of the existing media library.
 *
 * Applies the same quality rules the upload hook enforces (see
 * `src/hooks/validateImageUpload.ts`) to every image already stored, and
 * prints a report. Writes NOTHING — the point is to see which existing
 * sources are weak before anyone decides whether to replace them.
 *
 *   npx tsx scripts/audit-media.ts
 *   npx tsx scripts/audit-media.ts --json   # machine-readable
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const HARD_MIN_WIDTH = 800
const RECOMMENDED_MIN_WIDTH = 1000
const MAX_FILESIZE_MB = 12
const MIN_BYTES_PER_PIXEL = 0.02
const MIN_ASPECT = 0.25
const MAX_ASPECT = 4

type Warning = { code: string; message: string }

type MediaDoc = {
  id: number | string
  filename?: string | null
  mimeType?: string | null
  width?: number | null
  height?: number | null
  filesize?: number | null
  alt?: string | null
}

function evaluate(doc: MediaDoc): Warning[] {
  const warnings: Warning[] = []
  const { width, height, filesize } = doc

  if (width != null && width < HARD_MIN_WIDTH) {
    warnings.push({ code: 'low-resolution', message: `${width}px wide — below ${HARD_MIN_WIDTH}px floor.` })
  } else if (width != null && width < RECOMMENDED_MIN_WIDTH) {
    warnings.push({ code: 'below-recommended', message: `${width}px wide — below recommended ${RECOMMENDED_MIN_WIDTH}px for hero/full-width use.` })
  }
  if (filesize != null && filesize > MAX_FILESIZE_MB * 1024 * 1024) {
    warnings.push({ code: 'large-source', message: `${(filesize / 1024 / 1024).toFixed(1)} MB source.` })
  }
  if (width && height && filesize) {
    const bpp = filesize / (width * height)
    if (bpp < MIN_BYTES_PER_PIXEL && filesize > 20_000) {
      warnings.push({ code: 'likely-blurry', message: `Heavy compression (${bpp.toFixed(3)} B/px).` })
    }
  }
  if (width && height) {
    const aspect = width / height
    if (aspect > MAX_ASPECT || aspect < MIN_ASPECT) {
      warnings.push({ code: 'unusual-aspect', message: `Aspect ratio ${aspect.toFixed(2)}:1.` })
    }
  }
  return warnings
}

async function main() {
  const asJson = process.argv.includes('--json')
  const payload = await getPayload({ config })

  // One page at a time — a library of 1000+ images shouldn't be loaded flat.
  const limit = 100
  let page = 1
  const flagged: Array<{ doc: MediaDoc; warnings: Warning[] }> = []
  let scanned = 0

  while (true) {
    const result = await payload.find({
      collection: 'media',
      limit,
      page,
      depth: 0,
      overrideAccess: true,
    })
    for (const raw of result.docs as MediaDoc[]) {
      if (!raw.mimeType?.startsWith('image/')) continue
      scanned += 1
      const warnings = evaluate(raw)
      if (warnings.length > 0) flagged.push({ doc: raw, warnings })
    }
    if (page >= result.totalPages) break
    page += 1
  }

  if (asJson) {
    process.stdout.write(JSON.stringify({ scanned, flagged }, null, 2) + '\n')
  } else {
    console.log(`Scanned ${scanned} images. ${flagged.length} flagged.\n`)
    for (const { doc, warnings } of flagged) {
      console.log(`• ${doc.filename ?? doc.id} — ${doc.width ?? '?'}×${doc.height ?? '?'}  ${doc.filesize ? `${(doc.filesize / 1024).toFixed(0)}KB` : ''}`)
      for (const warning of warnings) {
        console.log(`    [${warning.code}] ${warning.message}`)
      }
    }
  }

  process.exit(0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
