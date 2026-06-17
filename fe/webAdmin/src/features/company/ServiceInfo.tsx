import type { ServiceStatusCode } from '@repo/api/client-manage'
import { useCodeList } from '@repo/common-code'
import { useCallback, useMemo } from 'react'

import { usePermissions } from '@/entities/auth/usePermissions'
import { SERVICE_STATUS_VARIANT } from '@/features/company/serviceStatus'
import { SelectBox } from '@/shared/components/combobox'
import { formatDate } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'

export type CardOrientation = 'horizontal' | 'vertical'

interface ServiceInfoProps {
  orientation?: CardOrientation
  clientName?: string
  regAt?: string | null
  startDate?: string | null
  endDate?: string | null
  serviceStatus?: ServiceStatusCode
  /** Owner + 회사 상세: 셀렉트 변경 시 API 호출 없이 상위 상태만 갱신 → 저장은 상위 폼 submit */
  onServiceStatusChange?: (code: ServiceStatusCode) => void
}

export const ServiceInfo = ({
  orientation = 'horizontal',
  clientName,
  regAt = null,
  startDate = null,
  endDate = null,
  serviceStatus,
  onServiceStatusChange,
}: ServiceInfoProps) => {
  const { hasRole } = usePermissions()
  // 회사 상세에서 서비스 상태 셀렉트는 로그인 사용자가 총관리자(O)일 때만 허용
  const isOwner = hasRole('O')
  // 회사 상세 + Owner일 때 편집 UI(SelectBox)
  const canEditServiceStatus = isOwner && onServiceStatusChange != null

  const { list: serviceStatusList } = useCodeList('SERVICE_STATUS')
  const serviceStatusLabelMap = useMemo(
    () => Object.fromEntries(serviceStatusList.map((x) => [x.value, x.label])) as Record<ServiceStatusCode, string>,
    [serviceStatusList]
  )

  const badgeVariant = serviceStatus ? SERVICE_STATUS_VARIANT[serviceStatus] : undefined
  const badgeLabel = serviceStatus ? serviceStatusLabelMap[serviceStatus] : undefined

  // 서비스 상태 셀렉트 변경 시 상위 상태 갱신 콜백 호출
  const handleServiceStatusSelect = useCallback(
    (value: string) => {
      if (!canEditServiceStatus) return
      const code = value as ServiceStatusCode
      onServiceStatusChange?.(code)
    },
    [canEditServiceStatus, onServiceStatusChange]
  )

  return (
    <div className={cn(
        'border border-input rounded-md mt-6 py-6 px-8',
        orientation === 'horizontal' && 'flex justify-between py-[19px] mt-4'
      )}>
      <div
        className={cn(
          'text-body-1 flex items-center min-w-0',
          orientation === 'horizontal' ? 'flex-1 justify-start gap-4 mr-8' : 'justify-between'
        )}
      >
        {orientation === 'horizontal' ? (
          <div className="flex-1 min-w-0">
            <Tooltip delayDuration={200} className="block w-full min-w-0">
              <TooltipTrigger asChild>
                <span className="block min-w-0 w-full truncate">{clientName ?? ''}</span>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-[360px] break-words !p-4">
                {clientName ?? ''}
              </TooltipContent>
            </Tooltip>
          </div>
        ) : (
          <div>서비스 이용 정보</div>
        )}
        {canEditServiceStatus ? (
          <SelectBox
            items={serviceStatusList}
            value={serviceStatus}
            onChange={handleServiceStatusSelect}
            enableSearch={false}
            width="w-[120px]"
            size="sm"
            ariaLabel="서비스 이용 상태"
            className="h-10 px-3 text-body-2 font-normal border-border bg-white shrink-0"
          />
        ) : (
          <Badge variant={badgeVariant} className="shrink-0">{badgeLabel}</Badge>
        )}
      </div>
      <div className={cn(
        'flex flex-col gap-2 text-body-4 text-gray-1',
          orientation === 'horizontal' ? 'flex-row gap-8 items-center shrink-0' : 'mt-4'
        )}>
        <div className="flex items-center justify-between">
          {orientation === 'vertical' ? '서비스 신청일' : '조직 생성일'}
          <span className="inline-block min-w-[80px] text-body-2 text-gray-4 ml-[23px] text-right">{formatDate.dottedDate(regAt)}</span>
        </div>
        <div className="flex items-center justify-between">
          이용 시작일<span className="inline-block min-w-[80px] text-body-2 text-gray-4 ml-[23px]">{formatDate.dottedDate(startDate)}</span>
        </div>
        <div className="flex items-center justify-between">
          이용 종료일<span className="inline-block min-w-[80px] text-body-2 text-gray-4 ml-[23px] text-right">{formatDate.dottedDate(endDate)}</span>
        </div>
      </div>
    </div>
  )
}

ServiceInfo.displayName = 'ServiceInfo'
