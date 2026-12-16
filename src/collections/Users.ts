import type { CollectionConfig } from 'payload'

import { APIError } from 'payload'

import {
  can,
  deriveRole,
  grantableKeys,
  hiddenWithoutNav,
  isSuperAdmin,
  NAV_ITEMS,
  PERMISSION_KEYS,
  permissionVisible,
} from '@/access/permissions'
import {
  HIDE_SUPER_ADMIN_IN_ADMIN_UI,
  hideSuperAdminsFromList,
} from '@/access/superAdminVisibility'
import {
  permissionsFieldRead,
  permissionsFieldUpdate,
  superAdminFieldRead,
  superAdminFieldUpdate,
  usersDeleteAccess,
  usersReadAccess,
  usersUpdateAccess,
} from '@/access/usersAccess'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'updatedAt'],
    // Keeps super admin rows out of the Users list. Flip the switch in
    // src/access/superAdminVisibility.ts to show them again.
    baseListFilter: hideSuperAdminsFromList,
    // Users without "Manage users" don't see the Users tab; their own account
    // page (avatar menu) is separate and stays reachable.
    hidden: hiddenWithoutNav('users', 'manageUsers'),
  },
  auth: true,
  access: {
    // Only users with "Manage users" can provision or remove accounts.
    // Everyone else is read-only on their own record (needed for the account
    // menu and the UI's permission checks).
    create: can('manageUsers'),
    read: usersReadAccess,
    update: usersUpdateAccess,
    delete: usersDeleteAccess,
  },
  hooks: {
    beforeChange: [
      /**
       * Enforces the hierarchy: you can only hand out what you hold.
       *
       * A super admin may grant anything. Anyone else may only grant a
       * capability that is ticked on their own account, so the accounts they
       * create are always a subset of themselves and nobody can bootstrap their
       * way upward. The matching `condition` on each checkbox hides the boxes
       * they cannot grant; this is what stops a hand-written request.
       *
       * Only NEWLY added grants are checked, not the ones already on the record
       * — otherwise an admin changing their own password would be refused
       *  because their own existing admin permissions came back in the payload.
       */
      ({ data, operation, originalDoc, req }) => {
        // No request user means a trusted server-side call: a seed script, the
        // make-super-admin bootstrap, or Payload's own create-first-user flow.
        // An unauthenticated HTTP request cannot get here — `access.create`
        // already requires "Manage users".
        if (!req?.user) return data
        if (isSuperAdmin(req.user as never)) return data

        const submitted = (data?.permissions ?? {}) as Record<string, unknown>
        const existing = (originalDoc?.permissions ?? {}) as Record<string, unknown>
        const allowed = new Set<string>(grantableKeys(req.user as never))
        const added = PERMISSION_KEYS.filter(
          (key) => submitted[key] === true && existing[key] !== true && !allowed.has(key),
        )

        if (added.length) {
          throw new APIError(
            operation === 'create'
              ? 'You can only give a new user permissions you have yourself. These are not yours to give: ' +
                  added.join(', ')
              : 'You can only grant permissions you have yourself: ' + added.join(', '),
            403,
          )
        }

        /**
         * Same rule for the sidebar list. `null` means "everything", so an
         * admin whose own sidebar is restricted must not be able to save a
         * `null` (or a wider list) onto someone else and hand them back the
         * entries a super admin took away.
         */
        const actorNav = (req.user as { allowedNavItems?: unknown })?.allowedNavItems
        const actorNavList = Array.isArray(actorNav)
          ? actorNav.filter((v): v is string => typeof v === 'string')
          : null
        if (actorNavList !== null && 'allowedNavItems' in (data ?? {})) {
          const requested = Array.isArray(data.allowedNavItems)
            ? (data.allowedNavItems as unknown[]).filter((v): v is string => typeof v === 'string')
            : NAV_ITEMS.map((item) => item.id as string)
          data.allowedNavItems = requested.filter((id) => actorNavList.includes(id))
        }

        return data
      },
      /**
       * Never let a save silently drop super admin.
       *
       * While the "Super admin" checkbox is hidden it is not part of the admin
       * form, so a payload that carries `permissions` without that key must be
       * read as "unchanged", not as "set it to false". Without this, editing a
       * super admin's email would demote them — and since the checkbox is
       * hidden, there would be no way to notice or to put it back except by
       * running the script again.
       */
      ({ data, originalDoc }) => {
        const previous = originalDoc?.permissions?.superAdmin
        if (data?.permissions && data.permissions.superAdmin == null && previous != null) {
          data.permissions.superAdmin = previous
        }
        return data
      },
      // Users are permission-based; the legacy `role` is derived (hidden in
      // the UI) so old queries, the notification fan-out and pre-permissions
      // rows keep working. See src/access/permissions.ts.
      ({ data, originalDoc }) => {
        const merged: Record<string, unknown> = {
          ...(originalDoc?.permissions ?? {}),
          ...(data?.permissions ?? {}),
        }
        // Only derive when at least one permission is explicitly set. The admin
        // form always submits the (possibly all-null) permissions group — e.g.
        // on a password change — and deriving from all-nulls would silently
        // demote a legacy role-based admin to editor.
        const hasExplicit = Object.values(merged).some((v) => typeof v === 'boolean')
        if (hasExplicit) data.role = deriveRole(merged)
        return data
      },
    ],
  },
  fields: [
    {
      name: 'permissions',
      type: 'group',
      label: 'Permissions',
      admin: {
        description:
          'Tick exactly what this user is allowed to do. A user with none of these can log in but cannot change anything.',
      },
      access: {
        // Any user may READ their own permissions (the admin UI needs them to
        // decide which buttons to show), but only "Manage users" may write
        // them — closes the self-promotion path a crafted PATCH could take.
        read: permissionsFieldRead,
        update: permissionsFieldUpdate,
        create: permissionsFieldUpdate,
      },
      fields: [
        {
          name: 'superAdmin',
          type: 'checkbox',
          label: 'Super admin',
          admin: {
            description:
              'Full control, including the Super admin page where block and Settings-tab access is handed out. A super admin can create admins; an admin can only create editors. Only a super admin can tick this box.',
            /**
             * Hidden outright while the switch in superAdminVisibility.ts is
             * on. With it off, the control comes back but still only for a
             * super admin — a plain admin never sees it either way, and the
             * field access below is what actually stops them setting it.
             *
             * A failing condition preserves the stored value rather than
             * clearing it (addFieldStatePromise copies `data[field.name]` into
             * form state on the short-circuit path), so hiding this cannot
             * demote anyone. The beforeChange hook re-asserts that anyway.
             */
            condition: (_data, _siblingData, { user }) =>
              !HIDE_SUPER_ADMIN_IN_ADMIN_UI && isSuperAdmin(user as never),
          },
          access: {
            read: superAdminFieldRead,
            update: superAdminFieldUpdate,
            create: superAdminFieldUpdate,
          },
        },
        {
          name: 'createPages',
          type: 'checkbox',
          label: 'Create pages',
          admin: {
            condition: permissionVisible('createPages'),
            description: 'Can add new pages (as drafts).',
          },
        },
        {
          name: 'editPages',
          type: 'checkbox',
          label: 'Edit pages',
          admin: {
            condition: permissionVisible('editPages'),
            description:
              'Can edit pages that are in Draft or Changes Requested. Pages that are Pending or Approved stay locked unless the user also has "Approve & publish".',
          },
        },
        {
          name: 'submitForApproval',
          type: 'checkbox',
          label: 'Submit for approval',
          admin: {
            condition: permissionVisible('submitForApproval'),
            description: 'Can send a draft to the approval queue.',
          },
        },
        {
          name: 'approvePublish',
          type: 'checkbox',
          label: 'Approve & publish',
          admin: {
            condition: permissionVisible('approvePublish'),
            description:
              'Can approve, publish, unpublish, reject and request changes. Edits by this user go live immediately. Also receives "submitted for approval" emails.',
          },
        },
        {
          name: 'deletePages',
          type: 'checkbox',
          label: 'Delete pages',
          admin: { condition: permissionVisible('deletePages') },
        },
        {
          name: 'manageMedia',
          type: 'checkbox',
          label: 'Media',
          admin: {
            condition: permissionVisible('manageMedia'),
            description: 'Can upload, edit and delete images and documents. Shows the Media tab.',
          },
        },
        {
          name: 'manageForms',
          type: 'checkbox',
          label: 'Forms',
          admin: {
            condition: permissionVisible('manageForms'),
            description: 'Can build forms and read form submissions. Shows the Forms tabs.',
          },
        },
        {
          name: 'editHeaderFooter',
          type: 'checkbox',
          label: 'Header & Footer',
          admin: {
            condition: permissionVisible('editHeaderFooter'),
            description: 'Can edit the site header and footer. Shows those tabs.',
          },
        },
        {
          name: 'manageUsers',
          type: 'checkbox',
          label: 'Manage users',
          admin: {
            condition: permissionVisible('manageUsers'),
            description:
              'Can create, edit, delete users and set these permissions. Shows the Users tab.',
          },
        },
        {
          name: 'editSettings',
          type: 'checkbox',
          label: 'Edit site settings',
          admin: {
            condition: permissionVisible('editSettings'),
            description: 'Can change Settings (WhatsApp button, SMTP, YouTube).',
          },
        },
      ],
    },
    /**
     * Per-user visibility lists, both edited from the Super admin page
     * (/admin/super-admin) rather than this form — a raw JSON textarea of 46
     * block slugs is not something anyone should hand-edit.
     *
     * Stored as `json` on purpose. A `select` with `hasMany` would create a
     * Postgres enum of every block slug, so adding or renaming a block would
     * mean an enum migration every time. A jsonb column absorbs that for free.
     *
     * null / absent = every block is allowed. See the note in permissions.ts.
     */
    {
      name: 'allowedBlocks',
      type: 'json',
      label: 'Blocks this user can use',
      admin: { hidden: true },
      access: {
        read: superAdminFieldRead,
        update: superAdminFieldUpdate,
        create: superAdminFieldUpdate,
      },
    },
    {
      name: 'allowedSettingsTabs',
      type: 'json',
      label: 'Settings tabs this user can see',
      admin: { hidden: true },
      access: {
        read: superAdminFieldRead,
        update: superAdminFieldUpdate,
        create: superAdminFieldUpdate,
      },
    },
    /**
     * Which sidebar entries this account sees. Unlike the two lists above, this
     * one IS shown on this form — whoever creates a user usually knows right
     * then which screens that person should get, and making them finish in a
     * second place is how accounts end up with the default "everything".
     *
     * Writable by "Manage users", not just a super admin, for that reason. It
     * is not a privilege-escalation route: the beforeChange hook clamps whatever
     * is submitted to the saver's own list, so an admin can only ever pass on a
     * subset of the entries they have themselves, including on their own record.
     *
     * null / absent = every entry, same rule as the other two lists.
     */
    {
      name: 'allowedNavItems',
      type: 'json',
      label: 'Sidebar sections this user can see',
      admin: {
        components: {
          Field: '@/components/admin/NavItemsField#default',
        },
        description:
          'Untick a section to hide it from this user. This can only take things away — a section still needs the matching permission above to appear at all.',
      },
      access: {
        read: superAdminFieldRead,
        update: permissionsFieldUpdate,
        create: permissionsFieldUpdate,
      },
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      options: [
        { label: 'Super admin', value: 'super-admin' },
        { label: 'Admin', value: 'admin' },
        { label: 'Editor', value: 'editor' },
      ],
      admin: {
        // Derived from the permissions above (see the beforeChange hook);
        // never edited directly anymore.
        hidden: true,
      },
      access: {
        read: permissionsFieldRead,
        // Writable only by "Manage users" — field access filtering runs AFTER
        // the collection beforeChange hook, so the derived value the hook sets
        // must survive it for the permitted writers and is stripped for
        // everyone else (closing the crafted-PATCH self-promotion path).
        update: permissionsFieldUpdate,
        create: permissionsFieldUpdate,
      },
    },
  ],
}
