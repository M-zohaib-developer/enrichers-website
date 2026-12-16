/**
 * Read-only replacement list for the media library.
 *
 * Joins three things for every image currently stored:
 *   1. The audit warnings from `audit-media` (low resolution, likely blurry,
 *      unusual aspect, large source).
 *   2. Where the image is actually used — every (page, block, field) tuple
 *      inside page layouts that references it.
 *   3. The ImageGuide-recommended source dimensions for the block it feeds.
 *
 * Writes two files under `scripts/reports/`:
 *   - `media-replacement.csv`  — one row per (image × usage) with warning tags
 *   - `media-replacement.json` — same data, machine-readable
 *
 * Nothing in the database is modified. The point is to give editors a
 * concrete punch list: "re-export these N files at these dimensions."
 *
 *   npx tsx scripts/media-replacement-list.ts
 */
import 'dotenv/config'
import { mkdirSync, writeFileSync } from 'fs'
import { join } from 'path'
import { getPayload } from 'payload'
import config from '../src/payload.config'

// Same thresholds as the upload hook and audit-media script. Keeping the
// numbers in one place would mean a shared module; for now they are
// deliberately duplicated because the hook can't import from scripts and the
// script shouldn't depend on hook runtime behaviour.
const HARD_MIN_WIDTH = 800
const RECOMMENDED_MIN_WIDTH = 1000
const MAX_FILESIZE_MB = 12
const MIN_BYTES_PER_PIXEL = 0.02
const MIN_ASPECT = 0.25
const MAX_ASPECT = 4

// Recommended dimensions per block — copied from each schema's ImageGuide
// clientProps. Keyed by blockType so a block that places multiple images
// into one grid still gets the same target (the ImageGuide value is the
// same across heroImage/heroImages inside each schema).
const BLOCK_RECOMMENDED: Record<string, string> = {
  marketHero: '1600 × 1280',
  serviceHero: '1600 × 1480',
  knowledgeHero: '1000 × 1000',
  articleDetail: '800 × 600',
  focusAreasGrid: '800 × 450',
  destinationLocationShowcase: '1200 × 900',
  platformDownloads: '800 × 600',
  hospitalityExperienceGrid: '700 × 400',
  imageTextFeature: '1200 × 675',
  skarduHotelFeature: '1200 × 900',
  immersiveMediaGallery: '1920 × 960',
  marketResearchCards: '900 × 1260',
  productRange: '960 × 640',
  consultationShowcase: '1200 × 800',
  teamGrid: '600 × 750',
  teamMemberProfile: '800 × 1000',
  researchLibrary: '800 × 600',
  videoTextFeature: '1280 × 800',
  agricultureFeature: '1200 × 800',
  founderStatement: '800 × 1000',
  groupBusinessExplorer: '800 × 1000',
}

type MediaDoc = {
  id: number
  filename?: string | null
  mimeType?: string | null
  width?: number | null
  height?: number | null
  filesize?: number | null
  alt?: string | null
}

type Warning = { code: string; message: string }

type Usage = {
  pageId: number | string
  pageSlug: string
  pageTitle?: string | null
  blockType: string
  fieldPath: string
  recommended: string | null
}

function evaluate(doc: MediaDoc): Warning[] {
  const warnings: Warning[] = []
  const { width, height, filesize } = doc
  if (width != null && width < HARD_MIN_WIDTH) {
    warnings.push({ code: 'low-resolution', message: `${width}px < ${HARD_MIN_WIDTH}px floor` })
  } else if (width != null && width < RECOMMENDED_MIN_WIDTH) {
    warnings.push({ code: 'below-recommended', message: `${width}px < recommended ${RECOMMENDED_MIN_WIDTH}px` })
  }
  if (filesize != null && filesize > MAX_FILESIZE_MB * 1024 * 1024) {
    warnings.push({ code: 'large-source', message: `${(filesize / 1024 / 1024).toFixed(1)} MB` })
  }
  if (width && height && filesize) {
    const bpp = filesize / (width * height)
    if (bpp < MIN_BYTES_PER_PIXEL && filesize > 20_000) {
      warnings.push({ code: 'likely-blurry', message: `${bpp.toFixed(3)} B/px` })
    }
  }
  if (width && height) {
    const aspect = width / height
    if (aspect > MAX_ASPECT || aspect < MIN_ASPECT) {
      warnings.push({ code: 'unusual-aspect', message: `${aspect.toFixed(2)}:1` })
    }
  }
  return warnings
}

