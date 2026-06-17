import { useEffect } from 'react'

import { useGetEventDetail } from '@/entities/event/useGetEventDetail'

import type { EventRouteSearch } from './eventRouteSearch'
import { applyEventSelectionFromSearchState } from './eventSelectionHydration'

/**
 * URL search → useEventSelectionStore 단방향 hydrate.
 *
 * 규약·분기는 `applyEventSelectionFromSearchState`가 정본(단위 테스트 동일).
 *
 * 호출 위치: 4개 event 라우트 페이지 컴포넌트 본문 (useFreshOnRouteEnter 호출 직후).
 */
export const useEventSelectionFromSearch = (search: EventRouteSearch): void => {
  const { eventCode, eventNo, startDate, endDate } = search
  const { data: detail } = useGetEventDetail(eventCode)

  useEffect(() => {
    applyEventSelectionFromSearchState(
      { eventCode, eventNo, startDate, endDate },
      detail,
    )
  }, [detail, endDate, eventCode, eventNo, startDate])
}
