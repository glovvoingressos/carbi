type AnimatedNavLogoProps = {
  height?: number
  className?: string
}

/**
 * Logo da Carbi. O SVG anima uma única vez ao carregar e depois fica estável.
 * A URL é fixa para o navegador reaproveitar o arquivo em cache em toda
 * navegação — sem rebaixar o logo nem reiniciar a animação a cada rota.
 */
export default function AnimatedNavLogo({ height = 22, className = '' }: AnimatedNavLogoProps) {
  return (
    <img
      src="/carbi-animated.svg"
      alt="Carbi"
      width={Math.round(height * (980 / 320))}
      height={height}
      draggable={false}
      className={className}
      style={{ display: 'block', width: 'auto', height }}
    />
  )
}
