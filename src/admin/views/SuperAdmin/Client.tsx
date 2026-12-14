'use client'

import type { BlockInstance, BlockPreviewContent } from '@/utilities/getBlockPreviewContent'

import React, { useCallback, useEffect, useMemo, useState } from 'react'

import { groupBlocksBySection } from '@/blocks/categories'
import { BlockPreview } from '@/fields/blockPreviews'
import { FullscreenPreviewModal } from '@/fields/blockPreviews/FullscreenPreviewModal'

type BlockItem = { label: string; slug: string }
type TabItem = { id: string; label: string }

type NavItem = { gate: null | string; id: string; label: string }

type UserRow = {
  allowedBlocks: null | string[]
  allowedNavItems: null | string[]
  allowedSettingsTabs: null | string[]
  email: string
  id: number | string
  isSelf: boolean
  isSuperAdmin: boolean
  role: string
}

type Props = {
  blocks: BlockItem[]
  navItems: NavItem[]
  settingsTabs: TabItem[]
  users: UserRow[]
}

const baseClass = 'super-admin'

const ROLE_LABEL: Record<string, string> = {
  admin: 'Admin',
  editor: 'Editor',
  'super-admin': 'Super admin',
}

/**
 * `null` on the user record means "everything" (see the note in
 * permissions.ts). The UI shows that as every box ticked, and the moment the
 * super admin unticks one we save a concrete list instead.
 */
const isTicked = (list: null | string[], id: string): boolean =>
  list === null || list.includes(id)

