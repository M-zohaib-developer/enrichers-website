/**
 * Turning what an AI client sends into a file we are willing to store.
 *
 * Two ways in, because the two clients behave differently: ChatGPT and Claude
 * can usually hand over a link to an image, and when they hold the bytes
 * themselves they can base64 them into a tool argument.
 *
 * Fetching a URL that someone else chose means this code can be pointed at any
 * address the server can reach — the cloud metadata endpoint, a database admin
 * port, an internal dashboard. So the host is resolved and checked against the
 * private ranges BEFORE the request is made, every redirect hop is re-checked,
 * and only real image bytes of a sane size are accepted.
 *
 * Deliberately not accepted:
 *  - SVG. It is a script container; an <svg onload> served from our own domain
 *    is stored XSS against the admin panel.
 *  - anything over MAX_UPLOAD_BYTES, so a tool call cannot fill the disk.
 *  - plain http, except nowhere — there is no exception. A downgraded fetch is
 *    a fetch someone on the path can rewrite.
 */
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024

/** Raster formats sharp can process and browsers can render. No SVG. */
const ALLOWED_MIME: Record<string, string> = {
  'image/avif': 'avif',
  'image/gif': 'gif',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

const MAX_REDIRECTS = 3

export type UploadFile = { data: Buffer; mimetype: string; name: string; size: number }

/** True for anything that is not a routable public address. */
export const isPrivateAddress = (address: string): boolean => {
  const version = isIP(address)
  if (version === 4) {
    const [a, b] = address.split('.').map(Number)
    if (a === 0 || a === 10 || a === 127) return true
    if (a === 169 && b === 254) return true // link-local, incl. cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
    if (a === 100 && b >= 64 && b <= 127) return true // carrier NAT
    if (a >= 224) return true // multicast and reserved
    return false
  }
  if (version === 6) {
    const ip = address.toLowerCase().replace(/^\[|\]$/g, '')
    if (ip === '::' || ip === '::1') return true
    if (ip.startsWith('fe8') || ip.startsWith('fe9') || ip.startsWith('fea') || ip.startsWith('feb')) return true
    if (/^f[cd]/.test(ip)) return true // unique local
    // ::ffff:10.0.0.1 — an IPv4 private address wearing an IPv6 hat.
    const mapped = ip.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/)
    if (mapped) return isPrivateAddress(mapped[1])
    return false
  }
  // Not an IP literal at all — treat as unsafe rather than guess.
  return true
}

/** Throws unless the URL is https and resolves to a public address. */
const assertSafeUrl = async (raw: string): Promise<URL> => {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new Error(`"${raw}" is not a valid URL.`)
  }
  if (url.protocol !== 'https:') {
    throw new Error('Only https image URLs are accepted.')
  }

  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (isIP(host)) {
    if (isPrivateAddress(host)) throw new Error('That address is not publicly reachable.')
    return url
  }

  const resolved = await lookup(host, { all: true, verbatim: true }).catch(() => {
    throw new Error(`Could not resolve ${host}.`)
  })
  if (!resolved.length) throw new Error(`Could not resolve ${host}.`)
  if (resolved.some((entry) => isPrivateAddress(entry.address))) {
    throw new Error('That address is not publicly reachable.')
  }
  return url
}

const extensionFor = (mimetype: string): string => ALLOWED_MIME[mimetype] ?? 'bin'

/** `My Photo.PNG` → `my-photo.png`, and never a path. */
export const safeFilename = (name: string, mimetype: string): string => {
  const base = name
    .split(/[/\\]/)
    .pop()!
    .replace(/\.[a-z0-9]+$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return `${base || 'upload'}.${extensionFor(mimetype)}`
}

const assertAllowed = (mimetype: string, size: number): void => {
  if (!ALLOWED_MIME[mimetype]) {
    throw new Error(
      `${mimetype || 'That file type'} is not accepted. Allowed: ${Object.keys(ALLOWED_MIME).join(', ')}.`,
    )
  }
  if (size === 0) throw new Error('The file is empty.')
  if (size > MAX_UPLOAD_BYTES) {
    throw new Error(`The file is ${Math.round(size / 1024 / 1024)} MB; the limit is ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.`)
  }
}

/**
 * Reads the first bytes to confirm the file really is the type it claims.
 * A Content-Type header is just a string the other server chose.
 */
const sniffMime = (buffer: Buffer): string | undefined => {
  if (buffer.length < 12) return undefined
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg'
  if (buffer.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'image/png'
  if (buffer.subarray(0, 3).toString('ascii') === 'GIF') return 'image/gif'
  if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
    return 'image/webp'
  }
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii')
    if (brand.startsWith('avif') || brand.startsWith('avis')) return 'image/avif'
  }
  return undefined
}

/** Downloads an image, re-checking the address on every redirect. */
export const fetchRemoteImage = async (raw: string): Promise<UploadFile> => {
  let target = await assertSafeUrl(raw)

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const response = await fetch(target, {
      headers: {
        accept: Object.keys(ALLOWED_MIME).join(','),
        // Several big image hosts (Wikimedia among them) answer 400 to a request
        // with no User-Agent, so a plain fetch fails on exactly the public
        // sources an AI client is most likely to be given.
        'user-agent': 'EnrichersCMS/1.0 (+https://enrichers.com.pk)',
      },
      redirect: 'manual',
      signal: AbortSignal.timeout(15_000),
    })

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location')
      if (!location) throw new Error(`The server redirected without a destination (${response.status}).`)
      target = await assertSafeUrl(new URL(location, target).toString())
      continue
    }

    if (!response.ok) throw new Error(`The image could not be downloaded (HTTP ${response.status}).`)

    // Trust the declared length only to reject early; the real check is on the
    // bytes we actually received.
    const declared = Number(response.headers.get('content-length') ?? 0)
    if (declared > MAX_UPLOAD_BYTES) assertAllowed('image/png', declared)

    const data = Buffer.from(await response.arrayBuffer())
    const mimetype = sniffMime(data)
    if (!mimetype) throw new Error('That URL did not return an image in an accepted format.')
    assertAllowed(mimetype, data.length)

    const fromPath = decodeURIComponent(target.pathname.split('/').pop() ?? '')
    return { data, mimetype, name: safeFilename(fromPath, mimetype), size: data.length }
  }

  throw new Error('Too many redirects.')
}

/** Decodes a base64 argument, with or without a data: prefix. */
export const decodeBase64Image = (input: string, filename?: string): UploadFile => {
  const payload = input.replace(/^data:[^;,]*;base64,/, '').replace(/\s+/g, '')
  if (!payload) throw new Error('The base64 image is empty.')
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(payload)) throw new Error('That is not valid base64 data.')

  const data = Buffer.from(payload, 'base64')
  const mimetype = sniffMime(data)
  if (!mimetype) throw new Error('The decoded data is not an image in an accepted format.')
  assertAllowed(mimetype, data.length)

  return { data, mimetype, name: safeFilename(filename ?? 'upload', mimetype), size: data.length }
}
