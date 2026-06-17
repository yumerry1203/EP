import { createFileRoute, redirect } from '@tanstack/react-router'

import { getAuthStateSync } from '@/app/router/guards'
import { TermsReagreeView } from '@/features/auth/terms-reagree/ui/TermsReagreeView'
import { AuthLayout } from '@/widgets/layout/AuthLayout'

/**
 * 약관 재동의 페이지
 * 로그인·조직선택 응답 termsReagreeRequired=true 시 이동. 재동의 항목은 응답 reagreeTermsList를 스토어에 보관.
 * 화면: 항목별 getTermsDetail → insertAgreeTerms. 인증된 사용자만 접근.
 */
const TermsRagreePage = () => {
  return (
    <AuthLayout scrollable>
      <div className="w-full max-w-[416px] px-4 py-10">
        <h1 className="text-center text-title-1">약관 재동의</h1>
        <p className="mt-6 text-center text-body-2 text-gray-3">
          필수 약관이 변경되었습니다.
          <br />
          변경된 약관을 확인하고 동의해 주세요.
        </p>
        <TermsReagreeView />
      </div>
    </AuthLayout>
  )
}
TermsRagreePage.displayName = 'TermsRagreePage'

export const Route = createFileRoute('/auth/terms-reagree')({
  beforeLoad: () => {
    const { isAuthenticated } = getAuthStateSync()
    if (!isAuthenticated) {
      throw redirect({ to: '/' })
    }
  },
  component: TermsRagreePage,
})
