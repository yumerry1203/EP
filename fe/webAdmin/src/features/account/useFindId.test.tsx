/**
 * useFindId 테스트 (account 도메인 첫 테스트 — 추가 커버리지의 시작점)
 *
 * 검증 범위:
 *  - 성공 시 onSuccess 가 emailInfoList 로 호출
 *  - emailInfoList 가 null/undefined 면 빈 배열로 onSuccess
 *  - 실패 시 parseApiError 결과의 code 로 onError, message 로 alert.error
 */
import type { EmailInfo } from '@repo/api/account'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'

import { useFindId } from './useFindId'

// ── mock 설정 ────────────────────────────────────────────────────────────────

const mockAlertError = jest.fn()

jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({
    alert: {
      error: mockAlertError,
    },
  }),
}))

jest.mock('@repo/api/account', () => ({
  getFindId: jest.fn(),
}))

jest.mock('@repo/api', () => ({
  parseApiError: jest.fn(),
}))

const { getFindId: mockGetFindId } = jest.requireMock('@repo/api/account')
const { parseApiError: mockParseApiError } = jest.requireMock('@repo/api')

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

const baseRequest = {
  name: '홍길동',
  phoneNumber: '01012345678',
  authKey: 'AUTH_KEY_TEST',
}

// ── 테스트 ───────────────────────────────────────────────────────────────────

describe('useFindId', () => {
  beforeEach(() => jest.clearAllMocks())

  it('성공 시 emailInfoList 를 onSuccess 로 전달한다', async () => {
    const emailInfoList: EmailInfo[] = [{ email: 'a@b.com', regAt: '20260101120000' }]
    mockGetFindId.mockResolvedValue({ emailInfoList })
    const onSuccess = jest.fn()

    const { result } = renderHook(() => useFindId({ onSuccess }), {
      wrapper: createWrapper(),
    })

    await result.current.findId(baseRequest)

    expect(mockGetFindId).toHaveBeenCalledWith(
      baseRequest.name,
      baseRequest.phoneNumber,
      baseRequest.authKey
    )
    expect(onSuccess).toHaveBeenCalledWith(emailInfoList)
    expect(mockAlertError).not.toHaveBeenCalled()
  })

  it('emailInfoList 가 nullish 면 빈 배열로 onSuccess 한다', async () => {
    mockGetFindId.mockResolvedValue({})
    const onSuccess = jest.fn()

    const { result } = renderHook(() => useFindId({ onSuccess }), {
      wrapper: createWrapper(),
    })

    await result.current.findId(baseRequest)

    expect(onSuccess).toHaveBeenCalledWith([])
  })

  it('실패 시 parseApiError 의 code 로 onError, message 로 alert.error 를 호출한다', async () => {
    const error = new Error('not found')
    mockGetFindId.mockRejectedValue(error)
    mockParseApiError.mockReturnValue({ code: 33005, message: '이미 탈퇴한 계정입니다.' })
    const onError = jest.fn()

    const { result } = renderHook(() => useFindId({ onError }), {
      wrapper: createWrapper(),
    })

    await result.current.findId(baseRequest)

    expect(mockParseApiError).toHaveBeenCalledWith(error)
    expect(onError).toHaveBeenCalledWith(33005)
    expect(mockAlertError).toHaveBeenCalledWith('이미 탈퇴한 계정입니다.')
  })

  it('options 미제공 시에도 안전하게 동작한다', async () => {
    mockGetFindId.mockResolvedValue({ emailInfoList: [] })

    const { result } = renderHook(() => useFindId(), {
      wrapper: createWrapper(),
    })

    await expect(result.current.findId(baseRequest)).resolves.toBeUndefined()
  })
})
