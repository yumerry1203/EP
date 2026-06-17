/**
 * useUpdateClientManage / toUpdateClientRequest 테스트
 *
 * 검증 범위:
 *  - toUpdateClientRequest: 폼 데이터 → API 요청 순수 변환 함수
 *  - useUpdateClientManage: 성공 시 alert·invalidation, 실패 시 에러 alert
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

import { clientKeys } from './queryKeys'
import {
  toUpdateClientRequest,
  useUpdateClientManage,
} from './useUpdateClientManage'

// ── mock 설정 ────────────────────────────────────────────────────────────────

const mockAlertSuccess = jest.fn()
const mockAlertError = jest.fn()
const mockAlertConfirm = jest.fn()

jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({
    alert: {
      success: mockAlertSuccess,
      error: mockAlertError,
      confirm: mockAlertConfirm,
    },
  }),
}))

jest.mock('@repo/api/client-manage', () => ({
  updateClient: jest.fn(),
}))

const { updateClient: mockUpdateClient } = jest.requireMock('@repo/api/client-manage')

// 쿼리 무효화를 스파이로 확인
const mockInvalidateQueries = jest.fn()

jest.mock('@/entities/client/useGetClientManage', () => ({
  CLIENT_MANAGE_DETAIL_QUERY_KEY: (clientNo: number) => ['clientManage', 'detail', clientNo],
}))

jest.mock('@/entities/client/useGetClientManageList', () => ({
  CLIENT_MANAGE_LIST_QUERY_KEY: () => ['clientManage', 'list'],
}))

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  queryClient.invalidateQueries = mockInvalidateQueries
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

// ── toUpdateClientRequest ─────────────────────────────────────────────────────

describe('toUpdateClientRequest', () => {
  const baseFormData = {
    clientName: '테스트회사',
    clientNameEnglish: 'testcompany',
    representativeName: '홍길동',
    repTelNo: '02-1234-5678',
    zipCode: '06234',
    addr: '서울시 강남구 테헤란로 123',
    addrDetail: '10층',
    // Google Places sentinel — 자동완성 선택 또는 SERVER_RESTORED. 서버 전송에는 포함되지 않음.
    addrPlaceId: 'SERVER_RESTORED',
  }

  it('폼 데이터를 UpdateClientRequest 형태로 올바르게 변환한다', () => {
    const result = toUpdateClientRequest(baseFormData, 1, '2020-01-01', '1234567890')

    expect(result).toMatchObject({
      clientNo: 1,
      bizRegNo: '1234567890',
      clientName: '테스트회사',
      representativeName: '홍길동',
      clientStartDate: '2020-01-01',
      representativeTelephoneNumber: '0212345678', // 하이픈 제거
      zipCode: '06234',
      address: '서울시 강남구 테헤란로 123',
      addressDetail: '10층',
    })
  })

  it('repTelNo 하이픈을 제거하고 숫자만 남긴다', () => {
    const result = toUpdateClientRequest({ ...baseFormData, repTelNo: '010-9876-5432' }, 2, '2021-06-01', '1234567890')
    expect(result.representativeTelephoneNumber).toBe('01098765432')
  })

  it('zipCode 없으면 빈 문자열로 설정한다', () => {
    const result = toUpdateClientRequest({ ...baseFormData, zipCode: undefined }, 3, '2021-01-01', '1234567890')
    expect(result.zipCode).toBe('')
  })
})

// ── useUpdateClientManage ─────────────────────────────────────────────────────

describe('useUpdateClientManage', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('성공 시 성공 alert을 표시하고 쿼리를 무효화한다', async () => {
    mockUpdateClient.mockResolvedValue({ success: true })

    const { result } = renderHook(() => useUpdateClientManage(), {
      wrapper: createWrapper(),
    })

    await result.current.updateClientManage({
      clientNo: 1,
      bizRegNo: '1234567890',
      clientName: '테스트',
      clientNameEnglish: 'test',
      representativeName: '홍길동',
      clientStartDate: '2020-01-01',
      representativeTelephoneNumber: '01012345678',
      zipCode: '',
      address: '서울',
      addressDetail: '',
    })

    await waitFor(() => {
      expect(mockAlertSuccess).toHaveBeenCalledWith('회사 정보가 수정되었습니다.')
      expect(mockInvalidateQueries).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: clientKeys.all })
      )
    })
  })

  it('serviceStatus 포함 시 해당 필드를 요청에 포함한다', async () => {
    mockUpdateClient.mockResolvedValue({ success: true })

    const { result } = renderHook(() => useUpdateClientManage(), {
      wrapper: createWrapper(),
    })

    await result.current.updateClientManage({
      clientNo: 1,
      bizRegNo: '1234567890',
      clientName: '테스트',
      clientNameEnglish: 'test',
      representativeName: '홍길동',
      clientStartDate: '2020-01-01',
      representativeTelephoneNumber: '01012345678',
      zipCode: '',
      address: '서울',
      serviceStatus: 'T',
    })

    // TanStack Query v5는 mutationFn을 (variables, options) 2개 인자로 호출
    expect(mockUpdateClient.mock.calls[0][0]).toMatchObject({ serviceStatus: 'T' })
    await waitFor(() => {
      expect(mockAlertSuccess).toHaveBeenCalledWith('회사 정보가 수정되었습니다.')
      expect(mockInvalidateQueries).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: clientKeys.all })
      )
    })
  })

  it('실패 시 false를 반환한다 (alert.error는 전역 핸들러 위임)', async () => {
    mockUpdateClient.mockRejectedValue(new Error('network error'))

    const { result } = renderHook(() => useUpdateClientManage(), {
      wrapper: createWrapper(),
    })

    const ok = await result.current.updateClientManage({
      clientNo: 1,
      bizRegNo: '1234567890',
      clientName: '테스트',
      clientNameEnglish: 'test',
      representativeName: '홍길동',
      clientStartDate: '2020-01-01',
      representativeTelephoneNumber: '01012345678',
      zipCode: '',
      address: '서울',
      addressDetail: '',
    })

    expect(ok).toBe(false)
    await waitFor(() => {
      expect(mockAlertError).not.toHaveBeenCalled()
      expect(mockAlertSuccess).not.toHaveBeenCalled()
    })
  })

  it('실패 시 쿼리를 무효화하지 않는다', async () => {
    mockUpdateClient.mockRejectedValue(new Error('fail'))

    const { result } = renderHook(() => useUpdateClientManage(), {
      wrapper: createWrapper(),
    })

    await result.current.updateClientManage({
      clientNo: 99,
      bizRegNo: '9999999999',
      clientName: '테스트',
      clientNameEnglish: 'test',
      representativeName: '홍길동',
      clientStartDate: '2020-01-01',
      representativeTelephoneNumber: '01012345678',
      zipCode: '',
      address: '서울',
      addressDetail: '',
    })

    await waitFor(() => {
      expect(mockInvalidateQueries).not.toHaveBeenCalled()
    })
  })
})
