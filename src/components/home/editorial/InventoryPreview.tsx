'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

import MarketplaceListingImage from '@/components/marketplace/MarketplaceListingImage'
import { formatBRL } from '@/data/cars'
import { publicListingPath, type ListingPublic } from '@/lib/marketplace'

export default function InventoryPreview({ listings }: { listings: ListingPublic[] }) {
  const [active, setActive] = useState(0)

  if (listings.length === 0) {
    return <p className="e-empty">Ainda não há anúncios publicados.</p>
  }

  const current = listings[Math.min(active, listings.length - 1)]
  const imageUrls = current.images?.map((image) => image.url) ?? []
  const mileage = current.mileage
    ? `${(current.mileage / 1000).toFixed(current.mileage % 1000 === 0 ? 0 : 1)} mil km`
    : null

  return (
    <div className="e-inventory">
      <div className="e-inventory-preview">
        <MarketplaceListingImage
          brand={current.brand}
          model={current.model}
          year={current.year_model}
          imageUrls={imageUrls}
          alt={`${current.brand} ${current.model} ${current.year_model}`}
          sizes="(max-width: 900px) 100vw, 55vw"
          priority
        />
        <div className="e-preview-caption">
          <span>{current.brand}</span>
          <strong>{formatBRL(Number(current.price))}</strong>
          <Link href={publicListingPath(current)}>
            Ver anúncio
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <ol className="e-inventory-list" onMouseLeave={() => setActive(0)}>
        {listings.map((listing, index) => {
          const rowMileage = listing.mileage
            ? `${(listing.mileage / 1000).toFixed(listing.mileage % 1000 === 0 ? 0 : 1)}k km`
            : null

          return (
            <li key={listing.id}>
              <Link
                href={publicListingPath(listing)}
                className={index === active ? 'is-active' : undefined}
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
              >
                <span className="e-row-num">{String(index + 1).padStart(2, '0')}</span>
                <span className="e-row-name">
                  <span>{listing.brand}</span> {listing.model}
                </span>
                <span className="e-row-meta">
                  {listing.year_model}
                  {rowMileage ? ` · ${rowMileage}` : ''}
                </span>
                <span className="e-row-price">{formatBRL(Number(listing.price))}</span>
                <ArrowUpRight size={16} className="e-row-arrow" aria-hidden="true" />
              </Link>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
