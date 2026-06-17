/**
 * 행사 등록·수정 폼 Zod 스키마 테스트 (기존 eventCreateEditValidation 케이스 이전)
 */
import {
  buildDefaultEventCreateEditFormValues,
  type EventCreateEditFormValues,
  makeEventCreateEditSchema,
  PAST_DATE_MESSAGE,
} from './eventCreateEditSchema'

const baseValues = (overrides: Partial<EventCreateEditFormValues> = {}): EventCreateEditFormValues => ({
  ...buildDefaultEventCreateEditFormValues(),
  eventTitle: '유효한 행사명',
  startDate: new Date('2026-06-01'),
  endDate: new Date('2026-06-03'),
  eventDeadlineDate: undefined,
  collectUniform: false,
  eventLocation: '서울 코엑스',
  placeId: 'PLACE-1',
  placeLatitude: 37.51,
  placeLongitude: 127.06,
  country: '대한민국',
  areaLevel1: '서울특별시',
  eventDescription: '',
  staffContactList: [{ contactName: '홍길동', contactNumber: '010-1234-5678' }],
  ...overrides,
})

// 스키마의 isCreate 과거일자 검증이 실제 "오늘"에 의존하므로, baseValues 의 하드코딩
// 날짜(2026-06-xx)가 항상 미래가 되도록 전역적으로 시스템 시간을 고정한다.
// (고정 없이는 2026-06-01 이 지나면 success 기대 케이스가 자정 경계에서 깨짐)
beforeEach(() => {
  jest.useFakeTimers()
  jest.setSystemTime(new Date('2026-05-15T12:00:00+09:00'))
})

afterEach(() => {
  jest.useRealTimers()
})

describe('makeEventCreateEditSchema — 통과 케이스', () => {
  it('모든 필드가 유효하면 success', () => {
    const result = makeEventCreateEditSchema(true).safeParse(baseValues())
    expect(result.success).toBe(true)
  })

  it('담당자 행이 비어있으면 (이름·연락처 모두 빈 값) 이름·연락처 에러가 모두 발생한다', () => {
    const result = makeEventCreateEditSchema(true).safeParse(
      baseValues({ staffContactList: [{ contactName: '', contactNumber: '' }] }),
    )
    expect(result.success).toBe(false)
    if (!result.success) {
      const nameIssue = result.error.issues.find(
        (i) => i.path[0] === 'staffContactList' && i.path[1] === 0 && i.path[2] === 'contactName',
      )
      const phoneIssue = result.error.issues.find(
        (i) => i.path[0] === 'staffContactList' && i.path[1] === 0 && i.path[2] === 'contactNumber',
      )
      expect(nameIssue?.message).toContain('이름을 입력해 주세요')
      expect(phoneIssue?.message).toContain('연락처를 입력해 주세요')
    }
  })
})

describe('makeEventCreateEditSchema — 제목', () => {
  it('빈 제목은 eventTitle 에러를 낸다', () => {
    const result = makeEventCreateEditSchema(true).safeParse(baseValues({ eventTitle: '   ' }))
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.issues.some((i) => i.path[0] === 'eventTitle')).toBe(true)
    if (!result.success) {
      const titleIssue = result.error.issues.find((i) => i.path[0] === 'eventTitle')
      expect(titleIssue?.message).toContain('행사 제목')
    }
  })

  it('30자 초과 제목은 길이 에러를 낸다', () => {
    const tooLong = '가'.repeat(31)
    const result = makeEventCreateEditSchema(true).safeParse(baseValues({ eventTitle: tooLong }))
    expect(result.success).toBe(false)
    if (!result.success) {
      const titleIssue = result.error.issues.find((i) => i.path[0] === 'eventTitle')
      expect(titleIssue?.message).toContain('30자')
    }
  })

  it('정확히 30자는 통과한다 (경계값)', () => {
    const exact = '가'.repeat(30)
    const result = makeEventCreateEditSchema(true).safeParse(baseValues({ eventTitle: exact }))
    expect(result.success).toBe(true)
  })
})

describe('makeEventCreateEditSchema — 기간', () => {
  it('startDate·endDate가 없으면 startDate 에러', () => {
    const result = makeEventCreateEditSchema(true).safeParse(
      baseValues({ startDate: undefined, endDate: undefined }),
    )
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path[0] === 'startDate')).toBe(true)
      const msg = result.error.issues.find((i) => i.path[0] === 'startDate')?.message ?? ''
      expect(msg).toContain('시작')
    }
  })

  it('startDate만 있고 endDate가 없으면 startDate 에러', () => {
    const result = makeEventCreateEditSchema(true).safeParse(
      baseValues({ startDate: new Date('2026-06-01'), endDate: undefined }),
    )
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path[0] === 'startDate')).toBe(true)
    }
  })

  it('endDate가 startDate보다 빠르면 endDate 에러', () => {
    const result = makeEventCreateEditSchema(true).safeParse(
      baseValues({ startDate: new Date('2026-06-10'), endDate: new Date('2026-06-05') }),
    )
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.find((i) => i.path[0] === 'endDate')?.message).toContain('종료일')
    }
  })

  it('startDate === endDate (당일 행사)는 통과한다', () => {
    const same = new Date('2026-06-01')
    const result = makeEventCreateEditSchema(true).safeParse(
      baseValues({ startDate: same, endDate: same }),
    )
    expect(result.success).toBe(true)
  })
})

