import { describe, expect, it } from 'vitest'

import { decodeBase64Image, fetchRemoteImage, isPrivateAddress, MAX_UPLOAD_BYTES, safeFilename } from '@/mcp/upload'
import { enrichersMcpTools } from '@/mcp/tools'

/**
 * The image-upload path is the one place where an AI client's words turn into
 * a server-side network request and a file on disk, so the guards get their own
 * tests. No Payload instance is needed — these are pure functions.
 */

/** A real 1x1 PNG. */
const PNG_1X1 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg=='

const pngOfSize = (bytes: number): string => {
  const buffer = Buffer.alloc(bytes)
  Buffer.from('89504e470d0a1a0a', 'hex').copy(buffer)
  return buffer.toString('base64')
}

describe('MCP upload — address checks', () => {
  it('treats the private and reserved ranges as unreachable', () => {
    for (const address of [
      '127.0.0.1',
      '10.1.2.3',
      '172.16.0.1',
      '172.31.255.255',
      '192.168.1.1',
      '169.254.169.254', // cloud metadata
      '100.64.0.1',
      '0.0.0.0',
      '::1',
      'fd00::1',
      'fe80::1',
      '::ffff:10.0.0.1',
      'not-an-ip',
    ]) {
      expect(isPrivateAddress(address), address).toBe(true)
    }
  })

  it('allows ordinary public addresses', () => {
    for (const address of ['8.8.8.8', '172.15.0.1', '172.32.0.1', '93.184.216.34', '2606:2800:220:1::1']) {
      expect(isPrivateAddress(address), address).toBe(false)
    }
  })

  it('refuses plain http', async () => {
    await expect(fetchRemoteImage('http://example.com/a.png')).rejects.toThrow(/only https/i)
  })

  it('refuses a loopback or internal target before any request is made', async () => {
    await expect(fetchRemoteImage('https://127.0.0.1/a.png')).rejects.toThrow(/not publicly reachable/i)
    await expect(fetchRemoteImage('https://169.254.169.254/latest/meta-data/')).rejects.toThrow(
      /not publicly reachable/i,
    )
    await expect(fetchRemoteImage('https://localhost/a.png')).rejects.toThrow(/not publicly reachable/i)
  })

  it('refuses nonsense input', async () => {
    await expect(fetchRemoteImage('file:///etc/passwd')).rejects.toThrow(/only https/i)
    await expect(fetchRemoteImage('just some text')).rejects.toThrow(/not a valid URL/i)
  })
})

describe('MCP upload — base64 input', () => {
  it('accepts a real PNG and reports the sniffed type', () => {
    const file = decodeBase64Image(PNG_1X1, 'Lahore Office Photo')
    expect(file.mimetype).toBe('image/png')
    expect(file.name).toBe('lahore-office-photo.png')
    expect(file.size).toBe(file.data.length)
    expect(file.size).toBeGreaterThan(0)
  })

  it('accepts a data: prefix', () => {
    expect(decodeBase64Image(`data:image/png;base64,${PNG_1X1}`).mimetype).toBe('image/png')
  })

  it('refuses SVG, because it can carry script', () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>').toString('base64')
    expect(() => decodeBase64Image(svg)).toThrow(/not an image in an accepted format/i)
  })

  it('refuses a file that only claims to be an image', () => {
    const html = Buffer.from('<!doctype html><script>alert(1)</script>'.repeat(5)).toString('base64')
    expect(() => decodeBase64Image(html, 'photo.png')).toThrow(/not an image in an accepted format/i)
  })

  it('refuses empty and malformed input', () => {
    expect(() => decodeBase64Image('')).toThrow(/empty/i)
    expect(() => decodeBase64Image('%%%not base64%%%')).toThrow(/not valid base64/i)
  })

  it('refuses anything over the size cap', () => {
    expect(() => decodeBase64Image(pngOfSize(MAX_UPLOAD_BYTES + 1024))).toThrow(/limit is 8 MB/i)
  })
})

describe('MCP upload — file names', () => {
  it('strips paths, spaces and the claimed extension', () => {
    expect(safeFilename('../../etc/passwd', 'image/png')).toBe('passwd.png')
    expect(safeFilename('C:\\Users\\me\\My Photo.JPEG', 'image/jpeg')).toBe('my-photo.jpg')
    expect(safeFilename('shell.php', 'image/webp')).toBe('shell.webp')
    expect(safeFilename('***', 'image/png')).toBe('upload.png')
  })
})

describe('MCP tools — the new design tools are registered', () => {
  const names = enrichersMcpTools.map((t) => t.name)

  it('exposes uploadImage, listForms and getPagePreviewLink', () => {
    expect(names).toContain('uploadImage')
    expect(names).toContain('listForms')
    expect(names).toContain('getPagePreviewLink')
  })

  it('does not collide with the plugin-generated tool names', () => {
    // A duplicate registration throws and takes the MCP server down.
    expect(names).not.toContain('createMedia')
    expect(names).not.toContain('findForms')
    expect(new Set(names).size).toBe(names.length)
  })

  it('requires alt text and exactly one image source', () => {
    const upload = enrichersMcpTools.find((t) => t.name === 'uploadImage')!
    const params = upload.parameters as Record<string, { isOptional: () => boolean }>
    expect(params.alt.isOptional()).toBe(false)
    expect(params.sourceUrl.isOptional()).toBe(true)
    expect(params.base64.isOptional()).toBe(true)
  })
})
