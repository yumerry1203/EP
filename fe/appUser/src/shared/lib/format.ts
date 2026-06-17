/**
 * 서버 날짜·시간·숫자 포맷 유틸리티 (vanilla JS — date-fns 미사용)
 *
 * 서버 날짜 포맷:
 *  - YYYYMMDD (8자리) — 날짜
 *  - YYYYMMDDHHMM (12자리) — 날짜+시간
 *  - HHMM (4자리) — 시간
 */

// ─── 날짜·시간 포맷 ──────────────────────────────────────────────────────────

/**
 * YYYYMMDD (8자리) → "YYYY.MM.DD"
 * @example formatYYYYMMDD("20260401") → "2026.04.01"
 */
export const formatYYYYMMDD = (val: string | null | undefined): string => {
  if (!val || val.length !== 8) return ''
  return `${val.slice(0, 4)}.${val.slice(4, 6)}.${val.slice(6, 8)}`
}

/**
 * YYYYMMDD (8자리) → "YYYY.MM.DD (요일)"
 * @example formatEventDateWithDay("20250614") → "2025.06.14 (토)"
 */
const WEEKDAY_LABELS_SHORT = ['일', '월', '화', '수', '목', '금', '토'] as const
const WEEKDAY_LABELS_LONG = [
  '일요일',
  '월요일',
  '화요일',
  '수요일',
  '목요일',
  '금요일',
  '토요일',
] as const

export const formatEventDateWithDay = (eventDate: string | null | undefined): string => {
  const formatted = formatYYYYMMDD(eventDate)
  if (!formatted || !eventDate || eventDate.length !== 8) return formatted
  const y = Number(eventDate.slice(0, 4))
  const m = Number(eventDate.slice(4, 6)) - 1
  const d = Number(eventDate.slice(6, 8))
  const date = new Date(y, m, d)
  if (isNaN(date.getTime())) return formatted
  const w = WEEKDAY_LABELS_SHORT[date.getDay()] ?? ''
  return `${formatted} (${w})`
}

/**
 * YYYYMMDD (8자리) → "M월 D일 (요일)"
 * @example formatYYYYMMDDKoreanWithDay("20260120") → "1월 20일 (화요일)"
 */
export const formatYYYYMMDDKoreanWithDay = (
  ymd: string | null | undefined,
  options: { weekday?: 'short' | 'long'; fallback?: string } = {}
): string => {
  const fallback = options.fallback ?? ''
  if (!ymd || !/^\d{8}$/.test(ymd)) return fallback
  const year = Number(ymd.slice(0, 4))
  const month = Number(ymd.slice(4, 6))
  const day = Number(ymd.slice(6, 8))
  const date = new Date(year, month - 1, day)
  if (isNaN(date.getTime())) return fallback
  const labels = options.weekday === 'short' ? WEEKDAY_LABELS_SHORT : WEEKDAY_LABELS_LONG
  return `${month}월 ${day}일 (${labels[date.getDay()]})`
}

/**
 * YYYYMMDD (8자리) → "YYYY년 M월 D일"
 * @example formatYYYYMMDDKoreanFull("20260120") → "2026년 1월 20일"
 */
export const formatYYYYMMDDKoreanFull = (ymd: string | null | undefined, fallback = ''): string => {
  if (!ymd || !/^\d{8}$/.test(ymd)) return fallback
  return `${ymd.slice(0, 4)}년 ${Number(ymd.slice(4, 6))}월 ${Number(ymd.slice(6, 8))}일`
}

/**
 * YYYYMMDD (8자리) → "YY년 M월 D일" (2자리 연도)
 * @example formatYYYYMMDDKoreanShort("20260101") → "26년 1월 1일"
 */
export const formatYYYYMMDDKoreanShort = (
  ymd: string | null | undefined,
  fallback = ''
): string => {
  if (!ymd || !/^\d{8}$/.test(ymd)) return fallback
  return `${ymd.slice(2, 4)}년 ${Number(ymd.slice(4, 6))}월 ${Number(ymd.slice(6, 8))}일`
}

/**
 * 마감일 등 카드용 — `YYYYMMDD` 또는 비숫자가 섞인 문자열에서 숫자만 추출해
 * `yy.MM.dd(요일)` 형태로 표시 (한국어 요일 1글자)
 * @example formatScheduleDeadlineLabel("20260120") → "26.01.20(화)"
 * @example formatScheduleDeadlineLabel("2026-01-20") → "26.01.20(화)"
 */
export const formatScheduleDeadlineLabel = (ymd: string | null | undefined): string => {
  if (!ymd || ymd.length < 8) return ''
  const compact = ymd.replace(/\D/g, '')
  if (compact.length < 8) return ''
  const y = compact.slice(2, 4)
  const m = compact.slice(4, 6)
  const day = compact.slice(6, 8)
  const d = new Date(Number(compact.slice(0, 4)), Number(m) - 1, Number(day))
  if (isNaN(d.getTime())) return ''
  const w = WEEKDAY_LABELS_SHORT[d.getDay()] ?? ''
  return `${y}.${m}.${day}(${w})`
}

