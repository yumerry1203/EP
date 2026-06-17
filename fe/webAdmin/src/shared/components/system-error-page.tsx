import { useCallback } from 'react'

import { SystemErrorFullPage } from '@/shared/components/SystemErrorFullPage'
import { useSystemErrorStore } from '@/shared/stores/systemErrorStore'

/**
 * 시스템 에러 풀스크린 오버레이 (appUser `SystemErrorPage` 와 동일 역할).
 *
 * - `useSystemErrorStore.type` 이 null 이 아닐 때만 렌더
 * - `routes/__root.tsx` 에 마운트(RouterProvider 안) → 현재 라우트 위에 겹침
 * - 재시도: store `retry` 실행, 성공 시 `hide`
 */
export const SystemErrorPage = () => {
  const type = useSystemErrorStore((s) => s.type)
  const retry = useSystemErrorStore((s) => s.retry)
  const isRetrying = useSystemErrorStore((s) => s.isRetrying)
  const setRetrying = useSystemErrorStore((s) => s.setRetrying)
  const hide = useSystemErrorStore((s) => s.hide)

  const handleRetry = useCallback(async () => {
    if (!retry || isRetrying) return
    setRetrying(true)
    try {
      await retry()
      hide()
    } catch {
      // 실패 시 Query/Mutation onError 가 다시 show — 별도 처리 불필요
    } finally {
      setRetrying(false)
    }
  }, [retry, isRetrying, setRetrying, hide])

  if (type === null) return null

  return (
    <div
      className="fixed inset-0 z-alert bg-background"
      data-testid="system-error-overlay"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="system-error-title"
    >
      <SystemErrorFullPage
        type={type}
        onRetry={handleRetry}
        isRetrying={isRetrying}
      />
    </div>
  )
}

SystemErrorPage.displayName = 'SystemErrorPage'
