import { classifySystemError } from '@repo/api'
import { Component, type ErrorInfo, type ReactNode } from 'react'

import { SystemErrorFullPage } from '@/shared/components/SystemErrorFullPage'
import { ENV } from '@/shared/config/env'

interface ErrorBoundaryProps {
  children: ReactNode
  /**
   * 폴백 UI "재시도" 클릭 시 호출.
   * 미지정 시 `/event/list`로 이동(shared 레이어는 라우터에 비의존 — 라우터 기반 동선은 app에서 onReset 주입).
   */
  onReset?: () => void
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

/**
 * 전역 Error Boundary — 렌더 예외 시 시스템 에러 전면 표시.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  static displayName = 'ErrorBoundary'

  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    if (ENV.IS_DEV) {
      console.error('[ErrorBoundary]', error, errorInfo)
    }
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null }, () => {
      if (this.props.onReset) {
        this.props.onReset()
        return
      }
      window.location.replace('/event/list')
    })
  }

  override render(): ReactNode {
    if (this.state.hasError && this.state.error) {
      const sysType = classifySystemError(this.state.error) ?? 'temporary'
      const devDetails =
        ENV.IS_DEV ? (
          <details className="absolute bottom-20 left-1/2 w-full max-w-[416px] -translate-x-1/2 text-left">
            <summary className="cursor-pointer text-body-6 text-gray-2 hover:text-gray-4">
              개발용: 에러 상세
            </summary>
            <pre className="mt-2 max-h-48 overflow-auto rounded-md border border-input bg-background p-3 text-m-12 text-danger">
              {this.state.error.message}
              {'\n\n'}
              {this.state.error.stack}
            </pre>
          </details>
        ) : null

      return (
        <SystemErrorFullPage
          type={sysType}
          onRetry={this.handleReset}
          devDetails={devDetails}
        />
      )
    }

    return this.props.children
  }
}
