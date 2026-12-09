'use client'

import { useMemo, useRef } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Gauge,
  MapPin,
  Settings2,
} from 'lucide-react'

import { formatBRL } from '@/data/cars'
import { publicListingPath, type ListingPublic } from '@/lib/marketplace'
import MarketplaceListingImage from '@/components/marketplace/MarketplaceListingImage'
import { heroFont } from './home-font'

type HomeTrucksCarouselProps = {
  listings: ListingPublic[]
}

const MAX_CARDS = 12

export default function HomeTrucksCarousel({ listings }: HomeTrucksCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null)

  const trucks = useMemo(() => {
    const withDate = (listing: ListingPublic) => {
      const timestamp = Date.parse(listing.published_at || listing.created_at || '')
      return Number.isFinite(timestamp) ? timestamp : 0
    }
    return [...listings]
      .sort((a, b) => withDate(b) - withDate(a))
      .slice(0, MAX_CARDS)
  }, [listings])

  if (trucks.length === 0) return null

  function scrollByCard(direction: 1 | -1) {
    const node = trackRef.current
    if (!node) return
    const firstCard = node.querySelector<HTMLElement>(':scope > *')
    const step = firstCard ? firstCard.offsetWidth + 28 : node.clientWidth
    node.scrollBy({ left: step * direction, behavior: 'smooth' })
  }

  return (
    <section id="home-trucks-carousel" className={`cb-section-pad ${heroFont.variable}`} aria-labelledby="home-trucks-carousel-title">
      <div className="cb-wrap">
        <div className="mb-10 flex items-center justify-between gap-4">
          <h2
            id="home-trucks-carousel-title"
            className="tracking-[-0.03em] text-[var(--cb-ink)] text-[clamp(28px,4vw,42px)] leading-[1.1]"
            style={{ fontFamily: 'var(--cb-head)', fontWeight: 700 }}
          >
            Últimos caminhões anunciados
          </h2>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => scrollByCard(-1)}
              aria-label="Ver caminhões anteriores"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--cb-line-strong)] bg-[var(--cb-surface)] text-[var(--cb-ink)] transition-colors hover:border-[var(--cb-charcoal)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cb-iris)] focus-visible:ring-offset-2"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => scrollByCard(1)}
              aria-label="Ver próximos caminhões"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--cb-line-strong)] bg-[var(--cb-surface)] text-[var(--cb-ink)] transition-colors hover:border-[var(--cb-charcoal)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cb-iris)] focus-visible:ring-offset-2"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div
          ref={trackRef}
          className="-mx-2 -my-8 flex snap-x snap-mandatory gap-7 overflow-x-auto px-2 py-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [scroll-padding-inline:8px]"
          role="group"
          aria-label="Últimos caminhões anunciados"
        >
          {trucks.map((listing) => {
            const version = listing.version?.trim()
            const hasDistinctVersion = Boolean(
              version && !listing.model.toLowerCase().includes(version.toLowerCase()),
            )

            return (
              <Link
                key={listing.id}
                href={publicListingPath(listing)}
                className="cb-listing-card focus-visible:ring-2 focus-visible:ring-[var(--cb-iris)] focus-visible:ring-offset-2"
                style={{ flex: '0 0 320px', scrollSnapAlign: 'start' }}
              >
                <div className="cb-listing-card-image">
                  <MarketplaceListingImage
                    brand={listing.brand}
                    model={listing.model}
                    year={listing.year_model}
                    imageUrls={listing.images?.map((img) => img.url) || []}
                    alt={`${listing.brand} ${listing.model} ${listing.year_model}`}
                    width={800}
                  />
                </div>
                <div className="cb-listing-card-body">
                  <div className="cb-listing-card-head">
                    <div className="cb-listing-card-title">
                      <span className="cb-listing-card-brand">{listing.brand}</span>
                      <span className="cb-listing-card-model">{listing.model}</span>
                    </div>
                    {hasDistinctVersion ? (
                      <span className="cb-listing-card-version">{version}</span>
                    ) : null}
                  </div>

                  <div className="cb-listing-card-specs" aria-label="Detalhes do veículo">
                    <div className="cb-listing-spec" aria-label={`Ano ${listing.year_model}`}>
                      <CalendarIcon size={13} />
                      <span className="cb-listing-spec-value">{listing.year_model}</span>
                    </div>
                    <div className="cb-listing-spec" aria-label="Quilometragem">
                      <Gauge size={13} />
                      <span className="cb-listing-spec-value">
                        {listing.mileage ? `${(listing.mileage / 1000).toFixed(listing.mileage % 1000 === 0 ? 0 : 1)}k km` : '—'}
                      </span>
                    </div>
                    {listing.transmission ? (
                      <div className="cb-listing-spec" aria-label={`Câmbio ${listing.transmission}`}>
                        <Settings2 size={13} />
                        <span className="cb-listing-spec-value">{listing.transmission}</span>
                      </div>
                    ) : null}
                  </div>

                  <div className="cb-listing-card-footer">
                    <strong className="cb-listing-card-price-main">{formatBRL(Number(listing.price))}</strong>
                    <span className="cb-listing-card-arrow" aria-hidden="true">
                      <ArrowRight size={14} />
                    </span>
                  </div>
                  {listing.city ? (
                    <span className="cb-listing-card-location">
                      <MapPin size={11} />
                      <span className="cb-listing-card-location-text">
                        {listing.city}{listing.state ? `, ${listing.state}` : ''}
                      </span>
                    </span>
                  ) : null}
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
