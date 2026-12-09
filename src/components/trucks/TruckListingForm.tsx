'use client'

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type MouseEvent } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'motion/react'
import { ArrowRight, Camera, CloseCircle, Refresh2, TickCircle, Truck, Warning2 } from 'iconsax-react'
import ListingStepper from '@/components/marketplace/ListingStepper'
import PlateInput from '@/components/marketplace/PlateInput'
import Magnet from '@/components/react-bits/Magnet'
import CountUp from '@/components/react-bits/CountUp'
import { AnimatedShinyText } from '@/components/magicui/animated-shiny-text'
import { IconsaxIcon } from '@/components/ui/iconsax-icon'
import { formatBRL } from '@/data/cars'
import {
  ACCOUNT_INITIAL,
  ACCOUNT_INPUT_IDS,
  formatCPF,
  formatPhone,
  getAccountErrors,
  type AccountErrors,
  type AccountField,
  type AccountForm,
} from '@/components/marketplace/account-fields'
import { normalizePlateFinal } from '@/lib/marketplace'
import { getSupabaseBrowserClient, isSupabaseBrowserConfigured } from '@/lib/supabase-browser'
import { TRUCK_CATEGORIES } from '@/lib/truck-seo'
import {
  TRUCK_LISTING_DRAFT_KEY,
  clearTruckListingDraftImages,
  loadTruckListingDraftImages,
  parseTruckListingDraft,
  saveTruckListingDraftImages,
  serializeTruckListingDraft,
} from '@/lib/truck-listing-draft'
import '@/components/marketplace/listing-flow.css'

/* Fluxo próprio de caminhão: usa a mesma API de anúncios e a mesma consulta de
   placa, mas tem as próprias etapas, campos (eixos, PBT, CMT, carroceria) e
   regras de validação. O visual é o do fluxo de carro. */

const MAX_PHOTOS = 10
const MAX_PHOTO_BYTES = 10 * 1024 * 1024
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const BODY_TYPES = ['Baú', 'Sider', 'Graneleiro', 'Tanque', 'Carga seca', 'Baú frigorífico', 'Boiadeira', 'Basculante', 'Plataforma', 'Outra']
const CABIN_TYPES = ['Leito', 'Teto baixo', 'Teto alto', 'Dupla']
const FUELS = ['Diesel', 'Gasolina', 'Flex', 'Elétrico', 'Gás']
const TRANSMISSIONS = ['Manual', 'Automatizado', 'Automático']
const UF_OPTIONS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO']

type TruckForm = {
  brand: string
  model: string
  version: string
  year: string
  yearModel: string
  color: string
  truckType: string
  axles: string
  loadCapacity: string
  pbt: string
  cmt: string
  bodyType: string
  cabin: string
  category: string
  price: string
  mileage: string
  fuel: string
  transmission: string
  city: string
  state: string
  description: string
}

const EMPTY_FORM: TruckForm = {
  brand: '', model: '', version: '', year: '', yearModel: '', color: '',
  truckType: '', axles: '', loadCapacity: '', pbt: '', cmt: '', bodyType: '', cabin: '', category: '',
  price: '', mileage: '', fuel: 'Diesel', transmission: '', city: '', state: '', description: '',
}

type Photo = { file: File; preview: string }
type Errors = Partial<Record<keyof TruckForm | 'photos', string>>

function draftImages(photos: Photo[]) {
  return photos.map(({ file }, index) => ({
    id: String(index).padStart(2, '0'),
    name: file.name,
    type: file.type,
    lastModified: file.lastModified,
    blob: file,
  }))
}

function digits(value: string): number {
  return Number(value.replace(/\D/g, ''))
}

/** Casa o texto vindo da consulta de placa com uma opção da lista (sem acento e sem caixa). */
function matchOption(options: readonly string[], value: string | null | undefined): string {
  if (!value) return ''
  const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
  const target = fold(value)
  return options.find((option) => fold(option) === target) || ''
}

function matchTruckType(value: string | null | undefined): string {
  if (!value) return ''
  const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
  const target = fold(value)
  const found = TRUCK_CATEGORIES.find((category) => fold(category.name) === target || category.slug === target)
  return found ? found.slug : ''
}

function validateStepVehicle(form: TruckForm): Errors {
  const errors: Errors = {}
  const year = digits(form.year)
  const yearModel = digits(form.yearModel)
  if (!form.brand.trim()) errors.brand = 'Informe a marca.'
  if (!form.model.trim()) errors.model = 'Informe o modelo.'
  if (year < 1950 || year > 2100) errors.year = 'Ano de fabricação inválido.'
  if (yearModel < 1950 || yearModel > 2100) errors.yearModel = 'Ano do modelo inválido.'
  if (!form.truckType) errors.truckType = 'Escolha o tipo de caminhão.'
  if (!form.axles || digits(form.axles) < 2) errors.axles = 'Informe o número de eixos (mínimo 2).'
  if (!form.loadCapacity || digits(form.loadCapacity) <= 0) errors.loadCapacity = 'Informe a capacidade de carga em kg.'
  return errors
}

