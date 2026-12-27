'use client'

import { motion } from 'motion/react'
import Link from 'next/link'
import { ArrowRight } from 'iconsax-react'

import { IconsaxIcon } from '@/components/ui/iconsax-icon'
import { BenefitGrid, SEOSection, FAQSection, SEOCallToAction } from './SEOContentSection'

interface SEOPageClientProps {
  data: any
  ctaHref: string
}

export default function SEOPageClient({ data, ctaHref }: SEOPageClientProps) {
  return (
    <div className="fingen-shell ec-page">
      <section className="ec-seo-hero">
        <div className="fingen-shell-content">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="ec-seo-breadcrumb">
              <Link href="/">home</Link>
              <span>/</span>
              <span>{data.h1}</span>
            </div>
            <h1>{data.h1}</h1>
            <p>{data.subtitle}</p>
            <div className="ec-seo-actions">
              <Link href={ctaHref} className="ec-seo-btn">
                {data.ctaButtonText || 'Começar agora'}
                <IconsaxIcon icon={ArrowRight} size={16} aria-hidden="true" />
              </Link>
              <a href="#detalhes" className="ec-seo-link">
                saber mais
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      <div id="detalhes">
        <BenefitGrid items={data.benefits} />

        {data.sections.map((section: any, idx: number) => (
          <SEOSection
            key={idx}
            badge={section.badge}
            title={section.title}
            subtitle={section.subtitle}
            reversed={idx % 2 !== 0}
          >
            <p>{section.content}</p>
          </SEOSection>
        ))}

        <section className="ec-section">
          <div className="ec-section-inner">
            <p className="ec-editorial-note">
              Responsabilidade editorial: Carbi. Confirme dados, documentos, preço pedido e condições
              diretamente com o vendedor antes de negociar.
            </p>
          </div>
        </section>

        <SEOCallToAction
          title={data.bottomCtaTitle || 'Pronto para negociar seu veículo?'}
          description={data.bottomCtaDescription || 'Crie seu anúncio com os dados do veículo e converse com interessados pelo chat interno.'}
          buttonText={data.bottomCtaButtonText || 'Começar hoje'}
          buttonHref={ctaHref}
        />

        <FAQSection items={data.faqs} />
      </div>
    </div>
  )
}
