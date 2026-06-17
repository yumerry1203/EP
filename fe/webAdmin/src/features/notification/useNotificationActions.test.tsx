/**
 * useNotificationActions 테스트
 *
 * 검증 범위:
 *  - handleMarkAsRead: happy-path (queryData 갱신, API 호출)
 *  - handleMarkAsRead: 비유효 id (숫자 아닌 문자열) → noop
 *  - handleMarkAsRead: API 실패 시 롤백 + alert.error
 *  - handleMarkAllAsRead: unreadCount === 0 → noop
 *  - handleMarkAllAsRead: happy-path
 *  - handleMarkAllAsRead: API 실패 시 롤백 + alert.error
 */
import type { NotificationListData } from '@repo/api/notification'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'

import { NOTIFICATION_LIST_QUERY_KEY } from '@/entities/notification/useNotificationListFetch'

import { useNotificationActions } from './useNotificationActions'

// ── mock 설정 ────────────────────────────────────────────────────────────────

const mockAlertError = jest.fn()

jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({
    alert: {
      error: mockAlertError,
    },
  }),
}))

jest.mock('@repo/api/notification', () => ({
  updateNotificationRead: jest.fn(),
  updateAllNotificationRead: jest.fn(),
}))

const {
  updateNotificationRead: mockUpdateNotificationRead,
  updateAllNotificationRead: mockUpdateAllNotificationRead,
} = jest.requireMock('@repo/api/notification')

// ── 공통 픽스처 ───────────────────────────────────────────────────────────────

const makeNotificationData = (
  overrides?: Partial<NotificationListData>
): NotificationListData => ({
  list: [
    {
      notificationNo: 1,
      notificationType: 'EV',
      title: '알림 제목',
      content: '알림 내용',
      link: null,
      regAt: '20260511120000',
      readYn: 'N',
    },
    {
      notificationNo: 2,
      notificationType: 'EV',
      title: '알림 제목2',
      content: '알림 내용2',
      link: null,
      regAt: '20260511130000',
      readYn: 'Y',
    },
  ],
  overLimitYn: 'N',
  unreadCountCurrentClient: 1,
  unreadCountOtherClient: 0,
  ...overrides,
})

const createWrapper = (queryClient: QueryClient) =>
  ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })

// ── 테스트 ───────────────────────────────────────────────────────────────────

