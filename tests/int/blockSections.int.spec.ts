/**
 * Block sections — proves the three screens that list blocks really do render
 * them grouped, using the real block list from the Pages config.
 *
 * The admin screens sit behind a login, so this renders the two client
 * components directly instead of clicking through the browser.
 */

import type { Block, Field } from 'payload'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { BLOCK_CATEGORIES, groupBlocksBySection } from '@/blocks/categories'
import { Pages } from '@/collections/Pages'
import { SuperAdminClient } from '@/admin/views/SuperAdmin/Client'
import { BlocksOverviewClient } from '@/components/BlocksOverview/Client'

const findLayoutBlocks = (fields: Field[]): Block[] => {
  for (const field of fields) {
    if (field.type === 'blocks' && field.name === 'layout') return field.blocks as Block[]
    if (field.type === 'tabs') {
      for (const tab of field.tabs) {
        const found = findLayoutBlocks(tab.fields)
        if (found.length) return found
      }
    }
    if ('fields' in field && Array.isArray(field.fields)) {
      const found = findLayoutBlocks(field.fields)
      if (found.length) return found
    }
  }
  return []
}

const humanise = (slug: string): string =>
  slug.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase())

const realBlocks = findLayoutBlocks(Pages.fields).map((block) => ({
  label: typeof block.labels?.singular === 'string' ? block.labels.singular : humanise(block.slug),
  slug: block.slug,
}))

/** React escapes `&` in text, so compare against the escaped form. */
const esc = (text: string): string => text.replace(/&/g, '&amp;')

/** Every section heading, in the order the screens must show them. */
const headingOrder = (html: string, labels: string[]): string[] =>
  labels
    .map((label) => ({ at: html.indexOf(`>${label}<`), label }))
    .filter((entry) => entry.at !== -1)
    .sort((a, b) => a.at - b.at)
    .map((entry) => entry.label)

describe('block sections — the shared grouping', () => {
  it('places every block in the Pages config into exactly one section', () => {
    const groups = groupBlocksBySection(realBlocks)
    const grouped = groups.flatMap((g) => g.items.map((i) => i.slug))

    expect(realBlocks.length).toBeGreaterThan(40)
    expect(grouped).toHaveLength(realBlocks.length)
    expect(new Set(grouped).size).toBe(realBlocks.length)
    // Nothing fell through to "Other sections".
    expect(groups.map((g) => g.id)).not.toContain('other')
  })

  it('keeps the groups in the configured order and drops empty ones', () => {
    const groups = groupBlocksBySection(realBlocks)
    const expected = BLOCK_CATEGORIES.filter((c) =>
      c.slugs.some((s) => realBlocks.some((b) => b.slug === s)),
    ).map((c) => c.id)

    expect(groups.map((g) => g.id)).toEqual(expected)

    // A search that matches one hero must not leave other headings behind.
    const oneBlock = groupBlocksBySection([{ slug: 'serviceHero' }])
    expect(oneBlock.map((g) => g.label)).toEqual(['Hero sections'])
  })
})

describe('block sections — dashboard overview', () => {
  const html = renderToStaticMarkup(createElement(BlocksOverviewClient, { items: realBlocks }))

  it('renders a heading per section, in order', () => {
    const labels = BLOCK_CATEGORIES.map((c) => c.label)
    expect(headingOrder(html, labels)).toEqual(labels)
  })

  it('shows every block once, under its own section', () => {
    for (const block of realBlocks) {
      expect(html).toContain(`>${esc(block.label)}<`)
    }
    // Hero sections heading comes before the hero block it contains, and the
    // next heading comes after it — i.e. the block really is inside the group.
    const heroHeading = html.indexOf('>Hero sections<')
    const nextHeading = html.indexOf('>Page navigation<')
    const serviceHero = html.indexOf(`>${esc(realBlocks.find((b) => b.slug === 'serviceHero')!.label)}<`)
    expect(heroHeading).toBeLessThan(serviceHero)
    expect(serviceHero).toBeLessThan(nextHeading)
  })
})

describe('block sections — super admin permissions pane', () => {
  const html = renderToStaticMarkup(
    createElement(SuperAdminClient, {
      blocks: realBlocks,
      navItems: [{ gate: 'Media', id: 'media', label: 'Media' }],
      settingsTabs: [{ id: 'general', label: 'General' }],
      users: [
        {
          allowedBlocks: ['serviceHero'],
          allowedNavItems: null,
          allowedSettingsTabs: null,
          email: 'editor@example.com',
          id: 1,
          isSelf: false,
          isSuperAdmin: false,
          role: 'editor',
        },
      ],
    }),
  )

  it('renders the same section headings, in the same order', () => {
    const labels = BLOCK_CATEGORIES.map((c) => c.label)
    expect(headingOrder(html, labels)).toEqual(labels)
  })

  it('counts the ticked blocks per section', () => {
    // Only serviceHero is allowed, so Hero sections reads 1 of 3 and the rest 0.
    expect(html).toContain('1 of 3 ticked')
    expect(html).toContain('0 of 2 ticked')
  })
})
