/**
 * 공통 기본 검증 스키마 — 도메인에 독립적인 재사용 가능한 Zod 프리미티브
 */
import * as z from 'zod'

import { formatPhone } from '../format'

export const errorMessages = {
  required: '필수 입력 항목입니다',
  email: '유효한 이메일 주소를 입력하세요',
  mobileNo: '유효한 전화번호를 입력하세요',
  url: '유효한 URL을 입력하세요',
  minLength: (min: number) => `최소 ${min}자 이상 입력하세요`,
  maxLength: (max: number) => `최대 ${max}자까지 입력 가능합니다`,
  min: (min: number) => `${min} 이상의 값을 입력하세요`,
  max: (max: number) => `${max} 이하의 값을 입력하세요`,
  password: '비밀번호는 8자 이상, 영문/숫자/특수문자를 포함해야 합니다',
  passwordMatch: '비밀번호가 일치하지 않습니다',
  businessNumber: '유효한 사업자등록번호를 입력하세요',
}

export const emailSchema = z.string().min(1, errorMessages.required).email(errorMessages.email)

/** 서버 허용 특수문자 집합 SSOT (4경로 비밀번호 정책: @$!%*#?& 만 허용 — server-docs 2026-06-08) */
export const PASSWORD_SPECIAL_CHARS_REGEX = /[@$!%*#?&]/

export const passwordSchema = z
  .string()
  .min(1, errorMessages.required)
  .min(8, errorMessages.minLength(8))
  .regex(
    new RegExp(
      `^(?=.*[A-Za-z])(?=.*\\d)(?=.*${PASSWORD_SPECIAL_CHARS_REGEX.source})[A-Za-z\\d${PASSWORD_SPECIAL_CHARS_REGEX.source}]`
    ),
    errorMessages.password
  )

/**
 * 휴대폰 번호(하이픈 선택) 형식 SSOT — 010·011·016~019 + 3~4자리 + 4자리.
 * 휴대폰 전용 폼(회원가입·아이디/비밀번호 찾기·구성원 초대)이 공유한다.
 * 유선번호를 포함하는 회사 대표전화(repTelNo)는 company.ts 의 별도 패턴 사용(F-5).
 */
export const MOBILE_PHONE_FORMATTED_REGEX = /^01(0|1|6|7|8|9)-?\d{3,4}-?\d{4}$/

/** 휴대폰 숫자만(하이픈 없음) 형식 SSOT — 010·011·016~019 + 7~8자리. API 전송·인증 발송 전 검증용 */
export const PHONE_DIGITS_PATTERN = /^01(0|1|6|7|8|9)\d{7,8}$/

/** 전화번호 검증 (010-1234-5678 또는 01012345678) */
export const phoneSchema = z
  .string()
  .min(1, errorMessages.required)
  .regex(MOBILE_PHONE_FORMATTED_REGEX, errorMessages.mobileNo)

/** 하이픈 제거 후 숫자만 반환 (API 전송용) */
export const getPhoneDigits = (tel: string): string => formatPhone.unformat(tel)

/**
 * 숫자만 있는 휴대폰 형식 검증 (인증 발송 전 등)
 * @returns 에러 메시지 또는 null(유효)
 */
export const validatePhoneFormat = (digits: string): string | null => {
  if (!digits || digits.length === 0) return '휴대전화번호를 입력해 주세요.'
  if (!PHONE_DIGITS_PATTERN.test(digits)) return '휴대전화번호를 확인해 주세요.'
  return null
}

export interface PasswordRequirement {
  id: string
  label: string
  check: (password: string) => boolean
}

export const PASSWORD_REQUIREMENTS: PasswordRequirement[] = [
  { id: 'lowercase', label: '영문', check: (pw) => /[a-zA-Z]/.test(pw) },
  { id: 'number', label: '숫자', check: (pw) => /[0-9]/.test(pw) },
  { id: 'length', label: '8자~20자 이상', check: (pw) => pw.length >= 8 && pw.length <= 20 },
  { id: 'uppercase', label: '특수문자', check: (pw) => PASSWORD_SPECIAL_CHARS_REGEX.test(pw) },
]
