'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Menu, Search, X } from 'lucide-react'
import Logo from '@/components/ui/Logo'

const links = [
  { href: '/carros-a-venda', label: 'Comprar' },
  { href: '/anunciar-carro', label: 'Vender' },
  { href: '/caminhoes', label: 'Caminhões' },
  { href: '/qual-carro', label: 'FIPE' },
]

export default function EditorialNav() {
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
        <span className="e-nav-mark" aria-hidden="true">
          <svg viewBox="0 0 32 32" focusable="false">
            <rect width="32" height="32" rx="9" fill="#d4f576" />
            <path
              d="M22.1 10.9a8 8 0 1 0 0 10.2"
              fill="none"
              stroke="#111110"
              strokeWidth="4.4"
              strokeLinecap="round"
            />
            <circle cx="16.2" cy="16" r="2.9" fill="#111110" />
          </svg>
        </span>
        <Logo height={52} />
      </Link>

      <nav className="e-nav-links" aria-label="Principal">
        {links.map((link) => (
          <Link key={link.href} href={link.href}>{link.label}</Link>
        ))}
      </nav>

      <div className="e-nav-actions">
        <Link href="/carros-a-venda" className="e-nav-search" aria-label="Buscar carros">
          <Search size={16} aria-hidden="true" />
        </Link>
        <Link href="/entrar" className="e-nav-login">Entrar</Link>
        <Link href="/anunciar-carro" className="e-nav-cta">Anunciar</Link>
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
          <Link href="/carros-a-venda" onClick={() => setOpen(false)}>Buscar carros</Link>
          <Link href="/entrar" onClick={() => setOpen(false)}>Entrar</Link>
          <Link href="/anunciar-carro" className="e-nav-mobile-cta" onClick={() => setOpen(false)}>
            Anunciar
          </Link>
        </div>
      ) : null}
    </header>
  )
}