describe('useNotificationActions', () => {
  beforeEach(() => jest.clearAllMocks())

  // ── handleMarkAsRead ──────────────────────────────────────────────────────

  describe('handleMarkAsRead', () => {
    it('유효한 id 로 호출 시 queryData 를 낙관적으로 갱신하고 API 를 호출한다', async () => {
      mockUpdateNotificationRead.mockResolvedValue({ readCount: 1, unreadCountCurrentClient: 0, unreadCountOtherClient: 0 })

      const queryClient = createQueryClient()
      const initialData = makeNotificationData()
      queryClient.setQueryData(NOTIFICATION_LIST_QUERY_KEY, initialData)

      const { result } = renderHook(() => useNotificationActions(1), {
        wrapper: createWrapper(queryClient),
      })

      act(() => {
        result.current.handleMarkAsRead(1)
      })
      // 비동기 처리 대기
      await act(async () => {
        await new Promise((r) => setTimeout(r, 0))
      })

      expect(mockUpdateNotificationRead).toHaveBeenCalledWith(1)
      expect(mockAlertError).not.toHaveBeenCalled()

      const updated = queryClient.getQueryData<NotificationListData>(NOTIFICATION_LIST_QUERY_KEY)
      expect(updated?.list[0].readYn).toBe('Y')
      expect(updated?.unreadCountCurrentClient).toBe(0)
    })

    it('비유효 notificationNo (NaN) 는 noop 이다', async () => {
      const queryClient = createQueryClient()
      const initialData = makeNotificationData()
      queryClient.setQueryData(NOTIFICATION_LIST_QUERY_KEY, initialData)

      const { result } = renderHook(() => useNotificationActions(1), {
        wrapper: createWrapper(queryClient),
      })

      act(() => {
        result.current.handleMarkAsRead(Number.NaN)
      })
      await act(async () => {
        await new Promise((r) => setTimeout(r, 0))
      })

      expect(mockUpdateNotificationRead).not.toHaveBeenCalled()
      expect(mockAlertError).not.toHaveBeenCalled()
    })

    it('API 실패 시 이전 queryData 로 롤백하고 alert.error 를 호출한다', async () => {
      const apiError = new Error('server error')
      mockUpdateNotificationRead.mockRejectedValue(apiError)

      const queryClient = createQueryClient()
      const initialData = makeNotificationData()
      queryClient.setQueryData(NOTIFICATION_LIST_QUERY_KEY, initialData)

      const { result } = renderHook(() => useNotificationActions(1), {
        wrapper: createWrapper(queryClient),
      })

      act(() => {
        result.current.handleMarkAsRead(1)
      })
      await act(async () => {
        await new Promise((r) => setTimeout(r, 0))
      })

      expect(mockAlertError).toHaveBeenCalled()

      // 롤백 확인: 원래 readYn 'N' 복원
      const rolled = queryClient.getQueryData<NotificationListData>(NOTIFICATION_LIST_QUERY_KEY)
      expect(rolled?.list[0].readYn).toBe('N')
      expect(rolled?.unreadCountCurrentClient).toBe(1)
    })
  })

  // ── handleMarkAllAsRead ───────────────────────────────────────────────────

  describe('handleMarkAllAsRead', () => {
    it('unreadCount === 0 이면 API 를 호출하지 않는다', async () => {
      const queryClient = createQueryClient()

      const { result } = renderHook(() => useNotificationActions(0), {
        wrapper: createWrapper(queryClient),
      })

      await act(async () => {
        await result.current.handleMarkAllAsRead()
      })

      expect(mockUpdateAllNotificationRead).not.toHaveBeenCalled()
      expect(mockAlertError).not.toHaveBeenCalled()
    })

    it('unreadCount > 0 이면 모든 알림을 Y 로 갱신하고 API 를 호출한다', async () => {
      mockUpdateAllNotificationRead.mockResolvedValue({ readCount: 1, unreadCountCurrentClient: 0, unreadCountOtherClient: 0 })

      const queryClient = createQueryClient()
      const initialData = makeNotificationData()
      queryClient.setQueryData(NOTIFICATION_LIST_QUERY_KEY, initialData)

      const { result } = renderHook(() => useNotificationActions(1), {
        wrapper: createWrapper(queryClient),
      })

      await act(async () => {
        await result.current.handleMarkAllAsRead()
      })

      expect(mockUpdateAllNotificationRead).toHaveBeenCalled()
      expect(mockAlertError).not.toHaveBeenCalled()

      const updated = queryClient.getQueryData<NotificationListData>(NOTIFICATION_LIST_QUERY_KEY)
      expect(updated?.list.every((row) => row.readYn === 'Y')).toBe(true)
      expect(updated?.unreadCountCurrentClient).toBe(0)
    })

    it('API 실패 시 이전 queryData 로 롤백하고 alert.error 를 호출한다', async () => {
      const apiError = new Error('server error')
      mockUpdateAllNotificationRead.mockRejectedValue(apiError)

      const queryClient = createQueryClient()
      const initialData = makeNotificationData()
      queryClient.setQueryData(NOTIFICATION_LIST_QUERY_KEY, initialData)

      const { result } = renderHook(() => useNotificationActions(1), {
        wrapper: createWrapper(queryClient),
      })

      await act(async () => {
        await result.current.handleMarkAllAsRead()
      })

      expect(mockAlertError).toHaveBeenCalled()

      // 롤백 확인: 원래 데이터 복원
      const rolled = queryClient.getQueryData<NotificationListData>(NOTIFICATION_LIST_QUERY_KEY)
      expect(rolled?.list[0].readYn).toBe('N')
      expect(rolled?.unreadCountCurrentClient).toBe(1)
    })
  })
})
