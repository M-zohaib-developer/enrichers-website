'use client'

import type { Form as PayloadForm } from '@payloadcms/plugin-form-builder/types'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

import { CloseIcon } from '@/components/Icon'
import { PopupForm } from './PopupForm'

export type PopupConfig = {
  key: 'newsletter' | 'enquiry'
  form: PayloadForm
  delaySeconds: number
  frequency: 'once' | 'session' | 'always'
  eyebrow?: string | null
  heading?: string | null
  body?: string | null
  consentText?: string | null
  dismissLabel?: string | null
}

const cookieKey = (key: string) => `eig_popup_dismissed_${key}`

/** Read a cookie value by name (client-side only). */
function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : null
}

// Browsers cap a cookie's lifetime at ~400 days (Chrome/Edge). We use that
// ceiling for the permanent opt-out so it survives refreshes, browser restarts
// and long gaps between visits — as close to "forever" as a cookie allows.
const PERMANENT_DAYS = 400

/**
 * Write the dismissal cookie. `persistent` stores the ~400-day cookie that
 * survives browser restarts — used when the visitor submits the form or ticks
 * "Don't show again". Otherwise it is a session cookie that clears when the
 * browser closes, so the pop-up can return on a future visit.
 */
function writeCookie(name: string, persistent: boolean) {
  if (typeof document === 'undefined') return
  const parts = [`${name}=1`, 'path=/', 'SameSite=Lax']
  if (persistent) parts.push(`expires=${new Date(Date.now() + PERMANENT_DAYS * 864e5).toUTCString()}`)
  document.cookie = parts.join('; ')
}

/** Has this visitor dismissed this pop-up (cookie set)? */
function wasDismissed(popup: PopupConfig): boolean {
  return readCookie(cookieKey(popup.key)) === '1'
}

/**
 * Record that the pop-up was closed, in a cookie.
 *
 * `permanent` (the visitor submitted the form or ticked "Don't show again")
 * always stores a year-long cookie. A plain close follows the pop-up's
 * frequency: "once" persists for a year, "session" clears when the browser
 * closes, "always" writes nothing so the pop-up keeps appearing until the
 * visitor opts out.
 */
function dismiss(popup: PopupConfig, permanent: boolean) {
  if (!permanent && popup.frequency === 'always') return
  writeCookie(cookieKey(popup.key), permanent || popup.frequency === 'once')
}

/**
 * Shows each enabled pop-up once its delay elapses. Only one modal is open at a
 * time: if a pop-up's timer fires while another is open, it is skipped (its
 * dismissal is not recorded, so it can appear on a later page load). Closing or
 * submitting records the dismissal according to the pop-up's frequency.
 */
export function SitePopupsClient({
  popups,
  showOnAllPages,
}: {
  popups: PopupConfig[]
  showOnAllPages: boolean
}) {
  const [active, setActive] = useState<PopupConfig | null>(null)
  const [dontShowAgain, setDontShowAgain] = useState(false)

  // The timers are scheduled once (so the delay counts from the start of the
  // session), but whether a pop-up may show depends on the page the visitor is
  // on *when the timer fires*. A ref keeps the latest pathname without
  // re-scheduling the timers on every navigation.
  const pathname = usePathname()
  const pathnameRef = useRef(pathname)
  useEffect(() => {
    pathnameRef.current = pathname
  }, [pathname])

  // Reset the checkbox each time a pop-up opens so one pop-up's choice does not
  // carry over to the next.
  useEffect(() => {
    if (active) setDontShowAgain(false)
  }, [active])

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = []
    popups
      .filter((popup) => !wasDismissed(popup))
      .forEach((popup) => {
        timers.push(
          setTimeout(() => {
            // Unless the editor turned on "Show on all pages", a pop-up only
            // appears while the visitor is on the home page.
            if (!showOnAllPages && pathnameRef.current !== '/') return
            setActive((current) => current ?? popup)
          }, Math.max(0, (popup.delaySeconds || 0) * 1000)),
        )
      })
    return () => timers.forEach(clearTimeout)
    // Intentionally run once on mount — the config does not change client-side.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const close = useCallback(() => {
    setActive((current) => {
      if (current) dismiss(current, dontShowAgain)
      return null
    })
  }, [dontShowAgain])

  useEffect(() => {
    if (!active) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [active, close])

  if (!active) return null

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-overlay p-4"
      role="dialog"
      aria-modal="true"
      aria-label={active.heading || 'Pop-up'}
      onClick={close}
    >
      <div
        className="theme-surface relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg bg-surface p-6 shadow-lg sm:p-8"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full text-text-muted transition hover:bg-surface-sunken hover:text-text"
        >
          <CloseIcon size={20} />
        </button>

        <div className="text-center">
          {active.eyebrow && (
            <p className="text-caption font-semibold tracking-wide text-text-muted">{active.eyebrow}</p>
          )}
          {active.heading && (
            <h2 className="mt-2 font-display text-h3 font-semibold text-text">{active.heading}</h2>
          )}
          {active.body && (
            <p className="mx-auto mt-2 max-w-md text-body text-text-secondary">{active.body}</p>
          )}
        </div>

        <div className="mt-6">
          <PopupForm
            form={active.form}
            consentText={active.consentText}
            onSuccess={() => dismiss(active, true)}
          />
        </div>

        <label className="mt-4 flex items-center justify-center gap-2.5 text-body-sm text-text-muted">
          <input
            type="checkbox"
            checked={dontShowAgain}
            onChange={(event) => setDontShowAgain(event.target.checked)}
            className="h-4 w-4 accent-action"
          />
          Don&apos;t show this again
        </label>

        <button
          type="button"
          onClick={close}
          className="mx-auto mt-3 block text-body-sm text-text-muted underline underline-offset-4 hover:text-text"
        >
          {active.dismissLabel || 'Maybe Later'}
        </button>
      </div>
    </div>
  )
}
