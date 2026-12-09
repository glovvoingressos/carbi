import { notFound, redirect } from 'next/navigation'
import { Metadata } from 'next'
import Link from 'next/link'
import { TrendingDown, TrendingUp, Calendar, MessageCircle } from 'lucide-react'
import { formatBRL } from '@/data/cars'
import { getFipeComparison, parseFipePriceToNumber } from '@/lib/marketplace'
import { getFipePrice } from '@/lib/fipe-api'
import { getListingVehicleId, getPublicListingBySlug, getRelatedListings, getSellerInfo } from '@/lib/marketplace-server'
import { getVehicleEnrichmentForPublic } from '@/lib/vehicle-enrichment-server'
import VehicleDetailView from '@/components/marketplace/VehicleDetailView'
import { BreadcrumbSchema, VehicleSchema } from '@/components/seo/JSONLD'
import { heroFont } from '@/components/home/home-font'

// Cada anúncio vira uma página ISR: primeira visita renderiza, as seguintes
// saem do cache e a atualização chega em até 2 minutos.
export const revalidate = 120

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const listing = await getPublicListingBySlug(slug)

  if (!listing) {
    return { title: 'Anúncio não encontrado' }
  }

  const listingName = [listing.brand, listing.model, listing.version, listing.year_model]
    .filter(Boolean)
    .join(' ')
  const price = formatBRL(Number(listing.price))
  const listingTitle = `${listingName} por ${price} em ${listing.city}`
  // O template do layout já adiciona "| Carbi"; OG/Twitter não passam por ele.
  const listingSocialTitle = `${listingTitle} | Carbi`
  const listingDescription = truncateDescription(
    `${listingName} por ${price} em ${listing.city}/${listing.state}. Veja preço, ${listing.mileage.toLocaleString('pt-BR')} km, ${listing.transmission}, ${listing.fuel} e comparação com a FIPE quando disponível na Carbi.`,
  )
  const imageUrl = listing.images?.[0]?.url

  return {
    title: listingTitle,
    description: listingDescription,
    keywords: [
      'comprar carro',
      `preço FIPE ${listing.brand} ${listing.model}`,
      `${listing.brand} ${listing.model} ${listing.year_model}`,
      `carro em ${listing.city}`,
    ],
    alternates: {
      canonical: `/anuncios/${listing.slug}`,
    },
    openGraph: {
      title: listingSocialTitle,
      description: listingDescription,
      url: `/anuncios/${listing.slug}`,
      type: 'website',
      ...(imageUrl ? { images: [{ url: imageUrl, alt: listingName }] } : {}),
    },
    twitter: {
      card: imageUrl ? 'summary_large_image' : 'summary',
      title: listingSocialTitle,
      description: listingDescription,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
  }
}

function truncateDescription(value: string, maxLength = 160): string {
  if (value.length <= maxLength) return value
  return `${value.slice(0, maxLength - 1).trimEnd()}…`
}

export default async function ListingDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const listing = await getPublicListingBySlug(slug)
  if (!listing) notFound()

  // Caminhões têm página própria, com breadcrumb e dados estruturados corretos.
  if (listing.vehicle_type === 'truck') redirect(`/caminhoes/anuncio/${listing.slug}`)

  // Independentes entre si: disparam juntas em vez de somar latências.
  const vehicleIdPromise = listing.vehicle_id
    ? Promise.resolve(listing.vehicle_id)
    : getListingVehicleId(listing.id)

  // A listagem já chega com a FIPE hidratada quando não havia preço salvo.
  // Nesse caso não vale repetir a cadeia de consultas da FIPE.
  const storedFipe = typeof listing.fipe_price === 'number' && listing.fipe_price > 0
  const fipePromise = storedFipe
    ? Promise.resolve(null)
    : getFipePrice(listing.brand, listing.model, listing.year_model, listing.version || undefined)

  const [related, currentFipeResult, sellerInfo, listingVehicleId] = await Promise.all([
    getRelatedListings({
      brand: listing.brand,
      model: listing.model,
      yearModel: listing.year_model,
      excludeId: listing.id,
      limit: 6,
    }),
    fipePromise,
    getSellerInfo(listing.user_id),
    vehicleIdPromise,
  ])

  const currentFipePrice = storedFipe
    ? Number(listing.fipe_price)
    : currentFipeResult?.price
      ? parseFipePriceToNumber(currentFipeResult.price) || null
      : null
  const comparison = getFipeComparison(Number(listing.price), currentFipePrice)
  const enrichmentData = listingVehicleId ? await getVehicleEnrichmentForPublic(listingVehicleId) : null
  const enrichment = enrichmentData?.enrichment || null

  return (
    <main className={`fingen-shell vehicle-detail-page ${heroFont.variable}`}>
      <div className="fingen-shell-content">
        <VehicleSchema vehicle={listing} />
        <BreadcrumbSchema
          items={[
            { name: 'Home', url: '/' },
            { name: 'Carros à venda', url: '/carros-a-venda' },
            { name: listing.brand, url: '/marcas' },
            { name: listing.model, url: `/anuncios/${listing.slug}` },
          ]}
        />
        <nav className="fingen-breadcrumb" style={{ paddingTop: '24px' }} aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/carros-a-venda">Carros à venda</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{listing.brand} {listing.model}</span>
        </nav>

        <VehicleDetailView
          listing={listing}
          sellerInfo={sellerInfo}
          relatedListings={related}
          enrichment={enrichment || undefined}
          comparison={comparison}
          currentFipePrice={currentFipePrice}
          currentFipeReferenceMonth={currentFipeResult?.referenceMonth || listing.fipe_reference_month || null}
        />
      </div>
    </main>
  )
}
