import type { BeforeListTableServerProps } from 'payload'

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

type GalleryItem = {
  alt: string
  filename: string
  filesize: null | number
  height: null | number
  id: number | string
  isImage: boolean
  thumbnailUrl: null | string
  width: null | number
}

const sizeLabel = (bytes: null | number): string => {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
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
          <li className={`${baseClass}__card`} key={item.id}>
            <a className={`${baseClass}__link`} href={`/admin/collections/media/${item.id}`}>
              <span className={`${baseClass}__frame`}>
                {item.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- next/image
                  // does not run in the Payload admin bundle; these are already
                  // 300px thumbnails.
                  <img
                    alt={item.alt || item.filename}
                    className={`${baseClass}__img`}
                    loading="lazy"
                    src={item.thumbnailUrl}
                  />
                ) : (
                  <span className={`${baseClass}__doc`}>PDF</span>
                )}
              </span>

              <span className={`${baseClass}__meta`}>
                {item.alt ? (
                  <span className={`${baseClass}__alt`}>{item.alt}</span>
                ) : (
                  <span className={`${baseClass}__alt ${baseClass}__alt--missing`}>
                    No description — add one
                  </span>
                )}
                <span className={`${baseClass}__file`}>{item.filename}</span>
                <span className={`${baseClass}__dims`}>
                  {item.isImage && item.width && item.height
                    ? `${item.width} × ${item.height}`
                    : 'Document'}
                  {item.filesize ? ` · ${sizeLabel(item.filesize)}` : ''}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default MediaGallery
