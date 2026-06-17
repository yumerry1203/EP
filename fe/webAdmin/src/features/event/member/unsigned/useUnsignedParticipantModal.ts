import type {
  EventRole,
  EventUnsignedParticipantSearchListItemV1,
  EventUnsignedParticipantSearchRequestV1,
  ParticipationStatusCode,
} from '@repo/api/event-participant'
import { useCodeList } from '@repo/common-code'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { useOrgnzTree } from '@/entities/company/orgnz/useOrgnzTree'
import { useGetEventUnsignedParticipantList } from '@/entities/event/member/useGetEventUnsignedParticipantList'
import { toggleAllExclusiveByKey } from '@/features/event/member/memberToggle.utils'
import { useEventScopedClientNo } from '@/features/event/useEventScopedClientNo'

import type { SearchField } from './constants'
import { useDownloadUnsignedParticipantExcel } from './useDownloadUnsignedParticipantExcel'

// ── 상수 ────────────────────────────────────────────────────────────────────────

const UNSIGNED_MODAL_DEFAULT_PAGE_SIZE = 30

const SEARCH_TYPE_MAP: Record<SearchField, 'E' | 'L'> = {
  NICKNAME: 'E',
  USER_CODE: 'L',
  MOBILE_NO: 'L',
  EMAIL: 'E',
}

// ── 타입 ────────────────────────────────────────────────────────────────────────

type FilterDraft = {
  searchField: SearchField
  keyword: string
  participationStatus: string[]
  eventRole: string[]
  orgnz: string[]
  officePosition: string[]
  officeDuty: string[]
}

const DEFAULT_FILTER: FilterDraft = {
  searchField: 'NICKNAME',
  keyword: '',
  participationStatus: [],
  eventRole: [],
  orgnz: [],
  officePosition: [],
  officeDuty: [],
}

const buildUnsignedParticipantSearchRequest = (
  eventCode: string,
  applied: FilterDraft,
  searchList: EventUnsignedParticipantSearchListItemV1[] | undefined,
  pageNum: number,
  pageSize: number
): EventUnsignedParticipantSearchRequestV1 => {
  const participationStatusList = applied.participationStatus.filter(
    (v) => v !== 'all'
  ) as ParticipationStatusCode[]
  const eventRoleList = applied.eventRole.filter((v) => v !== 'all') as EventRole[]
  const orgnzNoList = applied.orgnz.map(Number).filter(Boolean)
  const officePositionList = applied.officePosition.filter((v) => v !== 'all')
  const officeDutyList = applied.officeDuty.filter((v) => v !== 'all')
  return {
    eventCode,
    ...(participationStatusList.length > 0 ? { participationStatusList } : {}),
    ...(eventRoleList.length > 0 ? { eventRoleList } : {}),
    ...(orgnzNoList.length > 0 ? { orgnzNoList } : {}),
    ...(officePositionList.length > 0 ? { officePositionList } : {}),
    ...(officeDutyList.length > 0 ? { officeDutyList } : {}),
    ...(searchList ? { searchList } : {}),
    pageNum,
    pageSize,
  }
}

// ── 훅 ────────────────────────────────────────────────────────────────────────

