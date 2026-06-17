/**
 * refreshAuthContextFromServer 테스트
 *
 * 검증 범위:
 *  - 성공 시: setQueryData(meQueryKey(authEpoch), ctx) + syncFromMe(ctx) 호출
 *  - 실패 시: Error reject — 호출부(useLogin `runLoginFollowUpOrRecover` 등)에서 clearAuth·알림 처리
 */
import { refreshAuthContextFromServer } from './refreshAuthContext'

// ── mock 설정 ────────────────────────────────────────────────────────────────

const mockGetUserContext = jest.fn()
const mockSetQueryData = jest.fn()
const mockInvalidateQueries = jest.fn()
const mockSyncFromMe = jest.fn()

jest.mock('@repo/api/auth', () => ({
  getUserContext: (...args: unknown[]) => mockGetUserContext(...args),
}))

jest.mock('@/shared/config/query-client', () => ({
  queryClient: {
    setQueryData: (...args: unknown[]) => mockSetQueryData(...args),
    invalidateQueries: (...args: unknown[]) => mockInvalidateQueries(...args),
  },
}))

const mockAuthEpoch = 7

jest.mock('@/entities/auth/store', () => ({
  useAuthStore: {
    getState: () => ({
      syncFromMe: (...args: unknown[]) => mockSyncFromMe(...args),
      authEpoch: mockAuthEpoch,
    }),
  },
}))

jest.mock('@/entities/auth/useGetMe', () => ({
  ME_QUERY_KEY: ['auth', 'context'],
  meQueryKey: (epoch: number) => ['auth', 'context', epoch],
}))

// ── 테스트 ───────────────────────────────────────────────────────────────────

const mockCtx = {
  userNo: 1,
  email: 'test@test.com',
  userName: '테스트',
  userRole: 'ADMIN',
}

describe('refreshAuthContextFromServer', () => {
  beforeEach(() => jest.clearAllMocks())

  it('성공 시 setQueryData와 syncFromMe를 meQueryKey(authEpoch)로 호출한다', async () => {
    mockGetUserContext.mockResolvedValue(mockCtx)

    await refreshAuthContextFromServer()

    expect(mockSetQueryData).toHaveBeenCalledWith(['auth', 'context', mockAuthEpoch], mockCtx)
    expect(mockSyncFromMe).toHaveBeenCalledWith(mockCtx)
  })

  it('성공 시 invalidateQueries를 호출하지 않는다', async () => {
    mockGetUserContext.mockResolvedValue(mockCtx)

    await refreshAuthContextFromServer()

    expect(mockInvalidateQueries).not.toHaveBeenCalled()
  })

  it('getUserContext 실패 시 reject하고 invalidateQueries는 호출하지 않는다', async () => {
    mockGetUserContext.mockRejectedValue(new Error('network error'))

    await expect(refreshAuthContextFromServer()).rejects.toThrow('network error')

    expect(mockInvalidateQueries).not.toHaveBeenCalled()
    expect(mockSetQueryData).not.toHaveBeenCalled()
    expect(mockSyncFromMe).not.toHaveBeenCalled()
  })
})
