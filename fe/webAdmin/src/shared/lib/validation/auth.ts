/**
 * 인증 도메인 검증 스키마
 * 로그인, 회원가입, 아이디/비밀번호 찾기, 마이페이지 변경 등
 */
import { isBefore, startOfDay } from 'date-fns'
import * as z from 'zod'

import { MOBILE_PHONE_FORMATTED_REGEX, PASSWORD_SPECIAL_CHARS_REGEX } from './primitives'

/** 비밀번호 특수문자 집합 — primitives SSOT 공유(체크리스트 ↔ 스키마 단일 출처, F-1) */
const PASSWORD_SPECIAL = PASSWORD_SPECIAL_CHARS_REGEX.source

/** 비밀번호 8~20자 (재설정/마이페이지용) */
const password8to20Schema = z
  .string()
  .min(1, '필수 입력 항목입니다')
  .min(8, '8자 이상 입력하세요')
  .max(20, '20자 이내로 입력하세요')
  .regex(
    new RegExp(
      `^(?=.*[A-Za-z])(?=.*\\d)(?=.*${PASSWORD_SPECIAL})[A-Za-z\\d${PASSWORD_SPECIAL.slice(1, -1)}]+$`
    ),
    '영문, 숫자, 특수문자를 포함해야 합니다'
  )

/** 로그인 폼 스키마 (app과 동일한 메시지·UI 검증용) */
export const loginFormSchema = z.object({
  email: z
    .string()
    .min(1, '이메일을 입력해 주세요.')
    .email('이메일 형식이 올바르지 않습니다.'),
  password: z.string().min(1, '비밀번호를 입력해 주세요.'),
  rememberEmail: z.boolean().optional(),
})
export type LoginFormData = z.infer<typeof loginFormSchema>

/** 아이디 찾기 폼 */
export const findIdFormSchema = z.object({
  name: z.string().min(1, '이름을 입력해 주세요.'),
  tel: z.string().min(1, '휴대전화번호를 확인해 주세요.').regex(MOBILE_PHONE_FORMATTED_REGEX, '휴대전화번호를 확인해 주세요.'),
  num: z.string().optional(),
})
export type FindIdFormData = z.infer<typeof findIdFormSchema>

/** 비밀번호 찾기 폼 */
export const findPwFormSchema = z.object({
  email: z.string().min(1, '이메일 주소를 다시 확인해 주세요.').email('이메일 주소를 다시 확인해 주세요.'),
  tel: z.string().min(1, '휴대전화번호를 확인해 주세요.').regex(MOBILE_PHONE_FORMATTED_REGEX, '휴대전화번호를 확인해 주세요.'),
  num: z.string().optional(),
})
export type FindPwFormData = z.infer<typeof findPwFormSchema>

/** 비밀번호 재설정 폼 (ResetPw) */
export const resetPwFormSchema = z
  .object({
    newPassword: password8to20Schema,
    confirmPassword: z.string().min(1, '8~20자 이내로 입력해주세요.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: '비밀번호가 일치하지 않습니다.',
    path: ['confirmPassword'],
  })
export type ResetPwFormData = z.infer<typeof resetPwFormSchema>

/** 초대 정보 확인 폼 (회사 영문명 + 초대 이메일) */
export const inviteEmailFormSchema = z.object({
  clientNameEnglish: z
    .string()
    .min(1, '회사 영문명을 입력해 주세요.')
    .max(200, '회사 영문명은 200자 이내로 입력해 주세요.')
    .regex(/^[a-z0-9]+$/, '영문,숫자 외의 언어는 입력할 수 없어요.'),
  email: z.string().min(1, '이메일 형식을 확인해 주세요.').email('이메일 형식을 확인해 주세요.'),
})
export type InviteEmailFormData = z.infer<typeof inviteEmailFormSchema>

/** 회원가입 폼 스키마 */
export const signUpFormSchema = z
  .object({
    phoneNumber: z.string().min(1, '휴대전화번호를 확인해 주세요.').regex(MOBILE_PHONE_FORMATTED_REGEX, '휴대전화 형식이 올바르지 않습니다. (예: 01012345678)'),
    authCode: z.string().optional(),
    userName: z.string().min(1, '이름을 입력해 주세요.').min(2, '2자 이상 입력해 주세요.').max(15, '15자 이내로 입력해 주세요.'),
    email: z.string().min(1, '이메일 주소를 입력해 주세요.').email('이메일 형식이 올바르지 않습니다.'),
    password: password8to20Schema,
    confirmPassword: z.string().min(1, '8~20자 이내로 입력해주세요.'),
    termsAll: z.boolean().optional(),
    termsAgreeList: z.array(z.number()),
    bizRegNo: z.string().optional(),
    clientName: z.string().optional(),
    repTelNo: z.string().optional(),
    zipCode: z.string().optional(),
    addr: z.string().optional(),
    addrDetail: z.string().optional(),
    /** 생년월일 — 오늘 포함 이후 날짜 불가 (DatePicker maxDate로 일차 제어, refine으로 안전망) */
    birthDate: z
      .date({ message: '생년월일을 선택하세요.' })
      .refine((d) => isBefore(d, startOfDay(new Date())), {
        message: '오늘 이후 날짜는 선택할 수 없어요.',
      }),
    gender: z.enum(['M', 'F'], { message: '성별을 선택해 주세요.' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: '비밀번호가 일치하지 않습니다.',
    path: ['confirmPassword'],
  })
export type SignUpFormDataZ = z.infer<typeof signUpFormSchema>

/** 마이페이지 회원정보 폼 */
const nameRequiredMessage = '수정할 이름을 입력해 주세요. (2-15자 이내)'
export const userInfoFormSchema = z.object({
  userName: z
    .string()
    .min(1, nameRequiredMessage)
    .min(2, nameRequiredMessage)
    .max(15, nameRequiredMessage),
  email: z.string().optional(),
  /** 휴대전화번호 — 표시 전용 (변경은 별도 팝업). 검증 없음 */
  mobileNo: z.string().optional(),
  /** 생년월일 — 회원가입과 동일: 오늘 포함 이후 불가 (DatePicker maxDate로 일차 제어, refine으로 안전망) */
  birthDate: z
    .date({ message: '생년월일을 선택하세요.' })
    .refine((d) => isBefore(d, startOfDay(new Date())), {
      message: '오늘 이후 날짜는 선택할 수 없어요.',
    }),
  /** 공통코드 GENDER codeId (RadioCard valueType code) */
  gender: z.string().min(1, '성별을 선택하세요.'),
})
export type UserInfoFormData = z.infer<typeof userInfoFormSchema>

/** 마이페이지 비밀번호 변경 폼 */
export const mypagePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, '현재 비밀번호를 입력하세요'),
    newPassword: password8to20Schema,
    confirmPassword: z.string().min(1, '8~20자 이내로 입력해주세요.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: '비밀번호가 일치하지 않습니다.',
    path: ['confirmPassword'],
  })
export type MypagePasswordFormData = z.infer<typeof mypagePasswordFormSchema>
