import { classifySystemError } from '@repo/api'
import { type ErrorComponentProps, useRouter } from '@tanstack/react-router'

import { SystemErrorFullPage } from '@/shared/components/SystemErrorFullPage'
import { ENV } from '@/shared/config/env'

/**
 * 라우트 로드(beforeLoad·loader) 단계 에러용 화면.
 * 시스템 에러는 전면 UI, 그 외는 Query onError Alert 패턴과 분리.
 */
export const RouteErrorView = ({ error, reset }: ErrorComponentProps) => {
  const router = useRouter()
  const message = error instanceof Error ? error.message : String(error)
  const sysType = classifySystemError(error) ?? 'temporary'

  const handleRetry = () => {
    reset()
    if (router.history.canGoBack()) {
      router.history.back()
      return
    }
    void router.navigate({ to: '/event/list' })
  }

  const devDetails =
    ENV.IS_DEV ? (
      <details className="absolute bottom-20 left-1/2 w-full max-w-[416px] -translate-x-1/2 text-left">
        <summary className="cursor-pointer text-body-6 text-gray-2 hover:text-gray-4">
          개발용: 에러 상세
        </summary>
        <pre className="mt-2 max-h-48 overflow-auto rounded-md border border-input bg-background p-3 text-m-12 text-danger">
          {message}
        </pre>
      </details>
    ) : null

  return (
    <SystemErrorFullPage
      type={sysType}
      onRetry={handleRetry}
      devDetails={devDetails}
    />
  )
}
RouteErrorView.displayName = 'RouteErrorView'
