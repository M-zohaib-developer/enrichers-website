'use client'

import { useListDrawerContext } from '@payloadcms/ui'

export type GalleryItem = {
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

/**
 * One gallery card.
 *
 * On the full Media list it links to the file's own edit page. Inside an
 * upload/relationship picker drawer it instead SELECTS the file — the same
 * thing clicking a table row does — so clicking the thumbnail fills the field
 * and closes the drawer. Previously the card was always a link to the edit
 * page, so clicking it inside the picker tried to navigate away and tripped
 * Payload's "leave without saving" guard instead of choosing the image.
 */
export function GalleryCard({ baseClass, item }: { baseClass: string; item: GalleryItem }) {
  const { isInDrawer, onSelect } = useListDrawerContext()
  const selectable = isInDrawer && typeof onSelect === 'function'

  const inner = (
    <>
      <span className={`${baseClass}__frame`}>
        {item.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- next/image does
          // not run in the Payload admin bundle; these are already 300px thumbnails.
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
          <span className={`${baseClass}__alt ${baseClass}__alt--missing`}>No description — add one</span>
        )}
        <span className={`${baseClass}__file`}>{item.filename}</span>
        <span className={`${baseClass}__dims`}>
          {item.isImage && item.width && item.height ? `${item.width} × ${item.height}` : 'Document'}
          {item.filesize ? ` · ${sizeLabel(item.filesize)}` : ''}
        </span>
      </span>
    </>
  )

  if (selectable) {
    return (
      <li className={`${baseClass}__card`}>
        <button
          className={`${baseClass}__link`}
          onClick={() => onSelect!({ collectionSlug: 'media', doc: { id: item.id }, docID: String(item.id) })}
          type="button"
        >
          {inner}
        </button>
      </li>
    )
  }

  return (
    <li className={`${baseClass}__card`}>
      <a className={`${baseClass}__link`} href={`/admin/collections/media/${item.id}`}>
        {inner}
      </a>
    </li>
  )
}
