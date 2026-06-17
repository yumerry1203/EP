/**
 * useGetInviteInfo / useInviteResponse 테스트
 *
 * 커버 시나리오:
 * 1. useGetInviteInfo: clientNameEnglish + inviteEmail 이 있을 때 enabled=true, queryFn 이 getInviteInfo 호출
 * 2. useGetInviteInfo: 파라미터 미제공 시 enabled=false
 * 3. useInviteResponse.accept: registered=true → acceptInvite 호출 + haptic.success
 * 4. useInviteResponse.accept: registered=false → acceptInviteNoAuth 호출
 * 5. useInviteResponse.reject: 성공 시 INVITE_INFO_QUERY_KEY_BASE invalidate
 * 6. useInviteResponse.accept: userInviteNo 미제공 시 throw
 * 7. useInviteResponse.accept: 실패 시 haptic.error + toastStore.error
 *
 * @testing-library/react-native v13 + React 19 의 react-test-renderer 호환 이슈가 있어
 * renderHook 대신 @tanstack/react-query 의 useQuery/useMutation 을 stub 으로 mock 한다.
 */

import { INVITE_INFO_QUERY_KEY_BASE } from '@/features/invitation/queryKeys'

import { useGetInviteInfo, useInviteResponse } from './useInvitation'

// ── mock ────────────────────────────────────────────────────────────────────

jest.mock('@repo/api/invite', () => ({
  getInviteInfo: jest.fn(),
  updateAcceptInvite: jest.fn(),
  updateAcceptInviteNoAuth: jest.fn(),
  updateRejectInvite: jest.fn(),
  updateRejectInviteNoAuth: jest.fn(),
}))

jest.mock('@/shared/lib/haptic', () => ({
  haptic: { success: jest.fn(), error: jest.fn() },
}))

const mockToastError = jest.fn()
jest.mock('@/shared/stores/toastStore', () => ({
  useToastStore: { getState: () => ({ error: mockToastError }) },
}))

jest.mock('@/shared/config/api', () => ({
  getApiErrorMessage: jest.fn((_err: unknown, fallback: string) => fallback),
}))

const mockInvalidateQueries = jest.fn()
const mockUseQueryCalls: {
  queryKey: readonly unknown[]
  queryFn: () => Promise<unknown>
  enabled?: boolean
  staleTime?: number
}[] = []

jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({
    invalidateQueries: mockInvalidateQueries,
  }),
  useQuery: (mockOptions: {
    queryKey: readonly unknown[]
    queryFn: () => Promise<unknown>
    enabled?: boolean
    staleTime?: number
  }) => {
    mockUseQueryCalls.push(mockOptions)
    return { data: undefined, isLoading: false, isSuccess: false, fetchStatus: 'idle' }
  },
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

const {
  getInviteInfo: mockGetInviteInfo,
  updateAcceptInvite: mockAcceptInvite,
  updateAcceptInviteNoAuth: mockAcceptInviteNoAuth,
  updateRejectInvite: mockRejectInvite,
  updateRejectInviteNoAuth: mockRejectInviteNoAuth,
} = jest.requireMock('@repo/api/invite')

const { haptic: mockHaptic } = jest.requireMock('@/shared/lib/haptic')

// ── 테스트 ───────────────────────────────────────────────────────────────────

describe('useGetInviteInfo', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseQueryCalls.length = 0
  })

  it('clientNameEnglish + inviteEmail 이 있으면 enabled=true 이고 queryFn 이 getInviteInfo 를 호출한다', async () => {
    const fakeInfo = { userInviteNo: 1, registeredUser: true }
    mockGetInviteInfo.mockResolvedValue(fakeInfo)

    useGetInviteInfo('acme-corp', 'user@example.com')

    const lastCall = mockUseQueryCalls[mockUseQueryCalls.length - 1]
    expect(lastCall.enabled).toBe(true)

    const result = await lastCall.queryFn()

    expect(mockGetInviteInfo).toHaveBeenCalledWith('acme-corp', 'user@example.com')
    expect(result).toEqual(fakeInfo)
  })

  it('파라미터가 없으면 enabled=false 이고 queryFn 이 undefined 를 반환한다', async () => {
    useGetInviteInfo(undefined, undefined)

    const lastCall = mockUseQueryCalls[mockUseQueryCalls.length - 1]
    expect(lastCall.enabled).toBe(false)

    // queryFn 을 직접 실행해도 getInviteInfo 는 호출되지 않음 (guard 로직)
    const result = await lastCall.queryFn()
    expect(result).toBeUndefined()
    expect(mockGetInviteInfo).not.toHaveBeenCalled()
  })
})

describe('useInviteResponse', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockInvalidateQueries.mockClear()
  })

  it('accept registered=true 이면 acceptInvite 를 호출하고 haptic.success 를 실행한다', async () => {
    mockAcceptInvite.mockResolvedValue({ accessToken: 'tok' })

    const { accept } = useInviteResponse(77)

    await accept.mutateAsync(true)

    expect(mockAcceptInvite).toHaveBeenCalledWith(77)
    expect(mockAcceptInviteNoAuth).not.toHaveBeenCalled()
    expect(mockHaptic.success).toHaveBeenCalledTimes(1)
  })

  it('accept registered=false 이면 acceptInviteNoAuth 를 호출한다', async () => {
    mockAcceptInviteNoAuth.mockResolvedValue({})

    const { accept } = useInviteResponse(88)

    await accept.mutateAsync(false)

    expect(mockAcceptInviteNoAuth).toHaveBeenCalledWith(88)
    expect(mockAcceptInvite).not.toHaveBeenCalled()
  })

  it('reject 성공 시 INVITE_INFO_QUERY_KEY_BASE invalidate 를 호출한다', async () => {
    mockRejectInvite.mockResolvedValue(undefined)

    const { reject } = useInviteResponse(99)

    await reject.mutateAsync(true)

    expect(mockRejectInvite).toHaveBeenCalledWith(99)
    expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: INVITE_INFO_QUERY_KEY_BASE })
    expect(mockHaptic.success).toHaveBeenCalledTimes(1)
  })

  it('reject registered=false 이면 rejectInviteNoAuth 를 호출한다', async () => {
    mockRejectInviteNoAuth.mockResolvedValue(undefined)

    const { reject } = useInviteResponse(55)

    await reject.mutateAsync(false)

    expect(mockRejectInviteNoAuth).toHaveBeenCalledWith(55)
  })

  it('userInviteNo 가 없으면 accept 시 에러를 throw 한다', async () => {
    const { accept } = useInviteResponse(undefined)

    await expect(accept.mutateAsync(true)).rejects.toThrow('userInviteNo required')
    expect(mockAcceptInvite).not.toHaveBeenCalled()
  })

  it('accept 실패 시 전역 onError 위임 — meta 없이 전역 onError 위임(서버 message)', async () => {
    const error = new Error('수락 실패')
    mockAcceptInvite.mockRejectedValue(error)

    const { accept } = useInviteResponse(11)

    await expect(accept.mutateAsync(true)).rejects.toThrow('수락 실패')

    // 에러 표시는 전역 MutationCache.onError 로 위임 — 훅 자체 표시 제거 가드
    expect(mockHaptic.error).not.toHaveBeenCalled()
    expect(mockToastError).not.toHaveBeenCalled()
    const captured = accept as unknown as { meta?: Record<string, unknown>; onError?: unknown }
    expect(captured.meta).toBeUndefined()
    expect(captured.onError).toBeUndefined()
  })
})
