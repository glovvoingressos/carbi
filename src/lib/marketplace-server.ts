import { getSupabaseServerClient, getSupabaseAdminClient, isSupabaseConfigured } from '@/lib/supabase-server'
import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import { ListingPublic } from '@/lib/marketplace'
import { getFipePrice } from '@/lib/fipe-api'
import { getListingPriceReview, normalizePlateFinal, parseFipePriceToNumber } from '@/lib/marketplace'
import { classifyVehicleCategory, classifyByFuelType } from '@/lib/vehicle-category'
import { applyCityFilter } from '@/lib/city-filter'
import { applyTruckQueryFilters, expandTruckBodyTypeValues, expandTruckTypeValues } from '@/lib/truck-filters'
import { normalizeListingImages } from '@/lib/listing-images'
import {
  FUEL_OPTIONS,
  TRANSMISSION_OPTIONS,
  filterSearchTokens,
  normalizeBodyType,
  normalizeColor,
  normalizeFuel,
  normalizeTransmission,
  uniqueNormalizedValues,
} from '@/lib/vehicle-filter-normalization'

type ListingImageRow = {
  id: string
  public_url?: string | null
  url?: string | null
  sort_order: number
  is_primary: boolean
}

type ListingRow = Omit<ListingPublic, 'images' | 'category'> & {
  images?: ListingImageRow[] | null
  structured_data?: Record<string, unknown> | null
  technical_data?: Record<string, unknown> | null
}

type ListingQueryInput = {
  id?: string
  slug?: string
  brand?: string
  model?: string
  q?: string
  yearModel?: number
  excludeId?: string
  limit?: number
  fetchAll?: boolean
  single?: boolean
  vehicle_type?: string
  city?: string | string[]
  state?: string
  bodyType?: string | string[]
  transmission?: string | string[]
  fuel?: string | string[]
  color?: string | string[]
  truckType?: string | string[]
  truckBodyType?: string | string[]
  axles?: number | number[]
  loadCapacityMin?: number
  loadCapacityMax?: number
}

export type ListingSort =
  | 'recent'
  | 'price_asc'
  | 'price_desc'
  | 'mileage_asc'
  | 'year_desc'

export type ListingsPageInput = {
  q?: string
  vehicle_type?: string | string[]
  brand?: string | string[]
  model?: string | string[]
  city?: string | string[]
  state?: string
  bodyType?: string | string[]
  transmission?: string | string[]
  fuel?: string | string[]
  color?: string | string[]
  priceMax?: number
  priceMin?: number
  yearMin?: number
  yearMax?: number
  mileageMin?: number
  mileageMax?: number
  truckType?: string | string[]
  truckBodyType?: string | string[]
  axles?: number | number[]
  loadCapacityMin?: number
  loadCapacityMax?: number
  optionalItems?: string[]
  sort?: ListingSort
  page?: number
  pageSize?: number
}

type ListingPriceHistoryRow = {
  listing_id: string
  old_price: number | null
  new_price: number
  changed_at: string
}

type FipeFallbackValue = {
  price: number | null
  referenceMonth: string | null
}

function isMissingRelationError(message?: string): boolean {
  if (!message) return false
  return message.includes('Could not find the table')
    || message.includes('does not exist')
    || message.includes('relation')
}

function getSearchTermGroups(query?: string): string[][] {
  if (!query) return []
  const rawTerms = query
    .split(/[^\p{L}\p{N}]+/u)
    .map((term) => term.trim())
    .filter((term) => term.length >= 2)

  return rawTerms.slice(0, 6).map((term) => Array.from(new Set([
    term,
    term.normalize('NFD').replace(/[\u0300-\u036f]/g, ''),
  ])))
}

function applyTextSearch<T>(query: T, inputQuery?: string): T {
  const termGroups = getSearchTermGroups(inputQuery)
  if (termGroups.length === 0) return query

  const fields = ['brand', 'model', 'title', 'version', 'city', 'state', 'fuel', 'transmission', 'body_type']
  return termGroups.reduce((currentQuery: any, terms) => {
    const clause = terms.flatMap((term) => fields.map((field) => `${field}.ilike.%${term}%`)).join(',')
    return currentQuery.or(clause)
  }, query as any) as T
}

type CanonicalFilterKind = 'transmission' | 'fuel' | 'bodyType' | 'color'

function getCanonicalFilterTokens(
  value: string | string[] | undefined,
  kind: CanonicalFilterKind,
): string[] {
  const values = Array.isArray(value) ? value : value ? [value] : []
  const tokens = values.flatMap((item) => {
    const normalizedTokens = filterSearchTokens(item, kind)
    const stemTokens = normalizedTokens
      .filter((token) => kind === 'bodyType' || kind === 'color')
      .filter((token) => /[oa]$/.test(token))
      .map((token) => token.slice(0, -1))

    return [...normalizedTokens, ...stemTokens]
  })

  return [...new Set(tokens
    .map((token) => token.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, ''))
    .filter(Boolean))]
}

