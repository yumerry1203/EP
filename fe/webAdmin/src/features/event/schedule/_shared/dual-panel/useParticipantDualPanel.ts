import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import {
  areSameSet,
  filterParticipants,
  participantListKey,
  participantRowKey,
} from '@/features/event/schedule/_shared/dual-panel/scheduleParticipant.utils'
import type { ParticipantInfo } from '@/features/event/schedule/types'
import {
  type DataGridHeaderSelectionChangeEvent,
  type DataGridSelectionChangeEvent,
} from '@/shared/components/data-grid'

type UseParticipantDualPanelOptions = {
  /** 후보(전체) 참가자 — 좌측 패널 풀의 원천 */
  allParticipants: ParticipantInfo[]
  /** 서버에 이미 등록된 일정 참가자 — 우측 패널 초기값 */
  initialScheduleParticipants: ParticipantInfo[]
  /**
   * 좌측 패널 풀 구성 방식.
   * - `true`: 초기 동기화 시 좌측 풀 = 전체 ∪ 기존 등록(`availableParticipants` 유지).
   *   우측에 이미 등록된 행은 `registeredKeys`로 체크박스 비활성 — 행 자체는 좌측에 유지.
   * - `false`: 좌측 표시 = `allParticipants` 직접. 우측만 `initialScheduleParticipants` 기준 재동기화.
   */
  trackAvailable: boolean
}

/**
 * 참가자 이중 패널(좌: 전체/후보, 우: 등록) 상태·핸들러 공용 훅.
 *
 * `PersonnelManagementModal`·`OptionScheduleTargetModal` 이 공유한다.
 * 행 키는 `userCode` (Target API는 userClientNo 미제공).
 */
