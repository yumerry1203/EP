/**
 * 교통편 등록·수정 폼 Zod 스키마 테스트
 *
 * superRefine 분기:
 * - transportIdentifier 필수 (BUS: '버스 번호', AIR: '항공편')
 * - AIR transportIdentifier: 영문+숫자만, 3~8자
 * - AIR transportProviderName: 영문/한글만, 최대 10자
 * - seatCapacityCount 필수 (1 이상 9999 이하, 최대 4자리)
 * - boardingDeadlineMinutes 필수 (최대 4자리, UI maxLength 제약)
 */
import type { TransportFormValues } from './transportFormSchema'
import { isTransportFormSubmittable, transportFormSchema } from './transportFormSchema'

const buildValid = (overrides: Partial<TransportFormValues> = {}): TransportFormValues => ({
  transportType: 'BUS',
  transportIdentifier: '12가1234',
  seatCapacityCount: 40,
  boardingDeadlineMinutes: 10,
  ...overrides,
})

const issuePaths = (errors: { path: PropertyKey[] }[]) =>
  errors.map((e) => e.path.join('.'))

describe('transportFormSchema — 통과 케이스', () => {
  it('필수 필드만 갖춘 BUS 데이터는 통과한다', () => {
    const result = transportFormSchema.safeParse(buildValid())
    expect(result.success).toBe(true)
  })

  it('AIR 유형도 통과한다', () => {
    const result = transportFormSchema.safeParse(
      buildValid({
        transportType: 'AIR',
        transportIdentifier: 'KE001',
        transportProviderName: '대한항공',
      }),
    )
    expect(result.success).toBe(true)
  })

  it('boardingDeadlineMinutes=0 (출발 시점) 도 통과', () => {
    const result = transportFormSchema.safeParse(buildValid({ boardingDeadlineMinutes: 0 }))
    expect(result.success).toBe(true)
  })
})

describe('transportFormSchema — transportIdentifier (BUS)', () => {
  it('빈 문자열 BUS → "버스 번호를 입력해 주세요." 메시지', () => {
    const result = transportFormSchema.safeParse(buildValid({ transportIdentifier: '' }))
    expect(result.success).toBe(false)
    if (!result.success) {
      const target = result.error.issues.find((i) => i.path.join('.') === 'transportIdentifier')
      expect(target?.message).toContain('버스 번호')
    }
  })

  it('10자는 통과 (BUS 상한 경계값)', () => {
    const result = transportFormSchema.safeParse(buildValid({ transportIdentifier: '1234567890' }))
    expect(result.success).toBe(true)
  })

  it('11자(상한 1 초과)는 BUS 길이 위반', () => {
    const result = transportFormSchema.safeParse(buildValid({ transportIdentifier: '12345678901' }))
    expect(result.success).toBe(false)
    if (!result.success) {
      const target = result.error.issues.find((i) => i.path.join('.') === 'transportIdentifier')
      expect(target?.message).toContain('10자')
    }
  })
})

describe('transportFormSchema — transportIdentifier (AIR)', () => {
  const buildAir = (overrides: Partial<TransportFormValues> = {}): TransportFormValues =>
    buildValid({
      transportType: 'AIR',
      transportIdentifier: 'KE001',
      transportProviderName: '대한항공',
      ...overrides,
    })

  it('빈 문자열 AIR → "항공편을 입력해 주세요." 메시지', () => {
    const result = transportFormSchema.safeParse(buildAir({ transportIdentifier: '' }))
    expect(result.success).toBe(false)
    if (!result.success) {
      const target = result.error.issues.find((i) => i.path.join('.') === 'transportIdentifier')
      expect(target?.message).toBe('항공편을 입력해 주세요.')
    }
  })

  it('한글 포함 시 정규식 위반 ("영문/숫자만")', () => {
    const result = transportFormSchema.safeParse(buildAir({ transportIdentifier: 'KE한001' }))
    expect(result.success).toBe(false)
    if (!result.success) {
      const target = result.error.issues.find((i) => i.path.join('.') === 'transportIdentifier')
      expect(target?.message).toContain('영문/숫자')
    }
  })

  it('2자(하한 미만)는 3~8자 위반', () => {
    const result = transportFormSchema.safeParse(buildAir({ transportIdentifier: 'KE' }))
    expect(result.success).toBe(false)
    if (!result.success) {
      const target = result.error.issues.find((i) => i.path.join('.') === 'transportIdentifier')
      expect(target?.message).toContain('3~8자')
    }
  })

  it('3자 (하한 경계) 는 통과', () => {
    const result = transportFormSchema.safeParse(buildAir({ transportIdentifier: 'KE1' }))
    expect(result.success).toBe(true)
  })

  it('8자 (상한 경계) 는 통과', () => {
    const result = transportFormSchema.safeParse(buildAir({ transportIdentifier: 'KE001234' }))
    expect(result.success).toBe(true)
  })

  it('9자(상한 초과)는 3~8자 위반', () => {
    const result = transportFormSchema.safeParse(buildAir({ transportIdentifier: 'KE0012345' }))
    expect(result.success).toBe(false)
    if (!result.success) {
      const target = result.error.issues.find((i) => i.path.join('.') === 'transportIdentifier')
      expect(target?.message).toContain('3~8자')
    }
  })
})

