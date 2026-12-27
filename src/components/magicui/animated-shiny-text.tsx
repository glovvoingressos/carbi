import type { ComponentPropsWithoutRef, CSSProperties, FC } from 'react'

import { cn } from '@/lib/utils'

export interface AnimatedShinyTextProps extends ComponentPropsWithoutRef<'span'> {
  shimmerWidth?: number
}

export const AnimatedShinyText: FC<AnimatedShinyTextProps> = ({
  children,
  className,
  shimmerWidth = 120,
  ...props
}) => (
  <span
    style={{ '--shiny-width': `${shimmerWidth}px` } as CSSProperties}
    className={cn('magic-shiny-text', className)}
    {...props}
  >
    {children}
  </span>
)