export const useUnsignedParticipantModal = (eventCode: string | null, open: boolean) => {
  // 공통코드
  const { map: participationLabelMap, list: participationStatusRaw } =
    useCodeList('PARTICIPATION_STATUS')
  const { list: eventRoleItems } = useCodeList('EVENT_ROLE', true)
  const { list: officePositionItems } = useCodeList('OFFICE_POSITION')
  const { list: officeDutyItems } = useCodeList('OFFICE_DUTY')

  const participationStatusOptions = useMemo(
    () => [
      { value: 'all', label: '전체' },
      ...participationStatusRaw.filter((o) => o.value !== 'L'),
    ],
    [participationStatusRaw]
  )
  const officePositionOptions = useMemo(
    () => [{ value: 'all', label: '전체' }, ...officePositionItems],
    [officePositionItems]
  )
  const officeDutyOptions = useMemo(
    () => [{ value: 'all', label: '전체' }, ...officeDutyItems],
    [officeDutyItems]
  )
  const eventRoleCodeIds = useMemo(() => eventRoleItems.map((o) => o.value), [eventRoleItems])
  const eventRoleCheckOptions = useMemo(
    () => [{ value: 'all', label: '전체' }, ...eventRoleItems],
    [eventRoleItems]
  )

  // 조직 트리 — 선택된 행사 회사로 스코핑 (OWNER만 cross-client)
  const orgnzScopeClientNo = useEventScopedClientNo()
  const { treeData: orgnzTreeData } = useOrgnzTree(orgnzScopeClientNo)

  // 필터 상태
  const [draft, setDraft] = useState<FilterDraft>(DEFAULT_FILTER)
  const [applied, setApplied] = useState<FilterDraft>(DEFAULT_FILTER)

  // 페이지네이션
  const [pageNum, setPageNum] = useState(1)
  const [pageSize, setPageSize] = useState(UNSIGNED_MODAL_DEFAULT_PAGE_SIZE)

  useEffect(() => {
    if (!open) {
      setDraft(DEFAULT_FILTER)
      setApplied(DEFAULT_FILTER)
      setPageNum(1)
      setPageSize(UNSIGNED_MODAL_DEFAULT_PAGE_SIZE)
    }
  }, [open])

  // API params
  const searchList = useMemo((): EventUnsignedParticipantSearchListItemV1[] | undefined => {
    const q = applied.keyword.trim()
    if (!q) return undefined
    return [
      {
        searchKey: applied.searchField,
        searchValue: q,
        searchType: SEARCH_TYPE_MAP[applied.searchField],
      },
    ]
  }, [applied.keyword, applied.searchField])

  const queryParams = useMemo((): EventUnsignedParticipantSearchRequestV1 | null => {
    if (!eventCode) return null
    return buildUnsignedParticipantSearchRequest(eventCode, applied, searchList, pageNum, pageSize)
  }, [applied, searchList, eventCode, pageNum, pageSize])

  const { data, isFetching } = useGetEventUnsignedParticipantList(
    queryParams,
    open && eventCode != null
  )
  const list = data?.list ?? []
  const totalCount = data?.totalCount ?? 0

  // 다운로드
  const { mutate: downloadExcel, isPending: isDownloading } = useDownloadUnsignedParticipantExcel()

  const handleDownload = useCallback(() => {
    if (!queryParams) return
    const { pageNum: _p, pageSize: _ps, ...downloadParams } = queryParams
    // targetClientNo 미전송 — 서버가 eventCode 로 회사를 자동 매칭 (백엔드 확인 2026-06-12)
    downloadExcel(downloadParams)
  }, [queryParams, downloadExcel])

  // 핸들러
  const handleSearch = useCallback(() => {
    setApplied({ ...draft })
    setPageNum(1)
  }, [draft])

  const handleReset = useCallback(() => {
    setDraft(DEFAULT_FILTER)
    setApplied(DEFAULT_FILTER)
    setPageNum(1)
  }, [])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') handleSearch()
    },
    [handleSearch]
  )

  const handlePageSizeChange = useCallback((v: string) => {
    setPageSize(Number(v))
    setPageNum(1)
  }, [])

  const handleParticipationStatusChange = useCallback(
    (key: string, checked: boolean) => {
      setDraft((prev) => ({
        ...prev,
        participationStatus: toggleAllExclusiveByKey(
          prev.participationStatus,
          key,
          checked,
          participationStatusOptions.filter((o) => o.value !== 'all').map((o) => o.value)
        ),
      }))
    },
    [participationStatusOptions]
  )

  const handleEventRoleChange = useCallback(
    (key: string, checked: boolean) => {
      setDraft((prev) => ({
        ...prev,
        eventRole: toggleAllExclusiveByKey(prev.eventRole, key, checked, eventRoleCodeIds),
      }))
    },
    [eventRoleCodeIds]
  )

  const handleOfficePositionChange = useCallback(
    (next: string[]) => {
      setDraft((prev) => {
        const allValues = officePositionItems.map((o) => o.value)
        const added = next.find((v) => !prev.officePosition.includes(v))
        const removed = prev.officePosition.find((v) => !next.includes(v))
        const key = added ?? removed ?? ''
        if (!key) return prev
        return {
          ...prev,
          officePosition: toggleAllExclusiveByKey(
            prev.officePosition,
            key,
            added !== undefined,
            allValues
          ),
        }
      })
    },
    [officePositionItems]
  )

  const handleOfficeDutyChange = useCallback(
    (next: string[]) => {
      setDraft((prev) => {
        const allValues = officeDutyItems.map((o) => o.value)
        const added = next.find((v) => !prev.officeDuty.includes(v))
        const removed = prev.officeDuty.find((v) => !next.includes(v))
        const key = added ?? removed ?? ''
        if (!key) return prev
        return {
          ...prev,
          officeDuty: toggleAllExclusiveByKey(prev.officeDuty, key, added !== undefined, allValues),
        }
      })
    },
    [officeDutyItems]
  )

  return {
    // 그리드 데이터
    list,
    totalCount,
    isFetching,
    // 컬럼 생성용
    participationLabelMap,
    // 필터 UI 옵션
    participationStatusOptions,
    eventRoleCheckOptions,
    officePositionOptions,
    officeDutyOptions,
    orgnzTreeData,
    // 필터 draft 상태
    draft,
    setDraft,
    // 페이지네이션
    pageNum,
    setPageNum,
    pageSize,
    // 다운로드
    isDownloading,
    handleDownload,
    // 핸들러
    handleSearch,
    handleReset,
    handleKeyDown,
    handlePageSizeChange,
    handleParticipationStatusChange,
    handleEventRoleChange,
    handleOfficePositionChange,
    handleOfficeDutyChange,
  }
}
