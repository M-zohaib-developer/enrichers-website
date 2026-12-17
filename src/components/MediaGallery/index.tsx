import type { BeforeListTableServerProps } from 'payload'

import { GalleryCard, type GalleryItem } from './GalleryCard'
import ListToggle from './ListToggle'

/**
 * Gallery strip above the Media list.
 *
 * The list table answers "what is this file called"; it does not answer "which
 * picture is it", which is the only question anyone actually has when picking
 * an image for a block. So the same records are shown first as thumbnails with
 * their description underneath.
 *
 * It renders `data` — the page of records the table below is already showing —
 * rather than running its own query. That is what keeps the two halves of the
 * screen honest: search, filters, sort, "Per Page" and the pager all drive the
 * gallery too, because there is only one result set. An earlier version did its
 * own `find()` with a fixed limit, so the gallery sat on 48 pictures while the
 * table underneath was paging through five at a time, and there was no way to
 * reach the rest in card form.
 *
 * Payload's own table stays exactly as it was, directly below. This is a view
 * on top, not a replacement, which is why it is `beforeListTable` and not a
 * custom List view.
 */

type MediaDoc = {
  alt?: null | string
  filename?: null | string
  filesize?: null | number
  height?: null | number
  id: number | string
  mimeType?: null | string
  sizes?: null | Record<string, { url?: null | string } | null>
  url?: null | string
  width?: null | number
}

const baseClass = 'media-gallery'

const MediaGallery = ({ data }: BeforeListTableServerProps) => {
  const docs = (data?.docs ?? []) as MediaDoc[]
  const totalDocs = typeof data?.totalDocs === 'number' ? data.totalDocs : docs.length
  const page = typeof data?.page === 'number' ? data.page : 1
  const totalPages = typeof data?.totalPages === 'number' ? data.totalPages : 1

  if (!docs.length) return null

  const items: GalleryItem[] = docs.map((doc) => {
    const isImage = typeof doc.mimeType === 'string' && doc.mimeType.startsWith('image/')
    return {
      alt: typeof doc.alt === 'string' ? doc.alt : '',
      filename: doc.filename ?? '',
      filesize: doc.filesize ?? null,
      height: doc.height ?? null,
      id: doc.id,
      isImage,
      // The 300px variant, so the grid is not a page of full-size images.
      thumbnailUrl: isImage ? (doc.sizes?.thumbnail?.url ?? doc.url ?? null) : null,
      width: doc.width ?? null,
    }
  })

  return (
    <div className={baseClass}>
      <div className={`${baseClass}__head`}>
        <h2 className={`${baseClass}__title`}>Image gallery</h2>
        <span className={`${baseClass}__count`}>
          {totalPages > 1
            ? `${items.length} of ${totalDocs} · page ${page} of ${totalPages}`
            : `${totalDocs} file${totalDocs === 1 ? '' : 's'}`}
        </span>
        <ListToggle />
      </div>
      <p className={`${baseClass}__note`}>
        {totalPages > 1
          ? 'Shows the same files as the table below. To see more pictures at once, raise "Per Page" at the bottom of the page; to see the rest, use the page numbers.'
          : 'Click a picture to open it.'}
      </p>

      <ul className={`${baseClass}__grid`}>
        {items.map((item) => (
          <GalleryCard baseClass={baseClass} item={item} key={item.id} />
        ))}
      </ul>
    </div>
  )
}

export default MediaGallery
