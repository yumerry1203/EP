import type { EventTransportListItem } from '@repo/api/event-transport'
import { useCodeList } from '@repo/common-code'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useOrgnzList } from '@/entities/company/orgnz/useOrgnzList'
import { useEventScopedClientNo } from '@/features/event/useEventScopedClientNo'
import type {
  DataGridHeaderSelectionChangeEvent,
  DataGridSelectionChangeEvent,
} from '@/shared/components/data-grid'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import {
  toAssignedInfo,
  toOfficePositionDuty,
  type TransportAssignmentAssignedRow,
  type TransportAssignmentGridTextRow,
} from './ui/transportAssignmentGridModel'
import { useTransportAssignmentList } from './useTransportAssignment'
import { useTransportAssignmentSave } from './useTransportAssignmentSave'

interface UseTransportAssignmentPanelParams {
  open: boolean
  eventScheduleNo: number
  eventTransportNo: number
  transportInfo: EventTransportListItem
  scheduleDeparturePlaceName?: string | null
  scheduleArrivalPlaceName?: string | null
  onOpenChange: (open: boolean) => void
}

/**
 * TransportAssignmentModal 의 상태·오케스트레이션(조직 스코핑·이중 그리드 선택·로컬 배정 diff·
 * 저장/37404 재배정 confirm·모달 리셋)을 담는 훅. 컴포넌트는 이 훅 + 레이아웃만 담당(SRP).
 */
