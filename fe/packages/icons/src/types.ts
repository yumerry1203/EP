import type { ComponentType } from 'react'

/** Cross-platform icon component props (web + React Native) */
export interface IconProps {
  width?: number | string
  height?: number | string
  color?: string
  fill?: string
  className?: string
  style?: unknown
}

/** Icon component type — platform-neutral wrapper over SVG */
export type IconComponent = ComponentType<IconProps>
