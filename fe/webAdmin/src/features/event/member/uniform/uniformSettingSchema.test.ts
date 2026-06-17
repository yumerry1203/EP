import { uniformSettingSchema } from './uniformSettingSchema'

describe('uniformSettingSchema', () => {
  const base = {
    uniformCategoryName: '티셔츠',
    deadlineOption: 'option1' as const,
    deadlineDate: undefined,
    optionItems: [{ id: '1', value: 'S', removable: false }],
  }

  it('명칭 미입력(공백만)이면 uniformCategoryName 에러', () => {
    const result = uniformSettingSchema.safeParse({
      ...base,
      uniformCategoryName: '   ',
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.path[0] === 'uniformCategoryName')
      expect(issue?.message).toBe('단체복 명칭을 입력해 주세요.')
    }
  })

  it('명칭 50자 초과이면 uniformCategoryName max 에러', () => {
    const result = uniformSettingSchema.safeParse({
      ...base,
      uniformCategoryName: '1'.repeat(51),
    })
    expect(result.success).toBe(false)
  })

  it('option2(날짜 설정) + deadlineDate 미설정이면 deadlineDate 에러', () => {
    const result = uniformSettingSchema.safeParse({
      ...base,
      deadlineOption: 'option2',
      deadlineDate: undefined,
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.path[0] === 'deadlineDate')
      expect(issue?.message).toBe('마감일을 선택해 주세요.')
    }
  })

  it('option2(날짜 설정) + 과거 날짜이면 deadlineDate 에러', () => {
    const result = uniformSettingSchema.safeParse({
      ...base,
      deadlineOption: 'option2',
      deadlineDate: new Date(2020, 0, 1),
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.path[0] === 'deadlineDate')
      expect(issue?.message).toBe('과거 일자는 선택할 수 없습니다.')
    }
  })

  it('option1(초대 마감일 동일) + deadlineDate 미설정이어도 통과', () => {
    const result = uniformSettingSchema.safeParse(base)
    expect(result.success).toBe(true)
  })
})
