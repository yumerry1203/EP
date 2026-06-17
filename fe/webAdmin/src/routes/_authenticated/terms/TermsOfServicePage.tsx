import { createFileRoute } from '@tanstack/react-router'

import { getTermsContentOverrideHtml } from '@/entities/terms/termsContentOverride'
import { TermsContent } from '@/entities/terms/ui/TermsContent'

// 서비스 이용약관 전문 — 회원가입 약관 동의(SERVICE_USE)와 동일 소스(entities/terms 오버레이)·렌더러 사용.
// 서버가 약관 전문(content)을 내려주면 getTermsList/getTermsDetail 연동으로 교체.
const TermsOfServicePage = () => {
  return (
    <div className="mx-auto w-full max-w-[1280px]">
      <h1 className="text-title-1">서비스 이용약관</h1>
      <div className="mt-10">
        <TermsContent html={getTermsContentOverrideHtml('SERVICE_USE') ?? ''} />
      </div>
    </div>
  )
}
TermsOfServicePage.displayName = 'TermsOfServicePage'

export const Route = createFileRoute(
  '/_authenticated/terms/TermsOfServicePage',
)({
  component: TermsOfServicePage,
})
