import type { Metadata } from 'next'
import { draftMode } from 'next/headers'
import { getPayload } from 'payload'

import config from '@/payload.config'
import { RenderHomeBlocks } from '@/blocks/HomeBlocks'
import { LivePreviewPage } from '@/components/LivePreviewPage'
import { getCachedPageBySlug } from '@/utilities/getCachedDocument'
import { generateMeta } from '@/utilities/generateMeta'

export async function generateMetadata(): Promise<Metadata> {
  const page = await getCachedPageBySlug('home')
  return generateMeta({ doc: page as any, pathname: '/' })
}

/**
 * Home page (/).
 *
 * Mirrors `/[slug]/page.tsx`: in draft mode (admin live preview) the page
 * fetches the last saved draft as initial data and `LivePreviewPage` renders
 * the admin form's live postMessage stream on top of it — no saving needed.
 * For public visitors the cached published fetch is
 * reused (same path as every other content page).
 */
export default async function HomePage() {
  const { isEnabled: draft } = await draftMode()

  let blocks: any[] = []
  let pageDoc: any = null
  try {
    const page = draft
      ? (
          await (
            await getPayload({ config })
          ).find({
            collection: 'pages',
            draft: true,
            depth: 1,
            limit: 1,
            pagination: false,
            overrideAccess: true,
            where: { slug: { equals: 'home' } },
          })
        ).docs[0]
      : await getCachedPageBySlug('home')
    if (page?.layout?.length) blocks = page.layout as any[]
    pageDoc = page ?? null
  } catch {
    // The homepage stays empty until its CMS document is reachable.
  }

  // Draft (admin live preview): client-side renderer fed by the admin form's
  // postMessage stream, so unsaved edits appear instantly without any DB write.
  if (draft) return <LivePreviewPage initialPage={pageDoc ?? { layout: blocks }} />

  return <RenderHomeBlocks blocks={blocks} />
}
