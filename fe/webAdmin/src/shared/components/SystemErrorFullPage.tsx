import type { SystemErrorType } from '@repo/api'
import type { ReactNode } from 'react'

import { ErrorPageContent } from '@/shared/components/ErrorPageContent'
import { ErrorPageShell } from '@/shared/components/ErrorPageShell'
import { SYSTEM_ERROR_VARIANTS } from '@/shared/components/system-error-variants'

type SystemErrorFullPageProps = {
  type: SystemErrorType
  onRetry: () => void | Promise<void>
  retryLabel?: string
  isRetrying?: boolean
  devDetails?: ReactNode
}

/**
 * 시스템 에러 전면 (라우트·ErrorBoundary·`/error/*` 직접 접속).
 * 오버레이는 `SystemErrorPage` — appUser 와 동일하게 Query/Mutation 실패 시 사용.
 */
export const SystemErrorFullPage = ({
  type,
  onRetry,
  retryLabel,
  isRetrying = false,
  devDetails,
}: SystemErrorFullPageProps) => {
  const { iconSrc, title, description } = SYSTEM_ERROR_VARIANTS[type]

  return (
    <ErrorPageShell>
      <ErrorPageContent
        iconSrc={iconSrc}
        iconAlt=""
        title={title}
        description={description}
        onRetry={onRetry}
        retryLabel={retryLabel}
        isRetrying={isRetrying}
      />
      {devDetails}
    </ErrorPageShell>
  )
}
SystemErrorFullPage.displayName = 'SystemErrorFullPage'
