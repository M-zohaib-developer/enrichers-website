'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { imageAlt, imageSrc, type MediaValue } from './shared'

const DEFAULT_ADVANCE_MS = 5000
const MIN_ADVANCE_MS = 800

type Props = {
  images: MediaValue[]
  label: string
  // Pass through from the CMS field so an editor can dial the pace per block.
  // Clamped to a floor so a fat-fingered 50ms does not spin the UI.
  intervalMs?: number | null
  // Cut-outs want contain; full-bleed photos want cover.
  fit?: 'contain' | 'cover'
  // Overrides the default aspect/min-heights. Pass `aspect-[5/4] w-full` to let
  // the parent column size the slider without the MarketHero defaults.
  stripClassName?: string
  // Matches the single-image Image.sizes so Next picks the right source.
  sizes?: string
  // Dark backgrounds need a lighter counter chip.
  dotTone?: 'default' | 'inverse'
}

/**
 * The hero image box, showing several pictures in turn.
 *
 * Built on scroll snapping rather than a transform track, so a phone gets real
 * swiping from the browser with no touch handling of our own, and the scroll
 * position stays the single source of truth for which slide is showing. A
 * pointer drag maps directly onto that scroll position so a mouse can drag
 * the strip too — snap is switched off during the drag so the browser does
 * not fight it, then switched back on and a smooth `scrollTo` snaps to the
 * nearest slide on release.
 *
 * Autoplay stops the moment a pointer enters the slider, has focus inside,
 * is mid-drag, or the visitor has asked for reduced motion — and resumes
 * when the pointer leaves.
 */
