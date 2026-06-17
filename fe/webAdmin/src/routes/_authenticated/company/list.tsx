import { createFileRoute, redirect } from '@tanstack/react-router'

import { getAuthStateSync } from '@/app/router/guards'
import { mapServerUserRoleToUserRole } from '@/entities/auth/types'
import { CompanyInfoListMemo as CompanyInfoList } from '@/features/company/company-list/ui/CompanyInfoList'
const CompanyListPage = () => {
  return (
    <div className="space-y-10">
      <h1 className="text-title-1">회사 정보</h1>

      {/* 회사 목록 */}
      <CompanyInfoList />
    </div>
  )
}
CompanyListPage.displayName = 'CompanyListPage'

export const Route = createFileRoute('/_authenticated/company/list')({
  beforeLoad: () => {
    const { userRole, currentClient } = getAuthStateSync()
    if (mapServerUserRoleToUserRole(userRole) !== 'O' && currentClient?.clientNo != null) {
      throw redirect({ to: '/company/detail', search: { clientNo: currentClient.clientNo } })
    }
  },
  component: CompanyListPage,
})
