import Image from 'next/image'
import Link from 'next/link'
import { ArrowDown, ArrowRight, BadgeCheck, Camera, ClipboardCheck } from 'lucide-react'
import { heroFont } from '@/components/home/home-font'
import PlateBannerLookup from '@/components/marketplace/PlateBannerLookup'
import BlurText from '@/components/react-bits/BlurText'
import { AnimatedShinyText } from '@/components/magicui/animated-shiny-text'
import './announcement-landing.css'

const benefits = [
  {
    title: 'Grátis',
    description: 'plano padrão, até 5 anúncios ativos por conta',
    icon: BadgeCheck,
  },
  {
    title: 'Até 10 fotos',
    description: 'para mostrar os detalhes',
    icon: Camera,
  },
  {
    title: 'Você revisa',
    description: 'antes de enviar',
    icon: ClipboardCheck,
  },
]

const steps = [
  {
    number: '01',
    title: 'Comece pela placa',
    description: 'Consulte os dados disponíveis do veículo para iniciar seu anúncio.',
  },
  {
    number: '02',
    title: 'Conte os detalhes',
    description: 'Complete as informações do carro, adicione fotos e informe como falar com você.',
  },
  {
    number: '03',
    title: 'Revise e envie',
    description: 'Confira o anúncio com calma antes de enviar para publicação.',
  },
]

const questions = [
  {
    question: 'Anunciar meu carro tem algum custo?',
    answer: 'A publicação padrão faz parte do plano gratuito, sem prazo promocional definido na oferta atual. O limite é de até 5 anúncios ativos por conta; recursos Pro têm cobrança separada.',
  },
  {
    question: 'Quantas fotos posso adicionar?',
    answer: 'Você pode adicionar até 10 imagens. É necessário incluir ao menos uma foto para publicar.',
  },
  {
    question: 'Preciso entrar na minha conta antes de pesquisar a placa?',
    answer: 'Não. Você pode pesquisar a placa e preencher o anúncio sem entrar. Só pedimos sua conta na última etapa, antes de publicar.',
  },
]

export default function AnnouncementLanding() {
  return (
    <div className={`announce-page ${heroFont.variable}`}>
      <div className="announce-page__frame">
        <section className="announce-hero" aria-labelledby="announce-title">
          <div className="announce-hero__copy">
            <p className="announce-eyebrow"><AnimatedShinyText>grátis por tempo limitado</AnimatedShinyText></p>
            <h1 id="announce-title">
              <BlurText
                as="span"
                className="announce-blur-line"
                text="Seu carro, pronto"
                trigger="load"
                animateBy="words"
                delay={80}
                stepDuration={0.45}
                blur={8}
                distance={30}
              />
              <BlurText
                as="span"
                className="announce-blur-line"
                text="para novas mãos."
                trigger="load"
                animateBy="words"
                delay={80}
                stepDuration={0.45}
                blur={8}
                distance={30}
              />
            </h1>
            <p className="announce-hero__sub">
              Comece pela placa, complete os detalhes e revise tudo antes de publicar.
            </p>
            <div className="announce-hero__row">
              <Link className="announce-underline-link" href="#plate-premium-input">
                Começar anúncio <ArrowDown aria-hidden="true" size={17} />
              </Link>
              <span className="announce-note">até 10 fotos · revisão antes de publicar</span>
            </div>
          </div>

          <div className="announce-hero__image">
            <Image
              src="/assets/cars/anunciar-carro-hero-user-provided.webp"
              alt="Carro pronto para ser anunciado"
              fill
              priority
              sizes="(max-width: 1400px) 100vw, 1400px"
            />
          </div>
        </section>

        <div className="announce-hero__lookup" id="consulta">
          <PlateBannerLookup variant="landing" />
        </div>

        <section className="announce-benefits" aria-label="Benefícios para anunciar">
          {benefits.map(({ title, description, icon: Icon }) => (
            <article className="announce-benefit" key={title}>
              <span className="announce-benefit__icon" aria-hidden="true">
                <Icon size={20} strokeWidth={1.5} />
              </span>
              <div>
                <h2>{title}</h2>
                <p>{description}</p>
              </div>
            </article>
          ))}
        </section>

        <section className="announce-process" id="etapas" aria-labelledby="announce-process-title">
          <div className="announce-section-heading">
            <h2 id="announce-process-title">O caminho para anunciar.</h2>
            <p>Você acompanha cada etapa e confere as informações antes de publicar.</p>
          </div>

          <ol className="announce-process__grid">
            {steps.map(({ number, title, description }) => (
              <li className="announce-process-card" key={number}>
                <span className="announce-process-card__number">{number}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="announce-faq" aria-labelledby="announce-faq-title">
          <div className="announce-faq__intro">
            <h2 id="announce-faq-title">Dúvidas frequentes.</h2>
          </div>
          <div className="announce-faq__list">
            {questions.map((item) => (
              <details className="announce-faq__item" key={item.question}>
                <summary>{item.question}<span aria-hidden="true" /></summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="announce-endcap" aria-labelledby="announce-endcap-title">
          <div>
            <h2 id="announce-endcap-title">Vamos nessa?</h2>
            <p>Pesquise a placa e prepare seu anúncio no seu ritmo.</p>
          </div>
          <Link href="#plate-premium-input" className="announce-endcap__button">
            Consultar placa <ArrowRight aria-hidden="true" size={19} />
          </Link>
        </section>
      </div>
    </div>
  )
}
