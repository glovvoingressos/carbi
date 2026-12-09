import type { Metadata } from 'next'
import { existsSync } from 'node:fs'
import path from 'node:path'
import Image from 'next/image'
import Link from 'next/link'
import {
  Add,
  ArrowRight,
  Box,
  Clock,
  Message,
  RouteSquare,
  Ruler,
  ShieldTick,
  TrendUp,
  Truck,
  TruckFast,
  Verify,
} from 'iconsax-react'
import { BreadcrumbSchema, FAQSchema } from '@/components/seo/JSONLD'
import AdCard from '@/components/home/editorial/AdCard'
import EditorialMotion from '@/components/home/editorial/EditorialMotion'
import EditorialNav from '@/components/home/editorial/EditorialNav'
import BlurText from '@/components/react-bits/BlurText'
import Magnet from '@/components/react-bits/Magnet'
import { TextScramble } from '@/components/core/text-scramble'
import { IconsaxIcon } from '@/components/ui/iconsax-icon'
import { AnimatedShinyText } from '@/components/magicui/animated-shiny-text'
import { fetchPublicTruckListingsPage } from '@/lib/marketplace-server'
import {
  TRUCK_BRANDS,
  TRUCK_CATEGORIES,
  TRUCK_FAQ,
  TRUCK_QUICK_LINKS,
  serializeJsonLd,
  truckBrandSlug,
  truckBrowseJsonLd,
} from '@/lib/truck-seo'
import '../editorial-home.css'
import './truck-editorial.css'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.carbi.com.br'

// A vitrine precisa refletir anúncios recém-publicados. Sem isso a página é
// pré-renderizada no build e só muda no próximo deploy.
export const dynamic = 'force-dynamic'

// Foto da hero: entra sozinha quando existir public/images/caminhao-hero.jpg
const hasHeroPhoto = existsSync(path.join(process.cwd(), 'public', 'images', 'caminhao-hero.jpg'))

export const metadata: Metadata = {
  title: 'Caminhões à venda: truck, bitruck, cavalo mecânico e toco',
  description:
    'Caminhões usados e seminovos com ficha técnica completa: eixos, PBT, capacidade de carga e comparação com a tabela FIPE quando houver referência disponível. Anuncie grátis na Carbi.',
  keywords: ['caminhões à venda', 'caminhão usado', 'cavalo mecânico', 'bitruck', 'truck', 'toco', 'comprar caminhão'],
  alternates: { canonical: '/caminhoes' },
  openGraph: {
    title: 'Caminhões à venda: truck, bitruck, cavalo mecânico e toco | Carbi',
    description: 'Caminhões usados e seminovos com ficha técnica completa e comparação FIPE quando houver referência disponível.',
    url: '/caminhoes',
    type: 'website',
  },
}

const CATEGORY_ICONS = {
  truck: Truck,
  bitruck: TruckFast,
  'cavalo-mecanico': RouteSquare,
  toco: Box,
}

const ADVANTAGES = [
  {
    icon: Ruler,
    title: 'Ficha técnica completa',
    text: 'Eixos, PBT, CMT, capacidade de carga e carroceria em cada anúncio.',
  },
  {
    icon: TrendUp,
    title: 'Referência FIPE quando disponível',
    text: 'Quando houver referência FIPE, compare o preço pedido com a tabela antes de negociar.',
  },
  {
    icon: Message,
    title: 'Chat interno',
    text: 'Negocie pelo chat da Carbi sem expor seu telefone.',
  },
  {
    icon: Verify,
    title: 'Anúncio grátis',
    text: 'Publique seu caminhão dentro dos limites do plano gratuito e converse pelo chat interno.',
  },
]

const CATEGORY_COPY: Record<string, string> = {
  truck: 'Dois eixos e carroceria fixa. Para carga urbana e rodoviária.',
  bitruck: 'Três eixos. Mais capacidade de carga que o truck.',
  'cavalo-mecanico': 'Trator de semirreboque para cargas pesadas e longas distâncias.',
  toco: 'Dois eixos e menor porte. A entrada para cargas leves.',
}

