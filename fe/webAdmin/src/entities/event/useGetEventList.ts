import { type EventSearchRequest, getEventList } from '@repo/api/event'
import { keepPreviousData, useQuery } from '@tanstack/react-query'

export const EVENT_LIST_QUERY_KEY_BASE = ['event', 'list'] as const

/** 행사 선택 팝업 재오픈 시 불필요한 재요청 방지 — 검색 조건 변경 시 queryKey가 바뀌어 자동 refetch */
export const EVENT_LIST_QUERY_STALE_MS = 60_000 as const

/**
 * 행사 목록 조회 (행사 선택 팝업 등)
 * POST /event/getEventList
 *
 * clientNo는 queryKey에 포함 → 조직 전환 시 자동 refetch.
 * FSD: 호출 측(features)에서 useAuthStore로 clientNo를 가져와 전달.
 */
export const useGetEventList = (
  clientNo: number | undefined,
  params: EventSearchRequest,
  enabled = true
) => {
  return useQuery({
    /** 필터·검색 조건까지 포함 — pageNum/pageSize만으로는 행사 선택 팝업 검색이 캐시 충돌 남 */
    queryKey: [...EVENT_LIST_QUERY_KEY_BASE, clientNo, params],
    queryFn: () => getEventList(params),
    placeholderData: keepPreviousData,
    enabled: clientNo != null && enabled,
    staleTime: EVENT_LIST_QUERY_STALE_MS,
    refetchOnMount: true, // 전역 'always' 무시하고 stale 일 때만 — 팝업 재오픈 억제 의도 보존
  })
}
