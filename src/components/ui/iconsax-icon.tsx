import type { ComponentType } from 'react'
import type { IconProps } from 'iconsax-react'

export type IconsaxComponent = ComponentType<IconProps>

type Props = IconProps & {
  icon: IconsaxComponent
}

/**
 * Adaptador do iconsax-react.
 *
 * O pacote depende de `defaultProps` para `variant`, `color` e `size`, que o
 * React 19 ignora em componentes de função. Sem esses valores o SVG sai vazio,
 * então o adaptador repõe os padrões em todo ícone renderizado.
 */
export function IconsaxIcon({ icon: IconComponent, size = 16, variant = 'Linear', color = 'currentColor', ...props }: Props) {
  return <IconComponent size={size} variant={variant} color={color} {...props} />
}