function applyCanonicalFilter<T>(
  query: T,
  field: string,
  value: string | string[] | undefined,
  kind: CanonicalFilterKind,
): T {
  const tokens = getCanonicalFilterTokens(value, kind)
  if (tokens.length === 0) return query

  const clause = tokens.map((token) => `${field}.ilike.%${token}%`).join(',')
  return (query as any).or(clause) as T
}

function normalizeTableRow(row: ListingRow): ListingPublic {
  const structured = row.structured_data || row.technical_data || {}
  const transmission = normalizeTransmission(
    Array.isArray(row.transmission) ? row.transmission[0] : row.transmission,
  )
  const fuel = normalizeFuel(row.fuel)
  const color = normalizeColor(row.color)
  const bodyType = normalizeBodyType(row.body_type)
  const normalizedTruck = row.vehicle_type === 'truck' ? {
    truck_type: row.truck_type || (structured.truck_type as string | undefined) || null,
    load_capacity: row.load_capacity ?? (structured.load_capacity as number | undefined) ?? null,
    axles: row.axles ?? (structured.axles as number | undefined) ?? null,
    truck_body_type: row.truck_body_type || (structured.truck_body_type as string | undefined) || null,
    cabin_type: row.cabin_type || (structured.cabin_type as string | undefined) || null,
    pbt: row.pbt ?? (structured.pbt as number | undefined) ?? null,
    cmt: row.cmt ?? (structured.cmt as number | undefined) ?? null,
    truck_category: row.truck_category || (structured.truck_category as ListingPublic['truck_category']) || null,
    chassis: row.chassis || (structured.chassis as string | undefined) || null,
  } : {}
  const category = classifyVehicleCategory(bodyType, row.brand, row.model)
    || classifyByFuelType(fuel)
    || null
  
  return {
    ...row,
    transmission,
    fuel,
    color,
    body_type: bodyType,
    // Keep legacy rows safe too: public responses must never expose a full plate.
    plate_final: normalizePlateFinal(row.plate_final),
    ...normalizedTruck,
    category,
    images: normalizeListingImages(row.images),
  } as ListingPublic
}

function filterPriceOutliers(listings: ListingPublic[]): ListingPublic[] {
  return listings.filter((listing) => listing.vehicle_type === 'truck' || !getListingPriceReview(listing.price, listing.fipe_price))
}

function formatRelativeTime(dateInput?: string | null): string | null {
  if (!dateInput) return null
  const target = new Date(dateInput).getTime()
  if (!Number.isFinite(target)) return null
  const now = Date.now()
  const diffMs = Math.max(0, now - target)
  const min = Math.floor(diffMs / 60000)
  if (min < 60) return `há ${Math.max(min, 1)} min`
  const hours = Math.floor(min / 60)
  if (hours < 24) return `há ${hours}h`
  const days = Math.floor(hours / 24)
  if (days < 30) return `há ${days} dia${days > 1 ? 's' : ''}`
  const months = Math.floor(days / 30)
  return `há ${months} mês${months > 1 ? 'es' : ''}`
}

function buildBadges(listing: ListingPublic, history: ListingPriceHistoryRow[]): ListingPublic['badges'] {
  const badges: NonNullable<ListingPublic['badges']> = []
  const createdAt = new Date(listing.created_at).getTime()
  const now = Date.now()
  const isNew = Number.isFinite(createdAt) && now - createdAt <= 1000 * 60 * 60 * 24 * 7
  const hasRecentDrop = history.some((item) => {
    if (item.old_price == null) return false
    const changedAt = new Date(item.changed_at).getTime()
    return item.old_price > item.new_price && Number.isFinite(changedAt) && now - changedAt <= 1000 * 60 * 60 * 24 * 30
  })
  const belowFipe = typeof listing.fipe_difference_percent === 'number' && listing.fipe_difference_percent <= -3
  const recentYear = listing.year_model >= new Date().getFullYear() - 2
  const lowMileage = listing.mileage <= 60000
  const fairPrice = typeof listing.fipe_difference_percent === 'number' ? listing.fipe_difference_percent <= -5 : listing.price <= 80000
  const opportunityScore = Number(hasRecentDrop) + Number(belowFipe) + Number(recentYear) + Number(lowMileage) + Number(fairPrice)

  if (isNew) badges.push({ key: 'new', label: 'Recém-anunciado' })
  if (hasRecentDrop) badges.push({ key: 'price_drop', label: 'Baixou preço' })
  if (belowFipe) badges.push({ key: 'below_fipe', label: 'Abaixo da FIPE' })
  if (opportunityScore >= 4) badges.push({ key: 'opportunity', label: 'Oportunidade' })
  return badges.slice(0, 3)
}

