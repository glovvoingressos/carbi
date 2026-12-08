import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, ArrowUpRight, ShieldCheck } from 'lucide-react'

import { getLatestPublicListings } from '@/lib/marketplace-server'
import { getMonthlyRankings } from '@/lib/rankings-data'
import { formatBRL } from '@/data/cars'
import MarketplaceListingImage from '@/components/marketplace/MarketplaceListingImage'
import { heroFont } from '@/components/home/home-font'
import EditorialNav from '@/components/home/editorial/EditorialNav'
import EditorialMotion from '@/components/home/editorial/EditorialMotion'
import EditorialPlate from '@/components/home/editorial/EditorialPlate'
import PathsFocus from '@/components/home/editorial/PathsFocus'
import AdCard from '@/components/home/editorial/AdCard'
import ScrambledText from '@/components/home/editorial/ScrambledText'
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

export default async function HomePage() {
  let listings: Listing[] = []
  let fetchError = false

  const [latestResult, rankingResult] = await Promise.allSettled([
    getLatestPublicListings(),
    getMonthlyRankings('setembro-2026', 'new'),
  ])

  if (latestResult.status === 'fulfilled') {
    listings = latestResult.value
  } else {
    fetchError = true
  }

  const ranking = rankingResult.status === 'fulfilled' ? rankingResult.value.slice(0, 5) : []
  const carListings = listings.filter((listing) => listing.vehicle_type !== 'truck')
  const truckListings = listings.filter((listing) => listing.vehicle_type === 'truck')
  const heroListing = [...carListings].sort((a, b) => Number(b.price) - Number(a.price))[0] ?? null

  const heroImageUrls = heroListing?.images?.map((image) => image.url) ?? []

  return (
    <div className={`e-page ${heroFont.variable}`} id="editorial-home">
      <EditorialNav />
      <EditorialMotion />

      <div className="e-main">
        {/* HERO */}
        <section className="e-hero" aria-labelledby="e-title">
          <div className="e-hero-visual">
            <Image
              src="/images/hero-editorial-range-rover.jpg"
              alt="Range Rover branco em fundo claro"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 46vw"
            />
            <span className="e-noise" aria-hidden="true" />
          </div>
          <div className="e-hero-copy">
            <span className="e-pill">Marketplace de seminovos</span>
            <h1 id="e-title">
              O carro certo, <span className="e-lime">sem a complicação</span> do mercado.
            </h1>
            <ScrambledText
              className="e-lead"
              radius={120}
              strength={1}
              trail={0.6}
              duration={1.2}
              speed={0.5}
              scrambleChars=".:"
              clickBurst
              intro
            >
              Anúncio grátis, preço comparado à FIPE e busca por placa. Menos formulário, menos telefone exposto, mais clareza para decidir.
            </ScrambledText>
            <div className="e-actions">
              <Link href="/carros-a-venda" className="e-btn e-btn--accent">
                Explorar carros
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <Link href="/anunciar-carro" className="e-link">
                Anunciar grátis
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

        </section>

        {/* PLACA */}
        <section className="e-section" data-reveal aria-label="Faça seu anúncio">
          <div className="e-meta"><span>(02)</span><span>Faça seu anúncio</span></div>
          <EditorialPlate />
        </section>

        {/* CAMINHOS */}
        <section className="e-section" data-reveal aria-labelledby="e-paths-title">
          <div className="e-meta"><span>(03)</span><span>O jeito Carbi</span></div>
          <h2 id="e-paths-title" className="e-h2">Menos intermediário. <span className="e-muted">Mais clareza.</span></h2>

          <div className="e-problem">
            <div className="e-problem-card e-problem-card--light">
              <span className="e-pill">O problema</span>
              <p>Anúncio espalhado, telefone exposto e preço sem referência.</p>
            </div>
            <div className="e-problem-card e-problem-card--solution">
              <span className="e-pill">A solução</span>
              <p>Anúncio grátis, referência FIPE e conversa dentro da Carbi.</p>
            </div>
          </div>

          <PathsFocus />

          {truckListings.length > 0 ? (
            <Link href="/caminhoes" className="e-inline-link">
              Também tem caminhões à venda
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : null}
        </section>

        {/* DESTAQUE */}
        {heroListing ? (
          <section className="e-section" data-reveal aria-labelledby="e-featured-title">
            <div className="e-meta"><span>(04)</span><span>Em destaque</span></div>
            <div className="e-section-head">
              <h2 id="e-featured-title" className="e-h2">O anúncio em destaque.</h2>
              <Link href="/carros-a-venda" className="e-link">
                Ver todos os anúncios
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

            <div className="e-featured">
              <div className="e-featured-media">
                <MarketplaceListingImage
                  brand={heroListing.brand}
                  model={heroListing.model}
                  year={heroListing.year_model}
                  imageUrls={heroImageUrls}
                  alt={`${heroListing.brand} ${heroListing.model} ${heroListing.year_model}`}
                  sizes="(max-width: 900px) 100vw, 62vw"
                  
                />
                <span className="e-featured-badge">Destaque</span>
              </div>

              <div className="e-featured-copy">
                <span className="e-featured-brand">{heroListing.brand}</span>
                <h3>{heroListing.model}</h3>
                {heroListing.version ? <p>{heroListing.version}</p> : null}
                <dl>
                  <div><dt>Ano</dt><dd>{heroListing.year_model}</dd></div>
                  {heroListing.mileage ? (
                    <div><dt>Km</dt><dd>{(heroListing.mileage / 1000).toFixed(heroListing.mileage % 1000 === 0 ? 0 : 1)} mil</dd></div>
                  ) : null}
                  {heroListing.transmission ? (
                    <div><dt>Câmbio</dt><dd>{Array.isArray(heroListing.transmission) ? heroListing.transmission.join(' / ') : heroListing.transmission}</dd></div>
                  ) : null}
                  {heroListing.city ? <div><dt>Cidade</dt><dd>{heroListing.city}{heroListing.state ? `, ${heroListing.state}` : ''}</dd></div> : null}
                </dl>
                <div className="e-featured-foot">
                  <strong>{formatBRL(Number(heroListing.price))}</strong>
                  <Link href={`/anuncios/${heroListing.slug}`} className="e-btn">
                    Ver anúncio
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {/* INVENTÁRIO */}
        <section className="e-section" data-reveal aria-labelledby="e-inventory-title">
          <div className="e-meta"><span>(05)</span><span>À venda agora</span></div>
          <div className="e-section-head">
            <h2 id="e-inventory-title" className="e-h2">Anúncios à venda.</h2>
            <Link href="/carros-a-venda" className="e-link">
              Ver todos os anúncios
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className="e-chips" aria-label="Filtrar anúncios">
            <Link href="/carros-a-venda" className="e-chip is-active">Todos</Link>
            <Link href="/carros/suv" className="e-chip">SUVs</Link>
            <Link href="/carros/automaticos" className="e-chip">Automáticos</Link>
            <Link href="/caminhoes" className="e-chip">Caminhões</Link>
          </div>

          {fetchError ? (
            <p className="e-empty">Não foi possível carregar os anúncios agora.</p>
          ) : listings.length === 0 ? (
            <p className="e-empty">Ainda não há anúncios publicados.</p>
          ) : (
            <>
              <div className="e-ad-grid">
                {listings.slice(0, 16).map((listing) => (
                  <AdCard key={listing.id} listing={listing} />
                ))}
              </div>
              <p className="e-inventory-note">
                Mostrando {Math.min(16, listings.length)} de {listings.length} anúncios.
              </p>
            </>
          )}
        </section>

        {/* CAMINHÕES */}
        {truckListings.length > 0 ? (
          <section className="e-section e-trucks-band" data-reveal aria-labelledby="e-trucks-title">
            <div className="e-meta"><span>(06)</span><span>Peso pesado</span></div>
            <div className="e-section-head">
              <h2 id="e-trucks-title" className="e-h2">Caminhões à venda.</h2>
              <Link href="/caminhoes" className="e-link">
                Ver todos os caminhões
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="e-ad-grid">
              {truckListings.slice(0, 8).map((listing) => (
                <AdCard key={listing.id} listing={listing} />
              ))}
            </div>
          </section>
        ) : null}

        {/* CHAT */}
        <section className="e-section e-chat" data-reveal aria-labelledby="e-chat-title">
          <div className="e-meta"><span>(07)</span><span>Negociação</span></div>
          <div className="e-chat-grid">
            <div>
              <h2 id="e-chat-title" className="e-h2">
                A conversa fica na Carbi, <span className="e-muted">não no seu telefone.</span>
              </h2>
              <p className="e-chat-copy">
                Combine detalhes, fotos e test drive pelo chat interno. Seu número só aparece
                se você quiser.
              </p>
              <Link href="/anunciar-carro" className="e-btn">
                Começar um anúncio
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>

            <div className="e-chat-ui" aria-hidden="true">
              <div className="e-chat-top">
                <span className="e-avatar" />
                <div><strong>Peugeot 2008 GT</strong><small>Chat interno · Carbi</small></div>
                <span className="e-dot" />
              </div>
              <div className="e-bubble e-bubble--them">Ainda está disponível?</div>
              <div className="e-bubble e-bubble--me">Está sim. Quer marcar um test drive?</div>
              <div className="e-bubble e-bubble--them">Pode ser sábado de manhã?</div>
              <div className="e-chat-input"><span>Escreva uma mensagem</span><span className="e-chat-send"><ArrowRight size={14} /></span></div>
            </div>
          </div>
        </section>

        {/* RANKING */}
        {ranking.length > 0 ? (
          <section className="e-section" data-reveal aria-labelledby="e-ranking-title">
            <div className="e-meta"><span>(08)</span><span>Setembro de 2026</span></div>
            <div className="e-section-head">
              <h2 id="e-ranking-title" className="e-h2">Os mais emplacados.</h2>
              <Link href="/carros-mais-vendidos-brasil/setembro-2026" className="e-link">
                Ranking completo
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <ol className="e-ranking">
              {ranking.map((car) => (
                <li key={car.slug}>
                  <span className="e-rank-pos">{String(car.position).padStart(2, '0')}</span>
                  <span className="e-rank-name"><span>{car.brand}</span> {car.model}</span>
                  <span className="e-rank-units">{car.unitsSold.toLocaleString('pt-BR')} un.</span>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {/* CTA */}
        <section className="e-cta" data-reveal>
          <span className="e-pill">Comece agora</span>
          <h2>O próximo carro <span className="e-lime">começa com uma boa conversa.</span></h2>
          <div className="e-actions">
            <Link href="/anunciar-carro" className="e-btn e-btn--accent">
              Anunciar meu carro
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <Link href="/carros-a-venda" className="e-link">
              Encontrar um carro
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <span className="e-cta-note">
            <ShieldCheck size={15} aria-hidden="true" />
            Placa privada, FIPE quando ano e versão batem
          </span>
        </section>
      </div>
    </div>
  )
}
