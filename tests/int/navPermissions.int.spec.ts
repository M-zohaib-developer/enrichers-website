import { beforeAll, describe, expect, it } from 'vitest'

import {
  allowedNavItemList,
  grantableKeys,
  hiddenWithoutNav,
  isNavItemAllowed,
  NAV_ITEMS,
  permissionVisible,
  PERMISSION_KEYS,
} from '@/access/permissions'

/**
 * The sidebar list and the "you can only hand out what you hold" rule.
 *
 * These are access-control decisions, so they are tested as pure functions
 * rather than through the UI — the checkbox is cosmetic, these are what
 * actually decide who sees what.
 */

// Tells React the clicks below are inside act(), which stops it warning that
// state updates were not wrapped.
beforeAll(() => {
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
})

const superAdmin = { id: 1, permissions: { superAdmin: true } }
const fullAdmin = {
  id: 2,
  permissions: {
    approvePublish: true,
    createPages: true,
    deletePages: true,
    editHeaderFooter: true,
    editPages: true,
    editSettings: true,
    manageForms: true,
    manageMedia: true,
    manageUsers: true,
    submitForApproval: true,
    superAdmin: false,
  },
}
const mediaOnlyAdmin = {
  id: 3,
  permissions: { manageMedia: true, manageUsers: true, superAdmin: false },
}

describe('sidebar sections', () => {
  it('treats an unset list as every section, not as none', () => {
    // The column is NULL on every account that predates it. If NULL read as
    // "nothing", shipping this would empty everyone's sidebar at once.
    expect(allowedNavItemList({ id: 9, permissions: { createPages: true } })).toBeNull()
    for (const item of NAV_ITEMS) {
      expect(isNavItemAllowed({ id: 9, permissions: { createPages: true } }, item.id)).toBe(true)
    }
  })

  it('treats an empty list as nothing, which is what unticking every box gives', () => {
    const user = { allowedNavItems: [], id: 9, permissions: { createPages: true } }
    expect(allowedNavItemList(user)).toEqual([])
    expect(isNavItemAllowed(user, 'media')).toBe(false)
  })

  it('hides only what was unticked', () => {
    const user = {
      allowedNavItems: ['pages', 'media'],
      id: 9,
      permissions: { createPages: true, manageMedia: true },
    }
    expect(isNavItemAllowed(user, 'media')).toBe(true)
    expect(isNavItemAllowed(user, 'mcpConnections')).toBe(false)
  })

  it('never restricts a super admin, whatever is stored on the row', () => {
    const boxedIn = { allowedNavItems: [], id: 1, permissions: { superAdmin: true } }
    expect(allowedNavItemList(boxedIn)).toBeNull()
    expect(isNavItemAllowed(boxedIn, 'mcpConnections')).toBe(true)
  })

  it('can take the MCP Connections page away — the one entry with no permission behind it', () => {
    const mcp = NAV_ITEMS.find((item) => item.id === 'mcpConnections')!
    expect(mcp.permission).toBeNull()
    expect(mcp.gate).toBeNull()
    const user = { allowedNavItems: ['pages'], id: 9, permissions: { createPages: true } }
    expect(isNavItemAllowed(user, 'mcpConnections')).toBe(false)
  })
})

describe('hiddenWithoutNav — narrowing only, never widening', () => {
  it('hides when the capability is missing even if the section is ticked', () => {
    const hidden = hiddenWithoutNav('media', 'manageMedia')
    const user = { allowedNavItems: ['media'], id: 9, permissions: { createPages: true } }
    expect(hidden({ user })).toBe(true)
  })

  it('hides when the capability is held but the section was unticked', () => {
    const hidden = hiddenWithoutNav('media', 'manageMedia')
    const user = { allowedNavItems: ['pages'], id: 9, permissions: { manageMedia: true } }
    expect(hidden({ user })).toBe(true)
  })

  it('shows only when both agree', () => {
    const hidden = hiddenWithoutNav('media', 'manageMedia')
    const user = { allowedNavItems: ['media'], id: 9, permissions: { manageMedia: true } }
    expect(hidden({ user })).toBe(false)
  })

  it('shows a section with no capability behind it unless it was unticked', () => {
    const hidden = hiddenWithoutNav('mcpConnections')
    expect(hidden({ user: { id: 9, permissions: { createPages: true } } })).toBe(false)
    expect(
      hidden({ user: { allowedNavItems: [], id: 9, permissions: { createPages: true } } }),
    ).toBe(true)
  })

  it('hides everything from a logged-out visitor', () => {
    expect(hiddenWithoutNav('media', 'manageMedia')({ user: null })).toBe(true)
  })
})

