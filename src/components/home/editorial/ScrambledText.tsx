'use client'

import { useEffect, useRef } from 'react'

type ScrambledTextProps = {
  children: string
  className?: string
  effect?: 'scramble'
  radius?: number
  strength?: number
  trail?: number
  duration?: number
  speed?: number
  scrambleChars?: string
  clickBurst?: boolean
  intro?: boolean
}

export default function ScrambledText({
  children,
  className = '',
  radius = 100,
  strength = 1,
  trail = 0.6,
  duration = 1.2,
  speed = 0.5,
  scrambleChars = '.:',
  clickBurst = false,
  intro = false,
}: ScrambledTextProps) {
  const ref = useRef<HTMLParagraphElement>(null)
  const text = String(children).replace(/\s+/g, ' ').trim()

  useEffect(() => {
    const root = ref.current
    if (!root) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return

    const spans = Array.from(root.querySelectorAll<HTMLSpanElement>('[data-char]'))
    const timers = new Map<HTMLSpanElement, number>()
    const originals = new Map<HTMLSpanElement, string>()
    spans.forEach((span) => originals.set(span, span.textContent || ''))

    const randomChar = () => scrambleChars[Math.floor(Math.random() * scrambleChars.length)] || '.'

    const restore = (span: HTMLSpanElement) => {
      const original = originals.get(span)
      if (original !== undefined) span.textContent = original
    }

    const scramble = (span: HTMLSpanElement, holdMs: number) => {
      const previous = timers.get(span)
      if (previous) window.clearTimeout(previous)
      if (Math.random() > strength) return
      span.textContent = randomChar()
      timers.set(span, window.setTimeout(() => restore(span), holdMs))
    }

    const burst = (holdMs: number) => {
      spans.forEach((span, index) => {
        window.setTimeout(() => scramble(span, holdMs), index * 6)
      })
    }

    let introTimer: number | undefined

    if (intro) {
      const started = performance.now()
      const total = duration * 1000
      introTimer = window.setInterval(() => {
        const progress = Math.min(1, (performance.now() - started) / total)
        spans.forEach((span, index) => {
          const settleAt = index / spans.length
          if (progress > settleAt + 0.15) {
            restore(span)
          } else if (Math.random() < 0.7) {
            span.textContent = randomChar()
          }
        })
        if (progress >= 1) {
          if (introTimer) window.clearInterval(introTimer)
          spans.forEach(restore)
        }
      }, Math.max(16, speed * 80))
    }

    const onPointerMove = (event: PointerEvent) => {
      const rect = root.getBoundingClientRect()
      const x = event.clientX
      const y = event.clientY
      if (x < rect.left - radius || x > rect.right + radius || y < rect.top - radius || y > rect.bottom + radius) return

      spans.forEach((span) => {
        const spanRect = span.getBoundingClientRect()
        const cx = spanRect.left + spanRect.width / 2
        const cy = spanRect.top + spanRect.height / 2
        const distance = Math.hypot(cx - x, cy - y)
        if (distance <= radius) scramble(span, trail * 1000)
      })
    }

    const onClick = () => {
      if (clickBurst) burst(trail * 1000)
    }

    root.addEventListener('pointermove', onPointerMove)
    root.addEventListener('click', onClick)

    return () => {
      root.removeEventListener('pointermove', onPointerMove)
      root.removeEventListener('click', onClick)
      if (introTimer) window.clearInterval(introTimer)
      timers.forEach((timer) => window.clearTimeout(timer))
      spans.forEach(restore)
    }
  }, [text, radius, strength, trail, duration, speed, scrambleChars, clickBurst, intro])

  return (
    <p ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="scrambled-text-line">
        {text.split(/(\s+)/).map((part, partIndex) => {
          if (!part.trim()) return ' '
          return (
            <span className="scrambled-word" key={`${part}-${partIndex}`}>
              {Array.from(part).map((char, index) => (
                <span className="scrambled-char" data-char key={`${char}-${index}`}>
                  {char}
                </span>
              ))}
            </span>
          )
        })}
      </span>
    </p>
  )
}
