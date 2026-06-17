import type { EventRoomStayListDtoV1 } from '@repo/api/event-room'

import { formatDate } from '@/shared/lib/format'

import { resolveRoomScheduleDateRange } from './stayDateRange.utils'

const stay = (stayDate: string): EventRoomStayListDtoV1 => ({
  eventRoomStayNo: Number(stayDate),
  stayDate,
  roomCount: 0,
  assignedCount: 0,
})
const ymd = (d: Date | undefined): string | undefined => (d ? formatDate.toYYYYMMDD(d) : undefined)

describe('resolveRoomScheduleDateRange', () => {
  it('1박2일: 마지막 날(체크아웃)은 stay가 없어 max가 마지막 숙박일로 제한된다', () => {
    // 행사 06.08~06.09 → 숙박일은 06.08 하나뿐 (06.09 = 체크아웃)
    const range = resolveRoomScheduleDateRange([stay('20260608')], '20260608', '20260609')
    expect(ymd(range.min)).toBe('20260608')
    expect(ymd(range.max)).toBe('20260608')
  })

  it('연속 숙박일: 첫·마지막 stayDate로 min/max (체크아웃日 제외)', () => {
    const range = resolveRoomScheduleDateRange(
      [stay('20260608'), stay('20260609')],
      '20260608',
      '20260610',
    )
    expect(ymd(range.min)).toBe('20260608')
    expect(ymd(range.max)).toBe('20260609')
  })

  it('정렬되지 않은 입력도 정렬해 min/max를 잡는다', () => {
    const range = resolveRoomScheduleDateRange(
      [stay('20260609'), stay('20260607'), stay('20260608')],
      '20260607',
      '20260610',
    )
    expect(ymd(range.min)).toBe('20260607')
    expect(ymd(range.max)).toBe('20260609')
  })

  it('행사기간 밖 잔여(stale) stay 는 노출하지 않는다 (행사기간으로 상한)', () => {
    // 행사 06.10~06.12 인데 stay 가 06.15 까지 남아있는 stale 데이터(행사 기간 단축 후).
    // max = min(마지막 stay 06.15, 행사 end 06.12) = 06.12 → 06.13~06.15 미노출.
    const range = resolveRoomScheduleDateRange(
      [
        stay('20260610'),
        stay('20260611'),
        stay('20260612'),
        stay('20260613'),
        stay('20260614'),
        stay('20260615'),
      ],
      '20260610',
      '20260612',
    )
    expect(ymd(range.min)).toBe('20260610')
    expect(ymd(range.max)).toBe('20260612')
  })

  it('stay 목록이 비면 행사 start/end 로 폴백', () => {
    const range = resolveRoomScheduleDateRange([], '20260601', '20260603')
    expect(ymd(range.min)).toBe('20260601')
    expect(ymd(range.max)).toBe('20260603')
  })

  it('하루짜리 행사(stay 0개) + start/end 동일 → 폴백 단일 날짜', () => {
    // 서버가 stay를 생성하지 않는 케이스. FE 범위는 폴백되지만 그 날짜엔 stay가 없어
    // 등록은 여전히 불가(서버 stay 생성 필요) — 단위 테스트는 폴백 동작만 검증한다.
    const range = resolveRoomScheduleDateRange(undefined, '20260612', '20260612')
    expect(ymd(range.min)).toBe('20260612')
    expect(ymd(range.max)).toBe('20260612')
  })

  it('stay·행사기간 모두 없으면 undefined', () => {
    const range = resolveRoomScheduleDateRange(undefined, null, null)
    expect(range.min).toBeUndefined()
    expect(range.max).toBeUndefined()
  })
})
