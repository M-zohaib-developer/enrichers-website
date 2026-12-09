import { describe, expect, it } from 'vitest'

import { HomeBlocks } from '@/blocks/home'
import { mcpWriteGuard } from '@/collections/hooks/mcpWriteGuard'
import { findBlock, listBlocks, validBlockSlugs } from '@/mcp/blockSchema'
import { redact } from '@/mcp/audit'
import { enrichersMcpTools } from '@/mcp/tools'

/**
 * These cover the parts of the MCP integration that do not need a live MCP
 * client: block introspection, the publishing lock and log redaction. The
 * transport itself (auth, tool discovery, tool calls) is exercised against the
 * running server with a real API key.
 */

/** Minimal stand-in for the hook's arguments; only the fields it reads. */
const args = (over: Record<string, unknown> = {}) =>
  ({
    collection: { slug: 'pages' },
    context: {},
    data: {},
    operation: 'create',
    req: { payloadAPI: 'MCP' },
    ...over,
  }) as never

describe('MCP block introspection', () => {
  it('describes every registered layout block, and no others', () => {
    const blocks = listBlocks()
    expect(blocks).toHaveLength(HomeBlocks.length)
    expect(new Set(blocks.map((b) => b.slug))).toEqual(new Set(HomeBlocks.map((b) => b.slug)))
  })

  it('returns real field names for a known block', () => {
    const block = findBlock('glossaryLetterGrid')
    expect(block).toBeDefined()
    // Straight from src/blocks/schema/glossaryLetterGrid.ts.
    expect(block!.fields.map((f) => f.name)).toEqual(
      expect.arrayContaining(['sectionId', 'eyebrow', 'heading', 'intro', 'groups']),
    )
    const groups = block!.fields.find((f) => f.name === 'groups')
    expect(groups?.required).toBe(true)
    expect(groups?.fields?.map((f) => f.name)).toEqual(expect.arrayContaining(['letter', 'items']))
  })

  it('does not recognise an invented block', () => {
    expect(findBlock('aboutUsHeroSection')).toBeUndefined()
    expect(validBlockSlugs().has('aboutUsHeroSection')).toBe(false)
  })

  it('exposes no tool name that collides with a generated collection tool', () => {
    // The plugin generates find/create/update<Collection> from the slug, and a
    // duplicate registration throws and takes the whole server down.
    const generated = ['pages', 'media'].flatMap((slug) => {
      const name = slug.charAt(0).toUpperCase() + slug.slice(1)
      return [`find${name}`, `create${name}`, `update${name}`, `delete${name}`]
    })
    const mine = enrichersMcpTools.map((t) => t.name)
    expect(mine.filter((n) => generated.includes(n))).toEqual([])
  })
})

describe('MCP publishing lock', () => {
  it('forces a new page to draft', () => {
    const data = mcpWriteGuard(args({ data: { title: 'X' } })) as Record<string, unknown>
    expect(data._status).toBe('draft')
    expect(data.reviewStatus).toBe('draft')
  })

  it('refuses an explicit publish', () => {
    expect(() => mcpWriteGuard(args({ data: { _status: 'published' } }))).toThrow(/cannot be published/i)
  })

  it('refuses an approval', () => {
    expect(() => mcpWriteGuard(args({ data: { reviewStatus: 'approved' } }))).toThrow(/cannot be approved/i)
  })

  it('refuses to edit an already-published page', () => {
    expect(() =>
      mcpWriteGuard(
        args({ data: { title: 'X' }, operation: 'update', originalDoc: { _status: 'published' } }),
      ),
    ).toThrow(/published/i)
  })

  it('leaves non-MCP writes completely alone', () => {
    const data = mcpWriteGuard(
      args({ data: { _status: 'published', reviewStatus: 'approved' }, req: { payloadAPI: 'REST' } }),
    ) as Record<string, unknown>
    expect(data._status).toBe('published')
    expect(data.reviewStatus).toBe('approved')
  })
})

describe('MCP audit redaction', () => {
  it('removes anything that looks like a credential', () => {
    const out = redact({
      apiKey: 'secret-value',
      Authorization: 'Bearer abc',
      nested: { smtpPass: 'hunter2', title: 'About us' },
      title: 'About us',
    }) as Record<string, unknown>
    expect(out.apiKey).toBe('[redacted]')
    expect(out.Authorization).toBe('[redacted]')
    expect((out.nested as Record<string, unknown>).smtpPass).toBe('[redacted]')
    // Ordinary content must survive, or the log is useless.
    expect(out.title).toBe('About us')
  })

  it('truncates long strings instead of logging a whole page', () => {
    const out = redact({ body: 'x'.repeat(5000) }) as Record<string, string>
    expect(out.body.length).toBeLessThan(400)
  })
})
