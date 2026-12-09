'use client'

import { useEffect, useRef, type ElementType, type ReactNode } from 'react'

type TextScrambleProps = {
  children: ReactNode
  className?: string
  as?: ElementType
  duration?: number
  charset?: string
}

const DEFAULT_CHARSET = '!<>-_\\/[]{}—=+*^?#________'

export function TextScramble({
  children,
  className = '',
  as: Tag = 'p',
  duration = 900,
  charset = DEFAULT_CHARSET,
}: TextScrambleProps) {
  const text = String(children)
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      element.textContent = text
      return
    }

    const characters = Array.from(text)
    const started = performance.now()
    let frame = 0

    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)

      element.textContent = characters
        .map((char, index) => {
          if (char === ' ') return ' '
          const revealAt = index / Math.max(1, characters.length)
          if (eased >= revealAt) return char
          return charset[Math.floor(Math.random() * charset.length)] ?? char
        })
        .join('')

      if (progress < 1) {
        frame = window.requestAnimationFrame(tick)
      } else {
        element.textContent = text
      }
    }

    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [text, duration, charset])

  return (
    <Tag className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" ref={ref}>{text}</span>
    </Tag>
  )
}

export default TextScramble
