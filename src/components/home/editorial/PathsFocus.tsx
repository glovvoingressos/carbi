import Link from 'next/link'
import { ArrowUpRight, CarFront, Gauge, Tag } from 'lucide-react'

const paths = [
  {
    label: '01 — para comprar',
    title: 'Quero encontrar um carro.',
    copy: 'Compare preço, ano e versão. Fale direto com quem vende.',
    href: '/carros-a-venda',
    cta: 'Explorar carros',
    icon: CarFront,
  },
  {
    label: '02 — para vender',
    title: 'Quero vender o meu.',
    copy: 'Anúncio grátis, até 10 fotos e placa preservada.',
    href: '/anunciar-carro',
    cta: 'Anunciar grátis',
    icon: Tag,
  },
  {
    label: '03 — para conferir',
    title: 'Quero checar a FIPE.',
    copy: 'Confira a referência quando ano e versão batem.',
    href: '/qual-carro',
    cta: 'Comparar preços',
    icon: Gauge,
  },
]

export default function PathsFocus() {
  return (
    <div className="e-paths">
      {paths.map((path) => {
        const Icon = path.icon

        return (
          <article key={path.href} className="e-path">
            <span className="e-path-icon" aria-hidden="true">
              <Icon size={22} strokeWidth={1.5} />
            </span>
            <span className="e-path-label">{path.label}</span>
            <h3>{path.title}</h3>
            <p>{path.copy}</p>
            <Link href={path.href} className="e-btn">
              {path.cta}
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </article>
        )
      })}
    </div>
  )
}
