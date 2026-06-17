import { createFileRoute } from '@tanstack/react-router'

import { guestGuard } from '@/app/router/guards'
import { SignUpForm } from '@/features/auth/signup/ui/SignUpForm'
import { AuthLayout } from '@/widgets/layout/AuthLayout'

/**
 * 회원가입 페이지
 * FSD 원칙: routes는 레이아웃과 조합만 담당
 * - 실제 회원가입 로직은 features/auth에 위임
 */
const SignUpPage = () => {
  return (
    <AuthLayout scrollable>
      <div className="flex-1 flex justify-center py-20">
        <div className="w-[416px]">
          <h1 className="text-title-1 text-center">
            회원가입
          </h1>
          <SignUpForm />
        </div>
      </div>
    </AuthLayout>
  )
}
SignUpPage.displayName = "SignUpPage"

export const Route = createFileRoute('/auth/sign-up')({
  beforeLoad: () => {
    // 로그인된 사용자는 대시보드로 자동 리다이렉트
    guestGuard()
  },
  component: SignUpPage,
})
