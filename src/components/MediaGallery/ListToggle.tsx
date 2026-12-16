'use client'

import { useEffect, useState } from 'react'

/**
 * Checkbox that hides the list table under the gallery.
 *
 * Only the table is hideable. The cards are the point of this screen, so there
 * is deliberately no control to hide them.
 *
 * It hides `.collection-list__tables`, which holds the table and nothing else —
 * the pager and the "Per Page" control sit outside it (see the list view's own
 * markup). That matters, because the gallery renders whatever page the list
 * query returns: hiding the pager too would leave no way to reach the rest of
 * the pictures.
 */

const STORAGE_KEY = 'enrichers:media-list-hidden'
const BODY_CLASS = 'media-list-hidden'

const ListToggle = () => {
  // `null` means "not read yet". The server cannot see localStorage, so the
  // first paint has to match the server's output — list shown — and only then
  // settle to the saved choice. Seeding state from localStorage directly would
  // make the two disagree and React would complain about the mismatch.
  const [hidden, setHidden] = useState<boolean | null>(null)

  useEffect(() => {
    setHidden(window.localStorage.getItem(STORAGE_KEY) === 'true')
  }, [])

  useEffect(() => {
    if (hidden === null) return
    document.body.classList.add(BODY_CLASS)
    if (!hidden) document.body.classList.remove(BODY_CLASS)
    window.localStorage.setItem(STORAGE_KEY, String(hidden))
  }, [hidden])

  // Leaving the class on the body would hide tables on every other collection
  // after navigating away from Media.
  useEffect(() => () => document.body.classList.remove(BODY_CLASS), [])

  return (
    <label className="media-gallery__toggle">
      <input
        checked={hidden !== true}
        className="media-gallery__toggle-input"
        onChange={(event) => setHidden(!event.target.checked)}
        type="checkbox"
      />
      <span>Show the list below</span>
    </label>
  )
}

export default ListToggle
