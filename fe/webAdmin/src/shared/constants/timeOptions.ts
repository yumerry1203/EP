/** 시간(0~23) SelectBox 옵션 */
export const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => ({
  value: String(i).padStart(2, '0'),
  label: String(i).padStart(2, '0'),
}))

/** 분 5분 단위 (0,5,…,55) — 일정·옵션일정 시간 (기획: 분 5단위 등록) */
export const MINUTE_OPTIONS_FIVE_STEP = Array.from({ length: 12 }, (_, i) => {
  const m = i * 5
  return {
    value: String(m).padStart(2, '0'),
    label: String(m).padStart(2, '0'),
  }
})

/** 시간(0~23) SelectBox 옵션 — "시" 단위 포함 */
export const HOUR_OPTIONS_WITH_UNIT = HOUR_OPTIONS.map((item) => ({ ...item, label: `${item.label}시` }))

/** 분 5분 단위 — "분" 포함 */
export const MINUTE_OPTIONS_FIVE_STEP_WITH_UNIT = MINUTE_OPTIONS_FIVE_STEP.map((item) => ({
  ...item,
  label: `${item.label}분`,
}))

/** 수정 등으로 현재 선택값이 5분 간격 목록에 없을 때 포함 (라벨에 `분` 접미사) */
export const minuteFiveStepUnitOptionsWithStoredValue = (
  minuteValue: string | undefined
): { value: string; label: string }[] => {
  const base = [...MINUTE_OPTIONS_FIVE_STEP_WITH_UNIT]
  const v = minuteValue?.trim() ?? ''
  if (!v || base.some((o) => o.value === v)) return base
  return [...base, { value: v, label: `${v}분` }].sort((a, b) => Number(a.value) - Number(b.value))
}
