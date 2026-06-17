/**
 * user 도메인 공유 query options
 *
 * features 간 cross-import 방지를 위해 entities 레이어에 위치한다.
 * features/myinfo, features/events, features/today 등 다수 feature 가 공통으로 사용.
 */

import { getUserContext } from '@repo/api/auth'

export const USER_CONTEXT_QUERY_KEY = ['user', 'context'] as const

export const userContextQueryOptions = {
  queryKey: USER_CONTEXT_QUERY_KEY,
  queryFn: () => getUserContext(),
  staleTime: 1000 * 60 * 5,
}

