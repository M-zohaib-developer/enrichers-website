'use client'

import React, { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { CloseIcon, JunctionMark } from '@/components/Icon'

/**
 * Lead-capture modal — the real behaviour behind the "Login" CTA.
 *
 * The brief treats Login as an email-collection step, not a password login: the
 * visitor enters name, phone and email, and a simple profile is saved.
 *
 * Storage goes through the site's existing Forms feature, not a bespoke table:
 * the modal looks up the "Get Started" form (seeded by scripts/seed-login-form.ts)
 * and submits to /api/form-submissions exactly like every other form on the site,
 * so submissions land under Forms → Form Submissions and the same notification /
 * confirmation machinery applies.
 *
 * "Saving progress" from the brief is handled client-side: whatever the visitor
 * types is mirrored to localStorage on every keystroke, so closing the modal and
 * reopening it (or coming back later) restores the half-filled form instead of
 * losing it. The store is cleared once the form is submitted.
 *
 * Rendered through a portal to <body> so it escapes the header's `theme-inverse`
 * tokens — the panel is a light `theme-surface` card over a dark scrim no matter
 * where the trigger lives.
 */

const STORAGE_KEY = 'enrichers:lead-capture:v1'
// Must match the title seeded by scripts/seed-login-form.ts.
const GET_STARTED_FORM_TITLE = 'Get Started'

type Props = {
  open: boolean
  onClose: () => void
  /** Small uppercase line above the title. */
  eyebrow?: string
  title?: string
  description?: string
  submitLabel?: string
}

type Fields = { name: string; phone: string; email: string }
type Status = 'idle' | 'submitting' | 'success' | 'error'

const EMPTY: Fields = { name: '', phone: '', email: '' }

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
// Digits, spaces and + ( ) - , at least 7 digits — permissive on formatting.
const isPhone = (v: string) => (v.replace(/\D/g, '').length >= 7) && /^[+\d\s()-]+$/.test(v.trim())

export function LeadCaptureModal({
  open,
  onClose,
  eyebrow = 'Get started',
  title = 'Create your Enrichers profile',
  description = 'Enter your details and we’ll set up a profile so you can pick up where you left off.',
  submitLabel = 'Create my profile',
}: Props) {
  const [mounted, setMounted] = useState(false)
  // Resolved from the "Get Started" form; the submit targets this form's id.
  const [formId, setFormId] = useState<number | string | null>(null)
  const [fields, setFields] = useState<Fields>(EMPTY)
  const [touched, setTouched] = useState<Record<keyof Fields, boolean>>({
    name: false,
    phone: false,
    email: false,
  })
  const [status, setStatus] = useState<Status>('idle')
  const [serverError, setServerError] = useState<string | null>(null)
  const firstFieldRef = useRef<HTMLInputElement>(null)
  const uid = useId()

  // Portals need the DOM, so only render after mount (SSR-safe).
  useEffect(() => setMounted(true), [])

  // Resolve the "Get Started" form id once, so submit knows where to post.
  // Forms are publicly readable, so this needs no auth.
  useEffect(() => {
    let cancelled = false
    const url =
      `/api/forms?where[title][equals]=${encodeURIComponent(GET_STARTED_FORM_TITLE)}` +
      `&depth=0&limit=1`
    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.docs?.[0]?.id != null) setFormId(data.docs[0].id)
      })
      .catch(() => {
        /* Looked up again on submit; a hard failure surfaces there. */
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Restore any progress the visitor left behind on their last visit.
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved) setFields({ ...EMPTY, ...(JSON.parse(saved) as Partial<Fields>) })
    } catch {
      // A corrupt/legacy value just means we start from empty — not worth failing on.
    }
  }, [])

  // Mirror every keystroke to localStorage so a half-filled form survives a close.
  useEffect(() => {
    if (typeof window === 'undefined' || status === 'success') return
    const hasContent = fields.name || fields.phone || fields.email
    try {
      if (hasContent) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fields))
      else window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Private-mode / quota errors are non-fatal — the form still works in-memory.
    }
  }, [fields, status])

  // Escape closes; lock the page scroll while open and restore the prior value.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // Focus the first field once the panel is painted.
    const t = window.setTimeout(() => firstFieldRef.current?.focus(), 30)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      window.clearTimeout(t)
    }
  }, [open, onClose])

  if (!mounted || !open) return null

  const errors: Partial<Record<keyof Fields, string>> = {}
  if (!fields.name.trim()) errors.name = 'Please enter your name.'
  if (!isPhone(fields.phone)) errors.phone = 'Please enter a valid phone number.'
  if (!isEmail(fields.email)) errors.email = 'Please enter a valid email address.'
  const isValid = Object.keys(errors).length === 0

  const set = (key: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setFields((f) => ({ ...f, [key]: e.target.value }))
  const blur = (key: keyof Fields) => () => setTouched((t) => ({ ...t, [key]: true }))

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched({ name: true, phone: true, email: true })
    if (!isValid || status === 'submitting') return
    setStatus('submitting')
    setServerError(null)
    try {
      // Resolve the form id lazily if the initial lookup hadn't landed yet.
      let targetForm = formId
      if (targetForm == null) {
        const lookup = await fetch(
          `/api/forms?where[title][equals]=${encodeURIComponent(GET_STARTED_FORM_TITLE)}&depth=0&limit=1`,
        )
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
        targetForm = lookup?.docs?.[0]?.id ?? null
        if (targetForm != null) setFormId(targetForm)
      }
      if (targetForm == null) throw new Error('Form not found')

      const res = await fetch('/api/form-submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          form: targetForm,
          submissionData: [
            { field: 'name', value: fields.name.trim() },
            { field: 'phone', value: fields.phone.trim() },
            { field: 'email', value: fields.email.trim() },
          ],
        }),
      })
      if (!res.ok) throw new Error(`Request failed (${res.status})`)
      // Clear the saved progress — the profile now lives on the server.
      try {
        window.localStorage.removeItem(STORAGE_KEY)
      } catch {
        /* non-fatal */
      }
      setStatus('success')
    } catch {
      setStatus('error')
      setServerError('Something went wrong. Please try again in a moment.')
    }
  }

  const close = () => {
    // Reset transient state so the next open starts clean (fields persist via storage).
    setStatus('idle')
    setServerError(null)
    setTouched({ name: false, phone: false, email: false })
    onClose()
  }

  const inputBase =
    'h-12 w-full rounded-sm border bg-surface px-4 text-body text-text placeholder:text-text-muted transition-colors focus:outline-none focus:border-action'
  const fieldError = (key: keyof Fields) => (touched[key] ? errors[key] : undefined)
  const inputCls = (key: keyof Fields) =>
    `${inputBase} ${fieldError(key) ? 'border-border-strong focus:border-action' : 'border-border-strong'}`

  const titleId = `${uid}-title`
  const descId = `${uid}-desc`

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descId}
      className="fixed inset-0 z-[60] flex items-end justify-center overflow-y-auto bg-overlay p-0 sm:items-center sm:p-4"
      onMouseDown={(e) => {
        // Backdrop click (not a drag from inside) closes.
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="theme-surface relative w-full max-w-md rounded-t-xl bg-surface p-6 shadow-lg sm:rounded-sm sm:p-8">
        <button
          type="button"
          aria-label="Close"
          onClick={close}
          className="absolute top-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-sm text-text-muted transition-colors hover:bg-surface-sunken hover:text-text"
        >
          <CloseIcon size={20} />
        </button>

        {status === 'success' ? (
          <div className="py-4 text-center">
            <div className="mx-auto mb-5 inline-flex h-14 w-14 items-center justify-center rounded-full bg-surface-sunken">
              <JunctionMark size={26} className="text-accent" />
            </div>
            <h2 id={titleId} className="font-display text-h4 font-normal text-text">
              You’re all set
            </h2>
            <p id={descId} className="text-body mt-3 text-text-secondary">
              Thanks, {fields.name.trim() || 'there'}. Your profile is saved — our team will be in
              touch at {fields.email.trim()}.
            </p>
            <button
              type="button"
              onClick={close}
              className="mt-7 inline-flex h-12 w-full items-center justify-center rounded-sm bg-cta px-6 text-button font-semibold text-on-cta transition-colors hover:bg-cta-hover"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <p className="text-overline mb-3 inline-flex items-center gap-2 font-semibold tracking-overline text-text-muted uppercase">
              <JunctionMark size={12} className="text-accent" />
              {eyebrow}
            </p>
            <h2 id={titleId} className="font-display text-h4 font-normal text-text">
              {title}
            </h2>
            <p id={descId} className="text-body-sm mt-2 text-text-secondary">
              {description}
            </p>

            <form noValidate onSubmit={onSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor={`${uid}-name`} className="text-body-sm mb-1.5 block font-semibold text-text">
                  Full name
                </label>
                <input
                  ref={firstFieldRef}
                  id={`${uid}-name`}
                  type="text"
                  autoComplete="name"
                  value={fields.name}
                  onChange={set('name')}
                  onBlur={blur('name')}
                  aria-invalid={Boolean(fieldError('name'))}
                  placeholder="Your name"
                  className={inputCls('name')}
                />
                {fieldError('name') && (
                  <p className="text-caption mt-1.5 text-text-link">{fieldError('name')}</p>
                )}
              </div>

              <div>
                <label htmlFor={`${uid}-phone`} className="text-body-sm mb-1.5 block font-semibold text-text">
                  Phone number
                </label>
                <input
                  id={`${uid}-phone`}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={fields.phone}
                  onChange={set('phone')}
                  onBlur={blur('phone')}
                  aria-invalid={Boolean(fieldError('phone'))}
                  placeholder="e.g. 0300 1234567"
                  className={inputCls('phone')}
                />
                {fieldError('phone') && (
                  <p className="text-caption mt-1.5 text-text-link">{fieldError('phone')}</p>
                )}
              </div>

              <div>
                <label htmlFor={`${uid}-email`} className="text-body-sm mb-1.5 block font-semibold text-text">
                  Email address
                </label>
                <input
                  id={`${uid}-email`}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={fields.email}
                  onChange={set('email')}
                  onBlur={blur('email')}
                  aria-invalid={Boolean(fieldError('email'))}
                  placeholder="you@example.com"
                  className={inputCls('email')}
                />
                {fieldError('email') && (
                  <p className="text-caption mt-1.5 text-text-link">{fieldError('email')}</p>
                )}
              </div>

              {serverError && (
                <p role="alert" className="text-body-sm rounded-sm bg-surface-sunken px-4 py-3 text-text-link">
                  {serverError}
                </p>
              )}

              <button
                type="submit"
                disabled={status === 'submitting'}
                className="inline-flex h-12 w-full items-center justify-center rounded-sm bg-cta px-6 text-button font-semibold text-on-cta transition-colors hover:bg-cta-hover disabled:cursor-not-allowed disabled:opacity-70"
              >
                {status === 'submitting' ? 'Saving…' : submitLabel}
              </button>

              <p className="text-caption text-center text-text-muted">
                We’ll only use your details to set up your profile and keep you informed.
              </p>
            </form>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}
