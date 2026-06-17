import { scheduleFormRhfSchema } from './scheduleFormSchema'

// ─── scheduleFormRhfSchema (RHF 폼 필드 직접 검증) ───────────────────────────

const rhfBase = {
  title: '테스트',
  scheduleType: 'ET',
  startHour: '09',
  startMinute: '00',
  endHour: '10',
  endMinute: '00',
  departure: '',
  destination: '',
  place: '회의실 A',
  departurePlaceGuide: '',
  arrivalPlaceGuide: '',
  operatorNotice: '',
  scheduleNotice: '',
}

const rhfParse = (data: typeof rhfBase) => scheduleFormRhfSchema.safeParse(data)

describe('scheduleFormRhfSchema — 시간 범위 cross-field validation', () => {
  it('4칸 모두 유효하면 startHour 에러 없음 (등록 버튼 활성화 조건)', () => {
    const result = rhfParse(rhfBase)
    expect(result.success).toBe(true)
  })

  it('startHour만 입력·나머지 빈값이면 startHour 에러 발생', () => {
    const result = rhfParse({
      ...rhfBase,
      startMinute: '',
      endHour: '',
      endMinute: '',
    })
    expect(result.success).toBe(false)
    if (result.success) return
    const paths = result.error.issues.map((i) => i.path[0])
    expect(paths).toContain('startHour')
  })

  it('3칸 입력·endMinute 빈값이면 에러 발생', () => {
    const result = rhfParse({ ...rhfBase, endMinute: '' })
    expect(result.success).toBe(false)
  })

  it('종료 시각이 시작 이하이면 startHour 에러 발생', () => {
    const result = rhfParse({ ...rhfBase, endHour: '09', endMinute: '00' })
    expect(result.success).toBe(false)
    if (result.success) return
    const paths = result.error.issues.map((i) => i.path[0])
    expect(paths).toContain('startHour')
  })

  it('4칸 모두 입력 후 시간 변경해도 에러 없음 (onAfterChange trigger 시나리오)', () => {
    // startHour 변경 → 전체 재검증 시 에러 없어야 함
    const result = rhfParse({ ...rhfBase, startHour: '08' })
    expect(result.success).toBe(true)
  })
})

describe('scheduleFormRhfSchema — 장소 필드 분기', () => {
  it('비이동 유형: place 비어있으면 에러', () => {
    const result = rhfParse({ ...rhfBase, place: '' })
    expect(result.success).toBe(false)
    if (result.success) return
    expect(result.error.issues[0]?.path[0]).toBe('place')
  })

  it('이동(MV) 유형: departure·destination 둘 다 필요', () => {
    const moveBase = { ...rhfBase, scheduleType: 'MV', place: '', departure: 'A', destination: 'B' }
    expect(rhfParse(moveBase).success).toBe(true)
    expect(rhfParse({ ...moveBase, departure: '' }).success).toBe(false)
    expect(rhfParse({ ...moveBase, destination: '' }).success).toBe(false)
  })

  it('title 비어있으면 에러', () => {
    const result = rhfParse({ ...rhfBase, title: '' })
    expect(result.success).toBe(false)
    if (result.success) return
    expect(result.error.issues[0]?.path[0]).toBe('title')
  })

  it('scheduleType 비어있으면 에러', () => {
    const result = rhfParse({ ...rhfBase, scheduleType: '' })
    expect(result.success).toBe(false)
    if (result.success) return
    expect(result.error.issues[0]?.path[0]).toBe('scheduleType')
  })
})