describe('you can only hand out what you hold', () => {
  it('lets a super admin grant every permission', () => {
    expect(grantableKeys(superAdmin).sort()).toEqual([...PERMISSION_KEYS].sort())
  })

  it('never lets a non-super-admin grant super admin', () => {
    expect(grantableKeys(fullAdmin)).not.toContain('superAdmin')
    expect(grantableKeys(mediaOnlyAdmin)).not.toContain('superAdmin')
  })

  it('limits an admin to the permissions ticked on their own account', () => {
    expect(grantableKeys(mediaOnlyAdmin).sort()).toEqual(['manageMedia', 'manageUsers'])
    expect(grantableKeys(mediaOnlyAdmin)).not.toContain('manageForms')
    expect(grantableKeys(mediaOnlyAdmin)).not.toContain('approvePublish')
  })

  it('gives a logged-out request nothing to grant', () => {
    expect(grantableKeys(null)).toEqual([])
  })

  it('shows a checkbox only to someone who could actually grant it', () => {
    const forms = permissionVisible('manageForms')
    expect(forms(null, null, { user: superAdmin })).toBe(true)
    expect(forms(null, null, { user: fullAdmin })).toBe(true)
    expect(forms(null, null, { user: mediaOnlyAdmin })).toBe(false)
  })

  it('cannot be escalated by granting yourself through a subordinate', () => {
    // The account mediaOnlyAdmin creates can never hold a capability
    // mediaOnlyAdmin lacks, so there is no chain that ends up wider.
    const granted = grantableKeys(mediaOnlyAdmin)
    const created = { id: 4, permissions: Object.fromEntries(granted.map((k) => [k, true])) }
    expect(grantableKeys(created).sort()).toEqual(granted.sort())
  })
})

