import type { CollectionConfig } from 'payload'

import { can, deriveRole, hiddenWithout } from '@/access/permissions'
import {
  permissionsFieldRead,
  permissionsFieldUpdate,
  usersReadAccess,
  usersUpdateAccess,
} from '@/access/usersAccess'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'updatedAt'],
    // Users without "Manage users" don't see the Users tab; their own account
    // page (avatar menu) is separate and stays reachable.
    hidden: hiddenWithout('manageUsers'),
  },
  auth: true,
  access: {
    // Only users with "Manage users" can provision or remove accounts.
    // Everyone else is read-only on their own record (needed for the account
    // menu and the UI's permission checks).
    create: can('manageUsers'),
    read: usersReadAccess,
    update: usersUpdateAccess,
    delete: can('manageUsers'),
  },
  hooks: {
    beforeChange: [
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
          name: 'createPages',
          type: 'checkbox',
          label: 'Create pages',
          admin: { description: 'Can add new pages (as drafts).' },
        },
        {
          name: 'editPages',
          type: 'checkbox',
          label: 'Edit pages',
          admin: {
            description:
              'Can edit pages that are in Draft or Changes Requested. Pages that are Pending or Approved stay locked unless the user also has "Approve & publish".',
          },
        },
        {
          name: 'submitForApproval',
          type: 'checkbox',
          label: 'Submit for approval',
          admin: { description: 'Can send a draft to the approval queue.' },
        },
        {
          name: 'approvePublish',
          type: 'checkbox',
          label: 'Approve & publish',
          admin: {
            description:
              'Can approve, publish, unpublish, reject and request changes. Edits by this user go live immediately. Also receives "submitted for approval" emails.',
          },
        },
        {
          name: 'deletePages',
          type: 'checkbox',
          label: 'Delete pages',
        },
        {
          name: 'manageMedia',
          type: 'checkbox',
          label: 'Media',
          admin: { description: 'Can upload, edit and delete images and documents. Shows the Media tab.' },
        },
        {
          name: 'manageForms',
          type: 'checkbox',
          label: 'Forms',
          admin: {
            description: 'Can build forms and read form submissions. Shows the Forms tabs.',
          },
        },
        {
          name: 'editHeaderFooter',
          type: 'checkbox',
          label: 'Header & Footer',
          admin: { description: 'Can edit the site header and footer. Shows those tabs.' },
        },
        {
          name: 'manageUsers',
          type: 'checkbox',
          label: 'Manage users',
          admin: { description: 'Can create, edit, delete users and set these permissions. Shows the Users tab.' },
        },
        {
          name: 'editSettings',
          type: 'checkbox',
          label: 'Edit site settings',
          admin: { description: 'Can change Settings (WhatsApp button, SMTP, YouTube).' },
        },
      ],
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      options: [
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
