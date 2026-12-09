'use client'

import { usePathname } from 'next/navigation'
import Navbar from './Navbar'
import Footer from './Footer'

export default function ClientShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  const isListingFlow = pathname === '/anunciar-carro' || pathname.startsWith('/anunciar-carro/fluxo') || pathname.startsWith('/anunciar-carro-bh/fluxo')

  if (isListingFlow) {
    return <main className="listing-flow-shell">{children}</main>
  }

  if (pathname === '/minha-conta' || pathname.startsWith('/minha-conta/')) {
    return <div className="account-app-shell">{children}</div>
  }

  return (
    <>
      <a href="#conteudo-principal" className="skip-link">Pular para o conteúdo</a>
      <Navbar />
      <main id="conteudo-principal" className="page-shell" style={{ minHeight: '100vh' }}>{children}</main>
      <Footer />
    </>
  )
}
