import { memberEditFormSchema } from './memberEditSchema'

describe('memberEditFormSchema', () => {
  const validBase = {
    email: 'test@example.com',
    userName: '홍길동',
    mobileNo: '010-1234-5678',
    gender: 'M',
    userRole: 'A',
    orgnzName: '개발팀',
    officePosition: 'IN',
    officeDuty: 'ST',
  }

  it('직급·직책 포함 시 유효', () => {
    expect(memberEditFormSchema.safeParse(validBase).success).toBe(true)
  })

  it('직급 미선택 시 invalid', () => {
    const result = memberEditFormSchema.safeParse({ ...validBase, officePosition: '' })
    expect(result.success).toBe(false)
  })

  it('직책 미선택 시 invalid', () => {
    const result = memberEditFormSchema.safeParse({ ...validBase, officeDuty: '' })
    expect(result.success).toBe(false)
  })
})
