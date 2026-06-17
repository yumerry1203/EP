/**
 * primitives.ts — 공통 Zod·전화 유틸 테스트
 */
import {
  getPhoneDigits,
  MOBILE_PHONE_FORMATTED_REGEX,
  PHONE_DIGITS_PATTERN,
  phoneSchema,
  validatePhoneFormat,
} from './primitives'

describe('getPhoneDigits', () => {
  it('하이픈을 제거하고 숫자만 반환한다', () => {
    expect(getPhoneDigits('010-1234-5678')).toBe('01012345678')
  })

  it('빈 문자열이면 빈 문자열을 반환한다', () => {
    expect(getPhoneDigits('')).toBe('')
  })
})

describe('validatePhoneFormat', () => {
  it('유효한 11자리 숫자면 null을 반환한다', () => {
    expect(validatePhoneFormat('01012345678')).toBe(null)
  })

  it('빈 문자열이면 에러 메시지를 반환한다', () => {
    expect(validatePhoneFormat('')).toBe('휴대전화번호를 입력해 주세요.')
  })

  it('형식이 틀리면 에러 메시지를 반환한다', () => {
    expect(validatePhoneFormat('123')).toBe('휴대전화번호를 확인해 주세요.')
  })
})

describe('휴대폰 정규식 SSOT (F-5)', () => {
  it('MOBILE_PHONE_FORMATTED_REGEX 는 010·011·016~019 만 허용한다 (012~015 거부)', () => {
    expect(MOBILE_PHONE_FORMATTED_REGEX.test('010-1234-5678')).toBe(true)
    expect(MOBILE_PHONE_FORMATTED_REGEX.test('01012345678')).toBe(true)
    expect(MOBILE_PHONE_FORMATTED_REGEX.test('011-123-4567')).toBe(true)
    expect(MOBILE_PHONE_FORMATTED_REGEX.test('019-1234-5678')).toBe(true)
    // 012~015 (구 페이저·CDMA) 및 유선번호는 거부
    expect(MOBILE_PHONE_FORMATTED_REGEX.test('013-1234-5678')).toBe(false)
    expect(MOBILE_PHONE_FORMATTED_REGEX.test('015-1234-5678')).toBe(false)
    expect(MOBILE_PHONE_FORMATTED_REGEX.test('02-123-4567')).toBe(false)
  })

  it('phoneSchema 도 동일 SSOT 정규식을 사용한다', () => {
    expect(phoneSchema.safeParse('01012345678').success).toBe(true)
    expect(phoneSchema.safeParse('01312345678').success).toBe(false)
  })

  it('PHONE_DIGITS_PATTERN 은 하이픈 없는 숫자만 허용한다', () => {
    expect(PHONE_DIGITS_PATTERN.test('01012345678')).toBe(true)
    expect(PHONE_DIGITS_PATTERN.test('010-1234-5678')).toBe(false)
    expect(PHONE_DIGITS_PATTERN.test('01312345678')).toBe(false)
  })
})
