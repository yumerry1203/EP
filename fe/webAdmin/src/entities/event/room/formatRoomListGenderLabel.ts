import type { EventRoomListGenderCode } from "@repo/api/event-room"

/**
 * getEventRoomList / 배정 목록 응답의 `gender`(GENDER 공통코드 M/F/X/N)를 UI 라벨로 변환.
 *
 * NOTE: GENDER 공통코드(M/F/X/N) 라벨을 하드코딩한다.
 *   - entities 레이어이므로 `useCodeList('GENDER')` (훅) 사용 불가.
 *   - 서버 GENDER 코드명이 변경되면 이 파일도 동기화 필요.
 *   - 만약 동적 라벨이 필요해지면 UI 레이어에서 `useCodeList('GENDER')` 의 map 을 props 로 주입받는 방식으로 전환.
 */
export const formatRoomListGenderLabel = (value: EventRoomListGenderCode ): string => {
  if (value === 'M') return '남성'
  if (value === 'F') return '여성'
  if (value === 'X') return '혼합'
  if (value === 'N') return '미배정'
  return ''
}
