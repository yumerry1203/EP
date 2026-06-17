import { createFileRoute } from '@tanstack/react-router'

import { GroupListMemo as GroupList } from '@/features/company/group/list/ui/GroupList'
const GroupListPage = () => {
  return (
    <div className="space-y-10">
      <h1 className="text-title-1">구성원 관리</h1>      
      {/* 조직 목록 */}
      <GroupList />
    </div>
  )
}
GroupListPage.displayName = 'GroupListPage'

export const Route = createFileRoute('/_authenticated/company/group/list')({
  component: GroupListPage,
})
