'use client'

import { useLivePreview } from '@payloadcms/live-preview-react'

import { clientBlockComponents, MissingBlockPreview } from '@/blocks/clientBlocks'
import type { BlockData } from '@/blocks/shared'

type PageDoc = { layout?: BlockData[] | null } & Record<string, unknown>

/**
 * Admin Live Preview WITHOUT saving.
 *
 * The admin edit form posts its complete in-memory state into this iframe via
 * `window.postMessage` on every keystroke; `useLivePreview` merges it over the
 * server-fetched `initialPage` (and populates relationships/uploads through
 * the REST API at `depth`). Nothing is written to the database until the user
 * clicks "Save changes" or "Publish changes" — autosave is off on Pages.
 *
 * Rendered client-side, so the one async server block (`videoGallery`, which
 * reads the YouTube key via Payload) shows a placeholder here; it renders for
 * real once the page is saved/published and viewed outside live preview.
 */
export function LivePreviewPage({ initialPage }: { initialPage: PageDoc }) {
  // serverURL doubles as the postMessage target origin — an empty string
  // throws "Invalid target origin ''" (NEXT_PUBLIC_SERVER_URL is unset
  // locally). The preview iframe is always served from the same origin as the
  // admin panel that hosts it, so the browser's own origin is always correct —
  // on any port and on production alike. The hook only runs client-side
  // (effects don't fire during SSR), so the SSR fallback value is never used.
  const { data } = useLivePreview<PageDoc>({
    initialData: initialPage,
    serverURL: typeof window !== 'undefined' ? window.location.origin : '',
    depth: 1,
  })

  const blocks = (data?.layout ?? []) as BlockData[]

  return (
    <>
      {blocks.map((block, index) => {
        if (block.blockType === 'videoGallery') {
          return (
            <section
              key={`videoGallery-${index}`}
              className="border-y border-dashed border-action bg-surface-sunken px-6 py-10 text-center text-text-muted"
            >
              <p className="text-overline font-semibold uppercase tracking-overline text-action">
                Video Gallery
              </p>
              <p className="mt-2 text-body-sm">
                Videos are fetched from YouTube on the real page — save or publish, then open the
                page to see them.
              </p>
            </section>
          )
        }
        const Component =
          clientBlockComponents[block.blockType as keyof typeof clientBlockComponents]
        return Component ? (
          <Component key={`${block.blockType}-${index}`} data={block} />
        ) : (
          <MissingBlockPreview
            key={`${block.blockType || 'unknown'}-${index}`}
            blockType={block.blockType}
          />
        )
      })}
    </>
  )
}
