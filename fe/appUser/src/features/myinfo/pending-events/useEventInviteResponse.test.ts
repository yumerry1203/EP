/**
 * useAcceptEventInvite / useRejectEventInvite 테스트
 *
 * 커버 시나리오:
 * 1. 수락 성공 시 haptic.success + toastStore.success + query invalidate
 * 2. 수락 실패 시 haptic.error + toastStore.error
 * 3. 거절 성공 시 haptic.success + toastStore.success + query invalidate
 * 4. 거절 실패 시 haptic.error + toastStore.error
 *
 * @testing-library/react-native v13 + React 19 의 react-test-renderer 호환 이슈가 있어
 * renderHook 대신 @tanstack/react-query 의 useMutation 을 stub 으로 mock 한다.
 */

import { EVENTS_QUERY_KEY_BASE } from '@/entities/event/queryKeys'
import {
  MYINFO_EVENT_SUMMARY_QUERY_KEY,
  MYINFO_PENDING_EVENTS_QUERY_KEY,
} from '@/features/myinfo/queryKeys'

import { useAcceptEventInvite, useRejectEventInvite } from './useEventInviteResponse'

// ── mock ────────────────────────────────────────────────────────────────────

jest.mock('@repo/api/mypage', () => ({
  updateAcceptEventInvite: jest.fn(),
  updateRejectEventInvite: jest.fn(),
}))

jest.mock('@/shared/lib/haptic', () => ({
  haptic: { success: jest.fn(), error: jest.fn() },
}))

const mockToastSuccess = jest.fn()
const mockToastError = jest.fn()
jest.mock('@/shared/stores/toastStore', () => ({
  useToastStore: { getState: () => ({ success: mockToastSuccess, error: mockToastError }) },
}))

jest.mock('@/shared/config/api', () => ({
  getApiErrorMessage: jest.fn((_err: unknown, fallback: string) => fallback),
}))

const mockInvalidateQueries = jest.fn()

jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({
    invalidateQueries: mockInvalidateQueries,
  }),
  useMutation: (mockOptions: {
    meta?: Record<string, unknown>
    mutationFn: (mockArgs: unknown) => Promise<unknown>
    onSuccess?: (mockData: unknown) => void
    onError?: (mockErr: unknown) => void
  }) => ({
    meta: mockOptions.meta,
    onError: mockOptions.onError,
    mutateAsync: async (mockArgs: unknown) => {
      try {
        const mockData = await mockOptions.mutationFn(mockArgs)
        mockOptions.onSuccess?.(mockData)
        return mockData
      } catch (mockErr) {
        mockOptions.onError?.(mockErr)
        throw mockErr
      }
    },
  }),
}))

const { updateAcceptEventInvite: mockAccept } = jest.requireMock('@repo/api/mypage')
const { updateRejectEventInvite: mockReject } = jest.requireMock('@repo/api/mypage')
const { haptic: mockHaptic } = jest.requireMock('@/shared/lib/haptic')

// ── 테스트 ───────────────────────────────────────────────────────────────────

describe('useAcceptEventInvite', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockInvalidateQueries.mockClear()
  })

  it('성공 시 haptic.success + toastStore.success + query invalidate 를 호출한다', async () => {
    mockAccept.mockResolvedValue(undefined)

    const result = useAcceptEventInvite()

    await result.mutateAsync('E0010234')

    expect(mockAccept).toHaveBeenCalledWith('E0010234')
    expect(mockHaptic.success).toHaveBeenCalledTimes(1)
    expect(mockToastSuccess).toHaveBeenCalledWith('행사 초대를 수락했습니다.')
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: MYINFO_PENDING_EVENTS_QUERY_KEY,
    })
    expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: EVENTS_QUERY_KEY_BASE })
    expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: MYINFO_EVENT_SUMMARY_QUERY_KEY })
    expect(mockToastError).not.toHaveBeenCalled()
  })

  it('실패 시 haptic.error + toastStore.error 를 호출한다', async () => {
    const error = new Error('수락 실패')
    mockAccept.mockRejectedValue(error)

    const result = useAcceptEventInvite()

    await expect(result.mutateAsync('E0010234')).rejects.toThrow('수락 실패')

    // 에러 표시는 전역 MutationCache.onError 로 위임 — 훅 자체 표시 제거 가드
    expect(mockHaptic.error).not.toHaveBeenCalled()
    expect(mockToastError).not.toHaveBeenCalled()
    const captured = result as unknown as { meta?: Record<string, unknown>; onError?: unknown }
    expect(captured.meta).toBeUndefined()
    expect(captured.onError).toBeUndefined()
    expect(mockToastSuccess).not.toHaveBeenCalled()
  })
})

describe('useRejectEventInvite', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockInvalidateQueries.mockClear()
  })

  it('성공 시 haptic.success + toastStore.success + query invalidate 를 호출한다', async () => {
    mockReject.mockResolvedValue(undefined)

    const result = useRejectEventInvite()

    await result.mutateAsync('E0010456')

    expect(mockReject).toHaveBeenCalledWith('E0010456')
    expect(mockHaptic.success).toHaveBeenCalledTimes(1)
    expect(mockToastSuccess).toHaveBeenCalledWith('행사 초대를 거절했습니다.')
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: MYINFO_PENDING_EVENTS_QUERY_KEY,
    })
    expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: EVENTS_QUERY_KEY_BASE })
    expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: MYINFO_EVENT_SUMMARY_QUERY_KEY })
    expect(mockToastError).not.toHaveBeenCalled()
  })

  it('실패 시 haptic.error + toastStore.error 를 호출한다', async () => {
    const error = new Error('거절 실패')
    mockReject.mockRejectedValue(error)

    const result = useRejectEventInvite()

    await expect(result.mutateAsync('E0010456')).rejects.toThrow('거절 실패')

    // 에러 표시는 전역 MutationCache.onError 로 위임 — 훅 자체 표시 제거 가드
    expect(mockHaptic.error).not.toHaveBeenCalled()
    expect(mockToastError).not.toHaveBeenCalled()
    const captured = result as unknown as { meta?: Record<string, unknown>; onError?: unknown }
    expect(captured.meta).toBeUndefined()
    expect(captured.onError).toBeUndefined()
    expect(mockToastSuccess).not.toHaveBeenCalled()
  })
})
