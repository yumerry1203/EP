import { z } from 'zod'

/**
 * 행사 도메인 4개 라우트(`/event/{member,schedule,room,transport}/list`) 의 search param.
 * `eventCode` 가 진실(source of truth) — store 는 이 값에서 hydrate.
 *
 * 4개 필드 모두 optional:
 *  - `eventCode`: SelectEvent 팝업 또는 그리드 액션이 navigate 시 set
 *  - `eventNo`: 교통·객실 등 PK 의존 API · `POST /event/getEvent` 바디 보완(없으면 목록 조회로 해석)
 *  - `startDate`/`endDate`: room 도메인 의존 필드 (detail 에서도 fallback 가능)
 *
 * 사이드바 직접 진입 시 모두 undefined → "행사를 선택해주세요" 상태.
 *
 * Store hydrate: `useEventSelectionFromSearch` — URL이 바뀌면 `getEvent` 전에도 `eventCode` 등을 즉시 반영한다(`eventSelectionConstants` 임시 제목).
 */
export const eventRouteSearchSchema = z.object({
  eventCode: z.string().optional(),
  eventNo: z.coerce.number().optional(),
  // YYYYMMDD 는 URL 재파싱(F5·직접 진입) 시 TanStack Router 가 number 로 읽는다 — coerce 로 string 복원 (SearchParamError 크래시 방어)
  startDate: z.coerce.string().optional(),
  endDate: z.coerce.string().optional(),
})

export type EventRouteSearch = z.infer<typeof eventRouteSearchSchema>
