import * as React from 'react'
import { Pressable,View } from 'react-native'

import { Text } from '@/shared/ui/text'

interface Props {
  children: React.ReactNode
  fallback?: React.ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

/**
 * 앱 전체 에러 바운더리
 * - 렌더링 중 발생하는 예기치 못한 에러를 잡아 fallback UI 표시
 * - 사용: <ErrorBoundary>...</ErrorBoundary>
 */
export class ErrorBoundary extends React.Component<Props, State> {
  static displayName = 'ErrorBoundary'

  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    if (__DEV__) {
      console.error('[ErrorBoundary]', error, info.componentStack)
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback

      return (
        <View className="flex-1 items-center justify-center bg-background px-6 gap-4">
          <Text variant="m-4" className="text-foreground text-center">
            오류가 발생했습니다
          </Text>
          <Text variant="m-8" className="text-gray-2 text-center">
            {__DEV__ ? this.state.error?.message : '잠시 후 다시 시도해 주세요.'}
          </Text>
          <Pressable
            onPress={this.handleReset}
            className="mt-4 px-6 py-3 bg-primary rounded-lg"
            accessibilityRole="button"
            accessibilityLabel="다시 시도"
          >
            <Text variant="m-10" className="text-white">다시 시도</Text>
          </Pressable>
        </View>
      )
    }

    return this.props.children
  }
}
