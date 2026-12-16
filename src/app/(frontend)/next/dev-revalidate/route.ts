import { NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'

/**
 * Dev-only cache buster. Hit `/_dev-revalidate?path=/some-page` to force
 * Next to drop its cached render for that path. 404s outside development so
 * it cannot be called against a live site.
 *
 *   curl 'http://localhost:3004/_dev-revalidate?path=/real-estate'
 */
export async function GET(request: Request) {
  if (process.env.NODE_ENV === 'production') {
    return new NextResponse('Not found', { status: 404 })
  }
  const url = new URL(request.url)
  const path = url.searchParams.get('path')
  const tag = url.searchParams.get('tag')
  if (!path && !tag) return NextResponse.json({ error: 'missing ?path=/… or ?tag=…' }, { status: 400 })
  if (path) revalidatePath(path, 'page')
  if (tag) revalidateTag(tag, 'max')
  return NextResponse.json({ revalidated: { path, tag } })
}
