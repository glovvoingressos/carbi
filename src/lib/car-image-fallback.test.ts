import { describe, expect, it } from 'vitest'

import {
  getCarImageCandidates,
  getCarImageUrl,
  getSupabaseRenderUrl,
} from './car-image-fallback'

const SUPABASE_OBJECT_URL =
  'https://project.supabase.co/storage/v1/object/public/vehicle-listings/car/photo.jpeg'

const SUPABASE_RENDER_URL =
  'https://project.supabase.co/storage/v1/render/image/public/vehicle-listings/car/photo.jpeg'

describe('getSupabaseRenderUrl', () => {
  it('converte storage público em endpoint de render com WebP', () => {
    const result = getSupabaseRenderUrl(SUPABASE_OBJECT_URL, 800)
    expect(result).toBe(`${SUPABASE_RENDER_URL}?width=800&quality=72&format=webp&resize=contain`)
  })

  it('mantém a URL já transformada', () => {
    const already = `${SUPABASE_RENDER_URL}?width=800&quality=72&format=webp`
    expect(getSupabaseRenderUrl(already, 1200)).toBe(already)
  })

  it('ignora caminhos locais e origens desconhecidas', () => {
    expect(getSupabaseRenderUrl('/images/hero.jpg', 800)).toBeNull()
    expect(getSupabaseRenderUrl('https://cdn.example.com/photo.jpg', 800)).toBeNull()
    expect(getSupabaseRenderUrl(null, 800)).toBeNull()
  })

  it('respeita os limites de largura', () => {
    expect(getSupabaseRenderUrl(SUPABASE_OBJECT_URL, 10)).toContain('width=160')
    expect(getSupabaseRenderUrl(SUPABASE_OBJECT_URL, 99999)).toContain('width=2560')
  })
})

describe('getCarImageUrl', () => {
  it('aplica transformação por padrão', () => {
    expect(getCarImageUrl(SUPABASE_OBJECT_URL, 800)).toContain('/render/image/public/')
  })

  it('mantém original quando preferTransformed é false', () => {
    expect(getCarImageUrl(SUPABASE_OBJECT_URL, 800, undefined, false)).toBe(SUPABASE_OBJECT_URL)
  })
})

describe('getCarImageCandidates', () => {
  it('devolve versão otimizada e original como fallback', () => {
    const candidates = getCarImageCandidates([SUPABASE_OBJECT_URL], 800)
    expect(candidates).toHaveLength(2)
    expect(candidates[0]).toContain('/render/image/public/')
    expect(candidates[1]).toBe(SUPABASE_OBJECT_URL)
  })

  it('não duplica candidatos', () => {
    const candidates = getCarImageCandidates(['/assets/cars/onix.png', '/assets/cars/onix.png'])
    expect(candidates).toEqual(['/assets/cars/onix.png'])
  })
})
