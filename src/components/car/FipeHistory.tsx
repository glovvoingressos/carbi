'use client'

import React from 'react'
import { Calendar, TrendingUp, ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { formatBRL } from '@/data/cars'

interface HistoryItem {
  year: number
  price: string
  priceNum: number
  referenceMonth: string
}

interface FipeHistoryProps {
  history: HistoryItem[]
}

export default function FipeHistory({ history }: FipeHistoryProps) {
  if (!history || history.length === 0) return null

  const latestPrice = history[0].priceNum

  return (
    <div className="cmp-fipe-history">
      <div className="cmp-fipe-history-head">
        <div className="flex items-center gap-4">
          <div className="cmp-fipe-history-icon">
            <Calendar className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <h3 className="cmp-fipe-history-title">Histórico de valor</h3>
            <p className="cmp-fipe-history-sub">Trajetória de valor (6 anos)</p>
          </div>
        </div>
        <div className="cmp-fipe-history-tag">
          <TrendingUp className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>FIPE</span>
        </div>
      </div>

      <div className="cmp-fipe-history-body">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {history.map((item, i) => {
            const isLatest = i === 0
            const diff = !isLatest ? ((item.priceNum - latestPrice) / item.priceNum * 100).toFixed(1) : null

            return (
              <div
                key={item.year}
                className={`cmp-fipe-history-card${isLatest ? ' is-current' : ''}`}
              >
                {isLatest && <span className="cmp-fipe-history-now">Atual</span>}

                <p className="cmp-fipe-history-year">{item.year}</p>
                <p className="cmp-fipe-history-value">
                  {formatBRL(item.priceNum).replace('R$', '').trim()}
                </p>

                {!isLatest && diff && (
                  <div className={`cmp-fipe-history-delta ${item.priceNum > latestPrice ? 'is-down' : 'is-up'}`}>
                    {item.priceNum > latestPrice ? (
                      <ArrowDownRight className="w-3 h-3" strokeWidth={2} />
                    ) : (
                      <ArrowUpRight className="w-3 h-3" strokeWidth={2} />
                    )}
                    <span>{item.priceNum > latestPrice ? '-' : '+'}{Math.abs(parseFloat(diff))}%</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <p className="cmp-fipe-history-note">
          Referência {history[0].referenceMonth}. Valores por ano-modelo da versão consultada; a disponibilidade depende da correspondência exata na FIPE.
        </p>
      </div>
    </div>
  )
}
