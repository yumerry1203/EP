import { useCodeList } from '@repo/common-code'
import React, { useCallback, useMemo, useState } from 'react'

import { MemberListMemo } from '@/entities/event/member/ui/MemberList'
import { useGetEventParticipantList } from '@/entities/event/member/useGetEventParticipantList'
import { useGetEventUniformSetting } from '@/entities/event/member/useGetEventUniformSetting'
import { useEventSelectionStore } from '@/entities/event/store'
import { useGetEventDetail } from '@/entities/event/useGetEventDetail'
import { DEFAULT_PAGE_SIZE } from '@/shared/constants/pagination'

import {
  useBulkEventRole,
  useBulkParticipantUniform,
  useBulkParticipationStatus,
} from './bulk/useBulkParticipantActions'
import type { MemberListGridProps } from './list/memberListGrid.types'
import { useMemberListSelection } from './list/useMemberListSelection'

const MemberListGrid = ({
  listSearch,
  pageNum,
  onPageNumChange,
  searchSeq = 0,
}: MemberListGridProps) => {
  const selectedEventCode = useEventSelectionStore((s) => s.selectedEventCode)
  const { data: selectedEventItem } = useGetEventDetail(selectedEventCode)

  const { list: participationStatusRaw } = useCodeList('PARTICIPATION_STATUS')
  const { list: eventRoleRaw } = useCodeList('EVENT_ROLE')
  const { data: uniformSettings } = useGetEventUniformSetting(
    selectedEventItem?.uniformCollectYn === 'Y' ? selectedEventCode : null
  )
  const eventRoleOptions = useMemo(
    () =>
      [...eventRoleRaw].sort((a, b) => {
        if (a.value === 'P') return -1
        if (b.value === 'P') return 1
        return 0
      }),
    [eventRoleRaw]
  )
  // 일괄 변경은 P(참가)/NP(불참)만 허용 — W(대기)·L(이탈) 등은 선택 대상 아님
  const bulkStatusOptions = useMemo(
    () => participationStatusRaw.filter((o) => o.value === 'P' || o.value === 'NP'),
    [participationStatusRaw]
  )
  const uniformOptions = useMemo(
    () =>
      (uniformSettings?.optionList ?? []).map((option) => ({
        value: String(option.uniformOptionNo),
        label: option.optionName,
      })),
    [uniformSettings?.optionList]
  )
  const showBulkUniformChange = !!selectedEventCode && selectedEventItem?.uniformCollectYn === 'Y'

  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)

  const { data, isFetching } = useGetEventParticipantList(
    {
      eventCode: selectedEventCode ?? '',
      pageNum,
      pageSize,
      ...listSearch,
    },
    searchSeq
  )

  const { handleBulkStatusChange: bulkStatusChange } = useBulkParticipationStatus(selectedEventCode)
  const { handleBulkRoleChange: bulkRoleChange } = useBulkEventRole(selectedEventCode)
  const { bulkChangeUniform } = useBulkParticipantUniform()

  const rows = useMemo(() => data?.list ?? [], [data?.list])
  const totalCount = data?.totalCount ?? 0

  const selection = useMemberListSelection({
    data: rows,
    selectionResetKey: searchSeq,
    onPageChange: onPageNumChange,
    onBulkStatusChange: bulkStatusChange,
    onBulkRoleChange: bulkRoleChange,
  })

  const handleBulkUniformChange = useCallback(
    (uniformOptionNo: number, userClientNos: number[]) => {
      if (!selectedEventCode) return
      if (!Number.isFinite(uniformOptionNo)) return
      bulkChangeUniform({
        eventCode: selectedEventCode,
        userClientNoList: userClientNos,
        uniformOptionNo,
      })
    },
    [selectedEventCode, bulkChangeUniform]
  )

  return (
    <>
      <MemberListMemo
        data={rows}
        totalCount={totalCount}
        pageNum={pageNum}
        pageSize={pageSize}
        onPageSizeChange={(nextPageSize) => {
          setPageSize(nextPageSize)
          onPageNumChange(1)
        }}
        isLoading={isFetching}
        onBulkUniformChange={handleBulkUniformChange}
        bulkStatusOptions={bulkStatusOptions}
        eventRoleOptions={eventRoleOptions}
        uniformOptions={uniformOptions}
        showBulkUniformChange={showBulkUniformChange}
        selection={selection}
      />
    </>
  )
}

MemberListGrid.displayName = 'MemberListGrid'

export const MemberListGridMemo = React.memo(MemberListGrid)
MemberListGridMemo.displayName = 'MemberListGridMemo'
