import config from '@payload-config'
import Link from 'next/link'
import { headers as nextHeaders } from 'next/headers'
import { getPayload } from 'payload'

/**
 * Sidebar entry for the MCP Connections page, rendered via
 * `admin.components.afterNavLinks`.
 *
 * Shown to every logged-in CMS user: a connection acts as the person who
 * created it and can never exceed their own permissions, so there is no
 * capability to gate this on. Logged-out visitors get nothing.
 */
export default async function McpNavLink() {
  const payload = await getPayload({ config })
  const headers = await nextHeaders()
  const { user } = await payload.auth({ headers })
  if (!user) return null

  return (
    <div className="super-admin-nav">
      <span className="super-admin-nav__heading">AI Integrations</span>
      <Link className="super-admin-nav__link" href="/admin/mcp-connections">
        MCP Connections
      </Link>
    </div>
  )
}
