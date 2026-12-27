'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Menu, Search, X } from 'lucide-react'
import AnimatedNavLogo from '@/components/ui/AnimatedNavLogo'

const links = [
  { href: '/carros-a-venda', label: 'Comprar' },
  { href: '/anunciar-carro', label: 'Vender' },
  { href: '/caminhoes', label: 'Caminhões' },
  { href: '/qual-carro', label: 'FIPE' },
]

type EditorialNavProps = {
  announceHref?: string
  announceLabel?: string
  searchHref?: string
  searchLabel?: string
}

export default function EditorialNav({
  announceHref = '/anunciar-carro',
  announceLabel = 'Anunciar',
  searchHref = '/carros-a-venda',
  searchLabel = 'Buscar carros',
}: EditorialNavProps) {
  const [open, setOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggleRef.current?.focus()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <header className="e-nav">
      <Link href="/" className="e-nav-brand" aria-label="Carbi">
        <AnimatedNavLogo height={34} />
      </Link>

      <nav className="e-nav-links" aria-label="Principal">
        {links.map((link) => (
          <Link key={link.href} href={link.href}>{link.label}</Link>
        ))}
      </nav>

      <div className="e-nav-actions">
        <Link href={searchHref} className="e-nav-search" aria-label={searchLabel}>
          <Search size={16} aria-hidden="true" />
        </Link>
        <Link href="/entrar" className="e-nav-login">Entrar</Link>
        <Link href={announceHref} className="e-nav-cta">{announceLabel}</Link>
      </div>

      <button
        ref={toggleRef}
        type="button"
        className="e-nav-toggle"
        aria-controls="e-nav-menu"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? 'Fechar menu' : 'Abrir menu'}
      >
        {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
      </button>

      {open ? (
        <div className="e-nav-mobile" id="e-nav-menu">
          {links.map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setOpen(false)}>
              {link.label}
            </Link>
          ))}
          <Link href={searchHref} onClick={() => setOpen(false)}>{searchLabel}</Link>
          <Link href="/entrar" onClick={() => setOpen(false)}>Entrar</Link>
          <Link href={announceHref} className="e-nav-mobile-cta" onClick={() => setOpen(false)}>
            {announceLabel}
          </Link>
        </div>
      ) : null}
    </header>
  )
}
