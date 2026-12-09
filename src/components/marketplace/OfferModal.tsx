'use client'

import { useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { X, Loader2, ArrowRight, DollarSign, Wallet, Repeat, MessageSquareText, CheckCircle2 } from 'lucide-react'
import { getSupabaseBrowserClient, isSupabaseBrowserConfigured } from '@/lib/supabase-browser'
import AuthCard from '@/components/marketplace/AuthCard'
import { formatBRL } from '@/data/cars'
import { PAYMENT_METHOD_LABELS, PaymentMethod, type OfferRow } from '@/lib/offers'

interface OfferModalProps {
  listingId: string
  listingPrice: number
  listingTitle: string
  isOpen: boolean
  onClose: () => void
}

export default function OfferModal({ listingId, listingPrice, listingTitle, isOpen, onClose }: OfferModalProps) {
  const supabaseReady = isSupabaseBrowserConfigured()
  const [step, setStep] = useState<'form' | 'auth' | 'success' | 'error'>('form')
  const [amount, setAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createdOffer, setCreatedOffer] = useState<OfferRow | null>(null)
  const prefersReducedMotion = useReducedMotion()

  const handleClose = () => {
    setStep('form')
    setAmount('')
    setPaymentMethod('')
    setMessage('')
    setLoading(false)
    setError(null)
    setCreatedOffer(null)
    onClose()
  }

  const handleSubmit = async () => {
    if (!supabaseReady) {
      setError('Serviço indisponível.')
      return
    }

    if (!amount || !paymentMethod) {
      setError('Preencha o valor e a forma de pagamento.')
      return
    }

    const numericAmount = parseFloat(amount.replace(/[^\d,]/g, '').replace(',', '.').replace(/\.(?=.*\.)/g, ''))
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Valor inválido.')
      return
    }

    if (numericAmount > 99999999.99) {
      setError('Valor muito alto.')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const supabase = getSupabaseBrowserClient()
      const { data: { session } } = await supabase.auth.getSession()

      if (!session?.access_token) {
        setStep('auth')
        setLoading(false)
        return
      }

      const response = await fetch('/api/marketplace/offers', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          listing_id: listingId,
          amount: numericAmount,
          payment_method: paymentMethod,
          message: message.trim() || undefined,
        }),
      })

      const payload = await response.json()

      if (!response.ok) {
        throw new Error(payload.error || 'Erro ao enviar oferta.')
      }

      setCreatedOffer(payload)
      setStep('success')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar oferta.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <div className="fixed inset-0 bg-black/40" onClick={handleClose} />
          <motion.div
            className="relative w-full max-w-lg overflow-hidden rounded-none border border-[rgba(17,17,16,0.09)] bg-white shadow-none"
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center justify-between p-6 pb-0">
              <div className="min-w-0">
                <p className="mb-1 font-mono text-[10px] lowercase tracking-normal text-[#8a8a86]">
                  oferta
                </p>
                <p className="truncate text-[13px] font-medium text-[#6b6b68]">
                  {listingTitle}
                </p>
                <h3 className="mt-2 text-[20px] font-normal uppercase tracking-[-0.03em] text-[#111110]">
                  Fazer oferta
                </h3>
              </div>
              <button onClick={handleClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-none border border-[rgba(17,17,16,0.12)] bg-white text-[#111110] hover:bg-[#f2f2ef]" aria-label="Fechar modal de oferta">
                <X className="w-4 h-4" />
              </button>
            </div>

            {step === 'auth' && (
              <div className="p-6">
                <p className="text-sm text-[#525252] mb-4">Faça login para enviar uma oferta.</p>
                <AuthCard onAuthenticated={() => setStep('form')} />
              </div>
            )}

            {step === 'success' && createdOffer && (
              <div className="p-6 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-none bg-[#f9f9f9]">
                  <CheckCircle2 className="w-8 h-8 text-[#111110]" strokeWidth={1.5} />
                </div>
                <h4 className="mb-2 text-[20px] font-normal uppercase tracking-[-0.03em] text-[#111110]">Oferta enviada</h4>
                <p className="text-sm text-[#525252] mb-6">
                  Sua oferta de <strong>{formatBRL(createdOffer.amount)}</strong> via <strong>{PAYMENT_METHOD_LABELS[createdOffer.payment_method]}</strong> foi enviada ao vendedor.
                  {createdOffer.message && (
                    <span className="block mt-2 text-[#8a8a86] italic">&ldquo;{createdOffer.message}&rdquo;</span>
                  )}
                </p>
                <p className="text-xs text-[#8a8a86] mb-6">
                  O vendedor pode aceitar, recusar ou fazer uma contraproposta. Você será notificado.
                </p>
                <button onClick={handleClose} className="btn btn-primary w-full">
                  Entendi
                </button>
              </div>
            )}

            {(step === 'form') && (
              <div className="p-6 space-y-5">
                <div>
                  <label htmlFor="offer-amount" className="label text-[#8a8a86] mb-2">Valor da oferta</label>
                  <div className="flex items-center gap-3 rounded-none border border-[#111110] bg-white px-4 py-3">
                    <span className="shrink-0 text-[15px] font-semibold text-[#525252]">R$</span>
                    <input
                      id="offer-amount"
                      className="min-w-0 flex-1 border-0 bg-transparent p-0 text-[17px] font-semibold tracking-normal outline-none placeholder:text-[#8a8a86] max-[330px]:text-[15px]"
                      inputMode="decimal"
                      placeholder="0,00"
                      value={amount}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/[^0-9,]/g, '')
                        const parts = raw.split(',')
                        if (parts.length > 2) return
                        if (parts.length === 2 && parts[1].length > 2) return
                        setAmount(raw)
                      }}
                      aria-label="Valor da oferta em reais"
                    />
                  </div>
                  <p className="text-[11px] text-[#8a8a86] mt-1.5">
                    Preço do anúncio: {formatBRL(listingPrice)}
                  </p>
                </div>

                <div>
                  <p className="label text-[#8a8a86] mb-2">Forma de pagamento</p>
                  <div className="grid grid-cols-1 gap-2">
                    {(['cash', 'financing', 'trade_in'] as PaymentMethod[]).map((method) => {
                      const Icon = method === 'cash' ? DollarSign : method === 'financing' ? Wallet : Repeat
                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentMethod(method)}
                          className={`flex items-center gap-3 rounded-none border p-4 text-left transition-colors ${
                            paymentMethod === method
                              ? 'border-[#111110] bg-[#f9f9f9]'
                              : 'border-[rgba(17,17,16,0.12)] hover:border-[#111110]'
                          }`}
                        >
                          <Icon className="w-5 h-5 text-[#17170F]" strokeWidth={1.5} />
                          <span className="text-[14px] font-medium text-[#0A0A0A]">{PAYMENT_METHOD_LABELS[method]}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="offer-message" className="label mb-2 text-[#8a8a86]">Observação <span className="text-[#8a8a86]/70">(opcional)</span></label>
                  <textarea
                    id="offer-message"
                    className="input min-h-[80px] resize-none rounded-none py-3 text-[14px] leading-relaxed"
                    placeholder="Ex: Posso fechar esta semana. Pagamento à vista."
                    value={message}
                    onChange={(e) => setMessage(e.target.value.slice(0, 500))}
                    aria-label="Observação sobre a oferta"
                  />
                  <p className="text-[11px] text-[#8a8a86] mt-1 text-right">{message.length}/500</p>
                </div>

                {error && (
                  <p className="rounded-none border border-[#b3261e]/30 bg-[#f9f9f9] p-3 text-[13px] text-[#b3261e]">{error}</p>
                )}

                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={loading || !amount || !paymentMethod}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-none bg-[#111110] px-6 text-sm text-white transition-colors hover:bg-black disabled:opacity-60"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" strokeWidth={1.75} />}
                  Enviar oferta
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
