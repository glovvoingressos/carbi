'use client'

import type { CSSProperties } from 'react'

import { cn } from '@/lib/utils'

interface BorderBeamProps {
  className?: string
  size?: number
  duration?: number
  delay?: number
  colorFrom?: string
  colorTo?: string
  borderWidth?: number
  style?: CSSProperties
}

export const BorderBeam = ({
  className,
  size = 70,
  duration = 8,
  delay = 0,
  colorFrom = '#111110',
  colorTo = '#6b6b68',
  borderWidth = 1,
  style,
}: BorderBeamProps) => (
  <span
    aria-hidden="true"
    className={cn('magic-border-beam', className)}
    style={{
      '--beam-size': `${size}px`,
      '--beam-duration': `${duration}s`,
      '--beam-delay': `${delay}s`,
      '--beam-from': colorFrom,
      '--beam-to': colorTo,
      '--beam-width': `${borderWidth}px`,
      ...style,
    } as CSSProperties}
  />
)
