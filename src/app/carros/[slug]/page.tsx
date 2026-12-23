import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import MarketplaceClient from '@/components/marketplace/MarketplaceClient'
import { BreadcrumbSchema, FAQSchema } from '@/components/seo/JSONLD'
import { fetchPublicListingsPage, getFilterOptions, ListingSort, ListingsPageInput } from '@/lib/marketplace-server'
import { ALLOWED_SORTS, MAJOR_CITIES, MARKETPLACE_SEO_SLUGS, resolveSeoPreset } from '@/lib/marketplace-seo'
import { formatBRL } from '@/data/cars'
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
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const preset = resolveSeoPreset(slug)
  if (!preset) {
    return {
      title: 'Carros à venda',
      description: 'Explore anúncios ativos com filtros inteligentes e dados reais.',
    }
  }

  const canonicalUrl = `${SITE_URL}/carros/${preset.slug}`

  return {
    title: preset.title,
    description: preset.description,
    keywords: ['carros à venda', 'seminovos à venda', 'carros usados', preset.h1.toLowerCase()],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: preset.title,
      description: preset.description,
      url: canonicalUrl,
      type: 'website',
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
  const filterOptions = await getFilterOptions()

  const visiblePrices = listings.items.map((item) => item.price).filter((price) => price > 0)
  const priceSummary = visiblePrices.length > 0
    ? { min: Math.min(...visiblePrices), max: Math.max(...visiblePrices), avg: visiblePrices.reduce((sum, price) => sum + price, 0) / visiblePrices.length }
    : null
  const topBrands = Array.from(new Set(listings.items.map((item) => item.brand).filter(Boolean))).slice(0, 8)
  const faqItems = [
    {
      q: `Quantos anúncios de ${preset.h1.toLowerCase()} há na Carbi?`,
      a: listings.total > 0
        ? `Há ${listings.total} anúncio(s) ativo(s) para esta busca no momento, com fotos reais e comparação FIPE quando disponível.`
        : `No momento não há anúncios ativos para esta busca. Novos veículos são publicados continuamente e esta página é atualizada automaticamente.`,
    },
    {
      q: 'Como funciona a compra na Carbi?',
      a: 'Você conversa com o anunciante pelo chat interno da plataforma, sem exposição do contato pessoal, e pode negociar propostas dentro do próprio anúncio.',
    },
    {
      q: 'Como anunciar meu carro grátis?',
      a: 'Use a página "Anunciar grátis": o cadastro leva minutos, você adiciona fotos e dados do veículo e seu anúncio passa a aparecer nas buscas da Carbi.',
    },
  ]

  return (
    <main className="fingen-shell">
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

        <FAQSchema items={faqItems} />
        <section style={{ marginTop: '48px', display: 'grid', gap: '24px' }}>
          <div className="fingen-card-white">
            <h2 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '12px' }}>
              {preset.h1}: o que você encontra aqui
            </h2>
            <p style={{ fontSize: '15px', color: 'var(--color-text-secondary)', lineHeight: 1.7, marginBottom: '12px' }}>
              {preset.intro}{' '}
              {listings.total > 0
                ? `São ${listings.total} anúncio(s) ativo(s) nesta busca${priceSummary ? `, com valores hoje entre ${formatBRL(priceSummary.min)} e ${formatBRL(priceSummary.max)} (média de ${formatBRL(priceSummary.avg)})` : ''}.`
                : 'No momento não há anúncios ativos exatamente neste critério, mas novos veículos entram todos os dias — vale voltar em breve ou explorar buscas relacionadas abaixo.'}
            </p>
            {topBrands.length > 0 && (
              <p style={{ fontSize: '15px', color: 'var(--color-text-secondary)', lineHeight: 1.7 }}>
                Marcas com anúncios nesta busca: {topBrands.join(', ')}.
              </p>
            )}
          </div>

          <div className="fingen-card-white">
            <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '12px' }}>Buscas relacionadas</h2>
            <p style={{ fontSize: '14px', lineHeight: 2 }}>
              <Link href="/carros-a-venda" style={{ fontWeight: 600, textDecoration: 'underline' }}>Todos os carros à venda</Link>
              {' · '}
              <Link href="/marcas" style={{ fontWeight: 600, textDecoration: 'underline' }}>Todas as marcas</Link>
              {' · '}
              {MAJOR_CITIES.slice(0, 8).map((city) => (
                <span key={city.slug}>
                  <Link href={`/carros/cidade-${city.slug}`} style={{ fontWeight: 600, textDecoration: 'underline' }}>
                    Carros em {city.name}
                  </Link>
                  {' · '}
                </span>
              ))}
              <Link href="/anunciar-carro" style={{ fontWeight: 600, textDecoration: 'underline' }}>Anunciar meu carro grátis</Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
