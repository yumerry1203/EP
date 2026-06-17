import { createFileRoute, useRouter } from '@tanstack/react-router'

import { Button } from '@/shared/ui/button'
const Error403Page = () => {
  const router = useRouter()

  const handleGoBack = () => {
    if (router.history.canGoBack()) {
      router.history.back()
    } else {
      router.navigate({ to: '/event/list' })
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <div className="text-center">
        <h1 className="font-bold leading-none text-gray-2" style={{ fontSize: 120 }}>403</h1>
        <h2 className="mt-6 text-body-2 font-bold text-gray-4">
          접근 권한이 없습니다
        </h2>
        <p className="mt-4 text-body-2 text-gray-3">
          요청하신 페이지에 접근할 권한이 없습니다.
          <br />
          권한이 필요한 경우 관리자에게 문의해주세요.
        </p>
        <div className="mt-10 flex justify-center">
          <Button type="button" variant="common" onClick={handleGoBack}>
            뒤로 가기
          </Button>
        </div>
      </div>
    </div>
  )
}
Error403Page.displayName = 'Error403Page'

/**
 * 403 권한 없음 페이지 (별도 레이아웃, 네비/헤더 없음)
 */
export const Route = createFileRoute('/error/403')({
  component: Error403Page,
})
