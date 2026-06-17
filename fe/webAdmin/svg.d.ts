declare module '*.svg' {
  import type { ComponentType } from 'react'
  const content: ComponentType<{
    width?: number | string
    height?: number | string
    color?: string
    fill?: string
    className?: string
    style?: unknown
  }>
  export default content
}
