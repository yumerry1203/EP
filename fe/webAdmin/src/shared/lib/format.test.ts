/**
 * 포맷팅 유틸 테스트 (format.ts)
 */
import {
  formatDate,
  formatMdKo,
  formatNumber,
  formatPhone,
  formatSeconds,
  formatYmd,
  truncate,
} from './format'

// ─── formatNumber ────────────────────────────────────────────────────────────

describe('formatNumber.withComma', () => {
  it('숫자를 천단위 구분자로 변환한다', () => {
    expect(formatNumber.withComma(1234567)).toBe('1,234,567')
  })
  it('문자열 숫자도 처리한다', () => {
    expect(formatNumber.withComma('9876543')).toBe('9,876,543')
  })
  it('null/undefined는 빈 문자열을 반환한다', () => {
    expect(formatNumber.withComma(null)).toBe('')
    expect(formatNumber.withComma(undefined)).toBe('')
    expect(formatNumber.withComma('')).toBe('')
  })
  it('NaN은 빈 문자열을 반환한다', () => {
    expect(formatNumber.withComma('abc')).toBe('')
  })
  it('0은 "0"을 반환한다', () => {
    expect(formatNumber.withComma(0)).toBe('0')
  })
})

describe('formatNumber.currency', () => {
  it('금액에 원 단위를 붙인다', () => {
    expect(formatNumber.currency(1000)).toBe('1,000원')
  })
  it('null은 빈 문자열을 반환한다', () => {
    expect(formatNumber.currency(null)).toBe('')
  })
})

describe('formatNumber.percent', () => {
  it('0.1234 → "12.34%"', () => {
    expect(formatNumber.percent(0.1234)).toBe('12.34%')
  })
  it('소수점 자리수 지정', () => {
    expect(formatNumber.percent(0.5, 0)).toBe('50%')
  })
  it('null은 빈 문자열을 반환한다', () => {
    expect(formatNumber.percent(null)).toBe('')
  })
})

describe('formatNumber.fileSize', () => {
  it('0 또는 null은 "0 B"를 반환한다', () => {
    expect(formatNumber.fileSize(0)).toBe('0 B')
    expect(formatNumber.fileSize(null)).toBe('0 B')
  })
  it('1024는 "1.00 KB"를 반환한다', () => {
    expect(formatNumber.fileSize(1024)).toBe('1.00 KB')
  })
  it('1048576은 "1.00 MB"를 반환한다', () => {
    expect(formatNumber.fileSize(1024 * 1024)).toBe('1.00 MB')
  })
})

// ─── formatPhone ─────────────────────────────────────────────────────────────

describe('formatPhone.format', () => {
  it('11자리 휴대폰 번호를 포맷한다', () => {
    expect(formatPhone.format('01012345678')).toBe('010-1234-5678')
  })
  it('이미 하이픈이 있는 번호도 처리한다', () => {
    expect(formatPhone.format('010-1234-5678')).toBe('010-1234-5678')
  })
  it('10자리 번호를 포맷한다 (3-3-4 패턴)', () => {
    expect(formatPhone.format('0312345678')).toBe('031-234-5678')
  })
  it('null/빈 문자열은 빈 문자열을 반환한다', () => {
    expect(formatPhone.format(null)).toBe('')
    expect(formatPhone.format('')).toBe('')
  })
  it('서버에서 내려온 마스킹 휴대폰(11자리)을 보존하며 포맷한다', () => {
    expect(formatPhone.format('010****5678')).toBe('010-****-5678')
  })
  it('서버에서 내려온 마스킹 휴대폰에 하이픈이 섞여 있어도 포맷한다', () => {
    expect(formatPhone.format('010-****-5678')).toBe('010-****-5678')
  })
})

describe('formatPhone.mask', () => {
  it('가운데 4자리를 마스킹한다', () => {
    expect(formatPhone.mask('01012345678')).toBe('010-****-5678')
  })
  it('null은 빈 문자열을 반환한다', () => {
    expect(formatPhone.mask(null)).toBe('')
  })
})

describe('formatPhone.unformat', () => {
  it('하이픈을 제거한다', () => {
    expect(formatPhone.unformat('010-1234-5678')).toBe('01012345678')
  })
})

// ─── formatSeconds ───────────────────────────────────────────────────────────

describe('formatSeconds', () => {
  it('90초 → "01:30"', () => {
    expect(formatSeconds(90)).toBe('01:30')
  })
  it('0초 → "00:00"', () => {
    expect(formatSeconds(0)).toBe('00:00')
  })
  it('59초 → "00:59"', () => {
    expect(formatSeconds(59)).toBe('00:59')
  })
  it('3600초 → "60:00"', () => {
    expect(formatSeconds(3600)).toBe('60:00')
  })
})

// ─── formatYmd ───────────────────────────────────────────────────────────────

describe('formatYmd', () => {
  it('YYYYMMDD → YYYY.MM.DD 변환', () => {
    expect(formatYmd('20240301')).toBe('2024.03.01')
  })
  it('null/undefined는 "-"를 반환한다', () => {
    expect(formatYmd(null)).toBe('-')
    expect(formatYmd(undefined)).toBe('-')
  })
  it('8자리가 아닌 경우 원본을 반환한다', () => {
    expect(formatYmd('2024-03-01')).toBe('2024-03-01')
  })
})

// ─── formatMdKo ─────────────────────────────────────────────────────────────

