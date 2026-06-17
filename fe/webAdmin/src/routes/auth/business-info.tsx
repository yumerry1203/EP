import { createFileRoute } from '@tanstack/react-router'

import { guestGuard } from '@/app/router/guards'
import { BusinessInfoForm } from '@/features/auth/signup/ui/BusinessInfoForm'
import { AuthLayout } from '@/widgets/layout/AuthLayout'

/**
 * 사업자 정보 입력 페이지
 * FSD 원칙: routes는 레이아웃과 조합만 담당
 */
const BusinessInfoPage = () => {
  return (
    <AuthLayout scrollable>
      {/* w-full: 부모(AuthLayout children wrapper)가 items-center 라 자식이 stretch 되지 않음.
          명시적 w-full 로 viewport 너비를 받아와야 자식 `w-full max-w-[416px]` 가 의도대로 작동. */}
      <div className="flex-1 w-full flex justify-center py-20">
        <div className="w-full max-w-[416px]">
          <h1 className="text-title-1 text-center mb-10">
            사업자 정보 입력
          </h1>
          <BusinessInfoForm />
        </div>
      </div>
    </AuthLayout>
  )
}
BusinessInfoPage.displayName = "BusinessInfoPage"

export const Route = createFileRoute('/auth/business-info')({
  beforeLoad: () => {
    // 로그인된 사용자는 대시보드로 자동 리다이렉트
    guestGuard()
  },
  component: BusinessInfoPage,
})
