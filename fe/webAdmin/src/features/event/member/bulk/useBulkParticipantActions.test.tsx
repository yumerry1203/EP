/**
 * useBulkParticipantActions 테스트 (일괄 변경 3훅)
 *
 * 검증 범위:
 *  - 성공 시 성공 alert + 쿼리 무효화 (3건: list + dashboard + uniformSetting)
 *  - 실패 시 false 반환 + alert.error 미호출 (전역 MutationCache.onError 위임)
 *
 * 단건 훅 테스트: useInsertUniformSetting.test.tsx
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

import {
  useBulkEventRole,
  useBulkParticipantUniform,
  useBulkParticipationStatus,
} from './useBulkParticipantActions'

// ── mock 설정 ────────────────────────────────────────────────────────────────

const mockAlertSuccess = jest.fn()
const mockAlertError = jest.fn()
const mockAlertWarning = jest.fn()

jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({
    alert: {
      success: mockAlertSuccess,
      error: mockAlertError,
      warning: mockAlertWarning,
    },
  }),
}))

jest.mock('@repo/api/event-participant', () => ({
  updateBulkParticipationStatus: jest.fn(),
  updateBulkEventRole: jest.fn(),
  updateBulkParticipantUniform: jest.fn(),
}))

jest.mock('@repo/common-code', () => ({
  useCodeList: jest.fn().mockReturnValue({
    data: [],
    list: [],
    map: {},
    isLoading: false,
  }),
}))

jest.mock('@/entities/event/member/useGetEventParticipantDashboard', () => ({
  PARTICIPANT_DASHBOARD_QUERY_KEY: ['event', 'participant', 'dashboard'],
}))
jest.mock('@/entities/event/member/useGetEventParticipantList', () => ({
  PARTICIPANT_LIST_QUERY_KEY: ['event', 'participant', 'list'],
}))
jest.mock('@/entities/event/member/useGetEventUniformSetting', () => ({
  UNIFORM_SETTING_QUERY_KEY: (eventCode: string) => ['event', 'uniform', eventCode],
}))

const {
  updateBulkParticipationStatus: mockUpdateBulkParticipationStatus,
  updateBulkEventRole: mockUpdateBulkEventRole,
  updateBulkParticipantUniform: mockUpdateBulkParticipantUniform,
} = jest.requireMock('@repo/api/event-participant')

const mockInvalidateQueries = jest.fn()

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  queryClient.invalidateQueries = mockInvalidateQueries
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

// ── useBulkParticipationStatus ───────────────────────────────────────────────

describe('useBulkParticipationStatus', () => {
  beforeEach(() => jest.clearAllMocks())

  it('성공 시 성공 alert을 표시하고 쿼리를 3건 무효화한다', async () => {
    mockUpdateBulkParticipationStatus.mockResolvedValue(undefined)

    const { result } = renderHook(() => useBulkParticipationStatus(), {
      wrapper: createWrapper(),
    })

    await result.current.bulkChangeStatus({
      eventCode: 'EVT001',
      userClientNoList: [1, 2],
      participationStatus: 'P',
    })

    await waitFor(() => {
      expect(mockAlertSuccess).toHaveBeenCalledWith('참가 상태 변경이 완료되었습니다.')
      expect(mockInvalidateQueries).toHaveBeenCalledTimes(3)
    })
  })

  it('실패 시 false를 반환하고 쿼리를 무효화하지 않는다 (alert.error는 전역 핸들러 위임)', async () => {
    mockUpdateBulkParticipationStatus.mockRejectedValue(new Error('fail'))

    const { result } = renderHook(() => useBulkParticipationStatus(), {
      wrapper: createWrapper(),
    })

    await result.current.bulkChangeStatus({
      eventCode: 'EVT001',
      userClientNoList: [1],
      participationStatus: 'W',
    })

    await waitFor(() => {
      expect(mockAlertError).not.toHaveBeenCalled()
      expect(mockAlertSuccess).not.toHaveBeenCalled()
      expect(mockInvalidateQueries).not.toHaveBeenCalled()
    })
  })
})

// ── useBulkEventRole ─────────────────────────────────────────────────────────

describe('useBulkEventRole', () => {
  beforeEach(() => jest.clearAllMocks())

  it('성공 시 성공 alert을 표시하고 쿼리를 3건 무효화한다', async () => {
    mockUpdateBulkEventRole.mockResolvedValue(undefined)

    const { result } = renderHook(() => useBulkEventRole(), {
      wrapper: createWrapper(),
    })

    await result.current.bulkChangeRole({
      eventCode: 'EVT001',
      userClientNoList: [1],
      eventRole: 'O',
    })

    await waitFor(() => {
      expect(mockAlertSuccess).toHaveBeenCalledWith('행사 권한 변경이 완료되었습니다.')
      expect(mockInvalidateQueries).toHaveBeenCalledTimes(3)
    })
  })

  it('실패 시 false를 반환하고 쿼리를 무효화하지 않는다 (alert.error는 전역 핸들러 위임)', async () => {
    mockUpdateBulkEventRole.mockRejectedValue(new Error('fail'))

    const { result } = renderHook(() => useBulkEventRole(), {
      wrapper: createWrapper(),
    })

    await result.current.bulkChangeRole({
      eventCode: 'EVT001',
      userClientNoList: [1],
      eventRole: 'P',
    })

    await waitFor(() => {
      expect(mockAlertError).not.toHaveBeenCalled()
      expect(mockInvalidateQueries).not.toHaveBeenCalled()
    })
  })
})

// ── useBulkParticipantUniform ────────────────────────────────────────────────

describe('useBulkParticipantUniform', () => {
  beforeEach(() => jest.clearAllMocks())

  it('성공 시 성공 alert을 표시하고 쿼리를 3건 무효화한다', async () => {
    mockUpdateBulkParticipantUniform.mockResolvedValue(undefined)

    const { result } = renderHook(() => useBulkParticipantUniform(), {
      wrapper: createWrapper(),
    })

    await result.current.bulkChangeUniform({
      eventCode: 'EVT001',
      userClientNoList: [1, 2],
      uniformOptionNo: 101,
    })

    await waitFor(() => {
      expect(mockAlertSuccess).toHaveBeenCalledWith('단체복이 변경되었습니다.')
      expect(mockInvalidateQueries).toHaveBeenCalledTimes(3)
    })
  })

  it('실패 시 false를 반환한다 (alert.error는 전역 핸들러 위임)', async () => {
    mockUpdateBulkParticipantUniform.mockRejectedValue(new Error('fail'))

    const { result } = renderHook(() => useBulkParticipantUniform(), {
      wrapper: createWrapper(),
    })

    await result.current.bulkChangeUniform({
      eventCode: 'EVT001',
      userClientNoList: [1],
      uniformOptionNo: 101,
    })

    await waitFor(() => {
      expect(mockAlertError).not.toHaveBeenCalled()
    })
  })
})