async function enrichListingSignals(listings: ListingPublic[]): Promise<ListingPublic[]> {
  if (!listings.length) return listings
  const hydratedListings = await hydrateMissingFipePrices(listings)
  const supabase = getSupabaseServerClient()
  const listingIds = hydratedListings.map((item) => item.id)
  const historyByListing = new Map<string, ListingPriceHistoryRow[]>()

  const { data: historyData, error: historyError } = await supabase
    .from('vehicle_price_history')
    .select('listing_id, old_price, new_price, changed_at')
    .in('listing_id', listingIds)
    .order('changed_at', { ascending: false })

  if (!historyError && Array.isArray(historyData)) {
    for (const row of historyData as ListingPriceHistoryRow[]) {
      const list = historyByListing.get(row.listing_id) || []
      list.push(row)
      historyByListing.set(row.listing_id, list)
    }
  }

  return hydratedListings.map((listing) => {
    const history = historyByListing.get(listing.id) || []
    const lastChange = history[0] || null
    const changesLast30d = history.filter((row) => {
      const changedAt = new Date(row.changed_at).getTime()
      return Number.isFinite(changedAt) && Date.now() - changedAt <= 1000 * 60 * 60 * 24 * 30
    }).length

    return {
      ...listing,
      badges: buildBadges(listing, history),
      listed_since: formatRelativeTime(listing.created_at) || undefined,
      price_updated_since: formatRelativeTime(listing.price_updated_at || listing.updated_at),
      price_history: {
        has_changes: history.length > 0,
        changes_last_30d: changesLast30d,
        last_old_price: lastChange?.old_price ?? null,
        last_new_price: lastChange?.new_price ?? null,
        last_changed_at: lastChange?.changed_at ?? null,
      },
    }
  })
}

async function hydrateMissingFipePrices(listings: ListingPublic[]): Promise<ListingPublic[]> {
  const cache = new Map<string, FipeFallbackValue>()

  return Promise.all(
    listings.map(async (listing) => {
      if (typeof listing.fipe_price === 'number' && listing.fipe_price > 0) return listing

      const key = `${listing.brand}|${listing.model}|${listing.year_model}|${listing.version || ''}`
      if (!cache.has(key)) {
        try {
          const detail = await getFipePrice(
            listing.brand,
            listing.model,
            listing.year_model,
            listing.version || undefined,
          )
          const parsed = detail?.price ? parseFipePriceToNumber(detail.price) : 0
          cache.set(key, {
            price: Number.isFinite(parsed) && parsed > 0 ? parsed : null,
            referenceMonth: detail?.referenceMonth || null,
          })
        } catch {
          cache.set(key, { price: null, referenceMonth: null })
        }
      }

      const fallback = cache.get(key)
      if (!fallback?.price) return listing

      const diffValue = Number(listing.price) - fallback.price
      const diffPercent = fallback.price > 0 ? (diffValue / fallback.price) * 100 : null

      return {
        ...listing,
        fipe_price: fallback.price,
        fipe_reference_month: listing.fipe_reference_month || fallback.referenceMonth,
        fipe_difference_value: Number.isFinite(diffValue) ? diffValue : null,
        fipe_difference_percent: diffPercent !== null && Number.isFinite(diffPercent) ? diffPercent : null,
      }
    })
  )
}

