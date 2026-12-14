import type { CollectionConfig } from 'payload'
import {
  MetaTitleField,
  MetaImageField,
  MetaDescriptionField,
  OverviewField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'

import { HomeBlocks } from '@/blocks/home'
import { revalidatePage, revalidatePageAfterDelete } from './hooks/revalidatePage'
import { pagesReviewGuard } from './hooks/pagesReviewGuard'
import { mcpWriteGuard } from './hooks/mcpWriteGuard'
import { pagesReviewAfterChange } from './hooks/pagesReviewAfterChange'
import { generatePreviewPath } from '@/utilities/generatePreviewPath'
import { authenticatedOrPublished } from '@/access/authenticatedOrPublished'
import { can, canField, hasAnyPagePermission, isNavItemAllowed } from '@/access/permissions'
import { pagesUpdateAccess } from '@/access/pagesUpdateAccess'

export const Pages: CollectionConfig = {
  slug: 'pages',
  access: {
    read: authenticatedOrPublished,
    create: can('createPages'),
    update: pagesUpdateAccess,
    delete: can('deletePages'),
  },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'reviewStatus', 'updatedAt'],
    // Tab visibility follows the user's page permissions, and a super admin can
    // additionally take the entry away per account from the Super admin page.
    // The access rules above are what actually enforce any of it.
    hidden: ({ user }) =>
      !hasAnyPagePermission(user as any) || !isNavItemAllowed(user as any, 'pages'),
    components: {
      edit: {
        beforeDocumentControls: ['@/admin/components/ReviewControls#default'],
      },
    },
    livePreview: {
      url: ({ data }) => generatePreviewPath({ collection: 'pages', slug: data?.slug }),
    },
    preview: (data) =>
      generatePreviewPath({ collection: 'pages', slug: data?.slug as string }),
  },
  fields: [
    // ─── Review workflow (sidebar) ─────────────────────────────────────────
    // These must remain OUTSIDE the tabs block — position: 'sidebar' only
    // works at the top level of the fields array, not inside a tab.
    {
      name: 'reviewStatus',
      type: 'select',
      defaultValue: 'draft',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Pending Approval', value: 'pending' },
        { label: 'Changes Requested', value: 'changes_requested' },
        { label: 'Approved', value: 'approved' },
      ],
      admin: {
        position: 'sidebar',
        description:
          'Draft = editor is still writing. Pending = waiting on admin. Changes Requested = admin returned it. Approved = admin published it.',
      },
      // Editors can read it; the hook enforces which transitions they may
      // write. Field-level `update` stays open because editors legitimately
      // need to flip draft→pending; the hook validates the value.
    },
    {
      name: 'reviewNote',
      type: 'textarea',
      admin: {
        position: 'sidebar',
        description: 'Admin fills this in when requesting changes. Shown to the editor on reopen.',
        condition: (_data, siblingData) =>
          siblingData?.reviewStatus === 'changes_requested' ||
          siblingData?.reviewStatus === 'pending',
      },
      access: {
        // Only a reviewer ("Approve & publish") can write a review note.
        // Editors read it (they need to see the feedback), but cannot
        // silently blank it out.
        update: canField('approvePublish'),
        create: canField('approvePublish'),
      },
    },
    {
      name: 'submittedBy',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'submittedAt',
      type: 'date',
      admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'reviewedBy',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'reviewedAt',
      type: 'date',
      admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'seoHealth',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: {
          Field: '@/admin/components/SeoAnalyzer#SeoAnalyzer',
        },
      },
    },
    // ─── Tabbed main area ──────────────────────────────────────────────────
    // Unnamed tabs = purely visual. All fields land at the top level of the
    // document (doc.title, doc.meta.title, etc.) — no extra DB tables.
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            { name: 'title', type: 'text', required: true },
            { name: 'slug', type: 'text', required: true, unique: true },
            {
              name: 'layout',
              type: 'blocks',
              required: true,
              blocks: HomeBlocks,
              admin: {
                initCollapsed: true,
                components: {
                  Field: '@/fields/LayoutBlocksField#LayoutBlocksField',
                },
              },
            },
          ],
        },
        {
          name: 'meta',
          label: 'SEO',
          fields: [
            OverviewField({
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
              imagePath: 'meta.image',
            }),
            MetaTitleField({ hasGenerateFn: true }),
            MetaImageField({ relationTo: 'media' }),
            MetaDescriptionField({}),
            PreviewField({
              hasGenerateFn: true,
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
            }),
          ],
        },
      ],
    },
  ],
  versions: {
    // Autosave is OFF on purpose: live preview streams the unsaved form state
    // into the iframe via postMessage (see LivePreviewPage), so nothing needs
    // to touch the database while someone is typing. Content is only written
    // when the user clicks "Save changes" (draft) or "Publish changes".
    drafts: true,
    maxPerDoc: 20,
  },
  hooks: {
    // mcpWriteGuard runs first so pagesReviewGuard then sees values that are
    // already pinned to draft. Order matters: swapping them would let a
    // reviewer's API key publish before the MCP rule ever ran.
    beforeChange: [mcpWriteGuard, pagesReviewGuard],
    afterChange: [revalidatePage, pagesReviewAfterChange],
    afterDelete: [revalidatePageAfterDelete],
  },
}
