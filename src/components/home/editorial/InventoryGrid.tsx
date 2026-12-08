'use client'

import { useMemo, useState } from 'react'

import type { ListingPublic } from '@/lib/marketplace'
import AdCard from './AdCard'

const filters = [
  { id: 'all', label: 'Todos' },
  { id: 'suv', label: 'SUVs' },
  { id: 'automatic', label: 'Automáticos' },
  { id: 'truck', label: 'Caminhões' },
] as const

type FilterId = (typeof filters)[number]['id']

function matchesFilter(listing: ListingPublic, filter: FilterId) {
  if (filter === 'all') return true
  if (filter === 'truck') return listing.vehicle_type === 'truck'
  if (filter === 'suv') return listing.body_type?.toLowerCase().includes('suv') ?? false
  if (filter === 'automatic') {
    const transmission = Array.isArray(listing.transmission)
      ? listing.transmission.join(' ')
      : listing.transmission
    return /autom|cvt/i.test(transmission ?? '')
  }
  return true
}

export default function InventoryGrid({ listings }: { listings: ListingPublic[] }) {
  const [filter, setFilter] = useState<FilterId>('all')

  const filtered = useMemo(
    () => listings.filter((listing) => matchesFilter(listing, filter)),
    [filter, listings],
  )
  const visible = filter === 'all' ? filtered.slice(0, 16) : filtered
  const activeLabel = filters.find((item) => item.id === filter)?.label ?? 'Todos'

  return (
    <>
      <div className="e-chips" role="group" aria-label="Filtrar anúncios">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`e-chip ${filter === item.id ? 'is-active' : ''}`}
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="e-empty">Nenhum anúncio neste filtro agora.</p>
      ) : (
        <>
          <div className="e-ad-grid">
            {visible.map((listing) => (
              <AdCard key={listing.id} listing={listing} />
            ))}
          </div>
          <p className="e-inventory-note">
            Mostrando {visible.length} de {filtered.length} anúncios
            {filter === 'all' ? '' : ` · ${activeLabel}`}.
          </p>
        </>
      )}
    </>
  )
}
