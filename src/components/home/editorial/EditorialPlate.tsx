'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Check, Loader2 } from 'lucide-react'

import { lookupPlateClient, savePlateLookup } from '@/lib/integrations/placaapi/client'
import { formatBRL } from '@/data/cars'

type FoundVehicle = {
  brand: string
  model: string
  version: string
  color: string
  year: number
  yearModel?: number
  fipePrice?: number | null
}

export default function EditorialPlate() {
  const router = useRouter()
  const [plate, setPlate] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [found, setFound] = useState<FoundVehicle | null>(null)

  function handlePlate(value: string) {
    setPlate(value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 7))
  }

  async function handleLookup() {
    if (plate.length < 7) {
      setError('A placa deve conter 7 caracteres.')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const data = await lookupPlateClient(plate)
      savePlateLookup(data)
      setFound({
        brand: data.marca,
        model: data.modelo,
        version: data.versao || '',
        color: data.cor,
        year: data.anoFabricacao,
        yearModel: data.anoModelo,
        fipePrice: data.fipe_price,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível consultar a placa agora.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="e-plate">
      <div className="e-plate-copy">
        <h2>O preço, <span className="e-muted">antes da conversa.</span></h2>
        <p>
          A placa revela marca, modelo, ano e a referência FIPE quando ela existe.
          Você só completa o resto.
        </p>
      </div>

      <div className="e-plate-form">
        <label htmlFor="e-plate-input">Placa do veículo</label>
        <div className="e-plate-entry">
          <div className="e-plate-field">
            <span className="e-plate-band">Brasil</span>
            <input
              id="e-plate-input"
              value={plate}
              onChange={(event) => handlePlate(event.target.value)}
              placeholder="ABC1D23"
              inputMode="text"
              autoComplete="off"
              maxLength={7}
              aria-describedby={error ? 'e-plate-error' : undefined}
            />
          </div>
          <button type="button" onClick={handleLookup} disabled={loading}>
            {loading ? <Loader2 size={17} className="e-spin" aria-hidden="true" /> : <Check size={17} aria-hidden="true" />}
            {loading ? 'Consultando' : 'Consultar'}
          </button>
        </div>

        {error ? <p className="e-plate-error" id="e-plate-error" role="alert">{error}</p> : null}

        {found ? (
          <div className="e-plate-result">
            <div>
              <span className="e-result-label">Veículo identificado</span>
              <strong>{found.brand} {found.model}</strong>
              <span>{found.version || found.color} · {found.yearModel || found.year}</span>
            </div>
            {found.fipePrice ? (
              <div className="e-result-price">
                <span>FIPE</span>
                <strong>{formatBRL(found.fipePrice)}</strong>
              </div>
            ) : null}
            <button type="button" className="e-result-cta" onClick={() => router.push('/anunciar-carro/fluxo')}>
              Anunciar este carro
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
