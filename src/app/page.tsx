import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, ShieldCheck } from 'lucide-react'

import { getLatestPublicListings, searchPublicListings } from '@/lib/marketplace-server'
import { getMonthlyRankings } from '@/lib/rankings-data'
import { cars, formatBRL } from '@/data/cars'
import MarketplaceListingImage from '@/components/marketplace/MarketplaceListingImage'
import { heroFont, editorialSerif } from '@/components/home/home-font'
import ListingTile from '@/components/home/editorial/ListingTile'
import EditorialPlate from '@/components/home/editorial/EditorialPlate'
import EditorialMotion from '@/components/home/editorial/EditorialMotion'
import { slugifyBrand } from '@/lib/brand-utils'
import { canonicalModelSlug } from '@/lib/vehicle-slug'
import './editorial-home.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Carbi | anunciar carros grátis, seminovos à venda e FIPE',
  description: 'Anuncie sem custo no plano gratuito, encontre seminovos à venda e consulte a FIPE quando ano e versão coincidirem.',
  keywords: ['anunciar carros grátis', 'seminovos à venda', 'carros à venda', 'anunciar carro', 'vender carro', 'comprar carro', 'tabela fipe'],
  alternates: { canonical: '/' },
  openGraph: {
    title: 'Carbi | anunciar carros grátis, seminovos à venda e FIPE',
    description: 'Anuncie sem custo no plano gratuito, encontre seminovos à venda e consulte a FIPE quando ano e versão coincidirem.',
    url: '/',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Carbi | anunciar carros grátis, seminovos à venda e FIPE',
    description: 'Anuncie sem custo no plano gratuito, encontre seminovos à venda e consulte a FIPE quando ano e versão coincidirem.',
  },
}

type Listing = Awaited<ReturnType<typeof getLatestPublicListings>>[number]

function isPeugeot2008Gt(listing: Listing) {
  const searchable = `${listing.brand} ${listing.model} ${listing.version ?? ''}`.toLowerCase()
  return searchable.includes('peugeot') && searchable.includes('2008') && /\bgt\b/.test(searchable)
}

function transmissionLabel(value: Listing['transmission']) {
  return Array.isArray(value) ? value.join(' / ') : value
}

const services = [
  { title: 'Preço comparado', copy: 'FIPE quando ano e versão batem, para saber se o pedido está justo.' },
  { title: 'Busca por placa', copy: 'Comece pelo carro real, sem preencher marca, modelo e ano na mão.' },
  { title: 'Chat interno', copy: 'Negocie dentro da Carbi, do primeiro contato ao test drive.' },
  { title: 'Carros e caminhões', copy: 'Do hatch ao cavalo mecânico, no mesmo lugar e sem taxa para anunciar.' },
]