async function queryListings(input: ListingQueryInput): Promise<ListingPublic[]> {
  const supabase = getSupabaseServerClient()
  const safeLimit = input.fetchAll ? null : Math.min(Math.max(input.limit || 8, 1), 60)

  let viewQuery = supabase
    .from('vehicle_listings_public')
    .select('*')
    .order('published_at', { ascending: false })
  if (safeLimit !== null) viewQuery = viewQuery.limit(safeLimit)

  if (input.id) viewQuery = viewQuery.eq('id', input.id)
  if (input.slug) viewQuery = viewQuery.eq('slug', input.slug)
  if (input.brand) viewQuery = viewQuery.ilike('brand', `%${input.brand}%`)
  if (input.model) viewQuery = viewQuery.ilike('model', `%${input.model}%`)
  viewQuery = applyTextSearch(viewQuery, input.q)
   viewQuery = applyCanonicalFilter(viewQuery, 'body_type', input.bodyType, 'bodyType')
   viewQuery = applyCanonicalFilter(viewQuery, 'transmission', input.transmission, 'transmission')
   viewQuery = applyCanonicalFilter(viewQuery, 'fuel', input.fuel, 'fuel')
   viewQuery = applyCanonicalFilter(viewQuery, 'color', input.color, 'color')
   if (input.yearModel) viewQuery = viewQuery.eq('year_model', input.yearModel)
   if (input.excludeId) viewQuery = viewQuery.neq('id', input.excludeId)
   viewQuery = applyTruckQueryFilters(viewQuery, input)

   const { data: viewData, error: viewError } = await (input.single ? viewQuery.maybeSingle() : viewQuery)
   if (!viewError) {
     if (!viewData) return []
     const rows = Array.isArray(viewData) ? (viewData as ListingRow[]) : [viewData as ListingRow]
     try {
       const ids = rows.map(row => row.id)
       const extras = await supabase.from('vehicle_listings_public').select('id, structured_data, cabin_type, pbt, cmt, truck_category, chassis').in('id', ids)
       if (!extras.error && Array.isArray(extras.data)) {
         const byId = new Map(extras.data.map(row => [row.id, row]))
         return filterPriceOutliers(rows.map(row => normalizeTableRow({ ...row, ...(byId.get(row.id) || {}) })))
       }
     } catch {
     }
     return filterPriceOutliers(rows.map(normalizeTableRow))
   }


  if (!isMissingRelationError(viewError.message)) {
    return []
  }

  let tableQuery = supabase
    .from('vehicle_listings')
    .select(`
      id,
      user_id,
      vehicle_id,
      title,
      description,
      vehicle_type,
      brand,
      model,
      version,
      year,
      year_model,
      vin,
      mileage,
      price,
      transmission,
      fuel,
      color,
      body_type,
      city,
      state,
      optional_items,
      engine,
      horsepower,
      plate_final,
      doors,
      fipe_price,
      fipe_difference_value,
      fipe_difference_percent,
      fipe_reference_month,
      status,
      slug,
      published_at,
      created_at,
      updated_at,
      price_updated_at,
       truck_type,
       load_capacity,
       axles,
       truck_body_type,

      accepts_offers,
      negotiable,
      accepts_counter,
      accepts_trade,
      view_count,
      images:vehicle_listing_images(
        id,
        public_url,
        sort_order,
        is_primary
      )
    `)
    .eq('status', 'active')
    .order('published_at', { ascending: false })
  if (safeLimit !== null) tableQuery = tableQuery.limit(safeLimit)

  if (input.id) tableQuery = tableQuery.eq('id', input.id)
  if (input.slug) tableQuery = tableQuery.eq('slug', input.slug)
  if (input.brand) tableQuery = tableQuery.ilike('brand', `%${input.brand}%`)
  if (input.model) tableQuery = tableQuery.ilike('model', `%${input.model}%`)
  tableQuery = applyTextSearch(tableQuery, input.q)
  tableQuery = applyCanonicalFilter(tableQuery, 'body_type', input.bodyType, 'bodyType')
  tableQuery = applyCanonicalFilter(tableQuery, 'transmission', input.transmission, 'transmission')
  tableQuery = applyCanonicalFilter(tableQuery, 'fuel', input.fuel, 'fuel')
  tableQuery = applyCanonicalFilter(tableQuery, 'color', input.color, 'color')
  if (input.yearModel) tableQuery = tableQuery.eq('year_model', input.yearModel)
   if (input.excludeId) tableQuery = tableQuery.neq('id', input.excludeId)
   if (input.vehicle_type) tableQuery = tableQuery.eq('vehicle_type', input.vehicle_type)
   tableQuery = applyCityFilter(tableQuery, input.city)
   if (input.state) tableQuery = tableQuery.ilike('state', input.state)
   if (input.truckType) {
     const truckTypes = expandTruckTypeValues(input.truckType)
     if (truckTypes.length > 0) tableQuery = tableQuery.in('truck_type', truckTypes)
   }
   if (input.truckBodyType) {
     const truckBodies = expandTruckBodyTypeValues(input.truckBodyType)
     if (truckBodies.length > 0) tableQuery = tableQuery.in('truck_body_type', truckBodies)
   }
   if (input.axles) tableQuery = Array.isArray(input.axles) ? tableQuery.in('axles', input.axles) : tableQuery.eq('axles', input.axles)
   if (typeof input.loadCapacityMin === 'number') tableQuery = tableQuery.gte('load_capacity', input.loadCapacityMin)
   if (typeof input.loadCapacityMax === 'number') tableQuery = tableQuery.lte('load_capacity', input.loadCapacityMax)

   const { data: tableData, error: tableError } = await (input.single ? tableQuery.maybeSingle() : tableQuery)

  if (tableError || !tableData) return []

   let rows = Array.isArray(tableData) ? (tableData as ListingRow[]) : [tableData as ListingRow]
   try {
     const optionalResult = await supabase.from('vehicle_listings').select('id, structured_data').in('id', rows.map(row => row.id))
     if (!optionalResult.error && Array.isArray(optionalResult.data)) {
       const optionalById = new Map(optionalResult.data.map(row => [row.id, row.structured_data]))
       rows = rows.map(row => ({ ...row, structured_data: optionalById.get(row.id) || null }))
     }
   } catch {
   }
   return filterPriceOutliers(rows.map(normalizeTableRow))

}

