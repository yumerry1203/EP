/**
 * useMyInfo / useUserProfile hook tests
 *
 * useMyInfo 는 context + summary 두 쿼리를 함께 소비하므로
 * summary 미완료 시 data 를 보류하고 isLoading/isError 를 합산하는지 확인한다.
 */

import { useMyInfo } from './useUserProfile'

const mockUseQuery = jest.fn()

jest.mock('react', () => {
  const actual = jest.requireActual('react')
  return {
    ...actual,
    useCallback: (cb: unknown) => cb,
    useMemo: (factory: unknown) => (typeof factory === 'function' ? factory() : factory),
  }
})

jest.mock('@tanstack/react-query', () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
}))

jest.mock('@repo/common-code', () => ({
  useCodeList: () => ({
    map: {
      ADMIN: '관리자',
      MEMBER: '구성원',
    },
  }),
}))

jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
}))

// shared/hooks/useRefetchOnRefocus — 내부 useRef·useCallback 호출이 React 컨텍스트 밖에서
// 발생하므로 테스트에선 noop 으로 모킹
jest.mock('@/shared/hooks/useRefetchOnRefocus', () => ({
  useRefetchOnRefocus: jest.fn(),
}))

const makeContextQuery = (overrides: Record<string, unknown> = {}) => ({
  data: {
    currentUser: {
      userName: '홍길동',
      email: 'hong@example.com',
      userRole: 'MEMBER',
      gender: 'M',
    },
    currentClient: {
      clientNo: 123,
      clientName: '모고지',
    },
    ...overrides,
  },
  isLoading: false,
  isError: false,
  refetch: jest.fn(),
})

const makeSummaryQuery = (overrides: Record<string, unknown> = {}) => ({
  data: {
    list: [
      {
        clientNo: 123,
        invitedEventCount: 4,
        participatedEventCount: 2,
        notParticipatedEventCount: 1,
      },
    ],
    ...overrides,
  },
  isLoading: false,
  isError: false,
  refetch: jest.fn(),
})

describe('useMyInfo', () => {
  beforeEach(() => {
    mockUseQuery.mockReset()
    jest.clearAllMocks()
  })

  it('summary 쿼리가 아직 안 끝났으면 data 를 보류하고 loading 상태를 유지한다', () => {
    mockUseQuery
      .mockReturnValueOnce(makeContextQuery())
      .mockReturnValueOnce({
        data: undefined,
        isLoading: true,
        isError: false,
        refetch: jest.fn(),
      })

    const result = useMyInfo()

    expect(result.data).toBeUndefined()
    expect(result.isLoading).toBe(true)
    expect(result.isError).toBe(false)
  })

  it('summary 쿼리 실패도 isError 로 반영한다', () => {
    mockUseQuery
      .mockReturnValueOnce(makeContextQuery())
      .mockReturnValueOnce({
        data: undefined,
        isLoading: false,
        isError: true,
        refetch: jest.fn(),
      })

    const result = useMyInfo()

    expect(result.data).toBeUndefined()
    expect(result.isLoading).toBe(false)
    expect(result.isError).toBe(true)
  })

  it('두 쿼리가 모두 성공하면 현재 회사 기준 요약을 반환한다', () => {
    mockUseQuery
      .mockReturnValueOnce(makeContextQuery())
      .mockReturnValueOnce(makeSummaryQuery())

    const result = useMyInfo()

    expect(result.data).toMatchObject({
      userName: '홍길동',
      userEmail: 'hong@example.com',
      organizationName: '모고지',
      organizationRole: '구성원',
      eventInvited: 4,
      eventParticipated: 2,
      eventAbsent: 1,
    })
    expect(result.isLoading).toBe(false)
    expect(result.isError).toBe(false)
  })
})
