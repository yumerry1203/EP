import type { EventDetailItem } from '@repo/api/event'

import { useEventSelectionStore } from '@/entities/event/store'

import { EVENT_DETAIL_PENDING_TITLE } from './eventSelectionConstants'
import { applyEventSelectionFromSearchState } from './eventSelectionHydration'

const mockDetail = (
  overrides: Partial<EventDetailItem> & { eventCode: string }
): EventDetailItem => {
  const { eventCode, ...rest } = overrides
  return {
    eventCode,
    eventTitle: 'Mock 제목',
    progressStatus: 'IP',
    startDate: '20260301',
    endDate: '20260303',
    eventLocation: '서울',
    uniformCollectYn: 'Y',
    placeLatitude: 0,
    placeLongitude: 0,
    placeId: null,
    eventDescription: null,
    staffContactList: [],
    ...rest,
  }
}

describe('applyEventSelectionFromSearchState', () => {
  afterEach(() => {
    useEventSelectionStore.getState().reset()
  })

  it('eventCode 가 없으면 store 를 reset 한다', () => {
    useEventSelectionStore.getState().setSelectedEvent('EVT_OLD', '이전', 9, '20250101', '20250102')
    applyEventSelectionFromSearchState({}, undefined)
    const state = useEventSelectionStore.getState()
    expect(state.selectedEventCode).toBeNull()
    expect(state.selectedEventTitle).toBe('행사를 선택해주세요')
  })

  it('상세 없으면 URL 필드·임시 제목으로 선반영한다', () => {
    applyEventSelectionFromSearchState(
      {
        eventCode: 'EVT_001',
        eventNo: 123,
        startDate: '20260301',
        endDate: '20260303',
      },
      undefined
    )
    const state = useEventSelectionStore.getState()
    expect(state.selectedEventCode).toBe('EVT_001')
    expect(state.selectedEventTitle).toBe(EVENT_DETAIL_PENDING_TITLE)
    expect(state.selectedEventNo).toBe(123)
    expect(state.selectedEventStartDate).toBe('20260301')
    expect(state.selectedEventEndDate).toBe('20260303')
    // 상세 미로드 단계에선 회사 PK 미상 → null
    expect(state.selectedEventClientNo).toBeNull()
  })

  it('상세가 있으면 eventTitle·보조 필드·clientNo 를 반영한다', () => {
    applyEventSelectionFromSearchState(
      { eventCode: 'EVT_001' },
      mockDetail({ eventCode: 'EVT_001', eventTitle: '실제 행사', clientNo: 100084 })
    )
    const state = useEventSelectionStore.getState()
    expect(state.selectedEventCode).toBe('EVT_001')
    expect(state.selectedEventTitle).toBe('실제 행사')
    // eventNo 는 getEvent 응답에 없음(실측 2026-06-12) — search 미지정 시 null
    expect(state.selectedEventNo).toBeNull()
    // getEvent clientNo → OWNER 조직 옵션 스코핑(targetClientNo)에 사용
    expect(state.selectedEventClientNo).toBe(100084)
    expect(state.selectedEventStartDate).toBe('20260301')
    expect(state.selectedEventEndDate).toBe('20260303')
  })

  it('상세 eventCode 가 URL 과 다르면 무시하고 선반영만 유지한다', () => {
    applyEventSelectionFromSearchState(
      { eventCode: 'EVT_NEW' },
      mockDetail({ eventCode: 'EVT_STALE', eventTitle: '옛 데이터' })
    )
    const state = useEventSelectionStore.getState()
    expect(state.selectedEventCode).toBe('EVT_NEW')
    expect(state.selectedEventTitle).toBe(EVENT_DETAIL_PENDING_TITLE)
  })

  it('search eventNo 가 유일한 eventNo 소스다 (getEvent 응답엔 없음)', () => {
    applyEventSelectionFromSearchState(
      { eventCode: 'EVT_001', eventNo: 999 },
      mockDetail({ eventCode: 'EVT_001' })
    )
    expect(useEventSelectionStore.getState().selectedEventNo).toBe(999)
  })
})