export async function queryPublicListings(input: ListingQueryInput): Promise<ListingPublic[]> {
  if (!isSupabaseConfigured()) return []
  const listings = await queryListings(input)
  return filterPriceOutliers(await enrichListingSignals(listings))
}

// cache() do React deduplica a chamada dentro da mesma requisição:
// generateMetadata e a página pedem o mesmo anúncio, mas só uma consulta roda.
export const getPublicListingBySlug = cache(async (slug: string): Promise<ListingPublic | null> => {
  if (!isSupabaseConfigured()) return null
  const results = await queryListings({ slug, single: true, limit: 1 })
  if (!results[0]) return null
  const [enriched] = filterPriceOutliers(await enrichListingSignals(results))
  return enriched || null
})

export async function getRelatedListings(params: {
  brand: string
  model: string
  yearModel?: number
  excludeId?: string
  vehicle_type?: string
  limit?: number
}): Promise<ListingPublic[]> {
  if (!isSupabaseConfigured()) return []
  return queryListings({
    brand: params.brand,
    model: params.model,
    yearModel: params.yearModel,
    excludeId: params.excludeId,
    vehicle_type: params.vehicle_type,
    limit: params.limit || 6,
  }).then(filterPriceOutliers)
}

// Cache curto no nível de dados: a home e a vitrine refletem anúncios novos em
// até 30s sem refazer todas as consultas a cada visita.
const getLatestPublicListingsCached = unstable_cache(
  async (limit?: number): Promise<ListingPublic[]> => {
    if (!isSupabaseConfigured()) return []
    const listings = await queryListings(limit === undefined ? { fetchAll: true } : { limit })
    return filterPriceOutliers(await enrichListingSignals(listings))
  },
  ['latest-public-listings'],
  { revalidate: 30, tags: ['listings'] },
)

export async function getLatestPublicListings(limit?: number): Promise<ListingPublic[]> {
  return getLatestPublicListingsCached(limit)
}

export async function searchPublicListings(query: string, limit = 24): Promise<ListingPublic[]> {
  if (!isSupabaseConfigured()) return []
  const q = query.trim()
  if (!q) return getLatestPublicListings(limit)
  const listings = await queryListings({ q, limit })
  return filterPriceOutliers(await enrichListingSignals(listings))
}

function applySort(
  query: any,
  sort: ListingSort,
) {
  if (sort === 'price_asc') return query.order('price', { ascending: true })
  if (sort === 'price_desc') return query.order('price', { ascending: false })
  if (sort === 'mileage_asc') return query.order('mileage', { ascending: true })
  if (sort === 'year_desc') return query.order('year_model', { ascending: false }).order('published_at', { ascending: false })
  return query.order('published_at', { ascending: false })
}

