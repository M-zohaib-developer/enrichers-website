'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { imageAlt, imageSrc, type MediaValue } from './shared'

const DEFAULT_ADVANCE_MS = 5000
const MIN_ADVANCE_MS = 800
// How long the depth/fade crossfade runs. Kept in sync with the Tailwind
// `duration-[1100ms]` on each layer below — change both together.
const TRANSITION_MS = 1100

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
}

/**
 * The hero image box, showing several pictures in turn.
 *
 * The slides are stacked on top of one another rather than laid out in a
 * horizontal strip, so the change can be a depth crossfade instead of a slide:
 * the incoming picture emerges from the background — it starts a touch smaller
 * and transparent, then scales up to full size and fades in — while the
 * outgoing picture drifts gently upward and fades away. Only opacity and
 * transform animate, which the compositor handles smoothly with no reflow,
 * flicker or layout jump.
 *
 * The frame is NOT clipped: `object-contain` already keeps every slide whole
 * inside the box, and the outgoing slide's small upward drift is allowed to
 * extend past the frame while it fades, so no part of any image is ever cut
 * off mid-transition. Only the two slides actually moving are promoted to
 * their own compositor layer; the rest stay plain so the animation stays
 * smooth even with several large images stacked.
 *
 * Autoplay stops the moment a pointer enters the slider, has focus inside, is
 * mid-swipe, or the visitor has asked for reduced motion — and resumes when the
 * pointer leaves. A horizontal swipe on touch advances to the next/previous
 * slide.
 */
export function HeroImageSlider({
  images,
  label,
  intervalMs,
  fit = 'contain',
  stripClassName,
  sizes = '(min-width: 1024px) 58vw, 100vw',
}: Props) {
  const [active, setActive] = useState(0)
  // The slide currently animating out. It gets the "lift up and fade" state
  // for one transition, then drops back to the hidden resting state.
  const [leaving, setLeaving] = useState<number | null>(null)
  const [paused, setPaused] = useState(false)
  const leaveTimer = useRef<number | null>(null)
  const swipe = useRef<{ x: number; id: number | null; moved: boolean }>({ x: 0, id: null, moved: false })

  const advanceMs = Math.max(
    MIN_ADVANCE_MS,
    typeof intervalMs === 'number' && intervalMs > 0 ? intervalMs : DEFAULT_ADVANCE_MS,
  )

  const go = useCallback(
    (next: number) => {
      const target = ((next % images.length) + images.length) % images.length
      setActive((current) => {
        if (target === current) return current
        // Mark the outgoing slide so it plays the upward-fade, then retire it
        // to the hidden state once the transition has finished.
        setLeaving(current)
        if (leaveTimer.current) window.clearTimeout(leaveTimer.current)
        leaveTimer.current = window.setTimeout(() => setLeaving(null), TRANSITION_MS)
        return target
      })
    },
    [images.length],
  )

  useEffect(() => () => void (leaveTimer.current && window.clearTimeout(leaveTimer.current)), [])

  useEffect(() => {
    if (paused || images.length < 2) return
    // `matchMedia` rather than a CSS-only guard: skipping the timer entirely is
    // the honest reading of "reduce motion", not animating the same change faster.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => go(active + 1), advanceMs)
    return () => window.clearInterval(timer)
  }, [active, images.length, paused, go, advanceMs])

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    swipe.current = { x: e.clientX, id: e.pointerId, moved: false }
    setPaused(true)
  }

  const onPointerMove = (e: React.PointerEvent) => {
    if (swipe.current.id === null) return
    if (Math.abs(e.clientX - swipe.current.x) > 4) swipe.current.moved = true
  }

  const endSwipe = (e: React.PointerEvent) => {
    if (swipe.current.id === null) return
    const dx = e.clientX - swipe.current.x
    swipe.current.id = null
    // A deliberate horizontal flick (> 40px) steps the slider; smaller moves or
    // a plain tap leave the current slide in place.
    if (dx <= -40) go(active + 1)
    else if (dx >= 40) go(active - 1)
    // On touch there is no pointerleave, so release resumes autoplay directly.
    if (e.pointerType !== 'mouse') setPaused(false)
  }

  const box =
    stripClassName ??
    'aspect-[4/3] min-h-[16rem] sm:min-h-[22rem] md:min-h-[28rem] lg:aspect-[5/4] lg:min-h-[34rem]'
  const multi = images.length > 1
  const objectFit = fit === 'cover' ? 'object-cover' : 'object-contain'

  return (
    <div
      // No `overflow-hidden`: clipping the box was cutting the top off the
      // outgoing slide as it drifted up. `object-contain` keeps each image
      // whole, so letting the fading slide spill a few percent past the frame
      // is harmless and removes the cut.
      className={`relative rounded-sm ${multi ? 'touch-pan-y select-none' : ''} ${box}`}
      // Decorative photographs: `aria-roledescription` without a live region, so
      // announcing each change stays out of the screen-reader stream.
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onPointerDown={multi ? onPointerDown : undefined}
      onPointerMove={multi ? onPointerMove : undefined}
      onPointerUp={multi ? endSwipe : undefined}
      onPointerCancel={multi ? endSwipe : undefined}
    >
      {images.map((image, index) => {
        const isActive = index === active
        const isLeaving = index === leaving
        // Active: full size, fully visible, on top. Leaving: lifted gently and
        // faded, just below. Resting: sunk back into depth, invisible.
        const state = isActive
          ? 'z-20 translate-y-0 scale-100 opacity-100'
          : isLeaving
            ? 'z-10 -translate-y-[4%] scale-100 opacity-0'
            : 'z-0 translate-y-0 scale-[0.96] opacity-0'
        // Only the moving slides get a compositor layer; promoting every
        // stacked image at once is what made the animation stutter.
        const perf = isActive || isLeaving ? 'transform-gpu will-change-[opacity,scale,translate]' : ''
        return (
          <div
            key={index}
            aria-hidden={!isActive}
            // Tailwind v4 maps `scale-*`/`translate-*` to the standalone `scale`
            // and `translate` CSS properties, so they MUST be named in the
            // transition — otherwise the fade animates but the depth and drift
            // snap instantly, which read as a hard, un-smooth cut.
            className={`absolute inset-0 transition-[opacity,scale,translate] duration-[1100ms] ease-out motion-reduce:transition-none ${perf} ${state}`}
          >
            <Image
              src={imageSrc(image, '', 'xlarge')}
              alt={imageAlt(image, '')}
              fill
              className={`pointer-events-none ${objectFit}`}
              sizes={sizes}
              // Only the first slide is part of the largest paint; the rest load
              // eagerly so a slide is never blank when it fades in.
              priority={index === 0}
              loading={index === 0 ? undefined : 'eager'}
              // Quality 90 so the slider renders at close-to-source sharpness on
              // retina displays rather than the Next default 75.
              quality={90}
              draggable={false}
            />
          </div>
        )
      })}
    </div>
  )
}
