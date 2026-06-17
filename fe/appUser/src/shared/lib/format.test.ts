import { expandMonthDayRangeToYmd } from './format'

describe('expandMonthDayRangeToYmd', () => {
  it('YYYYMMDD 입력은 그대로 반환한다', () => {
    expect(
      expandMonthDayRangeToYmd('20260105', '20260106', { baseYmd: '20261220' }),
    ).toEqual({ startYmd: '20260105', endYmd: '20260106' })
  })

  it('연도 힌트가 있으면 해당 연도를 사용한다', () => {
    expect(
      expandMonthDayRangeToYmd('0527', '0528', {
        baseYmd: '20261220',
        yearHint: '20270527',
      }),
    ).toEqual({ startYmd: '20270527', endYmd: '20270528' })
  })

  it('future 선호에서 현재 연도상 지난 기간이면 다음 해로 보정한다', () => {
    expect(
      expandMonthDayRangeToYmd('0105', '0106', {
        baseYmd: '20261220',
        preference: 'future',
      }),
    ).toEqual({ startYmd: '20270105', endYmd: '20270106' })
  })

  it('current 선호에서 연말 시작·연초 종료 기간이면 전년도 시작일로 보정한다', () => {
    expect(
      expandMonthDayRangeToYmd('1228', '0103', {
        baseYmd: '20260102',
        preference: 'current',
      }),
    ).toEqual({ startYmd: '20251228', endYmd: '20260103' })
  })
})
