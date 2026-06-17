import * as z from 'zod'

import { parseYYYYMMDD } from '@/shared/lib/format'

/**
 * 공통 검증 스키마 (auth 전용)
 * appUser/src/shared/lib/validation.ts 에서 auth 관련 항목만 이식
 */

const errorMessages = {
  required: '필수 입력 항목입니다',
  email: '유효한 이메일 주소를 입력하세요',
  phone: '유효한 전화번호를 입력하세요',
  minLength: (min: number) => `최소 ${min}자 이상 입력하세요`,
  password: '비밀번호는 8자 이상, 영문/숫자/특수문자를 포함해야 합니다',
  passwordMatch: '비밀번호가 일치하지 않습니다',
}

// 이메일 스키마
export const emailSchema = z
  .string()
  .min(1, errorMessages.required)
  .email(errorMessages.email)

// 비밀번호 스키마 (8~20자, 영문/숫자/특수문자 각 1자 이상, 허용 특수문자 @$!%*#?&)
export const passwordSchema = z
  .string()
  .min(1, errorMessages.required)
  .min(8, errorMessages.minLength(8))
  .max(20, '20자 이내로 입력하세요')
  .regex(
    /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]+$/,
    errorMessages.password
  )

// 전화번호 스키마 (숫자만 11자리)
export const phoneSchema = z
  .string()
  .min(1, errorMessages.required)
  .regex(
    /^(01[0-9]{1})-?([0-9]{3,4})-?([0-9]{4})$/,
    errorMessages.phone
  )

// 로그인 폼 스키마
export const loginFormSchema = z.object({
  email: z.string().min(1, '이메일을 입력해 주세요.').email('이메일 형식이 올바르지 않습니다.'),
  password: z.string().min(1, '비밀번호를 입력해 주세요.'),
  autoLogin: z.boolean().optional(),
})

// 초대 이메일 스키마
export const inviteEmailSchema = z.object({
  clientNameEnglish: z
    .string()
    .min(1, errorMessages.required)
    .regex(/^[a-z0-9]+$/, '영문과 숫자만 입력할 수 있어요.'),
  email: emailSchema,
})

// 회원가입 1단계: 이름 (2~15자)
export const signupNameSchema = z
  .string()
  .min(1, errorMessages.required)
  .min(2, errorMessages.minLength(2))
  .max(15, '15자 이내로 입력하세요')

// 회원가입 1단계 스키마
export const signupStep1Schema = z.object({
  userName: signupNameSchema,
})

// 회원가입 2단계 스키마 (성별)
export const signupStep2Schema = z.object({
  gender: z.enum(['male', 'female'], {
    message: '성별을 선택해 주세요',
  }),
})

const isValidPastBirthDate = (val: string): boolean => {
  const date = parseYYYYMMDD(val)
  if (!date) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return date < today
}

// 회원가입 3단계 스키마 (생년월일 YYYYMMDD)
export const signupStepBirthDateSchema = z.object({
  birthDate: z
    .string()
    .min(1, errorMessages.required)
    .regex(/^\d{8}$/, '생년월일 8자리를 입력해 주세요')
    .refine(isValidPastBirthDate, '오늘 이후 날짜는 입력할 수 없어요'),
})

// 회원가입 step3 스키마 (UI 4단계 — 휴대전화번호, BirthDate 삽입으로 step 번호와 UI 단계 불일치)
export const signupStep3Schema = z.object({
  phoneNumber: phoneSchema,
})

// 회원가입 step4 스키마 (UI 5단계 — 인증번호 6자리, BirthDate 삽입으로 step 번호와 UI 단계 불일치)
export const signupStep4Schema = z.object({
  authCode: z
    .string()
    .length(6, '인증번호 6자리를 입력해 주세요')
    .regex(/^\d{6}$/, '숫자 6자리를 입력해 주세요'),
})

// 이메일 스텝 스키마 (비밀번호 찾기)
export const signupStepEmailSchema = z.object({
  email: emailSchema,
})

// 비밀번호 재설정 스키마
export const resetPwSchema = z.object({
  password: passwordSchema,
  passwordConfirm: z.string().min(1, errorMessages.required),
}).refine((data) => data.password === data.passwordConfirm, {
  message: errorMessages.passwordMatch,
  path: ['passwordConfirm'],
})

// 비밀번호 설정 스키마 (회원가입용)
export const settingPwSchema = z.object({
  password: passwordSchema,
  passwordConfirm: z.string().min(1, errorMessages.required),
}).refine((data) => data.password === data.passwordConfirm, {
  message: errorMessages.passwordMatch,
  path: ['passwordConfirm'],
})
