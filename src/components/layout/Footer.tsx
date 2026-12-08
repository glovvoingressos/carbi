import Link from 'next/link'
import Logo from '@/components/ui/Logo'

const columns = [
  {
    title: 'Comprar',
    links: [
      { href: '/carros-a-venda', label: 'Todos os anúncios' },
      { href: '/carros/suv', label: 'SUVs' },
      { href: '/carros/automaticos', label: 'Automáticos' },
      { href: '/caminhoes', label: 'Caminhões' },
    ],
  },
  {
    title: 'Vender',
    links: [
      { href: '/anunciar-carro', label: 'Anunciar grátis' },
      { href: '/vender-carro', label: 'Venda direta' },
      { href: '/anunciar-carro/fluxo', label: 'Planos Pro' },
    ],
  },
  {
    title: 'Descobrir',
    links: [
      { href: '/marcas', label: 'Marcas' },
      { href: '/qual-carro', label: 'Qual carro comprar' },
      { href: '/rankings', label: 'Tabela FIPE' },
      { href: '/blog', label: 'Blog' },
    ],
  },
  {
    title: 'Carbi',
    links: [
      { href: '/sobre', label: 'Sobre' },
      { href: '/contato', label: 'Contato' },
      { href: '/termos', label: 'Termos' },
      { href: '/privacidade', label: 'Privacidade' },
    ],
  },
]

export default function Footer() {
  return (
    <footer className="s-footer">
      <div className="s-footer-top">
        <div className="s-footer-brand">
          <Link href="/" className="s-footer-logo" aria-label="Carbi">
            <Logo height={64} />
          </Link>
          <p>Comprar e vender carros usados com preço comparado à FIPE e conversa dentro da plataforma.</p>
        </div>

        <div className="s-footer-cols">
          {columns.map((column) => (
            <div className="s-footer-col" key={column.title}>
              <h5>{column.title}</h5>
              {column.links.map((link) => (
                <Link key={link.href + link.label} href={link.href}>{link.label}</Link>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="s-footer-word" aria-hidden="true">carbi.</div>

      <div className="s-footer-bottom">
        <span>© 2026 Carbi. Todos os direitos reservados.</span>
        <span>Feito no Brasil</span>
        <div className="s-footer-social">
          <a href="https://www.linkedin.com/company/carbi" target="_blank" rel="noopener noreferrer" aria-label="Carbi no LinkedIn">in</a>
          <a href="https://www.instagram.com/carbioficial" target="_blank" rel="noopener noreferrer" aria-label="Carbi no Instagram">ig</a>
          <a href="https://twitter.com/carbioficial" target="_blank" rel="noopener noreferrer" aria-label="Carbi no Twitter">tw</a>
        </div>
      </div>
    </footer>
  )
}
