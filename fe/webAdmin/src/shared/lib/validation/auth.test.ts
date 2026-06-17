/**
 * auth.ts — 로그인·찾기·회원가입 등 검증 스키마 테스트
 */
import { startOfDay } from 'date-fns'

import {
  findIdFormSchema,
  findPwFormSchema,
  inviteEmailFormSchema,
  loginFormSchema,
  resetPwFormSchema,
  signUpFormSchema,
} from './auth'

describe('loginFormSchema', () => {
  it('유효한 이메일·비밀번호면 통과한다', () => {
    const result = loginFormSchema.safeParse({
      email: 'test@example.com',
      password: 'password123',
      rememberEmail: false,
    })
    expect(result.success).toBe(true)
  })

  it('이메일 형식이 틀리면 실패한다', () => {
    const result = loginFormSchema.safeParse({
      email: 'invalid',
      password: 'password123',
      rememberEmail: false,
    })
    expect(result.success).toBe(false)
  })

  it('이메일이 비어있으면 실패한다', () => {
    const result = loginFormSchema.safeParse({
      email: '',
      password: 'password123',
      rememberEmail: false,
    })
    expect(result.success).toBe(false)
  })

  it('비밀번호가 비어있으면 실패한다', () => {
    const result = loginFormSchema.safeParse({
      email: 'test@example.com',
      password: '',
      rememberEmail: false,
    })
    expect(result.success).toBe(false)
  })
})

describe('findIdFormSchema', () => {
  it('유효한 이름·전화번호면 통과한다', () => {
    const result = findIdFormSchema.safeParse({
      name: '홍길동',
      tel: '010-1234-5678',
    })
    expect(result.success).toBe(true)
  })

  it('전화번호 형식이 틀리면 실패한다', () => {
    const result = findIdFormSchema.safeParse({
      name: '홍길동',
      tel: 'invalid',
    })
    expect(result.success).toBe(false)
  })
})

describe('findPwFormSchema', () => {
  it('유효한 이메일·전화번호면 통과한다', () => {
    const result = findPwFormSchema.safeParse({
      email: 'test@example.com',
      tel: '010-1234-5678',
    })
    expect(result.success).toBe(true)
  })
})

describe('resetPwFormSchema', () => {
  it('동일한 8자 이상 비밀번호면 통과한다', () => {
    const result = resetPwFormSchema.safeParse({
      newPassword: 'Test1234!@',
      confirmPassword: 'Test1234!@',
    })
    expect(result.success).toBe(true)
  })

  it('서버 허용 특수문자(@$!%*#?&)만 포함하면 통과한다', () => {
    const result = resetPwFormSchema.safeParse({
      newPassword: 'Test1234@',
      confirmPassword: 'Test1234@',
    })
    expect(result.success).toBe(true)
  })

  it('범위 밖 특수문자(^)가 있으면 실패한다', () => {
    const result = resetPwFormSchema.safeParse({
      newPassword: 'Test1234^',
      confirmPassword: 'Test1234^',
    })
    expect(result.success).toBe(false)
  })

  it('비밀번호가 일치하지 않으면 실패한다', () => {
    const result = resetPwFormSchema.safeParse({
      newPassword: 'Test1234!@',
      confirmPassword: 'Different1!',
    })
    expect(result.success).toBe(false)
  })
})

describe('inviteEmailFormSchema', () => {
  it('유효한 회사 영문명·이메일이면 통과한다', () => {
    const result = inviteEmailFormSchema.safeParse({
      clientNameEnglish: 'fingate',
      email: 'invite@test.com',
    })
    expect(result.success).toBe(true)
  })

  it('회사 영문명이 비어 있으면 실패한다', () => {
    const result = inviteEmailFormSchema.safeParse({
      clientNameEnglish: '',
      email: 'invite@test.com',
    })
    expect(result.success).toBe(false)
  })

  it('회사 영문명에 대문자나 특수문자가 있으면 실패한다', () => {
    const result = inviteEmailFormSchema.safeParse({
      clientNameEnglish: 'FinGate!',
      email: 'invite@test.com',
    })
    expect(result.success).toBe(false)
  })
})

describe('signUpFormSchema', () => {
  const validBase = {
    phoneNumber: '010-1234-5678',
    authCode: '',
    userName: '홍길동',
    email: 'test@example.com',
    password: 'Test1234!@',
    confirmPassword: 'Test1234!@',
    termsAgreeList: [1, 2],
    birthDate: new Date(2000, 0, 1), // 2000-01-01 (과거)
    gender: 'M' as const,
  }

  it('유효한 필수 필드면 통과한다', () => {
    const result = signUpFormSchema.safeParse(validBase)
    expect(result.success).toBe(true)
  })

  it('전화번호 형식이 틀리면 실패한다', () => {
    const result = signUpFormSchema.safeParse({
      ...validBase,
      phoneNumber: 'invalid',
    })
    expect(result.success).toBe(false)
  })

  it('이름이 2자 미만이면 실패한다', () => {
    const result = signUpFormSchema.safeParse({
      ...validBase,
      userName: '홍',
    })
    expect(result.success).toBe(false)
  })

  it('약관 미동의여도 스키마 자체는 통과한다', () => {
    const result = signUpFormSchema.safeParse({
      ...validBase,
      termsAgreeList: [],
    })
    expect(result.success).toBe(true)
  })

  it('성별 미선택 시 실패한다', () => {
    const result = signUpFormSchema.safeParse({
      ...validBase,
      gender: undefined,
    })
    expect(result.success).toBe(false)
  })

  it('비밀번호 확인이 비밀번호와 다르면 실패한다', () => {
    const result = signUpFormSchema.safeParse({
      ...validBase,
      confirmPassword: 'Different1!',
    })
    expect(result.success).toBe(false)
  })

  it('생년월일이 오늘이면 실패한다', () => {
    const today = new Date()
    today.setHours(12, 0, 0, 0)
    const result = signUpFormSchema.safeParse({
      ...validBase,
      birthDate: today,
    })
    expect(result.success).toBe(false)
  })

  it('생년월일이 미래면 실패한다', () => {
    const future = new Date()
    future.setDate(future.getDate() + 7)
    const result = signUpFormSchema.safeParse({
      ...validBase,
      birthDate: future,
    })
    expect(result.success).toBe(false)
  })

  it('생년월일이 오늘 자정(00:00:00) 경계도 실패한다', () => {
    const todayMidnight = startOfDay(new Date())
    const result = signUpFormSchema.safeParse({
      ...validBase,
      birthDate: todayMidnight,
    })
    expect(result.success).toBe(false)
  })
})
