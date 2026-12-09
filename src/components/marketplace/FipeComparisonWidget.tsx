'use client'

import { motion, useReducedMotion } from 'motion/react'
import { TrendDown, TrendUp } from 'iconsax-react'
import CountUp from '@/components/react-bits/CountUp'
import { NumberTicker } from '@/components/magicui/number-ticker'
import { AnimatedShinyText } from '@/components/magicui/animated-shiny-text'
import { formatBRL } from '@/data/cars'
import { IconsaxIcon } from '@/components/ui/iconsax-icon'

type FipeComparisonWidgetProps = {
  fipePrice: number
  askingPrice: number
  referenceMonth?: string | null
}

export default function FipeComparisonWidget({ fipePrice, askingPrice, referenceMonth }: FipeComparisonWidgetProps) {
  const shouldReduceMotion = useReducedMotion()
  const isBelow = askingPrice <= fipePrice
  const percent = fipePrice > 0 ? Math.abs(((askingPrice - fipePrice) / fipePrice) * 100) : 0

  const width = 320
  const height = 132
  const xStart = 34
  const xEnd = 286
  const yFipe = 64
  const yAsking = isBelow ? 98 : 26

  const line = `M ${xStart} ${yFipe} C 78 ${yFipe}, 92 ${yFipe + 30}, 124 ${yFipe + 30} C 178 ${yFipe + 30}, 196 ${yAsking}, ${xEnd} ${yAsking}`
  const area = `${line} L ${xEnd} ${height - 16} L ${xStart} ${height - 16} Z`

  return (
    <div className={`fipe-compare${isBelow ? ' is-good' : ' is-bad'}`}>
      <div className="fipe-compare-copy">
        <span className="fipe-compare-eyebrow">
          <AnimatedShinyText>comparativo · fipe hoje</AnimatedShinyText>
        </span>
        <strong className="fipe-compare-value">
          <span className="fipe-compare-value-sign">{isBelow ? '−' : '+'}</span>
          <NumberTicker value={percent} decimalPlaces={1} className="fipe-compare-number-dotted" />
          <span className="fipe-compare-value-suffix">%</span>
        </strong>
        <span className="fipe-compare-status">
          <IconsaxIcon icon={isBelow ? TrendDown : TrendUp} size={14} aria-hidden="true" />
          {isBelow ? 'abaixo da FIPE' : 'acima da FIPE'}
        </span>

        <div className="fipe-compare-values">
          <div>
            <span>fipe hoje</span>
            <strong>
              <CountUp to={fipePrice} prefix="R$ " separator="." duration={0.8} />
            </strong>
          </div>
          <div>
            <span>anunciado</span>
            <strong>
              <CountUp to={askingPrice} prefix="R$ " separator="." duration={0.8} />
            </strong>
          </div>
        </div>

        {referenceMonth ? <p className="fipe-compare-reference">referência {referenceMonth.toLowerCase()}</p> : null}
      </div>

      <div className="fipe-compare-chart" aria-hidden="true">
        <svg viewBox={`0 0 ${width} ${height}`} role="presentation">
          <defs>
            <linearGradient id="fipe-compare-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.14" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>

          <line x1={xStart} y1={yFipe} x2={xEnd} y2={yFipe} className="fipe-compare-baseline" />
          <motion.path
            d={area}
            fill="url(#fipe-compare-fill)"
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.7, delay: 0.25 }}
          />
          <motion.path
            d={line}
            className="fipe-compare-line"
            fill="none"
            initial={shouldReduceMotion ? false : { pathLength: 0, opacity: 0 }}
            whileInView={{ pathLength: 1, opacity: 1 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.path
            d={line}
            className="fipe-compare-line-dots"
            fill="none"
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.6, delay: 0.55 }}
          />

          <motion.circle
            cx={xStart}
            cy={yFipe}
            r={4}
            className="fipe-compare-dot"
            initial={shouldReduceMotion ? false : { scale: 0 }}
            whileInView={{ scale: 1 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ type: 'spring', stiffness: 360, damping: 22, delay: 0.4 }}
          />
          <motion.circle
            cx={xEnd}
            cy={yAsking}
            r={7}
            className="fipe-compare-dot fipe-compare-dot--asking"
            initial={shouldReduceMotion ? false : { scale: 0 }}
            whileInView={{ scale: 1 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ type: 'spring', stiffness: 360, damping: 20, delay: 0.9 }}
          />

          <text x={xStart} y={yFipe - 26} className="fipe-compare-chart-label">fipe</text>
          <text x={xStart} y={yFipe - 13} className="fipe-compare-chart-value">{formatBRL(fipePrice)}</text>
          <text x={xEnd} y={yAsking - 16} textAnchor="end" className="fipe-compare-chart-label">anúncio</text>
          <text x={xEnd} y={yAsking + 21} textAnchor="end" className="fipe-compare-chart-value">{formatBRL(askingPrice)}</text>
        </svg>
      </div>
    </div>
  )
}
