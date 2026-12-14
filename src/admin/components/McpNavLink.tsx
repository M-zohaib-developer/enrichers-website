import config from '@payload-config'
import Link from 'next/link'
import { headers as nextHeaders } from 'next/headers'
import { getPayload } from 'payload'

import { isNavItemAllowed } from '@/access/permissions'

/**
 * Sidebar entry for the MCP Connections page, rendered via
 * `admin.components.afterNavLinks`.
 *
 * Shown to every logged-in CMS user by default: a connection acts as the person
 * who created it and can never exceed their own permissions, so there is no
 * capability to gate this on. A super admin can still take it away per account
 * from the Super admin page's Sidebar tab — that list is the only control this
 * page has, which is why it is in the list at all. Logged-out visitors get
 * nothing. The view itself re-checks, so this is presentation only.
 */
export default async function McpNavLink() {
  const payload = await getPayload({ config })
  const headers = await nextHeaders()
  const { user } = await payload.auth({ headers })
  if (!user) return null
  if (!isNavItemAllowed(user as never, 'mcpConnections')) return null

  return (
    <div className="super-admin-nav">
      <span className="super-admin-nav__heading">AI Integrations</span>
      <Link className="super-admin-nav__link" href="/admin/mcp-connections">
        MCP Connections
      </Link>
    </div>
  )
}
