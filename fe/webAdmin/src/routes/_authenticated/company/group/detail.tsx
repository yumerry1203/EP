import type { ServiceStatusCode } from '@repo/api/client-manage'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { z } from 'zod'

import { DepartmentNameEditor } from '@/features/company/group/list/ui/DepartmentNameEditor'
import { MemberListMemo as MemberList } from '@/features/company/group/MemberList'
import { useGroupDetailPage } from '@/features/company/group/useGroupDetailPage'
import { ServiceInfo } from '@/features/company/ServiceInfo'
import { LoadingSpinner } from '@/shared/ui/loading-spinner'
const groupDetailSearchSchema = z.object({
  orgnzNo: z.coerce.number(),
  /** 조직 소속 회사 PK — 목록(getOrgnzList)에서 전달. 초대 시 회사 스코핑용 (getOrgnz 응답 미포함 필드) */
  clientNo: z.coerce.number().optional(),
})

const GroupDetailPage = () => {
  const router = useRouter()
  const { orgnzNo, clientNo } = Route.useSearch()
  const { group, isLoading, updateGroupMutation, isServiceOperatorAccount } =
    useGroupDetailPage(orgnzNo)

  const handleListView = () => {
    if (router.history.canGoBack()) {
      router.history.back()
      return
    }
    void router.navigate({ to: '/company/group/list' })
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[200px]">
        <LoadingSpinner />
      </div>
    )
  }

  if (!group) {
    return (
      <div className="text-body-2 text-gray-4 py-40 text-center">
        조직 정보를 불러올 수 없습니다.
      </div>
    )
  }

  return (
    <div>
      <DepartmentNameEditor
        orgnzCode={group.orgnzCode ?? ''}
        orgnzName={group.orgnzName}
        onSave={(orgnzName) => {
          return updateGroupMutation.handleSave({ orgnzNo: group.orgnzNo, orgnzName })
        }}
      />
      <ServiceInfo
        orientation="horizontal"
        clientName={group.clientName}
        regAt={group.orgnzRegDate}
        startDate={group.serviceStartDate}
        endDate={group.serviceEndDate}
        serviceStatus={group.serviceStatus as ServiceStatusCode | undefined}
      />
      <MemberList
        orgnzNo={group.orgnzNo}
        orgnzClientNo={clientNo}
        showListButton={isServiceOperatorAccount}
        onListViewClick={handleListView}
      />
    </div>
  )
}
GroupDetailPage.displayName = 'GroupDetailPage'

export const Route = createFileRoute('/_authenticated/company/group/detail')({
  validateSearch: groupDetailSearchSchema,
  component: GroupDetailPage,
})
