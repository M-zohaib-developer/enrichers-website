const collectionPrefixMap: Record<string, string> = {
  pages: '',
}

type Props = {
  collection: keyof typeof collectionPrefixMap
  slug: string
}

export function generatePreviewPath({ collection, slug }: Props): string | null {
  if (!slug) return null

  const base = (process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/$/, '')

  // Keep nested routes such as `blogs/article-slug` as real path segments.
  // Encoding the slash produces `/blogs%2Farticle-slug`, which Next.js cannot
  // match against the `/blogs/[articleSlug]` route and causes a preview 404.
  const encodedSlug = slug.split('/').map((segment) => encodeURIComponent(segment)).join('/')
  const params = new URLSearchParams({
    path: `${collectionPrefixMap[collection]}/${encodedSlug}`,
    previewSecret: process.env.PREVIEW_SECRET || '',
  })

  return `${base}/next/preview?${params.toString()}`
}
