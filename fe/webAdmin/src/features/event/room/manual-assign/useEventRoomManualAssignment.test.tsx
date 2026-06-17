/**
 * useEventRoomManualAssignment — 수동 배정 mutation 검증
 * - meta: { silent: true } → 에러를 훅이 직접 처리 (전역 핸들러 opt-out)
 * - 성공 → true, alert.success
 * - 실패 → false, alert.error
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'

import { useEventRoomManualAssignment } from '@/features/event/room/manual-assign/useEventRoomManualAssignment'

const mockAlertSuccess = jest.fn()
const mockAlertError = jest.fn()

jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({
    alert: { success: mockAlertSuccess, error: mockAlertError },
  }),
}))

const mockInsertEventRoomAssignment = jest.fn()

jest.mock('@repo/api/event-room', () => ({
  insertEventRoomAssignment: (...args: unknown[]) => mockInsertEventRoomAssignment(...args),
}))

const mockInvalidateRoomAssignmentDomainQueries = jest.fn()

jest.mock('@/features/event/room/queryKeys', () => ({
  invalidateRoomAssignmentDomainQueries: (...args: unknown[]) =>
    mockInvalidateRoomAssignmentDomainQueries(...args),
}))

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

const validPayload = { eventRoomNo: 5, userClientNoList: [100] }

describe('useEventRoomManualAssignment', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockInsertEventRoomAssignment.mockResolvedValue(undefined)
    mockInvalidateRoomAssignmentDomainQueries.mockResolvedValue(undefined)
    mockAlertSuccess.mockResolvedValue(undefined)
    mockAlertError.mockResolvedValue(undefined)
  })

  it('정상 배정 시 API 호출·invalidate·success alert 후 true 반환', async () => {
    const { result } = renderHook(
      () => useEventRoomManualAssignment(null, 10, null),
      { wrapper: createWrapper() },
    )

    let ok: boolean | undefined
    await act(async () => {
      ok = await result.current.handleAssignRoom(validPayload)
    })

    expect(ok).toBe(true)
    expect(mockInsertEventRoomAssignment).toHaveBeenCalledWith({
      eventRoomStayNo: 10,
      eventRoomNo: 5,
      userClientNoList: [100],
      forceAssign: undefined,
    })
    expect(mockInvalidateRoomAssignmentDomainQueries).toHaveBeenCalled()
    expect(mockAlertSuccess).toHaveBeenCalledWith('객실 수동 배정이 완료되었습니다.')
  })

  it('eventRoomStayNo가 null이면 API 미호출·error alert·false 반환', async () => {
    const { result } = renderHook(
      () => useEventRoomManualAssignment(null, null, null),
      { wrapper: createWrapper() },
    )

    let ok: boolean | undefined
    await act(async () => {
      ok = await result.current.handleAssignRoom(validPayload)
    })

    expect(ok).toBe(false)
    expect(mockInsertEventRoomAssignment).not.toHaveBeenCalled()
    expect(mockAlertError).toHaveBeenCalled()
  })

  it('API 실패 시 error alert·false 반환', async () => {
    mockInsertEventRoomAssignment.mockRejectedValue(new Error('배정 실패'))

    const { result } = renderHook(
      () => useEventRoomManualAssignment(null, 10, null),
      { wrapper: createWrapper() },
    )

    let ok: boolean | undefined
    await act(async () => {
      ok = await result.current.handleAssignRoom(validPayload)
    })

    expect(ok).toBe(false)
    expect(mockAlertError).toHaveBeenCalled()
  })

  it('forceAssign 플래그가 있으면 함께 전송된다', async () => {
    const { result } = renderHook(
      () => useEventRoomManualAssignment(null, 10, null),
      { wrapper: createWrapper() },
    )

    await act(async () => {
      await result.current.handleAssignRoom({ ...validPayload, forceAssign: true })
    })

    expect(mockInsertEventRoomAssignment).toHaveBeenCalledWith(
      expect.objectContaining({ forceAssign: true }),
    )
  })
})
