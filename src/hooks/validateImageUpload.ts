import type { CollectionBeforeChangeHook } from 'payload'

// Resolution floor. Anything narrower than this will look soft even at a
// one-column mobile width on a retina screen, and "sharpening" by resizing a
// small source up is a lie we refuse to tell.
const HARD_MIN_WIDTH = 800
// Soft floor — hero and full-bleed uses want at least this. Below it we warn
// but still accept, because an editor may knowingly use a narrow decorative
// image inside a sidebar. 1000 matches the smallest Editor Guide hero spec.
const RECOMMENDED_MIN_WIDTH = 1000
// Keep editors from parking 40MB TIFFs in the library. The upload still
// succeeds; we just flag the size so someone can re-export it.
const MAX_FILESIZE_MB = 12
// Heavily-under-compressed JPEG/PNG (bytes per pixel below this) usually look
// blurry. Modern WebP at quality 75 legitimately sits around 0.03–0.05 bpp,
// so a 0.08 floor fires false positives on every optimised hero. 0.02 catches
// only clearly-destroyed sources.
const MIN_BYTES_PER_PIXEL = 0.02
// Block-level crops stay sane within roughly 1:4..4:1. Outside that range the
// image almost always ends up letterboxed; worth asking the editor.
const MIN_ASPECT = 0.25
const MAX_ASPECT = 4

type Warning = { code: string; message: string }

/**
 * Validates newly-uploaded images against size, format and quality floors,
 * then records a readable report on the media document. Nothing is cropped,
 * stretched or regenerated — the hook is diagnostic, not destructive. The
 * original file is kept exactly as uploaded; this just writes warnings into
 * an admin-visible field so the editor can replace a weak source before it
 * ships to production.
 */
export const validateImageUpload: CollectionBeforeChangeHook = async ({ data, req }) => {
  const file = req.file
  if (!file || !file.mimetype?.startsWith('image/')) return data

  let width = typeof data.width === 'number' ? data.width : null
  let height = typeof data.height === 'number' ? data.height : null
  const filesize = typeof data.filesize === 'number' ? data.filesize : file.size ?? null

  // Payload populates width/height on the upload path, but on edge cases
  // (custom upload wrappers, older clients) they can be missing. Read them
  // straight from the buffer so the warnings below always have real numbers.
  if ((!width || !height) && file.data) {
    try {
      const sharp = (await import('sharp')).default
      const meta = await sharp(file.data).metadata()
      width = width ?? meta.width ?? null
      height = height ?? meta.height ?? null
    } catch {
      // Not a sharp-readable image (e.g. SVG). The MIME check above lets a
      // few exotic image/* types through; silence here is the correct fallback.
    }
  }

  const warnings: Warning[] = []

  if (width && width < HARD_MIN_WIDTH) {
    warnings.push({
      code: 'low-resolution',
      message: `Low resolution: ${width}px wide. Minimum is ${HARD_MIN_WIDTH}px — this image will look soft on retina displays and cannot be sharpened by resizing.`,
    })
  } else if (width && width < RECOMMENDED_MIN_WIDTH) {
    warnings.push({
      code: 'below-recommended',
      message: `Below recommended width: ${width}px. Hero and full-width uses want at least ${RECOMMENDED_MIN_WIDTH}px.`,
    })
  }

  if (filesize && filesize > MAX_FILESIZE_MB * 1024 * 1024) {
    warnings.push({
      code: 'large-source',
      message: `Large source file: ${(filesize / 1024 / 1024).toFixed(1)} MB. Export at a lower quality before upload.`,
    })
  }

  if (width && height && filesize) {
    const bpp = filesize / (width * height)
    if (bpp < MIN_BYTES_PER_PIXEL && filesize > 20_000) {
      warnings.push({
        code: 'likely-blurry',
        message: `Heavily compressed source (${bpp.toFixed(3)} bytes/pixel). The image is likely to look blurry; re-export from a sharper original.`,
      })
    }
  }

  const aspect = width && height ? width / height : null
  if (aspect && (aspect > MAX_ASPECT || aspect < MIN_ASPECT)) {
    warnings.push({
      code: 'unusual-aspect',
      message: `Unusual aspect ratio (${aspect.toFixed(2)}:1). Most blocks expect between ${MIN_ASPECT}:1 and ${MAX_ASPECT}:1; confirm this is intentional.`,
    })
  }

  return {
    ...data,
    imageQuality: {
      checkedAt: new Date().toISOString(),
      width: width ?? null,
      height: height ?? null,
      aspectRatio: aspect ? Number(aspect.toFixed(3)) : null,
      format: file.mimetype,
      filesizeBytes: filesize ?? null,
      status: warnings.some((w) => w.code === 'low-resolution') ? 'rejected-source' : warnings.length ? 'warnings' : 'ok',
      warnings,
    },
  }
}
