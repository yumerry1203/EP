import type { ServiceStatusCode } from '@repo/api/client-manage'
import { useCallback, useEffect, useState } from 'react'

import { useGetClientManage } from '@/entities/client/useGetClientManage'
import { useCompanyDetailSubmit } from '@/features/client/useCompanyDetailSubmit'
import { type CompanyFormData } from '@/shared/lib/validation/company'

/**
 * 회사 상세 페이지 통합 훅.
 *
 * ARCHITECTURE §규칙 11 — routes는 라우트 파라미터 파싱·가드·레이아웃 조합만 담당.
 * 데이터 조회·서비스상태 오버라이드 상태·폼 제출 핸들러는 features에서 관리한다.
 */
export const useCompanyDetailPage = (clientNo: number) => {
  const { data: detail, isLoading } = useGetClientManage(clientNo)
  const { submitCompanyDetail, isPending: isSubmitting } = useCompanyDetailSubmit()

  /** undefined면 서버 값만 반영, 값이 있으면 Owner가 셀렉트로 바꾼 임시 선택 */
  const [serviceStatusOverride, setServiceStatusOverride] = useState<ServiceStatusCode | undefined>(
    undefined
  )

  useEffect(() => {
    setServiceStatusOverride(undefined)
  }, [detail?.clientNo, detail?.serviceStatus])

  const handleSubmit = useCallback(
    async (formData: CompanyFormData) => {
      if (!detail) return
      await submitCompanyDetail({
        formData,
        clientNo,
        clientStartDate: detail.clientStartDate,
        bizRegNo: detail.bizRegNo,
        currentStatus: detail.serviceStatus,
        nextStatus: serviceStatusOverride ?? detail.serviceStatus,
      })
    },
    [clientNo, detail, serviceStatusOverride, submitCompanyDetail]
  )

  return {
    detail,
    isLoading,
    isSubmitting,
    serviceStatusOverride,
    setServiceStatusOverride,
    handleSubmit,
  }
}
