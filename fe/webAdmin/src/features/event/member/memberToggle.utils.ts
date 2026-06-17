/**
 * MultiSelectBox `onChange` — 새 배열을 받아 'all' 토글 연동 처리.
 * - 'all' 새로 체크 → ['all', ...allValues]
 * - 'all' 해제 → []
 * - 'all' 있는 상태에서 개별 해제 → 'all' 제거
 * - 모든 개별 항목 체크 → 'all' 자동 추가
 */
export const toggleAllExclusiveByDelta = (
  prev: string[],
  next: string[],
  allValues: string[],
): string[] => {
  const hadAll = prev.includes('all')
  const hasAll = next.includes('all')
  if (!hadAll && hasAll) return ['all', ...allValues]
  if (hadAll && !hasAll) return []
  if (hadAll) return next.filter((v) => v !== 'all')
  const allSelected = allValues.every((v) => next.includes(v))
  if (allSelected) return ['all', ...allValues]
  return next
}

/**
 * 개별 체크박스 `onCheckedChange` — key+checked 이벤트를 받아 'all' 토글 연동 처리.
 * - key='all', checked=true → ['all', ...allValues]
 * - key='all', checked=false → []
 * - 개별 체크 해제 → 'all' 자동 제거
 * - 모든 개별 항목 체크 → 'all' 자동 추가
 */
export const toggleAllExclusiveByKey = (
  prev: string[],
  key: string,
  checked: boolean,
  allValues: string[],
): string[] => {
  if (key === 'all') {
    return checked ? ['all', ...allValues] : []
  }
  let next = checked
    ? [...prev.filter((v) => v !== 'all'), key]
    : prev.filter((v) => v !== key && v !== 'all')
  if (allValues.every((v) => next.includes(v))) {
    next = ['all', ...allValues]
  }
  return next
}
