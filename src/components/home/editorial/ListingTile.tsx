import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

import MarketplaceListingImage from '@/components/marketplace/MarketplaceListingImage'
import { formatBRL } from '@/data/cars'
import { publicListingPath, type ListingPublic } from '@/lib/marketplace'

type ListingTileProps = {
  listing: ListingPublic
  size?: 'default' | 'wide'
  priority?: boolean
}

export default function ListingTile({ listing, size = 'default', priority = false }: ListingTileProps) {
  const imageUrls = listing.images?.map((image) => image.url) ?? []
  const version = listing.version?.trim()
  const fipe = typeof listing.fipe_difference_percent === 'number'
    ? Math.round(listing.fipe_difference_percent)
    : null
  const mileage = listing.mileage
    ? `${(listing.mileage / 1000).toFixed(listing.mileage % 1000 === 0 ? 0 : 1)} mil km`
    : null

  return (
    <Link
      href={publicListingPath(listing)}
      className={`ed-tile ${size === 'wide' ? 'ed-tile--wide' : ''}`}
    >
      <div className="ed-tile-media">
        <MarketplaceListingImage
          brand={listing.brand}
          model={listing.model}
          year={listing.year_model}
          imageUrls={imageUrls}
          alt={`${listing.brand} ${listing.model} ${listing.year_model}`}
          priority={priority}
          sizes={size === 'wide' ? '(max-width: 760px) 100vw, 48vw' : '(max-width: 760px) 82vw, 30vw'}
        />
        <span className="ed-tile-arrow" aria-hidden="true">
          <ArrowUpRight size={16} />
        </span>
      </div>

      <div className="ed-tile-body">
        <span className="ed-tile-brand">{listing.brand}</span>
        <h3 className="ed-tile-model">{listing.model}</h3>
        {version ? <p className="ed-tile-version">{version}</p> : null}
        <p className="ed-tile-meta">
          {listing.year_model}
          {mileage ? ` · ${mileage}` : ''}
          {listing.transmission ? ` · ${listing.transmission}` : ''}
        </p>
        <div className="ed-tile-foot">
          <strong className="ed-tile-price">{formatBRL(Number(listing.price))}</strong>
          {fipe !== null ? (
            <span className={`ed-tile-fipe ${fipe <= 0 ? 'is-good' : 'is-bad'}`}>
              {Math.abs(fipe)}% {fipe <= 0 ? 'abaixo' : 'acima'} da FIPE
            </span>
          ) : null}
        </div>
        {listing.city ? (
          <span className="ed-tile-city">
            {listing.city}{listing.state ? `, ${listing.state}` : ''}
          </span>
        ) : null}
      </div>
    </Link>
  )
}
