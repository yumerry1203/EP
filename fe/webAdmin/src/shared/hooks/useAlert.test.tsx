/**
 * useAlert 테스트
 *
 * 검증 범위:
 *  1. showConfirm — 기본 동작 (Promise<boolean> 반환)
 *  2. showAlert — 기본 동작 (Promise<void> 반환)
 *  3. pendingRef 직렬화 — 동시 호출 시 드롭
 */
import { act, renderHook } from '@testing-library/react'

import { useAlert, useAlertStore } from './useAlert'

describe('useAlert — showConfirm / showAlert 기본 동작', () => {
  beforeEach(() => {
    act(() => useAlertStore.getState().handleCancel())
  })

  it('showConfirm — handleConfirm 호출 시 true를 resolve한다', async () => {
    const { result } = renderHook(() => useAlert())

    const promise = result.current.alert.confirm({ title: '테스트', description: '확인하시겠습니까?' })

    await act(async () => {
      useAlertStore.getState().handleConfirm()
    })

    expect(await promise).toBe(true)
  })

  it('showConfirm — handleCancel 호출 시 false를 resolve한다', async () => {
    const { result } = renderHook(() => useAlert())

    const promise = result.current.alert.confirm({ title: '테스트' })

    await act(async () => {
      useAlertStore.getState().handleCancel()
    })

    expect(await promise).toBe(false)
  })

  it('showAlert — handleConfirm 호출 시 void로 resolve한다', async () => {
    const { result } = renderHook(() => useAlert())

    const promise = result.current.alert.success('저장되었습니다.')

    await act(async () => {
      useAlertStore.getState().handleConfirm()
    })

    await expect(promise).resolves.toBeUndefined()
  })
})

describe('useAlert — pendingRef 직렬화 (동시 호출 드롭)', () => {
  beforeEach(() => {
    act(() => useAlertStore.getState().handleCancel())
  })

  it('showConfirm 진행 중 두 번째 showConfirm은 즉시 false를 반환한다', async () => {
    const { result } = renderHook(() => useAlert())

    // 첫 번째 pending
    void result.current.alert.confirm({ title: '첫 번째' })

    // 두 번째는 즉시 false
    const secondResult = await result.current.alert.confirm({ title: '두 번째' })
    expect(secondResult).toBe(false)
  })

  it('showConfirm 진행 중 showAlert(error)는 즉시 resolve된다 (무음 드롭)', async () => {
    const { result } = renderHook(() => useAlert())

    void result.current.alert.confirm({ title: '확인 대기 중' })

    // 에러 알림은 드롭되지만 Promise는 resolve됨
    await expect(result.current.alert.error('에러 메시지')).resolves.toBeUndefined()
  })

  it('첫 번째 다이얼로그가 닫히면 두 번째 호출을 처리할 수 있다', async () => {
    const { result } = renderHook(() => useAlert())

    // 첫 번째 열고 닫기
    const firstPromise = result.current.alert.confirm({ title: '첫 번째' })
    await act(async () => {
      useAlertStore.getState().handleCancel()
    })
    await firstPromise

    // 두 번째는 정상 처리
    const secondPromise = result.current.alert.confirm({ title: '두 번째' })
    await act(async () => {
      useAlertStore.getState().handleConfirm()
    })
    expect(await secondPromise).toBe(true)
  })
})
