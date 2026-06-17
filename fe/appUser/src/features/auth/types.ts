import type { z } from 'zod'

import type {
  inviteEmailSchema,
  loginFormSchema,
  resetPwSchema,
  settingPwSchema,
  signupStep1Schema,
  signupStep2Schema,
  signupStep3Schema,
  signupStep4Schema,
  signupStepBirthDateSchema,
  signupStepEmailSchema,
} from './validation'

// ---- 로그인 ----
export type LoginFormData = z.infer<typeof loginFormSchema>

// ---- 회원가입 스텝 ----
export type Step1Data = z.infer<typeof signupStep1Schema>
export type Step2Data = z.infer<typeof signupStep2Schema>
export type StepBirthDateData = z.infer<typeof signupStepBirthDateSchema>
export type Step3Data = z.infer<typeof signupStep3Schema>
export type Step4Data = z.infer<typeof signupStep4Schema>
export type StepEmailData = z.infer<typeof signupStepEmailSchema>

// ---- 초대 이메일 ----
export type InviteEmailFormData = z.infer<typeof inviteEmailSchema>

// ---- 비밀번호 찾기/재설정 ----
export type ResetPwData = z.infer<typeof resetPwSchema>
export type SettingPwData = z.infer<typeof settingPwSchema>

