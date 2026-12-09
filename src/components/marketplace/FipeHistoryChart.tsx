'use client'

import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Loader2, TrendingDown } from 'lucide-react'
import { formatBRL } from '@/data/cars'
import AnimatedContent from '@/components/react-bits/AnimatedContent'
import CountUp from '@/components/react-bits/CountUp'
import FipeComparisonWidget from './FipeComparisonWidget'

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

export default function FipeHistoryChart({ brand, model, version, year, currentFipePrice, askingPrice, referenceMonth }: Props) {
  const [data, setData] = useState<DataPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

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
    return () => { cancelled = true }
  }, [brand, model, version, year])

  if (loading) {
    return (
      <section className="fingen-detail-card-dark">
        <div className="flex items-center justify-center py-6">
          <Loader2 className="w-5 h-5 animate-spin" style={{ color: 'var(--fipe-empty, rgba(255,255,255,0.4))' }} />
        </div>
      </section>
    )
  }

  const maxPrice = Math.max(...data.map(d => d.priceNum), currentFipePrice)
  const minPrice = Math.min(...data.map(d => d.priceNum), currentFipePrice)
  const range = maxPrice - minPrice || 1

  return (
    <section className="fingen-detail-card-dark">
      <div className="fingen-detail-dark-header">
        <h3>Histórico FIPE</h3>
        {data.length > 0 ? (
          <span style={{ fontSize: 11, color: 'var(--fipe-muted, rgba(255,255,255,0.4))' }}>últimos {data.length} registros</span>
        ) : null}
      </div>

      {currentFipePrice > 0 && askingPrice > 0 ? (
        <FipeComparisonWidget
          fipePrice={currentFipePrice}
          askingPrice={askingPrice}
          referenceMonth={referenceMonth}
        />
      ) : null}

      {data.length > 0 ? (
        <AnimatedContent
          className="fipe-history-stack"
          distance={16}
          duration={0.7}
          stagger={0.08}
          threshold={0.15}
          style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}
        >
          {data.map((d, i) => {
            const isLatest = i === data.length - 1
            const pct = ((d.priceNum - minPrice) / range) * 100
            const barPct = 20 + (pct / 100) * 60
            const barWidth = barPct + 20
            const barColor = barPct >= 70 ? '#3f3f3c' : barPct >= 50 ? '#6b6b68' : '#8a8a86'

            return (
              <div key={d.month} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{
                  width: 82,
                  flexShrink: 0,
                  fontSize: 11,
                  color: 'var(--fipe-muted, rgba(255,255,255,0.5))',
                  textAlign: 'right',
                }}>
                  {d.month}
                </span>
                <div style={{
                  flex: 1,
                  height: 30,
                  background: 'var(--fipe-track, rgba(255,255,255,0.05))',
                  borderRadius: 'var(--fipe-radius, 6px)',
                  overflow: 'hidden',
                }}>
                  <motion.div
                    className="fipe-chart-bar"
                    initial={{ width: '0%' }}
                    whileInView={{ width: `${barWidth}%` }}
                    viewport={{ once: true, amount: 0.5 }}
                    transition={{ duration: 0.9, delay: 0.12 + i * 0.09, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      height: '100%',
                      background: `linear-gradient(90deg, ${isLatest ? '#111110' : barColor}, ${isLatest ? '#000000' : barColor})`,
                      borderRadius: 'var(--fipe-radius, 6px)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      paddingRight: 10,
                      opacity: isLatest ? 1 : 0.85,
                    }}
                  >
                    <span style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: isLatest ? 'var(--fipe-bar-text-latest, #1A1A1A)' : 'var(--fipe-bar-text, #fff)',
                    }}>
                      <CountUp
                        to={d.priceNum}
                        duration={0.9}
                        delay={0.18 + i * 0.09}
                        prefix="R$ "
                        separator="."
                        suffix=",00"
                      />
                    </span>
                  </motion.div>
                </div>
              </div>
            )
          })}

          <div style={{
            marginTop: 12,
            padding: '10px 12px',
            background: 'var(--fipe-footer-bg, rgba(255,255,255,0.04))',
            borderRadius: 'var(--fipe-footer-radius, 8px)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12,
            color: 'var(--fipe-footer-text, rgba(255,255,255,0.55))',
          }}>
            <TrendingDown size={14} />
            Variação de {formatBRL(minPrice)} a {formatBRL(maxPrice)}
          </div>
        </AnimatedContent>
      ) : (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          padding: '20px 0',
          fontSize: 13,
          color: 'var(--fipe-empty, rgba(255,255,255,0.4))',
        }}>
          Histórico FIPE indisponível para este veículo
        </div>
      )}

    </section>
  )
}