export default async function TruckHomePage() {
  const featured = await fetchPublicTruckListingsPage({ sort: 'recent', page: 1, pageSize: 8 })
  const total = featured.total

  const browseJsonLd = truckBrowseJsonLd({
    name: 'Caminhões à venda',
    description: 'Caminhões usados e seminovos com ficha técnica completa e comparação FIPE quando houver referência disponível.',
    url: `${SITE_URL}/caminhoes`,
    items: [
      ...TRUCK_CATEGORIES.map((category) => ({ name: category.name, url: `${SITE_URL}/caminhoes/${category.slug}` })),
      ...TRUCK_BRANDS.map((brand) => ({ name: `Caminhões ${brand}`, url: `${SITE_URL}/caminhoes/marca-${truckBrandSlug(brand)}` })),
    ],
  })

  const quickLinks = [
    ...TRUCK_QUICK_LINKS,
    { href: '/caminhoes/categorias', label: 'Todas as categorias' },
    { href: '/caminhoes/marcas', label: 'Todas as marcas' },
    { href: '/vender-caminhao', label: 'Vender caminhão' },
  ]

  return (
    <div className="editorial-mode" id="editorial-trucks">
      <EditorialNav
        announceHref="/caminhoes/anunciar"
        announceLabel="Anunciar caminhão"
        searchHref="/caminhoes/buscar"
        searchLabel="Buscar caminhões"
      />
      <EditorialMotion rootId="editorial-trucks" />

      <BreadcrumbSchema items={[{ name: 'Home', url: '/' }, { name: 'Caminhões à venda', url: '/caminhoes' }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(browseJsonLd) }} />

      <div className="e-main">
        {/* HERO */}
        <section className="e-hero" aria-labelledby="tk-title">
          <div className="e-hero-copy">
          <h1 id="tk-title" className="e-display">
            <BlurText
              as="span"
              className="e-blur-line"
              text="Do toco ao bitruck."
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
              text="Sem letra miúda."
              trigger="load"
              animateBy="words"
              delay={80}
              stepDuration={0.5}
              blur={8}
              distance={30}
            />
          </h1>

          <TextScramble className="e-hero-lead">
            {'Caminhões usados e seminovos com ficha técnica completa: eixos, PBT, capacidade de carga e referência FIPE quando houver correspondência.'}
          </TextScramble>

          <div className="e-hero-row">
            <div className="e-hero-actions">
              <Magnet padding={40} magnetStrength={6} wrapperClassName="e-magnet">
                <Link href="/caminhoes/buscar" className="e-underline-link">
                  Ver caminhões
                  <IconsaxIcon icon={ArrowRight} size={16} aria-hidden="true" />
                </Link>
              </Magnet>
              <Link href="/caminhoes/anunciar" className="e-underline-link e-underline-link--muted">
                Anunciar caminhão
                <IconsaxIcon icon={ArrowRight} size={16} aria-hidden="true" />
              </Link>
            </div>
            <span className="e-hero-note">
              <IconsaxIcon icon={Clock} size={13} aria-hidden="true" />
              <AnimatedShinyText>anúncio grátis por tempo limitado</AnimatedShinyText>
            </span>
          </div>
          </div>

          <div className={hasHeroPhoto ? 'e-hero-image tkx-hero-image' : 'e-hero-image tkx-hero-image tkx-hero-image--empty'}>
            {hasHeroPhoto ? (
              <Image
                src="/images/caminhao-hero.jpg"
                alt="Caminhão Scania em rodovia"
                fill
                priority
                sizes="(max-width: 1400px) 100vw, 1400px"
              />
            ) : null}
          </div>
        </section>

        {/* ANUNCIE */}
        <section className="e-section" data-reveal aria-labelledby="tk-announce-title">
          <div className="e-meta"><span>(02)</span><span>anuncie seu caminhão</span></div>
          <div className="tkx-announce">
            <div className="tkx-announce-copy">
              <h2 id="tk-announce-title" className="e-h2">
                Seu caminhão no ar <span className="e-muted">em poucos minutos.</span>
              </h2>
              <p>
                Informe a placa, complete a ficha técnica e publique as fotos. O anúncio já nasce
                com os dados do veículo e a referência FIPE quando ela existe.
              </p>
              <Link href="/caminhoes/anunciar" className="e-btn tkx-announce-btn">
                Anunciar meu caminhão
                <IconsaxIcon icon={ArrowRight} size={17} aria-hidden="true" />
              </Link>
            </div>

            <ol className="tkx-announce-list">
              <li><span>01</span> Placa puxa marca, modelo e ano.</li>
              <li><span>02</span> Ficha técnica com eixos, PBT e carga.</li>
              <li><span>03</span> Fotos, revisão e publicação grátis.</li>
            </ol>
          </div>
        </section>

        {/* ANÚNCIOS */}
        <section className="e-section" data-reveal aria-labelledby="tk-listings-title">
          <div className="e-meta">
            <span>{total > 0 ? `${total} caminhões à venda` : 'à venda agora'}</span>
          </div>
          <div className="e-section-head">
            <h2 id="tk-listings-title" className="e-h2">Caminhões anunciados agora.</h2>
            <Link href="/caminhoes/buscar" className="e-link">
              Ver todos os caminhões
              <IconsaxIcon icon={ArrowRight} size={16} aria-hidden="true" />
            </Link>
          </div>

          {featured.items.length > 0 ? (
            <div className="e-ad-grid">
              {featured.items.map((listing) => (
                <AdCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <div className="tkx-empty">
              <strong>Ainda não há caminhões anunciados.</strong>
              <p>Publique o seu em poucos minutos — é grátis e o anúncio aparece aqui.</p>
              <Link href="/caminhoes/anunciar" className="e-btn">
                Anunciar meu caminhão
                <IconsaxIcon icon={ArrowRight} size={18} aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>

        {/* TIPOS */}
        <section className="e-section" data-reveal aria-labelledby="tk-paths-title">
          <div className="e-meta"><span>(04)</span><span>por tipo de caminhão</span></div>
          <h2 id="tk-paths-title" className="e-h2">Escolha pelo tipo.</h2>

          <div className="tkx-paths">
            {TRUCK_CATEGORIES.map((category, index) => (
              <Link key={category.slug} href={`/caminhoes/${category.slug}`} className="tkx-path">
                <span className="tkx-path-top">
                  <span className="tkx-path-icon" aria-hidden="true">
                    {(() => {
                      const Icon = CATEGORY_ICONS[category.slug as keyof typeof CATEGORY_ICONS] ?? Truck
                      return <IconsaxIcon icon={Icon} size={20} />
                    })()}
                  </span>
                  <span className="tkx-path-index">{String(index + 1).padStart(2, '0')}</span>
                </span>
                <h3>{category.name}</h3>
                <p>{CATEGORY_COPY[category.slug]}</p>
                <IconsaxIcon icon={ArrowRight} size={18} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        {/* VANTAGENS */}
        <section className="e-section" data-reveal aria-labelledby="tk-why-title">
          <div className="e-meta"><span>(05)</span><span>por que carbi</span></div>
          <h2 id="tk-why-title" className="e-h2">O que muda na Carbi.</h2>

          <div className="tkx-advantages">
            {ADVANTAGES.map((advantage, index) => (
              <div key={advantage.title} className="tkx-advantage">
                <span className="tkx-advantage-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="tkx-advantage-icon" aria-hidden="true">
                  <IconsaxIcon icon={advantage.icon} size={18} />
                </span>
                <h3>{advantage.title}</h3>
                <p>{advantage.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ATALHOS */}
        <section className="e-section" data-reveal aria-labelledby="tk-links-title">
          <div className="e-meta"><span>atalhos</span></div>
          <h2 id="tk-links-title" className="tkx-links-title">Navegue por categoria, preço ou estado.</h2>
          <nav className="tkx-links" aria-label="Páginas de caminhões">
            {quickLinks.map((link) => (
              <Link key={link.href} href={link.href} className="tkx-link">
                {link.label}
                <IconsaxIcon icon={ArrowRight} size={14} aria-hidden="true" />
              </Link>
            ))}
          </nav>
        </section>

        {/* FAQ */}
        <FAQSchema items={TRUCK_FAQ} />
        <section className="e-section" data-reveal aria-labelledby="tk-faq-title">
          <div className="e-meta"><span>(07)</span><span>dúvidas frequentes</span></div>
          <h2 id="tk-faq-title" className="e-h2">O que perguntam antes de comprar.</h2>

          <div className="tkx-faq">
            {TRUCK_FAQ.map((item) => (
              <details key={item.q}>
                <summary>
                  {item.q}
                  <IconsaxIcon icon={Add} size={16} aria-hidden="true" />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <p className="tkx-editorial-note">
          Responsabilidade editorial: Carbi. Os dados do anúncio são informados pelo vendedor;
          confira documentos, configuração e condição do caminhão antes de negociar.
        </p>

        {/* CTA */}
        <section className="e-cta" data-reveal>
          <span className="e-pill">Comece agora</span>
          <h2>O próximo caminhão começa com uma boa conversa.</h2>
          <div className="e-actions">
            <Link href="/caminhoes/anunciar" className="e-btn e-btn--accent">
              Anunciar meu caminhão
              <IconsaxIcon icon={ArrowRight} size={17} aria-hidden="true" />
            </Link>
            <Link href="/caminhoes/buscar" className="e-link">
              Encontrar um caminhão
              <IconsaxIcon icon={ArrowRight} size={16} aria-hidden="true" />
            </Link>
          </div>
          <span className="e-cta-note">
            <IconsaxIcon icon={ShieldTick} size={15} aria-hidden="true" />
            Publicação gratuita dentro do plano, chat interno e edição depois
          </span>
        </section>
      </div>
    </div>
  )
}