export const useParticipantDualPanel = ({
  allParticipants,
  initialScheduleParticipants,
  trackAvailable,
}: UseParticipantDualPanelOptions) => {
  const [scheduleParticipants, setScheduleParticipants] = useState<ParticipantInfo[]>([])
  const [availableParticipants, setAvailableParticipants] = useState<ParticipantInfo[]>([])
  const [allSelectedIds, setAllSelectedIds] = useState<Set<string>>(new Set())
  const [scheduleSelectedIds, setScheduleSelectedIds] = useState<Set<string>>(new Set())
  const [allSearchName, setAllSearchName] = useState('')
  const [scheduleSearchName, setScheduleSearchName] = useState('')
  const [allDepartment, setAllDepartment] = useState('')
  const [scheduleDepartment, setScheduleDepartment] = useState('')

  const allParticipantsKey = useMemo(() => participantListKey(allParticipants), [allParticipants])
  const initialScheduleParticipantsKey = useMemo(
    () => participantListKey(initialScheduleParticipants),
    [initialScheduleParticipants]
  )
  const allParticipantsRef = useRef(allParticipants)
  const initialScheduleParticipantsRef = useRef(initialScheduleParticipants)
  allParticipantsRef.current = allParticipants
  initialScheduleParticipantsRef.current = initialScheduleParticipants

  // trackAvailable: 서버 데이터(후보·등록) 변경 시 일정 목록 + 좌측 풀(전체 ∪ 등록) 동기화
  useEffect(() => {
    if (!trackAvailable) return
    const initial = initialScheduleParticipantsRef.current
    const all = allParticipantsRef.current
    setScheduleParticipants((prev) =>
      participantListKey(prev) === initialScheduleParticipantsKey ? prev : initial
    )
    // 좌측 풀 = 후보(all) ∪ 등록(initial). 동일 키 중복 시 Map.set 후입 우선이므로
    // initial(등록 목록)이 all(후보)을 덮어쓴다 — 등록 시점의 표시값을 정본으로 유지.
    const mergedByKey = new Map<string, ParticipantInfo>()
    ;[...all, ...initial].forEach((p) => {
      mergedByKey.set(participantRowKey(p), p)
    })
    const merged = [...mergedByKey.values()]
    setAvailableParticipants((prev) =>
      participantListKey(prev) === participantListKey(merged) ? prev : merged
    )
  }, [allParticipantsKey, initialScheduleParticipantsKey, trackAvailable])

  // 비추적: 일정 목록만 등록 목록 기준 동기화(좌측은 allParticipants 직접 사용)
  useEffect(() => {
    if (trackAvailable) return
    const initial = initialScheduleParticipantsRef.current
    setScheduleParticipants((prev) =>
      participantListKey(prev) === initialScheduleParticipantsKey ? prev : initial
    )
  }, [initialScheduleParticipantsKey, trackAvailable])

  const orgnzOptions = useMemo(() => {
    const names = Array.from(new Set(allParticipants.map((p) => p.orgnzName).filter(Boolean)))
    return [{ value: '', label: '전체' }, ...names.map((name) => ({ value: name, label: name }))]
  }, [allParticipants])

  const filteredAllParticipants = useMemo(
    () =>
      filterParticipants(
        trackAvailable ? availableParticipants : allParticipants,
        allSearchName,
        allDepartment
      ),
    [trackAvailable, availableParticipants, allParticipants, allSearchName, allDepartment]
  )
  const filteredScheduleParticipants = useMemo(
    () => filterParticipants(scheduleParticipants, scheduleSearchName, scheduleDepartment),
    [scheduleParticipants, scheduleSearchName, scheduleDepartment]
  )

  /**
   * 좌측 DataGrid `disabledKeys` 로 전달할 비활성 키 집합 —
   * 우측에 등록된 행 ∪ 서버가 선택불가(`disabledYn`)로 내린 좌측 후보(`p.disabled`).
   * (이름은 소비처 호환 위해 유지 — 실질은 "체크박스 비활성 키")
   */
  const registeredKeys = useMemo(() => {
    const keys = new Set(scheduleParticipants.map((p) => participantRowKey(p)))
    const pool = trackAvailable ? availableParticipants : allParticipants
    pool.forEach((p) => {
      if (p.disabled) keys.add(participantRowKey(p))
    })
    return keys
  }, [scheduleParticipants, trackAvailable, availableParticipants, allParticipants])

  const handleAllSelectionChange = useCallback(
    (event: DataGridSelectionChangeEvent<ParticipantInfo>) => {
      const next = new Set(event.selectedRows.map((p) => participantRowKey(p)))
      setAllSelectedIds((prev) => (areSameSet(prev, next) ? prev : next))
    },
    []
  )

  const handleScheduleSelectionChange = useCallback(
    (event: DataGridSelectionChangeEvent<ParticipantInfo>) => {
      const next = new Set(event.selectedRows.map((p) => participantRowKey(p)))
      setScheduleSelectedIds((prev) => (areSameSet(prev, next) ? prev : next))
    },
    []
  )

  const handleAllHeaderSelectionChange = useCallback(
    (event: DataGridHeaderSelectionChangeEvent) => {
      // 이미 등록된(체크박스 disabled) 행은 전체 선택에서 제외 — 부모 selectedKeys 와
      // 그리드 내부 rowSelection(disabled 제외)이 어긋나 무한 진동하는 것을 막는다.
      setAllSelectedIds(
        event.checked
          ? new Set(
              filteredAllParticipants
                .filter((p) => !registeredKeys.has(participantRowKey(p)))
                .map((p) => participantRowKey(p))
            )
          : new Set()
      )
    },
    [filteredAllParticipants, registeredKeys]
  )

  const handleScheduleHeaderSelectionChange = useCallback(
    (event: DataGridHeaderSelectionChangeEvent) => {
      setScheduleSelectedIds(
        event.checked
          ? new Set(filteredScheduleParticipants.map((p) => participantRowKey(p)))
          : new Set()
      )
    },
    [filteredScheduleParticipants]
  )

  const handleMoveToSchedule = useCallback(() => {
    const selected = filteredAllParticipants.filter((p) => allSelectedIds.has(participantRowKey(p)))
    const existingCodes = new Set(scheduleParticipants.map((p) => p.userCode))
    const newOnes = selected
      .filter((p) => !existingCodes.has(p.userCode))
      .map((p) => (trackAvailable ? { ...p } : p))
    setScheduleParticipants((prev) => [...prev, ...newOnes])
    setAllSelectedIds(new Set())
  }, [filteredAllParticipants, allSelectedIds, scheduleParticipants, trackAvailable])

  const handleDeleteSelected = useCallback(() => {
    const removedKeySet = new Set(
      scheduleParticipants
        .filter((p) => scheduleSelectedIds.has(participantRowKey(p)))
        .map((p) => participantRowKey(p))
    )
    setScheduleParticipants((prev) => prev.filter((p) => !removedKeySet.has(participantRowKey(p))))
    setScheduleSelectedIds(new Set())
  }, [scheduleParticipants, scheduleSelectedIds])

  /** 선택·검색·조직 필터 초기화 (모달 닫힘 시 공통) */
  const resetSelectionsAndFilters = useCallback(() => {
    setAllSelectedIds(new Set())
    setScheduleSelectedIds(new Set())
    setAllSearchName('')
    setScheduleSearchName('')
    setAllDepartment('')
    setScheduleDepartment('')
  }, [])

  /** 좌·우 패널 데이터 초기화 (PersonnelManagementModal 닫힘 시 추가 적용) */
  const resetPanelData = useCallback(() => {
    setScheduleParticipants([])
    setAvailableParticipants([])
  }, [])

  return {
    scheduleParticipants,
    allSelectedIds,
    scheduleSelectedIds,
    allSearchName,
    setAllSearchName,
    scheduleSearchName,
    setScheduleSearchName,
    allDepartment,
    setAllDepartment,
    scheduleDepartment,
    setScheduleDepartment,
    orgnzOptions,
    filteredAllParticipants,
    filteredScheduleParticipants,
    handleAllSelectionChange,
    handleScheduleSelectionChange,
    handleAllHeaderSelectionChange,
    handleScheduleHeaderSelectionChange,
    registeredKeys,
    handleMoveToSchedule,
    handleDeleteSelected,
    resetSelectionsAndFilters,
    resetPanelData,
  }
}
