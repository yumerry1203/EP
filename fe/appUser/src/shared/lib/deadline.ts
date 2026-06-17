/**
 * 접수 마감일(YYYYMMDD) 판정 유틸
 *
 * 서버 규칙(단체복 37151, 옵션일정 공통):
 *   - 마감일 당일까지 허용
 *   - 다음날 00:00 부터 차단
 */

const startOfLocalDay = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate())

const parseYmdToStartOfLocalDay = (ymd: string): Date | null => {
  if (!/^\d{8}$/.test(ymd)) return null
  const y = Number(ymd.slice(0, 4))
  const m = Number(ymd.slice(4, 6)) - 1
  const day = Number(ymd.slice(6, 8))
  const dt = new Date(y, m, day)
  if (dt.getFullYear() !== y || dt.getMonth() !== m || dt.getDate() !== day) {
    return null
  }
  return startOfLocalDay(dt)
}

/**
 * 마감일(YYYYMMDD, 당일까지 유효)이 지났는지 판정.
 * - 유효하지 않은 ymd(빈 문자열·형식 오류) → false (차단 안 함)
 * - 당일: false (변경 허용)
 * - 다음날 이후: true (변경 차단)
 */
export const isDeadlinePassed = (deadlineYmd: string, now: Date = new Date()): boolean => {
  const deadlineStart = parseYmdToStartOfLocalDay(deadlineYmd)
  if (!deadlineStart) return false
  const todayStart = startOfLocalDay(now)
  return todayStart.getTime() > deadlineStart.getTime()
}
