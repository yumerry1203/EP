import { createFileRoute } from '@tanstack/react-router'
import { useCallback } from 'react'

import { usePermissions } from '@/entities/auth/usePermissions'
import { companyDetailSearchSchema } from '@/features/client/companyDetailSearch'
import { useCompanyDetailPage } from '@/features/client/useCompanyDetailPage'
import { CompanyForm } from '@/features/company/company-list/ui/CompanyForm'
import { ServiceInfo } from '@/features/company/ServiceInfo'
import { useMaskingEnabled } from '@/features/masking/useMaskingEnabled'
import { useRequireMaskingAuth } from '@/features/masking/useRequireMaskingAuth'
import { LoadingSpinner } from '@/shared/ui/loading-spinner'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'

const CompanyDetailPage = () => {
  // 마운트 시 마스킹 세션 미인증이면 글로벌 인증 팝업 자동 트리거
  useRequireMaskingAuth()

  const maskingEnabled = useMaskingEnabled()
  const { clientNo } = Route.useSearch()
  const {
    detail,
    isLoading,
    isSubmitting,
    serviceStatusOverride,
    setServiceStatusOverride,
    handleSubmit,
  } = useCompanyDetailPage(clientNo)
  const { hasRole } = usePermissions()
  const isOwner = hasRole('O')
  const navigate = Route.useNavigate()

  const handleListClick = useCallback(() => {
    void navigate({ to: '/company/list' })
  }, [navigate])

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[200px]">
        <LoadingSpinner />
      </div>
    )
  }

  if (!detail) {
    return (
      <div className="text-body-2 text-gray-1 py-40 text-center">
        회사 정보를 불러올 수 없습니다.
      </div>
    )
  }

  return (
    <div className="w-[416px] mx-auto pb-20">
      <div className="inline-block px-5 py-2.5 bg-disabled rounded-full text-body-4 text-gray-1">
        회사코드<span className="text-gray-3 ml-2">{detail.clientCode}</span>
      </div>
      <h1 className="mt-4">
        <Tooltip delayDuration={200} className="block w-full min-w-0">
          <TooltipTrigger asChild>
            <span className="block min-w-0 w-full truncate text-title-1">{detail.clientName}</span>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="max-w-[360px] break-words !p-4">
            {detail.clientName}
          </TooltipContent>
        </Tooltip>
      </h1>
      <ServiceInfo
        orientation="vertical"
        clientName={detail.clientName}
        regAt={detail.regAt}
        startDate={detail.serviceStartDate ?? null}
        endDate={detail.serviceEndDate ?? null}
        serviceStatus={serviceStatusOverride ?? detail.serviceStatus}
        // useRequireMaskingAuth는 인증 팝업 트리거용. 여기서 undefined 전달은
        // 미인증 시 ServiceInfo 의 상태변경 UI 자체를 숨기는 역할 — 의도적 이중 가드.
        onServiceStatusChange={maskingEnabled ? setServiceStatusOverride : undefined}
      />
      <CompanyForm
        initialData={detail}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        showListButton={isOwner}
        onListClick={handleListClick}
      />
    </div>
  )
}
CompanyDetailPage.displayName = 'CompanyDetailPage'

export const Route = createFileRoute('/_authenticated/company/detail')({
  validateSearch: companyDetailSearchSchema,
  component: CompanyDetailPage,
})
