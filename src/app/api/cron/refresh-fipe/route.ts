import { NextResponse } from 'next/server'

import { refreshListingFipePrices } from '@/lib/fipe-refresh'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

function unauthorized() {
  return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })
}

/**
 * Atualização mensal da FIPE dos carros ativos.
 *
 * A Vercel chama esta rota no começo de cada mês e envia o CRON_SECRET no
 * header Authorization. Em produção, sem o segredo configurado a rotina não
 * executa. Localmente, sem segredo, a rota pode ser testada manualmente.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET

  if (secret) {
    if (request.headers.get('authorization') !== `Bearer ${secret}`) return unauthorized()
  } else if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { error: 'CRON_SECRET não configurado.' },
      { status: 500 },
    )
  }

  try {
    const summary = await refreshListingFipePrices({ maxDurationMs: 50_000 })
    return NextResponse.json({ ok: true, ...summary })
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Falha ao atualizar a FIPE.' },
      { status: 500 },
    )
  }
}