const fetchPublicListingsPageCached = unstable_cache(
  async (input: ListingsPageInput = {}) => {
  if (!isSupabaseConfigured()) {
    return { items: [] as ListingPublic[], total: 0, page: 1, pageSize: 24 }
  }

  const pageSize = Math.min(Math.max(input.pageSize || 24, 1), 48)
  const page = Math.max(input.page || 1, 1)
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1
  const sort = input.sort || 'recent'

  const supabase = getSupabaseServerClient()
  let query = supabase
    .from('vehicle_listings_public')
    .select(`
      id,
      user_id,
      title,
      description,
      brand,
      model,
      version,
      year,
      year_model,
      mileage,
      price,
      transmission,
      fuel,
      color,
      body_type,
      city,
      state,
      optional_items,
      engine,
      horsepower,
      plate_final,
      doors,
      fipe_price,
      fipe_difference_value,
      fipe_difference_percent,
      fipe_reference_month,
      status,
      slug,
      published_at,
      created_at,
       updated_at,
       vehicle_type,
       truck_type,
       load_capacity,
       axles,
       truck_body_type
      `, { count: 'exact' })


    .eq('status', 'active')
    .range(from, to)

  query = applyTextSearch(query, input.q)
  
  query = applyTruckQueryFilters(query, input)

  if (input.brand) {
    if (Array.isArray(input.brand)) query = query.in('brand', input.brand)
    else query = query.ilike('brand', input.brand)
  }
  
  if (input.model) {
    if (Array.isArray(input.model)) query = query.in('model', input.model)
    else query = query.ilike('model', `%${input.model}%`)
  }
  
  query = applyCanonicalFilter(query, 'body_type', input.bodyType, 'bodyType')
  query = applyCanonicalFilter(query, 'transmission', input.transmission, 'transmission')
  query = applyCanonicalFilter(query, 'fuel', input.fuel, 'fuel')
  query = applyCanonicalFilter(query, 'color', input.color, 'color')
  
  if (typeof input.priceMin === 'number') query = query.gte('price', input.priceMin)
  if (typeof input.priceMax === 'number') query = query.lte('price', input.priceMax)

  if (typeof input.yearMin === 'number') query = query.gte('year_model', input.yearMin)
  if (typeof input.yearMax === 'number') query = query.lte('year_model', input.yearMax)

  if (typeof input.mileageMin === 'number') query = query.gte('mileage', input.mileageMin)
  if (typeof input.mileageMax === 'number') query = query.lte('mileage', input.mileageMax)

  if (input.optionalItems && input.optionalItems.length > 0) {
    query = query.contains('optional_items', input.optionalItems)
  }

  query = applySort(query, sort) as typeof query

  const { data, error, count } = await query
  if (error || !Array.isArray(data)) {
    if (error) console.error('fetchPublicListingsPage query error:', error.message, error.details, error.hint)
    return { items: [] as ListingPublic[], total: 0, page, pageSize }
  }

  const listingIds = data.map(r => r.id)
  const imageClient = getSupabaseAdminClient() ?? supabase
  const { data: imagesData } = listingIds.length > 0 ? await imageClient
    .from('vehicle_listing_images')
    .select('listing_id, id, public_url, sort_order, is_primary')
    .in('listing_id', listingIds)
    .order('sort_order', { ascending: true }) : { data: null }

  const imagesByListing = new Map<string, ListingImageRow[]>()
  if (imagesData) {
    for (const img of imagesData) {
      const list = imagesByListing.get(img.listing_id) || []
      list.push({ id: img.id, public_url: img.public_url, sort_order: img.sort_order, is_primary: img.is_primary })
      imagesByListing.set(img.listing_id, list)
    }
  }

   let dataWithImages: ListingRow[] = (data as ListingRow[]).map(row => ({
     ...row,
      vehicle_type: (row as any).vehicle_type || null,
     images: imagesByListing.get(row.id) || [],
   }))
   try {
     const structuredResult = await supabase.from('vehicle_listings').select('id, structured_data').in('id', listingIds)
     if (!structuredResult.error && Array.isArray(structuredResult.data)) {
       const structuredById = new Map(structuredResult.data.map(row => [row.id, row.structured_data]))
       dataWithImages = dataWithImages.map(row => ({ ...row, structured_data: structuredById.get(row.id) || null }))
     }
   } catch {
   }

   const normalized = dataWithImages.map(normalizeTableRow)

   const items = filterPriceOutliers(await enrichListingSignals(normalized))
  return { items, total: Math.max(0, (count || 0) - (normalized.length - items.length)), page, pageSize }
  },
  ['public-listings-page'],
  { revalidate: 30, tags: ['listings'] },
)

export function fetchPublicListingsPage(input: ListingsPageInput = {}) {
  return fetchPublicListingsPageCached(input)
}

export type PublicSitemapListing = {
  id: string
  slug: string
  updated_at: string | null
  published_at: string | null
  created_at: string
  images?: Array<{ url: string; sort_order: number }>
  vehicle_type?: 'car' | 'truck' | null
  // Listing fields used to match SEO landing pages against this snapshot.
  brand?: string | null
  model?: string | null
  title?: string | null
  version?: string | null
  city?: string | null
  state?: string | null
  fuel?: string | null
  transmission?: string | null
  color?: string | null
  body_type?: string | null
  price?: number | null
  fipe_price?: number | null
  year_model?: number | null
  mileage?: number | null
  optional_items?: string[] | null
  engine?: string | null
  horsepower?: number | null
  doors?: number | null
  // Truck-specific fields used to match truck SEO presets.
  truck_type?: string | null
  truck_body_type?: string | null
}

/**
 * Lightweight listing query for XML sitemaps. It intentionally skips all of
 * the FIPE/history enrichment used by the marketplace UI so sitemap generation
 * remains fast and can cover every active public listing.
 */
