import type { BeforeListTableServerProps } from 'payload'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it } from 'vitest'

import MediaGallery from '@/components/MediaGallery'

/**
 * The Media list screen needs an admin login, so the gallery is verified by
 * feeding the component the same shape the list view hands it and checking the
 * markup it produces.
 *
 * The fixture is a real query, run exactly as `@payloadcms/next`'s List view
 * runs it (`depth: 0`, `overrideAccess: false`, no `select` — the project does
 * not set `enableListViewSelectAPI`). If that query ever stopped returning
 * `sizes`/`width`/`filesize`, these tests would fail here rather than silently
 * degrading on screen.
 */

const render = (data: unknown, limit: number) =>
  renderToStaticMarkup(
    createElement(MediaGallery as never, { data, limit } as BeforeListTableServerProps),
  )

let pageOfFive: Record<string, unknown>
let total: number

describe('Media gallery', () => {
  beforeAll(async () => {
    const { getPayload } = await import('payload')
    const config = (await import('@/payload.config')).default
    const payload = await getPayload({ config: await config })

    pageOfFive = (await payload.find({
      collection: 'media',
      depth: 0,
      limit: 5,
      overrideAccess: false,
      page: 1,
      sort: '-createdAt',
    })) as unknown as Record<string, unknown>
    total = pageOfFive.totalDocs as number
  }, 60_000)

  it('renders one card per record the table is showing, not a fixed number', () => {
    const html = render(pageOfFive, 5)
    expect((html.match(/media-gallery__card/g) ?? []).length).toBe(5)
    // The whole point of the change: it must not invent its own page size.
    expect(total).toBeGreaterThan(5)
  })

  it('follows the pager instead of always showing the newest', async () => {
    const { getPayload } = await import('payload')
    const config = (await import('@/payload.config')).default
    const payload = await getPayload({ config: await config })
    const pageTwo = await payload.find({
      collection: 'media',
      depth: 0,
      limit: 5,
      overrideAccess: false,
      page: 2,
      sort: '-createdAt',
    })

    const first = render(pageOfFive, 5)
    const second = render(pageTwo as never, 5)
    expect(second).not.toBe(first)
    expect(second).toContain('page 2 of')
  })

  it('uses the 300px variant for thumbnails, not the full-size upload', () => {
    const html = render(pageOfFive, 5)
    expect(html).toContain('media-gallery__img')
    expect(html).toMatch(/src="[^"]*-300x\d+\.webp"/)
  })

  it('links each card to its edit screen', () => {
    expect(render(pageOfFive, 5)).toMatch(/href="\/admin\/collections\/media\/\d+"/)
  })

  it('shows a description on every card and never a blank line', () => {
    const html = render(pageOfFive, 5)
    const descriptions = html.match(/class="media-gallery__alt[^"]*"/g) ?? []
    expect(descriptions.length).toBe(5)
    expect(html).not.toContain('class="media-gallery__alt"></span>')
  })

  it('flags a record with no description rather than showing nothing', () => {
    const html = render({ docs: [{ alt: '', filename: 'x.png', id: 1, mimeType: 'image/png' }] }, 5)
    expect(html).toContain('media-gallery__alt--missing')
    expect(html).toContain('No description — add one')
  })

  it('shows the PDF badge for a non-image record', () => {
    const html = render(
      { docs: [{ alt: 'A licence', filename: 'l.pdf', id: 9, mimeType: 'application/pdf' }] },
      5,
    )
    expect(html).toContain('media-gallery__doc')
    expect(html).toContain('>PDF<')
    expect(html).toContain('Document')
    expect(html).not.toContain('media-gallery__img')
  })

  it('shows filename and dimensions under each picture', () => {
    const html = render(pageOfFive, 5)
    expect(html).toContain('media-gallery__file')
    expect(html).toMatch(/media-gallery__dims">\d+ × \d+/)
  })

  it('says which page you are on when there is more than one', () => {
    expect(render(pageOfFive, 5)).toContain(`5 of ${total} · page 1 of`)
  })

  it('drops the pager wording when everything fits on one page', () => {
    const html = render({ docs: [{ alt: 'a', filename: 'a.png', id: 1, mimeType: 'image/png' }], page: 1, totalDocs: 1, totalPages: 1 }, 100)
    expect(html).toContain('1 file')
    expect(html).not.toContain('page 1 of')
  })

  it('offers a checkbox to hide the list, ticked on first paint', () => {
    const html = render(pageOfFive, 5)
    expect(html).toContain('media-gallery__toggle-input')
    expect(html).toContain('Show the list below')
    // Ticked by default: the server cannot read localStorage, so the first
    // paint has to show the list or hydration disagrees with the markup.
    expect(html).toMatch(/type="checkbox"[^>]*checked|checked[^>]*type="checkbox"/)
  })

  it('has no control for hiding the cards themselves', () => {
    const html = render(pageOfFive, 5)
    expect((html.match(/type="checkbox"/g) ?? []).length).toBe(1)
  })

  it('renders nothing at all when there are no records', () => {
    expect(render({ docs: [], totalDocs: 0 }, 5)).toBe('')
  })
})
