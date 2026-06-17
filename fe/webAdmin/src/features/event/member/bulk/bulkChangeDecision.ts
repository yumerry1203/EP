export type BulkChangeDecision = 'none' | 'direct' | 'confirm'

/**
 * 일괄 변경 시 처리 모드 결정
 * - none: 변경 대상 없음(전원 동일값)
 * - direct: 바로 API 요청(전원 변경 대상)
 * - confirm: 일부만 변경 대상(확인 모달 필요)
 */
export const decideBulkChangeDecision = (
  selectedCount: number,
  changedCount: number
): BulkChangeDecision => {
  if (selectedCount <= 0 || changedCount <= 0) return 'none'
  if (changedCount >= selectedCount) return 'direct'
  return 'confirm'
}
