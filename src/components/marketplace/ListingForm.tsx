'use client'

import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  Loader2,
  ArrowRight,
  ArrowLeft,
  ImagePlus,
  MoveLeft,
  MoveRight,
  Trash2,
  Check,
  Calendar,
  Camera,
  Car,
  ClipboardCheck,
  Gauge,
  MapPin,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react'
import Link from 'next/link'
import type { FipeResult } from '@/lib/fipe-api'
import { getSupabaseBrowserClient, isSupabaseBrowserConfigured } from '@/lib/supabase-browser'
import { trackEvent } from '@/lib/analytics'
import { clearPlateLookup, lookupPlateClient, readPlateLookup } from '@/lib/integrations/placaapi/client'
import type { PlacaApiResponse } from '@/lib/integrations/placaapi/types'
import PlateInput from '@/components/marketplace/PlateInput'
import ListingStepper from '@/components/marketplace/ListingStepper'
import ListingLivePreview from '@/components/marketplace/ListingLivePreview'
import {
  ACCOUNT_INITIAL,
  ACCOUNT_INPUT_IDS,
  formatCPF,
  formatPhone,
  getAccountErrors as getAccountErrorsShared,
  type AccountField,
} from '@/components/marketplace/account-fields'
import {
  LISTING_ALLOWED_TYPES,
  LISTING_MAX_IMAGES,
  LISTING_MAX_IMAGE_SIZE_MB,
  buildFipeSnapshot,
  buildFipeResultFromPlateLookup,
  getListingImageRejection,
  getFipeComparison,
  normalizeOptionalItems,
  normalizePlateFinal,
  formatBrazilianInt,
  parseBrazilianInt,
  parseMoneyInputToNumber,
} from '@/lib/marketplace'
import { formatBRL } from '@/data/cars'
import { enrichVehicle } from '@/lib/vehicle-enrichment'
import { brandsAreEquivalent } from '@/lib/brand-normalization'
import { parseDescription } from '@/lib/format-description'
import { FUEL_OPTIONS, TRANSMISSION_OPTIONS } from '@/lib/vehicle-filter-normalization'
import {
  LISTING_DRAFT_KEY,
  clearListingDraftImages,
  loadListingDraftImages,
  parseListingDraft,
  saveListingDraftImages,
  serializeListingDraft,
} from '@/lib/listing-draft'

// Format price input: 123456 -> 123.456 (reais)
const formatPriceInput = (value: string): string => {
  const numbers = value.replace(/\D/g, '')
  if (!numbers) return ''
  const num = parseInt(numbers, 10)
  return num.toLocaleString('pt-BR')
}

// Parse formatted price: 123.456 -> 123456 (number as string, reais)
const parsePriceInput = (value: string): string => {
  const cleaned = value.replace(/\./g, '').replace(',', '.')
  const num = parseFloat(cleaned)
  if (isNaN(num) || num < 0) return ''
  return String(num)
}

interface UploadImageItem {
  id: string
  file: File
  previewUrl: string
}

type ImageUploadProgress = {
  completed: number
  total: number
  currentImage: number | null
  phase: 'uploading' | 'saving'
}

