import { useEventSelectionStore } from './store'

describe('useEventSelectionStore', () => {
  beforeEach(() => {
    useEventSelectionStore.getState().reset()
  })

  it('reset() 호출 시 모든 선택 필드가 초기값으로 돌아간다', () => {
    const { setSelectedEvent, reset } = useEventSelectionStore.getState()

    setSelectedEvent('EVT_001', '2026 봄 워크샵', 123, '20260301', '20260303')
    expect(useEventSelectionStore.getState().selectedEventCode).toBe('EVT_001')
    expect(useEventSelectionStore.getState().selectedEventNo).toBe(123)
    expect(useEventSelectionStore.getState().selectedEventTitle).toBe('2026 봄 워크샵')

    reset()

    expect(useEventSelectionStore.getState().selectedEventCode).toBeNull()
    expect(useEventSelectionStore.getState().selectedEventNo).toBeNull()
    expect(useEventSelectionStore.getState().selectedEventStartDate).toBeNull()
    expect(useEventSelectionStore.getState().selectedEventEndDate).toBeNull()
    expect(useEventSelectionStore.getState().selectedEventTitle).toBe('행사를 선택해주세요')
  })

  it('초기 상태에서 reset() 호출도 안전하다 (멱등)', () => {
    useEventSelectionStore.getState().reset()
    const after = useEventSelectionStore.getState()
    expect(after.selectedEventCode).toBeNull()
    expect(after.selectedEventNo).toBeNull()
    expect(after.selectedEventStartDate).toBeNull()
    expect(after.selectedEventEndDate).toBeNull()
    expect(after.selectedEventTitle).toBe('행사를 선택해주세요')
  })
})
