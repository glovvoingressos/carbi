import type { SupabaseClient } from '@supabase/supabase-js'

import { getFipePrice } from '@/lib/fipe-api'
import { parseFipePriceToNumber } from '@/lib/marketplace'
import { getSupabaseAdminClient } from '@/lib/supabase-server'

export type FipeRefreshRow = {
  id: string
  brand: string
  model: string
  version: string | null
  yearModel: number
  price: number
  fipePrice: number | null
  fipeReferenceMonth: string | null
}

export type FipeLookupResult = {
  price: number
  referenceMonth: string | null
}

export type FipeRefreshStore = {
  listActiveCarListings: (limit: number) => Promise<FipeRefreshRow[]>
  updateListingFipe: (
    id: string,
    values: {
      fipe_price: number
      fipe_reference_month: string | null
      fipe_difference_value: number
      fipe_difference_percent: number | null
    },
  ) => Promise<void>
}

export type FipeRefreshSummary = {
  total: number
  groups: number
  updated: number
  unchanged: number
  skipped: number
  failed: number
  referenceMonth: string | null
  truncated: boolean
}

const DEFAULT_LOOKUP = async (row: FipeRefreshRow): Promise<FipeLookupResult | null> => {
  const detail = await getFipePrice(row.brand, row.model, row.yearModel, row.version || undefined)
  if (!detail?.price) return null
  const price = parseFipePriceToNumber(detail.price)
  if (!Number.isFinite(price) || price <= 0) return null
  return { price, referenceMonth: detail.referenceMonth || null }
}

export function computeFipeComparison(askingPrice: number, fipePrice: number) {
  const differenceValue = Math.round((askingPrice - fipePrice) * 100) / 100
  const differencePercent = fipePrice > 0
    ? Math.round((differenceValue / fipePrice) * 100 * 1000) / 1000
    : null
  return { differenceValue, differencePercent }
}

function groupKey(row: FipeRefreshRow) {
  return [row.brand.trim().toLowerCase(), row.model.trim().toLowerCase(), row.yearModel, row.version?.trim().toLowerCase() || ''].join('|')
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function createSupabaseFipeRefreshStore(supabase: SupabaseClient): FipeRefreshStore {
  return {
    async listActiveCarListings(limit) {
      const { data, error } = await supabase
        .from('vehicle_listings')
        .select('id, brand, model, version, year_model, price, fipe_price, fipe_reference_month')
        .eq('status', 'active')
        .eq('vehicle_type', 'car')
        .order('fipe_reference_month', { ascending: true, nullsFirst: true })
        .order('created_at', { ascending: false })
        .limit(limit)

      if (error) throw new Error(`Não foi possível listar os anúncios: ${error.message}`)

      return (data || []).map((row) => ({
        id: row.id,
        brand: row.brand,
        model: row.model,
        version: row.version,
        yearModel: Number(row.year_model),
        price: Number(row.price),
        fipePrice: row.fipe_price != null ? Number(row.fipe_price) : null,
        fipeReferenceMonth: row.fipe_reference_month ?? null,
      }))
    },

    async updateListingFipe(id, values) {
      const { error } = await supabase.from('vehicle_listings').update(values).eq('id', id)
      if (error) throw new Error(`Não foi possível atualizar o anúncio ${id}: ${error.message}`)
    },
  }
}

/**
 * Atualiza a referência FIPE de todos os carros ativos.
 *
 * A rotina é intencionalmente tolerante a falhas: quando a FIPE não devolve o
 * veículo, o anúncio mantém a referência e o valor que já tinha. Assim nenhum
 * anúncio fica "sem FIPE" por causa de uma instabilidade da API.
 */
export async function refreshListingFipePrices(options: {
  store?: FipeRefreshStore
  lookup?: (row: FipeRefreshRow) => Promise<FipeLookupResult | null>
  delayMs?: number
  maxDurationMs?: number
  limit?: number
} = {}): Promise<FipeRefreshSummary> {
  const supabase = options.store ? null : getSupabaseAdminClient()
  if (!options.store && !supabase) {
    throw new Error('Supabase service role não configurado para atualizar a FIPE.')
  }

  const store = options.store || createSupabaseFipeRefreshStore(supabase!)
  const lookup = options.lookup || DEFAULT_LOOKUP
  const delayMs = options.delayMs ?? 140
  const maxDurationMs = options.maxDurationMs ?? 240_000
  const limit = options.limit ?? 500

  const rows = await store.listActiveCarListings(limit)
  const groups = new Map<string, FipeRefreshRow[]>()
  for (const row of rows) {
    const key = groupKey(row)
    const current = groups.get(key)
    if (current) current.push(row)
    else groups.set(key, [row])
  }

  const deadline = Date.now() + maxDurationMs
  const summary: FipeRefreshSummary = {
    total: rows.length,
    groups: groups.size,
    updated: 0,
    unchanged: 0,
    skipped: 0,
    failed: 0,
    referenceMonth: null,
    truncated: false,
  }

  let first = true
  for (const group of groups.values()) {
    if (Date.now() > deadline) {
      summary.truncated = true
      summary.skipped += group.length
      continue
    }

    if (!first && delayMs > 0) await sleep(delayMs)
    first = false

    let result: FipeLookupResult | null = null
    try {
      result = await lookup(group[0])
    } catch {
      result = null
    }

    if (!result) {
      summary.skipped += group.length
      continue
    }

    summary.referenceMonth = summary.referenceMonth || result.referenceMonth

    for (const row of group) {
      const { differenceValue, differencePercent } = computeFipeComparison(row.price, result.price)
      const unchanged =
        row.fipePrice === result.price &&
        row.fipeReferenceMonth === result.referenceMonth

      if (unchanged) {
        summary.unchanged += 1
        continue
      }

      try {
        await store.updateListingFipe(row.id, {
          fipe_price: result.price,
          fipe_reference_month: result.referenceMonth,
          fipe_difference_value: differenceValue,
          fipe_difference_percent: differencePercent,
        })
        summary.updated += 1
      } catch {
        summary.failed += 1
      }
    }
  }

  return summary
}
