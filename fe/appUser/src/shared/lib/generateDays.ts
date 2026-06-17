/**
 * generateDays — 날짜 범위 생성 유틸
 *
 * date-fns 없이 네이티브 Date API로 구현
 */

export interface DayItem {
  /** 일 (예: "3") */
  date: string
  /** 요일 (예: "월") */
  day: string
  /** 실제 날짜 객체 */
  full: Date
}

const KO_DAYS = ['일', '월', '화', '수', '목', '금', '토'] as const

/**
 * anchor 날짜 기준으로 before~after 범위의 날짜 배열 생성
 *
 * @param anchor - 기준 날짜
 * @param before - 과거 방향 일수 (기본: 7)
 * @param after  - 미래 방향 일수 (기본: 14)
 */
export const generateDays = (
  anchor: Date,
  before = 7,
  after = 14,
): DayItem[] => {
  const result: DayItem[] = []

  for (let i = -before; i <= after; i++) {
    const current = new Date(anchor)
    current.setDate(anchor.getDate() + i)

    result.push({
      date: String(current.getDate()),
      day: KO_DAYS[current.getDay()],
      full: current,
    })
  }

  return result
}