export default async function HomePage() {
  let listings: Listing[] = []
  let featuredCandidates: Listing[] = []
  let fetchError = false

  const [latestResult, featuredResult, rankingResult] = await Promise.allSettled([
    getLatestPublicListings(),
    searchPublicListings('Peugeot 2008 GT'),
    getMonthlyRankings('setembro-2026', 'new'),
  ])

  if (latestResult.status === 'fulfilled') {
    listings = latestResult.value
  } else {
    fetchError = true
  }
  if (featuredResult.status === 'fulfilled') {
    featuredCandidates = featuredResult.value
  }
  const ranking = rankingResult.status === 'fulfilled' ? rankingResult.value.slice(0, 5) : []

  const carListings = listings.filter((listing) => listing.vehicle_type !== 'truck')
  const truckListings = listings.filter((listing) => listing.vehicle_type === 'truck')
  const heroListing = carListings.find(isPeugeot2008Gt) ?? carListings[0] ?? null
  const publishedPeugeot2008Gt = [...carListings, ...featuredCandidates].find(isPeugeot2008Gt)

  const featuredListing = publishedPeugeot2008Gt
    ? {
        brand: publishedPeugeot2008Gt.brand,
        model: publishedPeugeot2008Gt.model,
        version: publishedPeugeot2008Gt.version,
        year: publishedPeugeot2008Gt.year_model || publishedPeugeot2008Gt.year,
        price: publishedPeugeot2008Gt.price,
        fuel: publishedPeugeot2008Gt.fuel,
        transmission: transmissionLabel(publishedPeugeot2008Gt.transmission),
        horsepower: publishedPeugeot2008Gt.horsepower,
        href: `/anuncios/${publishedPeugeot2008Gt.slug}`,
        imageUrls: publishedPeugeot2008Gt.images?.map((image) => image.url) ?? [],
        imageAlt: `${publishedPeugeot2008Gt.brand} ${publishedPeugeot2008Gt.model} ${publishedPeugeot2008Gt.year_model}`,
      }
    : null

  const topBrands = [...new Set(listings.map((listing) => listing.brand))].slice(0, 8)

  const mapCar = (car: typeof cars[0]) => ({
    brand: car.brand,
    model: car.model,
    version: car.version,
    segment: car.segment,
    engineType: car.engineType,
    horsepower: car.horsepower,
    fuelEconomyCityGas: car.fuelEconomyCityGas,
    airbagsCount: car.airbagsCount,
    slug: car.slug,
    image: car.image,
    idealFor: car.idealFor,
    modelPath: `/${slugifyBrand(car.brand)}/${canonicalModelSlug(car.model)}`,
  })
  const comparisonCars = cars.filter((car) => car.isPopular).slice(0, 2).map(mapCar)

  return (
    <div className={`ed-page ${heroFont.variable} ${editorialSerif.variable}`} id="editorial-home">
      <EditorialMotion />

      {/* HERO */}
      <section className="ed-hero" aria-labelledby="ed-title">
        <div className="ed-hero-copy">
          <h1 id="ed-title">
            <span className="ed-h1-line">O carro certo,</span>{' '}
            <span className="ed-h1-line ed-h1-muted">sem o ruído do mercado.</span>
          </h1>
          <p className="ed-lead">
            Anúncio grátis, preço comparado à FIPE e busca por placa. Menos formulário,
            menos telefone exposto, mais clareza para decidir.
          </p>
          <div className="ed-actions">
            <Link href="/carros-a-venda" className="ed-btn">
              Explorar carros
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <Link href="/anunciar-carro" className="ed-link">
              Anunciar grátis
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>

        {heroListing ? (
          <div className="ed-hero-stack">
            <div className="ed-hero-card">
              <ListingTile listing={heroListing} priority />
            </div>
            <div className="ed-hero-chip">
              <span className="ed-dot" aria-hidden="true" />
              {fetchError ? 'Catálogo indisponível agora' : 'Atualizado agora'}
            </div>
          </div>
        ) : null}
      </section>

      {/* MARCAS */}
      {topBrands.length > 0 ? (
        <section className="ed-brands" data-reveal aria-label="Marcas com anúncios">
          <span className="ed-brands-label">Marcas no marketplace</span>
          <div className="ed-brands-list">
            {topBrands.map((brand) => (
              <Link key={brand} href={`/carros-a-venda?brand=${encodeURIComponent(brand)}`}>
                {brand}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* SERVIÇOS */}
      <section className="ed-services" data-reveal aria-label="O que a Carbi resolve">
        <div className="ed-meta"><span>(02)</span><span>O que a Carbi resolve</span></div>

        <div className="ed-services-head">
          <h2>Quatro coisas, bem feitas.</h2>
        </div>

        <ol className="ed-ways">
          {services.map(({ title, copy }, index) => (
            <li key={title}>
              <span className="ed-way-num">{String(index + 1).padStart(2, '0')}</span>
              <div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
              <ArrowUpRight size={18} aria-hidden="true" />
            </li>
          ))}
        </ol>
      </section>

      {/* DESTAQUE */}
      {featuredListing ? (
        <section className="ed-feature" data-reveal aria-labelledby="ed-feature-title">
          <div className="ed-feature-media">
            <MarketplaceListingImage
              brand={featuredListing.brand}
              model={featuredListing.model}
              year={featuredListing.year ?? undefined}
              imageUrls={featuredListing.imageUrls}
              alt={featuredListing.imageAlt}
              sizes="(max-width: 900px) 100vw, 62vw"
            />
            <span className="ed-feature-badge">Anúncio em destaque</span>
          </div>

          <div className="ed-feature-copy">
            <p className="ed-eyebrow">{featuredListing.brand}</p>
            <h2 id="ed-feature-title">{featuredListing.model}</h2>
            {featuredListing.version ? <p className="ed-feature-version">{featuredListing.version}</p> : null}
            <p className="ed-feature-price">{formatBRL(Number(featuredListing.price))}</p>
            <dl className="ed-feature-facts">
              <div><dt>Ano</dt><dd>{featuredListing.year}</dd></div>
              {featuredListing.fuel ? <div><dt>Combustível</dt><dd>{featuredListing.fuel}</dd></div> : null}
              {featuredListing.transmission ? <div><dt>Câmbio</dt><dd>{featuredListing.transmission}</dd></div> : null}
              {featuredListing.horsepower ? <div><dt>Potência</dt><dd>{featuredListing.horsepower} cv</dd></div> : null}
            </dl>
            <Link href={featuredListing.href} className="ed-btn ed-btn--accent">
              Ver anúncio
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : null}

      {/* LISTAGENS */}
      <section className="ed-listings" data-reveal aria-labelledby="ed-listings-title">
        <div className="ed-meta"><span>(03)</span><span>À venda agora</span></div>

        <header className="ed-section-head">
          <div>
            <h2 id="ed-listings-title">Carros que chegaram esta semana.</h2>
          </div>
          <Link href="/carros-a-venda" className="ed-link">
            Ver todos os carros
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </header>

        {carListings.length > 0 ? (
          <div className="ed-rail">
            {carListings.slice(0, 8).map((listing, index) => (
              <ListingTile key={listing.id} listing={listing} priority={index === 0} />
            ))}
          </div>
        ) : (
          <p className="ed-empty">
            {fetchError ? 'Não foi possível carregar os anúncios agora.' : 'Ainda não há anúncios de carros publicados.'}
          </p>
        )}
      </section>

      {/* CAMINHÕES */}
      {truckListings.length > 0 ? (
        <section className="ed-trucks" data-reveal aria-labelledby="ed-trucks-title">
          <div className="ed-meta"><span>(04)</span><span>Peso pesado</span></div>

          <header className="ed-section-head">
            <div>
              <h2 id="ed-trucks-title">Caminhões à venda.</h2>
            </div>
            <Link href="/caminhoes" className="ed-link">
              Ver todos os caminhões
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </header>
          <div className="ed-rail ed-rail--compact">
            {truckListings.slice(0, 4).map((listing) => (
              <ListingTile key={listing.id} listing={listing} />
            ))}
          </div>
        </section>
      ) : null}

      {/* PLACA */}
      <section className="ed-section" data-reveal id="pesquise-placa" aria-label="Consulta pela placa">
        <EditorialPlate />
      </section>

      {/* COMPARAÇÃO */}
      <section className="ed-compare" data-reveal aria-labelledby="ed-compare-title">
        <div className="ed-meta"><span>(06)</span><span>FIPE e ficha técnica</span></div>

        <div className="ed-compare-head">
          <div>
            <h2 id="ed-compare-title">Dois carros, os números lado a lado.</h2>
          </div>
          <Link href="/qual-carro" className="ed-link">
            Comparar outros modelos
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="ed-compare-grid">
          {comparisonCars.map((car) => (
            <article className="ed-compare-card" key={car.slug}>
              <div className="ed-compare-name">
                <span>{car.brand}</span>
                <h3>{car.model}</h3>
                <p>{car.version}</p>
              </div>
              <dl>
                <div><dt>Potência</dt><dd>{car.horsepower} cv</dd></div>
                <div><dt>Consumo cidade</dt><dd>{car.fuelEconomyCityGas} km/l</dd></div>
                <div><dt>Airbags</dt><dd>{car.airbagsCount}</dd></div>
              </dl>
              <Link href={car.modelPath} className="ed-link">
                Ver ficha
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* CHAT */}
      <section className="ed-chat" data-reveal aria-labelledby="ed-chat-title">
        <div className="ed-chat-copy">
          <p className="ed-eyebrow">Negociação direta</p>
          <h2 id="ed-chat-title">A conversa fica na Carbi, não no seu telefone.</h2>
          <p>
            Combine detalhes, fotos e test drive pelo chat interno. Seu número só aparece
            se você quiser.
          </p>
          <Link href="/anunciar-carro" className="ed-btn">
            Começar um anúncio
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>

        <div className="ed-chat-ui" aria-hidden="true">
          <div className="ed-chat-top">
            <span className="ed-chat-avatar" />
            <div>
              <strong>Peugeot 2008 GT</strong>
              <span>Chat interno · Carbi</span>
            </div>
            <span className="ed-dot" />
          </div>
          <div className="ed-bubble ed-bubble--them">Ainda está disponível?</div>
          <div className="ed-bubble ed-bubble--me">Está sim. Quer marcar um test drive?</div>
          <div className="ed-bubble ed-bubble--them">Pode ser sábado de manhã?</div>
          <div className="ed-chat-input">
            <span>Escreva uma mensagem</span>
            <span className="ed-chat-send"><ArrowRight size={14} /></span>
          </div>
        </div>
      </section>

      {/* RANKING */}
      {ranking.length > 0 ? (
        <section className="ed-ranking" data-reveal aria-labelledby="ed-ranking-title">
          <header className="ed-section-head">
            <div>
              <p className="ed-eyebrow">Setembro de 2026</p>
              <h2 id="ed-ranking-title">Os mais emplacados do Brasil.</h2>
            </div>
            <Link href="/carros-mais-vendidos-brasil/setembro-2026" className="ed-link">
              Ranking completo
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </header>
          <ol className="ed-ranking-list">
            {ranking.map((car) => (
              <li key={car.slug}>
                <span className="ed-rank-pos">{String(car.position).padStart(2, '0')}</span>
                <span className="ed-rank-name"><span>{car.brand}</span> {car.model}</span>
                <span className="ed-rank-units">{car.unitsSold.toLocaleString('pt-BR')} un.</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {/* CTA */}
      <section className="ed-cta" data-reveal>
        <p className="ed-eyebrow">Sem taxa para começar</p>
        <h2>O próximo carro começa com uma boa conversa.</h2>
        <div className="ed-actions">
          <Link href="/anunciar-carro" className="ed-btn ed-btn--accent">
            Anunciar meu carro
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
          <Link href="/carros-a-venda" className="ed-link ed-link--light">
            Encontrar um carro
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <span className="ed-cta-note">
          <ShieldCheck size={15} aria-hidden="true" />
          Placa privada, FIPE quando ano e versão batem
        </span>
      </section>
    </div>
  )
}
