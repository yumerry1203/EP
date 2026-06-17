import { eventRouteSearchSchema } from './eventRouteSearch'

describe('eventRouteSearchSchema', () => {
  it('YYYYMMDD 가 number 로 재파싱돼 들어와도 string 으로 복원한다 (F5 SearchParamError 방어)', () => {
    // TanStack Router 기본 parseSearch 는 `?startDate=20260619` 를 number 로 읽는다
    const result = eventRouteSearchSchema.parse({
      eventCode: 'E0000001',
      startDate: 20260619,
      endDate: 20260620,
    })
    expect(result.startDate).toBe('20260619')
    expect(result.endDate).toBe('20260620')
  })

  it('string 입력은 그대로 통과한다', () => {
    const result = eventRouteSearchSchema.parse({ startDate: '20260619' })
    expect(result.startDate).toBe('20260619')
  })

  it('미지정(undefined) 필드는 undefined 유지 — 사이드바 직접 진입', () => {
    const result = eventRouteSearchSchema.parse({})
    expect(result.eventCode).toBeUndefined()
    expect(result.startDate).toBeUndefined()
  })
})
