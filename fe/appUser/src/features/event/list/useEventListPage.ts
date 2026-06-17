import type { EventListResponse } from '@repo/api/event'
import { getEventList } from '@repo/api/event'
import type { ParticipationStatusCode } from '@repo/api/event-participant'
import { useCodeList } from '@repo/common-code'
import { useInfiniteQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

import { mapEventListItemToEvent } from '@/entities/event/eventMapper'
import { eventsInfiniteQueryKey } from '@/entities/event/queryKeys'
import type { Event } from '@/features/event/types'
import { useRefetchOnRefocus } from '@/shared/hooks/useRefetchOnRefocus'

const PAGE_SIZE = 20

/** 행사 목록 탭 value — `EventListPage` TabsTrigger 와 동일 */
export type EventListTabValue = 'started' | 'inProgress' | 'end'

const flattenToEvents = (data: { pages: EventListResponse[] } | undefined): Event[] =>
  data?.pages.flatMap((page) => (page.list ?? []).map(mapEventListItemToEvent)) ?? []

const useEventsInfiniteTab = (
  progressStatusList: string[],
  queryKey: string,
  enabled: boolean,
  myParticipationStatusList: ParticipationStatusCode[]
): {
  events: Event[]
  fetchNextPage: () => void
  hasNextPage: boolean
  isFetchingNextPage: boolean
  isPending: boolean
} => {
  const query = useInfiniteQuery({
    // 참가상태 코드가 캐시 식별자에 포함돼, 공통코드 로드/변경 시 새 필터로 refetch.
    queryKey: [...eventsInfiniteQueryKey(queryKey), myParticipationStatusList.join(',')],
    initialPageParam: 1,
    queryFn: async ({ pageParam }: { pageParam: number }) =>
      getEventList({
        pageNum: pageParam,
        pageSize: PAGE_SIZE,
        // 내가 초대받은(참가자로 등록된) 행사만 조회 — 참가상태 필터.
        // 하드코딩 금지: PARTICIPATION_STATUS 공통코드에서 codeId 추출(useEventListPage)해 주입하므로,
        // 공통코드가 바뀌어도 자동 반영된다. (서버 EventSearchRequestV1.myParticipationStatusList)
        // 미지정/빈 배열이면 조회 가능한 전체 행사가 나오므로, 초대 행사 한정을 위해 전체 코드를 명시한다.
        myParticipationStatusList,
        progressStatusList,
      }),
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, p) => sum + (p.list ?? []).length, 0)
      const total = lastPage.totalCount
      if (loaded >= total) return undefined
      const list = lastPage.list ?? []
      if (list.length === 0) return undefined
      if (list.length < PAGE_SIZE) return undefined
      return allPages.length + 1
    },
    staleTime: 1000 * 60 * 5,
    enabled,
  })
  /**
   * 행사 탭 재진입 시마다 활성 탭의 getEventList 를 최신으로 refetch.
   * 무한 스크롤은 React Query 내부적으로 첫 페이지부터 다시 받아 갱신한다.
   * 첫 포커스는 useInfiniteQuery 초기 fetch 와 중복 방지로 스킵.
   */
  const refetch = query.refetch
  useRefetchOnRefocus([refetch], enabled)

  const events = useMemo(() => flattenToEvents(query.data), [query.data])

  return {
    events,
    fetchNextPage: query.fetchNextPage,
    hasNextPage: query.hasNextPage ?? false,
    isFetchingNextPage: query.isFetchingNextPage,
    isPending: query.isPending,
  }
}

/**
 * 행사 목록 페이지 — 탭별 서버 필터 + 무한 스크롤
 *
 * 각 탭은 `progressStatusList`로 구분해 페이징한다. (P / IP / C·X)
 *
 * `activeTab`이 아닌 탭은 `enabled: false`로 두어, 화면 진입 시 API 3중 호출을 막는다.
 */
export const useEventListPage = (activeTab: EventListTabValue) => {
  // 참가상태 필터는 PARTICIPATION_STATUS 공통코드의 codeId 전체에서 도출 (하드코딩 금지).
  // 기획상 대기·참가·불참·나중답변 모두 노출 대상이며, 공통코드 변경 시 자동 반영된다.
  const { list: participationCodeList } = useCodeList('PARTICIPATION_STATUS')
  const myParticipationStatusList = useMemo(
    () => participationCodeList.map((c) => c.value as ParticipationStatusCode),
    [participationCodeList]
  )

  const started = useEventsInfiniteTab(
    ['P'],
    'prep',
    activeTab === 'started',
    myParticipationStatusList
  )
  const inProgress = useEventsInfiniteTab(
    ['IP'],
    'progress',
    activeTab === 'inProgress',
    myParticipationStatusList
  )
  const ended = useEventsInfiniteTab(
    ['C', 'X'],
    'ended',
    activeTab === 'end',
    myParticipationStatusList
  )

  return {
    preparedEvents: started.events,
    inProgressEvents: inProgress.events,
    endedEvents: ended.events,
    isLoadingPrepared: started.isPending,
    isLoadingInProgress: inProgress.isPending,
    isLoadingEnded: ended.isPending,
    fetchNextPrepared: started.fetchNextPage,
    hasNextPrepared: started.hasNextPage,
    isFetchingNextPrepared: started.isFetchingNextPage,
    fetchNextInProgress: inProgress.fetchNextPage,
    hasNextInProgress: inProgress.hasNextPage,
    isFetchingNextInProgress: inProgress.isFetchingNextPage,
    fetchNextEnded: ended.fetchNextPage,
    hasNextEnded: ended.hasNextPage,
    isFetchingNextEnded: ended.isFetchingNextPage,
  }
}
