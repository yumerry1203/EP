import { getUserContext, type UserContextResponse } from '@repo/api/auth'

import { isMockAuthEnabled, mockUserContextResponse } from './mockAuth'

/**
 * POST /session/getUserContext — webAdmin 단일 진입점.
 * VITE_MOCK_AUTH=true 이면 @repo/api 호출 없이 mock 반환.
 */
export const fetchUserContext = (): Promise<UserContextResponse> =>
  isMockAuthEnabled() ? Promise.resolve(mockUserContextResponse) : getUserContext()
