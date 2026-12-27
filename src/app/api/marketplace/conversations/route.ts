import { NextRequest, NextResponse } from 'next/server'
import { getAuthContext } from '@/lib/auth-server'
import { getSupabaseAdminClient, getSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase-server'

export async function GET(req: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: 'Supabase não configurado.' }, { status: 503 })
    }

    const auth = await getAuthContext(req)
    if (!auth) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    const supabase = getSupabaseServerClient(auth.accessToken)

    // Load only conversations the current participant can read. Do not join
    // vehicle_listings here: its owner-only RLS hides the advertiser's row from
    // buyers, making PostgREST silently remove the conversation from an
    // `!inner` relationship result.
    const { data: conversations, error } = await supabase
      .from('conversations')
      .select('id,listing_id,seller_user_id,buyer_user_id,last_message_at,last_message_preview,created_at')
      .or(`seller_user_id.eq.${auth.userId},buyer_user_id.eq.${auth.userId}`)
      .order('last_message_at', { ascending: false, nullsFirst: false })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!conversations?.length) return NextResponse.json([])

    const listingIds = [...new Set(conversations.map((conversation) => conversation.listing_id))]
    const otherParticipantIds = [...new Set(conversations.map((conversation) =>
      conversation.seller_user_id === auth.userId ? conversation.buyer_user_id : conversation.seller_user_id,
    ))]
    const admin = getSupabaseAdminClient()

    let listingRows: Array<Record<string, any>> = []
    let imageRows: Array<Record<string, any>> = []
    let profileRows: Array<Record<string, any>> = []

    if (admin) {
      // These reads are scoped only to conversations already authorized by the
      // user's RLS query above. Select no private identifiers or seller contact.
      const [listingsResult, imagesResult, usersResult] = await Promise.all([
        admin
          .from('vehicle_listings')
          .select('id,slug,title,brand,model,version,price,city,state,year,year_model,mileage')
          .in('id', listingIds),
        admin
          .from('vehicle_listing_images')
          .select('listing_id,public_url,sort_order,is_primary')
          .in('listing_id', listingIds)
          .order('sort_order', { ascending: true }),
        admin
          .from('users')
          .select('id,full_name')
          .in('id', otherParticipantIds),
      ])

      if (listingsResult.error) {
        return NextResponse.json({ error: listingsResult.error.message }, { status: 500 })
      }

      listingRows = listingsResult.data || []
      imageRows = imagesResult.data || []
      profileRows = usersResult.data || []
    } else {
      // Local environments without a service key can still show active public
      // listings. Archived conversations require the server-side service role.
      const publicClient = getSupabaseServerClient()
      const { data: publicListings, error: publicListingsError } = await publicClient
        .from('vehicle_listings_public')
        .select('id,slug,title,brand,model,version,price,city,state,year,year_model,mileage,images')
        .in('id', listingIds)

      if (publicListingsError) {
        return NextResponse.json({ error: publicListingsError.message }, { status: 500 })
      }

      listingRows = publicListings || []
      imageRows = listingRows.flatMap((listing) =>
        (Array.isArray(listing.images) ? listing.images : []).map((image: Record<string, any>) => ({
          listing_id: listing.id,
          public_url: image.url,
          sort_order: image.sort_order,
          is_primary: image.is_primary,
        })),
      )
    }

    const listingsById = new Map(listingRows.map((listing) => [listing.id, listing]))
    const imagesByListing = new Map<string, Array<{ url: string; sort_order: number; is_primary: boolean }>>()
    for (const image of imageRows) {
      const images = imagesByListing.get(image.listing_id) || []
      if (image.public_url) {
        images.push({
          url: image.public_url,
          sort_order: Number(image.sort_order) || 0,
          is_primary: Boolean(image.is_primary),
        })
      }
      imagesByListing.set(image.listing_id, images)
    }
    const profileById = new Map(profileRows.map((profile) => [profile.id, profile.full_name]))

    const { data: reads } = await supabase
      .from('conversation_reads')
      .select('conversation_id,last_read_at')
      .eq('user_id', auth.userId)

    const readMap = new Map<string, string | null>((reads || []).map((read) => [read.conversation_id, read.last_read_at]))

    const response = conversations.flatMap((conversation) => {
      const listing = listingsById.get(conversation.listing_id)
      // A conversation references a listing with ON DELETE CASCADE. If data is
      // temporarily inconsistent, omit just that row instead of failing the inbox.
      if (!listing) return []

      const lastReadAt = readMap.get(conversation.id)
      const isUnread = Boolean(
        conversation.last_message_at &&
        (!lastReadAt || new Date(conversation.last_message_at) > new Date(lastReadAt)),
      )
      const counterpartyId = conversation.seller_user_id === auth.userId
        ? conversation.buyer_user_id
        : conversation.seller_user_id
      const images = (imagesByListing.get(conversation.listing_id) || [])
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((image) => ({ url: image.url }))

      return [{
        id: conversation.id,
        listing_id: conversation.listing_id,
        seller_user_id: conversation.seller_user_id,
        buyer_user_id: conversation.buyer_user_id,
        last_message_at: conversation.last_message_at,
        last_message_preview: conversation.last_message_preview,
        created_at: conversation.created_at,
        vehicle_listings_public: {
          id: listing.id,
          slug: listing.slug,
          title: listing.title,
          brand: listing.brand,
          model: listing.model,
          version: listing.version,
          price: listing.price,
          city: listing.city,
          state: listing.state,
          year: listing.year,
          year_model: listing.year_model,
          mileage: listing.mileage,
          images,
        },
        is_unread: isUnread,
        counterparty_role: conversation.seller_user_id === auth.userId ? 'buyer' : 'seller',
        counterparty_name: profileById.get(counterpartyId) || null,
      }]
    })

    return NextResponse.json(response)
  } catch (error) {
    console.error('GET /api/marketplace/conversations failed', error)
    return NextResponse.json({ error: 'Falha ao carregar conversas.' }, { status: 500 })
  }
}
