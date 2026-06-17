import { getMyClientEventSummaryList, getMyInfo } from '@repo/api/mypage'

import {
  MYINFO_DETAIL_QUERY_KEY,
  MYINFO_EVENT_SUMMARY_QUERY_KEY,
} from './queryKeys'

/**
 * 내 정보(getMyInfo) 공통 쿼리 옵션 — useUserProfile, useOrgList* 등에서 공유.
 * queryKey 가 동일하므로 어디서 소비해도 캐시 1개를 공유한다.
 */
export const myInfoQueryOptions = {
  queryKey: MYINFO_DETAIL_QUERY_KEY,
  queryFn: () => getMyInfo(),
  staleTime: 1000 * 60 * 5,
}

/**
 * 내 회사별 행사 카운트(getMyClientEventSummaryList) 공통 쿼리 옵션 — useMyInfo 등에서 사용.
 */
export const eventSummaryQueryOptions = {
  queryKey: MYINFO_EVENT_SUMMARY_QUERY_KEY,
  queryFn: () => getMyClientEventSummaryList(),
  staleTime: 1000 * 60 * 5,
}
