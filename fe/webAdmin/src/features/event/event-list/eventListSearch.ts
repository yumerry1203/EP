import type { EventSearchRequest } from '@repo/api/event'

import type { EventStatusFilterKey } from '@/entities/event/eventStatusFilter'
import { DEFAULT_PAGE_SIZE } from '@/shared/constants/pagination'
import { formatDate, getLocalCalendarYearRange } from '@/shared/lib/format'

export type EventSearchKeywordKey = 'EVENT_CODE' | 'EVENT_TITLE'

export const EVENT_KEYWORD_OPTIONS = [
  { value: 'EVENT_CODE' as EventSearchKeywordKey, label: '행사코드' },
  { value: 'EVENT_TITLE' as EventSearchKeywordKey, label: '행사명' },
] as const

// 검색값은 top-level 필드가 아니라 searchList로 전송 (server-docs getEventList 정본 경로).
// EVENT_CODE=정확일치(E), EVENT_TITLE=부분일치(L) — event.ts EventSearchRequest 주석 기준.
const keywordToSearchList = (
  keywordSelect: EventSearchKeywordKey,
  keyword: string,
): Pick<EventSearchRequest, 'searchList'> => {
  const k = keyword.trim()
  if (!k) return {}
  return {
    searchList: [
      keywordSelect === 'EVENT_CODE'
        ? { searchKey: 'EVENT_CODE', searchValue: k, searchType: 'E' }
        : { searchKey: 'EVENT_TITLE', searchValue: k, searchType: 'L' },
    ],
  }
}

/**
 * 전체 행사 조회 폼 → POST /event/getEventList body
 */
export const buildEventSearchRequest = (input: {
  keywordSelect: EventSearchKeywordKey
  keyword: string
  startDate?: Date
  endDate?: Date
  checkedStatus: EventStatusFilterKey[]
}): EventSearchRequest => {
  const req: EventSearchRequest = {
    pageNum: 1,
    pageSize: DEFAULT_PAGE_SIZE,
  }

  Object.assign(req, keywordToSearchList(input.keywordSelect, input.keyword))

  const start = input.startDate
  const end = input.endDate
  if (start) {
    const ymd = formatDate.toYYYYMMDD(start)
    if (ymd) req.searchStartDate = ymd
  }
  if (end) {
    const ymd = formatDate.toYYYYMMDD(end)
    if (ymd) req.searchEndDate = ymd
  }

  const specifics = input.checkedStatus.filter((x): x is Exclude<EventStatusFilterKey, 'all'> => x !== 'all')
  if (specifics.length > 0) {
    req.progressStatusList = specifics
  }

  return req
}

/** 접속 연도 전체 구간 스냅샷 한 번 계산 후, 최초 API 요청·폼 초기값에 같이 넣기 위함 */
export const createEventListInitialSearchState = (
  referenceDate: Date = new Date()
): {
  period: { startDate: Date; endDate: Date }
  request: EventSearchRequest
} => {
  const period = getLocalCalendarYearRange(referenceDate)
  const searchStartDate = formatDate.toYYYYMMDD(period.startDate)
  const searchEndDate = formatDate.toYYYYMMDD(period.endDate)

  const request: EventSearchRequest = {
    pageNum: 1,
    pageSize: DEFAULT_PAGE_SIZE,
  }
  if (searchStartDate) request.searchStartDate = searchStartDate
  if (searchEndDate) request.searchEndDate = searchEndDate

  return { period, request }
}

/** 초기화 버튼·요청 상태 동기 초기값 — 해당 시점의 연도 구간으로 맞춤 */
export const defaultEventListSearchRequest = (at: Date = new Date()): EventSearchRequest =>
  createEventListInitialSearchState(at).request
