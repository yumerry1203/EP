import {
  type OptionScheduleSetFormValues,
  optionScheduleSetSchema,
} from './optionScheduleSetSchema'

const base: OptionScheduleSetFormValues = {
  setName: '테스트 세트',
  recipientType: 'all',
  deadline: new Date('2026-06-01'),
  notes: '',
  startHour: '09',
  startMinute: '00',
  endHour: '10',
  endMinute: '00',
}

const parse = (values: OptionScheduleSetFormValues) =>
  optionScheduleSetSchema.safeParse(values)

const errorPaths = (values: OptionScheduleSetFormValues) => {
  const result = parse(values)
  if (result.success) return []
  return result.error.issues.map((i) => i.path[0])
}

describe('optionScheduleSetSchema', () => {
  describe('통과 케이스', () => {
    it('모든 필드가 유효하면 success', () => {
      expect(parse(base).success).toBe(true)
    })

    it('recipientType = "partial"도 유효하다', () => {
      expect(parse({ ...base, recipientType: 'partial' }).success).toBe(true)
    })

    it('notes가 비어있어도 유효하다', () => {
      expect(parse({ ...base, notes: '' }).success).toBe(true)
    })

    it('notes가 정확히 200자이면 유효하다', () => {
      expect(parse({ ...base, notes: 'a'.repeat(200) }).success).toBe(true)
    })
  })

  describe('setName', () => {
    it('빈 문자열이면 실패', () => {
      expect(errorPaths({ ...base, setName: '' })).toContain('setName')
    })

    it('20자이면 유효하다', () => {
      expect(parse({ ...base, setName: 'a'.repeat(20) }).success).toBe(true)
    })

    it('21자이면 실패', () => {
      expect(errorPaths({ ...base, setName: 'a'.repeat(21) })).toContain('setName')
    })
  })

  describe('recipientType', () => {
    it('빈 문자열("")이면 실패', () => {
      expect(errorPaths({ ...base, recipientType: '' })).toContain('recipientType')
    })
  })

  describe('deadline', () => {
    it('null이면 실패', () => {
      expect(errorPaths({ ...base, deadline: null })).toContain('deadline')
    })
  })

  describe('notes', () => {
    it('201자이면 실패', () => {
      expect(errorPaths({ ...base, notes: 'a'.repeat(201) })).toContain('notes')
    })
  })

  describe('시간 범위 (presence mode)', () => {
    it('startHour가 비어있으면 실패', () => {
      expect(errorPaths({ ...base, startHour: '' })).toContain('startHour')
    })

    it('startMinute가 비어있으면 실패', () => {
      expect(errorPaths({ ...base, startMinute: '' })).toContain('startHour')
    })

    it('endHour가 비어있으면 실패', () => {
      expect(errorPaths({ ...base, endHour: '' })).toContain('startHour')
    })

    it('endMinute가 비어있으면 실패', () => {
      expect(errorPaths({ ...base, endMinute: '' })).toContain('startHour')
    })

    it('종료가 시작과 같으면 실패', () => {
      expect(
        errorPaths({ ...base, endHour: '09', endMinute: '00' })
      ).toContain('startHour')
    })

    it('종료가 시작보다 이전이면 실패', () => {
      expect(
        errorPaths({ ...base, startHour: '10', startMinute: '00', endHour: '09', endMinute: '00' })
      ).toContain('startHour')
    })

    it('종료가 시작보다 1분 뒤이면 유효하다', () => {
      expect(
        parse({ ...base, startHour: '09', startMinute: '00', endHour: '09', endMinute: '01' }).success
      ).toBe(true)
    })

    it('자정(00:00) 시작·00:01 종료도 유효하다', () => {
      expect(
        parse({ ...base, startHour: '00', startMinute: '00', endHour: '00', endMinute: '01' }).success
      ).toBe(true)
    })
  })
})
