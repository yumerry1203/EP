import { createFileRoute } from "@tanstack/react-router"

import { guestGuard } from '@/app/router/guards'
import { FindPwForm } from '@/features/auth/find/ui/FindPwForm'
import { AuthLayout } from '@/widgets/layout/AuthLayout'

/**
 * 비밀번호 찾기 페이지
 * FSD 원칙: routes는 레이아웃과 조합만 담당
 */
const FindPw = () => {
  return (
    <AuthLayout>
      <h1 className="text-title-1">비밀번호 재설정</h1>
      <p className="text-body-2 text-gray-3 text-center mt-6">이메일주소(ID)와 가입 시 등록한 휴대전화번호를<br />먼저 인증해 주세요.</p>
      <FindPwForm />
    </AuthLayout>
  )
}

FindPw.displayName = 'FindPw'

export const Route = createFileRoute('/auth/find-pw')({
  beforeLoad: () => {
    guestGuard()
  },
  component: FindPw,
})
