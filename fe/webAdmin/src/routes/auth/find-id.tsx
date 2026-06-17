import { createFileRoute } from "@tanstack/react-router"

import { guestGuard } from '@/app/router/guards'
import { FindIdForm } from '@/features/account/ui/FindIdForm'
import { AuthLayout } from '@/widgets/layout/AuthLayout'

/**
 * 아이디 찾기 페이지
 * FSD 원칙: routes는 레이아웃과 조합만 담당
 */
const FindId = () => {
  return (
    <AuthLayout>
        <h1 className="text-title-1">아이디 찾기</h1>
        <p className="text-body-2 text-gray-3 mt-6">가입 시 입력한 이름과 휴대전화번호을 인증해 주세요.</p>
        <FindIdForm />
    </AuthLayout>
  )
}
FindId.displayName = 'FindId'

export const Route = createFileRoute('/auth/find-id')({
  beforeLoad: () => {
    guestGuard()
  },
  component: FindId,
})