describe('the nav list is coherent', () => {
  it('has no duplicate ids', () => {
    const ids = NAV_ITEMS.map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('only names real permission keys', () => {
    for (const item of NAV_ITEMS) {
      if (item.permission !== null) expect(PERMISSION_KEYS).toContain(item.permission)
    }
  })

  it('gives every entry a human gate label or an explicit none', () => {
    for (const item of NAV_ITEMS) {
      expect(item.gate === null || item.gate.length > 0).toBe(true)
      // A raw permission key must never reach the screen.
      if (item.gate) expect(PERMISSION_KEYS).not.toContain(item.gate)
    }
  })
})

describe('the Sidebar pane renders', () => {
  /**
   * Driven through react-dom directly rather than Testing Library: the
   * `@testing-library/dom` peer is not installed, and the pane only appears
   * after a real click, so a static render would never reach it.
   */
  const mount = async () => {
    const { createElement } = await import('react')
    const { act } = await import('react')
    const { createRoot } = await import('react-dom/client')
    const { SuperAdminClient } = await import('@/admin/views/SuperAdmin/Client')

    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)

    await act(async () => {
      root.render(
        createElement(SuperAdminClient, {
          blocks: [{ label: 'Service Hero', slug: 'serviceHero' }],
          navItems: NAV_ITEMS.map((i) => ({ gate: i.gate, id: i.id, label: i.label })),
          settingsTabs: [{ id: 'whatsapp', label: 'WhatsApp button' }],
          users: [
            {
              allowedBlocks: null,
              allowedNavItems: ['pages'],
              allowedSettingsTabs: null,
              email: 'admin@example.com',
              id: 1,
              isSelf: false,
              isSuperAdmin: false,
              role: 'admin',
            },
          ],
        }),
      )
    })

    const openSidebar = async () => {
      const tab = [...host.querySelectorAll('button[role="tab"]')].find(
        (b) => b.textContent === 'Sidebar',
      ) as HTMLButtonElement
      expect(tab).toBeTruthy()
      await act(async () => {
        tab.click()
      })
    }

    return { host, openSidebar }
  }

  it('counts the saved sections, not the whole list', async () => {
    const { host } = await mount()
    expect(host.textContent).toContain('1 of 10 sidebar sections')
  })

  it('lists every section once the Sidebar tab is clicked', async () => {
    const { host, openSidebar } = await mount()
    await openSidebar()
    for (const item of NAV_ITEMS) {
      expect(host.textContent).toContain(item.label)
    }
  })

  it('ticks only the saved section and leaves the other nine clear', async () => {
    const { host, openSidebar } = await mount()
    await openSidebar()
    const boxes = [...host.querySelectorAll('input[type="checkbox"]')] as HTMLInputElement[]
    expect(boxes).toHaveLength(NAV_ITEMS.length)
    expect(boxes.filter((b) => b.checked)).toHaveLength(1)
  })

  it('names the permission in English, never as a key', async () => {
    const { host, openSidebar } = await mount()
    await openSidebar()
    const gates = [...host.querySelectorAll('.super-admin__nav-gate')].map((n) => n.textContent)
    expect(gates).toHaveLength(NAV_ITEMS.length)
    expect(gates).toContain('needs "Media"')
    expect(gates.filter((g) => g === 'needs "Header & Footer"')).toHaveLength(2)
    // MCP Connections is the one entry with nothing behind it.
    expect(gates.filter((g) => g === 'no permission needed')).toHaveLength(1)
    expect(host.innerHTML).not.toContain('manageMedia')
    expect(host.innerHTML).not.toContain('editHeaderFooter')
  })
})

describe('AI Integrations follows one tick, and keys stay private', () => {
  const loadKeyCollection = async () => {
    const config = await (await import('@/payload.config')).default
    return config.collections.find((c) => c.slug === 'payload-mcp-api-keys')!
  }

  it('hides the raw API-keys collection when MCP Connections is unticked', async () => {
    const collection = await loadKeyCollection()
    const hidden = collection.admin?.hidden
    expect(typeof hidden).toBe('function')
    const blocked = { allowedNavItems: ['pages'], id: 9, permissions: { createPages: true } }
    const allowed = { allowedNavItems: ['mcpConnections'], id: 9, permissions: { createPages: true } }
    expect((hidden as (a: { user: unknown }) => boolean)({ user: blocked })).toBe(true)
    expect((hidden as (a: { user: unknown }) => boolean)({ user: allowed })).toBe(false)
  })

  it('keeps the group and the page on the same tick, so neither leaks without the other', async () => {
    const collection = await loadKeyCollection()
    expect(collection.admin?.group).toBe('AI Integrations')
    // Both the custom page and this table answer to the one nav id.
    const blocked = { allowedNavItems: [], id: 9, permissions: { createPages: true } }
    expect(isNavItemAllowed(blocked, 'mcpConnections')).toBe(false)
    expect(
      (collection.admin?.hidden as (a: { user: unknown }) => boolean)({ user: blocked }),
    ).toBe(true)
  })

  it('never lets anyone list another user’s keys — super admin included', async () => {
    const { getPayload } = await import('payload')
    const config = (await import('@/payload.config')).default
    const payload = await getPayload({ config: await config })

    const { docs: users } = await payload.find({
      collection: 'users',
      depth: 0,
      limit: 20,
      overrideAccess: true,
    })
    const everyKey = await payload.find({
      collection: 'payload-mcp-api-keys',
      depth: 0,
      limit: 100,
      overrideAccess: true,
    })
    // Only meaningful if more than one person owns a key.
    const owners = new Set(everyKey.docs.map((d) => String((d as { user?: unknown }).user)))
    expect(owners.size).toBeGreaterThan(1)

    for (const user of users) {
      const mine = await payload.find({
        collection: 'payload-mcp-api-keys',
        depth: 0,
        limit: 100,
        overrideAccess: false,
        user: user as never,
      })
      for (const key of mine.docs) {
        expect(String((key as { user?: unknown }).user)).toBe(String(user.id))
      }
    }
  }, 60_000)
})