export async function fetchPublicSitemapListingsPage({
  vehicleType,
  page = 1,
  pageSize = 500,
  includeImages = false,
}: {
  vehicleType: 'car' | 'truck'
  page?: number
  pageSize?: number
  includeImages?: boolean
}): Promise<{ items: PublicSitemapListing[]; total: number; page: number; pageSize: number }> {
  if (!isSupabaseConfigured()) throw new Error('Supabase não configurado; não é possível gerar sitemap completo de anúncios.')

  const supabase = getSupabaseServerClient()
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1
  // Keep each selection literal so Supabase can infer its selected row shape.
  let query = vehicleType === 'truck'
    ? supabase.from('vehicle_listings_public').select(
      'id, slug, updated_at, published_at, created_at, vehicle_type, brand, city, state, fuel, price, fipe_price, year_model, truck_type, truck_body_type',
      { count: 'exact' },
    ).eq('status', 'active')
    : supabase.from('vehicle_listings_public').select(
      'id, slug, updated_at, published_at, created_at, vehicle_type, brand, model, title, version, city, state, fuel, transmission, color, body_type, price, fipe_price, year_model, mileage, optional_items, engine, horsepower, doors',
      { count: 'exact' },
    ).eq('status', 'active')

  query = vehicleType === 'truck'
    ? query.eq('vehicle_type', 'truck')
    : query.or('vehicle_type.eq.car,vehicle_type.is.null')

  const { data, error, count } = await query
    .order('published_at', { ascending: false, nullsFirst: false })
    .range(from, to)

  if (error || !Array.isArray(data)) {
    console.error('fetchPublicSitemapListingsPage query error:', error?.message, error?.details, error?.hint)
    throw new Error(`Falha ao consultar anúncios do sitemap (${vehicleType}, página ${page}).`)
  }
  if (count === null) throw new Error(`Consulta do sitemap sem contagem de anúncios (${vehicleType}, página ${page}).`)

  const items: PublicSitemapListing[] = data
  const safeItems = vehicleType === 'truck' ? items : items.filter((item) => !getListingPriceReview(Number(item.price), Number(item.fipe_price)))
  if (!includeImages || safeItems.length === 0) return { items: safeItems, total: count, page, pageSize }

  const listingIds = safeItems.map((item) => item.id)
  const { data: imageRows, error: imageError } = await supabase
    .from('vehicle_listing_images')
    .select('listing_id, public_url, sort_order')
    .in('listing_id', listingIds)
    .order('sort_order', { ascending: true })
  if (imageError) throw new Error(`Falha ao consultar imagens para sitemap (${vehicleType}, página ${page}).`)

  const imagesByListing = new Map<string, Array<{ url: string; sort_order: number }>>()
  for (const image of imageRows || []) {
    if (!image.public_url) continue
    const images = imagesByListing.get(image.listing_id) || []
    images.push({ url: image.public_url, sort_order: image.sort_order })
    imagesByListing.set(image.listing_id, images)
  }

  return {
    items: safeItems.map((item) => ({ ...item, images: imagesByListing.get(item.id) || [] })),
    total: count,
    page,
    pageSize,
  }
}

/** Share a lightweight public truck snapshot across metadata calls in one render. */
export const getPublicTruckSeoInventory = cache(async (): Promise<PublicSitemapListing[]> => {
  const firstPage = await fetchPublicSitemapListingsPage({ vehicleType: 'truck' })
  const totalPages = Math.ceil(firstPage.total / firstPage.pageSize)
  const remainingPages = await Promise.all(
    Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) =>
      fetchPublicSitemapListingsPage({ vehicleType: 'truck', page: index + 2 }),
    ),
  )
  return [firstPage, ...remainingPages].flatMap((page) => page.items).filter((listing) => Boolean(listing.slug))
})

export type TruckListingFilters = ListingsPageInput & {
  truckType?: string | string[]
  truckBodyType?: string | string[]
  axles?: number | number[]
  loadCapacityMin?: number
  loadCapacityMax?: number
}

export async function fetchPublicTruckListingsPage(input: TruckListingFilters = {}) {
  return fetchPublicListingsPage({ ...input, vehicle_type: 'truck' })
}

export async function getMarketplaceDiscoverySections() {
  const base = await fetchPublicListingsPage({ page: 1, pageSize: 60, sort: 'recent' })
  const items = base.items
  const latest = items.slice(0, 12)
  const recent = items.filter((item) => item.badges?.some((badge) => badge.key === 'new')).slice(0, 8)
  const reduced = items.filter((item) => item.badges?.some((badge) => badge.key === 'price_drop')).slice(0, 8)
  const opportunities = items.filter((item) => item.badges?.some((badge) => badge.key === 'opportunity')).slice(0, 8)
  const belowFipe = items.filter((item) => item.badges?.some((badge) => badge.key === 'below_fipe')).slice(0, 8)
  const featured = opportunities[0] || reduced[0] || recent[0] || latest[0] || null

  return {
    latest,
    recent,
    reduced,
    opportunities,
    belowFipe,
    featured,
  }
}

export async function getListingVehicleId(listingId: string): Promise<string | null> {
  if (!isSupabaseConfigured()) return null

  const supabase = getSupabaseServerClient()
  const { data, error } = await supabase
    .from('vehicle_listings_public')
    .select('vehicle_id')
    .eq('id', listingId)
    .maybeSingle()

  if (error || !data) return null
  return (data as { vehicle_id?: string | null }).vehicle_id || null
}

