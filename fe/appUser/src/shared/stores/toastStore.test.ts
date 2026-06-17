import { useToastStore } from './toastStore'

beforeEach(() => {
  useToastStore.getState().clear()
  jest.useFakeTimers()
})

afterEach(() => {
  jest.useRealTimers()
})

describe('toastStore', () => {
  it('success 토스트 추가', () => {
    useToastStore.getState().success('저장되었습니다')
    const toasts = useToastStore.getState().toasts
    expect(toasts).toHaveLength(1)
    expect(toasts[0].type).toBe('success')
    expect(toasts[0].message).toBe('저장되었습니다')
  })

  it('error 토스트 추가', () => {
    useToastStore.getState().error('오류가 발생했습니다')
    const toasts = useToastStore.getState().toasts
    expect(toasts).toHaveLength(1)
    expect(toasts[0].type).toBe('error')
  })

  it('warning 토스트 추가', () => {
    useToastStore.getState().warning('주의가 필요합니다')
    const toasts = useToastStore.getState().toasts
    expect(toasts[0].type).toBe('warning')
  })

  it('info 토스트 추가', () => {
    useToastStore.getState().info('안내 메시지')
    const toasts = useToastStore.getState().toasts
    expect(toasts[0].type).toBe('info')
  })

  it('여러 토스트 추가', () => {
    useToastStore.getState().success('첫 번째')
    useToastStore.getState().error('두 번째')
    expect(useToastStore.getState().toasts).toHaveLength(2)
  })

  it('remove로 특정 토스트 제거', () => {
    useToastStore.getState().success('남을 토스트')
    useToastStore.getState().error('제거할 토스트')
    const toasts = useToastStore.getState().toasts
    const removeId = toasts[1].id

    useToastStore.getState().remove(removeId)
    expect(useToastStore.getState().toasts).toHaveLength(1)
    expect(useToastStore.getState().toasts[0].message).toBe('남을 토스트')
  })

  it('clear로 전체 제거', () => {
    useToastStore.getState().success('첫 번째')
    useToastStore.getState().error('두 번째')
    useToastStore.getState().clear()
    expect(useToastStore.getState().toasts).toHaveLength(0)
  })

  it('duration 후 자동 제거', () => {
    useToastStore.getState().show('자동 제거', 'info', 1000)
    expect(useToastStore.getState().toasts).toHaveLength(1)

    jest.advanceTimersByTime(1000)
    expect(useToastStore.getState().toasts).toHaveLength(0)
  })

  it('고유한 id 생성', () => {
    useToastStore.getState().success('첫 번째')
    useToastStore.getState().success('두 번째')
    const toasts = useToastStore.getState().toasts
    expect(toasts[0].id).not.toBe(toasts[1].id)
  })
})
