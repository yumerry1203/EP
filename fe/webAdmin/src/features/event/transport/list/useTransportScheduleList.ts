import { getEventTransportScheduleList } from '@repo/api/event-transport'
import { useQuery } from '@tanstack/react-query'

import { useEventSelectionStore } from '@/entities/event/store'

import {
  TRANSPORT_SCHEDULE_LIST_EMPTY_FILTERS,
  TRANSPORT_SCHEDULE_LIST_QUERY_KEY,
} from '../queryKeys'
import type { TransportSearchParams } from '../TransportSearchForm'

/**
 * 교통수단 일정 목록 조회.
 * UI 필터(`TransportSearchParams.searchKeyword`)는 호출 시 `searchList[SCHEDULE_NAME]`로 변환해 전송 (2026-05 서버 통일).
 */
export const useTransportScheduleList = (
  filters: TransportSearchParams = TRANSPORT_SCHEDULE_LIST_EMPTY_FILTERS,
  searchSeq = 0,
  /** false면 query 비활성 (재사용 목록 폼 등에서 교통유형 선택 전 게이트) */
  fetchEnabled = true
) => {
  const eventCode = useEventSelectionStore((s) => s.selectedEventCode)

  return useQuery({
    queryKey: [...TRANSPORT_SCHEDULE_LIST_QUERY_KEY, eventCode, filters, searchSeq],
    queryFn: () => {
      const { searchKeyword, ...rest } = filters
      const trimmed = searchKeyword?.trim()
      const searchList = trimmed
        ? [{ searchKey: 'SCHEDULE_NAME' as const, searchValue: trimmed }]
        : undefined
      return getEventTransportScheduleList({
        eventCode: eventCode!,
        ...(searchList ? { searchList } : {}),
        ...rest,
      })
    },
    enabled: !!eventCode && fetchEnabled,
    /**
     * 그리드 + 행마다 교통수단 폼 모달이 동일 queryKey 로 구독한다.
     * 전역 staleTime:0 일 때 후속 observer 마운트·StrictMode 리마운트가 곧바로 재조회를 유발할 수 있다.
     * mutate 후 갱신은 invalidateQueries 로 처리한다.
     */
    refetchOnMount: false,
  })
}
