'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { SlidersHorizontal } from 'lucide-react'

import type { ListingPublic } from '@/lib/marketplace'
import AdCard from './AdCard'

const categories = [
  { id: 'all', label: 'Todos' },
  { id: 'suv', label: 'SUVs' },
  { id: 'automatic', label: 'Automáticos' },
  { id: 'truck', label: 'Caminhões' },
] as const

type CategoryId = (typeof categories)[number]['id']

const PRICE_OPTIONS = [30000, 50000, 80000, 120000, 180000, 250000, 400000]
const YEAR_OPTIONS = [2025, 2024, 2022, 2020, 2018, 2015, 2012, 2010]

const BRAND_ALIASES: Record<string, string> = {
  CHEV: 'Chevrolet',
  CHEVROLET: 'Chevrolet',
  GM: 'Chevrolet',
  VW: 'Volkswagen',
  MMC: 'Mitsubishi',
  'CAOA CHERY': 'CAOA Chery',
  'KIA MOTORS': 'Kia',
  IVECO: 'Iveco',
  JEEP: 'Jeep',
  SCANIA: 'Scania',
  FIAT: 'Fiat',
  FORD: 'Ford',
  PEUGEOT: 'Peugeot',
  RENAULT: 'Renault',
  NISSAN: 'Nissan',
  HONDA: 'Honda',
  AUDI: 'Audi',
}

function canonicalBrand(brand: string) {
  const trimmed = brand.trim()
  return BRAND_ALIASES[trimmed.toUpperCase()] ?? trimmed
}

const priceFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
})

function priceLabel(value: number) {
  return priceFormatter.format(value)
}

function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(value)
  const current = useRef(value)

  useEffect(() => {
    const from = current.current
    const to = value
    if (from === to) return

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      current.current = to
      setDisplay(to)
      return
    }

    const started = performance.now()
    let frame = 0

    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / 360)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(from + (to - from) * eased))
      if (progress < 1) {
        frame = window.requestAnimationFrame(tick)
      } else {
        current.current = to
      }
    }

    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [value])

  return <>{display}</>
}

function matchesCategory(listing: ListingPublic, category: CategoryId) {
  if (category === 'all') return true
  if (category === 'truck') return listing.vehicle_type === 'truck'
  if (category === 'suv') return listing.body_type?.toLowerCase().includes('suv') ?? false
  if (category === 'automatic') {
    const transmission = Array.isArray(listing.transmission)
      ? listing.transmission.join(' ')
      : listing.transmission
    return /autom|cvt/i.test(transmission ?? '')
  }
  return true
}

