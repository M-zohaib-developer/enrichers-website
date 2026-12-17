'use client'

import type { Form as PayloadForm } from '@payloadcms/plugin-form-builder/types'
import { useCallback, useEffect, useState } from 'react'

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

const storageKey = (key: string) => `eig_popup_dismissed_${key}`

/** Has this visitor already closed/submitted this pop-up, per its frequency? */
function wasDismissed(popup: PopupConfig): boolean {
  if (popup.frequency === 'always') return false
  if (typeof window === 'undefined') return true
  try {
    const store = popup.frequency === 'session' ? window.sessionStorage : window.localStorage
    return store.getItem(storageKey(popup.key)) === '1'
  } catch {
    return false
  }
}

function markDismissed(popup: PopupConfig) {
  if (popup.frequency === 'always') return
  try {
    const store = popup.frequency === 'session' ? window.sessionStorage : window.localStorage
    store.setItem(storageKey(popup.key), '1')
  } catch {
    // storage blocked (private mode) — the pop-up simply shows again next load
  }
}

/**
 * Shows each enabled pop-up once its delay elapses. Only one modal is open at a
 * time: if a pop-up's timer fires while another is open, it is skipped (its
 * dismissal is not recorded, so it can appear on a later page load). Closing or
 * submitting records the dismissal according to the pop-up's frequency.
 */
export function SitePopupsClient({ popups }: { popups: PopupConfig[] }) {
  const [active, setActive] = useState<PopupConfig | null>(null)

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = []
    popups
      .filter((popup) => !wasDismissed(popup))
      .forEach((popup) => {
        timers.push(
          setTimeout(
            () => setActive((current) => current ?? popup),
            Math.max(0, (popup.delaySeconds || 0) * 1000),
          ),
        )
      })
    return () => timers.forEach(clearTimeout)
    // Intentionally run once on mount — the config does not change client-side.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const close = useCallback(() => {
    setActive((current) => {
      if (current) markDismissed(current)
      return null
    })
  }, [])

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
            onSuccess={() => markDismissed(active)}
          />
        </div>

        <button
          type="button"
          onClick={close}
          className="mx-auto mt-4 block text-body-sm text-text-muted underline underline-offset-4 hover:text-text"
        >
          {active.dismissLabel || 'Maybe Later'}
        </button>
      </div>
    </div>
  )
}