describe('makeEventCreateEditSchema — 과거 일자 (등록만)', () => {
  // 전역 beforeEach(2026-05-15) 위에 덮어써 "오늘"을 2026-06-15 로 고정
  beforeEach(() => {
    jest.setSystemTime(new Date('2026-06-15T12:00:00+09:00'))
  })

  it('등록(isCreate=true) 시 행사 시작이 오늘 이전이면 startDate 에러', () => {
    const result = makeEventCreateEditSchema(true).safeParse(
      baseValues({
        startDate: new Date('2026-06-10'),
        endDate: new Date('2026-06-20'),
      }),
    )
    expect(result.success).toBe(false)
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.path[0] === 'startDate')
      expect(issue?.message).toBe(PAST_DATE_MESSAGE)
    }
  })

  it('등록 시 행사 마감일이 오늘 이전이면 eventDeadlineDate 에러', () => {
    const result = makeEventCreateEditSchema(true).safeParse(
      baseValues({
        eventDeadlineDate: new Date('2026-06-14'),
      }),
    )
    expect(result.success).toBe(false)
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.path[0] === 'eventDeadlineDate')
      expect(issue?.message).toBe(PAST_DATE_MESSAGE)
    }
  })

  it('수정(!isCreate)이면 과거 일정이어도 startDate·endDate·eventDeadlineDate 과거 검증은 통과', () => {
    const result = makeEventCreateEditSchema(false).safeParse(
      baseValues({
        startDate: new Date('2026-01-01'),
        endDate: new Date('2026-01-03'),
        eventDeadlineDate: new Date('2026-01-02'),
      }),
    )
    expect(result.success).toBe(true)
  })
})

describe('makeEventCreateEditSchema — 위치/좌표', () => {
  it('eventLocation이 공백이면 eventLocation 에러', () => {
    const result = makeEventCreateEditSchema(true).safeParse(baseValues({ eventLocation: '   ' }))
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path[0] === 'eventLocation')).toBe(true)
      expect(result.error.issues.find((i) => i.path[0] === 'eventLocation')?.message).toContain(
        '행사 위치',
      )
    }
  })

  it('eventLocation은 있는데 좌표가 둘 다 0이면 placeLatitude 에러', () => {
    const result = makeEventCreateEditSchema(true).safeParse(
      baseValues({ placeLatitude: 0, placeLongitude: 0 }),
    )
    expect(result.success).toBe(false)
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.path[0] === 'placeLatitude')
      expect(issue?.message).toContain('장소를 선택')
    }
  })

  it('등록 시 country가 비어도 통과 (country 선택화)', () => {
    const result = makeEventCreateEditSchema(true).safeParse(baseValues({ country: '' }))
    expect(result.success).toBe(true)
  })

  it('등록 시 areaLevel1이 비어도 통과 (areaLevel1 선택화)', () => {
    const result = makeEventCreateEditSchema(true).safeParse(baseValues({ areaLevel1: '' }))
    expect(result.success).toBe(true)
  })

  it('수정(!isCreate)이면 country·areaLevel1 없어도 통과', () => {
    const result = makeEventCreateEditSchema(false).safeParse(
      baseValues({ country: '', areaLevel1: '' }),
    )
    expect(result.success).toBe(true)
  })

  it('한쪽 좌표만 0이면 통과', () => {
    const result = makeEventCreateEditSchema(true).safeParse(
      baseValues({ placeLatitude: 0, placeLongitude: 1 }),
    )
    expect(result.success).toBe(true)
  })
})

