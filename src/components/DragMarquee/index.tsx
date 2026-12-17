'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/**
 * Horizontal auto-scrolling strip that the visitor can also grab and drag.
 *
 * - Scrolls continuously right-to-left on its own (sub-pixel smooth via a float
 *   accumulator driving scrollLeft, so motion stays even regardless of rounding).
 * - Pauses while the pointer is over it, while it has keyboard focus, and while
 *   the visitor is dragging.
 * - Mouse: click-and-drag to move it either direction. Touch: native swipe.
 * - Loops seamlessly — the caller renders exactly two identical halves, so a
 *   wrap at the halfway point is invisible.
 * - Respects prefers-reduced-motion: no auto-scroll, but it stays a normal
 *   horizontally scrollable strip so every card is still reachable.
 */
export function DragMarquee({
  children,
  speed = 0.75,
  ariaLabel,
  className = '',
}: {
  children: ReactNode
  speed?: number
  ariaLabel?: string
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let half = el.scrollWidth / 2
    let pos = 0
    let paused = false
    let dragging = false
    let startX = 0
    let startScroll = 0
    let raf = 0

    const measure = () => {
      half = el.scrollWidth / 2
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)

    const wrap = () => {
      if (half <= 0) return
      if (el.scrollLeft >= half) el.scrollLeft -= half
      else if (el.scrollLeft < 0) el.scrollLeft += half
    }

    const tick = () => {
      if (!reduce && !paused && !dragging && half > 0) {
        pos += speed
        if (pos >= half) pos -= half
        el.scrollLeft = pos
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    const onEnter = () => {
      paused = true
    }
    const onLeave = () => {
      paused = false
      dragging = false
      el.classList.remove('is-dragging')
    }
    const onDown = (e: PointerEvent) => {
      paused = true
      if (e.pointerType === 'mouse') {
        dragging = true
        startX = e.clientX
        startScroll = el.scrollLeft
        el.classList.add('is-dragging')
        try {
          el.setPointerCapture(e.pointerId)
        } catch {
          /* ignore */
        }
      }
    }
    const onMove = (e: PointerEvent) => {
      if (!dragging) return
      e.preventDefault()
      el.scrollLeft = startScroll - (e.clientX - startX)
      wrap()
      pos = el.scrollLeft
    }
    const onUp = (e: PointerEvent) => {
      dragging = false
      el.classList.remove('is-dragging')
      try {
        el.releasePointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }
      // Touch has no hover concept — resume as soon as the finger lifts.
      if (e.pointerType !== 'mouse') {
        paused = false
        pos = el.scrollLeft
      }
    }
    // Keep the accumulator in sync with any native (touch / wheel) scrolling
    // that happens while auto-scroll is paused, so it resumes from where it is.
    const onScroll = () => {
      if (paused || dragging) pos = el.scrollLeft
    }

    el.addEventListener('pointerenter', onEnter)
    el.addEventListener('pointerleave', onLeave)
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    el.addEventListener('focusin', onEnter)
    el.addEventListener('focusout', onLeave)
    el.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      el.removeEventListener('pointerenter', onEnter)
      el.removeEventListener('pointerleave', onLeave)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      el.removeEventListener('focusin', onEnter)
      el.removeEventListener('focusout', onLeave)
      el.removeEventListener('scroll', onScroll)
    }
  }, [speed])

  return (
    <div ref={ref} className={`eig-dragscroll ${className}`} role="group" aria-label={ariaLabel} tabIndex={0}>
      {children}
    </div>
  )
}
