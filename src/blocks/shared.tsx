import NextLink from 'next/link'
import type React from 'react'
import { AppleIcon, ArrowRightIcon, ExternalLinkIcon, GooglePlayIcon, WindowsIcon } from '@/components/Icon'

/**
 * Maps a platform name or icon key to its brand glyph. Accepts both the
 * `platformDownloads` platform names (Android/Windows/MacOS/iOS) and the
 * `serviceHero` CTA icon keys (windows/googlePlay/appStore/apple). Returns null
 * for anything unknown, so buttons without a platform stay text-only.
 */
export function PlatformGlyph({ name, size = 18, className }: { name?: string | null; size?: number; className?: string }) {
  const key = String(name || '').toLowerCase().replace(/[^a-z]/g, '')
  if (key === 'windows') return <WindowsIcon size={size} className={className} />
  if (key === 'googleplay' || key === 'android' || key === 'play') return <GooglePlayIcon size={size} className={className} />
  if (['appstore', 'ios', 'apple', 'macos', 'mac'].includes(key)) return <AppleIcon size={size} className={className} />
  return null
}
type MediaSize = { url?: string | null } | null | undefined
export type MediaValue =
  | number
  | { url?: string | null; alt?: string | null; sizes?: Record<string, MediaSize> | null }
  | null
  | undefined
export type LinkValue = { label?: string | null; url?: string | null } | null | undefined
export type BlockData = { blockType: string; [key: string]: any }
export type ImageSizeName = 'thumbnail' | 'square' | 'small' | 'medium' | 'large' | 'xlarge'

/**
 * Best display URL for an image. Prefers the resized WebP variant (default
 * `large` = 1400px) so next/image optimises a small source instead of the full
 * original, then falls back to the original URL, then the fallback string. An
 * image smaller than the requested size has no such variant (uploads use
 * `withoutEnlargement`), so the fallback to `.url` covers that cleanly.
 */
export const imageSrc = (media: MediaValue, fallback = '', size: ImageSizeName = 'large') =>
  media && typeof media === 'object'
    ? media.sizes?.[size]?.url || media.url || fallback
    : fallback
export const imageAlt = (media: MediaValue, fallback = '') =>
  media && typeof media === 'object' && media.alt ? media.alt : fallback
/** Maps a block's `background` value to its band theme class; `fallback` is used for 'default'. */
export const bandClass = (background?: string | null, fallback = '') =>
  background === 'tint' ? 'theme-tint'
    : background === 'tint-up' ? 'theme-tint-up'
      : background === 'tint-down' ? 'theme-tint-down'
        : fallback

export const linkOk =(link: LinkValue): link is { label: string; url: string } =>
  Boolean(link?.label && link?.url)
export function Eyebrow({ children }: { children?: React.ReactNode }) {
  return (
    <p className="inline-flex items-center gap-2 text-overline font-semibold tracking-overline text-text-muted uppercase">
      <svg viewBox="-10 -10 20 20" width="12" height="12" className="text-accent" aria-hidden="true">
        <path d="M0 0L-6.062177826491071 -3.5M0 0L6.062177826491071 -3.5M0 0V7" stroke="currentColor" strokeWidth="2.2" fill="none" />
        <circle r="2.1" fill="currentColor" />
      </svg>
      {children}
    </p>
  )
}
const BTN_BASE =
  'group inline-flex min-h-11 items-center justify-center gap-2 rounded-sm px-5 text-button font-semibold transition-colors'

/**
 * `inverse` is required on dark panels. The default variants resolve
 * `bg-action` / `text-action`, which inside .theme-inverse are the brand blue —
 * so a primary button on navy came out blue-on-dark instead of the reference's
 * white-on-navy, and the secondary's label turned blue instead of white. The
 * chrome tokens carry the correct pair for a dark surface.
 */
export function Button({
  link,
  secondary = false,
  inverse = false,
  showArrow = true,
  showExternalIcon = true,
  leadingIcon = null,
}: {
  link: LinkValue
  secondary?: boolean
  inverse?: boolean
  showArrow?: boolean
  showExternalIcon?: boolean
  leadingIcon?: React.ReactNode
}) {
  if (!linkOk(link)) return null

  const external = /^https?:\/\//i.test(link.url)

  const cls = inverse
    ? secondary
      ? `${BTN_BASE} border border-chrome-rule text-chrome-strong hover:bg-chrome-ghost`
      : `${BTN_BASE} bg-cta text-on-cta hover:bg-cta-hover`
    : secondary
      ? `${BTN_BASE} border border-border-strong text-action hover:bg-surface-sunken`
      : `${BTN_BASE} bg-cta text-on-cta hover:bg-cta-hover`

  const content = <>{leadingIcon}{link.label}{external && showExternalIcon ? <ExternalLinkIcon size={18} /> : !external && !secondary && showArrow ? <ArrowRightIcon size={18} className="transition-transform duration-(--duration-fast) group-hover:translate-x-[3px]" /> : null}</>
  return external ? <a href={link.url} target="_blank" rel="noopener noreferrer" className={cls}>{content}<span className="sr-only"> (opens in a new tab)</span></a> : <NextLink href={link.url} className={cls}>{content}</NextLink>
}

export function Buttons({ buttons, fallback = [], inverse = false, showArrow = true, showExternalIcon = true, iconFor }: { buttons?: any[] | null; fallback?: Array<{ label?: string; url?: string; secondary?: boolean }>; inverse?: boolean; showArrow?: boolean; showExternalIcon?: boolean; iconFor?: (link: { label?: string | null; url?: string | null }) => React.ReactNode }) {
  const links = Array.isArray(buttons) && buttons.length
    ? buttons.map((button) => ({ label: button?.label, url: button?.url, secondary: button?.blockType === 'secondaryButton' }))
    : fallback.filter(Boolean)
  if (!links.length) return null
  return <div className="mt-8 flex flex-wrap gap-3">{links.map((link, index) => <Button key={`${link.label || 'button'}-${index}`} link={link} secondary={link.secondary} inverse={inverse} showArrow={showArrow} showExternalIcon={showExternalIcon} leadingIcon={iconFor?.(link)} />)}</div>
}
