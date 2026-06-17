import { useRouter } from '@tanstack/react-router'

import { SystemErrorFullPage } from '@/shared/components/SystemErrorFullPage'

/**
 * 라우터 notFound·`/error/404` 전면 (Figma 404에러 = `temporary` 시스템 에러 카피).
 * appUser `temporary` variant 와 동일 문구. URL 없음·직접 접속 시 사용.
 */
export const NotFoundView = () => {
  const router = useRouter()

  const handleRetry = () => {
    if (router.history.canGoBack()) {
      router.history.back()
      return
    }
    void router.navigate({ to: '/event/list' })
  }

  return <SystemErrorFullPage type="temporary" onRetry={handleRetry} />
}
NotFoundView.displayName = 'NotFoundView'
