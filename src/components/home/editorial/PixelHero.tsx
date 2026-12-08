'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react'

const BAYER = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
]

function DitherCar() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    let cancelled = false

    const image = new Image()
    image.decoding = 'async'
    image.src = '/images/hero-pixel-car.jpg'

    image.onload = () => {
      if (cancelled) return

      const width = 240
      const height = Math.round((image.naturalHeight / image.naturalWidth) * width)
      const offscreen = document.createElement('canvas')
      offscreen.width = width
      offscreen.height = height

      const offCtx = offscreen.getContext('2d')
      if (!offCtx) return
      offCtx.drawImage(image, 0, 0, width, height)

      const frame = offCtx.getImageData(0, 0, width, height)
      const pixels = frame.data

      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const index = (y * width + x) * 4
          const luminance =
            pixels[index] * 0.299 +
            pixels[index + 1] * 0.587 +
            pixels[index + 2] * 0.114
          const boosted = Math.min(255, Math.max(0, (luminance - 62) * 1.8))
          const threshold = ((BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16) * 255
          const lit = boosted > threshold
          const value = !lit ? 0 : boosted > 215 ? 235 : boosted > 165 ? 185 : boosted > 110 ? 120 : 60

          pixels[index] = value
          pixels[index + 1] = value
          pixels[index + 2] = value
          pixels[index + 3] = 255
        }
      }

      offCtx.putImageData(frame, 0, 0)

      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.imageSmoothingEnabled = false
      ctx.clearRect(0, 0, width, height)
      ctx.drawImage(offscreen, 0, 0)
    }

    return () => {
      cancelled = true
    }
  }, [])

  return <canvas ref={ref} className="px-canvas" aria-hidden="true" />
}

export default function PixelHero() {
  return (
    <section className="px-hero" aria-labelledby="px-title">
      <span className="px-glow" aria-hidden="true" />
      <div className="px-car" aria-hidden="true">
        <DitherCar />
      </div>
      <span className="px-grid" aria-hidden="true" />

      <div className="px-content">
        <h1 id="px-title" className="px-title">
          <span className="px-title-mask" aria-hidden="true">
            <span>
              CARBI<span className="px-dot">.</span>
            </span>
          </span>
          <span className="sr-only">Carbi — o carro certo, sem a complicação do mercado.</span>
        </h1>

        <p className="px-lead">
          O carro certo, sem a complicação do mercado. Anúncio grátis, referência FIPE
          e conversa dentro da plataforma.
        </p>

        <div className="px-actions">
          <Link href="/carros-a-venda" className="px-btn">
            Explorar carros
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
          <Link href="/anunciar-carro" className="px-link">
            Anunciar grátis
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="px-dots" aria-hidden="true">
        <span className="is-on" />
        <span />
        <span />
      </div>

      <Link href="/carros-a-venda" className="px-expand" aria-label="Explorar carros">
        <ArrowUpRight size={18} aria-hidden="true" />
      </Link>

      <span className="px-scroll" aria-hidden="true">
        Role para explorar
        <ArrowDown size={14} aria-hidden="true" />
      </span>
    </section>
  )
}
