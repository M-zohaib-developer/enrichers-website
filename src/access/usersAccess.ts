import type { Access, FieldAccess } from 'payload'

import { hasPermission } from '@/access/permissions'

type ReqUser = Parameters<typeof hasPermission>[0] & { id?: number | string }

/** "Manage users" can read every user; everyone else only their own record. */
export const usersReadAccess: Access = ({ req }) => {
  const user = req?.user as ReqUser
  if (!user) return false
  if (hasPermission(user, 'manageUsers')) return true
  return { id: { equals: user.id } }
}

/**
 * "Manage users" can update any user. Everyone else only their own non-privileged
 * fields (email/password). Field-level access on `permissions`/`role` blocks
 * self-promotion.
 */
export const usersUpdateAccess: Access = ({ req }) => {
  const user = req?.user as ReqUser
  if (!user) return false
  if (hasPermission(user, 'manageUsers')) return true
  return { id: { equals: user.id } }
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