export const SuperAdminClient: React.FC<Props> = ({ blocks, navItems, settingsTabs, users }) => {
  const allBlockSlugs = useMemo(() => blocks.map((b) => b.slug), [blocks])
  const allTabIds = useMemo(() => settingsTabs.map((t) => t.id), [settingsTabs])
  const allNavIds = useMemo(() => navItems.map((n) => n.id), [navItems])

  // Default to the first account that is not a super admin — super admins
  // always see everything, so there is nothing to configure on them.
  const [selectedId, setSelectedId] = useState<null | number | string>(
    () => users.find((u) => !u.isSuperAdmin)?.id ?? users[0]?.id ?? null,
  )
  const [pane, setPane] = useState<'blocks' | 'nav' | 'settings'>('blocks')
  const [search, setSearch] = useState('')

  // Working copy of every user's two lists, keyed by user id. Edits stay local
  // until Save, so switching accounts mid-edit does not lose anything.
  const [draft, setDraft] = useState<
    Record<string, { blocks: null | string[]; nav: null | string[]; tabs: null | string[] }>
  >(() =>
    Object.fromEntries(
      users.map((u) => [
        String(u.id),
        { blocks: u.allowedBlocks, nav: u.allowedNavItems, tabs: u.allowedSettingsTabs },
      ]),
    ),
  )
  const [dirty, setDirty] = useState<Record<string, boolean>>({})
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<null | { kind: 'error' | 'ok'; text: string }>(null)

  const [content, setContent] = useState<Record<string, BlockPreviewContent>>({})
  const [instances, setInstances] = useState<Record<string, BlockInstance[]>>({})
  const [previewBlock, setPreviewBlock] = useState<null | { label: string; slug: string }>(null)

  // Real content for the miniatures, same endpoint the "Add Layout" picker uses.
  useEffect(() => {
    let cancelled = false
    fetch('/block-preview-content', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : { content: {}, instances: {} }))
      .then((data) => {
        if (!cancelled) {
          setContent(data?.content ?? {})
          setInstances(data?.instances ?? {})
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const selected = users.find((u) => u.id === selectedId) ?? null
  const key = selected ? String(selected.id) : ''
  const current = draft[key] ?? { blocks: null, nav: null, tabs: null }

  const setLists = useCallback(
    (next: Partial<{ blocks: null | string[]; nav: null | string[]; tabs: null | string[] }>) => {
      if (!key) return
      setDraft((prev) => ({ ...prev, [key]: { ...prev[key], ...next } }))
      setDirty((prev) => ({ ...prev, [key]: true }))
      setStatus(null)
    },
    [key],
  )

  /** Toggling an "everything" list materialises it first, then removes the one. */
  const toggle = useCallback(
    (which: 'blocks' | 'nav' | 'tabs', id: string) => {
      const all =
        which === 'blocks' ? allBlockSlugs : which === 'nav' ? allNavIds : allTabIds
      const list = current[which] === null ? all : (current[which] as string[])
      const next = list.includes(id) ? list.filter((v) => v !== id) : [...list, id]
      setLists({ [which]: next })
    },
    [allBlockSlugs, allNavIds, allTabIds, current, setLists],
  )

  const save = useCallback(async () => {
    if (!selected) return
    setSaving(true)
    setStatus(null)
    try {
      const res = await fetch(`/api/users/${selected.id}`, {
        body: JSON.stringify({
          allowedBlocks: current.blocks,
          allowedNavItems: current.nav,
          allowedSettingsTabs: current.tabs,
        }),
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        method: 'PATCH',
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.errors?.[0]?.message ?? `Save failed (${res.status})`)
      }
      setDirty((prev) => ({ ...prev, [key]: false }))
      setStatus({ kind: 'ok', text: `Saved. ${selected.email} will see the change on next load.` })
    } catch (err) {
      setStatus({ kind: 'error', text: err instanceof Error ? err.message : 'Save failed.' })
    } finally {
      setSaving(false)
    }
  }, [current, key, selected])

  const visibleBlocks = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return blocks
    return blocks.filter(
      (b) => b.label.toLowerCase().includes(q) || b.slug.toLowerCase().includes(q),
    )
  }, [blocks, search])

  // Same sections as the dashboard overview and the Add Layout picker.
  const blockGroups = useMemo(() => groupBlocksBySection(visibleBlocks), [visibleBlocks])

  const blockCount = current.blocks === null ? blocks.length : current.blocks.length
  const tabCount = current.tabs === null ? settingsTabs.length : current.tabs.length
  const navCount = current.nav === null ? navItems.length : current.nav.length
  const locked = !selected || selected.isSuperAdmin

  return (
    <div className={baseClass}>
      <header className={`${baseClass}__head`}>
        <h1 className={`${baseClass}__title`}>Super admin</h1>
        <p className={`${baseClass}__intro`}>
          Choose a user, then tick the blocks and Settings tabs they are allowed to see. Everything
          you untick disappears from their <strong>Add Layout</strong> picker and their{' '}
          <strong>Settings</strong> screen.
        </p>
      </header>

      <div className={`${baseClass}__body`}>
        {/* Account list */}
        <aside className={`${baseClass}__users`}>
          <h2 className={`${baseClass}__sub`}>Users</h2>
          <ul className={`${baseClass}__user-list`}>
            {users.map((u) => (
              <li key={u.id}>
                <button
                  className={`${baseClass}__user${u.id === selectedId ? ` ${baseClass}__user--active` : ''}`}
                  onClick={() => setSelectedId(u.id)}
                  type="button"
                >
                  <span className={`${baseClass}__user-email`}>{u.email}</span>
                  <span className={`${baseClass}__user-meta`}>
                    <span className={`${baseClass}__role ${baseClass}__role--${u.role}`}>
                      {ROLE_LABEL[u.role] ?? u.role}
                    </span>
                    {dirty[String(u.id)] && (
                      <span className={`${baseClass}__unsaved`} title="Unsaved changes">
                        ●
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* Permissions pane */}
        <section className={`${baseClass}__pane`}>
          {!selected ? (
            <p className={`${baseClass}__empty`}>No users yet.</p>
          ) : (
            <>
              <div className={`${baseClass}__pane-head`}>
                <div>
                  <h2 className={`${baseClass}__sub`}>{selected.email}</h2>
                  {selected.isSuperAdmin ? (
                    <p className={`${baseClass}__note`}>
                      Super admins always see every block, every Settings tab and every sidebar
                      section, so there is nothing to restrict here.
                    </p>
                  ) : (
                    <p className={`${baseClass}__note`}>
                      {blockCount} of {blocks.length} blocks &middot; {tabCount} of{' '}
                      {settingsTabs.length} Settings tabs &middot; {navCount} of {navItems.length}{' '}
                      sidebar sections
                      {current.blocks === null && ' — currently following every new block'}
                    </p>
                  )}
                </div>

                <nav className={`${baseClass}__tabs`} role="tablist">
                  <button
                    aria-selected={pane === 'blocks'}
                    className={`${baseClass}__tab${pane === 'blocks' ? ` ${baseClass}__tab--active` : ''}`}
                    onClick={() => setPane('blocks')}
                    role="tab"
                    type="button"
                  >
                    Blocks
                  </button>
                  <button
                    aria-selected={pane === 'settings'}
                    className={`${baseClass}__tab${pane === 'settings' ? ` ${baseClass}__tab--active` : ''}`}
                    onClick={() => setPane('settings')}
                    role="tab"
                    type="button"
                  >
                    Settings tabs
                  </button>
                  <button
                    aria-selected={pane === 'nav'}
                    className={`${baseClass}__tab${pane === 'nav' ? ` ${baseClass}__tab--active` : ''}`}
                    onClick={() => setPane('nav')}
                    role="tab"
                    type="button"
                  >
                    Sidebar
                  </button>
                </nav>
              </div>

              {pane === 'blocks' && (
                <>
                  <div className={`${baseClass}__toolbar`}>
                    <input
                      aria-label="Search blocks"
                      className={`${baseClass}__search`}
                      disabled={locked}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search blocks…"
                      type="search"
                      value={search}
                    />
                    <div className={`${baseClass}__bulk`}>
                      <button
                        className={`${baseClass}__link`}
                        disabled={locked}
                        onClick={() => setLists({ blocks: allBlockSlugs })}
                        type="button"
                      >
                        Check all
                      </button>
                      <button
                        className={`${baseClass}__link`}
                        disabled={locked}
                        onClick={() => setLists({ blocks: [] })}
                        type="button"
                      >
                        Uncheck all
                      </button>
                      <button
                        className={`${baseClass}__link`}
                        disabled={locked}
                        onClick={() => setLists({ blocks: null })}
                        title="Also auto-allow any block added in future"
                        type="button"
                      >
                        Allow all, including future blocks
                      </button>
                    </div>
                  </div>

                  {blockGroups.map((group) => (
                    <section className={`${baseClass}__section`} key={group.id}>
                      <div className={`${baseClass}__section-head`}>
                        <h3 className={`${baseClass}__section-title`}>{group.label}</h3>
                        <span className={`${baseClass}__section-count`}>
                          {group.items.filter((b) => isTicked(current.blocks, b.slug)).length} of{' '}
                          {group.items.length} ticked
                        </span>
                      </div>
                      <p className={`${baseClass}__section-note`}>{group.description}</p>

                      <ul className={`${baseClass}__grid`}>
                        {group.items.map((block) => {
                          const checked = isTicked(current.blocks, block.slug)
                          return (
                            <li className={`${baseClass}__card`} key={block.slug}>
                              <label className={`${baseClass}__card-label`}>
                                <input
                                  checked={checked}
                                  className={`${baseClass}__checkbox`}
                                  disabled={locked}
                                  onChange={() => toggle('blocks', block.slug)}
                                  type="checkbox"
                                />
                                <span className={`${baseClass}__card-name`}>{block.label}</span>
                              </label>

                              <div
                                className={`${baseClass}__preview${checked ? '' : ` ${baseClass}__preview--off`}`}
                              >
                                <BlockPreview content={content[block.slug]} type={block.slug} />
                              </div>

                              {/* Same eye icon as the Add Layout picker — opens the
                                  real block in an iframe. */}
                              <button
                                aria-label={`Preview ${block.label}`}
                                className={`${baseClass}__eye`}
                                onClick={() =>
                                  setPreviewBlock({ label: block.label, slug: block.slug })
                                }
                                title={`Preview ${block.label}`}
                                type="button"
                              >
                                <svg
                                  aria-hidden="true"
                                  fill="none"
                                  height="14"
                                  stroke="currentColor"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="1.75"
                                  viewBox="0 0 24 24"
                                  width="14"
                                >
                                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                  <circle cx="12" cy="12" r="3" />
                                </svg>
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    </section>
                  ))}
                  {visibleBlocks.length === 0 && (
                    <p className={`${baseClass}__empty`}>No blocks match &ldquo;{search}&rdquo;.</p>
                  )}
                </>
              )}

              {pane === 'settings' && (
                <ul className={`${baseClass}__tab-list`}>
                  {settingsTabs.map((tab) => (
                    <li className={`${baseClass}__tab-row`} key={tab.id}>
                      <label className={`${baseClass}__card-label`}>
                        <input
                          checked={isTicked(current.tabs, tab.id)}
                          className={`${baseClass}__checkbox`}
                          disabled={locked}
                          onChange={() => toggle('tabs', tab.id)}
                          type="checkbox"
                        />
                        <span className={`${baseClass}__card-name`}>{tab.label}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}

              {pane === 'nav' && (
                <>
                  <p className={`${baseClass}__section-note`}>
                    Untick a section to take it out of this user&rsquo;s sidebar. This can only
                    take things away &mdash; a section marked{' '}
                    <em>needs &ldquo;&hellip;&rdquo;</em> still has to have that permission ticked
                    on the user before it shows at all.
                  </p>
                  <ul className={`${baseClass}__tab-list`}>
                    {navItems.map((item) => (
                      <li className={`${baseClass}__tab-row`} key={item.id}>
                        <label className={`${baseClass}__card-label`}>
                          <input
                            checked={isTicked(current.nav, item.id)}
                            className={`${baseClass}__checkbox`}
                            disabled={locked}
                            onChange={() => toggle('nav', item.id)}
                            type="checkbox"
                          />
                          <span className={`${baseClass}__card-name`}>{item.label}</span>
                        </label>
                        <span className={`${baseClass}__nav-gate`}>
                          {item.gate ? `needs "${item.gate}"` : 'no permission needed'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </section>
      </div>

      {/* Save bar */}
      {selected && !selected.isSuperAdmin && (
        <div className={`${baseClass}__savebar`}>
          {status && (
            <span className={`${baseClass}__status ${baseClass}__status--${status.kind}`}>
              {status.text}
            </span>
          )}
          <button
            className={`${baseClass}__save`}
            disabled={saving || !dirty[key]}
            onClick={save}
            type="button"
          >
            {saving ? 'Saving…' : dirty[key] ? 'Save changes' : 'Saved'}
          </button>
        </div>
      )}

      {previewBlock && (
        <FullscreenPreviewModal
          instances={instances[previewBlock.slug] ?? []}
          label={previewBlock.label}
          onClose={() => setPreviewBlock(null)}
          type={previewBlock.slug}
        />
      )}
    </div>
  )
}
