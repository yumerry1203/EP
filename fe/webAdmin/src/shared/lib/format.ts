import { endOfYear, format, formatDistanceToNow, isValid, parse, parseISO, startOfDay, startOfYear } from 'date-fns'
import { ko } from 'date-fns/locale'

/** API/DB 저장용 날짜 형식 (YYYYMMDD) */
const DATE_STORAGE_FORMAT = 'yyyyMMdd'

/** 백엔드에서 오는 점 구분 날짜·시간 (예: 2026.03.30 13:26:18) */
const DOTTED_DATETIME_FORMAT = 'yyyy.MM.dd HH:mm:ss'
const DOTTED_DATE_FORMAT = 'yyyy.MM.dd'

/**
 * DB/API 저장용 8자리 `YYYYMMDD` → Date
 */
const parseYmdStorage = (val: string): Date => parse(val, DATE_STORAGE_FORMAT, new Date())

/**
 * 8자리 문자열을 `YYYY.MM.DD`로만 표시
 */
const sliceYmdToDotted = (ymd8: string): string =>
  `${ymd8.slice(0, 4)}.${ymd8.slice(4, 6)}.${ymd8.slice(6, 8)}`

const parseInputDateString = (s: string): Date => {
  if (/^\d{8}$/.test(s)) {
    return parseYmdStorage(s)
  }
  // compact datetime from backend (e.g. 20260418133554)
  if (/^\d{14}$/.test(s)) {
    const compactDt = parse(s, 'yyyyMMddHHmmss', new Date())
    if (isValid(compactDt)) return compactDt
  }
  const fromIso = parseISO(s)
  if (isValid(fromIso)) return fromIso

  const dottedDt = parse(s, DOTTED_DATETIME_FORMAT, new Date(), { locale: ko })
  if (isValid(dottedDt)) return dottedDt

  const dottedD = parse(s, DOTTED_DATE_FORMAT, new Date(), { locale: ko })
  if (isValid(dottedD)) return dottedD

  return new Date(NaN)
}

/**
 * 날짜 포맷팅 유틸리티
 */
export const formatDate = {
  /**
   * 날짜를 지정된 형식으로 포맷
   * @param date - Date 객체, ISO 문자열, YYYYMMDD(8자리), 또는 yyyy.MM.dd / yyyy.MM.dd HH:mm:ss
   * @param formatStr - 포맷 문자열 (기본: 'yyyy-MM-dd')
   */
  format: (date: Date | string | null | undefined, formatStr = 'yyyy-MM-dd'): string => {
    if (!date) return ''
    try {
      const dateObj = typeof date === 'string' ? parseInputDateString(date) : date
      if (!isValid(dateObj)) return ''
      return format(dateObj, formatStr, { locale: ko })
    } catch {
      return ''
    }
  },

  /**
   * Date → YYYYMMDD (API/DB 저장용)
   */
  toYYYYMMDD: (date: Date | string | null | undefined): string => {
    if (!date) return ''
    if (typeof date === 'string' && /^\d{8}$/.test(date)) return date
    const dateObj = typeof date === 'string' ? parseInputDateString(date) : date
    if (!isValid(dateObj)) return ''
    return format(dateObj, DATE_STORAGE_FORMAT)
  },

  /**
   * `YYYYMMDD` 8자 문자열 + 시·분 → API `YYYYMMDDHH24MI` (12자, 숫자만). Date를 거치지 않아
   * 타임존으로 YMD가 바뀌지 않습니다.
   */
  toApiYYYYMMDDHHMIFromYmd: (ymd8: string, hour: string, minute: string): string => {
    if (!/^\d{8}$/.test(ymd8)) return ''
    const pad2 = (v: string) =>
      String(v ?? '')
        .replace(/\D/g, '')
        .padStart(2, '0')
        .slice(0, 2)
    return `${ymd8}${pad2(hour)}${pad2(minute)}`
  },

  /**
   * Date + 시·분 문자열 → API `YYYYMMDDHHmm` (12자). 시·분은 각 2자리(앞에 0 패딩).
   */
  toApiYYYYMMDDHHMM: (date: Date | undefined, hour: string, minute: string): string => {
    if (!date) return ''
    const ymd = formatDate.toYYYYMMDD(date)
    if (!ymd) return ''
    return formatDate.toApiYYYYMMDDHHMIFromYmd(ymd, hour, minute)
  },

  /**
   * YYYYMMDD 문자열 → Date
   */
  parseYYYYMMDD: (val: string | null | undefined): Date | undefined => {
    if (!val || !/^\d{8}$/.test(val)) return undefined
    return parseYmdStorage(val)
  },

  /**
   * 날짜와 시간을 포맷
   */
  datetime: (date: Date | string | null | undefined): string => {
    return formatDate.format(date, 'yyyy-MM-dd HH:mm:ss')
  },

  /**
   * 시간만 포맷
   */
  time: (date: Date | string | null | undefined): string => {
    return formatDate.format(date, 'HH:mm')
  },

  /**
   * 상대 시간 표시 (예: "3분 전")
   */
  relative: (date: Date | string | null | undefined): string => {
    if (!date) return ''
    const dateObj = typeof date === 'string' ? parseInputDateString(date) : date
    if (!isValid(dateObj)) return ''
    return formatDistanceToNow(dateObj, { locale: ko, addSuffix: true })
  },

  /**
   * 년월 포맷 (예: "2024년 1월")
   */
  yearMonth: (date: Date | string | null | undefined): string => {
    return formatDate.format(date, 'yyyy년 M월')
  },

  /**
   * 화면 표시용 날짜 (yyyy.MM.dd). 빈 값·파싱 실패 시 "-"
   */
  dottedDate: (date: Date | string | null | undefined): string => {
    if (!date) return '-'
    return formatDate.format(date, 'yyyy.MM.dd') || '-'
  },

  /**
   * 화면 표시용 날짜·시간 (yyyy.MM.dd HH:mm:ss). 빈 값·파싱 실패 시 "-"
   */
  dottedDatetime: (date: Date | string | null | undefined): string => {
    if (!date) return '-'
    return formatDate.format(date, 'yyyy.MM.dd HH:mm:ss') || '-'
  },
}

