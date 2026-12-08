import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, ShieldCheck } from 'lucide-react'

import { getLatestPublicListings } from '@/lib/marketplace-server'
import { getMonthlyRankings } from '@/lib/rankings-data'
import { formatBRL } from '@/data/cars'
import MarketplaceListingImage from '@/components/marketplace/MarketplaceListingImage'
import { heroFont } from '@/components/home/home-font'
import EditorialNav from '@/components/home/editorial/EditorialNav'
import EditorialMotion from '@/components/home/editorial/EditorialMotion'
import EditorialPlate from '@/components/home/editorial/EditorialPlate'
import InventoryPreview from '@/components/home/editorial/InventoryPreview'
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
  const cities = new Set(listings.map((listing) => listing.city).filter(Boolean)).size
  const brands = new Set(listings.map((listing) => listing.brand).filter(Boolean)).size

  const heroImageUrls = heroListing?.images?.map((image) => image.url) ?? []

  return (
    <div className={`e-page ${heroFont.variable}`} id="editorial-home">
      <EditorialNav />
      <EditorialMotion />

      <main className="e-main">
        {/* HERO */}
        <section className="e-hero" aria-labelledby="e-title">
          <div className="e-hero-copy">
            <h1 id="e-title">
              <span>O carro certo,</span>{' '}
              <span className="e-muted">sem a complicação do mercado.</span>
            </h1>
            <p className="e-lead">
              Anúncio grátis, preço comparado à FIPE e busca por placa. Menos formulário,
              menos telefone exposto, mais clareza para decidir.
            </p>
            <div className="e-actions">
              <Link href="/carros-a-venda" className="e-btn">
                Explorar carros
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <Link href="/anunciar-carro" className="e-link">
                Anunciar grátis
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          {heroListing ? (
            <div className="e-mock">
              <div className="e-browser">
                <div className="e-browser-bar" aria-hidden="true">
                  <span /><span /><span />
                  <em>carbi.com.br</em>
                </div>
                <div className="e-browser-grid">
                  <div className="e-browser-media">
                    <MarketplaceListingImage
                      brand={heroListing.brand}
                      model={heroListing.model}
                      year={heroListing.year_model}
                      imageUrls={heroImageUrls}
                      alt={`${heroListing.brand} ${heroListing.model} ${heroListing.year_model}`}
                      sizes="(max-width: 900px) 100vw, 52vw"
                      priority
                    />
                  </div>
                  <div className="e-browser-copy">
                    <span className="e-browser-brand">{heroListing.brand}</span>
                    <h2>{heroListing.model}</h2>
                    {heroListing.version ? <p>{heroListing.version}</p> : null}
                    <dl>
                      <div><dt>Ano</dt><dd>{heroListing.year_model}</dd></div>
                      {heroListing.mileage ? (
                        <div><dt>Km</dt><dd>{(heroListing.mileage / 1000).toFixed(heroListing.mileage % 1000 === 0 ? 0 : 1)} mil</dd></div>
                      ) : null}
                      {heroListing.transmission ? <div><dt>Câmbio</dt><dd>{Array.isArray(heroListing.transmission) ? heroListing.transmission.join(' / ') : heroListing.transmission}</dd></div> : null}
                    </dl>
                    <div className="e-browser-foot">
                      <strong className="e-browser-price">{formatBRL(Number(heroListing.price))}</strong>
                      <Link href={`/anuncios/${heroListing.slug}`} className="e-browser-cta">
                        Ver anúncio
                        <ArrowUpRight size={15} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              <div className="e-float e-float--plate">
                <span className="e-dot" aria-hidden="true" />
                <div><strong>Consulta pela placa</strong><small>ABC1D23</small></div>
              </div>
              <div className="e-float e-float--chat">
                <span className="e-dot" aria-hidden="true" />
                <div><strong>Chat interno</strong><small>Sem expor seu telefone</small></div>
              </div>
            </div>
          ) : null}
        </section>

        {/* CAMINHOS */}
        <section className="e-section" data-reveal aria-labelledby="e-paths-title">
          <div className="e-meta"><span>(02)</span><span>Três caminhos</span></div>
          <h2 id="e-paths-title" className="e-h2">Um marketplace, <span className="e-muted">três jeitos de entrar.</span></h2>

          <div className="e-paths">
            <article className="e-path e-path--dark">
              <span className="e-path-label">01 — Para comprar</span>
              <h3>Quero encontrar um carro.</h3>
              <p>Compare ano, versão e preço, e fale direto com quem vende.</p>
              <Link href="/carros-a-venda" className="e-btn e-btn--accent">
                Explorar carros
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </article>

            <article className="e-path">
              <span className="e-path-label">02 — Para vender</span>
              <h3>Quero vender o meu.</h3>
              <p>Anúncio grátis, até 10 fotos e a placa preservada.</p>
              <Link href="/anunciar-carro" className="e-btn">
                Anunciar grátis
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </article>

            <article className="e-path e-path--soft">
              <span className="e-path-label">03 — Para conferir</span>
              <h3>Quero checar a FIPE.</h3>
              <p>Veja a referência de preço quando ano e versão batem.</p>
              <Link href="/qual-carro" className="e-btn">
                Comparar preços
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </article>
          </div>

          {truckListings.length > 0 ? (
            <Link href="/caminhoes" className="e-inline-link">
              Também tem caminhões à venda
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : null}
        </section>

        {/* NÚMEROS */}
        <section className="e-section e-why" data-reveal aria-labelledby="e-why-title">
          <div className="e-meta"><span>(03)</span><span>Por que Carbi</span></div>
          <div className="e-why-grid">
            <h2 id="e-why-title" className="e-h2">
              Preço claro, <span className="e-muted">conversa dentro da plataforma.</span>
            </h2>
            <p>
              A Carbi mostra o que dá para saber antes de perguntar: referência FIPE,
              dados do veículo e um chat que não expõe seu número.
            </p>
          </div>

          <dl className="e-numbers">
            <div><dd>{listings.length}</dd><dt>anúncios ativos</dt></div>
            <div><dd>{cities}</dd><dt>cidades</dt></div>
            <div><dd>{brands}</dd><dt>marcas</dt></div>
          </dl>
        </section>

        {/* INVENTÁRIO */}
        <section className="e-section" data-reveal aria-labelledby="e-inventory-title">
          <div className="e-meta"><span>(04)</span><span>À venda agora</span></div>
          <div className="e-section-head">
            <h2 id="e-inventory-title" className="e-h2">Anúncios que chegaram esta semana.</h2>
            <Link href="/carros-a-venda" className="e-link">
              Ver todos os carros
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {fetchError ? (
            <p className="e-empty">Não foi possível carregar os anúncios agora.</p>
          ) : (
            <>
              <InventoryPreview listings={listings.slice(0, 12)} />
              <p className="e-inventory-note">
                Mostrando {Math.min(12, listings.length)} de {listings.length} anúncios.
              </p>
            </>
          )}
        </section>

        {/* PLACA */}
        <section className="e-section" data-reveal aria-labelledby="e-plate-title">
          <div className="e-meta"><span>(05)</span><span>Consulta pela placa</span></div>
          <div id="e-plate-title">
            <EditorialPlate />
          </div>
        </section>

        {/* CHAT */}
        <section className="e-section e-chat" data-reveal aria-labelledby="e-chat-title">
          <div className="e-meta"><span>(06)</span><span>Negociação</span></div>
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
            <div className="e-meta"><span>(07)</span><span>Setembro de 2026</span></div>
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
          <h2>O próximo carro <span className="e-muted">começa com uma boa conversa.</span></h2>
          <div className="e-actions">
            <Link href="/anunciar-carro" className="e-btn e-btn--accent">
              Anunciar meu carro
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <Link href="/carros-a-venda" className="e-link e-link--light">
              Encontrar um carro
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <span className="e-cta-note">
            <ShieldCheck size={15} aria-hidden="true" />
            Placa privada, FIPE quando ano e versão batem
          </span>
        </section>
      </main>
    </div>
  )
}
