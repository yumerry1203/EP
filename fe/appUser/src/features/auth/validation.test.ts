import {
  emailSchema,
  inviteEmailSchema,
  loginFormSchema,
  passwordSchema,
  phoneSchema,
  resetPwSchema,
  settingPwSchema,
  signupNameSchema,
  signupStep1Schema,
  signupStep2Schema,
  signupStep3Schema,
  signupStep4Schema,
  signupStepBirthDateSchema,
  signupStepEmailSchema,
} from './validation'

describe('emailSchema', () => {
  it('유효한 이메일 통과', () => {
    expect(emailSchema.safeParse('user@example.com').success).toBe(true)
  })

  it('빈 문자열 실패', () => {
    expect(emailSchema.safeParse('').success).toBe(false)
  })

  it('이메일 형식 아닌 경우 실패', () => {
    expect(emailSchema.safeParse('not-email').success).toBe(false)
  })
})

describe('passwordSchema', () => {
  it('영문+숫자+특수문자 8자 이상 통과', () => {
    expect(passwordSchema.safeParse('Test1234!').success).toBe(true)
  })

  it('빈 문자열 실패', () => {
    expect(passwordSchema.safeParse('').success).toBe(false)
  })

  it('8자 미만 실패', () => {
    expect(passwordSchema.safeParse('Ab1!').success).toBe(false)
  })

  it('특수문자 없으면 실패', () => {
    expect(passwordSchema.safeParse('Test12345').success).toBe(false)
  })

  it('서버 허용 특수문자(@$!%*#?&)만 포함하면 통과', () => {
    expect(passwordSchema.safeParse('Test1234@').success).toBe(true)
  })

  it('범위 밖 특수문자(^) 거부', () => {
    expect(passwordSchema.safeParse('Test1234^').success).toBe(false)
  })

  it('21자 이상 거부', () => {
    expect(passwordSchema.safeParse('Test1234@abcdefghijkl').success).toBe(false)
  })

  it('숫자 없으면 실패', () => {
    expect(passwordSchema.safeParse('Testtest!').success).toBe(false)
  })
})

describe('phoneSchema', () => {
  it('11자리 전화번호 통과', () => {
    expect(phoneSchema.safeParse('01012345678').success).toBe(true)
  })

  it('하이픈 포함 통과', () => {
    expect(phoneSchema.safeParse('010-1234-5678').success).toBe(true)
  })

  it('빈 문자열 실패', () => {
    expect(phoneSchema.safeParse('').success).toBe(false)
  })

  it('잘못된 형식 실패', () => {
    expect(phoneSchema.safeParse('1234567').success).toBe(false)
  })
})

describe('loginFormSchema', () => {
  it('유효한 로그인 데이터 통과', () => {
    const result = loginFormSchema.safeParse({
      email: 'user@example.com',
      password: 'password123',
    })
    expect(result.success).toBe(true)
  })

  it('이메일 빈 문자열 실패', () => {
    const result = loginFormSchema.safeParse({
      email: '',
      password: 'password123',
    })
    expect(result.success).toBe(false)
  })

  it('autoLogin 옵셔널', () => {
    const result = loginFormSchema.safeParse({
      email: 'user@example.com',
      password: 'password123',
      autoLogin: true,
    })
    expect(result.success).toBe(true)
  })
})

describe('signupStep1Schema', () => {
  it('2자 이상 이름 통과', () => {
    expect(signupStep1Schema.safeParse({ userName: '홍길동' }).success).toBe(true)
  })

  it('1자 이름 실패', () => {
    expect(signupStep1Schema.safeParse({ userName: '홍' }).success).toBe(false)
  })
})

describe('signupStep2Schema', () => {
  it('male/female 통과', () => {
    expect(signupStep2Schema.safeParse({ gender: 'male' }).success).toBe(true)
    expect(signupStep2Schema.safeParse({ gender: 'female' }).success).toBe(true)
  })

  it('잘못된 값 실패', () => {
    expect(signupStep2Schema.safeParse({ gender: 'other' }).success).toBe(false)
  })
})

describe('signupStepBirthDateSchema', () => {
  it('과거 생년월일 8자리 통과', () => {
    expect(signupStepBirthDateSchema.safeParse({ birthDate: '19900101' }).success).toBe(true)
  })

  it('8자리 미만 실패', () => {
    expect(signupStepBirthDateSchema.safeParse({ birthDate: '199001' }).success).toBe(false)
  })

  it('미래 날짜 실패', () => {
    const future = new Date()
    future.setFullYear(future.getFullYear() + 1)
    const y = future.getFullYear()
    const m = String(future.getMonth() + 1).padStart(2, '0')
    const d = String(future.getDate()).padStart(2, '0')
    expect(signupStepBirthDateSchema.safeParse({ birthDate: `${y}${m}${d}` }).success).toBe(false)
  })
})

