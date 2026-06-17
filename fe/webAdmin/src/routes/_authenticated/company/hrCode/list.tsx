import { createFileRoute } from '@tanstack/react-router'
import { useCallback } from 'react'
import { z } from 'zod'

import { usePermissions } from '@/entities/auth/usePermissions'
import { CompanyInfoListMemo as CompanyInfoList } from '@/features/company/company-list/ui/CompanyInfoList'
import { HrCodeManageList } from '@/features/company/hrCode/ui/HrCodeManageList'
const hrCodeListSearchSchema = z.object({
  clientNo: z.coerce.number().optional(),
})

const HrCodeListPage = () => {
  const { clientNo } = Route.useSearch()
  const { hasRole } = usePermissions()
  const navigate = Route.useNavigate()
  const isOwner = hasRole('O')

  const handleCompanyClick = useCallback(
    (selectedClientNo: number) => {
      navigate({
        to: '/company/hrCode/list',
        search: { clientNo: selectedClientNo },
      })
    },
    [navigate]
  )

  if (isOwner && clientNo == null) {
    return (
      <div className="space-y-10">
        <h1 className="text-title-1">직급 / 직책 관리</h1>
        <CompanyInfoList onRowClick={handleCompanyClick} />
      </div>
    )
  }

  return (
    <div>
      {/* 직급 및 직책 목록 */}
      <HrCodeManageList clientNo={clientNo} />
    </div>
  )
}
HrCodeListPage.displayName = "HrCodeListPage"

export const Route = createFileRoute('/_authenticated/company/hrCode/list')({
  validateSearch: hrCodeListSearchSchema,
  component: HrCodeListPage,
})
