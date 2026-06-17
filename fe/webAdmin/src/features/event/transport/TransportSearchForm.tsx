import type { EventTransportScheduleSearchDto, TransportAssignmentStatus } from '@repo/api/event-transport'
import { useCodeList } from '@repo/common-code'
import { useCallback, useMemo } from 'react'

import { useEventSelectionStore } from '@/entities/event/store'
import { EventSearchForm } from '@/features/event/EventSearchForm'
import { SelectEvent } from '@/features/event/SelectEvent'
import { formatDate } from '@/shared/lib/format'

const TRANSPORT_KEYWORD_OPTIONS = [
  { value: 'SCHEDULE_NAME', label: '일정명' },
  { value: 'SCHEDULE_CODE', label: '일정코드' },
] as const

type TransportKeywordKey = 'SCHEDULE_NAME' | 'SCHEDULE_CODE'

interface TransportSearchFormProps {
  onSearch?: (params: TransportSearchParams) => void
}

export interface TransportSearchParams {
  /** 일정명 LIKE — `useTransportScheduleList`에서 `searchList[SCHEDULE_NAME]`로 변환 (2026-05 서버 통일) */
  searchKeyword?: string
  /** 일정코드 검색 — BaseVO.searchList 직접 전송 */
  searchList?: EventTransportScheduleSearchDto[]
  startDate?: string
  endDate?: string
  assignmentStatusList?: TransportAssignmentStatus[]
}

export const TransportSearchForm = ({ onSearch }: TransportSearchFormProps) => {
  const selectedEventCode = useEventSelectionStore((s) => s.selectedEventCode)
  const selectedStartDate = useEventSelectionStore((s) => s.selectedEventStartDate)
  const selectedEndDate = useEventSelectionStore((s) => s.selectedEventEndDate)

  const { list: assignmentStatusCodeList } = useCodeList('TRANSPORT_ASSIGNMENT_STATUS', true)
  const statusOptions = [
    { key: 'all' as const, label: '전체' },
    ...assignmentStatusCodeList.map((item) => ({
      key: item.value as TransportAssignmentStatus,
      label: item.label,
    })),
  ]

  /**
   * 행사 미선택: null → 날짜 초기화
   * 행사 선택, 날짜 미로드: undefined → 동기화 없음
   * 행사 선택, 날짜 로드 완료: Date 객체 쌍 → 자동 설정
   */
  const syncedPeriod = useMemo(() => {
    if (!selectedEventCode) return null
    if (!selectedStartDate || !selectedEndDate) return undefined
    return {
      startDate: formatDate.parseYYYYMMDD(selectedStartDate ?? undefined),
      endDate: formatDate.parseYYYYMMDD(selectedEndDate ?? undefined),
    }
  }, [selectedEventCode, selectedStartDate, selectedEndDate])

  const handleResetPeriod = useCallback(() => {
    const { selectedEventCode: code, selectedEventStartDate: start, selectedEventEndDate: end } =
      useEventSelectionStore.getState()
    if (!code || !start || !end) return { startDate: undefined, endDate: undefined }
    return {
      startDate: formatDate.parseYYYYMMDD(start),
      endDate: formatDate.parseYYYYMMDD(end),
    }
  }, [])

  return (
    <div className="space-y-[60px]">
      <SelectEvent />
      <EventSearchForm
        keywordPlaceholder="검색어를 입력해 주세요."
        keywordOptions={TRANSPORT_KEYWORD_OPTIONS}
        periodLabel="일정 기간"
        statusLabel="배정 상태"
        statusOptions={statusOptions}
        syncedPeriod={syncedPeriod}
        resetPeriod={handleResetPeriod}
        restrictPeriodPickersToTodayOrFuture={false}
        onSearch={({ keywordSelect, keyword, startDate, endDate, checkedStatus }) => {
          const k = keyword.trim() || undefined
          const statuses = checkedStatus.filter((s) => s !== 'all') as TransportAssignmentStatus[]
          const params: TransportSearchParams = {
            startDate: formatDate.toYYYYMMDD(startDate) || undefined,
            endDate: formatDate.toYYYYMMDD(endDate) || undefined,
            assignmentStatusList: statuses.length > 0 ? statuses : undefined,
          }

          if (k) {
            const key = (keywordSelect || 'SCHEDULE_NAME') as TransportKeywordKey
            if (key === 'SCHEDULE_NAME') {
              params.searchKeyword = k
            } else {
              params.searchList = [{ searchKey: 'SCHEDULE_CODE', searchValue: k }]
            }
          }

          onSearch?.(params)
        }}
        onReset={() => onSearch?.({})}
      />
    </div>
  )
}

TransportSearchForm.displayName = 'TransportSearchForm'