describe('makeEventCreateEditSchema — 담당자', () => {
  it('이름만 있고 연락처가 없으면 해당 행 contactNumber 에러', () => {
    const result = makeEventCreateEditSchema(true).safeParse(
      baseValues({ staffContactList: [{ contactName: '홍길동', contactNumber: '' }] }),
    )
    expect(result.success).toBe(false)
    if (!result.success) {
      const issue = result.error.issues.find(
        (i) => i.path[0] === 'staffContactList' && i.path[1] === 0 && i.path[2] === 'contactNumber',
      )
      expect(issue?.message).toContain('연락처를 입력해 주세요')
    }
  })

  it('연락처만 있고 이름이 없으면 해당 행 contactName 에러', () => {
    const result = makeEventCreateEditSchema(true).safeParse(
      baseValues({ staffContactList: [{ contactName: '', contactNumber: '01012345678' }] }),
    )
    expect(result.success).toBe(false)
    if (!result.success) {
      const issue = result.error.issues.find(
        (i) => i.path[0] === 'staffContactList' && i.path[1] === 0 && i.path[2] === 'contactName',
      )
      expect(issue?.message).toContain('이름을 입력해 주세요')
    }
  })

  it('여러 행 중 한 행만 불일치하면 해당 행 에러', () => {
    const result = makeEventCreateEditSchema(true).safeParse(
      baseValues({
        staffContactList: [
          { contactName: '홍길동', contactNumber: '01012345678' },
          { contactName: '김철수', contactNumber: '010-9999-9999' },
          { contactName: 'X', contactNumber: '' },
        ],
      }),
    )
    expect(result.success).toBe(false)
    if (!result.success) {
      const issue = result.error.issues.find(
        (i) => i.path[0] === 'staffContactList' && i.path[1] === 2 && i.path[2] === 'contactNumber',
      )
      expect(issue?.message).toContain('연락처를 입력해 주세요')
    }
  })

  it('같은 연락처가 두 행 이상이면 중복 행 contactNumber 에러', () => {
    const result = makeEventCreateEditSchema(true).safeParse(
      baseValues({
        staffContactList: [
          { contactName: '홍길동', contactNumber: '01012345678' },
          { contactName: '김철수', contactNumber: '01012345678' },
        ],
      }),
    )
    expect(result.success).toBe(false)
    if (!result.success) {
      const issue = result.error.issues.find(
        (i) => i.path[0] === 'staffContactList' && i.path[1] === 1 && i.path[2] === 'contactNumber',
      )
      expect(issue?.message).toContain('이미 등록된 연락처')
    }
  })

  it('담당자명 7자 초과는 해당 행 contactName 에러', () => {
    const result = makeEventCreateEditSchema(true).safeParse(
      baseValues({ staffContactList: [{ contactName: '홍길동홍길동홍길', contactNumber: '01012345678' }] }),
    )
    expect(result.success).toBe(false)
    if (!result.success) {
      const issue = result.error.issues.find(
        (i) => i.path[0] === 'staffContactList' && i.path[1] === 0 && i.path[2] === 'contactName',
      )
      expect(issue?.message).toContain('7자')
    }
  })

  it('담당자명 7자 초과 + 연락처 빈 값이면 contactName 에러만 나고 contactNumber 에러는 나지 않는다', () => {
    const result = makeEventCreateEditSchema(true).safeParse(
      baseValues({ staffContactList: [{ contactName: '홍길동홍길동홍길', contactNumber: '' }] }),
    )
    expect(result.success).toBe(false)
    if (!result.success) {
      const nameIssue = result.error.issues.find(
        (i) => i.path[0] === 'staffContactList' && i.path[1] === 0 && i.path[2] === 'contactName',
      )
      const phoneIssue = result.error.issues.find(
        (i) => i.path[0] === 'staffContactList' && i.path[1] === 0 && i.path[2] === 'contactNumber',
      )
      expect(nameIssue).toBeDefined()
      expect(phoneIssue).toBeUndefined()
    }
  })

  it('전화 형식이 애매해도 이름·연락처 쌍만 맞으면 통과한다', () => {
    const result = makeEventCreateEditSchema(true).safeParse(
      baseValues({
        staffContactList: [{ contactName: '홍길동', contactNumber: '010-12' }],
      }),
    )
    expect(result.success).toBe(true)
  })
})

describe('makeEventCreateEditSchema — 복합 케이스', () => {
  it('여러 필드가 동시에 잘못되면 모두 issues에 담긴다', () => {
    const result = makeEventCreateEditSchema(true).safeParse(
      baseValues({
        eventTitle: '',
        startDate: undefined,
        endDate: undefined,
        eventLocation: '',
        staffContactList: [{ contactName: 'X', contactNumber: '' }],
      }),
    )
    expect(result.success).toBe(false)
    if (!result.success) {
      const hasTitleError = result.error.issues.some((i) => i.path[0] === 'eventTitle')
      const hasRangeError = result.error.issues.some((i) => i.path[0] === 'startDate')
      const hasLocationError = result.error.issues.some((i) => i.path[0] === 'eventLocation')
      const staffIssue = result.error.issues.find(
        (i) => i.path[0] === 'staffContactList' && i.path[1] === 0 && i.path[2] === 'contactNumber',
      )
      expect(hasTitleError).toBe(true)
      expect(hasRangeError).toBe(true)
      expect(hasLocationError).toBe(true)
      expect(staffIssue?.message).toContain('연락처를 입력해 주세요')
    }
  })
})