// A media reference in a page layout can be a raw numeric id or an object
// with .id (depth > 0). Recurse through arrays/objects and record every
// hit together with the block type it sits inside and the dotted path.
function collectMediaRefs(
  node: unknown,
  blockType: string | null,
  path: string[],
  out: Array<{ mediaId: number; blockType: string; fieldPath: string }>,
): void {
  if (node === null || node === undefined) return
  if (Array.isArray(node)) {
    node.forEach((entry, index) => collectMediaRefs(entry, blockType, [...path, String(index)], out))
    return
  }
  if (typeof node !== 'object') return
  const record = node as Record<string, unknown>
  // A block boundary — descend and relabel the blockType from here down.
  const nextBlockType = typeof record.blockType === 'string' ? record.blockType : blockType
  for (const [key, value] of Object.entries(record)) {
    if (key === 'blockType' || key === 'id' || key === 'blockName') continue
    // A media object has { id, url, filename, mimeType, ... }. Detect by the
    // presence of either `mimeType` + `filename` (depth=1) or numeric
    // relationship values that lead to one.
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const maybe = value as Record<string, unknown>
      if (typeof maybe.id === 'number' && typeof maybe.mimeType === 'string' && typeof maybe.filename === 'string') {
        if (nextBlockType) out.push({ mediaId: maybe.id, blockType: nextBlockType, fieldPath: [...path, key].join('.') })
        // Fall through — the object itself may contain nested media (e.g. thumbnail)
      }
    }
    collectMediaRefs(value, nextBlockType, [...path, key], out)
  }
}

