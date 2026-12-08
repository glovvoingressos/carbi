// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { getLatestPublicListings, searchPublicListings } = vi.hoisted(() => ({
  getLatestPublicListings: vi.fn().mockResolvedValue([]),
  searchPublicListings: vi.fn().mockResolvedValue([]),
}))

vi.mock('@/lib/marketplace-server', () => ({ getLatestPublicListings, searchPublicListings }))
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/components/marketplace/MarketplaceListingImage', () => ({
  default: ({ alt, imageUrls }: { alt: string; imageUrls?: string[] }) => (
    <img src={imageUrls?.[0] ?? ''} alt={alt} />
  ),
}))
vi.mock('next/font/google', () => ({
  Anton: () => ({ variable: '--hh-anton-font' }),
  TASA_Orbiter: () => ({ variable: '--hh-font' }),
  Instrument_Serif: () => ({ variable: '--ed-serif' }),
}))

import HomePage from './page'

describe('HomePage editorial', () => {
  beforeEach(() => {
    getLatestPublicListings.mockResolvedValue([])
    searchPublicListings.mockResolvedValue([])
  })

  afterEach(() => {
    cleanup()
  })

  it('renders the editorial hero and the primary paths', async () => {
    const page = await HomePage()
    render(page)

    expect(screen.getByRole('heading', { name: 'O carro certo, sem o ruído do mercado.' })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Explorar carros/ }).getAttribute('href')).toBe('/carros-a-venda')
    expect(screen.getByRole('link', { name: /Anunciar grátis/ }).getAttribute('href')).toBe('/anunciar-carro')
    expect(screen.getByRole('heading', { name: 'Quatro coisas, bem feitas.' })).toBeTruthy()
  })

  it('shows an empty state when there are no public listings', async () => {
    const page = await HomePage()
    render(page)

    expect(screen.getByText('Ainda não há anúncios de carros publicados.')).toBeTruthy()
    expect(screen.queryByText('Anúncio em destaque')).toBeNull()
  })

  it('renders the real Peugeot 2008 GT listing as the feature', async () => {
    searchPublicListings.mockResolvedValueOnce([{
      id: 'listing-1',
      brand: 'Peugeot',
      model: '2008',
      version: 'GT T200',
      year: 2024,
      year_model: 2024,
      price: 119900,
      fuel: 'Flex',
      transmission: 'Automático',
      horsepower: 130,
      slug: 'peugeot-2008-gt-real',
      images: [{ url: '/uploads/peugeot-2008-gt-real.jpg' }],
    }])

    const page = await HomePage()
    render(page)

    expect(screen.getByText('Anúncio em destaque')).toBeTruthy()
    expect(screen.getByRole('heading', { name: '2008' })).toBeTruthy()
    expect(screen.getByText(/119\.900/)).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Peugeot 2008 2024' }).getAttribute('src')).toBe('/uploads/peugeot-2008-gt-real.jpg')
    expect(screen.getByRole('link', { name: /Ver anúncio/ }).getAttribute('href')).toBe('/anuncios/peugeot-2008-gt-real')
  })
})
