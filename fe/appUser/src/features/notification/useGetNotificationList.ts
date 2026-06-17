import { getNotificationList, type NotificationListData } from '@repo/api/notification'
import { useQuery } from '@tanstack/react-query'

import { useRefetchOnRefocus } from '@/shared/hooks/useRefetchOnRefocus'

import { mapNotificationDtoToNotiItem } from './notiMapper'
import { NOTI_LIST_QUERY_KEY } from './queryKeys'

const selectNotiData = (data: NotificationListData) => ({
  list: data.list.map(mapNotificationDtoToNotiItem),
  overLimit: data.overLimitYn === 'Y',
  unreadCountCurrentClient: data.unreadCountCurrentClient,
  unreadCountOtherClient: data.unreadCountOtherClient,
})

/**
 * 알림 목록 조회
 *
 * 서버 정책: 최근 30일 · 현재 디바이스 기준 최대 99건
 * 응답: `{ list, overLimit, unreadCountCurrentClient, unreadCountOtherClient }`
 *
 * staleTime 1분 — 화면 진입·앱 포그라운드 복귀 시 자연 refetch.
 * `useFocusEffect` 는 실제 API 연동 이후에도 최신 목록 유지를 위해 유지한다.
 */
export const useGetNotificationList = () => {
  const query = useQuery({
    queryKey: NOTI_LIST_QUERY_KEY,
    queryFn: getNotificationList,
    select: selectNotiData,
  })

  /**
   * 알림 Bottom Tab 재진입 시 알림 목록 refetch.
   * 첫 포커스는 useQuery 초기 fetch 와 중복 방지로 스킵.
   */
  useRefetchOnRefocus([query.refetch])

  return query
}
