/**
 * useGetNotificationList 테스트
 *
 * Jest 환경에서 renderHook + 실제 QueryClientProvider 를 사용하면
 * nativewind/jsx-runtime → react-native-css-interop →
 * NativeAppearance.getColorScheme 체인이 트리거돼 실행 불가.
 * useMarkNotiRead.test.ts 와 동일하게 @tanstack/react-query 를 stub mock 하고
 * queryFn / select 를 직접 캡처·호출해 변환 로직을 검증한다.
 */

import type { NotificationListData } from '@repo/api/notification'
import { getNotificationList } from '@repo/api/notification'

import { useGetNotificationList } from './useGetNotificationList'

// React hooks 패스스루 mock — useCallback 등을 일반 함수처럼 호출 가능
jest.mock('react', () => {
  const actual = jest.requireActual('react')
  return {
    ...actual,
    useCallback: (cb: unknown) => cb,
  }
})

// ── @tanstack/react-query stub ────────────────────────────────────────────────

type UseQueryOptions = {
  queryKey: readonly unknown[]
  queryFn: () => Promise<NotificationListData>
  staleTime?: number
  select?: (data: NotificationListData) => unknown
}

const capturedOptions: UseQueryOptions[] = []

jest.mock('@tanstack/react-query', () => ({
  useQuery: (options: UseQueryOptions) => {
    capturedOptions.push(options)
    return { data: undefined, isLoading: true, isSuccess: false, refetch: jest.fn() }
  },
}))

// expo-router 의 useFocusEffect — 노티 Tab 진입 시 refetch (테스트에선 noop)
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
}))

// shared/hooks/useRefetchOnRefocus — 내부 useRef·useCallback 호출이 React 컨텍스트 밖에서
// 발생하므로 테스트에선 noop 으로 모킹
jest.mock('@/shared/hooks/useRefetchOnRefocus', () => ({
  useRefetchOnRefocus: jest.fn(),
}))

// ── @repo/api/notification mock ───────────────────────────────────────────────

jest.mock('@repo/api/notification', () => ({
  getNotificationList: jest.fn(),
}))

// ── 헬퍼 ─────────────────────────────────────────────────────────────────────

const makeResponse = (overrides: Partial<NotificationListData> = {}): NotificationListData => ({
  list: [],
  overLimitYn: 'N',
  unreadCountCurrentClient: 0,
  unreadCountOtherClient: 0,
  ...overrides,
})

// ── 테스트 ───────────────────────────────────────────────────────────────────

describe('useGetNotificationList', () => {
  beforeEach(() => {
    capturedOptions.length = 0
    jest.clearAllMocks()
  })

  it('서버 응답을 UI NotiItem 배열 + 메타로 변환', () => {
    useGetNotificationList()

    const options = capturedOptions[capturedOptions.length - 1]
    expect(options).toBeDefined()

    const serverData = makeResponse({
      list: [
        {
          notificationNo: 1,
          notificationType: '행사초대',
          title: '2026 제주 썸머 페스티벌',
          content: '행사 초대장이 도착했습니다.',
          link: '/events/EVT123',
          regAt: '20251218153459',
          readYn: 'N',
        },
      ],
      overLimitYn: 'N',
      unreadCountCurrentClient: 1,
      unreadCountOtherClient: 0,
    })

    const selected = options.select!(serverData) as ReturnType<NonNullable<typeof options.select>>

    expect((selected as { list: unknown[] }).list).toHaveLength(1)
    expect((selected as { list: Record<string, unknown>[] }).list[0]).toMatchObject({
      id: '1',
      notificationType: '행사초대',
      title: '2026 제주 썸머 페스티벌',
      isRead: false,
      link: '/events/EVT123',
    })
    expect((selected as { overLimit: boolean }).overLimit).toBe(false)
    expect((selected as { unreadCountCurrentClient: number }).unreadCountCurrentClient).toBe(1)
  })

  it('빈 list 응답을 정상 처리', () => {
    useGetNotificationList()

    const options = capturedOptions[capturedOptions.length - 1]
    const selected = options.select!(makeResponse()) as { list: unknown[] }

    expect(selected.list).toEqual([])
  })

  it('overLimitYn=Y → overLimit true', () => {
    useGetNotificationList()

    const options = capturedOptions[capturedOptions.length - 1]
    const selected = options.select!(makeResponse({ overLimitYn: 'Y' })) as {
      overLimit: boolean
    }

    expect(selected.overLimit).toBe(true)
  })

  it('실 API getNotificationList 를 queryFn 으로 사용', () => {
    useGetNotificationList()

    const options = capturedOptions[capturedOptions.length - 1]
    expect(options.queryFn).toBe(getNotificationList)
  })
})
