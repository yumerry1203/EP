declare module '*.svg' {
  import type { IconComponent } from './types'
  const content: IconComponent
  export default content
}
