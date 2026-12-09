import config from '@payload-config'
import Link from 'next/link'
import { headers as nextHeaders } from 'next/headers'
import { getPayload } from 'payload'

import { isSuperAdmin } from '@/access/permissions'

/**
 * Sidebar link to the Super admin page, rendered via
 * `admin.components.afterNavLinks`. Returns nothing for anyone who is not a
 * super admin, so the entry simply does not exist for them — the view itself
 * re-checks, so this is presentation only.
 */
export default async function SuperAdminNavLink() {
  const payload = await getPayload({ config })
  const headers = await nextHeaders()
  const { user } = await payload.auth({ headers })
  if (!isSuperAdmin(user as never)) return null

  return (
    <div className="super-admin-nav">
      <span className="super-admin-nav__heading">Super admin</span>
      <Link className="super-admin-nav__link" href="/admin/super-admin">
        Block &amp; tab access
      </Link>
    </div>
  )
}
