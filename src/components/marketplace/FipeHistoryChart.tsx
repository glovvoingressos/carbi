'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight2, TrendDown, TrendUp } from 'iconsax-react'

import CountUp from '@/components/react-bits/CountUp'
import { NumberTicker } from '@/components/magicui/number-ticker'
import { IconsaxIcon } from '@/components/ui/iconsax-icon'
import { formatBRL } from '@/data/cars'

interface Props {
  brand: string
  model: string
  version?: string | null
  year: number
  currentFipePrice: number
  askingPrice: number
  referenceMonth?: string | null
}

interface DataPoint {
  month: string
  price: string
  priceNum: number
}

type ChartPoint = { x: number; y: number; value: number }

const CHART = { width: 560, height: 200, left: 34, right: 526, top: 26, bottom: 142 }

function smoothPath(points: ChartPoint[]) {
  if (points.length === 0) return ''
  let path = `M ${points[0].x} ${points[0].y}`
  for (let i = 1; i < points.length; i += 1) {
    const previous = points[i - 1]
    const current = points[i]
    const middle = (previous.x + current.x) / 2
    path += ` C ${middle} ${previous.y}, ${middle} ${current.y}, ${current.x} ${current.y}`
  }
  return path
}

export default function FipeHistoryChart({
  brand,
  model,
  version,
  year,
  currentFipePrice,
  askingPrice,
  referenceMonth,
}: Props) {
  const [data, setData] = useState<DataPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const shouldReduceMotion = useReducedMotion()

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const params = new URLSearchParams({ brand, model, year: String(year) })
        if (version) params.set('version', version)
        const res = await fetch(`/api/fipe/history?${params}`)
        if (!res.ok) throw new Error('API error')
        const result: DataPoint[] = await res.json()
        if (!cancelled) {
          setData(result)
          if (result.length === 0) setError(true)
        }
      } catch {
        if (!cancelled) setError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [brand, model, version, year])

  const isBelow = askingPrice <= currentFipePrice
  const difference = askingPrice - currentFipePrice
  const percent = currentFipePrice > 0 ? Math.abs((difference / currentFipePrice) * 100) : 0

  const historyValues = data.length > 0 ? data.map((point) => point.priceNum) : [currentFipePrice]
  const values = currentFipePrice > 0 && askingPrice > 0
    ? [...historyValues, askingPrice]
    : historyValues

  const minimum = Math.min(...values)
  const maximum = Math.max(...values)
  const spread = maximum - minimum || Math.max(maximum * 0.08, 1)
  const lower = minimum - spread * 0.35
  const upper = maximum + spread * 0.35
  const range = upper - lower

  const points: ChartPoint[] = values.map((value, index) => {
    const ratio = values.length > 1 ? index / (values.length - 1) : 1
    return {
      x: CHART.left + ratio * (CHART.right - CHART.left),
      y: CHART.top + ((upper - value) / range) * (CHART.bottom - CHART.top),
      value,
    }
  })

  const line = smoothPath(points)
  const area = points.length > 0
    ? `${line} L ${points[points.length - 1].x} ${CHART.bottom} L ${points[0].x} ${CHART.bottom} Z`
    : ''

  const last = points[points.length - 1]
  const fipePoint = points.length > 1 ? points[points.length - 2] : points[0]
  const fipeY = fipePoint?.y ?? CHART.bottom
  const accent = isBelow ? '#1f7a4d' : '#b3261e'
  const labelY = last ? Math.max(14, last.y - 20) : 0
  const valueY = last ? (last.y + 24 > CHART.height - 12 ? last.y - 38 : last.y + 24) : 0
  const ticks = Array.from({ length: 28 }, (_, index) => CHART.left + index * 18)

  return (
    <section className={`fipe-history-card${isBelow ? ' is-good' : ' is-bad'}`}>
      <div className="fipe-history-head">
        <div className="fipe-history-copy">
          <span className="fipe-history-eyebrow">fipe hoje</span>
          <div className="fipe-history-value">
            <CountUp to={currentFipePrice} prefix="R$ " separator="." duration={0.8} />
            <span className="fipe-history-unit">
              tabela fipe{referenceMonth ? ` · ${referenceMonth.toLowerCase()}` : ''}
            </span>
          </div>
          <span className="fipe-history-status">
            <IconsaxIcon icon={isBelow ? TrendDown : TrendUp} size={14} aria-hidden="true" />
            {isBelow ? 'abaixo da fipe' : 'acima da fipe'} · <NumberTicker value={percent} decimalPlaces={1} />%
          </span>
        </div>

        <Link href="/qual-carro" className="fipe-history-link" aria-label="Consultar tabela FIPE">
          <IconsaxIcon icon={ArrowRight2} size={18} aria-hidden="true" />
        </Link>
      </div>

      <div className="fipe-history-chart" style={{ color: accent }}>
        <svg viewBox={`0 0 ${CHART.width} ${CHART.height}`} role="img" aria-label="Histórico FIPE e preço anunciado">
          <defs>
            <linearGradient id="fipe-history-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accent} stopOpacity="0.16" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </linearGradient>
          </defs>

          <line
            x1={CHART.left}
            x2={CHART.right}
            y1={fipeY}
            y2={fipeY}
            className="fipe-history-guide"
          />

          <motion.path
            d={area}
            fill="url(#fipe-history-fill)"
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.7, delay: 0.2 }}
          />

          <motion.path
            d={line}
            fill="none"
            stroke={accent}
            className="fipe-history-line"
            initial={shouldReduceMotion ? false : { pathLength: 0, opacity: 0 }}
            whileInView={{ pathLength: 1, opacity: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          />

          {points.slice(0, -1).map((point, index) => (
            <motion.circle
              key={`${point.value}-${index}`}
              cx={point.x}
              cy={point.y}
              r={3.2}
              fill={accent}
              opacity={0.5}
              initial={shouldReduceMotion ? false : { scale: 0 }}
              whileInView={{ scale: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24, delay: 0.35 + index * 0.08 }}
            />
          ))}

          <motion.circle
            cx={fipePoint?.x ?? CHART.right}
            cy={fipeY}
            r={4.5}
            fill="#ffffff"
            stroke={accent}
            strokeWidth={2}
            initial={shouldReduceMotion ? false : { scale: 0 }}
            whileInView={{ scale: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ type: 'spring', stiffness: 360, damping: 22, delay: 0.55 }}
          />

          <motion.circle
            cx={last?.x ?? CHART.right}
            cy={last?.y ?? CHART.bottom}
            r={7.5}
            fill={accent}
            stroke="#ffffff"
            strokeWidth={3}
            initial={shouldReduceMotion ? false : { scale: 0 }}
            whileInView={{ scale: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ type: 'spring', stiffness: 360, damping: 20, delay: 0.95 }}
          />

          <text x={last?.x ?? CHART.right} y={labelY} textAnchor="end" className="fipe-history-chart-label">
            seu anúncio
          </text>
          <text x={last?.x ?? CHART.right} y={valueY} textAnchor="end" className="fipe-history-chart-value">
            {formatBRL(askingPrice)}
          </text>

          <line
            x1={CHART.left}
            x2={CHART.right}
            y1={CHART.bottom + 22}
            y2={CHART.bottom + 22}
            className="fipe-history-baseline"
          />
          {ticks.map((x) => (
            <line
              key={x}
              x1={x}
              x2={x}
              y1={CHART.bottom + 16}
              y2={CHART.bottom + 28}
              className="fipe-history-tick"
            />
          ))}
        </svg>
      </div>

      <p className="fipe-history-foot">
        {loading
          ? 'carregando o histórico…'
          : error || data.length === 0
            ? 'histórico indisponível · comparativo com a fipe de hoje'
            : `histórico dos últimos ${data.length} meses · ${data[0].month} a ${data[data.length - 1].month}`}
      </p>
    </section>
  )
}
