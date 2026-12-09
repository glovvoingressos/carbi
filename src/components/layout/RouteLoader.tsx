'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'

const INTRO_KEY = 'carbi-intro-seen'
const MIN_ROUTE_TIME = 430
const INTRO_TIME = 2900

/**
 * Transição de páginas com a marca animada.
 *
 * - Primeira abertura da sessão: mostra a animação completa por ~2,9 s.
 * - Navegação interna: mostra a marca enquanto o próximo conteúdo chega.
 * - Voltar/avançar do navegador também dispara o estado de carregamento.
 */
export default function RouteLoader() {
  const pathname = usePathname()
  const [active, setActive] = useState(false)
  const [instance, setInstance] = useState(0)
  const pending = useRef(false)
  const startedAt = useRef(0)
  const timer = useRef<number | null>(null)
  const reduceMotion = useRef(false)

  const show = () => {
    setInstance((value) => value + 1)
    setActive(true)
  }

  const hideAfter = (ms: number) => {
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setActive(false), ms)
  }

  useEffect(() => {
    reduceMotion.current = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

    let seen = false
    try {
      seen = sessionStorage.getItem(INTRO_KEY) === '1'
    } catch {
      // Storage bloqueado: a introdução ainda pode aparecer nesta visita.
    }

    if (!seen && !reduceMotion.current) {
      show()
      startedAt.current = performance.now()
      hideAfter(INTRO_TIME)
      try {
        sessionStorage.setItem(INTRO_KEY, '1')
      } catch {
        // Sem sessionStorage, a introdução aparece de novo na próxima abertura.
      }
    }

    // O timer da introdução não é limpo no cleanup: em desenvolvimento o
    // React executa o efeito duas vezes e o segundo ciclo vê a sessão já
    // marcada, mas precisa deixar o primeiro timer concluir o fade-out.
  }, [])

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }

      const target = event.target as Element | null
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!anchor) return
      if (anchor.target && anchor.target !== '_self') return
      if (anchor.hasAttribute('download')) return

      const href = anchor.getAttribute('href') || ''
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return

      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin) return
      if (url.pathname === window.location.pathname && url.search === window.location.search) return

      pending.current = true
      startedAt.current = performance.now()
      if (!reduceMotion.current) show()
    }

    const onPopState = () => {
      if (reduceMotion.current) return
      pending.current = true
      startedAt.current = performance.now()
      show()
      hideAfter(900)
    }

    document.addEventListener('click', onClick, true)
    window.addEventListener('popstate', onPopState)
    return () => {
      document.removeEventListener('click', onClick, true)
      window.removeEventListener('popstate', onPopState)
    }
  }, [])

  useEffect(() => {
    if (!pending.current) return
    pending.current = false
    const elapsed = performance.now() - startedAt.current
    hideAfter(Math.max(0, MIN_ROUTE_TIME - elapsed) + 120)
  }, [pathname])

  return (
    <div
      className={`route-loader${active ? ' is-active' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={active ? 'Carregando' : undefined}
      aria-hidden={active ? undefined : true}
    >
      {active ? (
        <span className="route-loader-inner">
          <img
            key={instance}
            src={`/carbi-animated.svg?t=${instance}`}
            alt=""
            aria-hidden="true"
            className="route-loader-mark"
          />
          <span className="route-loader-label">carregando</span>
        </span>
      ) : null}
    </div>
  )
}
