import Link from 'next/link'

import MarketplaceListingImage from '@/components/marketplace/MarketplaceListingImage'
import { formatBRL } from '@/data/cars'
import { publicListingPath, type ListingPublic } from '@/lib/marketplace'

export default function AdCard({ listing }: { listing: ListingPublic }) {
  const imageUrls = listing.images?.map((image) => image.url) ?? []
  const mileage = listing.mileage
    ? `${(listing.mileage / 1000).toFixed(listing.mileage % 1000 === 0 ? 0 : 1)} mil km`
    : null
  const fipe = typeof listing.fipe_difference_percent === 'number'
    ? Math.round(listing.fipe_difference_percent)
    : null

  return (
    <Link href={publicListingPath(listing)} className="e-ad">
      <div className="e-ad-media">
        <MarketplaceListingImage
          brand={listing.brand}
          model={listing.model}
          year={listing.year_model}
          imageUrls={imageUrls}
          alt={`${listing.brand} ${listing.model} ${listing.year_model}`}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        />
        <span className={`e-ad-badge ${fipe !== null && fipe <= 0 ? 'e-ad-badge--good' : ''}`}>
          {fipe !== null && fipe <= 0 ? `${Math.abs(fipe)}% abaixo da FIPE` : listing.year_model}
        </span>
      </div>
      <div className="e-ad-body">
        <span className="e-ad-brand">{listing.brand}</span>
        <h3>{listing.model}</h3>
        <p className="e-ad-meta">
          {listing.year_model}
          {mileage ? ` · ${mileage}` : ''}
        </p>
        <div className="e-ad-foot">
          <strong>{formatBRL(Number(listing.price))}</strong>
          {fipe !== null ? (
            <span className={fipe <= 0 ? 'is-good' : 'is-bad'}>
              {Math.abs(fipe)}% {fipe <= 0 ? 'abaixo' : 'acima'} da FIPE
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  )
}
