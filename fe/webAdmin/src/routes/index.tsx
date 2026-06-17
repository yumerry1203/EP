import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { guestGuard } from '@/app/router/guards'
import { LoginForm } from '@/features/auth/login/ui/LoginForm'
import { Footer } from '@/widgets/footer/Footer'
import { AuthHeader } from '@/widgets/header/AuthHeader'

/** 로그인 페이지 search params: 인증 가드에서 설정하는 redirect 경로 */
const loginSearchSchema = z.object({
  redirect: z.coerce.string().optional(),
})

/**
 * 로그인 페이지 (루트 경로)
 * FSD 원칙: routes는 레이아웃과 조합만 담당
 * - 실제 로그인 로직은 features/auth에 위임
 */
const LoginPage = () => {
  return (
    <div className="flex h-screen w-screen flex-col overflow-x-hidden">
      <AuthHeader />
      <div className="flex flex-1 items-center justify-center bg-[url(/images/common/bg_login.svg)] bg-top bg-no-repeat py-10">
        <div className="w-full">
          <h1 className="text-center text-title-1">
            모꼬지와 <span className="text-primary-gradient">여행을 함께</span>하세요!
          </h1>
          <LoginForm />
        </div>
      </div>
      <Footer />
    </div>
  )
}
LoginPage.displayName = 'LoginPage'

export const Route = createFileRoute('/')({
  validateSearch: loginSearchSchema,
  beforeLoad: () => {
    // 로그인된 사용자는 대시보드로 자동 리다이렉트
    guestGuard()
  },
  component: LoginPage,
})