describe('transportFormSchema — transportProviderName (AIR 전용)', () => {
  const buildAir = (name: string | undefined): TransportFormValues =>
    buildValid({ transportType: 'AIR', transportIdentifier: 'KE001', transportProviderName: name })

  it('AIR 유형에서 transportProviderName 누락 → "항공사를 입력해 주세요."', () => {
    const result = transportFormSchema.safeParse(buildAir(''))
    expect(result.success).toBe(false)
    if (!result.success) {
      const target = result.error.issues.find((i) => i.path.join('.') === 'transportProviderName')
      expect(target?.message).toBe('항공사를 입력해 주세요.')
    }
  })

  it('숫자 포함 → 영문/한글 정규식 위반', () => {
    const result = transportFormSchema.safeParse(buildAir('A380'))
    expect(result.success).toBe(false)
    if (!result.success) {
      const target = result.error.issues.find((i) => i.path.join('.') === 'transportProviderName')
      expect(target?.message).toContain('영문/한글')
    }
  })

  it('특수문자 포함 → 영문/한글 정규식 위반', () => {
    const result = transportFormSchema.safeParse(buildAir('대한-항공'))
    expect(result.success).toBe(false)
    if (!result.success) {
      const target = result.error.issues.find((i) => i.path.join('.') === 'transportProviderName')
      expect(target?.message).toContain('영문/한글')
    }
  })

  it('10자 (상한 경계) 는 통과', () => {
    const result = transportFormSchema.safeParse(buildAir('대한항공대한항공대한'))
    expect(result.success).toBe(true)
  })

  it('11자 초과 → 최대 10자 위반', () => {
    const result = transportFormSchema.safeParse(buildAir('대한항공대한항공대한항'))
    expect(result.success).toBe(false)
    if (!result.success) {
      const target = result.error.issues.find((i) => i.path.join('.') === 'transportProviderName')
      expect(target?.message).toContain('10자')
    }
  })

  it('BUS 유형에서는 transportProviderName 없어도 통과', () => {
    const result = transportFormSchema.safeParse(buildValid({ transportProviderName: undefined }))
    expect(result.success).toBe(true)
  })
})

describe('transportFormSchema — seatCapacityCount', () => {
  it('undefined 좌석 수는 superRefine에서 에러를 추가한다', () => {
    const result = transportFormSchema.safeParse(buildValid({ seatCapacityCount: undefined }))
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(issuePaths(result.error.issues)).toContain('seatCapacityCount')
    }
  })

  it('null 좌석 수도 superRefine에서 에러를 추가한다 (RHF undefined 폴백 회피용 null)', () => {
    const result = transportFormSchema.safeParse(buildValid({ seatCapacityCount: null }))
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(issuePaths(result.error.issues)).toContain('seatCapacityCount')
    }
  })

  it('0(1 미만)은 min 위반', () => {
    const result = transportFormSchema.safeParse(buildValid({ seatCapacityCount: 0 }))
    expect(result.success).toBe(false)
  })

  it('1은 통과한다 (하한 경계값)', () => {
    const result = transportFormSchema.safeParse(buildValid({ seatCapacityCount: 1 }))
    expect(result.success).toBe(true)
  })

  it('9999는 통과한다 (상한 경계값, 최대 4자리)', () => {
    const result = transportFormSchema.safeParse(buildValid({ seatCapacityCount: 9999 }))
    expect(result.success).toBe(true)
  })

  it('10000은 max 위반', () => {
    const result = transportFormSchema.safeParse(buildValid({ seatCapacityCount: 10000 }))
    expect(result.success).toBe(false)
    if (!result.success) {
      const target = result.error.issues.find((i) => i.path.join('.') === 'seatCapacityCount')
      expect(target?.message).toContain('9999')
    }
  })
})

