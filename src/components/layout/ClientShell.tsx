'use client'

import { useEffect, useCallback } from 'react'
import { usePathname } from 'next/navigation'
import Navbar from './Navbar'
import Footer from './Footer'

export default function ClientShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  const observeElements = useCallback(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    )

    document.querySelectorAll('.scroll-reveal:not(.visible)').forEach((el) => observer.observe(el))
    return observer
  }, [])

  useEffect(() => {
    if (pathname === '/minha-conta' || pathname.startsWith('/minha-conta/')) return
    const observer = observeElements()
    const mutationObserver = new MutationObserver(() => observeElements())
    mutationObserver.observe(document.body, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      mutationObserver.disconnect()
    }
  }, [pathname, observeElements])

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
