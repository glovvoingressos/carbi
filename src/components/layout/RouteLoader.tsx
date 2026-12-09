'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'

// A transição cobre o primeiro paint da próxima rota. Ela some assim que a
// rota monta — não espera imagens nem o restante da página. O teto existe só
// como rede de segurança para uma navegação que não completa.
const MIN_ROUTE_TIME = 180
const MAX_ROUTE_TIME = 2000
const POP_STATE_TIME = 800

/**
 * Transição de páginas com a marca.
 *
 * - Navegação interna: mostra a marca até a próxima rota montar (teto de 2 s).
 * - Voltar/avançar do navegador: mesma lógica, com teto de 800 ms.
 * - Sem introdução na primeira visita: o conteúdo aparece direto.
 */
export default function RouteLoader() {
  const pathname = usePathname()
  const [active, setActive] = useState(false)
  const pending = useRef(false)
  const startedAt = useRef(0)
  const timer = useRef<number | null>(null)
  const reduceMotion = useRef(false)

  const show = () => setActive(true)

  const hideAfter = (ms: number) => {
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setActive(false), ms)
  }

  useEffect(() => {
    reduceMotion.current = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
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
      if (reduceMotion.current) return

      // Teto rígido: nunca segura a tela além disso, mesmo com rota lenta.
      show()
      hideAfter(MAX_ROUTE_TIME)
    }

    const onPopState = () => {
      if (reduceMotion.current) return
      pending.current = true
      startedAt.current = performance.now()
      show()
      hideAfter(POP_STATE_TIME)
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
    // A rota montou: some no próximo frame, sem esperar imagens ou o resto da página.
    hideAfter(Math.max(0, MIN_ROUTE_TIME - elapsed) + 50)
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
          <span className="route-loader-mark" aria-hidden="true">
            carbi<span className="route-loader-dot">.</span>
          </span>
          <span className="route-loader-label">carregando</span>
        </span>
      ) : null}
    </div>
  )
}