describe('formatMdKo', () => {
  it('4자리 MMDD → "M월 dd일"', () => {
    expect(formatMdKo('1103')).toBe('11월 03일')
  })
  it('점이 포함된 값은 그대로 반환한다', () => {
    expect(formatMdKo('04.01')).toBe('04.01')
  })
  it('null/undefined는 빈 문자열', () => {
    expect(formatMdKo(null)).toBe('')
    expect(formatMdKo(undefined)).toBe('')
  })
})

// ─── truncate ────────────────────────────────────────────────────────────────

describe('truncate', () => {
  it('maxLength 초과 시 말줄임표를 추가한다', () => {
    expect(truncate('Hello World', 5)).toBe('Hello...')
  })
  it('maxLength 이하면 원본 반환', () => {
    expect(truncate('Hi', 5)).toBe('Hi')
  })
  it('suffix 커스텀', () => {
    expect(truncate('Hello World', 5, '…')).toBe('Hello…')
  })
  it('null/undefined는 빈 문자열을 반환한다', () => {
    expect(truncate(null, 5)).toBe('')
  })
})

// ─── formatDate ──────────────────────────────────────────────────────────────

describe('formatDate.format', () => {
  it('YYYYMMDD 형식 문자열을 yyyy-MM-dd로 변환한다', () => {
    expect(formatDate.format('20240301')).toBe('2024-03-01')
  })
  it('yyyy.MM.dd HH:mm:ss 문자열을 파싱해 포맷한다', () => {
    expect(formatDate.format('2026.03.30 13:26:18', 'yyyy.MM.dd HH:mm:ss')).toBe(
      '2026.03.30 13:26:18'
    )
  })
  it('yyyy.MM.dd 문자열을 파싱한다', () => {
    expect(formatDate.format('2026.03.30', 'yyyy-MM-dd')).toBe('2026-03-30')
  })
  it('ISO 문자열(오프셋 포함)을 파싱한다', () => {
    expect(formatDate.format('2024-06-15T15:00:00+09:00', 'yyyy-MM-dd')).toBe('2024-06-15')
  })
  it('파싱 불가 문자열은 빈 문자열을 반환한다', () => {
    expect(formatDate.format('not-a-date')).toBe('')
  })
  it('null/undefined는 빈 문자열을 반환한다', () => {
    expect(formatDate.format(null)).toBe('')
    expect(formatDate.format(undefined)).toBe('')
  })
})

describe('formatDate.dottedDate', () => {
  it('YYYYMMDD → yyyy.MM.dd, 빈 값은 "-"', () => {
    expect(formatDate.dottedDate('20240301')).toBe('2024.03.01')
    expect(formatDate.dottedDate(null)).toBe('-')
    expect(formatDate.dottedDate(undefined)).toBe('-')
  })
})

describe('formatDate.dottedDatetime', () => {
  it('점 구분 날짜·시간을 그대로 표시 형식으로 맞춘다', () => {
    expect(formatDate.dottedDatetime('2026.03.30 13:26:18')).toBe('2026.03.30 13:26:18')
  })
  it('null/undefined는 "-"', () => {
    expect(formatDate.dottedDatetime(null)).toBe('-')
  })
})

describe('formatDate.toYYYYMMDD', () => {
  it('Date → YYYYMMDD', () => {
    expect(formatDate.toYYYYMMDD(new Date('2024-03-01'))).toBe('20240301')
  })
  it('이미 YYYYMMDD 형식이면 그대로 반환', () => {
    expect(formatDate.toYYYYMMDD('20240301')).toBe('20240301')
  })
  it('null/undefined는 빈 문자열을 반환한다', () => {
    expect(formatDate.toYYYYMMDD(null)).toBe('')
  })
})

describe('formatDate.toApiYYYYMMDDHHMIFromYmd', () => {
  it('8자 YMD + 시·분 → 12자리 숫자', () => {
    expect(formatDate.toApiYYYYMMDDHHMIFromYmd('20240301', '09', '30')).toBe('202403010930')
  })
  it('한 자리 시·분은 0 패딩', () => {
    expect(formatDate.toApiYYYYMMDDHHMIFromYmd('20240301', '9', '5')).toBe('202403010905')
  })
  it('8자 YMD가 아니면 빈 문자열', () => {
    expect(formatDate.toApiYYYYMMDDHHMIFromYmd('202403', '09', '30')).toBe('')
  })
})

describe('formatDate.toApiYYYYMMDDHHMM', () => {
  it('Date + 시·분 → YYYYMMDDHHmm (12자)', () => {
    expect(
      formatDate.toApiYYYYMMDDHHMM(new Date('2024-03-01'), '09', '30')
    ).toBe('202403010930')
  })
  it('한 자리 시·분은 0 패딩', () => {
    expect(
      formatDate.toApiYYYYMMDDHHMM(new Date('2024-03-01'), '9', '5')
    ).toBe('202403010905')
  })
  it('date 없으면 빈 문자열', () => {
    expect(formatDate.toApiYYYYMMDDHHMM(undefined, '09', '30')).toBe('')
  })
})

describe('formatDate.parseYYYYMMDD', () => {
  it('유효한 YYYYMMDD → Date 반환', () => {
    const result = formatDate.parseYYYYMMDD('20240301')
    expect(result).toBeInstanceOf(Date)
  })
  it('null/undefined → undefined 반환', () => {
    expect(formatDate.parseYYYYMMDD(null)).toBeUndefined()
    expect(formatDate.parseYYYYMMDD('')).toBeUndefined()
  })
})

