'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'motion/react'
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

const DEMO_PLATE = 'ABC1D23'
const DEMO_VEHICLE: FoundVehicle = {
  brand: 'CAOA Chery',
  model: 'Tiggo 7 Pro PHEV',
  version: 'Super Hybrid',
  color: 'Prata',
  year: 2027,
  yearModel: 2027,
  fipePrice: 189024,
}

export default function EditorialPlate() {
  const router = useRouter()
  const [plate, setPlate] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [found, setFound] = useState<FoundVehicle | null>(null)
  const [demoPlate, setDemoPlate] = useState('')
  const [demoFound, setDemoFound] = useState<FoundVehicle | null>(null)
  const [demoLoading, setDemoLoading] = useState(false)
  const [demoActive, setDemoActive] = useState(false)

  const formRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const timers = useRef<number[]>([])
  const cancelled = useRef(false)
  const started = useRef(false)
  const interacted = useRef(false)

  function stopDemo() {
    cancelled.current = true
    timers.current.forEach((timer) => window.clearTimeout(timer))
    timers.current = []
    setDemoActive(false)
    setDemoPlate('')
    setDemoFound(null)
    setDemoLoading(false)
  }

  useEffect(() => {
    const form = formRef.current
    if (!form) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started.current || interacted.current) return
        started.current = true
        observer.disconnect()
        cancelled.current = false
        setDemoActive(true)

        const schedule = (fn: () => void, ms: number) => {
          timers.current.push(window.setTimeout(fn, ms))
        }

        DEMO_PLATE.split('').forEach((_, index) => {
          schedule(() => {
            if (!cancelled.current) setDemoPlate(DEMO_PLATE.slice(0, index + 1))
          }, 420 + index * 130)
        })

        const typedAt = 420 + DEMO_PLATE.length * 130

        schedule(() => {
          if (!cancelled.current) setDemoLoading(true)
        }, typedAt + 260)

        schedule(() => {
          if (cancelled.current) return
          setDemoLoading(false)
          setDemoFound(DEMO_VEHICLE)
        }, typedAt + 1160)
      },
      { threshold: 0.45 },
    )

    observer.observe(form)

    return () => {
      observer.disconnect()
      cancelled.current = true
      timers.current.forEach((timer) => window.clearTimeout(timer))
    }
  }, [])

  function handlePlate(value: string) {
    interacted.current = true
    stopDemo()
    setPlate(value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 7))
  }

  async function handleLookup() {
    interacted.current = true
    stopDemo()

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
      window.setTimeout(() => {
        router.push('/anunciar-carro/fluxo')
      }, 1100)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível consultar a placa agora.')
    } finally {
      setLoading(false)
    }
  }

  const displayed = found ?? demoFound
  const isBusy = loading || demoLoading
  const showDemoTag = demoActive || (demoFound !== null && !found)

  return (
    <div className="e-plate">
      <div className="e-plate-copy">
        <h2>Faça seu anúncio. <span className="e-muted">Comece pela placa.</span></h2>
        <p>
          Digite a placa e a gente busca marca, modelo, ano e a referência FIPE.
          Em seguida você já entra no fluxo do anúncio com tudo preenchido.
        </p>
      </div>

      <div className="e-plate-form" ref={formRef}>
        <label htmlFor="e-plate-input">
          Placa do veículo
          {showDemoTag ? (
            <span className="e-plate-demo">
              <span aria-hidden="true" />
              exemplo
            </span>
          ) : null}
        </label>

        <div className="e-plate-entry">
          <div className={`e-plate-field ${demoActive ? 'is-demo' : ''}`}>
            <span className="e-plate-band">Brasil</span>
            <input
              ref={inputRef}
              id="e-plate-input"
              name="plate"
              value={plate || demoPlate}
              onChange={(event) => handlePlate(event.target.value)}
              onFocus={() => {
                if (demoActive || demoFound) stopDemo()
                interacted.current = true
              }}
              placeholder="ABC1D23"
              inputMode="text"
              autoComplete="off"
              spellCheck={false}
              maxLength={7}
              aria-describedby={error ? 'e-plate-error' : undefined}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              if (demoActive || demoFound) {
                stopDemo()
                inputRef.current?.focus()
                return
              }
              void handleLookup()
            }}
            disabled={isBusy}
          >
            {isBusy ? <Loader2 size={17} className="e-spin" aria-hidden="true" /> : <Check size={17} aria-hidden="true" />}
            {isBusy ? 'Buscando…' : 'Buscar e continuar'}
          </button>
        </div>

        {error ? <p className="e-plate-error" id="e-plate-error" role="alert">{error}</p> : null}

        <AnimatePresence mode="wait">
          {displayed ? (
            <motion.div
              key={found ? 'found' : 'demo'}
              className="e-plate-result"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <div>
                <span className="e-result-label">
                  {found ? 'Veículo encontrado · abrindo o anúncio' : 'Exemplo de consulta · dados puxados pela placa'}
                </span>
                <strong>{displayed.brand} {displayed.model}</strong>
                <span>{displayed.version || displayed.color} · {displayed.yearModel || displayed.year}</span>
              </div>
              {displayed.fipePrice ? (
                <div className="e-result-price">
                  <span>FIPE</span>
                  <strong>{formatBRL(displayed.fipePrice)}</strong>
                </div>
              ) : null}
              <button type="button" className="e-result-cta" onClick={() => router.push('/anunciar-carro/fluxo')}>
                Continuar anúncio agora
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  )
}
