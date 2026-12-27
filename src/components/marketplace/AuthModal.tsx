'use client'

import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import '@/app/entrar/auth.css'

type AuthModalProps = {
  children: ReactNode
  onClose: () => void
  label?: string
}

/**
 * Janela de autenticação sobre o conteúdo: fundo desfocado para o anúncio
 * continuar visível, sem elementos "passando" atrás do cartão.
 */
export default function AuthModal({ children, onClose, label = 'Entrar na Carbi' }: AuthModalProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  const dialog = (
    <div className="auth-modal" role="dialog" aria-modal="true" aria-label={label}>
      <button type="button" className="auth-modal-backdrop" aria-label="Fechar" onClick={onClose} />
      <div className="auth-modal-panel">
        <button type="button" className="auth-modal-close" aria-label="Fechar" onClick={onClose}>
          <span aria-hidden="true">×</span>
        </button>
        {children}
      </div>
    </div>
  )

  // Portal: evita que ancestrais com transform (cards animados) prendam
  // o fixed dentro do card e deixem o resto da página sem o blur.
  if (typeof document === 'undefined') return dialog
  return createPortal(dialog, document.body)
}
