import { createFileRoute } from '@tanstack/react-router'

import { PARTICIPANT_DASHBOARD_QUERY_KEY } from '@/entities/event/member/useGetEventParticipantDashboard'
import { PARTICIPANT_LIST_QUERY_KEY } from '@/entities/event/member/useGetEventParticipantList'
import { UNIFORM_SETTING_QUERY_KEY_PREFIX } from '@/entities/event/member/useGetEventUniformSetting'
import { EVENT_DETAIL_QUERY_KEY } from '@/entities/event/useGetEventDetail'
import { eventRouteSearchSchema } from '@/features/event/eventRouteSearch'
import { MemberListGridMemo as MemberListGrid } from '@/features/event/member/MemberListGrid'
import { MemberManage } from '@/features/event/member/MemberManage'
import { MemberSearchForm } from '@/features/event/member/MemberSearchForm'
import { useMemberManagePage } from '@/features/event/member/useMemberManagePage'
import { useEventSelectionFromSearch } from '@/features/event/useEventSelectionFromSearch'
import { useFreshOnRouteEnter } from '@/features/event/useFreshOnRouteEnter'

const MEMBER_PAGE_FRESH_KEYS = [
  PARTICIPANT_LIST_QUERY_KEY,
  PARTICIPANT_DASHBOARD_QUERY_KEY,
  UNIFORM_SETTING_QUERY_KEY_PREFIX,
  EVENT_DETAIL_QUERY_KEY,
] as const

const MemberManagePage = () => {
  const cacheReady = useFreshOnRouteEnter(MEMBER_PAGE_FRESH_KEYS)
  const search = Route.useSearch()
  useEventSelectionFromSearch(search)

  const { listSearch, pageNum, setPageNum, searchSeq, handleApplySearch, orgnzTreeData } =
    useMemberManagePage(search.eventCode)

  return (
    <div>
      <MemberManage />
      <MemberSearchForm onApplySearch={handleApplySearch} orgnzTreeData={orgnzTreeData} />
      {cacheReady && (
        <MemberListGrid listSearch={listSearch} pageNum={pageNum} onPageNumChange={setPageNum} searchSeq={searchSeq} />
      )}
    </div>
  )
}
MemberManagePage.displayName = 'MemberManagePage'

export const Route = createFileRoute('/_authenticated/event/member/list')({
  component: MemberManagePage,
  validateSearch: eventRouteSearchSchema,
})
