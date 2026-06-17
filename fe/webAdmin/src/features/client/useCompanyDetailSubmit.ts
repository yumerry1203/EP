import type { ServiceStatusCode } from '@repo/api/client-manage'
import { useCallback } from 'react'

import {
  toUpdateClientRequest,
  useUpdateClientManage,
} from '@/features/client/useUpdateClientManage'
import { type CompanyFormData } from '@/shared/lib/validation/company'

interface SubmitCompanyDetailArgs {
  formData: CompanyFormData
  clientNo: number
  clientStartDate: string
  bizRegNo: string
  /** 서버 응답 기준 현재 서비스 이용 상태 */
  currentStatus: ServiceStatusCode | undefined
  /** Owner 가 셀렉트에서 고른 다음 상태 — 없으면 변경 없음 */
  nextStatus: ServiceStatusCode | undefined
}

/**
 * 회사 상세: 회사 정보 수정 + (변경 시) 서비스 이용상태 변경을 단일 updateClient 호출로 처리하는 오케스트레이션 훅.
 *
 * - routes 는 라우팅·레이아웃 조합만 담당하므로(ARCHITECTURE §2 #11), 상태 변환·API 호출 묶음은 features 에서 처리한다.
 * - 구 updateServiceStatus 엔드포인트는 updateClient 에 흡수됨. serviceStatus 필드는 OWNER 전용, 'W' 회귀 불가(34006).
 */
export const useCompanyDetailSubmit = () => {
  const { updateClientManage, isPending } = useUpdateClientManage()

  const submitCompanyDetail = useCallback(
    async ({
      formData,
      clientNo,
      clientStartDate,
      bizRegNo,
      currentStatus,
      nextStatus,
    }: SubmitCompanyDetailArgs) => {
      // nextStatus !== 'W': 34006 서버 거절 선제 차단 ('W' 회귀는 단방향 전이 차단)
      const serviceStatus =
        nextStatus != null && nextStatus !== currentStatus && nextStatus !== 'W'
          ? nextStatus
          : undefined

      const ok = await updateClientManage({
        ...toUpdateClientRequest(formData, clientNo, clientStartDate, bizRegNo),
        serviceStatus,
      })
      if (!ok) return
    },
    [updateClientManage]
  )

  return {
    submitCompanyDetail,
    isPending,
  }
}
