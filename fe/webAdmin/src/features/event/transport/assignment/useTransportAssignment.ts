import { getEventTransportAssignmentList } from '@repo/api/event-transport'
import { useQuery } from '@tanstack/react-query'

import { useEventSelectionStore } from '@/entities/event/store'

import { TRANSPORT_ASSIGNMENT_QUERY_KEY } from '../queryKeys'

/**
 * 배정 팝업 데이터 조회.
 * UI는 단일 검색 입력(searchKeyword)을 사용하지만, 서버는 `searchList[NICKNAME]`(PII hash equals)로 변환해 전송.
 */
export const useTransportAssignmentList = (
  eventScheduleNo: number | undefined,
  eventTransportNo: number | undefined,
  filters: { searchKeyword?: string; orgnzNo?: number; unassignedOnly?: boolean } = {}
) => {
  const eventCode = useEventSelectionStore((s) => s.selectedEventCode)

  return useQuery({
    queryKey: [
      ...TRANSPORT_ASSIGNMENT_QUERY_KEY,
      eventCode,
      eventScheduleNo,
      eventTransportNo,
      filters,
    ],
    queryFn: () => {
      const { searchKeyword, ...rest } = filters
      const trimmed = searchKeyword?.trim()
      const searchList = trimmed
        ? [{ searchKey: 'NICKNAME' as const, searchValue: trimmed, searchType: 'E' as const }]
        : undefined
      return getEventTransportAssignmentList({
        eventCode: eventCode!,
        eventScheduleNo: eventScheduleNo!,
        eventTransportNo: eventTransportNo!,
        ...(searchList ? { searchList } : {}),
        ...rest,
      })
    },
    enabled: !!eventCode && !!eventScheduleNo && !!eventTransportNo,
  })
}

