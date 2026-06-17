/**
 * 페이지네이션 공통 상수
 * 그리드·목록 페이지 크기 선택(Combobox 등)에서 단일 소스로 사용
 */
export const PAGE_SIZE_OPTIONS: { value: string; label: string }[] = [
  { value: '10', label: '10개씩 보기' },
  { value: '15', label: '15개씩 보기' },
  { value: '30', label: '30개씩 보기' },
  { value: '50', label: '50개씩 보기' },
  { value: '100', label: '100개씩 보기' },
]

export const DEFAULT_PAGE_SIZE = 10
export const MAX_PAGE_SIZE = 100
