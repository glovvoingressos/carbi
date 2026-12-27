'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { MessageCircle, Loader2 } from 'lucide-react'
import { getSupabaseBrowserClient, isSupabaseBrowserConfigured } from '@/lib/supabase-browser'
import AuthCard from '@/components/marketplace/AuthCard'
import AuthModal from '@/components/marketplace/AuthModal'

export default function ChatStarter({
  listingId,
  fullWidth = true,
  label = 'Conversar com vendedor',
}: {
  listingId: string
  fullWidth?: boolean
  label?: string
}) {
  const supabaseReady = isSupabaseBrowserConfigured()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showAuth, setShowAuth] = useState(false)

  const openConversation = async () => {
    setLoading(true)
    setError(null)

    try {
      if (!supabaseReady) {
        throw new Error('Chat indisponível.')
      }

      const supabase = getSupabaseBrowserClient()
      const { data: { session } } = await supabase.auth.getSession()

      if (!session?.access_token) {
        setShowAuth(true)
        return
      }

      const response = await fetch(`/api/marketplace/listings/${listingId}/conversation`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      })

      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Não foi possível iniciar a conversa.')

      router.push(`/minha-conta/conversas?conversation=${payload.conversationId}`)
    } catch (chatError) {
      setError(chatError instanceof Error ? chatError.message : 'Erro ao abrir conversa.')
    } finally {
      setLoading(false)
    }
  }

  if (showAuth) {
    return (
      <AuthModal onClose={() => setShowAuth(false)}>
        <AuthCard onAuthenticated={() => setShowAuth(false)} />
      </AuthModal>
    )
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={openConversation}
        disabled={loading}
        className={`btn btn-primary ${fullWidth ? 'w-full' : ''} shadow-sm max-[330px]:px-4 max-[330px]:text-[13px]`}
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageCircle className="w-4 h-4" strokeWidth={1.75} />}
        {label}
      </button>
      {error && <p className="text-[12px] text-[#DC2626] text-center tracking-tight">{error}</p>}
    </div>
  )
}