function ImageUploadStatus({ progress }: { progress: ImageUploadProgress }) {
  const percent = progress.phase === 'saving'
    ? 100
    : Math.round((progress.completed / progress.total) * 100)
  const message = progress.phase === 'saving'
    ? 'Fotos enviadas. Salvando o anúncio…'
    : progress.currentImage
      ? `Enviando foto ${progress.currentImage} de ${progress.total}`
      : `${progress.completed} de ${progress.total} fotos enviadas`

  return (
    <div className="rounded-xl border border-[#E5E5E5] bg-white px-4 py-3 text-left" role="status" aria-live="polite">
      <div className="mb-2 flex items-center justify-between gap-3 text-xs font-semibold text-[#333]">
        <span>{message}</span>
        <span>{percent}%</span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-[#EAEAEA]"
        role="progressbar"
        aria-label="Progresso do envio das fotos"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={message}
      >
        <div className="h-full rounded-full bg-[#0071e3] transition-[width] duration-300" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

type PlateFormData = {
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
  truck_body_type?: string | null
  load_capacity?: number | null
  axles?: number | null
  cabin_type?: string | null
  pbt?: number | null
  cmt?: number | null
  truck_category?: string | null
  structured_data?: Record<string, unknown>
}

interface FormState {
  vehicle_type: 'car' | 'truck'
  title: string
  brand: string
  model: string
  version: string
  year: string
  yearModel: string
  mileage: string
  price: string
  transmission: string
  fuel: string
  color: string
  bodyType: string
  city: string
  state: string
  description: string
  optionalItems: string
  engine: string
  horsepower: string
  plateFinal: string
  doors: string
  vin: string
  truck_type: string
  load_capacity: string
  axles: string
  truck_body_type: string
  cabin_type: string
  pbt: string
  cmt: string
  truck_category: string
  structured_data: Record<string, unknown>
}

interface CatalogCar {
  brand: string
  model: string
  version: string
  year: number
  transmission?: string
  engineType?: string
  displacement?: string
  horsepower?: number
  torque?: number
  category?: string
  segment?: string
  fuelEconomyCityGas?: number
  fuelEconomyRoadGas?: number
}

interface TechnicalSnapshot {
  engine: string
  horsepower: string
  torque: string
  fuel: string
  transmission: string
  consumption: string
  category: string
}

const INITIAL_STATE: FormState = {
  vehicle_type: 'car',
  title: '',
  brand: '',
  model: '',
  version: '',
  year: '',
  yearModel: '',
  mileage: '',
  price: '',
  transmission: '',
  fuel: '',
  color: '',
  bodyType: '',
  city: '',
  state: '',
  description: '',
  optionalItems: '',
  engine: '',
  horsepower: '',
  plateFinal: '',
  doors: '',
  vin: '',
  truck_type: '',
  load_capacity: '',
  axles: '',
  truck_body_type: '',
  cabin_type: '',
  pbt: '',
  cmt: '',
  truck_category: '',
  structured_data: {},

}

const EMPTY_TECHNICAL: TechnicalSnapshot = {
  engine: 'Não informado',
  horsepower: 'Não informado',
  torque: 'Não informado',
  fuel: 'Não informado',
  transmission: 'Não informado',
  consumption: 'Não informado',
  category: 'Não informado',
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function inferTransmissionFromText(value: string): string {
  const n = normalize(value)
  if (n.includes('cvt')) return 'CVT'
  if (n.includes('aut') || n.includes('automatic')) return 'Automático'
  if (n.includes('manual')) return 'Manual'
  if (n.includes('automatizado')) return 'Automatizado'
  return 'Não informado'
}

function inferEngineFromText(value: string): string {
  const n = value.trim()
  const match = n.match(/\b\d(?:[.,]\d)\b/)
  return match ? `${match[0].replace(',', '.')}${/\bturbo\b/i.test(n) ? ' Turbo' : ''}` : 'Não informado'
}

function inferCategoryFromModel(model: string): string {
  const n = normalize(model)
  if (n.includes('suv') || n.includes('cross') || n.includes('tracker') || n.includes('compass')) return 'SUV'
  if (n.includes('3008') || n.includes('2008') || n.includes('q3') || n.includes('q5') || n.includes('q8')) return 'SUV'
  if (n.includes('sedan') || n.includes('plus')) return 'Sedan'
  if (n.includes('toro') || n.includes('strada') || n.includes('hilux') || n.includes('ranger') || n.includes('s10')) return 'Picape'
  if (n.includes('hatch') || n.includes('onix') || n.includes('polo') || n.includes('argo') || n.includes('208')) return 'Hatch'
  return 'Não informado'
}

function extractVersionFromFipeModel(fullModelName: string, selectedModelName: string): string {
  const full = fullModelName.trim()
  const model = selectedModelName.trim()
  if (!full) return ''
  if (!model) return full

  const escaped = model.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const directStrip = full.replace(new RegExp(`^${escaped}\\s*[-–]?\\s*`, 'i'), '').trim()
  if (directStrip && directStrip.length < full.length) return directStrip

  const fullNorm = normalize(full)
  const modelNorm = normalize(model)
  if (fullNorm === modelNorm) return ''
  if (fullNorm.startsWith(`${modelNorm} `)) {
    return full.slice(model.length).trim()
  }

  return full
}

const BRAZIL_UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const

function withSelectOption(options: readonly string[], value: string): string[] {
  if (!value) return [...options]
  const match = options.find((option) => normalize(option) === normalize(value))
  return match ? [...options] : [value, ...options]
}

function canonicalOption(options: readonly string[], value: string): string {
  return options.find((option) => normalize(option) === normalize(value)) || value
}

function authHeader(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

export default function ListingForm({ vehicleType = 'car' }: { vehicleType?: 'car' | 'truck' }) {
  const supabaseReady = isSupabaseBrowserConfigured()
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(1)
  const [listingSubStep, setListingSubStep] = useState(1)
  const [stepDirection, setStepDirection] = useState(1)
  const shouldReduceMotion = useReducedMotion()
  const [form, setForm] = useState<FormState>({ ...INITIAL_STATE, vehicle_type: vehicleType })
  const [images, setImages] = useState<UploadImageItem[]>([])

  const [fipeResult, setFipeResult] = useState<FipeResult | null>(null)
  const [catalogCars, setCatalogCars] = useState<CatalogCar[]>([])
  const [technical, setTechnical] = useState<TechnicalSnapshot>(EMPTY_TECHNICAL)
  const plateFipeLookupRef = useRef(false)
  // Placa completa fica só em memória até o envio; o anúncio público recebe
  // apenas o último caractere e a placa completa vai para o cofre privado.
  const privatePlateRef = useRef('')

  const [sessionReady, setSessionReady] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [fipeLoading, setFipeLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [imageUploadProgress, setImageUploadProgress] = useState<ImageUploadProgress | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [account, setAccount] = useState(ACCOUNT_INITIAL)
  const [accountEmailExists, setAccountEmailExists] = useState(false)
  const [validationDetails, setValidationDetails] = useState<string[]>([])
  const [imageErrors, setImageErrors] = useState<string[]>([])
  const [manualVehicleMode, setManualVehicleMode] = useState(false)
  const [titleTouched, setTitleTouched] = useState(false)
  const [isDraggingImages, setIsDraggingImages] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<string, boolean>>>({})
  const [accountErrors, setAccountErrors] = useState<Partial<Record<keyof typeof ACCOUNT_INITIAL, string>>>({})
  const draftHydrated = useRef(false)
  const stepHeadingRef = useRef<HTMLHeadingElement | null>(null)
  const [draftReady, setDraftReady] = useState(false)

  const resolveCatalogModelName = (brandName: string, rawModelName: string): string => {
    const normalizedRaw = normalize(rawModelName)
    const brandNorm = normalize(brandName)
    if (!normalizedRaw) return rawModelName

    const modelOptions = Array.from(
      new Set(
        catalogCars
          .filter((car) => normalize(car.brand || '') === brandNorm)
          .map((car) => String(car.model || '').trim())
          .filter(Boolean),
      ),
    )

    const ranked = modelOptions
      .map((model) => ({ model, n: normalize(model) }))
      .filter((item) => item.n && normalizedRaw.includes(item.n))
      .sort((a, b) => b.n.length - a.n.length)

    return ranked[0]?.model || rawModelName
  }

  useEffect(() => {
    let cancelled = false
    const restoreDraft = async () => {
      let parsed: { form: FormState; currentStep: number; listingSubStep: number; manualVehicleMode?: boolean } | null = null
      try {
        parsed = parseListingDraft<FormState>(localStorage.getItem(LISTING_DRAFT_KEY))
      } catch {
        // Continue with an empty draft when browser storage is unavailable.
      }
      if (parsed && !cancelled) {
        setForm({ ...INITIAL_STATE, ...parsed.form, plateFinal: normalizePlateFinal(parsed.form.plateFinal) || '' })
        setCurrentStep(parsed.currentStep)
        setListingSubStep(parsed.listingSubStep)
        setManualVehicleMode(parsed.manualVehicleMode === true)
      }

      try {
        const savedImages = await loadListingDraftImages()
        if (cancelled) return
        setImages(savedImages.map((image) => ({
          id: image.id,
          file: new File([image.blob], image.name, { type: image.type, lastModified: image.lastModified }),
          previewUrl: URL.createObjectURL(image.blob),
        })))
      } catch {
        // A browser without IndexedDB can still recover the text fields.
      } finally {
        if (!cancelled) {
          draftHydrated.current = true
          setDraftReady(true)
        }
      }
    }

    void restoreDraft()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!draftReady) return
    const queryPlate = new URLSearchParams(window.location.search).get('placa')
    let cached: PlacaApiResponse | null = null

    try {
      cached = readPlateLookup()
    } catch {
      cached = null
    }

    const plate = queryPlate || cached?.placa || ''
    if (!plate) return

    // Keep backwards compatibility with old links, but remove the sensitive
    // value from the visible URL as soon as the flow is opened.
    if (queryPlate) {
      const url = new URL(window.location.href)
      url.searchParams.delete('placa')
      window.history.replaceState(window.history.state, '', url)
    }

    const applyData = (data: PlacaApiResponse) => {
      privatePlateRef.current = data.placa || plate
      setForm((prev) => ({
        ...prev,
        brand: data.marca,
        model: data.modelo,
        version: data.versao || prev.version,
        year: data.anoFabricacao ? String(data.anoFabricacao) : prev.year,
        yearModel: (data.anoModelo || data.anoFabricacao) ? String(data.anoModelo || data.anoFabricacao) : prev.yearModel,
        color: data.cor,
        fuel: data.combustivel || prev.fuel,
        engine: data.cilindradas || prev.engine,
        horsepower: data.potencia || prev.horsepower,
        transmission: data.cambio || 'Automático',
        bodyType: data.tipoVeiculo || prev.bodyType,
        plateFinal: normalizePlateFinal(data.placa || plate) || '',
      }))
      const nextFipeResult = data.fipe_price && data.fipe_price > 0
        ? buildFipeResultFromPlateLookup({
          brand: data.marca,
          model: data.modelo,
          yearModel: data.anoModelo || data.anoFabricacao,
          fuel: data.combustivel || '',
          plate: data.placa || plate,
          fipePrice: data.fipe_price,
          fipeReference: data.fipe_reference_month,
        })
        : null
      plateFipeLookupRef.current = Boolean(nextFipeResult)
      setFipeResult(nextFipeResult)
      setStepDirection(1)
      setListingSubStep(2)
    }

    try {
      if (cached) {
        applyData(cached)
        return
      }
      void lookupPlateClient(plate)
        .then((data) => {
          if (data?.marca) applyData(data)
        })
        .catch(() => {
          setError('Não conseguimos consultar essa placa agora. Você pode preencher os dados manualmente.')
        })
    } catch {
      // ignore malformed cache
    }
  }, [draftReady])

  useEffect(() => {
    if (!draftHydrated.current) return
    const timeout = window.setTimeout(() => {
      try {
        localStorage.setItem(LISTING_DRAFT_KEY, serializeListingDraft({ form, currentStep, listingSubStep, manualVehicleMode }))
      } catch {
        // Private browsing or a full storage quota should not block publishing.
      }
      void saveListingDraftImages(images.map((image) => ({
        id: image.id,
        name: image.file.name,
        type: image.file.type,
        lastModified: image.file.lastModified,
        blob: image.file,
      }))).catch(() => undefined)
    }, 250)
    return () => window.clearTimeout(timeout)
  }, [form, currentStep, listingSubStep, manualVehicleMode, images])

  useEffect(() => {
    if (!draftHydrated.current) return
    const url = new URL(window.location.href)
    url.searchParams.set('etapa', String(currentStep))
    url.searchParams.set('subetapa', String(listingSubStep))
    window.history.replaceState(window.history.state, '', url)
  }, [currentStep, listingSubStep])

  useEffect(() => {
    if (!draftReady) return
    const timeout = window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'auto' })
      stepHeadingRef.current?.focus({ preventScroll: true })
    }, 0)
    return () => window.clearTimeout(timeout)
  }, [currentStep, listingSubStep, draftReady])

  useEffect(() => {
    if (!supabaseReady) {
      setSessionReady(true)
      setIsAuthenticated(false)
      return
    }

    let unsubscribe: (() => void) | null = null

    const boot = async () => {
      const supabase = getSupabaseBrowserClient()
      const { data } = await supabase.auth.getSession()
      setIsAuthenticated(!!data.session)
      setSessionReady(true)

      const { data: authData } = supabase.auth.onAuthStateChange((_event: string, session: { access_token?: string; user?: { id?: string } } | null) => {
        setIsAuthenticated(!!session)
      })
      unsubscribe = () => authData.subscription.unsubscribe()
    }

    void boot()

    return () => {
      unsubscribe?.()
    }
  }, [supabaseReady])

  useEffect(() => {
    if (currentStep < 2) return
    const loadCatalogCars = async () => {
      try {
        const response = await fetch('/api/cars')
        if (!response.ok) return
        const payload = (await response.json()) as unknown
        if (Array.isArray(payload)) {
          setCatalogCars(payload as CatalogCar[])
        }
      } catch {
        // graceful fallback: keeps technical as "Não informado"
      }
    }

    void loadCatalogCars()
  }, [currentStep])

  useEffect(() => {
    if (currentStep !== 2 || fipeResult) return
    if (!form.brand.trim() || !form.model.trim() || !form.yearModel.trim()) return

    let cancelled = false
    const timeout = window.setTimeout(async () => {
      setFipeLoading(true)
      try {
        const params = new URLSearchParams({
          brand: form.brand.trim(),
          model: form.model.trim(),
          year: form.yearModel.trim(),
        })
        if (form.version.trim()) params.set('version', form.version.trim())
        const response = await fetch(`/api/fipe/price?${params.toString()}`, { signal: AbortSignal.timeout(15000) })
        const data = response.ok ? ((await response.json()) as FipeResult) : null
        if (!cancelled) setFipeResult(data?.price ? data : null)
      } catch {
        if (!cancelled) setFipeResult(null)
      } finally {
        if (!cancelled) setFipeLoading(false)
      }
    }, 400)

    return () => {
      cancelled = true
      window.clearTimeout(timeout)
      setFipeLoading(false)
    }
  }, [currentStep, form.brand, form.model, form.yearModel, form.version, fipeResult])

  useEffect(() => {
    if (!fipeResult) return

    const parsedVersion = extractVersionFromFipeModel(fipeResult.model || '', form.model || '')
    setForm((prev) => ({
      ...prev,
      fuel: prev.fuel || fipeResult.fuel || '',
      version: parsedVersion || prev.version,
    }))
  }, [fipeResult, form.model])

  useEffect(() => {
    if (!form.brand || !form.model || !form.yearModel) {
      setTechnical(EMPTY_TECHNICAL)
      return
    }

    const targetBrand = normalize(form.brand)
    const targetModel = normalize(form.model)
    const targetVersion = normalize(form.version)
    const targetYear = Number(form.yearModel) || 0

    // Matching melhorado com normalização de marcas
    const candidates = catalogCars
      .filter((car) => {
        const carBrand = normalize(car.brand || '')
        const carModel = normalize(car.model || '')
        // Matching exato
        if (carBrand === targetBrand && carModel === targetModel) return true
        // Matching com normalização
        if (brandsAreEquivalent(car.brand || '', form.brand) && carModel === targetModel) return true
        // Matching parcial de modelo
        if (carModel === targetModel || targetModel.includes(carModel) || carModel.includes(targetModel)) return true
        return false
      })
      .map((car) => {
        let score = 0
        const versionNorm = normalize(car.version || '')
        if (targetYear && Number(car.year) === targetYear) score += 30
        if (targetYear && Number(car.year) && Math.abs(Number(car.year) - targetYear) <= 1) score += 10
        if (targetVersion && versionNorm.includes(targetVersion)) score += 25
        if (targetVersion && targetVersion.split(' ').filter(Boolean).some((t) => versionNorm.includes(t))) score += 10
        if (car.horsepower) score += 5
        if (car.displacement) score += 5
        return { car, score }
      })
      .sort((a, b) => b.score - a.score)

    const matched = candidates[0]?.car || null

    // ENRIQUECIMENTO AUTOMÁTICO: Usa catálogo, inferência ou regex
    const enriched = enrichVehicle(
      {
        brand: form.brand,
        model: form.model,
        version: form.version,
        year: Number(form.year),
        yearModel: Number(form.yearModel),
      },
      matched
    )

    const rawDetailText = [form.version, fipeResult?.model, form.model].filter(Boolean).join(' ')
    const inferredTransmission = inferTransmissionFromText(rawDetailText)
    const inferredEngine = inferEngineFromText(rawDetailText)
    const inferredCategory = inferCategoryFromModel(form.model || '')

    // Hierarquia: catálogo > enriquecimento > inferência
    const engineText = enriched.engine || (inferredEngine !== 'Não informado' ? inferredEngine : '') || form.engine || 'Não informado'
    const hpText = enriched.horsepower ? `${enriched.horsepower} cv` : 'Não informado'
    const torqueText = enriched.torque ? `${enriched.torque} Nm` : 'Não informado'
    const fuelText = enriched.fuel || fipeResult?.fuel?.trim() || form.fuel || 'Não informado'
    const transmissionText = enriched.transmission || inferredTransmission || form.transmission || 'Não informado'
    const hasCity = Number.isFinite(enriched.fuelEconomyCityGas as number) && (enriched.fuelEconomyCityGas as number) > 0
    const hasRoad = Number.isFinite(enriched.fuelEconomyRoadGas as number) && (enriched.fuelEconomyRoadGas as number) > 0
    const consumptionText = hasCity || hasRoad
      ? `${hasCity ? `${enriched.fuelEconomyCityGas} km/l cidade` : ''}${hasCity && hasRoad ? ' • ' : ''}${hasRoad ? `${enriched.fuelEconomyRoadGas} km/l estrada` : ''}`
      : 'Não informado'
    const categoryText = enriched.category || enriched.bodyType || inferredCategory || form.bodyType || 'Não informado'

    setTechnical({
      engine: engineText,
      horsepower: hpText,
      torque: torqueText,
      fuel: fuelText,
      transmission: transmissionText,
      consumption: consumptionText,
      category: categoryText,
    })

    setForm((prev) => ({
      ...prev,
      engine: engineText === 'Não informado' ? '' : engineText,
      horsepower: enriched.horsepower ? String(enriched.horsepower) : (hpText === 'Não informado' ? '' : hpText.replace(/[^\d]/g, '')),
      fuel: fuelText === 'Não informado' ? prev.fuel : fuelText,
      transmission: transmissionText === 'Não informado' ? prev.transmission : transmissionText,
      bodyType: categoryText === 'Não informado' ? prev.bodyType : categoryText,
    }))
  }, [catalogCars, form.brand, form.model, form.yearModel, form.version, form.fuel, form.transmission, form.bodyType, fipeResult])

  const priceNumber = useMemo(() => parseMoneyInputToNumber(form.price), [form.price])
  const fipeNumber = useMemo(() => {
    if (!fipeResult) return null
    const raw = fipeResult.price.replace(/[^\d,]/g, '').replace(',', '.')
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : null
  }, [fipeResult])
  const comparison = useMemo(() => getFipeComparison(priceNumber, fipeNumber), [priceNumber, fipeNumber])
  const hasAskingPrice = form.price.trim().length > 0 && priceNumber > 0
  const fipeComparisonStatusLabel =
    !fipeResult
      ? 'Sem referência'
      : !hasAskingPrice
      ? 'Informe o preço'
      : comparison.status === 'below'
      ? 'Abaixo da FIPE'
      : comparison.status === 'above'
      ? 'Acima da FIPE'
      : comparison.status === 'near'
      ? 'Na média da FIPE'
      : 'Sem referência'
  const fipeProgressWidth =
    !fipeResult || !hasAskingPrice
      ? '50%'
      : comparison.status === 'below'
      ? '34%'
      : comparison.status === 'above'
      ? '66%'
      : '50%'
  const fipeDiffValueLabel =
    comparison.diffValue === null
      ? null
      : `${comparison.diffValue > 0 ? '+' : '-'} ${formatBRL(Math.abs(comparison.diffValue))}`
  const fipeDiffPercentLabel =
    comparison.diffPercent === null
      ? null
      : `${comparison.diffPercent > 0 ? '+' : '-'}${Math.abs(comparison.diffPercent).toFixed(1)}%`
  const resolvedTransmissionValue = form.transmission || (technical.transmission !== 'Não informado' ? technical.transmission : '')
  const resolvedFuelValue = form.fuel || (technical.fuel !== 'Não informado' ? technical.fuel : '')
  const resolvedBodyTypeValue = form.bodyType || (technical.category !== 'Não informado' ? technical.category : '')
  const requiredItems = [
    { label: 'Marca', complete: Boolean(form.brand.trim()) },
    { label: 'Modelo', complete: Boolean(form.model.trim()) },
    // Versão é opcional (preenchida pela API quando disponível)
    { label: 'Ano', complete: Boolean(form.year.trim() && form.yearModel.trim()) },
    { label: 'Quilometragem', complete: Boolean(form.mileage.trim()) },
    { label: 'Combustível', complete: Boolean(resolvedFuelValue.trim()) },
    { label: 'Câmbio', complete: Boolean(resolvedTransmissionValue.trim()) },
    { label: 'Cor', complete: Boolean(form.color.trim()) },
    { label: 'Preço', complete: hasAskingPrice },
    { label: 'Cidade', complete: Boolean(form.city.trim()) },
    { label: 'Estado', complete: /^[A-Za-z]{2}$/.test(form.state) },
    { label: 'Fotos', complete: images.length > 0 },
  ]
  const recommendedItems = [
    { label: 'Descrição', complete: form.description.trim().length >= 20 },
    { label: 'Opcionais', complete: normalizeOptionalItems(form.optionalItems).length > 0 },
     { label: 'FIPE consultada', complete: form.vehicle_type === 'truck' || Boolean(fipeResult?.price) },
    { label: 'Categoria', complete: Boolean(resolvedBodyTypeValue.trim()) },
    { label: 'Motor', complete: Boolean(form.engine.trim() || technical.engine !== 'Não informado') },
    { label: 'Potência', complete: Boolean(form.horsepower.trim() || technical.horsepower !== 'Não informado') },
    { label: 'Final de placa', complete: Boolean(form.plateFinal.trim()) },
    { label: 'Portas', complete: Boolean(form.doors.trim()) },
    { label: 'VIN', complete: Boolean(form.vin.trim()) },
  ]
  const requiredCompleted = requiredItems.filter((item) => item.complete).length
  const recommendedCompleted = recommendedItems.filter((item) => item.complete).length
  const missingRequiredLabels = requiredItems.filter((item) => !item.complete).map((item) => item.label)
  const qualityScore = Math.min(
    100,
    Math.round((requiredCompleted / requiredItems.length) * 65 + (recommendedCompleted / recommendedItems.length) * 35),
  )
  const qualityLabel = qualityScore >= 100 ? 'Máxima Transparência' : qualityScore >= 95 ? 'Anúncio Completo' : 'Anúncio Básico'

  const handleInput = (field: keyof FormState, value: string) => {
    if (field === 'title') setTitleTouched(true)
    if (fieldErrors[field]) setFieldErrors((prev) => ({ ...prev, [field]: false }))
    if (['brand', 'model', 'year', 'yearModel', 'version'].includes(field)) {
      plateFipeLookupRef.current = false
      setFipeResult(null)
    }
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  useEffect(() => {
    if (!form.brand || !form.model || !form.yearModel) return
    if (titleTouched && form.title.trim().length >= 8) return

    const yearSuffix = form.yearModel && !form.model.includes(form.yearModel) ? ` ${form.yearModel}` : ''
    const versionSuffix = form.version && !form.model.includes(form.version) ? ` ${form.version}` : ''
    const nextTitle = `${form.brand} ${form.model}${yearSuffix}${versionSuffix}`.trim()
    if (!nextTitle) return

    setForm((prev) => ({
      ...prev,
      title: nextTitle,
    }))
  }, [form.brand, form.model, form.yearModel, form.version, form.title, titleTouched])

  const handleImageSelect = (fileList: FileList | null) => {
    if (!fileList) return

    const next = [...images]
    const rejections: string[] = []
    Array.from(fileList).forEach((file) => {
      const rejection = getListingImageRejection(file, next.length)
      if (rejection) {
        if (!rejections.includes(rejection)) rejections.push(rejection)
        return
      }
      next.push({
        id: `${file.name}-${file.lastModified}-${file.size}-${globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      })
    })

    setImages(next)
    setImageErrors(rejections)
    if (next.length > 0) setFieldErrors((prev) => ({ ...prev, images: false }))
  }

  const removeImage = (index: number) => {
    setImages((prev) => {
      const image = prev[index]
      if (image) URL.revokeObjectURL(image.previewUrl)
      return prev.filter((_, i) => i !== index)
    })
  }

  const moveImage = (index: number, direction: -1 | 1) => {
    setImages((prev) => {
      const target = index + direction
      if (target < 0 || target >= prev.length) return prev
      const copy = [...prev]
      const current = copy[index]
      copy[index] = copy[target]
      copy[target] = current
      return copy
    })
  }

  const onDropFiles = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    event.stopPropagation()
    setIsDraggingImages(false)
    handleImageSelect(event.dataTransfer.files)
  }

  const FIELD_INPUT_IDS: Record<string, string> = {
    brand: 'manual-brand',
    model: 'manual-model',
    year: 'manual-year',
    yearModel: 'manual-year-model',
    price: 'listing-price',
    mileage: 'listing-mileage',
    fuel: 'listing-fuel',
    transmission: 'listing-transmission',
    color: 'listing-color',
    city: 'listing-city',
    state: 'listing-state',
    images: 'listing-images',
  }

  const getMissingFields = (step: number): Array<{ key: string; label: string }> => {
    const items = step === 1
      ? [
        { key: 'brand', label: 'marca', complete: Boolean(form.brand.trim()) },
        { key: 'model', label: 'modelo', complete: Boolean(form.model.trim()) },
        { key: 'year', label: 'ano', complete: Boolean(form.year.trim()) },
        { key: 'yearModel', label: 'ano/modelo', complete: Boolean(form.yearModel.trim()) },
      ]
      : step === 2
      ? [
        { key: 'price', label: 'Preço', complete: hasAskingPrice },
        { key: 'mileage', label: 'Quilometragem', complete: Boolean(form.mileage.trim()) },
        { key: 'fuel', label: 'Combustível', complete: Boolean(resolvedFuelValue.trim()) },
        { key: 'transmission', label: 'Câmbio', complete: Boolean(resolvedTransmissionValue.trim()) },
        { key: 'color', label: 'Cor', complete: Boolean(form.color.trim()) },
        { key: 'city', label: 'Cidade', complete: Boolean(form.city.trim()) },
        { key: 'state', label: 'Estado', complete: /^[A-Za-z]{2}$/.test(form.state) },
        { key: 'images', label: 'Fotos', complete: images.length > 0 },
      ]
      : []
    return items.filter((item) => !item.complete).map(({ key, label }) => ({ key, label }))
  }

  const validateStep = (step: number): string | null => {
    if (step === 3) {
      if (missingRequiredLabels.length > 0) {
        return `Complete os dados obrigatórios: ${missingRequiredLabels.join(', ')}.`
      }
      return null
    }

    const missing = getMissingFields(step)
    if (missing.length > 0) {
      return `Preencha: ${missing.map((item) => item.label).join(', ')}.`
    }
    return null
  }

  const markInvalidFields = (step: number) => {
    const keys = getMissingFields(step).map((item) => item.key)
    setFieldErrors(Object.fromEntries(keys.map((key) => [key, true])))
    const firstId = keys[0] ? FIELD_INPUT_IDS[keys[0]] : undefined
    if (firstId) window.setTimeout(() => document.getElementById(firstId)?.focus(), 0)
  }

  const nextStep = () => {
    const validation = validateStep(currentStep)
    if (validation) {
      setError(validation)
      setValidationDetails([])
      markInvalidFields(currentStep)
      return
    }
    setError(null)
    setValidationDetails([])
    setFieldErrors({})
    setStepDirection(1)
    setListingSubStep(1)
    setCurrentStep((prev) => Math.min(3, prev + 1))
  }

  const prevStep = () => {
    setError(null)
    setValidationDetails([])
    setStepDirection(-1)
    if (currentStep === 1 && listingSubStep > 1) {
      setListingSubStep((prev) => prev - 1)
      return
    }
    setCurrentStep((prev) => Math.max(1, prev - 1))
  }

  const handleSubStepNext = () => {
    if (listingSubStep === 1) {
      const hasVehicle = Boolean(form.brand.trim() && form.model.trim() && form.year.trim() && form.yearModel.trim())
      if (!hasVehicle) {
        setError('Busque a placa ou preencha os dados manualmente para continuar.')
        return
      }
    }
    setError(null)
    setStepDirection(1)
    setListingSubStep((prev) => Math.min(4, prev + 1))
  }

  const startManualVehicleEntry = () => {
    clearPlateLookup()
    privatePlateRef.current = ''
    setStepDirection(-1)
    setManualVehicleMode(true)
    setError(null)
  }

  const continueManualVehicleEntry = () => {
    const validation = validateStep(1)
    if (validation) {
      setError(validation)
      markInvalidFields(1)
      return
    }
    setError(null)
    setFieldErrors({})
    setStepDirection(1)
    setListingSubStep(2)
  }

  const getAccountErrors = (): Array<{ key: AccountField; message: string }> => getAccountErrorsShared(account)

  const handleSubmit = async () => {
    if (saving) return

    const validation = validateStep(3)
    if (validation) {
      setError(validation)
      setValidationDetails([])
      return
    }

    setSaving(true)
    setError(null)
    setSuccess(null)
    setValidationDetails([])
    setImageUploadProgress(null)

    try {
      if (!isAuthenticated) {
        const accountErrors = getAccountErrors()
        if (accountErrors.length > 0) {
          setError(accountErrors[0].message)
          setAccountErrors(Object.fromEntries(accountErrors.map((item) => [item.key, item.message])))
          window.setTimeout(() => document.getElementById(ACCOUNT_INPUT_IDS[accountErrors[0].key])?.focus(), 0)
          return
        }
        setAccountErrors({})
        const signupRes = await fetch('/api/auth/signup-publish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: account.email.trim().toLowerCase(),
            password: account.password,
            full_name: account.name.trim(),
            phone: account.phone.replace(/\D/g, ''),
            cpf: account.cpf.replace(/\D/g, ''),
          }),
        })
        if (signupRes.status === 409) {
          setAccountEmailExists(true)
          setError('Este e-mail já está cadastrado. Faça login para publicar seu anúncio.')
          return
        }
        if (!signupRes.ok) {
          const body = await signupRes.json().catch(() => ({}))
          setError(body?.error || 'Não foi possível criar sua conta.')
          return
        }
        const supabaseLocal = getSupabaseBrowserClient()
        const { error: signInError } = await supabaseLocal.auth.signInWithPassword({
          email: account.email.trim().toLowerCase(),
          password: account.password,
        })
        if (signInError) {
          setError('Conta criada, mas não foi possível entrar automaticamente. Faça login para publicar.')
          return
        }
      }

      if (!supabaseReady) {
        setError('Supabase não configurado no ambiente. Não é possível publicar o anúncio.')
        return
      }

      const supabase = getSupabaseBrowserClient()
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session?.access_token || !session.user) {
        setError('Faça login para publicar seu anúncio.')
        return
      }

      const fipeSnapshot = buildFipeSnapshot(fipeResult)
      const resolvedTransmission = form.transmission || (technical.transmission !== 'Não informado' ? technical.transmission : 'Não informado')
      const resolvedFuel = form.fuel || (technical.fuel !== 'Não informado' ? technical.fuel : 'Não informado')
      const resolvedBodyType = form.bodyType || (technical.category !== 'Não informado' ? technical.category : 'Não informado')
      const resolvedEngine = form.engine || (technical.engine !== 'Não informado' ? technical.engine : null)
      const resolvedHorsepower = form.horsepower
        ? Number(form.horsepower)
        : technical.horsepower !== 'Não informado'
          ? Number(technical.horsepower.replace(/[^\d]/g, ''))
          : null
      const yearSuffix = form.yearModel && !form.model.includes(form.yearModel) ? ` ${form.yearModel}` : ''
      const versionSuffix = form.version && !form.model.includes(form.version) ? ` ${form.version}` : ''
      const generatedTitle = `${form.brand} ${form.model}${yearSuffix}${versionSuffix}`
        .replace(/\s+/g, ' ')
        .trim()
      const resolvedTitle = form.title.trim().length >= 8 ? form.title.trim() : generatedTitle

      const createResponse = await fetch('/api/marketplace/listings', {
        method: 'POST',
        headers: authHeader(session.access_token),
        body: JSON.stringify({
          title: resolvedTitle,
          description: form.description,
          vehicle_type: form.vehicle_type,
          brand: form.brand,
          model: form.model,
          version: form.version,
          year: parseBrazilianInt(form.year),
          year_model: parseBrazilianInt(form.yearModel),
          mileage: parseBrazilianInt(form.mileage),
          price: parseMoneyInputToNumber(form.price),
          transmission: resolvedTransmission,
          fuel: resolvedFuel,
          color: form.color || 'Não informado',
          body_type: resolvedBodyType,
          city: form.city,
          state: form.state,
          optional_items: normalizeOptionalItems(form.optionalItems),
          engine: resolvedEngine,
          horsepower: Number.isFinite(resolvedHorsepower) ? resolvedHorsepower : null,
          plate_final: normalizePlateFinal(form.plateFinal),
          plate: privatePlateRef.current || null,
          doors: form.doors ? Number(form.doors) : null,
          vin: form.vin ? form.vin.trim().toUpperCase() : null,
          ...(form.vehicle_type === 'truck' ? {
            truck_type: form.truck_type || null,
            load_capacity: form.load_capacity ? parseBrazilianInt(form.load_capacity) : null,
            axles: form.axles ? parseBrazilianInt(form.axles) : null,
            truck_body_type: form.truck_body_type || null,
            cabin_type: form.cabin_type || null,
            pbt: form.pbt ? parseBrazilianInt(form.pbt) : null,
            cmt: form.cmt ? parseBrazilianInt(form.cmt) : null,
            truck_category: form.truck_category || null,
          } : {}),
          ...fipeSnapshot,

            structured_data: {
             ...form.structured_data,
             source: 'web_form',
           },
        }),
      })

      if (!createResponse.ok) {
        const body = await createResponse.json().catch(() => ({}))
        const details = Array.isArray(body?.details)
          ? body.details.filter((item: unknown): item is string => typeof item === 'string')
          : []
        setValidationDetails(details)
        throw new Error(body.error || 'Falha ao criar anúncio.')
      }

      const created = (await createResponse.json()) as { id: string; slug: string; status?: string; review?: { reason?: string } | null; emailStatus?: unknown }
      const uploaded: Array<{ storage_path: string; public_url: string; sort_order: number; is_primary: boolean }> = []
      setImageUploadProgress({ completed: 0, total: images.length, currentImage: 1, phase: 'uploading' })

      try {
        for (let i = 0; i < images.length; i += 1) {
          const image = images[i]
          setImageUploadProgress({ completed: i, total: images.length, currentImage: i + 1, phase: 'uploading' })
          const sanitizedName = image.file.name.replace(/[^a-zA-Z0-9_.-]/g, '-')
          const storagePath = `${session.user.id}/${created.id}/${String(i + 1).padStart(2, '0')}-${Date.now()}-${sanitizedName}`

          const { error: uploadError } = await supabase.storage
            .from('vehicle-listings')
            .upload(storagePath, image.file, { upsert: false, contentType: image.file.type, cacheControl: '31536000' })

          if (uploadError) {
            throw new Error(`Falha no upload de imagem: ${uploadError.message}`)
          }

          const { data: urlData } = supabase.storage.from('vehicle-listings').getPublicUrl(storagePath)

          uploaded.push({
            storage_path: storagePath,
            public_url: urlData.publicUrl,
            sort_order: i,
            is_primary: i === 0,
          })
          setImageUploadProgress({ completed: i + 1, total: images.length, currentImage: null, phase: 'uploading' })
        }

        setImageUploadProgress({ completed: images.length, total: images.length, currentImage: null, phase: 'saving' })
        const imageResponse = await fetch(`/api/marketplace/listings/${created.id}/images`, {
          method: 'POST',
          headers: authHeader(session.access_token),
          body: JSON.stringify({ images: uploaded }),
        })

        if (!imageResponse.ok) {
          const body = await imageResponse.json().catch(() => ({}))
          throw new Error(body.error || 'Falha ao persistir imagens do anúncio.')
        }
      } catch (imageError) {
        const uploadedPaths = uploaded.map((image) => image.storage_path).filter(Boolean)
        if (uploadedPaths.length > 0) {
          await supabase.storage.from('vehicle-listings').remove(uploadedPaths)
        }
        await fetch(`/api/marketplace/listings/${created.id}`, {
          method: 'DELETE',
          headers: authHeader(session.access_token),
        }).catch(() => null)
        throw imageError
      }

      localStorage.removeItem(LISTING_DRAFT_KEY)
      await clearListingDraftImages()
      setSuccess(created.review?.reason
        ? `Anúncio criado, mas oculto até corrigir o preço: ${created.review.reason} Acesse seus anúncios para ajustar o valor.`
        : 'Anúncio publicado com sucesso. Redirecionando...')
      setImageUploadProgress(null)

      trackEvent('create_listing', {
        item_brand: form.brand || '',
        item_model: form.model || '',
        price: form.price ? Number(form.price) : 0,
        currency: 'BRL',
      })
      setTimeout(() => {
        router.push(created.status === 'paused' ? '/minha-conta/anuncios' : `/anuncios/${created.slug}`)
      }, 800)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Falha ao publicar anúncio.')
    } finally {
      setSaving(false)
      setImageUploadProgress(null)
    }
  }

  const handleAccountInput = (field: keyof typeof ACCOUNT_INITIAL, value: string) => {
    setAccount((prev) => ({ ...prev, [field]: value }))
    if (field === 'email') setAccountEmailExists(false)
    if (accountErrors[field]) setAccountErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  if (!sessionReady) {
    return (
      <div className="listing-form-ref fingen-flow-form fingen-flow-form-card p-8 text-center" role="status" aria-live="polite">
        <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#1A1A1A]" />
        <p className="mt-2 text-sm text-[#525252]">Carregando sessão...</p>
      </div>
    )
  }

  return (
    <div
      className="lf-form-layout"
      aria-busy={saving || fipeLoading}
    >
      <div className="lf-form-column">
        <ListingStepper variant="pill" currentStep={currentStep} onStepChange={(step) => {
          if (step < currentStep) {
            setError(null)
            setValidationDetails([])
            setStepDirection(-1)
            setListingSubStep(1)
            setCurrentStep(step)
          }
        }} />

        <div className="lf-form-card">
          <div className="lf-card-caption">
            <span>Anúncio · {currentStep === 1 ? 'Veículo' : currentStep === 2 ? 'Preço e fotos' : 'Revisão'}</span>
            <span>{String(currentStep).padStart(2, '0')} / 03</span>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${currentStep}-${listingSubStep}`}
              className="lf-step"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: stepDirection * 26, scale: 0.986 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, x: 0, scale: 1 }}
              exit={shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, x: stepDirection * -16, scale: 0.996, transition: { duration: 0.18, ease: [0.4, 0, 0.2, 1] } }}
              transition={shouldReduceMotion ? { duration: 0.12 } : { type: 'spring', stiffness: 380, damping: 34, mass: 0.9 }}
            >
        {currentStep === 1 && (
          <div className="space-y-6">
            <div>
              <h2 ref={stepHeadingRef} tabIndex={-1} className="tfp-section-title outline-none">Selecione seu veículo</h2>
              <p className="tfp-section-sub">
                Comece pela placa. Com ela puxamos todos os dados automaticamente.
              </p>
            </div>

            <input type="hidden" value={form.vehicle_type} />

            {/* Sub-step 1: Plate Lookup */}
            {listingSubStep === 1 && (
              <div className="fingen-flow-substep-card lf-plate-section p-3 sm:p-5 space-y-3 sm:space-y-4">
                {manualVehicleMode ? (
                  <div className="space-y-4">
                    <div>
                      <p className="fingen-flow-field-label">Preencher manualmente</p>
                      <p className="mt-1 text-[13px] text-[#3f3f3c]">Não conseguimos consultar a placa? Informe os dados básicos para continuar.</p>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {[
                        ['manual-brand', 'brand', 'Marca', 'Ex: Volkswagen'],
                        ['manual-model', 'model', 'Modelo', 'Ex: T-Cross'],
                        ['manual-year', 'year', 'Ano de fabricação', 'Ex: 2020'],
                        ['manual-year-model', 'yearModel', 'Ano/modelo', 'Ex: 2021'],
                      ].map(([id, field, label, placeholder]) => (
                        <div key={id}>
                          <label htmlFor={id} className="listing-flow-field-label">{label}</label>
                          <input
                            id={id}
                            className="fingen-flow-input listing-flow-input-field mt-1"
                            value={form[field as keyof FormState] as string}
                            onChange={(event) => handleInput(field as keyof FormState, event.target.value)}
                            placeholder={placeholder}
                            aria-invalid={fieldErrors[field] || undefined}
                            aria-describedby={fieldErrors[field] ? `${id}-error` : undefined}
                          />
                          {fieldErrors[field] ? <p id={`${id}-error`} className="listing-field-error">Campo obrigatório.</p> : null}
                        </div>
                      ))}
                    </div>
                    <button type="button" onClick={continueManualVehicleEntry} className="fingen-flow-btn-primary w-full">
                      Continuar <ArrowRight className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => { setManualVehicleMode(false); setError(null) }} className="w-full text-center text-[13px] text-[#3f3f3c] font-medium hover:text-[#1A1A1A]">
                      Voltar para consulta por placa
                    </button>
                  </div>
                ) : (
                  <>
                    <PlateInput onPlateFound={(data: PlateFormData) => {
                      setManualVehicleMode(false)
                      privatePlateRef.current = data.plate || ''
                      handleInput('brand', data.brand)
                      handleInput('model', data.model)
                      handleInput('year', String(data.year))
                      handleInput('yearModel', String(data.yearModel))
                      handleInput('color', data.color)
                      handleInput('fuel', data.fuel)
                      handleInput('engine', data.engine)
                      handleInput('horsepower', data.horsepower)
                      handleInput('transmission', data.transmission)
                      handleInput('bodyType', data.bodyType)
                      handleInput('plateFinal', normalizePlateFinal(data.plate) || '')
                      const nextFipeResult = buildFipeResultFromPlateLookup({
                        brand: data.brand,
                        model: data.model,
                        yearModel: data.yearModel,
                        fuel: data.fuel,
                        plate: data.plate,
                        fipePrice: data.fipePrice,
                        fipeReference: data.fipeReference,
                      })
                      plateFipeLookupRef.current = Boolean(nextFipeResult)
                      setFipeResult(nextFipeResult)
                      if (form.vehicle_type === 'truck') {
                        handleInput('truck_type', data.truck_type || '')
                        handleInput('truck_body_type', data.truck_body_type || '')
                        handleInput('load_capacity', data.load_capacity == null ? '' : String(data.load_capacity))
                        handleInput('axles', data.axles == null ? '' : String(data.axles))
                        handleInput('cabin_type', data.cabin_type || '')
                        handleInput('pbt', data.pbt == null ? '' : String(data.pbt))
                        handleInput('cmt', data.cmt == null ? '' : String(data.cmt))
                        handleInput('truck_category', data.truck_category || '')
                        setForm((prev) => ({ ...prev, structured_data: { ...prev.structured_data, ...(data.structured_data || {}) } }))
                      }
                      if (data.version) setForm((prev) => ({ ...prev, version: data.version }))
                    }} />
                    <button type="button" onClick={handleSubStepNext} className="fingen-flow-btn-primary w-full mt-2">
                      Continuar <ArrowRight className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={startManualVehicleEntry} className="w-full text-center text-[13px] text-[#3f3f3c] font-medium hover:text-[#1A1A1A]">
                      Preencher dados manualmente
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Sub-step 2: Confirm auto-filled data */}
            {listingSubStep === 2 && (
              <div className="fingen-flow-substep-card p-3 sm:p-5 space-y-3 sm:space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="fingen-flow-field-label">Dados do veículo</p>
                  <span className="fingen-flow-badge-accent text-[11px]">Verifique</span>
                </div>
                <p className="text-[13px] text-[#3f3f3c]">Revise os dados abaixo. Altere o que precisar.</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                   <div>
                     <label htmlFor="vehicle-brand" className="listing-flow-field-label">Marca</label>
                     <input id="vehicle-brand" className="fingen-flow-input listing-flow-input-field text-sm mt-1" value={form.brand} onChange={(e) => handleInput('brand', e.target.value)} />
                   </div>
                   <div>
                     <label htmlFor="vehicle-model" className="listing-flow-field-label">Modelo</label>
                     <input id="vehicle-model" className="fingen-flow-input listing-flow-input-field text-sm mt-1" value={form.model} onChange={(e) => handleInput('model', e.target.value)} />
                   </div>
                   <div>
                     <label htmlFor="vehicle-version" className="listing-flow-field-label">Versão</label>
                     <input id="vehicle-version" className="fingen-flow-input listing-flow-input-field text-sm mt-1" value={form.version} onChange={(e) => handleInput('version', e.target.value)} placeholder="Ex: CROSSFOX" />
                   </div>
                   <div>
                     <label htmlFor="vehicle-year" className="listing-flow-field-label">Ano de fabricação</label>
                     <input id="vehicle-year" className="fingen-flow-input listing-flow-input-field text-sm mt-1" value={form.year} onChange={(e) => handleInput('year', e.target.value)} />
                   </div>
                   <div>
                     <label htmlFor="vehicle-year-model" className="listing-flow-field-label">Ano/modelo</label>
                     <input id="vehicle-year-model" className="fingen-flow-input listing-flow-input-field text-sm mt-1" value={form.yearModel} onChange={(e) => handleInput('yearModel', e.target.value)} />
                   </div>
                   <div>
                     <label htmlFor="vehicle-color" className="listing-flow-field-label">Cor</label>
                     <input id="vehicle-color" className="fingen-flow-input listing-flow-input-field text-sm mt-1" value={form.color} onChange={(e) => handleInput('color', e.target.value)} />
                   </div>
                   <div>
                     <label htmlFor="vehicle-fuel" className="listing-flow-field-label">Combustível</label>
                     <select id="vehicle-fuel" className="fingen-flow-input listing-flow-input-field text-sm mt-1" value={canonicalOption(FUEL_OPTIONS, form.fuel)} onChange={(e) => handleInput('fuel', e.target.value)}>
                       <option value="">Selecione</option>
                       {withSelectOption(FUEL_OPTIONS, form.fuel).map((option) => <option key={option} value={option}>{option}</option>)}
                     </select>
                   </div>
                   <div>
                     <label htmlFor="vehicle-transmission" className="listing-flow-field-label">Câmbio</label>
                     <select id="vehicle-transmission" className="fingen-flow-input listing-flow-input-field text-sm mt-1" value={canonicalOption(TRANSMISSION_OPTIONS, form.transmission)} onChange={(e) => handleInput('transmission', e.target.value)}>
                       <option value="">Selecione</option>
                       {withSelectOption(TRANSMISSION_OPTIONS, form.transmission).map((option) => <option key={option} value={option}>{option}</option>)}
                     </select>
                   </div>
                   <div>
                     <label htmlFor="vehicle-engine" className="listing-flow-field-label">Motor</label>
                     <input id="vehicle-engine" className="fingen-flow-input listing-flow-input-field text-sm mt-1" value={form.engine} onChange={(e) => handleInput('engine', e.target.value)} placeholder="Ex: 2.0 Turbo" />
                   </div>
                   <div>
                     <label htmlFor="vehicle-horsepower" className="listing-flow-field-label">Potência (cv)</label>
                     <input id="vehicle-horsepower" className="fingen-flow-input listing-flow-input-field text-sm mt-1" value={form.horsepower} onChange={(e) => handleInput('horsepower', e.target.value)} placeholder="Ex: 116" />
                   </div>
                   <div>
                     <label htmlFor="vehicle-plate-final" className="listing-flow-field-label">Final da placa (opcional)</label>
                     <input id="vehicle-plate-final" className="fingen-flow-input listing-flow-input-field text-sm mt-1 uppercase" value={normalizePlateFinal(form.plateFinal) || ''} onChange={(e) => handleInput('plateFinal', normalizePlateFinal(e.target.value) || '')} placeholder="Ex: 3" maxLength={1} />
                   </div>
                 </div>
                <button type="button" onClick={nextStep} className="fingen-flow-btn-primary w-full mt-2">
                  <span className="truncate">Continuar para preço e fotos</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
                <button type="button" onClick={() => setListingSubStep(1)} className="w-full text-center text-[13px] text-[#3f3f3c] font-medium mt-1 hover:text-[#1A1A1A]">
                  Voltar e consultar outra placa
                </button>
              </div>
            )}
          </div>
        )}

        {currentStep === 2 && (
          <div className="space-y-8">
            <div>
              <h2 ref={stepHeadingRef} tabIndex={-1} className="tfp-section-title outline-none">Dados essenciais</h2>
              <p className="tfp-section-sub">
                Só pedimos o necessário para publicar rápido. O restante pode ser completado depois.
              </p>
            </div>
            
             {form.vehicle_type === 'truck' && (
               <div className="grid gap-3 sm:grid-cols-2 max-[330px]:grid-cols-1 rounded-2xl border border-[#0071e3]/20 bg-[#0071e3]/5 p-4">
                 <p className="sm:col-span-2 text-sm font-semibold text-[#1A1A1A]">Dados do caminhão</p>
                 {([['truck_type', 'Tipo de caminhão'], ['load_capacity', 'Capacidade de carga (kg)'], ['axles', 'Eixos'], ['truck_body_type', 'Carroceria'], ['cabin_type', 'Cabine'], ['pbt', 'PBT (kg)'], ['cmt', 'CMT (kg)'], ['truck_category', 'Categoria']] as const).map(([field, label]) => (
                   <input key={field} className="fingen-flow-input" placeholder={label} value={form[field]} onChange={(e) => handleInput(field, e.target.value)} aria-label={label} />
                 ))}
                 <p className="sm:col-span-2 text-xs text-[#3f3f3c]">Você pode preencher manualmente os dados que não vierem na consulta da placa.</p>
               </div>
             )}
            <div className="lf-card lf-fields-grid">

              <div>
                <label htmlFor="listing-price" className="listing-flow-field-label">Preço pedido (R$)</label>
                <input
                  id="listing-price"
                  className="fingen-flow-input mt-1"
                  placeholder="Preço (R$)"
                  value={formatPriceInput(form.price)}
                  onChange={(e) => {
                    const formatted = formatPriceInput(e.target.value)
                    const raw = parsePriceInput(formatted)
                    handleInput('price', raw)
                  }}
                  inputMode="decimal"
                  aria-label="Preço pedido"
                  aria-invalid={fieldErrors.price || undefined}
                  aria-describedby={fieldErrors.price ? 'listing-price-error' : undefined}
                />
                {fieldErrors.price ? <p id="listing-price-error" className="listing-field-error">Informe o preço pedido.</p> : null}
              </div>
              <div>
                <label htmlFor="listing-mileage" className="listing-flow-field-label">Quilometragem (km)</label>
                <input id="listing-mileage" className="fingen-flow-input mt-1" placeholder="Ex: 45.000" inputMode="numeric" value={formatBrazilianInt(form.mileage)} onChange={(e) => handleInput('mileage', e.target.value.replace(/\D/g, ''))} aria-label="Quilometragem" aria-invalid={fieldErrors.mileage || undefined} aria-describedby={fieldErrors.mileage ? 'listing-mileage-error' : undefined} />
                {fieldErrors.mileage ? <p id="listing-mileage-error" className="listing-field-error">Informe a quilometragem.</p> : null}
              </div>
              <div>
                <label htmlFor="listing-fuel" className="listing-flow-field-label">Combustível</label>
                <select id="listing-fuel" className="fingen-flow-input mt-1" value={canonicalOption(FUEL_OPTIONS, form.fuel || resolvedFuelValue)} onChange={(e) => handleInput('fuel', e.target.value)} aria-label="Combustível" aria-invalid={fieldErrors.fuel || undefined} aria-describedby={fieldErrors.fuel ? 'listing-fuel-error' : undefined}>
                  <option value="">Selecione</option>
                  {withSelectOption(FUEL_OPTIONS, form.fuel || resolvedFuelValue).map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
                {fieldErrors.fuel ? <p id="listing-fuel-error" className="listing-field-error">Selecione o combustível.</p> : null}
              </div>
              <div>
                <label htmlFor="listing-transmission" className="listing-flow-field-label">Câmbio</label>
                <select id="listing-transmission" className="fingen-flow-input mt-1" value={canonicalOption(TRANSMISSION_OPTIONS, form.transmission || resolvedTransmissionValue)} onChange={(e) => handleInput('transmission', e.target.value)} aria-label="Câmbio" aria-invalid={fieldErrors.transmission || undefined} aria-describedby={fieldErrors.transmission ? 'listing-transmission-error' : undefined}>
                  <option value="">Selecione</option>
                  {withSelectOption(TRANSMISSION_OPTIONS, form.transmission || resolvedTransmissionValue).map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
                {fieldErrors.transmission ? <p id="listing-transmission-error" className="listing-field-error">Selecione o câmbio.</p> : null}
              </div>
              <div>
                <label htmlFor="listing-color" className="listing-flow-field-label">Cor</label>
                <input id="listing-color" className="fingen-flow-input mt-1" placeholder="Ex: Branco" value={form.color} onChange={(e) => handleInput('color', e.target.value)} aria-label="Cor" aria-invalid={fieldErrors.color || undefined} aria-describedby={fieldErrors.color ? 'listing-color-error' : undefined} />
                {fieldErrors.color ? <p id="listing-color-error" className="listing-field-error">Informe a cor.</p> : null}
              </div>
              <div>
                <label htmlFor="listing-city" className="listing-flow-field-label">Cidade</label>
                <input id="listing-city" className="fingen-flow-input mt-1" placeholder="Ex: São Paulo" value={form.city} onChange={(e) => handleInput('city', e.target.value)} aria-label="Cidade" aria-invalid={fieldErrors.city || undefined} aria-describedby={fieldErrors.city ? 'listing-city-error' : undefined} />
                {fieldErrors.city ? <p id="listing-city-error" className="listing-field-error">Informe a cidade.</p> : null}
              </div>
              <div>
                <label htmlFor="listing-state" className="listing-flow-field-label">Estado (UF)</label>
                <select id="listing-state" className="fingen-flow-input mt-1" value={form.state} onChange={(e) => handleInput('state', e.target.value)} aria-label="Estado (UF)" aria-invalid={fieldErrors.state || undefined} aria-describedby={fieldErrors.state ? 'listing-state-error' : undefined}>
                  <option value="">Selecione</option>
                  {BRAZIL_UFS.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
                </select>
                {fieldErrors.state ? <p id="listing-state-error" className="listing-field-error">Selecione o estado.</p> : null}
              </div>
            </div>

            {fipeLoading ? (
              <div className="lf-fipe-card" role="status" aria-live="polite">
                <div className="lf-fipe-loading">
                  <Loader2 className="h-5 w-5 animate-spin" style={{ color: 'var(--lf-accent)' }} />
                  <div>
                    <p className="font-semibold">Consultando a FIPE</p>
                    <p className="mt-1 text-xs" style={{ color: 'rgba(255,255,255,.65)' }}>Buscando a referência mais recente para este veículo.</p>
                  </div>
                </div>
              </div>
            ) : fipeResult ? (
              <div className="lf-fipe-card">
                <div className="lf-fipe-top">
                  <div>
                    <span className="lf-fipe-label">Tabela FIPE</span>
                    <p className="lf-fipe-price">{fipeResult.price}</p>
                  </div>
                  <span className={`lf-fipe-status is-${comparison.status}`}>{fipeComparisonStatusLabel}</span>
                </div>

                <div className="lf-fipe-grid">
                  <div className="lf-fipe-stat">
                    <span>Preço anunciado</span>
                    <strong>{hasAskingPrice ? formatBRL(priceNumber) : 'Informe acima'}</strong>
                  </div>
                  <div className="lf-fipe-stat">
                    <span>Diferença</span>
                    <strong>{fipeDiffValueLabel ?? 'Preencha o preço'}</strong>
                  </div>
                  <div className="lf-fipe-stat">
                    <span>Percentual</span>
                    <strong>{fipeDiffPercentLabel ?? '—'}</strong>
                  </div>
                </div>

                <div className="lf-fipe-track">
                  <div className="lf-fipe-track-bar">
                    <motion.div
                      className="lf-fipe-track-fill"
                      initial={false}
                      animate={{ width: fipeProgressWidth }}
                      transition={shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 32 }}
                    />
                  </div>
                  <div className="lf-fipe-track-labels">
                    <span>Abaixo da FIPE</span>
                    <span>Acima da FIPE</span>
                  </div>
                  <p className="lf-fipe-ref">
                    {fipeResult.referenceMonth ? `Referência ${fipeResult.referenceMonth} • Atualizado pela FIPE.` : 'Atualizado pela FIPE.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="lf-fipe-empty" role="status">
                <strong>Não encontramos a referência FIPE</strong>
                <p>Confira marca, modelo, ano e versão. Você pode continuar sem a FIPE e publicar com o preço informado.</p>
              </div>
            )}

            <div className="fingen-flow-substep-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <p className="fingen-flow-field-label">Recomendado, não obrigatório</p>
                <span className="fingen-flow-badge-outline text-[11px]">Opcional</span>
              </div>
              <div>
                <label htmlFor="listing-description" className="listing-flow-field-label">Descrição do veículo</label>
                <textarea id="listing-description" className="fingen-flow-input listing-description-field min-h-[180px] sm:min-h-[200px] py-3 resize-none leading-relaxed" placeholder="Descrição do veículo... destaque pontos fortes, revisões e opcionais." value={form.description} onChange={(e) => handleInput('description', e.target.value)} aria-label="Descrição do veículo" />
              </div>
              <div>
                <label htmlFor="listing-optionals" className="listing-flow-field-label">Opcionais extras</label>
                <input id="listing-optionals" className="fingen-flow-input listing-optionals-field" placeholder="Opcionais extras (separados por vírgula)" value={form.optionalItems} onChange={(e) => handleInput('optionalItems', e.target.value)} aria-label="Opcionais extras" />
              </div>
            </div>



            <label
              className={`fingen-flow-upload-area p-8 flex min-h-[160px] cursor-pointer flex-col items-center justify-center gap-3 text-sm font-medium text-[#424245] transition-all group max-[330px]:p-5 max-[330px]:min-h-[140px] focus-within:ring-2 focus-within:ring-[#0071e3] focus-within:ring-offset-2 ${isDraggingImages ? 'is-dragging' : ''}${fieldErrors.images ? ' listing-upload-invalid' : ''}`}
              onDragEnter={(event) => {
                event.preventDefault()
                setIsDraggingImages(true)
              }}
              onDragOver={(event) => {
                event.preventDefault()
                event.stopPropagation()
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDraggingImages(false)
              }}
              onDrop={onDropFiles}
            >
              <div className="fingen-flow-upload-icon group-hover:scale-110 transition-transform max-[330px]:w-12 max-[330px]:h-12">
                <ImagePlus className="h-6 w-6 text-[#1A1A1A]" />
              </div>
              <span className="text-sm text-[#1A1A1A] mt-1 max-[330px]:text-[13px]">Arraste fotos ou clique ({images.length}/{LISTING_MAX_IMAGES})</span>
              <span className="fingen-flow-badge-accent text-[11px] mt-1">JPG, PNG, WEBP • Até 10 imagens • 10 MB por imagem</span>
              <input
                id="listing-images"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="sr-only"
                onChange={(e) => {
                  handleImageSelect(e.target.files)
                  e.target.value = ''
                }}
                aria-invalid={fieldErrors.images || undefined}
                aria-describedby={fieldErrors.images ? 'listing-images-help listing-images-error' : 'listing-images-help'}
              />
            </label>
            <p id="listing-images-help" className="text-xs font-medium text-[#6F6F6F] text-center">Inclua pelo menos 1 foto para publicar. Cada arquivo pode ter até {LISTING_MAX_IMAGE_SIZE_MB} MB.</p>
            {fieldErrors.images ? <p id="listing-images-error" className="listing-field-error text-center">Adicione pelo menos uma foto para continuar.</p> : null}
            {imageErrors.length > 0 && (
              <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-sm text-[#B91C1C]" role="alert">
                <p className="font-semibold">Não adicionamos algumas imagens:</p>
                <ul className="mt-1 list-disc pl-5 text-xs">
                  {imageErrors.map((imageError) => <li key={imageError}>{imageError}</li>)}
                </ul>
              </div>
            )}

            {images.length > 0 && (
              <div className="lf-photo-grid">
                {images.map((image, index) => (
                  <div key={image.previewUrl} className="lf-photo-card">
                    {/* Object URLs are generated locally for instant previews before upload. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image.previewUrl} alt={`Preview ${index + 1}`} width={1920} height={1080} className="aspect-video w-full rounded-xl object-cover" />
                    <p className="mt-4 px-2 text-[11px] font-semibold uppercase tracking-wider text-[#6F6F6F] max-[330px]:mt-3">{index === 0 ? 'Foto principal' : `Foto ${index + 1}`}</p>
                    <div className="mt-3 flex items-center gap-2 px-2 pb-1 max-[330px]:gap-1.5">
                      <button type="button" className="w-11 h-11 rounded-xl bg-[#F5F5F5] flex items-center justify-center text-[#6F6F6F] hover:text-[#1A1A1A] hover:bg-[#E5E5E5] transition-colors" onClick={() => moveImage(index, -1)} disabled={index === 0} aria-label="Mover imagem para a esquerda">
                        <MoveLeft className="h-4 w-4" />
                      </button>
                      <button type="button" className="w-11 h-11 rounded-xl bg-[#F5F5F5] flex items-center justify-center text-[#6F6F6F] hover:text-[#1A1A1A] hover:bg-[#E5E5E5] transition-colors" onClick={() => moveImage(index, 1)} disabled={index === images.length - 1} aria-label="Mover imagem para a direita">
                        <MoveRight className="h-4 w-4" />
                      </button>
                      <button type="button" className="w-11 h-11 rounded-xl bg-[#FEF2F2] flex items-center justify-center text-[#DC2626] hover:bg-[#FEE2E2] hover:text-[#B91C1C] transition-colors ml-auto" onClick={() => removeImage(index)} aria-label="Remover imagem">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {currentStep === 3 && (
          <div className="lf-review">
            <div className="lf-step-head">
              <h2 ref={stepHeadingRef} tabIndex={-1} className="tfp-section-title outline-none">
                Confira os dados do seu veículo
              </h2>
              <p className="tfp-section-sub">Revise a prévia e os dados antes de publicar.</p>
            </div>

            <div className="lf-review-hero">
              <div className="lf-review-media">
                {images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={images[0].previewUrl} alt={`Foto principal de ${form.brand} ${form.model}`} />
                ) : (
                  <div className="lf-review-placeholder"><Car size={36} strokeWidth={1.5} aria-hidden="true" /></div>
                )}
              </div>
              <div className="lf-review-copy">
                <span className="lf-review-eyebrow">{form.brand || 'Marca'} · {form.yearModel || 'Ano'}</span>
                <h3 className="lf-review-title">{form.model || 'Modelo'}{form.version ? ` ${form.version}` : ''}</h3>
                <p className="lf-review-price">{form.price ? formatBRL(parseMoneyInputToNumber(form.price)) : 'Preço a definir'}</p>
                <div className="lf-review-chips">
                  <span><Calendar size={11} aria-hidden="true" /> {form.year || '—'}/{form.yearModel || '—'}</span>
                  <span><Gauge size={11} aria-hidden="true" /> {form.mileage ? `${Number(form.mileage).toLocaleString('pt-BR')} km` : 'Km não informada'}</span>
                  <span><MapPin size={11} aria-hidden="true" /> {form.city || 'Cidade'}{form.state ? `/${form.state}` : ''}</span>
                </div>
                <div className="lf-review-fipe">
                  <span>Tabela FIPE</span>
                  <strong>{fipeResult?.price || 'Sem referência'}</strong>
                </div>
              </div>
            </div>

            <div className="lf-review-grid">
              <div className="lf-card lf-review-score">
                <div className="lf-score-head">
                  <div className="lf-card-title-row">
                    <span className="lf-tile-icon" aria-hidden="true"><Gauge size={16} /></span>
                    <h3 className="lf-card-title">Qualidade do anúncio</h3>
                  </div>
                  <p className="lf-score-value">{qualityScore}<small>/100</small></p>
                </div>
                <div className="lf-score-bar">
                  <motion.span
                    initial={{ width: 0 }}
                    animate={{ width: `${qualityScore}%` }}
                    transition={shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 24 }}
                  />
                </div>
                <p className="lf-score-label">{qualityLabel}</p>
                {missingRequiredLabels.length > 0 && (
                  <p className="lf-score-missing">Faltam: {missingRequiredLabels.join(', ')}</p>
                )}
              </div>

              <div className="lf-card lf-review-specs">
                <div className="lf-card-title-row">
                  <span className="lf-tile-icon" aria-hidden="true"><Car size={16} /></span>
                  <h3 className="lf-card-title">Ficha técnica</h3>
                </div>
                <div className="lf-specs-grid">
                  {[
                    { label: 'Motor', value: form.engine || technical.engine },
                    { label: 'Potência', value: technical.horsepower },
                    { label: 'Torque', value: technical.torque },
                    { label: 'Combustível', value: technical.fuel },
                    { label: 'Câmbio', value: technical.transmission },
                    { label: 'Consumo', value: technical.consumption },
                    { label: 'Categoria', value: technical.category },
                  ].map((item) => (
                    <div key={item.label} className="lf-spec-item">
                      <span>{item.label}</span>
                      <strong>{item.value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lf-card lf-review-info">
              <div className="lf-card-title-row">
                <span className="lf-tile-icon" aria-hidden="true"><ClipboardCheck size={16} /></span>
                <h3 className="lf-card-title">Informações do anúncio</h3>
              </div>
              <div className="lf-info-list">
                {[
                  { label: 'Final da placa', value: normalizePlateFinal(form.plateFinal) || 'Não informado' },
                  { label: 'Veículo', value: `${form.brand} ${form.model} ${form.version}` },
                  { label: 'Ano', value: `${form.year}/${form.yearModel}` },
                  { label: 'Motor', value: form.engine || 'Não informado' },
                  { label: 'Potência', value: form.horsepower ? `${form.horsepower} cv` : 'Não informado' },
                  { label: 'Preço', value: form.price ? formatBRL(parseMoneyInputToNumber(form.price)) : 'Não informado' },
                  { label: 'Quilometragem', value: form.mileage ? `${Number(form.mileage).toLocaleString('pt-BR')} km` : 'Não informado' },
                  { label: 'Cidade/UF', value: `${form.city || '-'}${form.state ? `/${form.state}` : ''}` },
                  { label: 'Fotos', value: `${images.length} de ${LISTING_MAX_IMAGES}` },
                ].map((item) => (
                  <div key={item.label} className="lf-info-row">
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                  </div>
                ))}
              </div>
              {form.description.trim() && (
                <div className="lf-description">
                  <span className="lf-card-sub">Descrição</span>
                  {parseDescription(form.description).map((paragraph, index) => (
                    <p key={index}>
                      {paragraph.lines.map((line, lineIndex) => (
                        <span key={lineIndex}>
                          {line}
                          {lineIndex < paragraph.lines.length - 1 ? <br /> : null}
                        </span>
                      ))}
                    </p>
                  ))}
                </div>
              )}
            </div>

            <div className="lf-security-note">
              <ShieldCheck size={15} aria-hidden="true" />
              <span>Contato protegido via chat seguro da plataforma.</span>
            </div>

            {!isAuthenticated ? (
              <div className="lf-card lf-account-card">
                <div className="lf-account-head">
                  <div>
                    <h3 className="lf-account-title">Crie sua conta para publicar</h3>
                    <p className="lf-account-sub">Seu rascunho fica salvo. Entre ou crie sua conta somente agora, antes de publicar.</p>
                  </div>
                </div>

                {accountEmailExists ? (
                  <div className="rounded-xl p-4 bg-[#FEF2F2] border border-[#FECACA] space-y-3">
                    <p className="text-sm text-[#B91C1C] font-medium">
                      Este e-mail já está cadastrado. Entre na sua conta para publicar.
                    </p>
                    <Link
                      href="/entrar?redirect=/anunciar-carro/fluxo"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#1A1A1A] text-white text-sm font-semibold px-5 py-2.5 hover:bg-[#2D2D2D]"
                    >
                      Entrar na minha conta
                    </Link>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="text-xs font-medium text-[#3f3f3c]" htmlFor="account-name">Nome completo</label>
                      <input
                        id="account-name"
                        className="fingen-flow-input mt-1"
                        placeholder="Seu nome completo"
                        autoComplete="name"
                        value={account.name}
                        onChange={(e) => handleAccountInput('name', e.target.value)}
                        aria-invalid={accountErrors.name ? true : undefined}
                        aria-describedby={accountErrors.name ? 'account-name-error' : undefined}
                      />
                      {accountErrors.name ? <p id="account-name-error" className="listing-field-error">{accountErrors.name}</p> : null}
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#3f3f3c]" htmlFor="account-phone">Telefone</label>
                      <input
                        id="account-phone"
                        className="fingen-flow-input mt-1"
                        placeholder="(00) 00000-0000"
                        inputMode="tel"
                        autoComplete="tel"
                        value={account.phone}
                        onChange={(e) => handleAccountInput('phone', formatPhone(e.target.value))}
                        aria-invalid={accountErrors.phone ? true : undefined}
                        aria-describedby={accountErrors.phone ? 'account-phone-error' : undefined}
                      />
                      {accountErrors.phone ? <p id="account-phone-error" className="listing-field-error">{accountErrors.phone}</p> : null}
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#3f3f3c]" htmlFor="account-cpf">CPF</label>
                      <input
                        id="account-cpf"
                        className="fingen-flow-input mt-1"
                        placeholder="000.000.000-00"
                        maxLength={14}
                        autoComplete="off"
                        value={account.cpf}
                        onChange={(e) => handleAccountInput('cpf', formatCPF(e.target.value))}
                        aria-invalid={accountErrors.cpf ? true : undefined}
                        aria-describedby={accountErrors.cpf ? 'account-cpf-error' : undefined}
                      />
                      {accountErrors.cpf ? <p id="account-cpf-error" className="listing-field-error">{accountErrors.cpf}</p> : null}
                      <p className="mt-1 text-[11px] leading-relaxed text-[#6F6F6F]">
                        Usamos o CPF para validar sua identidade e ajudar a prevenir golpes. Ele não aparece no anúncio.{' '}
                        <Link href="/privacidade" className="font-semibold underline underline-offset-2">Saiba como tratamos seus dados</Link>.
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-xs font-medium text-[#3f3f3c]" htmlFor="account-email">E-mail</label>
                      <input
                        id="account-email"
                        type="email"
                        className="fingen-flow-input mt-1"
                        placeholder="voce@email.com"
                        autoComplete="email"
                        value={account.email}
                        onChange={(e) => handleAccountInput('email', e.target.value)}
                        aria-invalid={accountErrors.email ? true : undefined}
                        aria-describedby={accountErrors.email ? 'account-email-error' : undefined}
                      />
                      {accountErrors.email ? <p id="account-email-error" className="listing-field-error">{accountErrors.email}</p> : null}
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#3f3f3c]" htmlFor="account-password">Senha</label>
                      <input
                        id="account-password"
                        type="password"
                        className="fingen-flow-input mt-1"
                        placeholder="Crie uma senha"
                        autoComplete="new-password"
                        value={account.password}
                        onChange={(e) => handleAccountInput('password', e.target.value)}
                        aria-invalid={accountErrors.password ? true : undefined}
                        aria-describedby={accountErrors.password ? 'account-password-error' : undefined}
                      />
                      {accountErrors.password ? <p id="account-password-error" className="listing-field-error">{accountErrors.password}</p> : null}
                      <p className="mt-1 text-[11px] leading-relaxed text-[#3f3f3c]">Use 8+ caracteres, com uma letra maiúscula, um número e um símbolo.</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#3f3f3c]" htmlFor="account-confirm">Confirmar senha</label>
                      <input
                        id="account-confirm"
                        type="password"
                        className="fingen-flow-input mt-1"
                        placeholder="Repita a senha"
                        autoComplete="new-password"
                        value={account.confirmPassword}
                        onChange={(e) => handleAccountInput('confirmPassword', e.target.value)}
                        aria-invalid={accountErrors.confirmPassword ? true : undefined}
                        aria-describedby={accountErrors.confirmPassword ? 'account-confirm-error' : undefined}
                      />
                      {accountErrors.confirmPassword ? <p id="account-confirm-error" className="listing-field-error">{accountErrors.confirmPassword}</p> : null}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}
            </motion.div>
          </AnimatePresence>

          {imageUploadProgress && currentStep === 3 ? (
            <div className="hidden sm:block">
              <ImageUploadStatus progress={imageUploadProgress} />
            </div>
          ) : null}

          {error ? (
            <div className="listing-form-error" role="alert">
              <p className="listing-form-error-copy">{error}</p>
              {validationDetails.length > 0 ? (
                <ul className="listing-form-error-details">
                  {validationDetails.map((detail) => (
                    <li key={detail} className="flex items-start gap-2">
                      <span className="listing-form-error-bullet mt-0.5">•</span>
                      {detail}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}

          {success ? (
            <div className="lf-success" role="status">{success}</div>
          ) : null}

          {currentStep > 1 ? (
            <div className="lf-form-footer">
              <button
                type="button"
                onClick={prevStep}
                className="tfp-btn-secondary"
                disabled={saving || fipeLoading}
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </button>

              <button
                type="button"
                onClick={currentStep === 3 ? handleSubmit : nextStep}
                className={`tfp-btn-primary listing-next-step-button${currentStep === 3 ? ' listing-final-submit-button' : ''}`}
                disabled={saving || fipeLoading}
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Publicando...
                  </>
                ) : currentStep === 3 ? (
                  !isAuthenticated ? 'Criar conta e publicar' : 'Publicar anúncio'
                ) : (
                  <>
                    Próxima etapa
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <aside className="lf-rail" aria-label="Prévia do anúncio">
        <ListingLivePreview
          brand={form.brand}
          model={form.model}
          version={form.version}
          year={form.year}
          yearModel={form.yearModel}
          price={form.price}
          mileage={form.mileage}
          transmission={form.transmission || resolvedTransmissionValue}
          fuel={form.fuel || resolvedFuelValue}
          city={form.city}
          state={form.state}
          imageUrl={images[0]?.previewUrl || null}
          fipePrice={fipeResult?.price || null}
          fipePercent={comparison.diffPercent !== null ? Math.round(comparison.diffPercent) : null}
        />
        <div className="lf-rail-note">
          <strong>Publicação gratuita</strong>
          <p>Até 5 anúncios ativos por conta e 10 fotos por anúncio.</p>
          <ul className="lf-rail-list">
            <li><Check size={13} aria-hidden="true" /> Sem taxa para publicar</li>
            <li><MessageCircle size={13} aria-hidden="true" /> Contato pelo chat interno</li>
            <li><Camera size={13} aria-hidden="true" /> Você pode editar depois</li>
          </ul>
        </div>
      </aside>

      {currentStep >= 2 ? (
        <div className="lf-mobile-cta fixed inset-x-0 bottom-0 z-30 p-4 pb-[max(16px,env(safe-area-inset-bottom))] sm:hidden">
          {currentStep === 3 && imageUploadProgress ? (
            <div className="mb-3">
              <ImageUploadStatus progress={imageUploadProgress} />
            </div>
          ) : null}
          <button
            type="button"
            disabled={saving || fipeLoading}
            onClick={currentStep === 3 ? handleSubmit : nextStep}
            className="tfp-btn-primary w-full justify-center"
          >
            {currentStep === 2 ? (
              <>Próxima etapa <ArrowRight className="h-4 w-4" /></>
            ) : saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {imageUploadProgress ? 'Enviando fotos...' : 'Preparando publicação...'}
              </>
            ) : (
              !isAuthenticated ? 'Criar conta e publicar' : 'Publicar anúncio'
            )}
          </button>
        </div>
      ) : null}
    </div>
  )
}
