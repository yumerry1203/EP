import type { EventRoomStayListDtoV1 } from '@repo/api/event-room'

import { formatDate } from '@/shared/lib/format'

export interface RoomScheduleDateRange {
  min: Date | undefined
  max: Date | undefined
}

/** YYYYMMDD 문자열은 사전식 정렬이 곧 날짜순이므로 문자열 비교로 더 늦은/이른 날짜를 고른다. */
const laterYmd = (a: string | null, b: string | null): string | null =>
  a && b ? (a > b ? a : b) : (a ?? b)
const earlierYmd = (a: string | null, b: string | null): string | null =>
  a && b ? (a < b ? a : b) : (a ?? b)

/**
 * 객실 배정 날짜 피커의 선택 가능 범위 [min, max].
 *
 * 숙박일(stay)은 "박" 단위라 행사 마지막 날(체크아웃)에는 stay가 없다. 범위를 행사기간으로만
 * 잡으면 마지막 날을 선택할 수 있으나 stay가 없어(targetEventRoomStayNo === null) 객실
 * 등록·불러오기가 막힌다. 그래서 실제 stay 목록과 행사기간의 **교집합**으로 제한한다:
 *  - min = max(첫 stayDate, 행사 startDate)
 *  - max = min(마지막 stayDate, 행사 endDate)
 *
 * 이렇게 하면 (1) 체크아웃 날(stay 없는 마지막 날)은 제외되고, (2) 행사기간을 줄였을 때 남는
 * 잔여(stale) stay(행사기간 밖 날짜)도 노출되지 않는다. stay 목록이 비면 행사기간으로 폴백한다.
 */
export const resolveRoomScheduleDateRange = (
  roomStayList: EventRoomStayListDtoV1[] | undefined,
  eventStartDate: string | null,
  eventEndDate: string | null,
): RoomScheduleDateRange => {
  const sortedStayDates = (roomStayList ?? [])
    .map((stay) => stay.stayDate)
    .filter((stayDate): stayDate is string => Boolean(stayDate))
    .sort()
  const firstStay = sortedStayDates[0] ?? null
  const lastStay = sortedStayDates[sortedStayDates.length - 1] ?? null

  const minYmd = laterYmd(firstStay, eventStartDate)
  const maxYmd = earlierYmd(lastStay, eventEndDate)

  return {
    min: minYmd ? formatDate.parseYYYYMMDD(minYmd) : undefined,
    max: maxYmd ? formatDate.parseYYYYMMDD(maxYmd) : undefined,
  }
}
