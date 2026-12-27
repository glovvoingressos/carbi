import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getAuthContext, getSupabaseServerClient, getSupabaseAdminClient, isSupabaseConfigured } = vi.hoisted(() => ({
  getAuthContext: vi.fn(),
  getSupabaseServerClient: vi.fn(),
  getSupabaseAdminClient: vi.fn(),
  isSupabaseConfigured: vi.fn(() => true),
}))

vi.mock('@/lib/auth-server', () => ({ getAuthContext }))
vi.mock('@/lib/supabase-server', () => ({
  getSupabaseServerClient,
  getSupabaseAdminClient,
  isSupabaseConfigured,
}))

import { GET } from './route'

function query<T>(result: T) {
  const builder: any = {
    select: vi.fn(() => builder),
    or: vi.fn(() => builder),
    order: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    in: vi.fn(() => builder),
    then: (resolve: (value: T) => unknown, reject?: (reason: unknown) => unknown) =>
      Promise.resolve(result).then(resolve, reject),
  }
  return builder
}

describe('/api/marketplace/conversations', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getAuthContext.mockResolvedValue({ userId: 'buyer-1', accessToken: 'buyer-token' })
  })

  it('returns a buyer conversation and public vehicle details when the private listing row is hidden by RLS', async () => {
    const conversation = {
      id: 'conversation-1',
      listing_id: 'listing-1',
      seller_user_id: 'seller-1',
      buyer_user_id: 'buyer-1',
      last_message_at: null,
      last_message_preview: null,
      created_at: '2026-12-09T12:00:00.000Z',
    }
    const listing = {
      id: 'listing-1',
      slug: 'honda-civic-2020',
      title: 'Honda Civic EXL 2020',
      brand: 'Honda',
      model: 'Civic',
      version: 'EXL',
      price: 105000,
      city: 'São Paulo',
      state: 'SP',
      year: 2020,
      year_model: 2020,
      mileage: 42000,
    }
    const conversationsQuery = query({ data: [conversation], error: null })
    const listingsQuery = query({ data: [listing], error: null })
    const imagesQuery = query({
      data: [{ listing_id: 'listing-1', public_url: 'https://images.example/car.webp', sort_order: 0, is_primary: true }],
      error: null,
    })
    const usersQuery = query({ data: [{ id: 'seller-1', full_name: 'Vendedor Exemplo' }], error: null })
    const readsQuery = query({ data: [], error: null })
    const userFrom = vi.fn((table: string) => {
      if (table === 'conversations') return conversationsQuery
      if (table === 'conversation_reads') return readsQuery
      throw new Error(`Unexpected user table: ${table}`)
    })
    const adminFrom = vi.fn((table: string) => {
      if (table === 'vehicle_listings') return listingsQuery
      if (table === 'vehicle_listing_images') return imagesQuery
      if (table === 'users') return usersQuery
      throw new Error(`Unexpected admin table: ${table}`)
    })
    getSupabaseServerClient.mockReturnValue({ from: userFrom })
    getSupabaseAdminClient.mockReturnValue({ from: adminFrom })

    const response = await GET(new Request('https://carbi.com.br/api/marketplace/conversations', {
      headers: { authorization: 'Bearer buyer-token' },
    }) as never)

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual([
      {
        id: 'conversation-1',
        listing_id: 'listing-1',
        seller_user_id: 'seller-1',
        buyer_user_id: 'buyer-1',
        last_message_at: null,
        last_message_preview: null,
        created_at: '2026-12-09T12:00:00.000Z',
        vehicle_listings_public: {
          ...listing,
          images: [{ url: 'https://images.example/car.webp' }],
        },
        is_unread: false,
        counterparty_role: 'seller',
        counterparty_name: 'Vendedor Exemplo',
      },
    ])
    expect(conversationsQuery.select).toHaveBeenCalledWith(
      'id,listing_id,seller_user_id,buyer_user_id,last_message_at,last_message_preview,created_at',
    )
    expect(conversationsQuery.or).toHaveBeenCalledWith('seller_user_id.eq.buyer-1,buyer_user_id.eq.buyer-1')
    expect(listingsQuery.in).toHaveBeenCalledWith('id', ['listing-1'])
    expect(imagesQuery.in).toHaveBeenCalledWith('listing_id', ['listing-1'])
    expect(usersQuery.in).toHaveBeenCalledWith('id', ['seller-1'])
  })
})
