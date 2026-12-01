import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'
import { NextRequest } from 'next/server'

/**
 * Turns Draft Mode back OFF for this browser.
 *
 * The sibling `/next/preview` route sets the `__prerender_bypass` cookie when
 * an admin opens Live Preview — and that cookie makes EVERY subsequent page
 * view in that browser skip the prerender, ISR, and data caches and render
 * fully dynamically. Without this route the cookie lingers until it expires,
 * so editors experience the whole site as slow long after they finish
 * previewing. Visiting `/next/exit-preview` (optionally with `?path=/somewhere`)
 * clears the cookie and sends the browser back to the fast cached path.
 *
 * No auth required: disabling draft mode only ever REDUCES what the requester
 * can see, so letting anyone call it is safe (this mirrors the official
 * Payload/Next templates).
 */
export async function GET(req: NextRequest): Promise<Response> {
  const path = new URL(req.url).searchParams.get('path') ?? '/'

  const draft = await draftMode()
  draft.disable()

  // Only redirect to a local path — never to an absolute/external URL.
  redirect(path.startsWith('/') && !path.startsWith('//') ? path : '/')
}
