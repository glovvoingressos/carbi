import { describe, expect, it, vi } from 'vitest'

import {
  computeFipeComparison,
  refreshListingFipePrices,
  type FipeRefreshRow,
  type FipeRefreshStore,
} from './fipe-refresh'

function row(overrides: Partial<FipeRefreshRow>): FipeRefreshRow {
  return {
    id: 'listing-1',
    brand: 'Volkswagen',
    model: 'T-Cross',
    version: '1.0 TSI',
    yearModel: 2021,
    price: 135000,
    fipePrice: 88167,
    fipeReferenceMonth: 'setembro de 2026',
    ...overrides,
  }
}

function store(rows: FipeRefreshRow[]) {
  const updates: Array<{ id: string; values: Parameters<FipeRefreshStore['updateListingFipe']>[1] }> = []
  const fake: FipeRefreshStore = {
    listActiveCarListings: vi.fn(async () => rows),
    updateListingFipe: vi.fn(async (id, values) => {
      updates.push({ id, values })
    }),
  }
  return { fake, updates }
}

describe('computeFipeComparison', () => {
  it('calcula diferença e percentual em relação à FIPE', () => {
    expect(computeFipeComparison(135000, 90000)).toEqual({
      differenceValue: 45000,
      differencePercent: 50,
    })
    expect(computeFipeComparison(100000, 110000)).toEqual({
      differenceValue: -10000,
      differencePercent: -9.091,
    })
  })
})

describe('refreshListingFipePrices', () => {
  it('atualiza o grupo quando a FIPE responde e preserva quem não encontrou', async () => {
    const { fake, updates } = store([
      row({ id: 'vw-1' }),
      row({ id: 'vw-2', price: 120000, fipePrice: null, fipeReferenceMonth: null }),
      row({
        id: 'fiat-1',
        brand: 'Fiat',
        model: 'Argo',
        version: null,
        yearModel: 2020,
        price: 70000,
        fipePrice: 55000,
        fipeReferenceMonth: 'agosto de 2026',
      }),
    ])

    const summary = await refreshListingFipePrices({
      store: fake,
      delayMs: 0,
      lookup: async (item) => {
        if (item.brand === 'Fiat') return null
        return { price: 90000, referenceMonth: 'outubro de 2026' }
      },
    })

    expect(summary.total).toBe(3)
    expect(summary.groups).toBe(2)
    expect(summary.updated).toBe(2)
    expect(summary.skipped).toBe(1)
    expect(summary.failed).toBe(0)
    expect(summary.referenceMonth).toBe('outubro de 2026')

    expect(updates).toHaveLength(2)
    expect(updates[0]).toEqual({
      id: 'vw-1',
      values: {
        fipe_price: 90000,
        fipe_reference_month: 'outubro de 2026',
        fipe_difference_value: 45000,
        fipe_difference_percent: 50,
      },
    })
    // Fiat não entrou em update: mantém a referência antiga do anúncio.
    expect(updates.some((update) => update.id === 'fiat-1')).toBe(false)
  })

  it('não regrava quando o valor e a referência já são os atuais', async () => {
    const { fake, updates } = store([
      row({
        id: 'vw-1',
        price: 120000,
        fipePrice: 100000,
        fipeReferenceMonth: 'outubro de 2026',
      }),
    ])

    const summary = await refreshListingFipePrices({
      store: fake,
      delayMs: 0,
      lookup: async () => ({ price: 100000, referenceMonth: 'outubro de 2026' }),
    })

    expect(summary.unchanged).toBe(1)
    expect(summary.updated).toBe(0)
    expect(updates).toHaveLength(0)
  })

  it('conta falha de update sem interromper os demais anúncios', async () => {
    const rows = [
      row({ id: 'vw-1' }),
      row({ id: 'vw-2', price: 120000, fipePrice: null, fipeReferenceMonth: null }),
    ]
    const updates: string[] = []
    const fake: FipeRefreshStore = {
      listActiveCarListings: async () => rows,
      updateListingFipe: async (id) => {
        if (id === 'vw-1') throw new Error('falhou')
        updates.push(id)
      },
    }

    const summary = await refreshListingFipePrices({
      store: fake,
      delayMs: 0,
      lookup: async () => ({ price: 90000, referenceMonth: 'outubro de 2026' }),
    })

    expect(summary.failed).toBe(1)
    expect(summary.updated).toBe(1)
    expect(updates).toEqual(['vw-2'])
  })
})