async function main() {
  const payload = await getPayload({ config })

  // 1. Load every image.
  const media = new Map<number, MediaDoc>()
  {
    let page = 1
    const limit = 100
    while (true) {
      const result = await payload.find({ collection: 'media', limit, page, depth: 0, overrideAccess: true })
      for (const raw of result.docs as MediaDoc[]) {
        if (raw.mimeType?.startsWith('image/')) media.set(raw.id, raw)
      }
      if (page >= result.totalPages) break
      page += 1
    }
  }

  // 2. Walk every page's layout to record usage per media id.
  const usages = new Map<number, Usage[]>()
  {
    let page = 1
    const limit = 50
    while (true) {
      const result = await payload.find({ collection: 'pages', limit, page, depth: 1, overrideAccess: true })
      for (const doc of result.docs as unknown as Record<string, unknown>[]) {
        const hits: Array<{ mediaId: number; blockType: string; fieldPath: string }> = []
        collectMediaRefs(doc.layout, null, [], hits)
        for (const hit of hits) {
          const list = usages.get(hit.mediaId) ?? []
          list.push({
            pageId: doc.id as number,
            pageSlug: String(doc.slug ?? ''),
            pageTitle: (doc.title as string | null) ?? null,
            blockType: hit.blockType,
            fieldPath: hit.fieldPath,
            recommended: BLOCK_RECOMMENDED[hit.blockType] ?? null,
          })
          usages.set(hit.mediaId, list)
        }
      }
      if (page >= result.totalPages) break
      page += 1
    }
  }

  // 3. Build rows: one per (image × usage), or one per orphan image.
  type Row = {
    filename: string
    mediaId: number
    currentWidth: number | null
    currentHeight: number | null
    filesizeKB: number | null
    aspect: number | null
    warningCodes: string[]
    warningDetail: string
    pageSlug: string
    blockType: string
    fieldPath: string
    recommended: string | null
    needsReplacement: boolean
  }

  const rows: Row[] = []
  for (const image of media.values()) {
    const warnings = evaluate(image)
    const warningCodes = warnings.map((w) => w.code)
    const warningDetail = warnings.map((w) => `${w.code}: ${w.message}`).join('; ')
    const needs = warningCodes.includes('low-resolution') || warningCodes.includes('likely-blurry')
    const uses = usages.get(image.id) ?? []
    if (uses.length === 0) {
      rows.push({
        filename: image.filename ?? String(image.id),
        mediaId: image.id,
        currentWidth: image.width ?? null,
        currentHeight: image.height ?? null,
        filesizeKB: image.filesize ? Math.round(image.filesize / 1024) : null,
        aspect: image.width && image.height ? Number((image.width / image.height).toFixed(3)) : null,
        warningCodes,
        warningDetail,
        pageSlug: '(unused in page layouts)',
        blockType: '',
        fieldPath: '',
        recommended: null,
        needsReplacement: needs,
      })
      continue
    }
    for (const use of uses) {
      rows.push({
        filename: image.filename ?? String(image.id),
        mediaId: image.id,
        currentWidth: image.width ?? null,
        currentHeight: image.height ?? null,
        filesizeKB: image.filesize ? Math.round(image.filesize / 1024) : null,
        aspect: image.width && image.height ? Number((image.width / image.height).toFixed(3)) : null,
        warningCodes,
        warningDetail,
        pageSlug: use.pageSlug,
        blockType: use.blockType,
        fieldPath: use.fieldPath,
        recommended: use.recommended,
        needsReplacement: needs,
      })
    }
  }

  // Sort: needs-replacement first (grouped by block), then clean rows.
  rows.sort((a, b) => {
    if (a.needsReplacement !== b.needsReplacement) return a.needsReplacement ? -1 : 1
    if (a.blockType !== b.blockType) return a.blockType.localeCompare(b.blockType)
    return a.filename.localeCompare(b.filename)
  })

  // 4. Write reports.
  const outDir = join(process.cwd(), 'scripts', 'reports')
  mkdirSync(outDir, { recursive: true })

  const csvHeaders = [
    'filename',
    'mediaId',
    'current_w',
    'current_h',
    'filesize_kb',
    'aspect',
    'warnings',
    'needs_replacement',
    'page_slug',
    'block_type',
    'field_path',
    'recommended_dimensions',
  ]
  const escape = (value: unknown) => {
    const string = value === null || value === undefined ? '' : String(value)
    return /[",\n]/.test(string) ? `"${string.replace(/"/g, '""')}"` : string
  }
  const csv =
    csvHeaders.join(',') +
    '\n' +
    rows
      .map((row) =>
        [
          row.filename,
          row.mediaId,
          row.currentWidth,
          row.currentHeight,
          row.filesizeKB,
          row.aspect,
          row.warningCodes.join('|'),
          row.needsReplacement ? 'yes' : 'no',
          row.pageSlug,
          row.blockType,
          row.fieldPath,
          row.recommended,
        ]
          .map(escape)
          .join(','),
      )
      .join('\n')

  writeFileSync(join(outDir, 'media-replacement.csv'), csv + '\n', 'utf8')
  writeFileSync(join(outDir, 'media-replacement.json'), JSON.stringify({ generatedAt: new Date().toISOString(), rows }, null, 2), 'utf8')

  const needing = rows.filter((row) => row.needsReplacement)
  const uniqueNeeding = new Set(needing.map((row) => row.mediaId)).size
  const uniqueTotal = media.size
  console.log(`Scanned ${uniqueTotal} images across ${rows.length} usage rows.`)
  console.log(`${uniqueNeeding} images flagged for replacement (low-resolution or likely-blurry).`)
  console.log(`\nReports written:`)
  console.log(`  ${join(outDir, 'media-replacement.csv')}`)
  console.log(`  ${join(outDir, 'media-replacement.json')}`)

  process.exit(0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