export const useTransportAssignmentPanel = ({
  open,
  eventScheduleNo,
  eventTransportNo,
  transportInfo,
  scheduleDeparturePlaceName,
  scheduleArrivalPlaceName,
  onOpenChange,
}: UseTransportAssignmentPanelParams) => {
  const { alert } = useAlert()
  const { map: officePosition } = useCodeList('OFFICE_POSITION')
  const { map: officeDuty } = useCodeList('OFFICE_DUTY')
  const { map: transportTypeMap } = useCodeList('TRANSPORT_TYPE')
  // 선택된 행사의 주관 회사로 조직 옵션 스코핑 (OWNER만 cross-client; 미전달 시 전사 → 미스맵핑)
  const orgnzScopeClientNo = useEventScopedClientNo()
  const { data: orgnzData } = useOrgnzList(open, orgnzScopeClientNo)
  const orgnzItems = useMemo(
    () => (orgnzData?.list ?? []).map((o) => ({ value: String(o.orgnzNo), label: o.orgnzName })),
    [orgnzData?.list]
  )

  // ── 좌측 검색 필터 ──
  const [searchKeyword, setSearchKeyword] = useState('')
  const [orgnzNo, setOrgnzNo] = useState<number>()
  const [unassignedOnly, setUnassignedOnly] = useState(false)

  // ── 로컬 배정 목록 (우측 패널) ──
  const [pendingAssignedItems, setPendingAssignedItems] = useState<
    TransportAssignmentAssignedRow[]
  >([])
  const pendingInitializedRef = useRef(false)

  // ── 재배정 confirm 상태 (37404) ──
  const [showReassignConfirm, setShowReassignConfirm] = useState(false)
  const [pendingReassignNos, setPendingReassignNos] = useState<number[]>([])

  // ── 저장 중 상태 (버튼 중복 클릭 방지) ──
  const [isAssigning, setIsAssigning] = useState(false)

  const { data, isLoading } = useTransportAssignmentList(
    open ? eventScheduleNo : undefined,
    open ? eventTransportNo : undefined,
    { searchKeyword: searchKeyword || undefined, orgnzNo, unassignedOnly }
  )

  const { performSave, isPending } = useTransportAssignmentSave(eventScheduleNo, eventTransportNo)

  const seatCapacityCount = data?.seatCapacityCount ?? transportInfo.seatCapacityCount

  // ── 그리드 선택 상태 ──
  const [selectedParticipantNos, setSelectedParticipantNos] = useState<Set<number>>(new Set())
  const [selectedAssignedNos, setSelectedAssignedNos] = useState<Set<number>>(new Set())

  // ── 로컬 배정 목록 초기화 (최초 1회, 모달 오픈 후 데이터·공통코드 도착 시) ──
  // 공통코드 map 이 비어있는 상태로 init 되면 직급·직책 라벨이 빈 문자열로 박혀버려
  // 후속 map 변경으로도 갱신되지 않으므로, 두 map 모두 적재된 후 초기화한다.
  useEffect(() => {
    const codeMapsReady =
      Object.keys(officePosition).length > 0 && Object.keys(officeDuty).length > 0
    if (!pendingInitializedRef.current && data !== undefined && !isLoading && codeMapsReady) {
      pendingInitializedRef.current = true
      setPendingAssignedItems(
        data.assignedList.map((p) => ({
          userClientNo: p.userClientNo,
          userCode: p.userCode ?? '',
          nickname: p.nickname ?? '',
          orgnzName: p.orgnzName ?? '',
          officePositionDuty: toOfficePositionDuty(p, officePosition, officeDuty),
        }))
      )
    }
  }, [data, isLoading, officePosition, officeDuty])

  // ── 필터 변경 시 좌측 선택 초기화 ──
  useEffect(() => {
    setSelectedParticipantNos(new Set())
  }, [searchKeyword, orgnzNo, unassignedOnly])

  // ── 모달 닫힐 때 전체 상태 초기화 ──
  useEffect(() => {
    if (!open) {
      pendingInitializedRef.current = false
      setPendingAssignedItems([])
      setSelectedParticipantNos(new Set())
      setSelectedAssignedNos(new Set())
      setSearchKeyword('')
      setOrgnzNo(undefined)
      setUnassignedOnly(false)
      setShowReassignConfirm(false)
      setPendingReassignNos([])
      setIsAssigning(false)
    }
  }, [open])

  // ── 오른쪽에 추가된 항목 키 (왼쪽 체크박스 비활성화용) ──
  const pendingAssignedKeys = useMemo(
    () => new Set(pendingAssignedItems.map((p) => String(p.userClientNo))),
    [pendingAssignedItems]
  )

  // ── 그리드 데이터 ──
  const participantGridData = useMemo<TransportAssignmentGridTextRow[]>(() => {
    const list = data?.participantList ?? []
    return list.map((p) => ({
      userClientNo: p.userClientNo,
      userCode: p.userCode ?? '',
      nickname: p.nickname ?? '',
      orgnzName: p.orgnzName ?? '',
      officePositionDuty: toOfficePositionDuty(p, officePosition, officeDuty),
      assignedInfo: toAssignedInfo(p),
    }))
  }, [data?.participantList, officePosition, officeDuty])

  // ── selectedKeys (문자열 Set) ──
  const participantSelectedKeys = useMemo(
    () => new Set([...selectedParticipantNos].map(String)),
    [selectedParticipantNos]
  )
  const assignedSelectedKeys = useMemo(
    () => new Set([...selectedAssignedNos].map(String)),
    [selectedAssignedNos]
  )

  // ── 좌측 그리드 선택 핸들러 ──
  const handleParticipantSelection = useCallback(
    (event: DataGridSelectionChangeEvent<TransportAssignmentGridTextRow>) => {
      setSelectedParticipantNos(new Set(event.selectedRows.map((p) => p.userClientNo)))
    },
    []
  )
  const handleParticipantHeaderSelection = useCallback(
    (event: DataGridHeaderSelectionChangeEvent) => {
      setSelectedParticipantNos(
        event.checked
          ? new Set(
              participantGridData
                .filter((p) => !pendingAssignedKeys.has(String(p.userClientNo)))
                .map((p) => p.userClientNo)
            )
          : new Set()
      )
    },
    [participantGridData, pendingAssignedKeys]
  )

  // ── 우측 그리드 선택 핸들러 ──
  const handleAssignedSelection = useCallback(
    (event: DataGridSelectionChangeEvent<TransportAssignmentAssignedRow>) => {
      setSelectedAssignedNos(new Set(event.selectedRows.map((p) => p.userClientNo)))
    },
    []
  )
  const handleAssignedHeaderSelection = useCallback(
    (event: DataGridHeaderSelectionChangeEvent) => {
      setSelectedAssignedNos(
        event.checked ? new Set(pendingAssignedItems.map((p) => p.userClientNo)) : new Set()
      )
    },
    [pendingAssignedItems]
  )

  // ── 화살표 버튼: 로컬 배정 목록에 추가 (API 호출 없음) ──
  const handleAssign = useCallback(() => {
    const alreadyNos = new Set(pendingAssignedItems.map((p) => p.userClientNo))
    const newItems: TransportAssignmentAssignedRow[] = participantGridData
      .filter((p) => selectedParticipantNos.has(p.userClientNo) && !alreadyNos.has(p.userClientNo))
      .map(({ userClientNo, userCode, nickname, orgnzName, officePositionDuty }) => ({
        userClientNo,
        userCode,
        nickname,
        orgnzName,
        officePositionDuty,
      }))
    if (newItems.length === 0) return
    setPendingAssignedItems((prev) => [...prev, ...newItems])
    setSelectedParticipantNos(new Set())
  }, [participantGridData, selectedParticipantNos, pendingAssignedItems])

  // ── 선택 삭제 버튼: 로컬 배정 목록에서 제거 (API 호출 없음) ──
  const handleDeleteAssigned = useCallback(() => {
    setPendingAssignedItems((prev) => prev.filter((p) => !selectedAssignedNos.has(p.userClientNo)))
    setSelectedAssignedNos(new Set())
  }, [selectedAssignedNos])

  // ── 저장 실행 (delete diff + insert diff) ──
  const executeSave = useCallback(
    async (toAdd: number[], toRemove: number[], forceReassign = false) => {
      try {
        const result = await performSave({ toAdd, toRemove, forceReassign })
        if (result === 'success') {
          await alert.success(MSG.transport.assigned)
          onOpenChange(false)
        } else {
          // 37404: 재배정 confirm
          setPendingReassignNos(toAdd)
          setShowReassignConfirm(true)
        }
      } catch {
        // performSave(meta: { silent: true }): message 있는 에러만 alert.error.
        // message 없는 예외(Network Error 등)는 사일런트 — 전역 MutationCache.onError도 동일.
      }
    },
    [performSave, alert, onOpenChange]
  )

  // ── [배정] 버튼 클릭 ──
  const handleAssignButtonClick = useCallback(async () => {
    const initialNos = new Set((data?.assignedList ?? []).map((p) => p.userClientNo))
    const currentNos = new Set(pendingAssignedItems.map((p) => p.userClientNo))
    const toAdd = [...currentNos].filter((no) => !initialNos.has(no))
    const toRemove = [...initialNos].filter((no) => !currentNos.has(no))

    if (toAdd.length === 0 && toRemove.length === 0) {
      await alert.error(MSG.transport.noAssignmentChange)
      return
    }

    const confirmed = await alert.confirm({
      description: MSG.transport.assignConfirm,
      confirmText: MSG.common.yes,
      cancelText: MSG.common.no,
    })
    if (!confirmed) return

    setIsAssigning(true)
    try {
      await executeSave(toAdd, toRemove)
    } finally {
      setIsAssigning(false)
    }
  }, [pendingAssignedItems, data?.assignedList, alert, executeSave])

  // ── 재배정 confirm: [예] 클릭 ──
  const handleForceReassign = useCallback(async () => {
    setShowReassignConfirm(false)
    setIsAssigning(true)
    try {
      await executeSave(pendingReassignNos, [], true)
    } finally {
      setIsAssigning(false)
    }
  }, [pendingReassignNos, executeSave])

  // ── 재배정 confirm: [아니요] 클릭 ──
  const handleCancelReassign = useCallback(async () => {
    setShowReassignConfirm(false)
    setPendingReassignNos([])
    await alert.info(MSG.transport.reassignCanceledPartial)
    onOpenChange(false)
  }, [alert, onOpenChange])

  const transportTypeLine = useMemo(() => {
    const type = transportTypeMap[transportInfo.transportType ?? ''] ?? ''
    const provider = transportInfo.transportProviderName
      ? ` (${transportInfo.transportProviderName})`
      : ''
    const id = transportInfo.transportIdentifier ?? ''
    return `${type}${provider} ${id}`
  }, [
    transportTypeMap,
    transportInfo.transportType,
    transportInfo.transportIdentifier,
    transportInfo.transportProviderName,
  ])

  const routeLine = useMemo(() => {
    const departure = scheduleDeparturePlaceName ?? ''
    const arrival = scheduleArrivalPlaceName ?? ''
    if (departure && arrival) return `${departure} → ${arrival}`
    return departure || arrival
  }, [scheduleArrivalPlaceName, scheduleDeparturePlaceName])

  return {
    // 검색 필터
    searchKeyword,
    setSearchKeyword,
    orgnzNo,
    setOrgnzNo,
    unassignedOnly,
    setUnassignedOnly,
    orgnzItems,
    // 그리드 데이터/로딩
    participantGridData,
    pendingAssignedItems,
    isLoading,
    /** 우측 그리드 로딩 (최초 init 전까지만) */
    isAssignedGridLoading: isLoading && !pendingInitializedRef.current,
    seatCapacityCount,
    // 선택 상태
    selectedParticipantNos,
    selectedAssignedNos,
    participantSelectedKeys,
    assignedSelectedKeys,
    pendingAssignedKeys,
    handleParticipantSelection,
    handleParticipantHeaderSelection,
    handleAssignedSelection,
    handleAssignedHeaderSelection,
    // 배정/삭제/저장
    handleAssign,
    handleDeleteAssigned,
    handleAssignButtonClick,
    isAssigning,
    isPending,
    // 재배정 confirm (37404)
    showReassignConfirm,
    setShowReassignConfirm,
    handleForceReassign,
    handleCancelReassign,
    // 표시용 라인
    transportTypeLine,
    routeLine,
  }
}
