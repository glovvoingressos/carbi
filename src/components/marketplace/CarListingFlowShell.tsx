import type { ReactNode } from 'react'
import Link from 'next/link'
import { ArrowLeft, ShieldTick } from 'iconsax-react'
import BlurText from '@/components/react-bits/BlurText'
import { AnimatedShinyText } from '@/components/magicui/animated-shiny-text'
import { IconsaxIcon } from '@/components/ui/iconsax-icon'
import '@/app/anunciar-carro/fluxo/flow-apple.css'
import '@/app/anunciar-carro/fluxo/car-flow.css'

type CarListingFlowShellProps = {
  children: ReactNode
  context?: string
  title?: string
  subtitle?: string
  backHref?: string
}

export default function CarListingFlowShell({
  children,
  context = 'Anunciar carro',
  title = 'Anuncie seu carro',
  subtitle = 'Preencha os detalhes e publique em poucos minutos.',
  backHref = '/carros-a-venda',
}: CarListingFlowShellProps) {
  return (
    <div className="lf-apple listing-flow-app car-flow">
      <header className="car-flow-head">
        <div className="car-flow-head-bar">
          <Link href={backHref} className="car-flow-back">
            <IconsaxIcon icon={ArrowLeft} size={16} aria-hidden="true" />
            <span>Voltar</span>
          </Link>
          <span className="car-flow-eyebrow">
            <span className="car-flow-live-dot" aria-hidden="true" />
            <AnimatedShinyText>{`${context.toLowerCase()} · anúncio grátis`}</AnimatedShinyText>
          </span>
          <span className="car-flow-trust">
            <IconsaxIcon icon={ShieldTick} size={14} aria-hidden="true" />
            seus dados protegidos
          </span>
        </div>

        <h1 className="car-flow-title">
          <BlurText
            as="span"
            className="car-flow-title-line"
            text={title}
            trigger="load"
            animateBy="words"
            delay={70}
            stepDuration={0.45}
            blur={7}
            distance={24}
          />
        </h1>

        <p className="car-flow-intro">{subtitle}</p>
      </header>

      <div className="car-flow-main">{children}</div>
    </div>
  )
}
