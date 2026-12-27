import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { BreadcrumbSchema } from '@/components/seo/JSONLD'
import ListingCard from '@/components/marketplace/ListingCard'
import { fetchPublicListingsPage } from '@/lib/marketplace-server'
import { normalizeBrandKey, pickPreferredBrandName, slugifyBrand } from '@/lib/brand-utils'
import { getAllCars, groupCarsByModel } from '@/lib/data-fetcher'
import { formatBRL } from '@/data/cars'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.carbi.com.br'

export async function generateStaticParams() {
  try {
    const cars = await getAllCars()
    const uniqueBrands = Array.from(new Set(cars.map((car) => slugifyBrand(car.brand)))).filter(Boolean)
    return uniqueBrands.map((brand) => ({ brand }))
  } catch (error) {
    console.error('Erro ao gerar static params para marcas:', error)
    return []
  }
}

export const dynamicParams = true

export async function generateMetadata({ params }: { params: Promise<{ brand: string }> }): Promise<Metadata> {
  const resolved = await params
  const brandName = resolved.brand.replace(/-/g, ' ')
  const titleBrand = brandName.replace(/\b\w/g, (match) => match.toUpperCase())
  const canonicalUrl = `${SITE_URL}/marcas/${resolved.brand}`

  return {
    title: `Carros ${titleBrand} à venda`,
    description: `Veja carros ${titleBrand} à venda com anúncios reais, fotos quadradas, comparação FIPE e negociação via chat interno.`,
    keywords: [`carros ${titleBrand}`, `${titleBrand} à venda`, 'carros à venda', 'seminovos à venda'],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `Carros ${titleBrand} à venda`,
      description: `Veja carros ${titleBrand} à venda com anúncios reais, fotos quadradas, comparação FIPE e negociação via chat interno.`,
      type: 'website',
      url: canonicalUrl,
    },
  }
}

export default async function BrandPage({ params }: { params: Promise<{ brand: string }> }) {
  const resolved = await params
  const brandSlug = resolved.brand
  const normalizedBrand = normalizeBrandKey(brandSlug.replace(/-/g, ' '))
  const { items } = await fetchPublicListingsPage({
    brand: `%${brandSlug.replace(/-/g, ' ')}%`,
    page: 1,
    pageSize: 48,
    sort: 'recent',
  })

  const brandListings = items.filter((listing) => normalizeBrandKey(listing.brand) === normalizedBrand)
  const realBrandName = brandListings.reduce(
    (name, listing) => pickPreferredBrandName(name, listing.brand),
    brandListings[0]?.brand || brandSlug.replace(/-/g, ' '),
  )

  if (brandListings.length === 0) {
    const brandCars = (await getAllCars().catch(() => [])).filter((car) => slugifyBrand(car.brand) === brandSlug)
    const brandModels = groupCarsByModel(brandCars)
    const displayBrand = brandModels[0]?.representative.brand || brandSlug.replace(/-/g, ' ')

    return (
      <div className="fingen-shell ec-page">
        <div className="fingen-shell-content" style={{ paddingTop: '40px' }}>
          <h1 className="text-balance">Carros {displayBrand} à venda</h1>
          <p style={{ fontSize: '15px', color: 'var(--color-text-secondary)', lineHeight: 1.7, marginBottom: '24px' }}>
            No momento não há anúncios ativos de {displayBrand} na Carbi, mas a marca tem {brandModels.length} modelo{brandModels.length !== 1 ? 's' : ''} no catálogo brasileiro. Veja preços de referência e versões de cada modelo abaixo — e seja o primeiro a anunciar um {displayBrand}.
          </p>
          {brandModels.length > 0 ? (
            <div className="fingen-grid-3" style={{ marginBottom: '32px' }}>
              {brandModels.map(({ modelSlug, representative }) => (
                <div className="fingen-card-white" key={modelSlug}>
                  <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '8px' }}>
                    <Link href={`/${brandSlug}/${modelSlug}`} style={{ textDecoration: 'underline' }}>
                      {displayBrand} {representative.model}
                    </Link>
                  </h2>
                  <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
                    {representative.version} · {representative.year} · a partir de {formatBRL(representative.priceBrl)}
                  </p>
                </div>
              ))}
            </div>
          ) : null}
          <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
            Tem um {displayBrand} para vender?{' '}
            <Link href="/anunciar-carro" style={{ fontWeight: 600, textDecoration: 'underline' }}>Anuncie grátis na Carbi</Link>
            {' '}e apareça para quem busca esta marca. Ou{' '}
            <Link href="/carros-a-venda" style={{ fontWeight: 600, textDecoration: 'underline' }}>veja todos os carros à venda</Link>
            {' '}·{' '}
            <Link href="/marcas" style={{ fontWeight: 600, textDecoration: 'underline' }}>Ver todas as marcas</Link>
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="fingen-shell ec-page">
      <div className="fingen-shell-content">
        <BreadcrumbSchema items={[
          { name: 'Home', url: '/' },
          { name: 'Marcas', url: '/marcas' },
          { name: realBrandName, url: `/marcas/${brandSlug}` },
        ]} />
        <div className="fingen-breadcrumb" style={{ paddingTop: '24px' }}>
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/marcas">Marcas</Link>
          <span>/</span>
          <span>{realBrandName}</span>
        </div>

        <div className="fingen-shell-hero">
          <h1 className="text-balance">{realBrandName}</h1>
          <p>
            {brandListings.length} anúncio{brandListings.length !== 1 ? 's' : ''} ativo{brandListings.length !== 1 ? 's' : ''} desta marca
          </p>
        </div>

        <div className="fingen-grid-3">
          {brandListings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>

        <div className="fingen-card-white" style={{ marginTop: '32px' }}>
          <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
            Esses resultados vêm diretamente dos anúncios ativos da plataforma. Se quiser uma lista mais ampla, use a busca ou a página geral de carros à venda.
          </p>
        </div>
      </div>
    </div>
  )
}
