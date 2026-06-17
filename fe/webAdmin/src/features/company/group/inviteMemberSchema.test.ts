import { inviteMemberFormSchema } from './inviteMemberSchema'

describe('inviteMemberFormSchema', () => {
  const validBase = {
    email: 'test@example.com',
    userName: '홍길동',
    mobileNo: '01012345678',
    userRole: 'A',
    orgnzNo: '101',
    officePosition: 'IN',
    officeDuty: 'ST',
  }

  it('필수 7개 필드만 채우면 유효', () => {
    expect(inviteMemberFormSchema.safeParse(validBase).success).toBe(true)
  })

  it('행사 섹션(eventName·eventRole·eventNickname) 미입력 시에도 유효', () => {
    const result = inviteMemberFormSchema.safeParse({
      ...validBase,
      eventName: '',
      eventRole: '',
      eventNickname: '',
    })
    expect(result.success).toBe(true)
  })

  it('행사 선택(eventNo) 시 eventRole 미입력이면 invalid — 행사 권한 조건부 필수', () => {
    const result = inviteMemberFormSchema.safeParse({
      ...validBase,
      eventNo: 199,
    })
    expect(result.success).toBe(false)
  })

  it('행사 선택(eventNo) + eventRole 있으면 eventNickname 없어도 유효 — 별명은 선택', () => {
    const result = inviteMemberFormSchema.safeParse({
      ...validBase,
      eventNo: 199,
      eventRole: 'P',
    })
    expect(result.success).toBe(true)
  })

  it('행사 선택 시 eventNickname 입력하면 유효 — API eventNickname 으로 전송', () => {
    const result = inviteMemberFormSchema.safeParse({
      ...validBase,
      eventNo: 199,
      eventRole: 'P',
      eventNickname: '홍길동(별명)',
    })
    expect(result.success).toBe(true)
  })

  it('이메일 형식 오류 시 invalid', () => {
    const result = inviteMemberFormSchema.safeParse({ ...validBase, email: 'not-an-email' })
    expect(result.success).toBe(false)
  })

  it('이름 1자 이하 시 invalid', () => {
    const result = inviteMemberFormSchema.safeParse({ ...validBase, userName: '홍' })
    expect(result.success).toBe(false)
  })

  it('휴대전화 형식 오류 시 invalid', () => {
    const result = inviteMemberFormSchema.safeParse({ ...validBase, mobileNo: '0201234567' })
    expect(result.success).toBe(false)
  })
})
