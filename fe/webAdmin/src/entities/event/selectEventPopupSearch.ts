import type { EventSearchRequest } from '@repo/api/event'

import type { EventStatusFilterKey } from '@/entities/event/eventStatusFilter'
import { DEFAULT_PAGE_SIZE } from '@/shared/constants/pagination'
import { toYmdFromDate } from '@/shared/lib/format'

/** API·DataGrid 행사 선택 팝업 페이지 크기 일치 (서버 페이징 ↔ 그리드 `pageSize`) */
export const SELECT_EVENT_POPUP_PAGE_SIZE = DEFAULT_PAGE_SIZE

/**
 * 행사 선택 팝업·구성원 행사 검색 공통 — PageList `pageNum`/`pageSize`
 * @param targetClientNo - 대상 회사 clientNo (선택). 구성원 초대 모달처럼 선택한 조직 소속 회사 행사로 좁힐 때 전달.
 * @param ongoingOnly - true 시 준비중·진행중 행사만 조회 (구성원 초대 등 완료·취소 행사 제외 UX).
 */
export const selectEventPopupListBase = (targetClientNo?: number, ongoingOnly?: boolean): EventSearchRequest => ({
  pageNum: 1,
  pageSize: SELECT_EVENT_POPUP_PAGE_SIZE,
  ...(targetClientNo != null ? { targetClientNo } : {}),
  ...(ongoingOnly ? { ongoingOnly: true } : {}),
})

/**
 * 행사 선택 팝업 「검색」 → POST /event/getEventList body
 * - 매 검색 시 `pageNum: 1` 고정(서버·그리드 모두 1페이지부터)
 * - 검색값은 searchList로 전송 (server-docs getEventList 정본 경로)
 * - keywordSelect 'EVENT_CODE' → searchKey EVENT_CODE(정확일치 E), 'EVENT_TITLE' → EVENT_TITLE(부분일치 L)
 * @param targetClientNo - 대상 회사 clientNo (선택). 선택한 조직 소속 회사 행사로 좁힐 때 전달.
 * @param ongoingOnly - true 시 준비중·진행중 행사만 조회. progressStatusList와 AND 교집합.
 */
export const buildSelectEventPopupSearchRequest = (
  keyword: string,
  keywordSelect: string,
  checkedStatus: EventStatusFilterKey[],
  targetClientNo?: number,
  startDate?: Date,
  endDate?: Date,
  ongoingOnly?: boolean,
): EventSearchRequest => {
  const req: EventSearchRequest = selectEventPopupListBase(targetClientNo, ongoingOnly)
  const specifics = checkedStatus.filter((x): x is Exclude<EventStatusFilterKey, 'all'> => x !== 'all')
  if (specifics.length > 0) {
    req.progressStatusList = specifics
  }
  const k = keyword.trim()
  if (k) {
    req.searchList =
      keywordSelect === 'EVENT_CODE'
        ? [{ searchKey: 'EVENT_CODE', searchValue: k.length > 8 ? k.slice(0, 8) : k, searchType: 'E' }]
        : [{ searchKey: 'EVENT_TITLE', searchValue: k.length > 30 ? k.slice(0, 30) : k, searchType: 'L' }]
  }
  if (startDate) req.searchStartDate = toYmdFromDate(startDate)
  if (endDate) req.searchEndDate = toYmdFromDate(endDate)
  return req
}