describe('transportFormSchema — boardingDeadlineMinutes', () => {
  it('undefined 는 superRefine 에서 에러 추가', () => {
    const result = transportFormSchema.safeParse(buildValid({ boardingDeadlineMinutes: undefined }))
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(issuePaths(result.error.issues)).toContain('boardingDeadlineMinutes')
    }
  })

  it('null 도 에러 (RHF undefined 폴백 회피용 null)', () => {
    const result = transportFormSchema.safeParse(buildValid({ boardingDeadlineMinutes: null }))
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(issuePaths(result.error.issues)).toContain('boardingDeadlineMinutes')
      const target = result.error.issues.find((i) => i.path.join('.') === 'boardingDeadlineMinutes')
      expect(target?.message).toBe('탑승 마감 시간을 선택해 주세요.')
    }
  })

  it('9999 (최대 4자리) 는 통과', () => {
    const result = transportFormSchema.safeParse(buildValid({ boardingDeadlineMinutes: 9999 }))
    expect(result.success).toBe(true)
  })

  it('10000 (상한 초과) 은 max 위반 (F-6)', () => {
    const result = transportFormSchema.safeParse(buildValid({ boardingDeadlineMinutes: 10000 }))
    expect(result.success).toBe(false)
    if (!result.success) {
      const target = result.error.issues.find((i) => i.path.join('.') === 'boardingDeadlineMinutes')
      expect(target?.message).toContain('9999')
    }
  })

  it('-1 (하한 미만) 은 min 위반 (F-6)', () => {
    const result = transportFormSchema.safeParse(buildValid({ boardingDeadlineMinutes: -1 }))
    expect(result.success).toBe(false)
    if (!result.success) {
      const target = result.error.issues.find((i) => i.path.join('.') === 'boardingDeadlineMinutes')
      expect(target?.message).toContain('0 이상')
    }
  })
})

describe('isTransportFormSubmittable', () => {
  it('유효한 BUS 값은 true를 반환한다', () => {
    expect(
      isTransportFormSubmittable({
        transportType: 'BUS',
        transportIdentifier: '12가1234',
        seatCapacityCount: 40,
        boardingDeadlineMinutes: 10,
      }),
    ).toBe(true)
  })

  it('유효한 AIR 값은 true를 반환한다', () => {
    expect(
      isTransportFormSubmittable({
        transportType: 'AIR',
        transportIdentifier: 'KE001',
        transportProviderName: '대한항공',
        seatCapacityCount: 200,
        boardingDeadlineMinutes: 60,
      }),
    ).toBe(true)
  })

  it('transportIdentifier가 빈 문자열이면 false', () => {
    expect(
      isTransportFormSubmittable({
        transportType: 'BUS',
        transportIdentifier: '',
        seatCapacityCount: 40,
        boardingDeadlineMinutes: 10,
      }),
    ).toBe(false)
  })

  it('seatCapacityCount가 null이면 false', () => {
    expect(
      isTransportFormSubmittable({
        transportType: 'BUS',
        transportIdentifier: '123',
        seatCapacityCount: null,
        boardingDeadlineMinutes: 10,
      }),
    ).toBe(false)
  })

  it('boardingDeadlineMinutes가 null이면 false', () => {
    expect(
      isTransportFormSubmittable({
        transportType: 'BUS',
        transportIdentifier: '123',
        seatCapacityCount: 10,
        boardingDeadlineMinutes: null,
      }),
    ).toBe(false)
  })

  it('AIR이고 transportProviderName이 없으면 false', () => {
    expect(
      isTransportFormSubmittable({
        transportType: 'AIR',
        transportIdentifier: 'KE001',
        transportProviderName: '',
        seatCapacityCount: 200,
        boardingDeadlineMinutes: 60,
      }),
    ).toBe(false)
  })

  it('AIR이고 항공편이 2자(< 3)이면 false', () => {
    expect(
      isTransportFormSubmittable({
        transportType: 'AIR',
        transportIdentifier: 'KE',
        transportProviderName: '대한항공',
        seatCapacityCount: 200,
        boardingDeadlineMinutes: 60,
      }),
    ).toBe(false)
  })

  it('BUS이고 버스 번호가 11자(> 10)이면 false', () => {
    expect(
      isTransportFormSubmittable({
        transportType: 'BUS',
        transportIdentifier: '12345678901',
        seatCapacityCount: 40,
        boardingDeadlineMinutes: 10,
      }),
    ).toBe(false)
  })

  it('AIR이고 항공사에 숫자가 포함되면 false', () => {
    expect(
      isTransportFormSubmittable({
        transportType: 'AIR',
        transportIdentifier: 'KE001',
        transportProviderName: 'A380',
        seatCapacityCount: 200,
        boardingDeadlineMinutes: 60,
      }),
    ).toBe(false)
  })

  it('boardingDeadlineMinutes=0은 true (출발 시점 탑승 마감 허용)', () => {
    expect(
      isTransportFormSubmittable({
        transportType: 'BUS',
        transportIdentifier: '123',
        seatCapacityCount: 10,
        boardingDeadlineMinutes: 0,
      }),
    ).toBe(true)
  })

  it('boardingDeadlineMinutes가 10000(>9999)이면 false (F-6)', () => {
    expect(
      isTransportFormSubmittable({
        transportType: 'BUS',
        transportIdentifier: '123',
        seatCapacityCount: 10,
        boardingDeadlineMinutes: 10000,
      }),
    ).toBe(false)
  })

  it('boardingDeadlineMinutes가 -1(<0)이면 false (F-6)', () => {
    expect(
      isTransportFormSubmittable({
        transportType: 'BUS',
        transportIdentifier: '123',
        seatCapacityCount: 10,
        boardingDeadlineMinutes: -1,
      }),
    ).toBe(false)
  })
})
