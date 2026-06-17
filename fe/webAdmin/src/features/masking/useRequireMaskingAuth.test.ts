/**
 * useRequireMaskingAuth — 마스킹 인증 마운트 가드 훅 단위 테스트
 */
import { renderHook } from '@testing-library/react'

import { useMaskingSessionStore } from '@/entities/masking/store'

import { useMaskingAuthHostStore } from './maskingAuthHostStore'
import { useRequireMaskingAuth } from './useRequireMaskingAuth'

describe('useRequireMaskingAuth', () => {
  beforeEach(() => {
    // 각 테스트 시작 전 store 초기화
    useMaskingSessionStore.setState({
      enabled: false,
      grantedAt: null,
      expiresAt: null,
      ttlSeconds: null,
    })
    useMaskingAuthHostStore.setState({ isRequested: false })
  })

  it('세션 미인증이면 mount 시 호스트에 트리거 요청', () => {
    renderHook(() => useRequireMaskingAuth())
    expect(useMaskingAuthHostStore.getState().isRequested).toBe(true)
  })

  it('세션 인증 + 미만료이면 트리거 안 함', () => {
    useMaskingSessionStore.setState({
      enabled: true,
      grantedAt: '20260521000000',
      expiresAt: new Date(Date.now() + 600_000).toISOString(),
      ttlSeconds: 600,
    })
    renderHook(() => useRequireMaskingAuth())
    expect(useMaskingAuthHostStore.getState().isRequested).toBe(false)
  })

  it('세션 enabled=true 지만 expiresAt 과거이면 트리거', () => {
    useMaskingSessionStore.setState({
      enabled: true,
      grantedAt: '20260520000000',
      expiresAt: new Date(Date.now() - 1000).toISOString(),
      ttlSeconds: 600,
    })
    renderHook(() => useRequireMaskingAuth())
    expect(useMaskingAuthHostStore.getState().isRequested).toBe(true)
  })

  it('enabled: false 옵션이면 세션 미인증이어도 트리거 안 함', () => {
    renderHook(() => useRequireMaskingAuth({ enabled: false }))
    expect(useMaskingAuthHostStore.getState().isRequested).toBe(false)
  })

  it('enabled false → true 전환 시 트리거 1회', () => {
    const { rerender } = renderHook(({ open }) => useRequireMaskingAuth({ enabled: open }), {
      initialProps: { open: false },
    })
    expect(useMaskingAuthHostStore.getState().isRequested).toBe(false)

    rerender({ open: true })
    expect(useMaskingAuthHostStore.getState().isRequested).toBe(true)
  })

  it('mount 후 세션 enabled가 false로 바뀌어도(만료) 자동 재트리거 안 함', () => {
    useMaskingSessionStore.setState({
      enabled: true,
      grantedAt: '20260521000000',
      expiresAt: new Date(Date.now() + 600_000).toISOString(),
      ttlSeconds: 600,
    })
    const { rerender } = renderHook(() => useRequireMaskingAuth())
    expect(useMaskingAuthHostStore.getState().isRequested).toBe(false)

    // TTL 만료 시뮬레이션
    useMaskingSessionStore.setState({
      enabled: false,
      grantedAt: null,
      expiresAt: null,
      ttlSeconds: null,
    })
    rerender()

    // enabled가 변하지 않았으므로 useEffect 재실행 없음 → 트리거 X
    expect(useMaskingAuthHostStore.getState().isRequested).toBe(false)
  })
})
