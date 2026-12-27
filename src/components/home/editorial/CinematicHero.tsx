'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react'


const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const smooth = (value: number) => {
  const v = clamp(value)
  return v * v * (3 - 2 * v)
}

function beatOpacity(progress: number, startIn: number, endIn: number, startOut: number, endOut: number) {
  const enter = smooth((progress - startIn) / (endIn - startIn))
  const exit = smooth((progress - startOut) / (endOut - startOut))
  return clamp(enter * (1 - exit))
}

export default function CinematicHero() {
  const runRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const mediaRef = useRef<HTMLDivElement>(null)
  const coldRef = useRef<HTMLDivElement>(null)
  const midRef = useRef<HTMLDivElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const cueRef = useRef<HTMLSpanElement>(null)
  const [reduceMotion, setReduceMotion] = useState(false)

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduceMotion(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (reduceMotion) return
    const run = runRef.current
    const stage = stageRef.current
    const media = mediaRef.current
    const cold = coldRef.current
    const mid = midRef.current
    const end = endRef.current
    const cue = cueRef.current
    if (!run || !stage || !media || !cold || !mid || !end || !cue) return

    let frame = 0

    const update = () => {
      frame = 0
      const rect = run.getBoundingClientRect()
      const total = Math.max(1, rect.height - window.innerHeight)
      const p = clamp(-rect.top / total)

      const zoom = 1.2 - 0.2 * smooth(p)
      const shiftX = 2.4 - 4.8 * smooth(p)
      const shiftY = 1.4 - 2.8 * smooth(p)
      media.style.transform = `translate3d(${shiftX}%, ${shiftY}%, 0) scale(${zoom})`

      const coldOpacity = beatOpacity(p, -0.2, -0.1, 0.24, 0.32)
      const midOpacity = beatOpacity(p, 0.36, 0.44, 0.58, 0.66)
      const endOpacity = beatOpacity(p, 0.72, 0.8, 1.2, 1.3)

      cold.style.opacity = String(coldOpacity)
      cold.style.transform = `translate3d(0, ${(1 - coldOpacity) * 18}px, 0)`
      cold.style.visibility = coldOpacity < 0.01 ? 'hidden' : 'visible'

      mid.style.opacity = String(midOpacity)
      mid.style.transform = `translate3d(0, ${(1 - midOpacity) * 18}px, 0)`
      mid.style.visibility = midOpacity < 0.01 ? 'hidden' : 'visible'

      end.style.opacity = String(endOpacity)
      end.style.transform = `translate3d(0, ${(1 - endOpacity) * 18}px, 0)`
      end.style.visibility = endOpacity < 0.01 ? 'hidden' : 'visible'

      cue.style.opacity = String(1 - smooth(p / 0.06))

      const release = smooth((p - 0.9) / 0.1)
      const inset = release * 28
      stage.style.clipPath = release < 0.001
        ? 'none'
        : `inset(${inset}px round ${release * 24}px)`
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
  }, [reduceMotion])

  if (reduceMotion) {
    return (
      <section className="ch-static" aria-labelledby="ch-static-title">
        <div className="ch-static-copy">
          <p className="ch-label">Carbi · marketplace</p>
          <h1 id="ch-static-title" className="ch-h1">
            O carro certo, <span>sem a complicação do mercado.</span>
          </h1>
          <p className="ch-lead">
            Anúncio grátis, preço comparado à FIPE e busca por placa. Menos formulário,
            menos telefone exposto, mais clareza para decidir.
          </p>
          <div className="ch-actions">
            <Link href="/carros-a-venda" className="ch-btn">
              Explorar carros <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <Link href="/anunciar-carro" className="ch-link">
              Anunciar grátis <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="ch-static-media">
          <Image src="/images/hero-editorial-range-rover.jpg" alt="Range Rover branco em fundo claro" fill priority sizes="(max-width: 900px) 100vw, 45vw" />
        </div>
      </section>
    )
  }

  return (
    <section className="ch-run" ref={runRef} aria-label="Abertura Carbi">
      <div className="ch-stage" ref={stageRef}>
        <div className="ch-media" ref={mediaRef}>
          <Image
            src="/images/hero-editorial-range-rover.jpg"
            alt="Range Rover branco em um estúdio claro"
            fill
            priority
            sizes="100vw"
          />
        </div>
        <div className="ch-shade" aria-hidden="true" />
        <div className="ch-grain" aria-hidden="true" />

        <div className="ch-copy">
          <div className="ch-beat" ref={coldRef}>
            <p className="ch-label">Carbi · marketplace</p>
            <h1 className="ch-h1">
              O carro certo, <span>sem a complicação do mercado.</span>
            </h1>
            <p className="ch-lead">
              Anúncio grátis, preço comparado à FIPE e busca por placa. Menos formulário,
              menos telefone exposto, mais clareza para decidir.
            </p>
            <div className="ch-actions">
              <Link href="/carros-a-venda" className="ch-btn">
                Explorar carros <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <Link href="/anunciar-carro" className="ch-link">
                Anunciar grátis <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="ch-beat" ref={midRef}>
            <p className="ch-label">O preço na mesa</p>
            <h2 className="ch-h2">
              Preço claro, <span>conversa direta.</span>
            </h2>
            <p className="ch-lead">
              FIPE quando ano e versão batem, dados do veículo e um chat interno que não
              expõe seu telefone.
            </p>
            <Link href="/qual-carro" className="ch-link">
              Comparar preços <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className="ch-beat" ref={endRef}>
            <p className="ch-label">Comece agora</p>
            <h2 className="ch-h2">
              Faça seu anúncio. <span>Comece pela placa.</span>
            </h2>
            <p className="ch-lead">
              Digite a placa e a gente busca marca, modelo, ano e FIPE.
            </p>
            <div className="ch-actions">
              <Link href="/anunciar-carro" className="ch-btn">
                Anunciar grátis <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <Link href="/carros-a-venda" className="ch-link">
                Explorar carros <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        <span className="ch-cue" ref={cueRef}>
          Role para explorar <ArrowDown size={14} aria-hidden="true" />
        </span>
      </div>
    </section>
  )
}
