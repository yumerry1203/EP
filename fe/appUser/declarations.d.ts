declare module '*.svg' {
  import * as React from 'react'
  import { SvgProps } from 'react-native-svg'
  const content: React.FC<SvgProps>
  export default content
}

declare module '*.png' {
  import type { ImageSourcePropType } from 'react-native'
  const content: ImageSourcePropType
  export default content
}

declare module '*.jpg' {
  import type { ImageSourcePropType } from 'react-native'
  const content: ImageSourcePropType
  export default content
}

declare module '*.jpeg' {
  import type { ImageSourcePropType } from 'react-native'
  const content: ImageSourcePropType
  export default content
}

declare module '*.webp' {
  import type { ImageSourcePropType } from 'react-native'
  const content: ImageSourcePropType
  export default content
}

/** Bodymovin JSON — `lottie-react-native` `source={require('...')}` 용 */
declare module '@assets/lottie/*.json'  {
  const animation: Record<string, unknown>
  export default animation
}

