/**
 * maskingAuthHostStore — 마스킹 인증 호스트 트리거 store 단위 테스트
 */
import { useMaskingAuthHostStore } from './maskingAuthHostStore'

describe('maskingAuthHostStore', () => {
  beforeEach(() => {
    useMaskingAuthHostStore.setState({ isRequested: false })
  })

  it('초기 isRequested 는 false', () => {
    expect(useMaskingAuthHostStore.getState().isRequested).toBe(false)
  })

  it('request() 호출 시 isRequested true', () => {
    useMaskingAuthHostStore.getState().request()
    expect(useMaskingAuthHostStore.getState().isRequested).toBe(true)
  })

  it('dismiss() 호출 시 isRequested false', () => {
    useMaskingAuthHostStore.setState({ isRequested: true })
    useMaskingAuthHostStore.getState().dismiss()
    expect(useMaskingAuthHostStore.getState().isRequested).toBe(false)
  })

  it('request → dismiss 사이클 반복 정상', () => {
    const store = useMaskingAuthHostStore.getState()
    store.request()
    expect(useMaskingAuthHostStore.getState().isRequested).toBe(true)
    store.dismiss()
    expect(useMaskingAuthHostStore.getState().isRequested).toBe(false)
    store.request()
    expect(useMaskingAuthHostStore.getState().isRequested).toBe(true)
  })
})
