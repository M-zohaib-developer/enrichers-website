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
  | 'superAdmin'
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
  'superAdmin',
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

/**
 * Capabilities that make a user an "admin" rather than an "editor". A user with
 * "Manage users" but WITHOUT "Super admin" may only create and edit accounts
 * that stay below this line — i.e. editors. Only a super admin can mint
 * another admin or another super admin.
 */
export const ADMIN_LEVEL_KEYS: PermissionKey[] = [
  'superAdmin',
  'approvePublish',
  'manageUsers',
  'deletePages',
  'editSettings',
]

const ROLE_DEFAULTS: Record<'admin' | 'editor', Record<PermissionKey, boolean>> = {
  admin: {
    // Super admin is never inherited from a legacy role — it has to be ticked
    // explicitly (or set by scripts/make-super-admin.ts). Otherwise every
    // pre-existing admin row would silently become a super admin.
    superAdmin: false,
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
    superAdmin: false,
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

/**
 * `id` is listed only so this stays assignable from every authenticated
 * document Payload can put on `req.user`. Since the MCP plugin added its own
 * auth-enabled `payload-mcp-api-keys` collection, `TypedUser` is a union, and
 * without a shared property TypeScript's weak-type check rejects the union at
 * every call site. An API-key document reaching here has no `permissions`, so
 * `hasPermission` returns false for it — which is the safe answer.
 */
type AnyUser = {
  allowedBlocks?: unknown
  allowedNavItems?: unknown
  allowedSettingsTabs?: unknown
  id?: number | string
  role?: string | null
  permissions?: Partial<Record<PermissionKey, boolean | null>> | null
} | null

/**
 * The top of the hierarchy. A super admin always has every capability and is
 * never restricted by the per-user block / settings-tab lists — those lists are
 * the thing a super admin *hands out*, so being bound by them would lock the
 * only account that can edit them out of its own control page.
 */
export const isSuperAdmin = (user: AnyUser | undefined): boolean =>
  Boolean(user) && (user?.permissions?.superAdmin === true || user?.role === 'super-admin')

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
  if (isSuperAdmin(user)) return true
  const perms = user.permissions
  const hasExplicit = perms != null && PERMISSION_KEYS.some((k) => typeof perms[k] === 'boolean')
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
): 'admin' | 'editor' | 'super-admin' => {
  if (permissions?.superAdmin) return 'super-admin'
  return permissions?.approvePublish ||
    permissions?.manageUsers ||
    permissions?.deletePages ||
    permissions?.editSettings
    ? 'admin'
    : 'editor'
}

/** Access helper: the gate on everything only a super admin may touch. */
export const isSuperAdminAccess: Access = ({ req }) => isSuperAdmin(req?.user as AnyUser)

/** Field-level variant of `isSuperAdminAccess`. */
export const isSuperAdminFieldAccess: FieldAccess = ({ req }) => isSuperAdmin(req?.user as AnyUser)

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
  (
    ['createPages', 'editPages', 'submitForApproval', 'approvePublish', 'deletePages'] as const
  ).some((key) => hasPermission(user, key))

/* ------------------------------------------------------------------------- *
 * Per-user visibility: which blocks and which Settings tabs a user may see.
 *
 * Both are stored on the user as a plain JSON array of ids (`allowedBlocks`,
 * `allowedSettingsTabs`) and are edited from the Super admin page.
 *
 * `null` / absent means "everything", NOT "nothing". That distinction matters:
 * every account that existed before these columns did has NULL there, and a
 * NULL that meant "nothing" would hide all 46 blocks from every editor the
 * moment this shipped. An empty array `[]` is the explicit "nothing" — it is
 * what a super admin produces by unticking every box.
 * ------------------------------------------------------------------------- */

/** The Settings global's tabs. `id` must match the tab ids in SiteSettings/config.ts. */
export const SETTINGS_TABS = [
  { id: 'whatsapp', label: 'WhatsApp button' },
  { id: 'email', label: 'Email (SMTP)' },
  { id: 'identity', label: 'Site Identity' },
  { id: 'seo', label: 'SEO & Analytics' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'popups', label: 'Pop-ups' },
] as const

export type SettingsTabId = (typeof SETTINGS_TABS)[number]['id']

/** Narrows an unknown JSON column to a list of ids, or null when unset. */
const toIdList = (value: unknown): string[] | null =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : null

/** The blocks this user may use, or `null` for "all of them". */
export const allowedBlockList = (user: AnyUser | undefined): string[] | null => {
  if (isSuperAdmin(user)) return null
  return toIdList(user?.allowedBlocks)
}

export const isBlockAllowed = (user: AnyUser | undefined, slug: string): boolean => {
  const list = allowedBlockList(user)
  return list === null || list.includes(slug)
}

/**
 * `admin.condition` for a permission checkbox on the Users form.
 *
 * You can only hand out what you hold. An admin who was never given "Forms"
 * does not see a "Forms" box to tick, so they cannot create someone with more
 * access than themselves — the account they create is always a subset of their
 * own. A super admin sees every box.
 *
 * This is the visible half of the rule; the beforeChange hook in Users.ts is
 * the half that actually enforces it, because hiding a field does not stop a
 * hand-written request from setting it.
 */
export const permissionVisible =
  (key: PermissionKey) =>
  (_data: unknown, _siblingData: unknown, { user }: { user?: unknown }): boolean =>
    isSuperAdmin(user as AnyUser) || hasPermission(user as AnyUser, key)

/**
 * The permission keys `actor` is allowed to grant to someone else.
 * A super admin may grant all of them.
 */
export const grantableKeys = (actor: AnyUser | undefined): PermissionKey[] => {
  if (isSuperAdmin(actor)) return [...PERMISSION_KEYS]
  // Super admin is never grantable by a non-super-admin, even if some legacy
  // row somehow reports it true without `isSuperAdmin` agreeing.
  return PERMISSION_KEYS.filter((key) => key !== 'superAdmin' && hasPermission(actor, key))
}

/* ------------------------------------------------------------------------- *
 * Sidebar visibility.
 *
 * Every entry in the admin sidebar already has a capability behind it — Media
 * needs `manageMedia`, Users needs `manageUsers`, and so on. This list narrows
 * that further per account: a super admin can take an entry away from someone
 * who would otherwise qualify for it.
 *
 * It can only ever REMOVE. Ticking "Media" for a user who has no `manageMedia`
 * does not show them Media, because the capability is still the gate. A list
 * that could widen access would be a second, competing permission system, and
 * the sidebar would start showing people screens they are not allowed to use.
 *
 * `mcpConnections` is the reason this exists as its own list rather than more
 * permission checkboxes: that page is a custom admin view with no collection
 * behind it, so there was no capability to switch off.
 * ------------------------------------------------------------------------- */

/**
 * `permission: null` means the entry has no capability gate of its own, so the
 * sidebar list is the only thing controlling it.
 */
export const NAV_ITEMS = [
  // Pages and Blog Articles answer to `hasAnyPagePermission`, which is five
  // capabilities rather than one, so their `permission` stays null and the
  // collection's own `hidden` keeps that check. `gate` is what the UI says.
  { gate: 'any page permission', id: 'pages', label: 'Pages', permission: null },
  { gate: 'any page permission', id: 'blogArticles', label: 'Blog Articles', permission: null },
  { gate: 'Media', id: 'media', label: 'Media', permission: 'manageMedia' },
  { gate: 'Forms', id: 'forms', label: 'Forms', permission: 'manageForms' },
  { gate: 'Forms', id: 'formSubmissions', label: 'Form Submissions', permission: 'manageForms' },
  { gate: 'Manage users', id: 'users', label: 'Users', permission: 'manageUsers' },
  { gate: 'Header & Footer', id: 'header', label: 'Header', permission: 'editHeaderFooter' },
  { gate: 'Header & Footer', id: 'footer', label: 'Footer', permission: 'editHeaderFooter' },
  { gate: 'Edit site settings', id: 'settings', label: 'Settings', permission: 'editSettings' },
  // The only entry with no capability behind it at all — this list is its
  // sole control, which is why the list had to exist.
  { gate: null, id: 'mcpConnections', label: 'MCP Connections (AI Integrations)', permission: null },
] as const satisfies ReadonlyArray<{
  gate: string | null
  id: string
  label: string
  permission: PermissionKey | null
}>

export type NavItemId = (typeof NAV_ITEMS)[number]['id']

/** The sidebar entries this user may see, or `null` for "all of them". */
export const allowedNavItemList = (user: AnyUser | undefined): string[] | null => {
  if (isSuperAdmin(user)) return null
  return toIdList(user?.allowedNavItems)
}

export const isNavItemAllowed = (user: AnyUser | undefined, id: NavItemId): boolean => {
  const list = allowedNavItemList(user)
  return list === null || list.includes(id)
}

/**
 * `admin.hidden` helper for a sidebar entry that also has a capability behind
 * it. Both have to pass, which is what keeps this list narrowing-only.
 *
 * Cosmetic, like `hiddenWithout` — hiding a nav entry does not stop anyone
 * typing the URL, so the collection's own `access` rules remain the real gate.
 * For `mcpConnections`, which has no collection, the view itself re-checks.
 */
export const hiddenWithoutNav =
  (id: NavItemId, key?: PermissionKey) =>
  ({ user }: { user: unknown }): boolean => {
    const u = user as AnyUser
    if (key && !hasPermission(u, key)) return true
    return !isNavItemAllowed(u, id)
  }

/** The Settings tabs this user may see, or `null` for "all of them". */
export const allowedSettingsTabList = (user: AnyUser | undefined): string[] | null => {
  if (isSuperAdmin(user)) return null
  return toIdList(user?.allowedSettingsTabs)
}

export const isSettingsTabAllowed = (user: AnyUser | undefined, id: SettingsTabId): boolean => {
  const list = allowedSettingsTabList(user)
  return list === null || list.includes(id)
}

/**
 * `admin.condition` helper for a Settings tab. Payload passes the logged-in
 * user as the third argument, so the tab can disappear per account.
 */
export const settingsTabVisible =
  (id: SettingsTabId) =>
  (_data: unknown, _siblingData: unknown, { user }: { user?: unknown }): boolean =>
    isSettingsTabAllowed(user as AnyUser, id)
