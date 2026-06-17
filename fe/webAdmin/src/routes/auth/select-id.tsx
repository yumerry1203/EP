import { createFileRoute, redirect } from '@tanstack/react-router'

import { guestGuard } from '@/app/router/guards'
import { SelectIdForm } from '@/features/auth/find/ui/SelectIdForm'
import { useAccountRecoveryStore } from '@/shared/stores/accountRecoveryStore'
import { AuthLayout } from '@/widgets/layout/AuthLayout'

/**
 * 아이디 선택 페이지 (아이디 찾기 결과)
 * - foundEmails 없이 진입(직접 URL/뒤로가기) 시 find-id로 리다이렉트
 */
const SelectId = () => {
  return (
    <AuthLayout>
      <h1 className="text-title-1">아이디 찾기</h1>
      <p className="text-body-2 text-gray-3 mt-16">가입하신 아이디를 확인한 후, 로그인해 주세요.</p>
      <SelectIdForm />
    </AuthLayout>
  )
}
SelectId.displayName = 'SelectId'

export const Route = createFileRoute('/auth/select-id')({
  beforeLoad: () => {
    guestGuard()
    const foundEmails = useAccountRecoveryStore.getState().foundEmails
    if (foundEmails.length === 0) throw redirect({ to: '/auth/find-id' })
  },
  component: SelectId,
})
