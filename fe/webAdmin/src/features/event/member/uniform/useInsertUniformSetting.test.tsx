import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

import { useInsertUniformSetting } from './useInsertUniformSetting'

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
  insertEventUniformSetting: jest.fn(),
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

const { insertEventUniformSetting: mockInsertEventUniformSetting } =
  jest.requireMock('@repo/api/event-participant')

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

describe('useInsertUniformSetting', () => {
  beforeEach(() => jest.clearAllMocks())

  const baseRequest = {
    eventCode: 'EVT001',
    uniformCategoryName: '티셔츠',
    optionList: [{ optionName: 'M' }],
    uniformDeadlineSameYn: 'Y' as const,
  }

  it('완전 성공 시 성공 alert을 표시하고 쿼리를 3건 무효화한다', async () => {
    mockInsertEventUniformSetting.mockResolvedValue({ completed: true, removedParticipantList: [] })

    const { result } = renderHook(() => useInsertUniformSetting(), {
      wrapper: createWrapper(),
    })

    await result.current.saveUniformSetting(baseRequest)

    await waitFor(() => {
      expect(mockAlertSuccess).toHaveBeenCalledWith('단체복 설정이 등록되었습니다.')
      expect(mockInvalidateQueries).toHaveBeenCalledTimes(3)
    })
  })

  it('removedParticipantList 존재 시 warning alert을 표시하고 쿼리를 3건 무효화한다', async () => {
    mockInsertEventUniformSetting.mockResolvedValue({
      completed: false,
      removedParticipantList: [{ userClientNo: 1 }, { userClientNo: 2 }],
    })

    const { result } = renderHook(() => useInsertUniformSetting(), {
      wrapper: createWrapper(),
    })

    await result.current.saveUniformSetting(baseRequest)

    await waitFor(() => {
      expect(mockAlertWarning).toHaveBeenCalledWith(
        '단체복이 등록되었으나 2명에게 충돌이 발생했습니다.'
      )
      expect(mockAlertSuccess).not.toHaveBeenCalled()
      expect(mockInvalidateQueries).toHaveBeenCalledTimes(3)
    })
  })

  it('실패 시 null을 반환한다 (alert.error는 전역 핸들러 위임)', async () => {
    mockInsertEventUniformSetting.mockRejectedValue(new Error('fail'))

    const { result } = renderHook(() => useInsertUniformSetting(), {
      wrapper: createWrapper(),
    })

    const returnValue = await result.current.saveUniformSetting(baseRequest)

    expect(mockAlertError).not.toHaveBeenCalled()
    expect(returnValue).toBeNull()
  })
})