export const getSellerInfo = unstable_cache(async (sellerUserId: string): Promise<{
  id: string
  name: string | null
  avatarUrl: string | null
  memberSince: string
  activeListings: number
  totalListings: number
} | null> => {
  if (!isSupabaseConfigured()) return null

  const adminClient = getSupabaseAdminClient()
  const serverClient = getSupabaseServerClient()

  // As três leituras são independentes: disparam juntas.
  const [authResult, profileResult, listingsResult] = await Promise.all([
    adminClient
      ? adminClient.auth.admin.getUserById(sellerUserId)
      : Promise.resolve({ data: { user: null } } as { data: { user: null } }),
    serverClient
      .from('users')
      .select('full_name, avatar_url')
      .eq('id', sellerUserId)
      .maybeSingle(),
    serverClient
      .from('vehicle_listings_public')
      .select('id, status, created_at')
      .eq('user_id', sellerUserId),
  ])

  let user: { id: string; email: string; created_at: string; user_metadata: Record<string, unknown> | null } | null = null
  if (authResult.data?.user) {
    user = {
      id: authResult.data.user.id,
      email: authResult.data.user.email || '',
      created_at: authResult.data.user.created_at,
      user_metadata: authResult.data.user.user_metadata as Record<string, unknown> | null,
    }
  }

  const profileRow = profileResult.data
  const profileFullName = profileRow?.full_name || null
  const profileAvatarUrl = profileRow?.avatar_url || null

  const listingsStats = listingsResult.data || []

  if (!user && listingsStats.length === 0) return null

  const activeListings = listingsStats.filter((l) => l.status === 'active').length
  const totalListings = listingsStats.length

  const memberSince = user?.created_at 
    ? user.created_at 
    : listingsStats.length > 0 
      ? listingsStats.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())[0]?.created_at 
      : null

  const userMeta = user?.user_metadata

  // Priority: users table (admin) > auth metadata > email prefix
  const name = profileFullName
    || userMeta?.full_name as string | null
    || userMeta?.name as string | null
    || user?.email?.split('@')[0]
    || null
  const avatarUrl = profileAvatarUrl
    || userMeta?.avatar_url as string | null
    || userMeta?.picture as string | null
    || null

  return {
    id: sellerUserId,
    name,
    avatarUrl,
    memberSince: memberSince || new Date().toISOString(),
    activeListings,
    totalListings,
  }
}, ['seller-info'], { revalidate: 300, tags: ['sellers'] })

const getFilterOptionsCached = unstable_cache(async () => {
  if (!isSupabaseConfigured()) return null

  const supabase = getSupabaseServerClient()

  const [
    { data: brandsData },
    { data: fuelsData },
    { data: transmissionsData },
    { data: colorsData },
    { data: bodyTypesData },
    { data: optionalItemsData }
  ] = await Promise.all([
    supabase.from('vehicle_listings_public').select('brand').eq('status', 'active'),
    supabase.from('vehicle_listings_public').select('fuel').eq('status', 'active'),
    supabase.from('vehicle_listings_public').select('transmission').eq('status', 'active'),
    supabase.from('vehicle_listings_public').select('color').eq('status', 'active'),
    supabase.from('vehicle_listings_public').select('body_type').eq('status', 'active'),
    supabase.from('vehicle_listings_public').select('optional_items').eq('status', 'active')
  ])

  const distinct = (arr: any[], key: string) => [...new Set(arr?.map(i => i[key]).filter(Boolean))].sort()
  const normalizedDistinct = (
    arr: any[],
    key: string,
    normalize: (value: string | null | undefined) => string,
  ) => uniqueNormalizedValues(arr?.map((item) => item[key]) || [], normalize).sort((a, b) => a.localeCompare(b, 'pt-BR'))

  const allOptionals = optionalItemsData?.flatMap(i => i.optional_items || []) || []
  const distinctOptionals = [...new Set(allOptionals)].sort()

  return {
    brands: distinct(brandsData || [], 'brand'),
    fuels: [...FUEL_OPTIONS],
    transmissions: [...TRANSMISSION_OPTIONS],
    colors: normalizedDistinct(colorsData || [], 'color', normalizeColor),
    bodyTypes: normalizedDistinct(bodyTypesData || [], 'body_type', normalizeBodyType),
    optionalItems: distinctOptionals
  }
}, ['filter-options'], { revalidate: 300, tags: ['listings'] })

export function getFilterOptions() {
  return getFilterOptionsCached()
}

export async function getMonthlyViews(): Promise<{ label: string; value: number }[]> {
  if (!isSupabaseConfigured()) return []

  const supabase = getSupabaseServerClient()
  const { data, error } = await supabase.rpc('get_monthly_views')

  if (error || !data) return []

  return Array.isArray(data) ? data : []
}
