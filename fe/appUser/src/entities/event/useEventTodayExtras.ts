import { getToday } from '@repo/api/today'
import { useQuery } from '@tanstack/react-query'

import { todayByDateQueryKey } from '@/entities/event/queryKeys'
import { mapTodayAssignedRoom, mapTodayUniformInfo } from '@/entities/event/todayExtrasMapper'

/**
 * 행사일정상세(EventScheduleDetailPage)용 퀵메뉴 부가 데이터 — getToday 단일 소스 (조회 전용).
 *
 * 단체복(이벤트 레벨)·객실(선택 날짜 그룹)을 getToday 에서 도출한다.
 * 단체복 변경 mutation 은 features 소유 (features/events/schedule/useUpdateScheduleUniform).
 * features/today/useGetToday 와 동일한 `todayByDateQueryKey` 를 써 캐시를 공유한다.
 */
export const useEventTodayExtras = (eventCode: string | undefined, selectedYmd: string) => {
  const timestamp = `${selectedYmd}1200`
  const { data, isFetching } = useQuery({
    queryKey: todayByDateQueryKey(timestamp, eventCode ?? ''),
    queryFn: () => getToday({ timestamp, eventCode }),
    enabled: !!eventCode && selectedYmd.length === 8,
    staleTime: 1000 * 60 * 5,
  })

  const uniformRows = mapTodayUniformInfo(data?.eventDetail?.uniformInfo)

  // scheduleDateGroup 은 단일 객체 — timestamp 기준 날짜 그룹 (서버 정본: 배열→단일)
  const scheduleDateGroup = data?.eventDetail?.scheduleDateGroup
  // 선택 날짜와 일치하는 그룹만 사용 — 날짜 불일치 시 미배정(다른 날짜 객실로 fallback 금지)
  const selectedGroup = scheduleDateGroup?.eventDate === selectedYmd ? scheduleDateGroup : undefined
  const { roomInfo, hasRoomAssignment } = mapTodayAssignedRoom(selectedGroup?.assignedRoom)

  return { uniformRows, roomInfo, hasRoomAssignment, isFetching }
}