export default function InventoryGrid({ listings }: { listings: ListingPublic[] }) {
  const [category, setCategory] = useState<CategoryId>('all')
  const [brand, setBrand] = useState('')
  const [priceMin, setPriceMin] = useState<number | null>(null)
  const [priceMax, setPriceMax] = useState<number | null>(null)
  const [minYear, setMinYear] = useState<number | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const brands = useMemo(() => {
    const unique = new Map<string, string>()
    listings.forEach((listing) => {
      const label = canonicalBrand(listing.brand)
      const key = label.toLowerCase()
      if (!unique.has(key)) unique.set(key, label)
    })
    return Array.from(unique.values()).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [listings])

  const advancedCount =
    (brand ? 1 : 0) +
    (priceMin !== null ? 1 : 0) +
    (priceMax !== null ? 1 : 0) +
    (minYear !== null ? 1 : 0)

  const filtered = useMemo(
    () =>
      listings.filter((listing) => {
        if (!matchesCategory(listing, category)) return false
        if (brand && canonicalBrand(listing.brand) !== brand) return false

        const price = Number(listing.price)
        if (priceMin !== null && price < priceMin) return false
        if (priceMax !== null && price > priceMax) return false
        if (minYear !== null && listing.year_model < minYear) return false

        return true
      }),
    [brand, category, listings, minYear, priceMax, priceMin],
  )

  const visible = category === 'all' && advancedCount === 0 ? filtered.slice(0, 16) : filtered
  const activeCategory = categories.find((item) => item.id === category)?.label ?? 'Todos'
  const summary = [
    category === 'all' ? null : activeCategory,
    brand || null,
    priceMin !== null ? `de ${priceLabel(priceMin)}` : null,
    priceMax !== null ? `até ${priceLabel(priceMax)}` : null,
    minYear !== null ? `${minYear}+` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  const clearAll = () => {
    setCategory('all')
    setBrand('')
    setPriceMin(null)
    setPriceMax(null)
    setMinYear(null)
  }

  return (
    <>
      <div className="e-filter-bar">
        <div className="e-chips" role="group" aria-label="Categorias">
          {categories.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`e-chip ${category === item.id ? 'is-active' : ''}`}
              aria-pressed={category === item.id}
              onClick={() => setCategory(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="e-filter-toggle"
          aria-expanded={filtersOpen}
          aria-controls="e-advanced-filters"
          onClick={() => setFiltersOpen((open) => !open)}
        >
          <SlidersHorizontal size={15} aria-hidden="true" />
          Filtros
          {advancedCount > 0 ? <span className="e-filter-count">{advancedCount}</span> : null}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {filtersOpen ? (
          <motion.div
            id="e-advanced-filters"
            className="e-filter-wrap"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="e-filter-panel">
              <label className="e-filter-field">
                <span>marca</span>
                <select value={brand} onChange={(event) => setBrand(event.target.value)}>
                  <option value="">todas</option>
                  {brands.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </label>

              <label className="e-filter-field">
                <span>valor de</span>
                <select
                  value={priceMin ?? ''}
                  onChange={(event) => setPriceMin(event.target.value ? Number(event.target.value) : null)}
                >
                  <option value="">qualquer</option>
                  {PRICE_OPTIONS.map((option) => (
                    <option key={option} value={option}>{priceLabel(option)}</option>
                  ))}
                </select>
              </label>

              <label className="e-filter-field">
                <span>valor até</span>
                <select
                  value={priceMax ?? ''}
                  onChange={(event) => setPriceMax(event.target.value ? Number(event.target.value) : null)}
                >
                  <option value="">sem limite</option>
                  {PRICE_OPTIONS.map((option) => (
                    <option key={option} value={option}>{priceLabel(option)}</option>
                  ))}
                </select>
              </label>

              <label className="e-filter-field">
                <span>ano a partir de</span>
                <select
                  value={minYear ?? ''}
                  onChange={(event) => setMinYear(event.target.value ? Number(event.target.value) : null)}
                >
                  <option value="">qualquer</option>
                  {YEAR_OPTIONS.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </label>

              <button type="button" className="e-filter-clear" onClick={clearAll}>
                limpar filtros
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {visible.length === 0 ? (
        <div className="e-filter-empty">
          <p className="e-empty">Nenhum anúncio com esses filtros agora.</p>
          <button type="button" className="e-filter-clear" onClick={clearAll}>
            limpar filtros
          </button>
        </div>
      ) : (
        <>
          <motion.div layout className="e-ad-grid">
            <AnimatePresence mode="popLayout" initial={false}>
              {visible.map((listing) => (
                <motion.div
                  key={listing.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  <AdCard listing={listing} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>

          <p className="e-inventory-note">
            <span aria-hidden="true">
              Mostrando <AnimatedNumber value={visible.length} /> de{' '}
              <AnimatedNumber value={filtered.length} /> anúncios
              {summary ? ` · ${summary}` : ''}.
            </span>
            <span className="sr-only" aria-live="polite">
              Mostrando {visible.length} de {filtered.length} anúncios
              {summary ? ` · ${summary}` : ''}.
            </span>
          </p>
        </>
      )}
    </>
  )
}
