const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'] as const

/** YYYYMMDD */
export const formatYmd = (d: Date): string => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}${m}${day}`
}

/** YYYYMMDDHHmmss */
export const formatYmdHms = (d: Date): string => {
  const h = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  const s = String(d.getSeconds()).padStart(2, '0')
  return `${formatYmd(d)}${h}${min}${s}`
}

/** MM.DD */
export const formatMonthDay = (ymd: string): string =>
  `${ymd.slice(4, 6)}.${ymd.slice(6, 8)}`

export const dayOfWeekKo = (ymd: string): string => {
  const y = Number(ymd.slice(0, 4))
  const m = Number(ymd.slice(4, 6)) - 1
  const d = Number(ymd.slice(6, 8))
  return DAY_NAMES[new Date(y, m, d).getDay()]
}

/** YYYYMMDD + HHmm → YYYYMMDDHHmmss (일정 mock용) */
export const ymdWithTime = (ymd: string, hhmm: string): string => `${ymd}${hhmm}00`

export const addDaysYmd = (ymd: string, days: number): string => {
  const y = Number(ymd.slice(0, 4))
  const m = Number(ymd.slice(4, 6)) - 1
  const d = Number(ymd.slice(6, 8))
  const next = new Date(y, m, d)
  next.setDate(next.getDate() + days)
  return formatYmd(next)
}
