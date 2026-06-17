import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'

import { useScheduleShare } from './useScheduleShare'

const mockAlertError = jest.fn()
const mockAlertSuccess = jest.fn()
const mockAlertConfirm = jest.fn()
const mockInvalidate = jest.fn()

const mockUpdateEventScheduleShare = jest.fn()
const mockGetEventScheduleShareCheck = jest.fn()

jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({
    alert: {
      error: mockAlertError,
      success: mockAlertSuccess,
      confirm: mockAlertConfirm,
    },
  }),
}))

jest.mock('@/entities/event/store', () => ({
  useEventSelectionStore: (selector: (state: { selectedEventCode: string | null }) => unknown) =>
    selector({ selectedEventCode: 'EVT001' }),
}))

jest.mock('@/features/event/schedule/queryKeys', () => ({
  scheduleKeys: {
    all: ['schedule'],
    shareCheck: (eventCode: string | null | undefined) => ['schedule', 'shareCheck', eventCode],
  },
  useInvalidateSchedule: () => mockInvalidate,
}))

jest.mock('@repo/api/schedule', () => ({
  getEventScheduleShareCheck: (...args: unknown[]) => mockGetEventScheduleShareCheck(...args),
  updateEventScheduleShare: (...args: unknown[]) => mockUpdateEventScheduleShare(...args),
}))

jest.mock('@repo/api', () => ({
  getApiErrorMessage: (_err: unknown, fallback: string) => fallback,
}))

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

describe('useScheduleShare', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockAlertConfirm.mockResolvedValue(true)
  })

  it('일정 미등록 날짜가 있으면 첫 번째 문구로 에러를 표시한다', async () => {
    const checkData = {
      shareableYn: 'N',
      blockingItemList: [
        {
          blockingType: 'DATE_WITHOUT_SCHEDULE',
          message: '서버 원문',
        },
      ],
    }
    mockGetEventScheduleShareCheck.mockResolvedValue(checkData)

    const { result } = renderHook(() => useScheduleShare(), { wrapper: createWrapper() })

    await result.current.handleShare()

    expect(mockAlertError).toHaveBeenCalledWith(
      '일정이 미등록된 날짜가 있습니다.\n일정을 다시 확인해 주세요.'
    )
    expect(mockAlertConfirm).not.toHaveBeenCalled()
    expect(mockUpdateEventScheduleShare).not.toHaveBeenCalled()
  })

  it('일반 일정 참가자 미등록이 있으면 두 번째 문구로 에러를 표시한다', async () => {
    const checkData = {
      shareableYn: 'N',
      blockingItemList: [
        {
          blockingType: 'PARTICIPANT_NOT_REGISTERED',
          message: '서버 원문',
        },
      ],
    }
    mockGetEventScheduleShareCheck.mockResolvedValue(checkData)

    const { result } = renderHook(() => useScheduleShare(), { wrapper: createWrapper() })

    await result.current.handleShare()

    expect(mockAlertError).toHaveBeenCalledWith(
      '참가자가 미등록된 일정이 있습니다.\n일정별 참가자를 다시 확인해 주세요.'
    )
    expect(mockAlertConfirm).not.toHaveBeenCalled()
    expect(mockUpdateEventScheduleShare).not.toHaveBeenCalled()
  })

  it('그 외(옵션 일정 포함) 차단 항목은 서버 메시지를 그대로 표시한다', async () => {
    const checkData = {
      shareableYn: 'N',
      blockingItemList: [
        {
          blockingType: 'OPTION_ITEM_INVALID',
          message: '옵션일정에 미설정 항목이 있습니다.',
        },
      ],
    }
    mockGetEventScheduleShareCheck.mockResolvedValue(checkData)

    const { result } = renderHook(() => useScheduleShare(), { wrapper: createWrapper() })

    await result.current.handleShare()

    expect(mockAlertError).toHaveBeenCalledWith('옵션일정에 미설정 항목이 있습니다.')
    expect(mockAlertConfirm).not.toHaveBeenCalled()
    expect(mockUpdateEventScheduleShare).not.toHaveBeenCalled()
  })

  it('stale shareCheck 캐시가 있어도 공유 시 최신 API를 조회한다', async () => {
    const staleCheck = {
      shareableYn: 'N',
      blockingItemList: [
        {
          blockingType: 'PARTICIPANT_NOT_REGISTERED',
          message: 'stale',
        },
      ],
    }
    const freshCheck = {
      shareableYn: 'Y',
      blockingItemList: [],
    }

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })
    queryClient.setQueryData(['schedule', 'shareCheck', 'EVT001'], staleCheck)
    queryClient.invalidateQueries({ queryKey: ['schedule'] })

    mockGetEventScheduleShareCheck.mockResolvedValue(freshCheck)
    mockUpdateEventScheduleShare.mockResolvedValue({
      scheduleShareYn: 'Y',
    })

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )

    const { result } = renderHook(() => useScheduleShare(), { wrapper })

    await result.current.handleShare()

    expect(mockGetEventScheduleShareCheck).toHaveBeenCalledWith('EVT001')
    expect(mockAlertError).not.toHaveBeenCalled()
    expect(mockAlertConfirm).toHaveBeenCalledTimes(1)
    expect(mockUpdateEventScheduleShare).toHaveBeenCalledWith('EVT001')
  })

  it('공유 가능이면 확인 후 공유 API를 호출한다', async () => {
    const checkData = {
      shareableYn: 'Y',
      blockingItemList: [],
    }
    mockGetEventScheduleShareCheck.mockResolvedValue(checkData)
    mockUpdateEventScheduleShare.mockResolvedValue({
      scheduleShareYn: 'Y',
      scheduleSharedAt: '2026-04-27T00:00:00Z',
      sharedScheduleCount: 1,
    })

    const { result } = renderHook(() => useScheduleShare(), { wrapper: createWrapper() })

    await result.current.handleShare()

    expect(mockAlertConfirm).toHaveBeenCalledTimes(1)
    expect(mockUpdateEventScheduleShare).toHaveBeenCalledWith('EVT001')
    expect(mockAlertSuccess).toHaveBeenCalledWith('일정 공유가 완료되었습니다.')
  })
})
