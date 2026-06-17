import { createFileRoute, Outlet } from '@tanstack/react-router'

/**
 * SMS/카카오로 전달되는 공개 웹뷰 영역
 */
const SmsLayout = () => {
  return (
    <div className="flex justify-center min-h-screen w-full bg-muted">
      <Outlet />
    </div>
  )
}
SmsLayout.displayName = 'SmsLayout'

export const Route = createFileRoute('/sms')({
  component: SmsLayout,
})
