'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Heart, TrendingUp, Gauge, Calendar, MapPin, ArrowUpRight } from 'lucide-react'
import { ListingPublic, publicListingPath } from '@/lib/marketplace'
import { formatBRL } from '@/data/cars'
import MarketplaceListingImage from './MarketplaceListingImage'

export default function ListingCard({ listing, priority = false, index = 0 }: { listing: ListingPublic; priority?: boolean; index?: number }) {
  const [favorited, setFavorited] = useState(false)

  const hasFipe = Number(listing.fipe_price) > 0
  const fipe = hasFipe ? Math.round((1 - Number(listing.price) / Number(listing.fipe_price)) * 100) : null
  const isBelowFipe = fipe !== null && fipe <= -3
  const imageUrls = listing.images?.map((img) => img.url) || []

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
            <TrendingUp size={10} />
            {Math.abs(fipe!)}% abaixo FIPE
          </span>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            setFavorited((f) => !f)
          }}
          className={`cbi-card-fav${favorited ? ' on' : ''}`}
          aria-label="Favoritar"
        >
          <Heart size={16} className={favorited ? 'fill-current' : ''} />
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
        <div className="mt-2 text-[10px] text-[#737373]">Preço anunciado</div>
        <div className="flex items-baseline gap-1">
          <span className="text-[12px] font-semibold text-[#52607A]">R$</span>
          <div className="cbi-card-price">{formatBRL(Number(listing.price)).replace('R$', '').trim()}</div>
        </div>
        {hasFipe && <div className="mt-1 text-[10px] text-[#737373]">FIPE · {listing.fipe_reference_month || 'referência não informada'}</div>}
        <div className="cbi-card-specs">
          <span><Gauge size={12} /> {listing.mileage.toLocaleString('pt-BR')} km</span>
          <span><Calendar size={12} /> {listing.year_model}</span>
          <span><MapPin size={12} /> {listing.city}</span>
        </div>
      </div>
    </Link>
  )
}
