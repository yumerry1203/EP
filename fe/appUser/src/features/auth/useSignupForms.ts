import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import type {
  Step1Data,
  Step2Data,
  Step3Data,
  Step4Data,
  StepBirthDateData,
  StepEmailData,
} from './types'
import {
  signupStep1Schema,
  signupStep2Schema,
  signupStep3Schema,
  signupStep4Schema,
  signupStepBirthDateSchema,
  signupStepEmailSchema,
} from './validation'

/**
 * 회원가입 전체 스텝 폼 훅
 * - react-hook-form + zod resolver
 * - 아이디 찾기 / 비밀번호 찾기에서도 재사용
 */
export const useSignupForms = (inviteUserName?: string) => {
  const stepEmail = useForm<StepEmailData>({
    resolver: zodResolver(signupStepEmailSchema),
    defaultValues: { email: '' },
    mode: 'onChange',
  })

  const step1 = useForm<Step1Data>({
    resolver: zodResolver(signupStep1Schema),
    defaultValues: { userName: inviteUserName ?? '' },
    mode: 'onChange',
  })

  const step2 = useForm<Step2Data>({
    resolver: zodResolver(signupStep2Schema),
    defaultValues: { gender: undefined },
    mode: 'onChange',
  })

  const stepBirthDate = useForm<StepBirthDateData>({
    resolver: zodResolver(signupStepBirthDateSchema),
    defaultValues: { birthDate: '' },
    mode: 'onChange',
  })

  const step3 = useForm<Step3Data>({
    resolver: zodResolver(signupStep3Schema),
    defaultValues: { phoneNumber: '' },
    mode: 'onChange',
  })

  const step4 = useForm<Step4Data>({
    resolver: zodResolver(signupStep4Schema),
    defaultValues: { authCode: '' },
    mode: 'onChange',
  })

  return { stepEmail, step1, step2, stepBirthDate, step3, step4 }
}
