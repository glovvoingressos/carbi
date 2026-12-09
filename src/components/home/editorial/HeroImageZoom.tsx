'use client'

import Image from 'next/image'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'

type HeroImageZoomProps = {
  src: string
  alt: string
}

/**
 * Imagem da hero com zoom progressivo conforme a página rola.
 * O movimento é vinculado ao scroll (não é uma animação solta) e respeita
 * prefers-reduced-motion.
 */
export default function HeroImageZoom({ src, alt }: HeroImageZoomProps) {
  const shouldReduceMotion = useReducedMotion()
  const { scrollY } = useScroll()
  const scale = useTransform(scrollY, [0, 440], [1, 1.12])

  return (
    <div className="e-hero-image">
      <motion.div
        className="e-hero-image-zoom"
        style={shouldReduceMotion ? undefined : { scale }}
      >
        <Image
          src={src}
          alt={alt}
          fill
          priority
          sizes="(max-width: 1400px) 100vw, 1400px"
        />
      </motion.div>
    </div>
  )
}
