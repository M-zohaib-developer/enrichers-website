import type { Access, FieldAccess } from 'payload'

/**
 * Permission-based access control.
 *
 * Users are no longer role-based: the admin ticks individual capability
 * checkboxes when creating a user (the `permissions` group on the Users
 * collection). The legacy `role` field still exists — hidden and derived
 * automatically — because existing rows, queries and the review workflow
 * emails were built on it, and because pre-permissions users (NULL columns)
 * need a fallback.
 *
 * Resolution order per capability:
 *   1. An explicit boolean on `user.permissions.<key>` wins (users saved
 *      through the new UI always have concrete true/false values).
 *   2. Otherwise fall back to the role's historical defaults (rows created
 *      before the permissions columns existed have NULLs there).
 */
export type PermissionKey =
  | 'createPages'
  | 'editPages'
  | 'submitForApproval'
  | 'approvePublish'
  | 'deletePages'
  | 'manageMedia'
  | 'manageForms'
  | 'editHeaderFooter'
  | 'manageUsers'
  | 'editSettings'

export const PERMISSION_KEYS: PermissionKey[] = [
  'createPages',
  'editPages',
  'submitForApproval',
  'approvePublish',
  'deletePages',
  'manageMedia',
  'manageForms',
  'editHeaderFooter',
  'manageUsers',
  'editSettings',
]

const ROLE_DEFAULTS: Record<'admin' | 'editor', Record<PermissionKey, boolean>> = {
  admin: {
    createPages: true,
    editPages: true,
    submitForApproval: true,
    approvePublish: true,
    deletePages: true,
    manageMedia: true,
    manageForms: true,
    editHeaderFooter: true,
    manageUsers: true,
    editSettings: true,
  },
  editor: {
    createPages: true,
    editPages: true,
    submitForApproval: true,
    approvePublish: false,
    deletePages: false,
    // Historically any logged-in user could work with media, forms and the
    // header/footer, so pre-permissions editor rows keep that.
    manageMedia: true,
    manageForms: true,
    editHeaderFooter: true,
    manageUsers: false,
    editSettings: false,
  },
}

type AnyUser = {
  role?: string | null
  permissions?: Partial<Record<PermissionKey, boolean | null>> | null
} | null

/**
 * Pure and import-safe from client components (ReviewControls uses it).
 *
 * The role fallback applies ONLY to legacy rows where no permission was ever
 * set. The moment ANY checkbox is explicitly set on a user, every unset key
 * counts as false — otherwise a user granted a single capability would
 * silently inherit the editor defaults for all the others.
 */
export const hasPermission = (user: AnyUser | undefined, key: PermissionKey): boolean => {
  if (!user) return false
  const perms = user.permissions
  const hasExplicit =
    perms != null && PERMISSION_KEYS.some((k) => typeof perms[k] === 'boolean')
  if (hasExplicit) return perms?.[key] === true
  const role = user.role === 'admin' ? 'admin' : 'editor'
  return ROLE_DEFAULTS[role][key]
}

/**
 * The hidden `role` is derived from the ticked permissions so everything that
 * still groups users into admin/editor (notification queries, old rows,
 * the fallback above) stays coherent. Any capability that can change what the
 * public sees or who can log in makes the user an "admin".
 */
export const deriveRole = (
  permissions: Partial<Record<PermissionKey, boolean | null>> | null | undefined,
): 'admin' | 'editor' =>
  permissions?.approvePublish ||
  permissions?.manageUsers ||
  permissions?.deletePages ||
  permissions?.editSettings
    ? 'admin'
    : 'editor'

/** Collection-level access: true when the request user has the capability. */
export const can =
  (key: PermissionKey): Access =>
  ({ req }) =>
    hasPermission(req?.user as AnyUser, key)

/** Field-level variant of `can`. */
export const canField =
  (key: PermissionKey): FieldAccess =>
  ({ req }) =>
    hasPermission(req?.user as AnyUser, key)

/**
 * `admin.hidden` helper — hides a sidebar tab from users without the
 * capability. Cosmetic only; the matching `access` rules are what actually
 * block reads/writes, so every hidden() must be paired with access config.
 */
export const hiddenWithout =
  (key: PermissionKey) =>
  ({ user }: { user: unknown }): boolean =>
    !hasPermission(user as AnyUser, key)

/** Any page-related capability — gates the Pages and Blog Articles tabs. */
export const hasAnyPagePermission = (user: AnyUser | undefined): boolean =>
  (['createPages', 'editPages', 'submitForApproval', 'approvePublish', 'deletePages'] as const).some(
    (key) => hasPermission(user, key),
  )