/**
 * HHMM (4자리) → "HH:MM"
 * @example formatHHMM("0930") → "09:30"
 */
export const formatHHMM = (val: string | null | undefined): string => {
  if (!val || val.length !== 4) return ''
  return `${val.slice(0, 2)}:${val.slice(2, 4)}`
}

/**
 * 서버 `YYYYMMDDHHMM` 12자리 숫자만 허용 (스펙 외 값은 빈 문자열).
 *
 * 근거: 일정 `startDatetime`/`endDatetime` String(12),
 * 교통 `departure_datetime`/`arrival_datetime` VARCHAR(12) (`tb_event_transport`).
 */
const normalizeApiYmdHm12 = (dt: string | null | undefined): string => {
  if (!dt) return ''
  const head = dt.trim().slice(0, 12)
  return head.length === 12 && /^\d{12}$/.test(head) ? head : ''
}

/**
 * YYYYMMDDHHMM (12자리) → "HH:MM"
 * @example formatYYYYMMDDHHMMTime("202604010900") → "09:00"
 */
export const formatYYYYMMDDHHMMTime = (dt: string | null | undefined): string => {
  const s = normalizeApiYmdHm12(dt)
  if (!s) return ''
  return `${s.slice(8, 10)}:${s.slice(10, 12)}`
}

/**
 * YYYYMMDDHHMM (12자리) → { date: "YYYY.MM.DD", time: "HH:MM" }
 * @example formatApiDatetimeParts("202604010900") → { date: "2026.04.01", time: "09:00" }
 */
export const formatApiDatetimeParts = (
  dt: string | null | undefined
): { date: string; time: string } => {
  const s = normalizeApiYmdHm12(dt)
  if (!s) return { date: '', time: '' }
  return {
    date: `${s.slice(0, 4)}.${s.slice(4, 6)}.${s.slice(6, 8)}`,
    time: `${s.slice(8, 10)}:${s.slice(10, 12)}`,
  }
}

/**
 * YYYYMMDDHHMM (12자리) → Date 객체
 * @example parseYYYYMMDDHHMM("202604010900") → Date(2026-04-01T09:00:00)
 */
export const parseYYYYMMDDHHMM = (dt: string | null | undefined): Date | null => {
  const s = normalizeApiYmdHm12(dt)
  if (!s) return null
  const y = Number(s.slice(0, 4))
  const m = Number(s.slice(4, 6)) - 1
  const d = Number(s.slice(6, 8))
  const h = Number(s.slice(8, 10))
  const mi = Number(s.slice(10, 12))
  const date = new Date(y, m, d, h, mi)
  return isNaN(date.getTime()) ? null : date
}

/**
 * YYYYMMDD (8자리) → Date 객체
 * @example parseYYYYMMDD("20260401") → Date(2026-04-01T00:00:00)
 * 반환 nullish 는 web `formatDate.parseYYYYMMDD` 와 정렬해 `undefined` (conventions §08).
 */
export const parseYYYYMMDD = (val: string | null | undefined): Date | undefined => {
  if (!val || val.length !== 8) return undefined
  const y = Number(val.slice(0, 4))
  const m = Number(val.slice(4, 6)) - 1
  const d = Number(val.slice(6, 8))
  const date = new Date(y, m, d)
  return isNaN(date.getTime()) ? undefined : date
}

// ─── 범용 파서·날짜 범위·D-day ────────────────────────────────────────────────

/**
 * YYYYMMDD 또는 ISO/일반 문자열 → Date (범용 파서)
 * @example parseApiDate("20260401") → Date(2026-04-01)
 * @example parseApiDate("2026-04-01T09:00:00") → Date(...)
 */
