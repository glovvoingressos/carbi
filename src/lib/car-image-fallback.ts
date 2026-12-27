import { availableCarAssetPaths } from '@/data/carAssetManifest'

export const CAR_IMAGE_WIDTH = 1920
export const CAR_IMAGE_HEIGHT = 1080

const SUPABASE_PUBLIC_MARKER = '/storage/v1/object/public/'
const SUPABASE_RENDER_MARKER = '/storage/v1/render/image/public/'
const DEFAULT_IMAGE_WIDTH = 1280
const MIN_IMAGE_WIDTH = 160
const MAX_IMAGE_WIDTH = 2560

/**
 * Anúncios guardam o arquivo original no Supabase (frequentemente 12 MP).
 * O endpoint de render entrega a mesma foto redimensionada e em WebP,
 * evitando decodificar dezenas de megapixels por card.
 * Retorna null quando a URL não é de storage público do Supabase.
 */
export function getSupabaseRenderUrl(
  url: string | null | undefined,
  width?: number,
  quality = 72,
): string | null {
  if (!url) return null
  const value = url.trim()
  if (!value || value.startsWith('/')) return null
  if (value.includes(SUPABASE_RENDER_MARKER)) return value
  if (!value.includes(SUPABASE_PUBLIC_MARKER)) return null

  try {
    const parsed = new URL(value)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null

    const target = Math.min(
      MAX_IMAGE_WIDTH,
      Math.max(MIN_IMAGE_WIDTH, Math.round(width || DEFAULT_IMAGE_WIDTH)),
    )
    parsed.pathname = parsed.pathname.replace(SUPABASE_PUBLIC_MARKER, SUPABASE_RENDER_MARKER)
    parsed.searchParams.set('width', String(target))
    parsed.searchParams.set('quality', String(quality))
    parsed.searchParams.set('format', 'webp')
    parsed.searchParams.set('resize', 'contain')
    return parsed.toString()
  } catch {
    return null
  }
}

export function getCarImageUrl(
  url: string | null | undefined,
  width?: number,
  _height?: number,
  preferTransformed = true,
): string | null {
  if (!url) return null
  if (!preferTransformed) return url
  return getSupabaseRenderUrl(url, width) || url
}

function addUniqueUrl(urls: string[], url: string | null | undefined) {
  const value = url?.trim()
  if (!value || urls.includes(value)) return
  urls.push(value)
}

export function getCarImageCandidates(
  urls: Array<string | null | undefined>,
  width?: number,
  _height?: number,
  preferTransformed = true,
): string[] {
  const candidates: string[] = []

  for (const url of urls) {
    const value = url?.trim()
    if (!value) continue

    // Versão otimizada primeiro; o original entra como fallback caso a
    // transformação esteja indisponível no projeto Supabase.
    if (preferTransformed) {
      addUniqueUrl(candidates, getSupabaseRenderUrl(value, width))
    }
    addUniqueUrl(candidates, value)
  }

  return candidates
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function tokenize(value: string): string[] {
  return slug(value).split('-').filter(Boolean)
}

export function resolveMarketplaceCarImage(params: {
  brand: string
  model: string
  year?: number
  preferredUrl?: string | null
}): string | null {
  const { brand, model, year, preferredUrl } = params

  if (preferredUrl && preferredUrl.trim()) return preferredUrl

  const brandSlug = slug(brand)
  const modelSlug = slug(model)
  const brandVariants = [
    brandSlug,
    brandSlug.replace('volkswagen', 'vw'),
    brandSlug.replace('caoa-chery', 'cao-chery'),
  ]

  const numericYear = typeof year === 'number' && Number.isFinite(year) ? year : null
  const yearCandidates = numericYear ? [numericYear, numericYear - 1, numericYear - 2, 2026, 2025, 2024] : [2026, 2025, 2024]

  const directCandidates = brandVariants.flatMap((b) => ([
    `/assets/cars/${b}-${modelSlug}.png`,
    ...yearCandidates.map((y) => `/assets/cars/${b}-${modelSlug}-${y}.png`),
  ]))

  for (const candidate of directCandidates) {
    if (availableCarAssetPaths.has(candidate)) return candidate
  }

  const modelTokens = tokenize(model)
  const ranked = Array.from(availableCarAssetPaths)
    .map((assetPath) => {
      const file = assetPath.replace('/assets/cars/', '').replace('.png', '')
      const fileTokens = file.split('-').filter(Boolean)
      let score = 0
      if (file.includes(`${brandSlug}-`) || (brandSlug === 'volkswagen' && file.includes('vw-'))) score += 30
      for (const token of modelTokens) {
        if (fileTokens.includes(token)) score += 9
      }
      if (numericYear && file.endsWith(`-${numericYear}`)) score += 8
      if (file.endsWith('-2026')) score += 3
      if (file.endsWith('-2025')) score += 2
      return { assetPath, score }
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)

  return ranked[0]?.assetPath || null
}

export function resolveMarketplaceCarImageCandidates(params: {
  brand: string
  model: string
  year?: number
  preferredUrls?: Array<string | null | undefined>
  preferredUrl?: string | null
  width?: number
  height?: number
  preferTransformed?: boolean
}): string[] {
  const uploaded = getCarImageCandidates([
    ...(params.preferredUrls || []),
    params.preferredUrl,
  ], params.width, params.height, params.preferTransformed)

  if (uploaded.length > 0) return uploaded

  // Anuncios reais nunca devem cair em imagem de catalogo/IA.
  // Sem foto cadastrada valida, a UI deve exibir placeholder neutro.
  return []
}

export function resolveCatalogCarImageCandidates(params: {
  brand: string
  model: string
  year?: number
  preferredUrls?: Array<string | null | undefined>
  preferredUrl?: string | null
}): string[] {
  const uploaded = getCarImageCandidates([
    ...(params.preferredUrls || []),
    params.preferredUrl,
  ])

  if (uploaded.length > 0) return uploaded

  const fallback = resolveMarketplaceCarImage({
    brand: params.brand,
    model: params.model,
    year: params.year,
    preferredUrl: null,
  })

  return getCarImageCandidates([...uploaded, fallback])
}
