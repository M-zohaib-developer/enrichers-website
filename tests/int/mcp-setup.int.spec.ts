import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { McpConnectionsClient } from '@/admin/views/McpConnections/Client'

const render = (endpoint: string) =>
  renderToStaticMarkup(
    createElement(McpConnectionsClient, {
      connections: [],
      endpoint,
      ownerEmail: 'someone@example.com',
      tools: [{ description: 'd', name: 'listLayoutBlocks' }],
    }),
  )

describe('MCP setup instructions', () => {
  it('offers all four clients', () => {
    const html = render('https://example.com/api/mcp')
    ;['Claude', 'Claude Code', 'Cursor', 'ChatGPT'].forEach((l) => expect(html).toContain(l))
  })

  it('tells Claude users not to type Bearer themselves', () => {
    const html = render('https://example.com/api/mcp')
    expect(html).toContain('Do not type the word Bearer in front of it')
    expect(html).toContain('Authorization: Bearer')
    expect(html).toContain('API key')
  })

  it('warns when the address is localhost, and not when it is public', () => {
    expect(render('http://localhost:3000/api/mcp')).toContain('only exists on this computer')
    expect(render('https://example.com/api/mcp')).not.toContain('only exists on this computer')
  })
})
