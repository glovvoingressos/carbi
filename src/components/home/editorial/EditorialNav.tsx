'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Menu, X } from 'lucide-react'
import Logo from '@/components/ui/Logo'

const links = [
  { href: '/carros-a-venda', label: 'Comprar' },
  { href: '/anunciar-carro', label: 'Vender' },
  { href: '/caminhoes', label: 'Caminhões' },
  { href: '/qual-carro', label: 'FIPE' },
]

export default function EditorialNav() {
  const [open, setOpen] = useState(false)

  return (
    <header className="e-nav">
      <Link href="/" className="e-nav-brand" aria-label="Carbi">
        <Logo height={22} />
      </Link>

      <nav className="e-nav-links" aria-label="Principal">
        {links.map((link) => (
          <Link key={link.href} href={link.href}>{link.label}</Link>
        ))}
      </nav>

      <div className="e-nav-actions">
        <Link href="/entrar" className="e-nav-login">Entrar</Link>
        <Link href="/anunciar-carro" className="e-nav-cta">Anunciar</Link>
      </div>

      <button
        type="button"
        className="e-nav-toggle"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? 'Fechar menu' : 'Abrir menu'}
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {open ? (
        <div className="e-nav-mobile">
          {links.map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setOpen(false)}>
              {link.label}
            </Link>
          ))}
          <Link href="/entrar" onClick={() => setOpen(false)}>Entrar</Link>
          <Link href="/anunciar-carro" className="e-nav-mobile-cta" onClick={() => setOpen(false)}>
            Anunciar
          </Link>
        </div>
      ) : null}
    </header>
  )
}
