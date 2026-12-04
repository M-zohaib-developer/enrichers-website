const collectionPrefixMap: Record<string, string> = {
  pages: '',
}

type Props = {
  collection: keyof typeof collectionPrefixMap
  slug: string
}

export function generatePreviewPath({ collection, slug }: Props): string | null {
  if (!slug) return null

  // In development always preview on the local dev server, not the production URL.
  const base =
    process.env.NODE_ENV === 'production'
      ? (process.env.NEXT_PUBLIC_SERVER_URL || 'https://enrichers.com.pk').replace(/\/$/, '')
      : `http://localhost:${process.env.PORT || 3000}`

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
