import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, BadgeCheck, Clock, Gauge, Megaphone, MessageCircle, ShieldCheck } from 'lucide-react'

import { getLatestPublicListings } from '@/lib/marketplace-server'
import { getMonthlyRankings } from '@/lib/rankings-data'
import { formatBRL } from '@/data/cars'
import MarketplaceListingImage from '@/components/marketplace/MarketplaceListingImage'
import { heroFont } from '@/components/home/home-font'
import EditorialNav from '@/components/home/editorial/EditorialNav'
import EditorialMotion from '@/components/home/editorial/EditorialMotion'
import EditorialPlate from '@/components/home/editorial/EditorialPlate'
import HeroImageZoom from '@/components/home/editorial/HeroImageZoom'
import PathsFocus from '@/components/home/editorial/PathsFocus'
import AdCard from '@/components/home/editorial/AdCard'
import InventoryGrid from '@/components/home/editorial/InventoryGrid'
import BlurText from '@/components/react-bits/BlurText'
import { TextScramble } from '@/components/core/text-scramble'
import Magnet from '@/components/react-bits/Magnet'
import { AnimatedShinyText } from '@/components/magicui/animated-shiny-text'
import './editorial-home.css'

// Vitrine pública: ISR curto entrega HTML do cache e regenera em segundo plano,
// então anúncios novos aparecem em até 1 minuto sem pagar o custo por visita.
export const revalidate = 60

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

const benefits = [
  {
    icon: Megaphone,
    title: 'Tráfego pago grátis',
    copy: 'Seu anúncio entra nas campanhas de tráfego pago da Carbi, sem custo por clique ou exposição.',
  },
  {
    icon: BadgeCheck,
    title: 'Publicar é grátis',
    copy: 'Plano gratuito com até 5 anúncios ativos e até 10 fotos por anúncio, com revisão antes de publicar.',
  },
  {
    icon: Gauge,
    title: 'FIPE no anúncio',
    copy: 'Preço comparado com a tabela FIPE quando ano e versão batem, exibido no próprio anúncio.',
  },
  {
    icon: MessageCircle,
    title: 'Chat na Carbi',
    copy: 'Negociação direta pelo chat interno, sem expor seu telefone e sem intermediário.',
  },
]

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
    <div className={`e-page editorial-mode ${heroFont.variable}`} id="editorial-home">
      <EditorialNav />
      <EditorialMotion />

      <div className="e-main">
        {/* HERO */}
        <section className="e-hero" aria-labelledby="e-title">
          <div className="e-hero-copy">
          <h1 id="e-title" className="e-display">
            <BlurText
              as="span"
              className="e-blur-line"
              text="Conectamos"
              trigger="load"
              animateBy="words"
              delay={80}
              stepDuration={0.5}
              blur={8}
              distance={30}
            />
            <BlurText
              as="span"
              className="e-blur-line"
              text="compradores"
              trigger="load"
              animateBy="words"
              delay={80}
              stepDuration={0.5}
              blur={8}
              distance={30}
            />
            <BlurText
              as="span"
              className="e-blur-line"
              text="e vendedores."
              trigger="load"
              animateBy="words"
              delay={80}
              stepDuration={0.5}
              blur={8}
              distance={30}
            />
          </h1>

          <TextScramble className="e-hero-lead">
            {'Carros usados com preço claro, FIPE na mesa e conversa direta entre quem compra e quem vende. Sem intermediário e sem expor seu telefone.'}
          </TextScramble>

          <div className="e-hero-row">
            <div className="e-hero-actions">
              <Magnet padding={40} magnetStrength={6} wrapperClassName="e-magnet">
                <Link href="/carros-a-venda" className="e-underline-link">
                  Ver carros
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </Magnet>
              <Link href="/anunciar-carro" className="e-btn e-btn--hero-cta">
                Anunciar grátis
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <span className="e-hero-note">
              <Clock size={13} aria-hidden="true" />
              <AnimatedShinyText>anúncio grátis por tempo limitado</AnimatedShinyText>
            </span>
          </div>
          </div>

          <HeroImageZoom
            src="/images/hero-editorial-range-rover.jpg"
            alt="Range Rover branco em estúdio claro"
          />
        </section>

        {/* VANTAGENS */}
        <section className="e-section" data-reveal aria-labelledby="e-benefits-title">
          <div className="e-meta"><span>(01)</span><span>vantagens</span></div>
          <div className="e-section-head">
            <h2 id="e-benefits-title" className="e-h2">Vantagens de anunciar na Carbi.</h2>
            <Link href="/anunciar-carro" className="e-link">
              Anunciar grátis
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <ul className="e-benefits">
            {benefits.map(({ icon: Icon, title, copy }, index) => (
              <li key={title} className="e-benefit">
                <span className="e-benefit-icon" aria-hidden="true">
                  <Icon size={22} strokeWidth={1.5} />
                </span>
                <span className="e-benefit-index">{String(index + 1).padStart(2, '0')}</span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* PLACA */}
        <section className="e-section" data-reveal aria-label="Faça seu anúncio">
          <div className="e-meta"><span>(02)</span><span>Faça seu anúncio</span></div>
          <EditorialPlate />
        </section>

        {/* DESTAQUE */}
        {heroListing ? (
          <section className="e-section" data-reveal aria-labelledby="e-featured-title">
            <div className="e-meta"><span>(03)</span><span>Em destaque</span></div>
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
                  width={1600}
                />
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
          <div className="e-meta"><span>(04)</span><span>À venda agora</span></div>
          <div className="e-section-head">
            <h2 id="e-inventory-title" className="e-h2">Anúncios à venda.</h2>
            <Link href="/carros-a-venda" className="e-link">
              Ver todos os anúncios
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {fetchError ? (
            <p className="e-empty">Não foi possível carregar os anúncios agora.</p>
          ) : listings.length === 0 ? (
            <p className="e-empty">Ainda não há anúncios publicados.</p>
          ) : (
            <InventoryGrid listings={listings} />
          )}
        </section>

        {/* CAMINHOS */}
        <section className="e-section" data-reveal aria-labelledby="e-paths-title">
          <div className="e-meta"><span>(05)</span><span>o jeito carbi</span></div>
          <h2 id="e-paths-title" className="e-h2">Três jeitos de começar.</h2>
          <PathsFocus />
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
          <h2>O próximo carro começa com uma boa conversa.</h2>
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
