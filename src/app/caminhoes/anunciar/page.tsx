import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ShieldTick } from 'iconsax-react'
import TruckListingForm from '@/components/trucks/TruckListingForm'
import { heroFont } from '@/components/home/home-font'
import BlurText from '@/components/react-bits/BlurText'
import { AnimatedShinyText } from '@/components/magicui/animated-shiny-text'
import { IconsaxIcon } from '@/components/ui/iconsax-icon'
import './truck-flow.css'

export const metadata: Metadata = {
  title: 'Anunciar caminhão grátis',
  description: 'Publique seu caminhão grátis na Carbi: ficha técnica completa, fotos e chat interno.',
  robots: { index: false, follow: false },
}

export default function TruckAnnouncePage() {
  return (
    <div className={`listing-flow-app truck-flow ${heroFont.variable}`}>
      <header className="truck-flow-head">
        <div className="truck-flow-head-bar">
          <Link href="/caminhoes" className="truck-flow-back">
            <IconsaxIcon icon={ArrowLeft} size={16} aria-hidden="true" />
            <span>Voltar</span>
          </Link>
          <span className="truck-flow-eyebrow">
            <span className="truck-flow-live-dot" aria-hidden="true" />
            <AnimatedShinyText>caminhões · anúncio grátis</AnimatedShinyText>
          </span>
          <span className="truck-flow-trust">
            <IconsaxIcon icon={ShieldTick} size={14} aria-hidden="true" />
            seus dados protegidos
          </span>
        </div>

        <h1 className="truck-flow-title">
          <BlurText
            as="span"
            className="truck-flow-title-line"
            text="Anuncie seu"
            trigger="load"
            animateBy="words"
            delay={70}
            stepDuration={0.45}
            blur={7}
            distance={24}
          />
          <BlurText
            as="span"
            className="truck-flow-title-line"
            text="caminhão."
            trigger="load"
            animateBy="words"
            delay={70}
            stepDuration={0.45}
            blur={7}
            distance={24}
          />
        </h1>

        <p className="truck-flow-intro">
          Consulte a placa, complete a ficha técnica, adicione fotos e publique gratuitamente.
          Seu progresso fica salvo neste navegador.
        </p>
      </header>

      <main className="truck-flow-main">
        <TruckListingForm />
      </main>
    </div>
  )
}
