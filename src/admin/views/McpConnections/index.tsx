import type { AdminViewServerProps } from 'payload'

import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import React from 'react'

import { isNavItemAllowed } from '@/access/permissions'
import { enrichersMcpTools } from '@/mcp/tools'

import { McpConnectionsClient } from './Client'

/**
 * AI Integrations → MCP Connections — /admin/mcp-connections.
 *
 * A plain-language page for connecting ChatGPT, Claude or Cursor to this CMS.
 * The raw `payload-mcp-api-keys` collection is still there for anyone who
 * wants the per-capability checkboxes, but nobody should have to start there.
 *
 * Like the Super admin view, this is a custom root view, so it gets no admin
 * chrome of its own and wraps itself in Payload's DefaultTemplate; and Payload
 * skips its own auth redirect for custom views, so the logged-out case is
 * handled here.
 */
const McpConnectionsView = async ({
  initPageResult,
  params,
  searchParams,
}: AdminViewServerProps) => {
  const { locale, permissions, req, visibleEntities } = initPageResult
  const { payload, user } = req

  if (!user) redirect('/admin/login?redirect=%2Fadmin%2Fmcp-connections')

  /**
   * A super admin can switch this page off per account from the Super admin
   * page's Sidebar tab. Hiding the nav entry is not enough on its own — the
   * route still answers to anyone who types the URL — so the check is repeated
   * here, where it actually keeps someone out.
   */
  const denied = !isNavItemAllowed(user as never, 'mcpConnections')

  // Own keys only — the collection's `read` access already constrains this to
  // the requesting user, and overrideAccess stays false so that rule applies.
  const { docs } = denied
    ? { docs: [] }
    : await payload.find({
        collection: 'payload-mcp-api-keys',
        depth: 0,
        limit: 50,
        overrideAccess: false,
        sort: '-createdAt',
        user,
      })

  const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={payload}
      permissions={permissions}
      req={req}
      searchParams={searchParams}
      user={user ?? undefined}
      visibleEntities={{
        collections: visibleEntities?.collections,
        globals: visibleEntities?.globals,
      }}
    >
      {denied ? (
        <div className="super-admin super-admin--denied">
          <h1 className="super-admin__title">MCP Connections</h1>
          <p className="super-admin__intro">
            This page is not available on your account. Ask a super admin if you need access.
          </p>
        </div>
      ) : (
        <McpConnectionsClient
          connections={docs.map((d) => ({
            createdAt: String(d.createdAt),
            description: d.description ?? null,
            id: String(d.id),
            label: d.label ?? null,
          }))}
          endpoint={`${serverUrl}/api/mcp`}
          ownerEmail={(user as { email?: string }).email ?? ''}
          tools={enrichersMcpTools.map((t) => ({ description: t.description, name: t.name }))}
        />
      )}
    </DefaultTemplate>
  )
}

export default McpConnectionsView