export const parseApiDate = (raw: string): Date => {
  const s = raw.trim()
  if (/^\d{8}$/.test(s)) {
    return new Date(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T00:00:00`)
  }
  return new Date(s)
}

/**
 * 기간 문자열 (시작~끝 날짜)
 * YYYYMMDD 또는 ISO → "M/D ~ M/D"
 * @example formatDateRange("20260115", "20260117") → "1/15 ~ 1/17"
 */
export const formatDateRange = (startDate: string, endDate: string): string => {
  const s = parseApiDate(startDate)
  const e = parseApiDate(endDate)
  return `${s.getMonth() + 1}/${s.getDate()} ~ ${e.getMonth() + 1}/${e.getDate()}`
}

const addYearsToYmd = (ymd: string, years: number): string => {
  const year = Number(ymd.slice(0, 4)) + years
  return `${year}${ymd.slice(4)}`
}

interface ExpandMonthDayRangeOptions {
  /** 비교 기준일 — YYYYMMDD */
  baseYmd: string
  /** 서버가 별도로 제공한 연도 힌트 — YYYY 또는 YYYYMMDD */
  yearHint?: string
  /**
   * 연도 힌트가 없을 때 MMdd 범위를 어느 쪽으로 보정할지 선택.
   * - future: 기준일 이후 예정 기간으로 보정
   * - current: 기준일을 포함하거나 직전에 시작한 진행 기간으로 보정
   * - none: 기준 연도만 붙임
   */
  preference?: 'future' | 'current' | 'none'
}

/**
 * MMdd(4자리) 기간 + 기준일 → YYYYMMDD 기간.
 *
 * 서버 목록 DTO처럼 연도 없이 월일만 내려오는 기간을 카드 표시·D-day 계산용으로 확장한다.
 * 시작 MMdd가 종료 MMdd보다 뒤면 연말~연초를 가로지르는 기간으로 본다.
 */
export const expandMonthDayRangeToYmd = (
  startRaw: string,
  endRaw: string,
  options: ExpandMonthDayRangeOptions
): { startYmd: string; endYmd: string } => {
  if (startRaw.length === 8 && endRaw.length === 8) {
    return { startYmd: startRaw, endYmd: endRaw }
  }
  if (startRaw.length !== 4 || endRaw.length !== 4) {
    return { startYmd: startRaw, endYmd: endRaw }
  }

  const { baseYmd, yearHint, preference = 'none' } = options
  const year = yearHint && yearHint.length >= 4 ? yearHint.slice(0, 4) : baseYmd.slice(0, 4)
  let startYmd = `${year}${startRaw}`
  let endYmd = `${year}${endRaw}`

  if (endYmd < startYmd) {
    endYmd = addYearsToYmd(endYmd, 1)
  }

  if (!yearHint && preference === 'future' && endYmd < baseYmd) {
    startYmd = addYearsToYmd(startYmd, 1)
    endYmd = addYearsToYmd(endYmd, 1)
  }

  if (!yearHint && preference === 'current' && baseYmd < startYmd) {
    startYmd = addYearsToYmd(startYmd, -1)
    endYmd = addYearsToYmd(endYmd, -1)
  }

  return { startYmd, endYmd }
}

/**
 * ISO datetime → "YYYY.MM.DD HH:mm:ss"
 * @example formatIsoDatetime("2026-04-01T09:30:15Z") → "2026.04.01 09:30:15"
 */
export const formatIsoDatetime = (iso: string | null | undefined): string => {
  if (!iso) return ''
  try {
    const d = new Date(iso)
    if (isNaN(d.getTime())) return iso
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const h = String(d.getHours()).padStart(2, '0')
    const min = String(d.getMinutes()).padStart(2, '0')
    const s = String(d.getSeconds()).padStart(2, '0')
    return `${y}.${m}.${day} ${h}:${min}:${s}`
  } catch {
    return iso
  }
}

// ─── 숫자·전화번호 포맷 ──────────────────────────────────────────────────────

/**
 * 천단위 콤마 포맷
 * @example formatNumber(12345) → "12,345"
 */
export const formatNumber = (val: number | string | null | undefined): string => {
  if (val == null || val === '') return ''
  const num = typeof val === 'string' ? Number(val) : val
  if (isNaN(num)) return ''
  return num.toLocaleString('ko-KR')
}

/**
 * 전화번호 포맷 (하이픈 자동 삽입)
 * @example formatPhone("01012345678") → "010-1234-5678"
 * @example formatPhone("0212345678") → "02-1234-5678"
 * @example formatPhone("010****5678") → "010-****-5678" (서버 마스킹 응답 보존)
 */
export const formatPhone = (val: string | null | undefined): string => {
  if (!val) return ''
  // 서버 마스킹 응답("010****5678" 등)을 보존하기 위해 숫자와 '*'을 모두 남긴다.
  const digits = val.replace(/[^\d*]/g, '')

  if (digits.startsWith('02')) {
    if (digits.length === 10) {
      return `${digits.slice(0, 2)}-${digits.slice(2, 6)}-${digits.slice(6)}`
    }
    if (digits.length === 9) {
      return `${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5)}`
    }
  }

  if (digits.length === 11) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
  }
  if (digits.length === 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`
  }
  return val
}

// ─── 문자열 유틸 ─────────────────────────────────────────────────────────────

/**
 * 문자열 말줄임 (maxLen 초과 시 suffix 추가) — web `shared/lib/format.ts` 와 시그니처 정렬
 * @example truncate("가나다라마바사", 5) → "가나다라마..."
 */
export const truncate = (
  str: string | null | undefined,
  maxLen: number,
  suffix = '...'
): string => {
  if (!str) return ''
  return str.length > maxLen ? `${str.slice(0, maxLen)}${suffix}` : str
}

/**
 * 이메일 마스킹 (앞 3자만 표시)
 * @example maskEmail("test@example.com") → "tes***@example.com"
 */
export const maskEmail = (email: string | null | undefined): string => {
  if (!email) return ''
  const [local, domain] = email.split('@')
  if (!domain) return email
  const visible = local.slice(0, 3)
  return `${visible}${'*'.repeat(Math.max(0, local.length - 3))}@${domain}`
}

/**
 * 이름 마스킹 (성만 표시)
 * @example maskName("홍길동") → "홍**"
 */
export const maskName = (name: string | null | undefined): string => {
  if (!name) return ''
  if (name.length <= 1) return name
  return `${name[0]}${'*'.repeat(name.length - 1)}`
}
