import {
  fetchPublicSitemapListingsPage,
  type PublicSitemapListing,
} from '@/lib/marketplace-server'

type SitemapListingCollections = {
  cars: PublicSitemapListing[]
  trucks: PublicSitemapListing[]
}

async function getAllPublicSitemapListingsForType(
  vehicleType: 'car' | 'truck',
  includeImages: boolean,
): Promise<PublicSitemapListing[]> {
  const firstPage = await fetchPublicSitemapListingsPage({ vehicleType, page: 1, includeImages })
  const totalPages = Math.ceil(firstPage.total / firstPage.pageSize)
  if (totalPages <= 1) return firstPage.items

  const remainingPages = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, index) =>
      fetchPublicSitemapListingsPage({
        vehicleType,
        page: index + 2,
        includeImages,
      }),
    ),
  )

  return [firstPage, ...remainingPages].flatMap((page) => page.items)
}

function dedupeBySlug(listings: PublicSitemapListing[]): PublicSitemapListing[] {
  const seen = new Set<string>()
  return listings.filter((listing) => {
    if (!listing.slug || seen.has(listing.slug)) return false
    seen.add(listing.slug)
    return true
  })
}

export async function getAllPublicSitemapListings(includeImages = false): Promise<SitemapListingCollections> {
  const [carsResult, trucksResult] = await Promise.allSettled([
    getAllPublicSitemapListingsForType('car', includeImages),
    getAllPublicSitemapListingsForType('truck', includeImages),
  ])

  // A sitemap must never break the build (e.g. when the listings query is
  // unavailable): degrade to the routes we already know.
  if (carsResult.status === 'rejected') {
    console.warn('getAllPublicSitemapListings: car listings unavailable, continuing with empty list:', carsResult.reason)
  }
  if (trucksResult.status === 'rejected') {
    console.warn('getAllPublicSitemapListings: truck listings unavailable, continuing with empty list:', trucksResult.reason)
  }

  return {
    cars: dedupeBySlug(carsResult.status === 'fulfilled' ? carsResult.value : []),
    trucks: dedupeBySlug(trucksResult.status === 'fulfilled' ? trucksResult.value : []),
  }
}
