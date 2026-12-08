'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

const paths = [
  {
    label: '01 — Para comprar',
    title: 'Quero encontrar um carro.',
    copy: 'Compare ano, versão e preço, e fale direto com quem vende.',
    href: '/carros-a-venda',
    cta: 'Explorar carros',
  },
  {
    label: '02 — Para vender',
    title: 'Quero vender o meu.',
    copy: 'Anúncio grátis, até 10 fotos e a placa preservada.',
    href: '/anunciar-carro',
    cta: 'Anunciar grátis',
  },
  {
    label: '03 — Para conferir',
    title: 'Quero checar a FIPE.',
    copy: 'Veja a referência de preço quando ano e versão batem.',
    href: '/qual-carro',
    cta: 'Comparar preços',
  },
]

export default function PathsFocus() {
  const [active, setActive] = useState(0)
  const refs = useRef<Array<HTMLElement | null>>([])

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      const middle = window.innerHeight * 0.5
      let best = 0
      let bestDistance = Number.POSITIVE_INFINITY

      refs.current.forEach((element, index) => {
        if (!element) return
        const rect = element.getBoundingClientRect()
        const distance = Math.abs(rect.top + rect.height / 2 - middle)
        if (distance < bestDistance) {
          bestDistance = distance
          best = index
        }
      })

      setActive(best)
    }

    const onScroll = () => {
      if (frame) return
      frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className="e-paths">
      {paths.map((path, index) => {
        const focused = active === index

        return (
          <article
            key={path.href}
            ref={(element) => { refs.current[index] = element }}
            className={`e-path ${focused ? 'is-focused' : ''}`}
          >
            <span className="e-path-label">{path.label}</span>
            <h3>{path.title}</h3>
            <p>{path.copy}</p>
            <Link href={path.href} className={`e-btn ${focused ? 'e-btn--accent' : ''}`}>
              {path.cta}
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </article>
        )
      })}
    </div>
  )
}
