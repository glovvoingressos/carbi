// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { getLatestPublicListings } = vi.hoisted(() => ({
  getLatestPublicListings: vi.fn().mockResolvedValue([]),
}))

vi.mock('@/lib/marketplace-server', () => ({ getLatestPublicListings }))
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
}))

import HomePage from './page'

describe('HomePage editorial', () => {
  beforeEach(() => {
    getLatestPublicListings.mockResolvedValue([])
  })

  afterEach(() => {
    cleanup()
  })

  it('renders the editorial hero and the three paths', async () => {
    const page = await HomePage()
    render(page)

    expect(screen.getByRole('heading', { name: /Carbi — o carro certo, sem a complicação do mercado/i })).toBeTruthy()
    expect(screen.getAllByRole('link', { name: /Explorar carros/ }).some((link) => link.getAttribute('href') === '/carros-a-venda')).toBe(true)
    expect(screen.getAllByRole('link', { name: /Anunciar grátis/ }).some((link) => link.getAttribute('href') === '/anunciar-carro')).toBe(true)
    expect(screen.getByRole('heading', { name: 'Menos intermediário. Mais clareza.' })).toBeTruthy()
  })

  it('shows an empty state when there are no public listings', async () => {
    const page = await HomePage()
    render(page)

    expect(screen.getByText('Ainda não há anúncios publicados.')).toBeTruthy()
  })

  it('uses the real listing in the hero mockup', async () => {
    getLatestPublicListings.mockResolvedValueOnce([{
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
      mileage: 23000,
      vehicle_type: 'car',
      slug: 'peugeot-2008-gt-real',
      images: [{ url: '/uploads/peugeot-2008-gt-real.jpg' }],
    }])

    const page = await HomePage()
    render(page)

    expect(screen.getAllByRole('heading', { name: '2008' }).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/119\.900/).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('img', { name: 'Peugeot 2008 2024' })[0].getAttribute('src')).toBe('/uploads/peugeot-2008-gt-real.jpg')
  })
})
