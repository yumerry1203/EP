/**
 * 행사 상세 부가 데이터 (단체복·옵션일정 요약·객실) — 조회 전용, 행사 상세 페이지 전용.
 *
 * @todo getEvent 확장 배포 후 연동.
 * 행사 상세 데이터는 **getEvent 단일 응답(참가자 self 접근)** 으로 통합 예정이다. 그래서
 * 기존의 getToday(per-date fanout)·운영자 전용 API(`getEventParticipantList`·`getEventUniformSetting`
 * = `EVENT_PARTICIPANT_VIEW`/`EVENT_UNIFORM_MANAGE`, 참가자 권한 밖) 집계 호출을 제거하고
 * 빈 값을 반환한다. getEvent 응답에 일정·옵션·단체복·객실이 추가되면 여기서 매핑한다.
 */

import type { EventOptionScheduleSetListItem } from '@repo/api/schedule'

import type { Option, RoomInfo } from '@/entities/event/types'

const EMPTY_ROOM: RoomInfo = {
  propertyName: undefined,
  type: '미배정',
  num: '-',
  mate: [],
  stayScheduleLabel: undefined,
}

// 안정 참조(매 렌더 동일) — 소비처(EventDetailPage)가 이 배열을 useEffect 의존성으로 쓰므로
// 새 배열 리터럴을 반환하면 effect→setState→리렌더 무한루프가 발생한다. 반드시 모듈 상수.
const EMPTY_OPTIONS: Option[] = []
const EMPTY_OPTION_SETS: EventOptionScheduleSetListItem[] = []

interface UseEventExtrasOptions {
  /** lazy 모드 — getEvent 통합 전 임시. 현재는 미사용(빈 값 반환). */
  lazy?: boolean
}

/**
 * 행사 상세 부가 데이터 (단체복·옵션일정 요약·객실).
 * getEvent 확장 전까지 빈 값 — 위 @todo 참고.
 */
export const useEventExtras = (
  _eventCode: string | undefined,
  _eventNo: number | undefined,
  _userClientNo: number | undefined,
  _userCode: string | undefined,
  _options: UseEventExtrasOptions = {}
) => {
  return {
    uniformRows: EMPTY_OPTIONS,
    scheduleRows: EMPTY_OPTIONS,
    optionSets: EMPTY_OPTION_SETS,
    roomInfo: EMPTY_ROOM,
    hasRoomAssignment: false,
    isLoadingExtras: false,
  }
}
