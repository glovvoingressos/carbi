'use client'

import { useEffect, useRef } from 'react'
import { useInView, useMotionValue, useReducedMotion, useSpring } from 'motion/react'

import { cn } from '@/lib/utils'

function formatNumber(value: number, decimalPlaces: number) {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  }).format(value)
}

type NumberTickerProps = {
  value: number
  direction?: 'up' | 'down'
  delay?: number
  decimalPlaces?: number
  className?: string
}

/**
 * Número animado no padrão Magic UI, com formatação pt-BR.
 * A contagem começa quando o elemento entra na tela.
 */
export function NumberTicker({
  value,
  direction = 'up',
  delay = 0,
  decimalPlaces = 0,
  className,
}: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduceMotion = useReducedMotion()
  const initialText = formatNumber(value, decimalPlaces)
  const motionValue = useMotionValue(direction === 'down' ? value : 0)
  const springValue = useSpring(motionValue, {
    damping: 60,
    stiffness: 100,
  })
  const isInView = useInView(ref, { once: true, margin: '0px' })

  useEffect(() => {
    if (!isInView) return
    if (reduceMotion) {
      motionValue.set(direction === 'down' ? 0 : value)
      return
    }
    const timer = window.setTimeout(() => {
      motionValue.set(direction === 'down' ? 0 : value)
    }, delay * 1000)
    return () => window.clearTimeout(timer)
  }, [motionValue, isInView, delay, direction, value, reduceMotion])

  useEffect(() => {
    return springValue.on('change', (latest) => {
      if (!ref.current) return
      ref.current.textContent = formatNumber(Number(latest.toFixed(decimalPlaces)), decimalPlaces)
    })
  }, [springValue, decimalPlaces])

  return (
    <span
      ref={ref}
      className={cn('inline-block tabular-nums', className)}
      aria-label={initialText}
    >
      {initialText}
    </span>
  )
}