/**
 * 숫자 포맷팅 유틸리티
 */
export const formatNumber = {
  /**
   * 숫자를 천단위 구분자로 포맷
   * @example 1234567 -> "1,234,567"
   */
  withComma: (value: number | string | null | undefined): string => {
    if (value === null || value === undefined || value === '') return ''
    const num = typeof value === 'string' ? parseFloat(value) : value
    if (isNaN(num)) return ''
    return num.toLocaleString('ko-KR')
  },

  /**
   * 금액 포맷 (원)
   * @example 1234567 -> "1,234,567원"
   */
  currency: (value: number | string | null | undefined): string => {
    const formatted = formatNumber.withComma(value)
    return formatted ? `${formatted}원` : ''
  },

  /**
   * 퍼센트 포맷
   * @example 0.1234 -> "12.34%"
   */
  percent: (value: number | null | undefined, decimals = 2): string => {
    if (value === null || value === undefined) return ''
    return `${(value * 100).toFixed(decimals)}%`
  },

  /**
   * 파일 크기 포맷
   * @example 1234567 -> "1.18 MB"
   */
  fileSize: (bytes: number | null | undefined): string => {
    if (!bytes) return '0 B'
    const units = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(1024))
    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${units[i]}`
  },
}

/**
 * 전화번호 포맷팅
 */
export const formatPhone = {
  /**
   * 전화번호 포맷 (하이픈 추가)
   * @example "01012345678" -> "010-1234-5678"
   */
  format: (phone: string | null | undefined): string => {
    if (!phone) return ''
    // 서버 마스킹 응답("010****5678" 등)을 보존하기 위해 숫자와 '*'을 모두 남긴다.
    const cleaned = phone.replace(/[^\d*]/g, '')

    // 서울(02) 지역번호는 2자리로 분리 규칙이 다름
    if (cleaned.startsWith('02')) {
      if (cleaned.length === 9) {
        return cleaned.replace(/([\d*]{2})([\d*]{3})([\d*]{4})/, '$1-$2-$3')
      }
      if (cleaned.length === 10) {
        return cleaned.replace(/([\d*]{2})([\d*]{4})([\d*]{4})/, '$1-$2-$3')
      }
    }

    // 휴대폰(010), 인터넷전화(070), 일반 지역번호(031 등)
    if (cleaned.length === 10) {
      return cleaned.replace(/([\d*]{3})([\d*]{3})([\d*]{4})/, '$1-$2-$3')
    }
    if (cleaned.length === 11) {
      return cleaned.replace(/([\d*]{3})([\d*]{4})([\d*]{4})/, '$1-$2-$3')
    }

    return cleaned
  },

  /**
   * 전화번호에서 숫자만 추출
   */
  unformat: (phone: string | null | undefined): string => {
    if (!phone) return ''
    return phone.replace(/\D/g, '')
  },

  /**
   * 전화번호 일부 마스킹 (휴대폰 11자리 및 10자리 지원)
   * @example "010-1234-5678" -> "010-****-5678"
   * @example "02-1234-5678"  -> "02-****-5678"
   */
  mask: (phone: string | null | undefined): string => {
    if (!phone) return ''
    const formatted = formatPhone.format(phone)
    return formatted
      .replace(/(\d{3})-(\d{4})-(\d{4})/, '$1-****-$3')
      .replace(/(\d{2,3})-(\d{3,4})-(\d{4})/, '$1-****-$3')
  },
}

/**
 * 사업자등록번호 포맷팅 (10자리 → `XXX-XX-XXXXX`)
 * 서버 마스킹 응답("123*******" 등)도 동일 규칙으로 분리.
 */
export const formatBizRegNo = {
  /**
   * @example "1234567890" -> "123-45-67890"
   * @example "123*******" -> "123-**-*****"
   */
  format: (bizRegNo: string | null | undefined): string => {
    if (!bizRegNo) return ''
    const cleaned = bizRegNo.replace(/[^\d*]/g, '')
    if (cleaned.length === 10) {
      return cleaned.replace(/([\d*]{3})([\d*]{2})([\d*]{5})/, '$1-$2-$3')
    }
    return cleaned
  },
}

/**
 * 초를 MM:SS 형식으로 포맷 (음수는 0으로 처리)
 * @example 90 -> "01:30"
 */
export const formatSeconds = (seconds: number): string => {
  const safe = Math.max(0, seconds)
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

// ─── 날짜·시간 변환 유틸 ──────────────────────────────────────────────────────
// 네이밍: ISO 8601 / DB 저장용 Ymd·Ym·YmdHm 토큰 + format / parse / to 접두사

/** 임의 문자열 → 숫자만 남겨 앞 8자리 (YYYYMMDD API 값) */
export const toYmd = (s: string): string => s.replace(/\D/g, '').slice(0, 8)

/** Date 객체 → 'yyyyMMdd' 8자리 문자열 (API/DB 저장 포맷) */
export const toYmdFromDate = (date: Date): string => format(date, DATE_STORAGE_FORMAT)

/** YYYYMMDD(8) → `YYYY.MM.DD`. 8자리 아니면 원문 유지 */
export const formatYmd = (val: string | null | undefined): string => {
  if (!val) return '-'
  if (val.length === 8) return sliceYmdToDotted(val)
  return val
}

/** YYYYMMDDHHMM(12자리 compact) → 시·분만 */
export const parseHm12 = (dt: string): { hour: string; minute: string } => ({
  hour: dt.length >= 10 ? dt.slice(8, 10) : '',
  minute: dt.length >= 12 ? dt.slice(10, 12) : '',
})

/** YYYYMMDDHHMM(12) → `HH:MM` */
export const timeFrom12 = (dt: string | null | undefined): string => {
  if (!dt || dt.length < 12) return ''
  return `${dt.slice(8, 10)}:${dt.slice(10, 12)}`
}

/** YYYYMMDDHHMM(12) → 점 날짜 + `HH:MM` (그리드·카드 한 줄용) */
export const splitYmdHm = (
  dt: string | null | undefined
): { date: string; time: string } => {
  if (!dt || dt.length < 12) return { date: '', time: '' }
  return {
    date: sliceYmdToDotted(dt.slice(0, 8)),
    time: timeFrom12(dt),
  }
}

/** HHMM(4) → `HH:MM` */
export const formatHm = (t: string | null | undefined): string => {
  if (!t) return ''
  return t.length === 4 ? `${t.slice(0, 2)}:${t.slice(2, 4)}` : t
}

/** MMDD(4) → `M월 dd일` (월·일 라벨) */
export const formatMdKo = (monthDay: string | null | undefined): string => {
  if (!monthDay) return ''
  if (monthDay.includes('.')) return monthDay
  if (monthDay.length === 4) {
    const d = parse(monthDay, 'MMdd', new Date(2000, 0, 1))
    if (isValid(d)) return format(d, 'M월 dd일', { locale: ko })
  }
  return monthDay
}

/**
 * 기준 날짜(또는 연도 숫자)가 속한 연도의 1/1 00:00:00 ~ 12/31 00:00:00 반환.
 * @param reference - 기준 Date 객체, 연도 숫자, 또는 생략(당해 연도)
 */
export const getLocalCalendarYearRange = (
  reference?: Date | number,
): { startDate: Date; endDate: Date } => {
  const ref = (() => {
    if (reference === undefined) return new Date()
    if (typeof reference === 'number') return new Date(reference, 0, 1)
    return reference
  })()
  return {
    startDate: startOfDay(startOfYear(ref)),
    endDate: startOfDay(endOfYear(ref)),
  }
}

/**
 * 문자열 잘라내기 (말줄임표 추가)
 */
export const truncate = (
  text: string | null | undefined,
  maxLength: number,
  suffix = '...'
): string => {
  if (!text) return ''
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + suffix
}


