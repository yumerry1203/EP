import { useCheckinModalStore } from './checkinModalStore'

beforeEach(() => {
  useCheckinModalStore.setState({ pendingScheduleCode: null, dismissedScheduleCodes: [] })
})

describe('checkinModalStore', () => {
  it('openCheckin 은 pendingScheduleCode 를 설정한다', () => {
    useCheckinModalStore.getState().openCheckin('S0000001')
    expect(useCheckinModalStore.getState().pendingScheduleCode).toBe('S0000001')
  })

  it('dismissCheckin 은 현재 일정을 닫고 dismissed 에 기록한다', () => {
    useCheckinModalStore.getState().openCheckin('S0000001')
    useCheckinModalStore.getState().dismissCheckin()

    const state = useCheckinModalStore.getState()
    expect(state.pendingScheduleCode).toBeNull()
    expect(state.dismissedScheduleCodes).toEqual(['S0000001'])
  })

  it('dismissCheckin 은 같은 코드를 중복 기록하지 않는다', () => {
    useCheckinModalStore.getState().openCheckin('S0000001')
    useCheckinModalStore.getState().dismissCheckin()
    useCheckinModalStore.getState().openCheckin('S0000001')
    useCheckinModalStore.getState().dismissCheckin()

    expect(useCheckinModalStore.getState().dismissedScheduleCodes).toEqual(['S0000001'])
  })

  it('pending 이 없으면 dismissCheckin 은 아무 동작도 하지 않는다', () => {
    useCheckinModalStore.getState().dismissCheckin()
    expect(useCheckinModalStore.getState().dismissedScheduleCodes).toEqual([])
  })

  it('서로 다른 일정을 순차로 닫으면 모두 기록된다', () => {
    useCheckinModalStore.getState().openCheckin('S0000001')
    useCheckinModalStore.getState().dismissCheckin()
    useCheckinModalStore.getState().openCheckin('O0000002')
    useCheckinModalStore.getState().dismissCheckin()

    expect(useCheckinModalStore.getState().dismissedScheduleCodes).toEqual(['S0000001', 'O0000002'])
  })
})