function validateStepSale(form: TruckForm, photoCount: number): Errors {
  const errors: Errors = {}
  if (digits(form.price) <= 0) errors.price = 'Informe o preço pedido.'
  if (form.mileage === '') errors.mileage = 'Informe a quilometragem.'
  if (!form.fuel) errors.fuel = 'Selecione o combustível.'
  if (!form.transmission) errors.transmission = 'Selecione o câmbio.'
  if (!form.city.trim()) errors.city = 'Informe a cidade.'
  if (!UF_OPTIONS.includes(form.state)) errors.state = 'Selecione o estado.'
  if (photoCount === 0) errors.photos = 'Adicione pelo menos uma foto.'
  return errors
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="listing-flow-field-label">{label}</label>
      {children}
      {error ? <p className="listing-field-error mt-1 flex items-center gap-1"><IconsaxIcon icon={Warning2} size={13} aria-hidden="true" />{error}</p> : null}
    </div>
  )
}

export default function TruckListingForm() {
  const router = useRouter()
  const [storedStep, setStep] = useState(1)
  const [form, setForm] = useState<TruckForm>(EMPTY_FORM)
  const [plate, setPlate] = useState('')
  const [fipe, setFipe] = useState<{ price: number | null; reference: string | null }>({ price: null, reference: null })
  const [photos, setPhotos] = useState<Photo[]>([])
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [details, setDetails] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  // Sem conta: a etapa 3 vira revisão e a etapa 4 é o cadastro.
  // Enquanto a sessão não for confirmada, já assume que falta a conta.
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(() => isSupabaseBrowserConfigured() ? null : false)
  const [account, setAccount] = useState<AccountForm>(ACCOUNT_INITIAL)
  const [accountErrors, setAccountErrors] = useState<AccountErrors>({})
  const [accountEmailExists, setAccountEmailExists] = useState(false)
  const [draftReady, setDraftReady] = useState(false)
  const draftPublished = useRef(false)
  const photoStorageReady = useRef(false)
  const photoPreviews = useRef(new Set<string>())

  const needsAccount = isAuthenticated !== true
  const step = !needsAccount && storedStep === 4 ? 3 : storedStep

  useEffect(() => {
    let active = true
    const previews = photoPreviews.current

    const restoreDraft = async () => {
      try {
        const draft = parseTruckListingDraft(localStorage.getItem(TRUCK_LISTING_DRAFT_KEY), EMPTY_FORM)
        if (draft) {
          setForm(draft.form)
          setPlate(draft.plate)
          setFipe(draft.fipe)
          setStep(draft.step)
        }
      } catch {
        // The flow remains usable when browser storage is unavailable.
      }

      try {
        const images = await loadTruckListingDraftImages()
        if (!active) return
        const restored = images
          .filter((image) => PHOTO_TYPES.includes(image.type) && image.blob.size <= MAX_PHOTO_BYTES)
          .slice(0, MAX_PHOTOS)
          .map((image) => {
            const file = new File([image.blob], image.name, { type: image.type, lastModified: image.lastModified })
            const preview = URL.createObjectURL(file)
            previews.add(preview)
            return { file, preview }
          })
        setPhotos(restored)
        photoStorageReady.current = true
      } catch {
        // Do not overwrite stored photos with an empty list after a failed read.
        if (active) setErrors((prev) => ({ ...prev, photos: 'Não foi possível recuperar as fotos salvas. Confira e adicione as fotos novamente.' }))
      } finally {
        if (active) setDraftReady(true)
      }
    }

    void restoreDraft()
    return () => {
      active = false
      previews.forEach((preview) => URL.revokeObjectURL(preview))
      previews.clear()
    }
  }, [])

  useEffect(() => {
    if (!draftReady || draftPublished.current) return
    try {
      localStorage.setItem(TRUCK_LISTING_DRAFT_KEY, serializeTruckListingDraft({ form, plate, fipe, step }))
    } catch {
      // Keep edits in memory if localStorage is blocked or full.
    }
  }, [draftReady, form, plate, fipe, step])

  useEffect(() => {
    if (!draftReady || !photoStorageReady.current || draftPublished.current) return
    void saveTruckListingDraftImages(draftImages(photos)).catch(() => {
      setErrors((prev) => ({ ...prev, photos: 'Não foi possível guardar as fotos neste navegador. Adicione-as novamente se sair desta página.' }))
    })
  }, [draftReady, photos])

  const goToLogin = async (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      try {
        localStorage.setItem(TRUCK_LISTING_DRAFT_KEY, serializeTruckListingDraft({ form, plate, fipe, step }))
      } catch {
        // Login remains available when localStorage is unavailable.
      }
      if (photoStorageReady.current) await saveTruckListingDraftImages(draftImages(photos))
      router.push('/entrar?redirect=/caminhoes/anunciar')
    } catch {
      setFormError('Não foi possível guardar as fotos. Tente entrar novamente para preservar seu anúncio.')
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    if (!isSupabaseBrowserConfigured()) return

    let unsubscribe: (() => void) | null = null
    let active = true

    const boot = async () => {
      const supabase = getSupabaseBrowserClient()
      const { data } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }))
      if (active) setIsAuthenticated(!!data.session)

      const { data: authData } = supabase.auth.onAuthStateChange((_event: string, session: { access_token?: string } | null) => {
        if (active) setIsAuthenticated(!!session)
      })
      unsubscribe = () => authData.subscription.unsubscribe()
    }

    void boot()

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  const set = (field: keyof TruckForm) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const setAccountField = (field: AccountField, value: string) => {
    setAccount((prev) => ({ ...prev, [field]: value }))
    setAccountEmailExists(false)
    if (accountErrors[field]) setAccountErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const goTo = (next: number) => {
    setFormError(null)
    setDetails([])
    setStep(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleNext = () => {
    if (step === 1) {
      const found = validateStepVehicle(form)
      setErrors(found)
      if (Object.keys(found).length > 0) return
      goTo(2)
      return
    }
    if (step === 2) {
      const found = validateStepSale(form, photos.length)
      setErrors(found)
      if (Object.keys(found).length > 0) return
      goTo(3)
    }
  }

  const handlePlateFound = (data: Parameters<NonNullable<React.ComponentProps<typeof PlateInput>['onPlateFound']>>[0]) => {
    setPlate(data.plate || '')
    setFipe({ price: data.fipePrice ?? null, reference: data.fipeReference ?? null })
    setForm((prev) => ({
      ...prev,
      brand: data.brand || prev.brand,
      model: data.model || prev.model,
      version: data.version || prev.version,
      year: data.year ? String(data.year) : prev.year,
      yearModel: data.yearModel ? String(data.yearModel) : prev.yearModel,
      color: data.color || prev.color,
      truckType: matchTruckType(data.truck_type) || prev.truckType,
      axles: data.axles != null ? String(data.axles) : prev.axles,
      loadCapacity: data.load_capacity != null ? String(data.load_capacity) : prev.loadCapacity,
      pbt: data.pbt != null ? String(data.pbt) : prev.pbt,
      cmt: data.cmt != null ? String(data.cmt) : prev.cmt,
      bodyType: matchOption(BODY_TYPES, data.truck_body_type) || prev.bodyType,
      cabin: matchOption(CABIN_TYPES, data.cabin_type) || prev.cabin,
      category: data.truck_category || prev.category,
      fuel: matchOption(FUELS, data.fuel) || prev.fuel,
      transmission: matchOption(TRANSMISSIONS, data.transmission) || prev.transmission,
    }))
    setErrors({})
  }

  const addPhotos = (event: ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(event.target.files || [])
    event.target.value = ''
    const accepted: Photo[] = []
    let problem: string | null = null
    for (const file of incoming) {
      if (!PHOTO_TYPES.includes(file.type)) { problem = 'Use fotos em JPG, PNG ou WEBP.'; continue }
      if (file.size > MAX_PHOTO_BYTES) { problem = 'Cada foto pode ter até 10 MB.'; continue }
      const preview = URL.createObjectURL(file)
      photoPreviews.current.add(preview)
      accepted.push({ file, preview })
    }
    const room = MAX_PHOTOS - photos.length
    if (accepted.length > room) problem = `Você pode enviar até ${MAX_PHOTOS} fotos.`
    const next = [...photos, ...accepted.slice(0, Math.max(room, 0))]
    accepted.slice(Math.max(room, 0)).forEach(({ preview }) => {
      URL.revokeObjectURL(preview)
      photoPreviews.current.delete(preview)
    })
    photoStorageReady.current = true
    setPhotos(next)
    setErrors((prev) => ({ ...prev, photos: problem ?? undefined }))
  }

  const removePhoto = (index: number) => {
    const target = photos[index]
    if (target) {
      URL.revokeObjectURL(target.preview)
      photoPreviews.current.delete(target.preview)
    }
    photoStorageReady.current = true
    setPhotos((prev) => prev.filter((_, i) => i !== index))
  }

  const buildPayload = () => {
    const plateFinal = normalizePlateFinal(plate)
    return {
      title: [form.brand, form.model, form.yearModel].join(' ').replace(/\s+/g, ' ').trim(),
      description: form.description.trim() || null,
      vehicle_type: 'truck',
      brand: form.brand.trim(),
      model: form.model.trim(),
      version: form.version.trim() || null,
      year: digits(form.year),
      year_model: digits(form.yearModel),
      mileage: digits(form.mileage),
      price: digits(form.price),
      transmission: form.transmission,
      fuel: form.fuel,
      color: form.color.trim() || 'Não informado',
      body_type: 'Caminhão',
      city: form.city.trim(),
      state: form.state,
      optional_items: [],
      engine: null,
      horsepower: null,
      plate_final: plateFinal,
      plate: plate.trim() || null,
      doors: null,
      vin: null,
      truck_type: form.truckType,
      load_capacity: digits(form.loadCapacity),
      axles: digits(form.axles),
      truck_body_type: form.bodyType || null,
      cabin_type: form.cabin || null,
      pbt: form.pbt ? digits(form.pbt) : null,
      cmt: form.cmt ? digits(form.cmt) : null,
      truck_category: form.category || null,
      fipe_price: fipe.price,
      fipe_reference_month: fipe.reference,
      structured_data: { source: 'truck_flow' },
    }
  }

  /** Cria a conta e entra. Retorna a mensagem de erro, ou null em sucesso. */
  const createAccount = async (): Promise<string | null> => {
    const found = getAccountErrors(account)
    if (found.length > 0) {
      const mapped: AccountErrors = Object.fromEntries(found.map((item) => [item.key, item.message]))
      setAccountErrors(mapped)
      window.setTimeout(() => document.getElementById(ACCOUNT_INPUT_IDS[found[0].key])?.focus(), 0)
      return found[0].message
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
      return 'Este e-mail já está cadastrado. Faça login para publicar seu anúncio.'
    }
    if (!signupRes.ok) {
      const body = await signupRes.json().catch(() => ({}))
      return body?.error || 'Não foi possível criar sua conta.'
    }

    const { error: signInError } = await getSupabaseBrowserClient().auth.signInWithPassword({
      email: account.email.trim().toLowerCase(),
      password: account.password,
    })
    if (signInError) return 'Conta criada, mas não foi possível entrar automaticamente. Faça login para publicar.'
    setIsAuthenticated(true)
    return null
  }

  const publish = async () => {
    setFormError(null)
    setDetails([])
    if (!isSupabaseBrowserConfigured()) {
      setFormError('Serviço indisponível no momento. Tente novamente mais tarde.')
      return
    }
    setSaving(true)
    let createdId: string | null = null
    let uploadedPaths: string[] = []
    try {
      const supabase = getSupabaseBrowserClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token || !session.user?.id) {
        setIsAuthenticated(false)
        setStep(4)
        setFormError('Entre ou crie sua conta para publicar. Seus dados do anúncio continuam preenchidos.')
        return
      }
      const headers = { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }

      const createResponse = await fetch('/api/marketplace/listings', {
        method: 'POST',
        headers,
        body: JSON.stringify(buildPayload()),
      })
      if (!createResponse.ok) {
        const body = await createResponse.json().catch(() => ({}))
        setDetails(Array.isArray(body?.details) ? body.details.filter((item: unknown): item is string => typeof item === 'string') : [])
        throw new Error(body.error || 'Falha ao criar anúncio.')
      }
      const created = (await createResponse.json()) as { id: string; slug: string }
      createdId = created.id

      const uploaded: Array<{ storage_path: string; public_url: string; sort_order: number; is_primary: boolean }> = []
      for (let i = 0; i < photos.length; i += 1) {
        const file = photos[i].file
        const safeName = file.name.replace(/[^a-zA-Z0-9_.-]/g, '-')
        const storagePath = `${session.user.id}/${created.id}/${String(i + 1).padStart(2, '0')}-${Date.now()}-${safeName}`
        const { error: uploadError } = await supabase.storage
          .from('vehicle-listings')
          .upload(storagePath, file, { upsert: false, contentType: file.type, cacheControl: '31536000' })
        if (uploadError) throw new Error(`Falha no upload de imagem: ${uploadError.message}`)
        uploadedPaths = [...uploadedPaths, storagePath]
        const { data: urlData } = supabase.storage.from('vehicle-listings').getPublicUrl(storagePath)
        uploaded.push({ storage_path: storagePath, public_url: urlData.publicUrl, sort_order: i, is_primary: i === 0 })
      }

      const imageResponse = await fetch(`/api/marketplace/listings/${created.id}/images`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ images: uploaded }),
      })
      if (!imageResponse.ok) {
        const body = await imageResponse.json().catch(() => ({}))
        throw new Error(body.error || 'Falha ao salvar as fotos do anúncio.')
      }

      draftPublished.current = true
      try {
        localStorage.removeItem(TRUCK_LISTING_DRAFT_KEY)
      } catch {
        // Storage cleanup must not undo an already published listing.
      }
      await clearTruckListingDraftImages().catch(() => undefined)
      router.push(`/caminhoes/anuncio/${created.slug}`)
    } catch (error) {
      // Se as fotos não subiram, remove o que foi enviado e o anúncio incompleto.
      if (uploadedPaths.length > 0) {
        await getSupabaseBrowserClient().storage.from('vehicle-listings').remove(uploadedPaths).catch(() => null)
      }
      if (createdId) {
        const session = await getSupabaseBrowserClient().auth
          .getSession()
          .then((r: { data: { session: { access_token: string } | null } }) => r.data.session)
          .catch(() => null)
        await fetch(`/api/marketplace/listings/${createdId}`, {
          method: 'DELETE',
          headers: session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : undefined,
        }).catch(() => null)
      }
      setFormError(error instanceof Error ? error.message : 'Não foi possível publicar o anúncio.')
    } finally {
      setSaving(false)
    }
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving || !draftReady) return
    if (step < 3) {
      handleNext()
      return
    }
    if (step === 3 && needsAccount) {
      goTo(4)
      return
    }

    setSaving(true)
    try {
      if (needsAccount) {
        const accountError = await createAccount()
        if (accountError) {
          setFormError(accountError)
          return
        }
      }
      await publish()
    } finally {
      setSaving(false)
    }
  }

  if (!draftReady) {
    return <p className="flex items-center gap-2 py-8 text-sm text-[#5f5f5c]" role="status"><IconsaxIcon icon={Refresh2} size={17} className="animate-spin" aria-hidden="true" /> Recuperando seu anúncio…</p>
  }

  const previewPrice = digits(form.price)
  const previewMileage = digits(form.mileage)
  const previewLoad = digits(form.loadCapacity)
  const previewType = TRUCK_CATEGORIES.find((category) => category.slug === form.truckType)?.name
  const cover = photos[0]?.preview
  const previewMeta = [form.yearModel, previewMileage > 0 ? `${previewMileage.toLocaleString('pt-BR')} km` : null].filter(Boolean).join(' · ')

  return (
    <div className="truck-flow-layout">
      <div className="truck-flow-form-col">
      <form className="truck-flow-form" onSubmit={handleSubmit} aria-busy={saving} noValidate>
      <ListingStepper
        currentStep={step}
        showAccountStep={needsAccount || step === 4}
        variant="pill"
        onStepChange={(target) => { if (target < step) goTo(target) }}
      />

      <motion.div
        key={step}
        className="truck-flow-step"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      >
      {step === 1 ? (
        <div className="space-y-6">
          <div>
            <h2 className="tfp-section-title">Dados do caminhão</h2>
            <p className="tfp-section-sub">Consulte a placa para preencher os dados ou preencha manualmente.</p>
          </div>

          <div className="fingen-flow-substep-card truck-flow-plate p-3 sm:p-5">
            <PlateInput onPlateFound={handlePlateFound} />
          </div>

          <div className="fingen-flow-substep-card p-3 sm:p-5 space-y-4">
            <p className="fingen-flow-field-label">Identificação</p>
            <div className="grid grid-cols-2 gap-3">
              <Field id="truck-brand" label="Marca" error={errors.brand}>
                <input id="truck-brand" className="fingen-flow-input" value={form.brand} onChange={set('brand')} placeholder="Ex: Scania" />
              </Field>
              <Field id="truck-model" label="Modelo" error={errors.model}>
                <input id="truck-model" className="fingen-flow-input" value={form.model} onChange={set('model')} placeholder="Ex: R 450" />
              </Field>
              <Field id="truck-year" label="Ano de fabricação" error={errors.year}>
                <input id="truck-year" className="fingen-flow-input" inputMode="numeric" maxLength={4} value={form.year} onChange={set('year')} placeholder="2019" />
              </Field>
              <Field id="truck-year-model" label="Ano do modelo" error={errors.yearModel}>
                <input id="truck-year-model" className="fingen-flow-input" inputMode="numeric" maxLength={4} value={form.yearModel} onChange={set('yearModel')} placeholder="2020" />
              </Field>
              <Field id="truck-color" label="Cor">
                <input id="truck-color" className="fingen-flow-input" value={form.color} onChange={set('color')} placeholder="Ex: Branco" />
              </Field>
            </div>
          </div>

          <div className="fingen-flow-substep-card p-3 sm:p-5 space-y-4">
            <p className="fingen-flow-field-label">Ficha técnica</p>
            <div className="grid grid-cols-2 gap-3">
              <Field id="truck-type" label="Tipo de caminhão" error={errors.truckType}>
                <select id="truck-type" className="fingen-flow-input" value={form.truckType} onChange={set('truckType')}>
                  <option value="">Selecione</option>
                  {TRUCK_CATEGORIES.map((category) => (
                    <option key={category.slug} value={category.slug}>{category.name}</option>
                  ))}
                </select>
              </Field>
              <Field id="truck-axles" label="Eixos" error={errors.axles}>
                <input id="truck-axles" className="fingen-flow-input" inputMode="numeric" value={form.axles} onChange={set('axles')} placeholder="Ex: 6" />
              </Field>
              <Field id="truck-load" label="Capacidade de carga (kg)" error={errors.loadCapacity}>
                <input id="truck-load" className="fingen-flow-input" inputMode="numeric" value={form.loadCapacity} onChange={set('loadCapacity')} placeholder="Ex: 14000" />
              </Field>
              <Field id="truck-pbt" label="PBT (kg)">
                <input id="truck-pbt" className="fingen-flow-input" inputMode="numeric" value={form.pbt} onChange={set('pbt')} placeholder="Opcional" />
              </Field>
              <Field id="truck-cmt" label="CMT (kg)">
                <input id="truck-cmt" className="fingen-flow-input" inputMode="numeric" value={form.cmt} onChange={set('cmt')} placeholder="Opcional" />
              </Field>
              <Field id="truck-body" label="Carroceria">
                <select id="truck-body" className="fingen-flow-input" value={form.bodyType} onChange={set('bodyType')}>
                  <option value="">Não informada</option>
                  {BODY_TYPES.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </Field>
              <Field id="truck-cabin" label="Cabine">
                <select id="truck-cabin" className="fingen-flow-input" value={form.cabin} onChange={set('cabin')}>
                  <option value="">Não informada</option>
                  {CABIN_TYPES.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </Field>
            </div>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-6">
          <div>
            <h2 className="tfp-section-title">Preço e fotos</h2>
            <p className="tfp-section-sub">Defina o preço, informe o estado do caminhão e adicione fotos.</p>
          </div>

          <div className="fingen-flow-substep-card p-3 sm:p-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field id="truck-price" label="Preço pedido (R$)" error={errors.price}>
                <input id="truck-price" className="fingen-flow-input" inputMode="numeric" value={form.price} onChange={set('price')} placeholder="Ex: 185000" />
              </Field>
              <Field id="truck-mileage" label="Quilometragem (km)" error={errors.mileage}>
                <input id="truck-mileage" className="fingen-flow-input" inputMode="numeric" value={form.mileage} onChange={set('mileage')} placeholder="Ex: 420000" />
              </Field>
              <Field id="truck-fuel" label="Combustível" error={errors.fuel}>
                <select id="truck-fuel" className="fingen-flow-input" value={form.fuel} onChange={set('fuel')}>
                  <option value="">Selecione</option>
                  {FUELS.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </Field>
              <Field id="truck-transmission" label="Câmbio" error={errors.transmission}>
                <select id="truck-transmission" className="fingen-flow-input" value={form.transmission} onChange={set('transmission')}>
                  <option value="">Selecione</option>
                  {TRANSMISSIONS.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </Field>
              <Field id="truck-city" label="Cidade" error={errors.city}>
                <input id="truck-city" className="fingen-flow-input" value={form.city} onChange={set('city')} placeholder="Ex: Campinas" />
              </Field>
              <Field id="truck-state" label="Estado (UF)" error={errors.state}>
                <select id="truck-state" className="fingen-flow-input" value={form.state} onChange={set('state')}>
                  <option value="">Selecione</option>
                  {UF_OPTIONS.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
                </select>
              </Field>
            </div>
          </div>

          <div className="fingen-flow-substep-card truck-flow-photos p-3 sm:p-5 space-y-3">
            <div className="truck-flow-photos-head">
              <p className="fingen-flow-field-label">Fotos ({photos.length}/{MAX_PHOTOS})</p>
              <label className="truck-flow-add-photo">
                <IconsaxIcon icon={Camera} size={16} aria-hidden="true" /> Adicionar fotos
                <input type="file" accept={PHOTO_TYPES.join(',')} multiple className="sr-only" onChange={addPhotos} />
              </label>
            </div>
            {errors.photos ? <p className="listing-field-error flex items-center gap-1"><IconsaxIcon icon={Warning2} size={13} aria-hidden="true" />{errors.photos}</p> : null}
            {photos.length > 0 ? (
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {photos.map((photo, index) => (
                  <li key={photo.preview} className="truck-flow-photo">
                    <img src={photo.preview} alt={`Foto ${index + 1} do caminhão`} className="h-full w-full object-cover" />
                    {index === 0 ? <span className="truck-flow-photo-cover">capa</span> : null}
                    <button type="button" onClick={() => removePhoto(index)} aria-label={`Remover foto ${index + 1}`} className="truck-flow-photo-remove">
                      <IconsaxIcon icon={CloseCircle} size={15} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="fingen-flow-substep-card p-3 sm:p-5 space-y-2">
            <Field id="truck-description" label="Descrição (opcional)">
              <textarea id="truck-description" className="fingen-flow-input listing-description-field" rows={5} value={form.description} onChange={set('description')} placeholder="Estado de conservação, revisões, documentação, o que está incluso." />
            </Field>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-6">
          <div>
            <h2 className="tfp-section-title">{needsAccount ? 'Confira antes de continuar' : 'Confira e publique'}</h2>
            <p className="tfp-section-sub">
              {needsAccount
                ? 'Revise os dados do caminhão. Na próxima etapa você cria sua conta e publica.'
                : 'Veja como o anúncio vai aparecer antes de publicar.'}
            </p>
          </div>

          <div className="fingen-flow-substep-card p-3 sm:p-5">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <dt className="text-[#5f5f5c]">Veículo</dt><dd className="font-semibold text-[#111]">{form.brand} {form.model} {form.yearModel}</dd>
              <dt className="text-[#5f5f5c]">Tipo</dt><dd className="font-semibold text-[#111]">{TRUCK_CATEGORIES.find((c) => c.slug === form.truckType)?.name || '—'}</dd>
              <dt className="text-[#5f5f5c]">Eixos</dt><dd className="font-semibold text-[#111]">{form.axles}</dd>
              <dt className="text-[#5f5f5c]">Capacidade</dt><dd className="font-semibold text-[#111]">{digits(form.loadCapacity).toLocaleString('pt-BR')} kg</dd>
              <dt className="text-[#5f5f5c]">Quilometragem</dt><dd className="font-semibold text-[#111]">{digits(form.mileage).toLocaleString('pt-BR')} km</dd>
              <dt className="text-[#5f5f5c]">Local</dt><dd className="font-semibold text-[#111]">{form.city} / {form.state}</dd>
              <dt className="text-[#5f5f5c]">Preço</dt><dd className="font-semibold text-[#111]">R$ {digits(form.price).toLocaleString('pt-BR')}</dd>
              <dt className="text-[#5f5f5c]">Fotos</dt><dd className="font-semibold text-[#111]">{photos.length}</dd>
            </dl>
          </div>

          {formError ? (
            <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]" role="alert">
              <p className="font-semibold">{formError}</p>
              {details.length > 0 ? <ul className="mt-2 list-disc pl-5">{details.map((detail) => <li key={detail}>{detail}</li>)}</ul> : null}
            </div>
          ) : null}

        </div>
      ) : null}

      {step === 4 ? (
        <div className="space-y-6">
          <div>
            <h2 className="tfp-section-title">Crie sua conta</h2>
            <p className="tfp-section-sub">Última etapa: seus dados do anúncio ficam guardados e a publicação é imediata.</p>
          </div>

          <div className="fingen-flow-substep-card p-3 sm:p-5">
            {accountEmailExists ? (
              <div className="rounded-xl p-4 bg-[#FEF2F2] border border-[#FECACA] space-y-3">
                <p className="text-sm text-[#B91C1C] font-medium">
                  Este e-mail já está cadastrado. Entre na sua conta para publicar.
                </p>
                <Link
                  href="/entrar?redirect=/caminhoes/anunciar"
                  onClick={goToLogin}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1A1A1A] text-white text-sm font-semibold px-5 py-2.5 hover:bg-[#2D2D2D]"
                >
                  Entrar na minha conta
                </Link>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium text-[#767676]" htmlFor="account-name">Nome completo</label>
                  <input
                    id="account-name"
                    className="fingen-flow-input mt-1"
                    placeholder="Seu nome completo"
                    autoComplete="name"
                    value={account.name}
                    onChange={(e) => setAccountField('name', e.target.value)}
                    aria-invalid={accountErrors.name ? true : undefined}
                    aria-describedby={accountErrors.name ? 'account-name-error' : undefined}
                  />
                  {accountErrors.name ? <p id="account-name-error" className="listing-field-error">{accountErrors.name}</p> : null}
                </div>
                <div>
                  <label className="text-xs font-medium text-[#767676]" htmlFor="account-phone">Telefone</label>
                  <input
                    id="account-phone"
                    className="fingen-flow-input mt-1"
                    placeholder="(00) 00000-0000"
                    inputMode="tel"
                    autoComplete="tel"
                    value={account.phone}
                    onChange={(e) => setAccountField('phone', formatPhone(e.target.value))}
                    aria-invalid={accountErrors.phone ? true : undefined}
                    aria-describedby={accountErrors.phone ? 'account-phone-error' : undefined}
                  />
                  {accountErrors.phone ? <p id="account-phone-error" className="listing-field-error">{accountErrors.phone}</p> : null}
                </div>
                <div>
                  <label className="text-xs font-medium text-[#767676]" htmlFor="account-cpf">CPF</label>
                  <input
                    id="account-cpf"
                    className="fingen-flow-input mt-1"
                    placeholder="000.000.000-00"
                    maxLength={14}
                    autoComplete="off"
                    value={account.cpf}
                    onChange={(e) => setAccountField('cpf', formatCPF(e.target.value))}
                    aria-invalid={accountErrors.cpf ? true : undefined}
                    aria-describedby={accountErrors.cpf ? 'account-cpf-error' : undefined}
                  />
                  {accountErrors.cpf ? <p id="account-cpf-error" className="listing-field-error">{accountErrors.cpf}</p> : null}
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium text-[#767676]" htmlFor="account-email">E-mail</label>
                  <input
                    id="account-email"
                    type="email"
                    className="fingen-flow-input mt-1"
                    placeholder="voce@email.com"
                    autoComplete="email"
                    value={account.email}
                    onChange={(e) => setAccountField('email', e.target.value)}
                    aria-invalid={accountErrors.email ? true : undefined}
                    aria-describedby={accountErrors.email ? 'account-email-error' : undefined}
                  />
                  {accountErrors.email ? <p id="account-email-error" className="listing-field-error">{accountErrors.email}</p> : null}
                </div>
                <div>
                  <label className="text-xs font-medium text-[#767676]" htmlFor="account-password">Senha</label>
                  <input
                    id="account-password"
                    type="password"
                    className="fingen-flow-input mt-1"
                    placeholder="Crie uma senha"
                    autoComplete="new-password"
                    value={account.password}
                    onChange={(e) => setAccountField('password', e.target.value)}
                    aria-invalid={accountErrors.password ? true : undefined}
                    aria-describedby={accountErrors.password ? 'account-password-error' : undefined}
                  />
                  {accountErrors.password ? <p id="account-password-error" className="listing-field-error">{accountErrors.password}</p> : null}
                  <p className="mt-1 text-[11px] leading-relaxed text-[#767676]">Use 8+ caracteres, com uma letra maiúscula, um número e um símbolo.</p>
                </div>
                <div>
                  <label className="text-xs font-medium text-[#767676]" htmlFor="account-confirm">Confirmar senha</label>
                  <input
                    id="account-confirm"
                    type="password"
                    className="fingen-flow-input mt-1"
                    placeholder="Repita a senha"
                    autoComplete="new-password"
                    value={account.confirmPassword}
                    onChange={(e) => setAccountField('confirmPassword', e.target.value)}
                    aria-invalid={accountErrors.confirmPassword ? true : undefined}
                    aria-describedby={accountErrors.confirmPassword ? 'account-confirm-error' : undefined}
                  />
                  {accountErrors.confirmPassword ? <p id="account-confirm-error" className="listing-field-error">{accountErrors.confirmPassword}</p> : null}
                </div>
              </div>
            )}
          </div>

          <p className="text-[13px] text-[#767676]">
            Já tem conta?{' '}
            <Link href="/entrar?redirect=/caminhoes/anunciar" onClick={goToLogin} className="font-semibold text-[#111] underline underline-offset-2">
              Entrar
            </Link>
          </p>
        </div>
      ) : null}
      </motion.div>

      {/* Erro da publicação/conta: aparece na revisão e na etapa 4. */}
      {formError && step !== 3 ? (
        <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]" role="alert">
          <p className="font-semibold">{formError}</p>
          {details.length > 0 ? <ul className="mt-2 list-disc pl-5">{details.map((detail) => <li key={detail}>{detail}</li>)}</ul> : null}
        </div>
      ) : null}

      <div className="truck-flow-actions">
        <div className="truck-flow-actions-row">
          {step > 1 ? (
            <button type="button" onClick={() => goTo(step - 1)} className="tfp-btn-secondary truck-flow-back-btn" disabled={saving}>
              Voltar
            </button>
          ) : <span />}

          <Magnet padding={26} magnetStrength={4} wrapperClassName="truck-flow-cta-magnet">
            {step < 3 ? (
              <button type="submit" className="tfp-btn-primary magic-shimmer listing-next-step-button" disabled={saving}>
                Próxima etapa <IconsaxIcon icon={ArrowRight} size={17} aria-hidden="true" />
              </button>
            ) : step === 3 && needsAccount ? (
              <button type="submit" className="tfp-btn-primary magic-shimmer listing-next-step-button" disabled={saving}>
                Próxima etapa <IconsaxIcon icon={ArrowRight} size={17} aria-hidden="true" />
              </button>
            ) : step === 4 ? (
              <button type="submit" className="tfp-btn-primary magic-shimmer listing-final-submit-button" disabled={saving}>
                {saving ? <IconsaxIcon icon={Refresh2} size={17} className="animate-spin" aria-hidden="true" /> : <IconsaxIcon icon={TickCircle} size={17} aria-hidden="true" />}
                {saving ? 'Publicando…' : 'Criar conta e publicar'}
              </button>
            ) : (
              <button type="submit" className="tfp-btn-primary magic-shimmer listing-final-submit-button" disabled={saving}>
                {saving ? <IconsaxIcon icon={Refresh2} size={17} className="animate-spin" aria-hidden="true" /> : <IconsaxIcon icon={TickCircle} size={17} aria-hidden="true" />}
                {saving ? 'Publicando…' : 'Publicar anúncio grátis'}
              </button>
            )}
          </Magnet>
        </div>
      </div>
      </form>
      </div>

      <aside className="truck-flow-aside" aria-label="Prévia do anúncio">
        <div className="truck-flow-preview">
          <div className="truck-flow-preview-head">
            <span className="truck-flow-preview-live"><span aria-hidden="true" /><AnimatedShinyText>prévia ao vivo</AnimatedShinyText></span>
            <span className="truck-flow-preview-step">{String(step).padStart(2, '0')} / 04</span>
          </div>

          <div className="truck-flow-preview-media">
            {cover ? <img src={cover} alt="Primeira foto do caminhão" /> : <IconsaxIcon icon={Truck} size={38} variant="Linear" aria-hidden="true" />}
          </div>

          <div className="truck-flow-preview-body">
            <span className="truck-flow-preview-brand">{form.brand || 'marca'}</span>
            <h2>{form.model || 'Modelo do caminhão'}</h2>
            <p>{previewMeta || 'Ano e quilometragem aparecem aqui'}</p>
            <strong>
              {previewPrice > 0
                ? <CountUp to={previewPrice} prefix="R$ " separator="." duration={0.6} />
                : 'Preço a definir'}
            </strong>
          </div>

          <dl className="truck-flow-preview-specs">
            <div><dt>tipo</dt><dd>{previewType || '—'}</dd></div>
            <div><dt>eixos</dt><dd>{form.axles || '—'}</dd></div>
            <div><dt>carga</dt><dd>{previewLoad > 0 ? `${previewLoad.toLocaleString('pt-BR')} kg` : '—'}</dd></div>
            <div><dt>local</dt><dd>{form.city ? `${form.city}${form.state ? ` / ${form.state}` : ''}` : '—'}</dd></div>
          </dl>

          {fipe.price ? (
            <div className="truck-flow-preview-fipe">
              <span>FIPE {fipe.reference ? `· ${fipe.reference}` : ''}</span>
              <strong>{formatBRL(fipe.price)}</strong>
            </div>
          ) : null}

          <p className="truck-flow-preview-note">
            Publicação gratuita no plano. Você pode editar o anúncio depois.
          </p>
        </div>
      </aside>
    </div>
  )
}
