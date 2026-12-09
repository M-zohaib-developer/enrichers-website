import type { Access, FieldAccess, Where } from 'payload'

import { hasPermission, isSuperAdmin } from '@/access/permissions'

type ReqUser = Parameters<typeof hasPermission>[0] & { id?: number | string }

/** "Manage users" can read every user; everyone else only their own record. */
export const usersReadAccess: Access = ({ req }) => {
  const user = req?.user as ReqUser
  if (!user) return false
  if (hasPermission(user, 'manageUsers')) return true
  return { id: { equals: user.id } }
}

/**
 * Super admin can update anyone. A plain "Manage users" admin can update
 * themselves and any editor, but NOT a super admin — otherwise an admin could
 * reset the super admin's password and take the account over, which would make
 * the whole hierarchy decorative.
 *
 * Everyone else only their own non-privileged fields (email/password);
 * field-level access on `permissions`/`role` blocks self-promotion.
 */
export const usersUpdateAccess: Access = ({ req }) => {
  const user = req?.user as ReqUser
  if (!user) return false
  if (isSuperAdmin(user)) return true
  if (hasPermission(user, 'manageUsers')) {
    const constraint: Where = {
      or: [{ id: { equals: user.id } }, { role: { not_equals: 'super-admin' } }],
    }
    return constraint
  }
  return { id: { equals: user.id } }
}

/** Same reasoning as update: an admin must not be able to delete a super admin. */
export const usersDeleteAccess: Access = ({ req }) => {
  const user = req?.user as ReqUser
  if (!user) return false
  if (isSuperAdmin(user)) return true
  if (hasPermission(user, 'manageUsers')) return { role: { not_equals: 'super-admin' } }
  return false
}

/**
 * `permissions` group + derived `role`: "Manage users" reads/writes anyone;
 * other users can READ their own (the admin UI gates buttons on it) but never
 * WRITE them on any record.
 */
export const permissionsFieldRead: FieldAccess = ({ req, doc }) => {
  const user = req?.user as ReqUser
  if (!user) return false
  if (hasPermission(user, 'manageUsers')) return true
  return doc?.id === user.id
}

export const permissionsFieldUpdate: FieldAccess = ({ req }) =>
  hasPermission(req?.user as ReqUser, 'manageUsers')

/**
 * The super-admin-only fields: the `superAdmin` checkbox itself and the two
 * visibility lists (`allowedBlocks`, `allowedSettingsTabs`).
 *
 * Writable only by a super admin — a plain admin who could edit these would be
 * able to grant themselves super admin, or widen their own block list, in one
 * PATCH. Readable by the owner so the admin UI can filter the block picker.
 */
export const superAdminFieldRead: FieldAccess = ({ req, doc }) => {
  const user = req?.user as ReqUser
  if (!user) return false
  if (isSuperAdmin(user) || hasPermission(user, 'manageUsers')) return true
  return doc?.id === user.id
}

export const superAdminFieldUpdate: FieldAccess = ({ req }) => isSuperAdmin(req?.user as ReqUser)
