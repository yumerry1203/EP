import { createFileRoute } from '@tanstack/react-router'
import { useCallback } from 'react'
import { z } from 'zod'

import { usePermissions } from '@/entities/auth/usePermissions'
import { CompanyInfoListMemo as CompanyInfoList } from '@/features/company/company-list/ui/CompanyInfoList'
import { OrgnzManageList } from '@/features/company/orgnz/OrgnzManageList'

const orgnzListSearchSchema = z.object({
  // 숫자만으로 된 회사명은 URL 재파싱 시 number 로 읽힌다 — coerce 로 string 복원 (eventRouteSearch 와 동일 방어)
  clientName: z.coerce.string().optional(),
  clientNo: z.coerce.number().optional(),
})

const OrgnzListPage = () => {
  const { clientName, clientNo } = Route.useSearch()
  const { hasRole } = usePermissions()
  const navigate = Route.useNavigate()
  const isOwner = hasRole('O')

  const handleCompanyClick = useCallback(
    (selectedClientNo: number, selectedClientName?: string) => {
      navigate({
        to: '/company/orgnz/list',
        search: {
          clientNo: selectedClientNo,
          ...(selectedClientName && { clientName: selectedClientName }),
        },
      })
    },
    [navigate]
  )

  if (isOwner && clientNo == null) {
    return (
      <div className="space-y-10">
        <h1 className="text-title-1">조직 관리</h1>
        <CompanyInfoList onRowClick={handleCompanyClick} />
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col space-y-10 overflow-y-auto">
      <div>
        <h1 className="text-title-1">조직 관리</h1>
        <div className="mt-2 text-body-2 text-gray-3">
          조직 신설부터 구성원 이동까지, 조직 구조를 체계적으로 관리합니다.
        </div>
      </div>
      <OrgnzManageList
        requestClientNo={isOwner && clientNo != null ? clientNo : undefined}
        selectedCompanyName={isOwner ? clientName : undefined}
      />
    </div>
  )
}
OrgnzListPage.displayName = 'OrgnzListPage'

export const Route = createFileRoute('/_authenticated/company/orgnz/list')({
  validateSearch: orgnzListSearchSchema,
  component: OrgnzListPage,
})
