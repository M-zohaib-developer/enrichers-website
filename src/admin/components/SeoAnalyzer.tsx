'use client'

import { useFormFields } from '@payloadcms/ui'

type Status = 'good' | 'warn' | 'error'
type Check = { label: string; status: Status; detail: string }

function runChecks(d: {
  metaTitle: string
  metaDescription: string
  metaImage: unknown
  slug: string
  layoutCount: number
}): Check[] {
  const c: Check[] = []

  if (!d.metaTitle) {
    c.push({ label: 'SEO title', status: 'error', detail: 'Missing — add it in the SEO tab' })
  } else {
    const n = d.metaTitle.length
    if (n >= 50 && n <= 60)
      c.push({ label: 'SEO title', status: 'good', detail: `${n} chars — ideal length` })
    else if (n > 70)
      c.push({ label: 'SEO title', status: 'error', detail: `${n} chars — will truncate in search results` })
    else
      c.push({ label: 'SEO title', status: 'warn', detail: `${n} chars — aim for 50–60` })
  }

  if (!d.metaDescription) {
    c.push({ label: 'Meta description', status: 'error', detail: 'Missing — add it in the SEO tab' })
  } else {
    const n = d.metaDescription.length
    if (n >= 120 && n <= 160)
      c.push({ label: 'Meta description', status: 'good', detail: `${n} chars — ideal length` })
    else if (n > 170)
      c.push({ label: 'Meta description', status: 'error', detail: `${n} chars — will truncate in search results` })
    else
      c.push({ label: 'Meta description', status: 'warn', detail: `${n} chars — aim for 120–160` })
  }

  c.push(
    d.metaImage
      ? { label: 'OG image', status: 'good', detail: 'Open Graph image is set' }
      : { label: 'OG image', status: 'warn', detail: 'Not set — add one in the SEO tab' },
  )

  if (!d.slug) {
    c.push({ label: 'URL slug', status: 'error', detail: 'No slug — page cannot be published' })
  } else if (/^[a-z0-9][a-z0-9-]*$/.test(d.slug)) {
    c.push({ label: 'URL slug', status: 'good', detail: `/${d.slug}` })
  } else {
    c.push({ label: 'URL slug', status: 'warn', detail: 'Use lowercase letters, numbers and hyphens only' })
  }

  const n = d.layoutCount
  if (n === 0)
    c.push({ label: 'Content blocks', status: 'error', detail: 'No content blocks added yet' })
  else if (n < 3)
    c.push({ label: 'Content blocks', status: 'warn', detail: `${n} block${n === 1 ? '' : 's'} — more content helps ranking` })
  else
    c.push({ label: 'Content blocks', status: 'good', detail: `${n} blocks` })

  return c
}

const COLOR: Record<Status, string> = { good: '#16a34a', warn: '#d97706', error: '#dc2626' }
const ICON: Record<Status, string> = { good: '✓', warn: '⚠', error: '✗' }

export function SeoAnalyzer() {
  const data = useFormFields(([fields]) => ({
    metaTitle: ((fields?.['meta.title'] as any)?.value as string) ?? '',
    metaDescription: ((fields?.['meta.description'] as any)?.value as string) ?? '',
    metaImage: (fields?.['meta.image'] as any)?.value ?? null,
    slug: ((fields?.['slug'] as any)?.value as string) ?? '',
    layoutCount: (((fields?.['layout'] as any)?.rows as unknown[]) ?? []).length,
  }))

  const checks = runChecks(data)
  const pts = checks.reduce(
    (s, c) => s + (c.status === 'good' ? 2 : c.status === 'warn' ? 1 : 0),
    0,
  )
  const score = Math.round((pts / (checks.length * 2)) * 10)
  const scoreColor = score >= 8 ? '#16a34a' : score >= 5 ? '#d97706' : '#dc2626'
  const scoreLabel = score >= 8 ? 'Good' : score >= 5 ? 'Needs work' : 'Poor'

  return (
    <div style={{ padding: '12px 0 4px', borderTop: '1px solid var(--theme-border-color, #e5e7eb)', marginTop: 4 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 10,
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: 'var(--theme-text-secondary, #6b7280)',
            letterSpacing: '0.07em',
            textTransform: 'uppercase',
          }}
        >
          SEO Health
        </span>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            background: `${scoreColor}1a`,
            color: scoreColor,
            borderRadius: 20,
            padding: '2px 8px',
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          {score}/10 · {scoreLabel}
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {checks.map((check, i) => (
          <div key={i} style={{ display: 'flex', gap: 7, alignItems: 'flex-start' }}>
            <span
              style={{
                color: COLOR[check.status],
                fontWeight: 700,
                fontSize: 12,
                minWidth: 14,
                lineHeight: '1.5',
                flexShrink: 0,
              }}
            >
              {ICON[check.status]}
            </span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--theme-text, #111827)', lineHeight: '1.4' }}>
                {check.label}
              </div>
              <div style={{ fontSize: 11, color: 'var(--theme-text-secondary, #6b7280)', marginTop: 1, lineHeight: '1.4' }}>
                {check.detail}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
