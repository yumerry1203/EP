import type { EventDetailItem } from '@repo/api/event'

import { useEventSelectionStore } from '@/entities/event/store'

import type { EventRouteSearch } from './eventRouteSearch'
import { EVENT_DETAIL_PENDING_TITLE } from './eventSelectionConstants'

/**
 * URL search + (선택) 행사 상세 → `useEventSelectionStore` 반영.
 *
 * - `useEventSelectionFromSearch` 훅의 effect 본문과 동일한 규약(단위 테스트·이중 React 회피용 추출).
 * - `detail?.eventCode === search.eventCode` 일 때만 상세로 덮어쓴다.
 */
export const applyEventSelectionFromSearchState = (
  search: EventRouteSearch,
  detail: EventDetailItem | undefined
): void => {
  const { eventCode, eventNo, startDate, endDate } = search
  if (!eventCode) {
    useEventSelectionStore.getState().reset()
    return
  }

  if (detail?.eventCode === eventCode) {
    useEventSelectionStore
      .getState()
      .setSelectedEvent(
        eventCode,
        detail.eventTitle,
        eventNo ?? null,
        startDate ?? detail.startDate ?? null,
        endDate ?? detail.endDate ?? null,
        detail.clientNo ?? null
      )
    return
  }

  useEventSelectionStore
    .getState()
    .setSelectedEvent(
      eventCode,
      EVENT_DETAIL_PENDING_TITLE,
      eventNo ?? null,
      startDate ?? null,
      endDate ?? null
    )
}
