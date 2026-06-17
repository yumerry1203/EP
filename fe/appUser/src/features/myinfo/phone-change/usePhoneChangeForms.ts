import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

const phoneSchema = z
  .string()
  .min(10, '휴대전화번호를 입력해 주세요')
  .max(11, '올바른 휴대전화번호를 입력해 주세요')
  .regex(/^\d+$/, '숫자만 입력해 주세요')

const authCodeSchema = z
  .string()
  .length(6, '인증번호 6자리를 입력해 주세요')
  .regex(/^\d{6}$/, '숫자 6자리를 입력해 주세요')

export type PhoneFormData = { phoneNumber: string }
export type AuthCodeFormData = { authCode: string }

/**
 * 전화번호 변경 페이지 전용 폼 훅
 * features/auth의 useSignupForms에 의존하지 않는 독립 폼
 */
export const usePhoneChangeForms = () => {
  const phoneForm = useForm<PhoneFormData>({
    resolver: zodResolver(z.object({ phoneNumber: phoneSchema })),
    defaultValues: { phoneNumber: '' },
    mode: 'onChange',
  })

  const authCodeForm = useForm<AuthCodeFormData>({
    resolver: zodResolver(z.object({ authCode: authCodeSchema })),
    defaultValues: { authCode: '' },
    mode: 'onChange',
  })

  return { phoneForm, authCodeForm }
}
