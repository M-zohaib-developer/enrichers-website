import type { Access } from 'payload'

import { hasPermission } from '@/access/permissions'

/**
 * Update access for the Pages collection with the review workflow on.
 *
 * - "Approve & publish": full write access always (their edits go live).
 * - "Edit pages": can only update pages currently in `draft` or
 *   `changes_requested`. Pages in `pending` or `approved` are locked
 *   server-side — the user cannot edit a page that's awaiting review, nor one
 *   that has been approved. Payload translates the returned where-clause into
 *   a SQL filter and returns 403 on any row outside it.
 * - Neither permission: no page updates at all.
 */
export const pagesUpdateAccess: Access = ({ req }) => {
  const user = req?.user
  if (!user) return false
  if (hasPermission(user, 'approvePublish')) return true
  if (hasPermission(user, 'editPages')) {
    return {
      reviewStatus: { in: ['draft', 'changes_requested'] },
    }
  }
  return false
}