describe('signupStep4Schema', () => {
  it('6자리 숫자 통과', () => {
    expect(signupStep4Schema.safeParse({ authCode: '123456' }).success).toBe(true)
  })

  it('5자리 실패', () => {
    expect(signupStep4Schema.safeParse({ authCode: '12345' }).success).toBe(false)
  })

  it('문자 포함 실패', () => {
    expect(signupStep4Schema.safeParse({ authCode: '12345a' }).success).toBe(false)
  })
})

describe('resetPwSchema', () => {
  it('비밀번호 일치 시 통과', () => {
    const result = resetPwSchema.safeParse({
      password: 'Test1234!',
      passwordConfirm: 'Test1234!',
    })
    expect(result.success).toBe(true)
  })

  it('비밀번호 불일치 시 실패', () => {
    const result = resetPwSchema.safeParse({
      password: 'Test1234!',
      passwordConfirm: 'Different1!',
    })
    expect(result.success).toBe(false)
  })
})

describe('inviteEmailSchema', () => {
  it('유효한 이메일 객체 통과', () => {
    expect(
      inviteEmailSchema.safeParse({ clientNameEnglish: 'company1', email: 'invite@test.com' })
        .success,
    ).toBe(true)
  })

  it('빈 이메일 실패', () => {
    expect(
      inviteEmailSchema.safeParse({ clientNameEnglish: 'company1', email: '' }).success,
    ).toBe(false)
  })

  it('잘못된 이메일 형식 실패', () => {
    expect(
      inviteEmailSchema.safeParse({ clientNameEnglish: 'company1', email: 'not-email' }).success,
    ).toBe(false)
  })

  it('빈 clientNameEnglish 실패', () => {
    expect(
      inviteEmailSchema.safeParse({ clientNameEnglish: '', email: 'invite@test.com' }).success,
    ).toBe(false)
  })

  it('clientNameEnglish 영문/숫자 외 문자 실패', () => {
    expect(
      inviteEmailSchema.safeParse({ clientNameEnglish: 'Company-1', email: 'invite@test.com' })
        .success,
    ).toBe(false)
  })
})

describe('signupNameSchema', () => {
  it('2자 이상 통과', () => {
    expect(signupNameSchema.safeParse('홍길동').success).toBe(true)
  })

  it('2자 통과', () => {
    expect(signupNameSchema.safeParse('홍길').success).toBe(true)
  })

  it('1자 실패', () => {
    expect(signupNameSchema.safeParse('홍').success).toBe(false)
  })

  it('빈 문자열 실패', () => {
    expect(signupNameSchema.safeParse('').success).toBe(false)
  })
})

describe('signupStep3Schema', () => {
  it('유효한 전화번호 통과', () => {
    expect(signupStep3Schema.safeParse({ phoneNumber: '01012345678' }).success).toBe(true)
  })

  it('하이픈 포함 통과', () => {
    expect(signupStep3Schema.safeParse({ phoneNumber: '010-1234-5678' }).success).toBe(true)
  })

  it('잘못된 전화번호 실패', () => {
    expect(signupStep3Schema.safeParse({ phoneNumber: '123' }).success).toBe(false)
  })

  it('빈 문자열 실패', () => {
    expect(signupStep3Schema.safeParse({ phoneNumber: '' }).success).toBe(false)
  })
})

describe('signupStepEmailSchema', () => {
  it('유효한 이메일 객체 통과', () => {
    expect(signupStepEmailSchema.safeParse({ email: 'find@test.com' }).success).toBe(true)
  })

  it('빈 이메일 실패', () => {
    expect(signupStepEmailSchema.safeParse({ email: '' }).success).toBe(false)
  })
})

describe('settingPwSchema', () => {
  it('비밀번호 일치 시 통과', () => {
    const result = settingPwSchema.safeParse({
      password: 'Test1234!',
      passwordConfirm: 'Test1234!',
    })
    expect(result.success).toBe(true)
  })

  it('비밀번호 불일치 시 실패', () => {
    const result = settingPwSchema.safeParse({
      password: 'Test1234!',
      passwordConfirm: 'Different1!',
    })
    expect(result.success).toBe(false)
  })

  it('비밀번호 규칙 위반 시 실패', () => {
    const result = settingPwSchema.safeParse({
      password: 'short',
      passwordConfirm: 'short',
    })
    expect(result.success).toBe(false)
  })

  it('확인 비밀번호 빈 문자열 실패', () => {
    const result = settingPwSchema.safeParse({
      password: 'Test1234!',
      passwordConfirm: '',
    })
    expect(result.success).toBe(false)
  })
})