export function HeroImageSlider({
  images,
  label,
  intervalMs,
  fit = 'contain',
  stripClassName,
  sizes = '(min-width: 1024px) 58vw, 100vw',
  dotTone = 'default',
}: Props) {
  const stripRef = useRef<HTMLUListElement>(null)
  const dragRef = useRef<{ startX: number; startScroll: number; pointerId: number | null; moved: boolean }>({
    startX: 0,
    startScroll: 0,
    pointerId: null,
    moved: false,
  })
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const [dragging, setDragging] = useState(false)

  const advanceMs = Math.max(
    MIN_ADVANCE_MS,
    typeof intervalMs === 'number' && intervalMs > 0 ? intervalMs : DEFAULT_ADVANCE_MS,
  )

  const scrollToIndex = useCallback(
    (index: number) => {
      const strip = stripRef.current
      if (!strip) return
      const clamped = ((index % images.length) + images.length) % images.length
      strip.scrollTo({ left: strip.clientWidth * clamped, behavior: 'smooth' })
    },
    [images.length],
  )

  // Derive the active position from where the strip actually sits, so a swipe,
  // a drag and the timer all report the same slide.
  useEffect(() => {
    const strip = stripRef.current
    if (!strip) return
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        setActive(Math.round(strip.scrollLeft / Math.max(strip.clientWidth, 1)))
      })
    }
    strip.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      strip.removeEventListener('scroll', onScroll)
    }
  }, [])

  useEffect(() => {
    if (paused || dragging || images.length < 2) return
    // `matchMedia` rather than a CSS-only guard: skipping the timer entirely is
    // the honest reading of "reduce motion", not animating the same change faster.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      setActive((current) => {
        const next = (current + 1) % images.length
        scrollToIndex(next)
        return next
      })
    }, advanceMs)
    return () => window.clearInterval(timer)
  }, [images.length, paused, dragging, scrollToIndex, advanceMs])

  const onPointerDown = (e: React.PointerEvent<HTMLUListElement>) => {
    // Ignore right-click/middle-click so context menus still work.
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const strip = stripRef.current
    if (!strip) return
    dragRef.current = { startX: e.clientX, startScroll: strip.scrollLeft, pointerId: e.pointerId, moved: false }
    try {
      strip.setPointerCapture(e.pointerId)
    } catch {
      // setPointerCapture can throw if the pointer was released in the same tick; safe to swallow.
    }
    // Snap pulls the strip back to the nearest slide mid-drag on some browsers,
    // so we turn it off until release and snap manually to the resting slide.
    strip.style.scrollSnapType = 'none'
    setDragging(true)
    setPaused(true)
  }

  const onPointerMove = (e: React.PointerEvent<HTMLUListElement>) => {
    const state = dragRef.current
    if (state.pointerId === null) return
    const strip = stripRef.current
    if (!strip) return
    const dx = e.clientX - state.startX
    if (Math.abs(dx) > 3) state.moved = true
    strip.scrollLeft = state.startScroll - dx
  }

  const endDrag = (e: React.PointerEvent<HTMLUListElement>) => {
    const state = dragRef.current
    if (state.pointerId === null) return
    const strip = stripRef.current
    if (!strip) return
    try {
      strip.releasePointerCapture(state.pointerId)
    } catch {
      // Fine — capture may already be gone.
    }
    state.pointerId = null
    // Restore snap first; `scrollTo({behavior:'smooth'})` then settles on the
    // snap point naturally rather than jumping.
    strip.style.scrollSnapType = ''
    const idx = Math.round(strip.scrollLeft / Math.max(strip.clientWidth, 1))
    setActive(idx)
    strip.scrollTo({ left: idx * strip.clientWidth, behavior: 'smooth' })
    setDragging(false)
    // Honour pointerleave vs pointerup: if the pointer is still over the strip
    // (a plain release), stay paused; mouseleave on the wrapper will unpause.
    void e
  }

  const strip =
    stripClassName ??
    'aspect-[4/3] min-h-[16rem] sm:min-h-[22rem] md:min-h-[28rem] lg:aspect-[5/4] lg:min-h-[34rem]'
  const multi = images.length > 1

  return (
    <div
      className="relative"
      // `aria-roledescription` without a timer-driven live region: the slides
      // are decorative photographs, so announcing each change would be noise.
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false)
        setDragging(false)
      }}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <ul
        ref={stripRef}
        className={`flex snap-x snap-mandatory select-none overflow-x-auto overscroll-x-contain rounded-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          multi ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : ''
        } ${strip}`}
        onPointerDown={multi ? onPointerDown : undefined}
        onPointerMove={multi ? onPointerMove : undefined}
        onPointerUp={multi ? endDrag : undefined}
        onPointerCancel={multi ? endDrag : undefined}
      >
        {images.map((image, index) => (
          <li key={index} className="relative w-full shrink-0 snap-center snap-always">
            <Image
              src={imageSrc(image, '', 'xlarge')}
              alt={imageAlt(image, '')}
              fill
              className={fit === 'cover' ? 'pointer-events-none object-cover' : 'pointer-events-none object-contain'}
              sizes={sizes}
              // Only the first slide is part of the largest paint; preloading
              // the rest would compete with it.
              priority={index === 0}
              // Quality 90 so the slider images render at close-to-source
              // sharpness on retina displays rather than the Next default 75.
              quality={90}
              // The off-screen slides still have to load eagerly. They sit
              // outside the viewport horizontally, so lazy loading never
              // triggers until one is scrolled in — which is exactly when it is
              // being shown, leaving an empty box for the length of the fetch.
              // Every slide is on screen within a few seconds anyway.
              loading={index === 0 ? undefined : 'eager'}
              // Suppress the browser's own image-drag ghost; the strip is what
              // drags, not the picture.
              draggable={false}
            />
          </li>
        ))}
      </ul>

      {multi && (
        // A tiny, out-of-the-way counter — the arrows are gone per request but
        // visitors still need a cue that more slides exist.
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-3 right-3 rounded-full px-2.5 py-1 text-caption font-semibold ${
            dotTone === 'inverse'
              ? 'bg-chrome-strong/15 text-chrome-strong'
              : 'bg-chrome-strong/55 text-chrome-on-cta'
          }`}
        >
          {active + 1} / {images.length}
        </span>
      )}
    </div>
  )
}
