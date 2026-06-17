/**
 * API 관련 공유 타입
 */

/**
 * 서버 응답 형식 (admin-docs 기준)
 * code가 1이면 성공, 그 외는 에러
 *
 * Gateway 에러 응답: { code, message, success: false }
 * Application 응답: { code, message, data: T | null }
 */
export interface ServerResponse<T = unknown> {
  code: number
  message: string
  data?: T | null // Application 응답
  success?: boolean // Gateway 에러 응답 (false인 경우 Gateway 에러)
}

/**
 * API 에러
 */
export interface ApiError {
  code: number | string
  message: string
  details?: unknown
  status?: number
}


/**
 * 서버 PageList<T> 공통 페이지 응답 래퍼
 *
 * 모든 페이지네이션 API 응답은 이 제네릭 타입을 사용한다.
 * - event-room, event-participant, schedule, event-option-schedule 등
 */
export interface PageResponse<T> {
  list: T[]
  totalCount: number
  pageNum: number
  pageSize: number
}
