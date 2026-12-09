import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import MarketplaceClient from '@/components/marketplace/MarketplaceClient'
import { BreadcrumbSchema } from '@/components/seo/JSONLD'
import { fetchPublicListingsPage, getFilterOptions, ListingSort, ListingsPageInput } from '@/lib/marketplace-server'
import { ALLOWED_SORTS, MARKETPLACE_SEO_SLUGS, MIN_INDEXABLE_INVENTORY, resolveSeoPreset } from '@/lib/marketplace-seo'
import { getAllCars } from '@/lib/data-fetcher'
import { slugifyBrand } from '@/lib/brand-utils'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.carbi.com.br'

export async function generateStaticParams() {
  try {
    const staticPresets = MARKETPLACE_SEO_SLUGS.map((slug) => ({ slug }))
    
    // Adiciona marcas dinâmicas do catálogo
    const cars = await getAllCars()
    const uniqueBrands = Array.from(new Set(cars.map((car) => slugifyBrand(car.brand)))).filter(Boolean)
    const brandPresets = uniqueBrands.map((brand) => ({ slug: `marca-${brand}` }))
    
    return [...staticPresets, ...brandPresets]
  } catch (error) {
    console.error('Erro ao gerar static params para carros/[slug]:', error)
    return MARKETPLACE_SEO_SLUGS.map((slug) => ({ slug }))
  }
}

export const dynamicParams = true

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<Metadata> {
  const { slug } = await params
  const sp = await searchParams
  const preset = resolveSeoPreset(slug)
  if (!preset) notFound()

  const canonicalUrl = `${SITE_URL}/carros/${preset.slug}`
  const hasParameters = Object.values(sp).some((value) =>
    Array.isArray(value) ? value.some(Boolean) : typeof value === 'string' && value.trim().length > 0,
  )
  const hasInventory = !hasParameters && (await fetchPublicListingsPage({
    ...preset.listingQuery,
    vehicle_type: 'car',
    page: 1,
    pageSize: 1,
  })).total >= MIN_INDEXABLE_INVENTORY

  return {
    title: preset.title,
    description: preset.description,
    keywords: ['carros à venda', 'seminovos à venda', 'carros usados', preset.h1.toLowerCase()],
    alternates: {
      canonical: canonicalUrl,
    },
    robots: { index: hasInventory, follow: true },
    openGraph: {
      title: preset.title,
      description: preset.description,
      url: canonicalUrl,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: preset.title,
      description: preset.description,
    },
  }
}

function readValue(searchParams: Record<string, string | string[] | undefined>, key: string): string | undefined {
  const value = searchParams[key]
  if (Array.isArray(value)) return value[0]
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function readValues(searchParams: Record<string, string | string[] | undefined>, key: string): string[] {
  const value = searchParams[key]
  if (Array.isArray(value)) return value.map((item) => item.trim()).filter(Boolean)
  if (typeof value === 'string' && value.trim()) return [value.trim()]
  return []
}

function readNumber(searchParams: Record<string, string | string[] | undefined>, key: string): number | undefined {
  const value = readValue(searchParams, key)
  if (!value) return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

function parseListingInput(
  searchParams: Record<string, string | string[] | undefined>,
  presetQuery: ListingsPageInput,
): ListingsPageInput {
  const sort = readValue(searchParams, 'ordem')
  const page = readNumber(searchParams, 'pagina') || readNumber(searchParams, 'page')
  const vehicleType = readValues(searchParams, 'vehicle_type')
  const brand = readValues(searchParams, 'brand')
  const model = readValues(searchParams, 'model')
  const city = readValues(searchParams, 'city')
  const bodyType = readValues(searchParams, 'body_type')
  const transmission = readValues(searchParams, 'transmission')
  const fuel = readValues(searchParams, 'fuel')
  const color = readValues(searchParams, 'color')
  const optionalItems = readValues(searchParams, 'optional')

  const input: ListingsPageInput = {
    ...presetQuery,
    vehicle_type: 'car',
    q: readValue(searchParams, 'q') || presetQuery.q,
    ...(vehicleType.length > 0 ? { vehicle_type: vehicleType } : {}),
    ...(brand.length > 0 ? { brand } : {}),
    ...(model.length > 0 ? { model } : {}),
    ...(city.length > 0 ? { city } : {}),
    state: readValue(searchParams, 'state'),
    ...(bodyType.length > 0 ? { bodyType } : {}),
    ...(transmission.length > 0 ? { transmission } : {}),
    ...(fuel.length > 0 ? { fuel } : {}),
    ...(color.length > 0 ? { color } : {}),
    priceMin: readNumber(searchParams, 'price_min'),
    priceMax: readNumber(searchParams, 'price_max'),
    yearMin: readNumber(searchParams, 'year_min'),
    yearMax: readNumber(searchParams, 'year_max'),
    mileageMin: readNumber(searchParams, 'mileage_min'),
    mileageMax: readNumber(searchParams, 'mileage_max'),
    ...(optionalItems.length > 0 ? { optionalItems } : {}),
    sort: ALLOWED_SORTS.includes(sort as ListingSort)
      ? (sort as ListingSort)
      : presetQuery.sort || 'recent',
    page: page || 1,
    pageSize: 24,
  }

  return input
}

export default async function CarrosSeoPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { slug } = await params
  const preset = resolveSeoPreset(slug)
  if (!preset) notFound()

  const sp = await searchParams
  const queryInput = parseListingInput(sp, preset.listingQuery)
  const listings = await fetchPublicListingsPage(queryInput)
  if (preset.slug.startsWith('cidade-') && listings.total < MIN_INDEXABLE_INVENTORY) notFound()
  const filterOptions = await getFilterOptions()

  return (
    <main className="fingen-shell ec-page">
      <BreadcrumbSchema
        items={[
          { name: 'Home', url: '/' },
          { name: 'Carros à venda', url: '/carros-a-venda' },
          { name: preset.h1, url: `/carros/${preset.slug}` },
        ]}
      />

      <div className="fingen-shell-content">
        <div className="fingen-shell-hero">
          <div className="fingen-breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <Link href="/carros-a-venda">Carros à venda</Link>
            <span>/</span>
            <span>{preset.h1}</span>
          </div>
          <h1 className="text-balance">{preset.h1}</h1>
          <p>{preset.intro}</p>
        </div>

        <MarketplaceClient
          initialListings={listings.items}
          initialTotal={listings.total}
          initialPage={listings.page}
          initialTotalPages={Math.max(1, Math.ceil(listings.total / listings.pageSize))}
          defaultFilters={preset.listingQuery}
          filterOptions={filterOptions}
        />
      </div>
    </main>
  )
}
