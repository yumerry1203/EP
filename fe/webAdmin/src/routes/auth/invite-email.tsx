import { createFileRoute } from '@tanstack/react-router'

import { guestGuard } from '@/app/router/guards'
import { InviteEmailForm } from '@/features/auth/signup/ui/InviteEmailForm'
import { AuthLayout } from '@/widgets/layout/AuthLayout'

/**
 * 초대 이메일 입력 페이지
 * FSD 원칙: routes는 레이아웃과 조합만 담당
 */
const InviteEmailPage = () => {
  return (
    <AuthLayout scrollable>
      <div className="w-full flex-1 flex justify-center items-center">
        <div className="w-[416px]">
          <h1 className="text-title-1 text-center mb-10">
            초대장 정보 확인
          </h1>
          <InviteEmailForm />
        </div>
      </div>
    </AuthLayout>
  )
}
InviteEmailPage.displayName = "InviteEmailPage"

export const Route = createFileRoute('/auth/invite-email')({
  beforeLoad: () => {
    guestGuard()
  },
  component: InviteEmailPage,
})
