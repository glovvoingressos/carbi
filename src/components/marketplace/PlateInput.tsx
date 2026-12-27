'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Car, MagicStar, Refresh2, SearchNormal, TickCircle, TrendUp, Warning2 } from 'iconsax-react'
import { IconsaxIcon } from '@/components/ui/iconsax-icon'
import { lookupPlateClient } from '@/lib/integrations/placaapi/client'
import { formatBRL } from '@/data/cars'

interface PlateInputProps {
  onPlateFound: (data: {
    brand: string
    model: string
    year: number
    yearModel: number
    color: string
    fuel: string
    engine: string
    horsepower: string
    transmission: string
    bodyType: string
    plate: string
    version: string
    fipePrice?: number | null
    fipeReference?: string | null
    truck_type?: string | null
    load_capacity?: number | null
    axles?: number | null
    truck_body_type?: string | null
    cabin_type?: string | null
    pbt?: number | null
    cmt?: number | null
    truck_category?: string | null
    structured_data?: Record<string, unknown>
  }) => void
}

export default function PlateInput({ onPlateFound }: PlateInputProps) {
  const [plate, setPlate] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [vehicleData, setVehicleData] = useState<{
    brand: string
    model: string
    year: number
    yearModel?: number
    color: string
    fuel?: string
    version?: string
    fipePrice?: number | null
  } | null>(null)

  const formatPlate = (v: string) => {
    return v.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 7)
  }

  const handleLookup = async () => {
    if (plate.length < 7) { setError('A placa deve conter 7 caracteres'); return }
    setLoading(true); setError(null); setSuccess(false)
    try {
      const data = await lookupPlateClient(plate)
      setSuccess(true)
      setVehicleData({
        brand: data.marca,
        model: data.modelo,
        year: data.anoFabricacao,
        yearModel: data.anoModelo,
        color: data.cor,
        fuel: data.combustivel,
        version: data.versao || undefined,
        fipePrice: data.fipe_price
      })
      onPlateFound({
        brand: data.marca,
        model: data.modelo,
        year: data.anoFabricacao,
        yearModel: data.anoModelo || data.anoFabricacao,
        color: data.cor,
        fuel: data.combustivel,
        engine: data.cilindradas || '',
        horsepower: data.potencia || '',
        transmission: data.cambio || 'Automático',
        bodyType: data.tipoVeiculo || 'Hatch',
        plate: data.placa || plate,
        version: data.versao || '',
         fipePrice: data.fipe_price || null,
         fipeReference: data.fipe_reference_month || null,
         truck_type: data.tipoVeiculo,
         truck_body_type: data.structured_data.truck_body_type as string | null,
         load_capacity: data.capacidadeCarga,
         axles: data.numeroEixos,
         cabin_type: data.tipoCabine,
         pbt: data.pbt,
         cmt: data.cmt,
         truck_category: data.categoria,
         structured_data: data.structured_data,
       })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao consultar placa. Verifique os dados e tente novamente.')
    } finally { setLoading(false) }
  }

  return (
    <div className="plate-input space-y-3">
      <div className="plate-input-head flex items-center gap-2">
        <div className="plate-input-head-icon w-7 h-7 rounded-full bg-[#F2F2EF] flex items-center justify-center shrink-0">
          <IconsaxIcon icon={MagicStar} size={14} className="w-3.5 h-3.5 text-[#111110]" />
        </div>
        <div>
          <h4 className="plate-input-title text-xs font-semibold text-[#1A1A1A]">Preencher pela placa</h4>
        </div>
      </div>

      <div className="plate-input-box bg-white rounded-none border border-[#E9E9E4] p-4">
        <div className="plate-input-note flex items-center gap-2 mb-3 p-2.5 rounded-none bg-[#F9F9F9] border border-[#E9E9E4]">
          <IconsaxIcon icon={Warning2} size={14} className="w-3.5 h-3.5 text-[#3f3f3c] shrink-0" />
          <p className="text-xs text-[#3f3f3c]" style={{ fontSize: '12px' }}>A placa é usada apenas para preencher os dados do veículo. Ela <strong>não será publicada</strong> no anúncio.</p>
        </div>

        <div className="plate-input-row flex flex-col sm:flex-row items-stretch gap-3">
          <div className="relative flex-1">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 pointer-events-none">
              <IconsaxIcon icon={Car} size={16} className="w-4 h-4 text-[#6b6b68]" />
              <span className="text-xs font-semibold text-[#6b6b68]">BR</span>
            </div>
            <label htmlFor="listing-plate" className="sr-only">Placa do veículo</label>
            <input
              id="listing-plate"
              type="text"
              value={plate}
              onChange={(e) => { setPlate(formatPlate(e.target.value)); setError(null); setSuccess(false); setVehicleData(null) }}
              onKeyDown={(e) => { if (e.key === 'Enter' && !loading && plate.length === 7) handleLookup() }}
              placeholder="ABC1D23"
              maxLength={7}
              disabled={loading}
              className="plate-input-field w-full h-10 pl-16 pr-4 rounded-none bg-white border border-[#d7d7d2] text-sm font-mono font-semibold tracking-wider text-[#1d1d1f] placeholder:text-[#8a8a86] focus:outline-none focus:border-[#111110] focus:ring-2 focus:ring-[#111110]/10 transition-all uppercase"
            />
          </div>

          <button
            type="button"
            onClick={handleLookup}
            disabled={loading || plate.length < 7}
            className="plate-input-submit flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-none bg-[#111110] px-5 text-xs font-semibold text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:bg-[#F2F2EF] disabled:text-[#8a8a86]"
          >
            {loading ? <IconsaxIcon icon={Refresh2} size={14} className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <IconsaxIcon icon={SearchNormal} size={14} className="w-3.5 h-3.5" aria-hidden="true" />}
            {loading ? 'Consultando…' : 'Buscar'}
          </button>
        </div>

        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              role="alert"
              aria-live="assertive"
              className="overflow-hidden"
            >
              <div className="flex items-center gap-2 mt-3 p-2.5 rounded-lg bg-red-50 text-red-600 text-xs">
                <IconsaxIcon icon={Warning2} size={14} className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            </motion.div>
          )}

          {success && vehicleData && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
              role="status"
              aria-live="polite"
            >
              <div className="mt-3 p-3 rounded-none bg-[#F2F2EF] space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <IconsaxIcon icon={TickCircle} size={14} className="w-3.5 h-3.5 text-[#111110]" />
                    <span className="text-sm font-semibold text-[#1A1A1A]">{vehicleData.brand} {vehicleData.model}</span>
                  </div>
                  <span className="text-xs font-semibold text-[#111110] bg-[#111110] px-2 py-0.5 rounded-none text-white">
                    Preenchido
                  </span>
                </div>

<div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#3f3f3c]">
                   <span>Ano: <strong>{vehicleData.year}{vehicleData.yearModel ? `/${vehicleData.yearModel}` : ''}</strong></span>
                   {vehicleData.version && <span>Versão: <strong>{vehicleData.version}</strong></span>}
                   <span>Cor: <strong>{vehicleData.color}</strong></span>
                   {vehicleData.fuel && <span>Combustível: <strong>{vehicleData.fuel}</strong></span>}
                 </div>

                {vehicleData.fipePrice != null && vehicleData.fipePrice > 0 && (
                  <div className="flex items-center gap-1.5 pt-2 border-t border-[#E9E9E4] text-[#111110] text-xs font-semibold">
                    <IconsaxIcon icon={TrendUp} size={14} className="w-3 h-3" />
                    <span>FIPE: {formatBRL(vehicleData.fipePrice)}</span>
                  </div>
                )}

                <p className="text-xs text-[#111110] mt-1">
                  ✓ Campos vazios foram preenchidos automaticamente
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
