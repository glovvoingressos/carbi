'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Heart, TrendingDown, Gauge, Cog, MapPin, ArrowUpRight } from 'lucide-react'
import { ListingPublic, publicListingPath } from '@/lib/marketplace'
import { formatBRL } from '@/data/cars'
import MarketplaceListingImage from './MarketplaceListingImage'

export default function ListingCard({ listing, priority = false, index = 0 }: { listing: ListingPublic; priority?: boolean; index?: number }) {
  const [favorited, setFavorited] = useState(false)

  const hasFipe = Number(listing.fipe_price) > 0
  const discount = hasFipe ? Math.round((1 - Number(listing.price) / Number(listing.fipe_price)) * 100) : null
  const isBelowFipe = discount !== null && discount >= 3
  const imageUrls = listing.images?.map((img) => img.url) || []
  const transmission = Array.isArray(listing.transmission) ? listing.transmission[0] : listing.transmission

  return (
    <Link
      href={publicListingPath(listing)}
      className="cbi-card"
      style={{ animationDelay: `${Math.min(index, 12) * 45}ms` }}
    >
      <div className="cbi-card-media">
        <MarketplaceListingImage
          brand={listing.brand}
          model={listing.model}
          year={listing.year_model}
          imageUrls={imageUrls}
          alt={listing.title}
          className="absolute inset-0 w-full h-full object-cover"
          priority={priority}
          width={800}
        />
        {isBelowFipe && (
          <span className="cbi-card-badge">
            <TrendingDown size={12} />
            {Math.abs(discount)}% abaixo da FIPE
          </span>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            setFavorited((f) => !f)
          }}
          className={`cbi-card-fav${favorited ? ' on' : ''}`}
          aria-label={favorited ? 'Remover dos favoritos' : 'Favoritar'}
          aria-pressed={favorited}
        >
          <Heart size={18} className={favorited ? 'fill-current' : ''} />
        </button>
        <span className="cbi-card-reveal" aria-hidden="true">
          Ver detalhes
          <ArrowUpRight size={14} strokeWidth={2.2} />
        </span>
      </div>
      <div className="cbi-card-body">
        <div className="cbi-card-brand">{listing.brand}</div>
        <div className="cbi-card-title">
          {listing.model} {listing.year_model}
        </div>
        <div className="cbi-card-price-block">
          <span className="cbi-card-price-label">Preço anunciado</span>
          <div className="cbi-card-price">
            <span className="cbi-card-currency">R$</span>
            <span>{formatBRL(Number(listing.price)).replace('R$', '').trim()}</span>
          </div>
        </div>
        {hasFipe && (
          <div className="cbi-card-fipe">
            FIPE {formatBRL(Number(listing.fipe_price))}
            {listing.fipe_reference_month ? ` · ${listing.fipe_reference_month}` : ''}
          </div>
        )}
        <div className="cbi-card-specs">
          <span><Gauge size={14} /> {listing.mileage.toLocaleString('pt-BR')} km</span>
          {transmission && <span><Cog size={14} /> {transmission}</span>}
          <span><MapPin size={14} /> {listing.city}</span>
        </div>
      </div>
    </Link>
  )
}
