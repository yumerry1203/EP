import { getEventList, type EventListResponse, type EventSearchRequest } from '@repo/api/event'

import { isMockAuthEnabled } from './mockAuth'
import { getMockEventListPage } from '@/shared/mock'

/**
 * POST /event/getEventList — webAdmin 단일 진입점.
 * VITE_MOCK_AUTH=true 이면 @repo/api 호출 없이 mock 반환.
 */
export const fetchEventList = (params: EventSearchRequest = {}): Promise<EventListResponse> => {
  if (isMockAuthEnabled()) {
    return Promise.resolve(
      getMockEventListPage(params.pageNum ?? 1, params.pageSize ?? 20)
    )
  }
  return getEventList(params)
}
