import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

const paths = [
  {
    label: '01 — Para comprar',
    title: 'Quero encontrar um carro.',
    copy: 'Compare ano, versão e preço, e fale direto com quem vende.',
    href: '/carros-a-venda',
    cta: 'Explorar carros',
  },
  {
    label: '02 — Para vender',
    title: 'Quero vender o meu.',
    copy: 'Anúncio grátis, até 10 fotos e a placa preservada.',
    href: '/anunciar-carro',
    cta: 'Anunciar grátis',
  },
  {
    label: '03 — Para conferir',
    title: 'Quero checar a FIPE.',
    copy: 'Veja a referência de preço quando ano e versão batem.',
    href: '/qual-carro',
    cta: 'Comparar preços',
  },
]

export default function PathsFocus() {
  return (
    <div className="e-paths">
      {paths.map((path) => (
        <article key={path.href} className="e-path">
          <span className="e-path-label">{path.label}</span>
          <h3>{path.title}</h3>
          <p>{path.copy}</p>
          <Link href={path.href} className="e-btn">
            {path.cta}
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </article>
      ))}
    </div>
  )
}
