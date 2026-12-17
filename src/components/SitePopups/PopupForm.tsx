'use client'

import type { Form as PayloadForm } from '@payloadcms/plugin-form-builder/types'
import { useId, useState } from 'react'
import { useForm } from 'react-hook-form'

type FormField = Record<string, any>

/** A field is a phone/contact field when its name says so — gets a tel input. */
const isPhoneField = (name: string) => {
  const n = name.toLowerCase()
  return n.includes('phone') || n.includes('contact') || n.includes('mobile')
}

/** Per-field validation, mirroring the consultation form's rules. */
function rulesFor(field: FormField, name: string) {
  const required = Boolean(field.required)
  if (field.blockType === 'email') {
    return {
      required: required && 'Enter an email address.',
      validate: (v: string) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'Enter a valid email address.',
    }
  }
  if (isPhoneField(name)) {
    return {
      required: required && 'Enter a contact number so we can reach you.',
      validate: (v: string) =>
        !v || /^\d{7,15}$/.test(v.replace(/\D/g, '')) || 'Enter a valid contact number.',
    }
  }
  return {
    required: required && 'This field is required.',
    validate: (v: string) => !v || v.trim().length >= 2 || 'Enter at least 2 characters.',
  }
}

/**
 * Renders a Form Builder form inside a pop-up and posts it to
 * /api/form-submissions — the same endpoint the consultation form uses, so the
 * lead is saved to Form Submissions and the branded notification email fires.
 * A `select` field renders as a radio group to match the enquiry screenshot.
 */
export function PopupForm({
  form,
  consentText,
  onSuccess,
}: {
  form: PayloadForm
  consentText?: string | null
  onSuccess?: () => void
}) {
  const fields = (form.fields || []) as FormField[]
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Record<string, string>>({ mode: 'onTouched' })
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const uid = useId()

  const submit = async (values: Record<string, string>) => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`${window.location.origin}/api/form-submissions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          form: form.id,
          submissionData: Object.entries(values)
            .filter(([, value]) => value !== undefined && value !== '')
            .map(([field, value]) => ({ field, value })),
        }),
      })
      if (!response.ok) throw new Error('Something went wrong. Please try again.')
      setSubmitted(true)
      onSuccess?.()
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    return (
      <div role="status" className="py-6 text-center">
        <h3 className="font-display text-h4 font-semibold text-text">Thank you — we have your details.</h3>
        <p className="mt-2 text-body-sm text-text-secondary">Our team will be in touch shortly.</p>
      </div>
    )
  }

  const base =
    'mt-1.5 w-full rounded-sm border bg-surface text-body text-text outline-none focus:border-focus focus:ring-2 focus:ring-focus/25'

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="grid grid-cols-1 gap-4">
      {fields.map((field, index) => {
        const name = field.name || `field-${index}`
        const fieldError = errors[name]
        const errorId = `${uid}-${name}-error`
        const border = fieldError ? 'border-negative' : 'border-border-strong'

        if (field.blockType === 'checkbox') {
          return (
            <label key={name} className="flex items-start gap-3 text-body-sm text-text">
              <input
                type="checkbox"
                className="mt-0.5 h-5 w-5 shrink-0 accent-action"
                aria-invalid={fieldError ? true : undefined}
                {...register(name, { required: Boolean(field.required) && 'Please tick this box to continue.' })}
              />
              <span>{field.label || 'I agree'}</span>
            </label>
          )
        }

        if (field.blockType === 'select') {
          return (
            <fieldset key={name}>
              <legend className="text-body-sm font-semibold text-text">{field.label || name}</legend>
              <div className="mt-2 flex flex-col gap-2.5">
                {(field.options || []).map((option: any) => (
                  <label key={option.value} className="flex items-center gap-3 text-body text-text">
                    <input
                      type="radio"
                      value={option.value}
                      className="h-5 w-5 accent-action"
                      aria-invalid={fieldError ? true : undefined}
                      {...register(name, { required: Boolean(field.required) && 'Please choose an option.' })}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
              {fieldError && (
                <p id={errorId} role="alert" className="mt-1.5 text-body-sm text-negative">
                  {String(fieldError.message)}
                </p>
              )}
            </fieldset>
          )
        }

        if (field.blockType === 'textarea') {
          return (
            <div key={name}>
              <label className="text-body-sm font-semibold text-text" htmlFor={`${uid}-${name}`}>
                {field.label || name}
              </label>
              <textarea
                id={`${uid}-${name}`}
                rows={4}
                placeholder={field.placeholder || undefined}
                className={`${base} ${border} p-3.5`}
                {...register(name, rulesFor(field, name))}
              />
              {fieldError && (
                <p id={errorId} role="alert" className="mt-1 text-body-sm text-negative">
                  {String(fieldError.message)}
                </p>
              )}
            </div>
          )
        }

        return (
          <div key={name}>
            <label className="text-body-sm font-semibold text-text" htmlFor={`${uid}-${name}`}>
              {field.label || name}
            </label>
            <input
              id={`${uid}-${name}`}
              type={field.blockType === 'email' ? 'email' : isPhoneField(name) ? 'tel' : 'text'}
              inputMode={isPhoneField(name) ? 'tel' : undefined}
              placeholder={field.placeholder || undefined}
              className={`${base} ${border} h-12 px-3.5`}
              {...register(name, rulesFor(field, name))}
            />
            {fieldError && (
              <p id={errorId} role="alert" className="mt-1 text-body-sm text-negative">
                {String(fieldError.message)}
              </p>
            )}
          </div>
        )
      })}

      {error && (
        <p role="alert" className="text-body-sm text-negative">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-12 w-full items-center justify-center rounded-sm bg-cta px-5 font-semibold text-on-cta hover:bg-cta-hover disabled:opacity-50"
      >
        {loading ? 'Sending…' : form.submitButtonLabel || 'Submit'}
      </button>

      {consentText && <p className="text-center text-caption text-text-muted">{consentText}</p>}
    </form>
  )
}
