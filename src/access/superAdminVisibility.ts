import type { BaseFilter } from 'payload'

/* ═══════════════════════════════════════════════════════════════════════════
 *  THE ONE SWITCH
 *
 *  true  → super admin accounts are hidden from the Users list, and the
 *          "Super admin" checkbox is hidden from the user edit form.
 *  false → both become visible again (the checkbox still only shows to a
 *          super admin — that part is a security rule, not cosmetics).
 *
 *  Change this line, save, reload /admin. Nothing else to touch.
 * ═══════════════════════════════════════════════════════════════════════════ */

export const HIDE_SUPER_ADMIN_IN_ADMIN_UI = true

/**
 * Keeps super admin rows out of the Users list view.
 *
 * `baseListFilter` is applied to the list query itself, so the rows are not
 * merely hidden in the markup — the count and the pagination match what is
 * shown. It does NOT apply to `payload.find()`, which is why the Super admin
 * page can still list every account.
 *
 * Trade-off worth knowing: with this on, a super admin cannot open their own
 * record from the Users list either. Their own account stays reachable through
 * the avatar menu → Account, and other super admins can be managed with
 * `npm run make:super-admin`.
 */
export const hideSuperAdminsFromList: BaseFilter = () =>
  HIDE_SUPER_ADMIN_IN_ADMIN_UI ? { role: { not_equals: 'super-admin' } } : null
