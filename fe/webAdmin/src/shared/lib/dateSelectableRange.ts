import { isAfter, isBefore, startOfDay } from 'date-fns'

/** minDate·maxDate 포함 범위 내 선택 가능 여부 (DatePicker disabled guard 공용) */
export const isDateInSelectableRange = (
  date: Date,
  minDate?: Date,
  maxDate?: Date,
): boolean => {
  const day = startOfDay(date)
  if (minDate && isBefore(day, startOfDay(minDate))) return false
  if (maxDate && isAfter(day, startOfDay(maxDate))) return false
  return true
}
