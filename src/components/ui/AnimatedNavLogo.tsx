'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'

type AnimatedNavLogoProps = {
  height?: number
  className?: string
}

/**
 * Logo animada da Carbi. Recomeça a cada troca de rota para acompanhar a
 * transição de página, sem precisar recarregar o documento inteiro.
 */
export default function AnimatedNavLogo({ height = 22, className = '' }: AnimatedNavLogoProps) {
  const pathname = usePathname()
  const firstRender = useRef(true)
  const [play, setPlay] = useState(0)

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    setPlay((value) => value + 1)
  }, [pathname])

  return (
    <img
      key={play}
      src={`/carbi-animated.svg?v=${play}`}
      alt="Carbi"
      width={Math.round(height * (980 / 320))}
      height={height}
      draggable={false}
      className={className}
      style={{ display: 'block', width: 'auto', height }}
    />
  )
}
