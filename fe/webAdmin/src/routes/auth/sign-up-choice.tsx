import { createFileRoute } from '@tanstack/react-router'

import { guestGuard } from '@/app/router/guards'
import { SignUpChoice } from '@/features/auth/signup/ui/SignUpChoice'
import { AuthLayout } from '@/widgets/layout/AuthLayout'

/**
 * 회원가입 유형 선택 페이지
 * FSD 원칙: routes는 레이아웃과 조합만 담당
 */
const SignUpChoicePage = () => {
  return (
    <AuthLayout scrollable>
      <div className="w-full relative flex-1 flex justify-center">
        <div className="absolute bottom-0 left-0 -z-10
          w-[582px] h-[642px]
          bg-[url('/images/common/bg_signup1.svg')]
          bg-no-repeat"></div>
        <div className="absolute top-0 right-0 -z-10
          w-[582px] h-[642px]
          bg-[url('/images/common/bg_signup2.svg')]
          bg-no-repeat"></div>
        <div className="w-full flex justify-center max-w-[800px]">
          <SignUpChoice />
        </div>
      </div>
    </AuthLayout>
  )
}
SignUpChoicePage.displayName = "SignUpChoicePage"

export const Route = createFileRoute('/auth/sign-up-choice')({
  beforeLoad: () => {
    // 로그인된 사용자는 대시보드로 자동 리다이렉트
    guestGuard()
  },
  component: SignUpChoicePage,
})
