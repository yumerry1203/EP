import type { ImageContentFit, ImageSource, ImageStyle } from 'expo-image'
import { Image } from 'expo-image'
import * as React from 'react'
import type { ImageSourcePropType, StyleProp } from 'react-native'

// ----------------------------------------------------------------
// Props
// ----------------------------------------------------------------
export interface AppImageProps {
  /** 이미지 URI (null/undefined 시 fallback 표시) */
  uri?: string | null
  /**
   * 로컬 require() asset(`ImageSourcePropType`) 또는 expo-image `ImageSource` 직접 지정.
   * 제공 시 uri/fallback 보다 우선 적용됩니다.
   * @example source={require('@assets/images/common/bg_login.png')}
   */
  source?: ImageSource | ImageSourcePropType
  style?: StyleProp<ImageStyle>
  className?: string
  /** 이미지 크기 맞춤 방식 (기본: 'cover') */
  contentFit?: ImageContentFit
  /** 로딩 중 표시할 blur hash 또는 로컬 소스 */
  placeholder?: string
  /** 로드 실패 또는 uri 없을 때 표시할 이미지 */
  fallback?: ImageSource
}

// ----------------------------------------------------------------
// Component
// ----------------------------------------------------------------
export const AppImage = ({
  uri,
  source: sourceProp,
  style,
  className,
  contentFit = 'cover',
  placeholder,
  fallback,
}: AppImageProps) => {
  const source: ImageSource | ImageSourcePropType | null = sourceProp ?? (uri ? { uri } : (fallback ?? null))

  return (
    <Image
      source={source}
      style={style}
      className={className}
      contentFit={contentFit}
      placeholder={placeholder}
    />
  )
}

AppImage.displayName = 'AppImage'
