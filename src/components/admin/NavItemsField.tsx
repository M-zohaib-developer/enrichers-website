'use client'

import type { JSONFieldClientComponent } from 'payload'

import { FieldLabel, useAuth, useField } from '@payloadcms/ui'
import React, { useCallback, useMemo } from 'react'

import {
  allowedNavItemList,
  hasPermission,
  isSuperAdmin,
  NAV_ITEMS,
} from '@/access/permissions'

/**
 * The "Sidebar sections this user can see" control on the Users form.
 *
 * Stored as a JSON array of nav ids. A raw JSON textarea is the Payload default
 * for a `json` field and is not something anyone should be hand-typing, so this
 * renders the same list as checkboxes.
 *
 * Two rules it has to show honestly:
 *
 *  - You cannot hand out a section you do not have yourself. The list is
 *    filtered to the signed-in user's own sections, so an admin whose sidebar a
 *    super admin has narrowed cannot widen someone else's. The beforeChange
 *    hook in Users.ts clamps the saved value the same way; this is the visible
 *    half of that rule.
 *  - A tick is not a grant. Most sections still need their permission ticked
 *    above, so an entry that is on but unavailable is marked rather than
 *    silently doing nothing.
 *
 * `null` (nothing saved) means every section, which is why the boxes start
 * ticked for a new user instead of empty.
 */

const baseClass = 'nav-items-field'

const NavItemsField: JSONFieldClientComponent = ({ field, path }) => {
  const { setValue, value } = useField<string[] | null>({ path })
  const { user } = useAuth()

  // What the signed-in person may pass on. A super admin may pass on anything.
  const offerable = useMemo(() => {
    const own = allowedNavItemList(user as never)
    return own === null ? NAV_ITEMS : NAV_ITEMS.filter((item) => own.includes(item.id))
  }, [user])

  const selected = Array.isArray(value) ? value : null

  const isTicked = useCallback(
    (id: string) => selected === null || selected.includes(id),
    [selected],
  )

  const toggle = useCallback(
    (id: string) => {
      // The first change has to turn "everything" into a concrete list, or
      // unticking one box would read as unticking all of them.
      const current = selected ?? offerable.map((item) => item.id as string)
      const next = current.includes(id)
        ? current.filter((existing) => existing !== id)
        : [...current, id]
      setValue(next)
    },
    [offerable, selected, setValue],
  )

  const allOn = offerable.every((item) => isTicked(item.id))

  return (
    <div className={baseClass}>
      <FieldLabel label={field?.label} path={path} />
      {field?.admin?.description ? (
        <p className={`${baseClass}__description`}>{String(field.admin.description)}</p>
      ) : null}

      <div className={`${baseClass}__actions`}>
        <button
          className={`${baseClass}__action`}
          onClick={() => setValue(allOn ? [] : offerable.map((item) => item.id as string))}
          type="button"
        >
          {allOn ? 'Untick all' : 'Tick all'}
        </button>
      </div>

      <ul className={`${baseClass}__list`}>
        {offerable.map((item) => {
          // `permission: null` means the sidebar list is the only control.
          const needsPermission = item.permission !== null
          const unavailable =
            needsPermission && !isSuperAdmin(user as never) && !hasPermission(user as never, item.permission)

          return (
            <li className={`${baseClass}__row`} key={item.id}>
              <label className={`${baseClass}__label`}>
                <input
                  checked={isTicked(item.id)}
                  className={`${baseClass}__checkbox`}
                  onChange={() => toggle(item.id)}
                  type="checkbox"
                />
                <span className={`${baseClass}__name`}>{item.label}</span>
              </label>
              {unavailable ? (
                <span className={`${baseClass}__note`}>needs the matching permission</span>
              ) : null}
            </li>
          )
        })}
      </ul>

      {offerable.length === 0 ? (
        <p className={`${baseClass}__empty`}>
          You have no sidebar sections of your own to pass on.
        </p>
      ) : null}
    </div>
  )
}

export default NavItemsField
