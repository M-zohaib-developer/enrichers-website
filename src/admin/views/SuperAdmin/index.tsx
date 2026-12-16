import type { AdminViewServerProps, Block, Field } from 'payload'

import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import React from 'react'

import { isSuperAdmin, NAV_ITEMS, SETTINGS_TABS } from '@/access/permissions'
import { Pages } from '@/collections/Pages'

import { SuperAdminClient } from './Client'

/**
 * Super admin control page — /admin/super-admin.
 *
 * Lists every account and lets a super admin tick which of the 46 layout
 * blocks, which Settings tabs and which sidebar sections that account may see.
 * The ticks are stored on the user as `allowedBlocks` / `allowedSettingsTabs` /
 * `allowedNavItems` (see Users.ts), and are read back by the block picker, the
 * dashboard overview, the Settings tabs and every collection's `admin.hidden`.
 *
 * Registered through `admin.components.views` in payload.config.ts. A custom
 * root view gets no admin chrome of its own — `templateType` is left undefined
 * for custom routes in getRouteData — so the sidebar and header are added here
 * by wrapping the page in Payload's own `DefaultTemplate`.
 */

/** Walks the Pages field tree to find the layout blocks array. */
const findLayoutBlocks = (fields: Field[]): Block[] => {
  for (const field of fields) {
    if (field.type === 'blocks' && field.name === 'layout') {
      return field.blocks as Block[]
    }
    if (field.type === 'tabs') {
      for (const tab of field.tabs) {
        const found = findLayoutBlocks(tab.fields)
        if (found.length) return found
      }
    }
    if ('fields' in field && Array.isArray(field.fields)) {
      const found = findLayoutBlocks(field.fields)
      if (found.length) return found
    }
  }
  return []
}

const humanise = (slug: string): string =>
  slug.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase())

const SuperAdminView = async ({
  initPageResult,
  params,
  searchParams,
}: AdminViewServerProps) => {
  const { locale, permissions, req, visibleEntities } = initPageResult
  const { payload, user } = req

  // Payload's Root view skips its own auth redirect for custom admin views
  // (see isCustomAdminView in views/Root), so a logged-out visitor would land
  // here and render the shell with no user. Send them to the login screen.
  if (!user) redirect('/admin/login?redirect=%2Fadmin%2Fsuper-admin')

  const chrome = (children: React.ReactNode) => (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={payload}
      permissions={permissions}
      req={req}
      searchParams={searchParams}
      user={user ?? undefined}
      visibleEntities={{
        collections: visibleEntities?.collections,
        globals: visibleEntities?.globals,
      }}
    >
      {children}
    </DefaultTemplate>
  )

  if (!isSuperAdmin(user as never)) {
    return chrome(
      <div className="super-admin super-admin--denied">
        <h1 className="super-admin__title">Super admin</h1>
        <p className="super-admin__intro">
          This page is only available to super admins. Ask a super admin if you need access.
        </p>
      </div>,
    )
  }

  const blocks = findLayoutBlocks(Pages.fields)
    .map((block) => {
      const singular = block.labels?.singular
      return {
        label: typeof singular === 'string' ? singular : humanise(block.slug),
        slug: block.slug,
      }
    })
    .sort((a, b) => a.label.localeCompare(b.label))

  // overrideAccess is deliberate: we have already established the requester is
  // a super admin, and the field-level access on allowedBlocks would otherwise
  // strip the very values this page exists to display.
  const { docs } = await payload.find({
    collection: 'users',
    depth: 0,
    limit: 200,
    overrideAccess: true,
    sort: 'email',
  })

  const users = docs.map((doc) => ({
    allowedBlocks: Array.isArray(doc.allowedBlocks)
      ? (doc.allowedBlocks as string[]).filter((s) => typeof s === 'string')
      : null,
    allowedNavItems: Array.isArray(doc.allowedNavItems)
      ? (doc.allowedNavItems as string[]).filter((s) => typeof s === 'string')
      : null,
    allowedSettingsTabs: Array.isArray(doc.allowedSettingsTabs)
      ? (doc.allowedSettingsTabs as string[]).filter((s) => typeof s === 'string')
      : null,
    email: doc.email,
    id: doc.id,
    isSelf: doc.id === user?.id,
    isSuperAdmin: isSuperAdmin(doc as never),
    role: typeof doc.role === 'string' ? doc.role : 'editor',
  }))

  return chrome(
    <SuperAdminClient
      blocks={blocks}
      navItems={NAV_ITEMS.map((item) => ({ gate: item.gate, id: item.id, label: item.label }))}
      settingsTabs={SETTINGS_TABS.map((tab) => ({ id: tab.id, label: tab.label }))}
      users={users}
    />,
  )
}

export default SuperAdminView
