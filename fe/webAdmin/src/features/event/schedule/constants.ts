/**
 * 일정 feature 상수 (일정 전용 순수 로직은 컴포넌트·모듈에 두거나 shared/lib 참고)
 * @see docs/ARCHITECTURE.md - features model
 */

/** 공지 텍스트 최대 입력 길이 */
export const NOTICE_MAX_LENGTH = 500

/** 구글 지도 검색 — 길 안내 사항 최대 길이 */
export const PLACE_MAP_GUIDE_MAX_LENGTH = 100

/** 행사 진행상태·일정 유형 → `features/event/useEventStatusOptions`, `schedule/useScheduleTypeOptions` (공통코드 조회는 @repo/common-code) */

/** 공통코드 `SCHEDULE_TYPE` — 이동 (출발지/도착지 행). server-docs: MV */
export const SCHEDULE_TYPE_MOVE_CODE = 'MV' as const

/** 공통코드 `SCHEDULE_TYPE` — 옵션 일정 아이템 `detailList` 미존재 시 편집 폼 기본값 */
export const SCHEDULE_TYPE_DEFAULT_CODE = 'ET' as const

export const isMoveScheduleType = (code: string) => code.toUpperCase() === SCHEDULE_TYPE_MOVE_CODE

/** 시작·종료 시각 순서 검증 오류 메시지 (조건2) */
export const SCHEDULE_TIME_END_AFTER_START_MESSAGE =
  '종료 시간은 시작 시간보다 늦어야 합니다. 시간을 다시 확인해 주세요.'
