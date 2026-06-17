import type {
  EventParticipantListDtoV1,
  EventRole,
  ParticipationStatusCode,
} from '@repo/api/event-participant'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type {
  DataGridHeaderSelectionChangeEvent,
  DataGridPageChangeEvent,
  DataGridSelectionChangeEvent,
} from '@/shared/components/data-grid'

type UseMemberListSelectionOptions = {
  data: EventParticipantListDtoV1[]
  selectionResetKey?: number
  onPageChange?: (page: number) => void
  onBulkStatusChange?: (
    status: ParticipationStatusCode,
    members: Array<{ userClientNo: number; participationStatusCode?: ParticipationStatusCode }>
  ) => boolean | Promise<boolean>
  onBulkRoleChange?: (
    role: EventRole,
    members: Array<{ userClientNo: number; eventRoleCode?: EventRole }>
  ) => boolean | Promise<boolean>
  onCancelInvite?: (userClientNos: number[]) => boolean | Promise<boolean>
}

export const useMemberListSelection = ({
  data,
  selectionResetKey = 0,
  onPageChange,
  onBulkStatusChange,
  onBulkRoleChange,
  onCancelInvite,
}: UseMemberListSelectionOptions) => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkStatusValue, setBulkStatusValue] = useState('')
  const [bulkRoleValue, setBulkRoleValue] = useState('')

  const prevResetKeyRef = useRef(selectionResetKey)
  useEffect(() => {
    if (prevResetKeyRef.current === selectionResetKey) return
    prevResetKeyRef.current = selectionResetKey
    setSelectedIds(new Set())
    setBulkStatusValue('')
    setBulkRoleValue('')
  }, [selectionResetKey])

  const selectedValidItems = useMemo(
    () => data.filter((item) => selectedIds.has(item.userCode)),
    [data, selectedIds]
  )
  const selectedUserClientNos = useMemo(
    () => selectedValidItems.map((item) => item.userClientNo),
    [selectedValidItems]
  )
  const selectedMembersForStatusChange = useMemo(
    () =>
      selectedValidItems.map((item) => ({
        userClientNo: item.userClientNo,
        participationStatusCode: item.participationStatus,
      })),
    [selectedValidItems]
  )
  const selectedMembersForRoleChange = useMemo(
    () =>
      selectedValidItems.map((item) => ({
        userClientNo: item.userClientNo,
        eventRoleCode: item.eventRole,
      })),
    [selectedValidItems]
  )

  const handleSelectionChange = useCallback(
    (event: DataGridSelectionChangeEvent<EventParticipantListDtoV1>) => {
      setSelectedIds(new Set(event.selectedRows.map((r) => r.userCode)))
    },
    []
  )

  const handleHeaderSelectionChange = useCallback(
    (event: DataGridHeaderSelectionChangeEvent) => {
      setSelectedIds(event.checked ? new Set(data.map((item) => item.userCode)) : new Set())
    },
    [data]
  )

  const handlePageChange = useCallback(
    (event: DataGridPageChangeEvent) => {
      const nextPage = Math.floor(event.skip / event.take) + 1
      onPageChange?.(nextPage)
      setSelectedIds(new Set())
    },
    [onPageChange]
  )

  const handleBulkStatusChange = useCallback(
    async (value: string) => {
      setBulkStatusValue(value)
      try {
        const changed = await onBulkStatusChange?.(
          value as ParticipationStatusCode,
          selectedMembersForStatusChange
        )
        if (changed) setSelectedIds(new Set())
      } finally {
        setBulkStatusValue('')
      }
    },
    [onBulkStatusChange, selectedMembersForStatusChange]
  )

  const handleBulkRoleChange = useCallback(
    async (value: string) => {
      setBulkRoleValue(value)
      try {
        const changed = await onBulkRoleChange?.(value as EventRole, selectedMembersForRoleChange)
        if (changed) setSelectedIds(new Set())
      } finally {
        setBulkRoleValue('')
      }
    },
    [onBulkRoleChange, selectedMembersForRoleChange]
  )

  const handleCancelInviteInternal = useCallback(async () => {
    const changed = await onCancelInvite?.(selectedUserClientNos)
    if (changed) setSelectedIds(new Set())
  }, [onCancelInvite, selectedUserClientNos])

  return {
    selectedIds,
    bulkStatusValue,
    bulkRoleValue,
    selectedUserClientNos,
    handleSelectionChange,
    handleHeaderSelectionChange,
    handlePageChange,
    handleBulkStatusChange,
    handleBulkRoleChange,
    /** onCancelInvite 미제공 시 undefined → MemberList에서 버튼 조건부 표시에 사용 */
    handleCancelInvite: onCancelInvite != null ? handleCancelInviteInternal : undefined,
  }
}
