import { createFileRoute } from "@tanstack/react-router"

import { guestGuard } from '@/app/router/guards'
import { ResetPwForm } from '@/features/account/ui/ResetPwForm'
import { AuthLayout } from '@/widgets/layout/AuthLayout'

/**
 * 비밀번호 재설정 페이지
 * FSD 원칙: routes는 레이아웃과 조합만 담당
 */
const ResetPwPage = () => (
  <AuthLayout>
    <h1 className="text-title-1">비밀번호 재설정</h1>
    <p className="text-body-2 text-gray-3 text-center mt-4">변경할 비밀번호를 재설정해 주세요.</p>
    <ResetPwForm />
  </AuthLayout>
)
ResetPwPage.displayName = 'ResetPwPage'

export const Route = createFileRoute('/auth/reset-pw')({
  beforeLoad: () => {
    guestGuard()
  },
  component: ResetPwPage,
})
