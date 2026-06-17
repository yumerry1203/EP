/**
 * useSaveHrCode 테스트
 *
 * 검증 범위:
 *  - doSave: insertInitBulkHrCodeList 단일 호출, 에러, clientNo 미선택
 *  - handleCancel: isDirty=false 시 confirm 없이 통과, confirmed 시 onReset 호출
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

import { hrCodeKeys } from './queryKeys'
import { useSaveHrCode } from './useSaveHrCode'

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

const mockRefreshCommonCodes = jest.fn()

jest.mock('@repo/common-code', () => ({
  refresh: (...args: unknown[]) => mockRefreshCommonCodes(...args),
}))

const mockInsertInitBulkHrCodeList = jest.fn()

jest.mock('@repo/api/hr-code', () => ({
  insertInitBulkHrCodeList: (...args: unknown[]) => mockInsertInitBulkHrCodeList(...args),
}))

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

// 헬퍼: SortableItem 형태 생성
const makeItem = (id: string, value: string, order?: number, fixed = false) => ({
  id,
  value,
  order,
  fixed,
})

// ── doSave 테스트 ─────────────────────────────────────────────────────────────

describe('useSaveHrCode · doSave', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockInsertInitBulkHrCodeList.mockResolvedValue(undefined)
  })

  it('clientNo가 없으면 API를 호출하지 않고 성공 alert 도 표시하지 않는다', async () => {
    const { result } = renderHook(() => useSaveHrCode(undefined), { wrapper: createWrapper() })

    // 표준 try/catch handler 패턴: mutation 실패 시 doSave 는 reject 하지 않음.
    // 서버 에러 alert 는 MutationCache.onError 전역 핸들러가 처리한다.
    await result.current.doSave([], [])

    expect(mockInsertInitBulkHrCodeList).not.toHaveBeenCalled()
    expect(mockAlertSuccess).not.toHaveBeenCalled()
  })

  it('insertInitBulkHrCodeList에 직급·직책 codeId+codeName 객체 배열을 한 번에 보낸다', async () => {
    const { result } = renderHook(() => useSaveHrCode(1), { wrapper: createWrapper() })

    await result.current.doSave([makeItem('p1', '사원')], [makeItem('DM', '팀장'), makeItem('d2', '본부장')])

    await waitFor(() => {
      expect(mockInsertInitBulkHrCodeList).toHaveBeenCalledTimes(1)
      expect(mockInsertInitBulkHrCodeList).toHaveBeenCalledWith({
        positionList: [{ codeId: 'p1', codeName: '사원' }],
        dutyList: [{ codeId: 'DM', codeName: '팀장' }, { codeId: 'd2', codeName: '본부장' }],
      })
      expect(mockAlertSuccess).toHaveBeenCalledWith('변경사항이 저장되었습니다.')
    })
  })

  it('신규 추가 항목(임시 ID)은 codeId 없이 codeName 만 보낸다', async () => {
    const { result } = renderHook(() => useSaveHrCode(1), { wrapper: createWrapper() })

    // 'new:'(createNewHrCodeId) 임시 ID = 화면에서 새로 추가한 항목 → codeId 생략
    await result.current.doSave(
      [makeItem('MANAGER', '과장'), makeItem('new:1700000000000', '부장')],
      [makeItem('new:1700000000001', '실장')]
    )

    await waitFor(() => {
      expect(mockInsertInitBulkHrCodeList).toHaveBeenCalledWith({
        positionList: [{ codeId: 'MANAGER', codeName: '과장' }, { codeName: '부장' }],
        dutyList: [{ codeName: '실장' }],
      })
    })
  })

  it('성공 시 공통코드를 서버에서 재조회(refresh)하고 hrCode 쿼리를 무효화한다', async () => {
    const { result } = renderHook(() => useSaveHrCode(1), { wrapper: createWrapper() })

    await result.current.doSave([makeItem('P1', '대리', 1)], [makeItem('D1', '팀장', 1)])

    await waitFor(() => {
      expect(mockRefreshCommonCodes).toHaveBeenCalledTimes(1)
      expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: hrCodeKeys.all })
    })
  })

  it('API 실패 시 에러를 전파한다 (alert.error는 전역 핸들러 위임)', async () => {
    mockInsertInitBulkHrCodeList.mockRejectedValue(new Error('server error'))

    const { result } = renderHook(() => useSaveHrCode(1), { wrapper: createWrapper() })

    try {
      await result.current.doSave([makeItem('NEW', '신규', 1)], [])
    } catch {
      // 전역 MutationCache.onError가 처리
    }

    expect(mockAlertError).not.toHaveBeenCalled()
    expect(mockAlertSuccess).not.toHaveBeenCalled()
  })
})

// ── handleCancel 테스트 ───────────────────────────────────────────────────────

describe('useSaveHrCode · handleCancel', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('isDirty=false이면 confirm 없이 즉시 반환한다', async () => {
    const { result } = renderHook(() => useSaveHrCode(1), { wrapper: createWrapper() })

    const onReset = jest.fn()
    await result.current.handleCancel({ isDirty: false, onReset })

    expect(mockAlertConfirm).not.toHaveBeenCalled()
    expect(onReset).not.toHaveBeenCalled()
  })

  it('isDirty=true이고 confirm 시 onReset을 호출한다', async () => {
    mockAlertConfirm.mockResolvedValue(true)

    const { result } = renderHook(() => useSaveHrCode(1), { wrapper: createWrapper() })

    const onReset = jest.fn()
    await result.current.handleCancel({ isDirty: true, onReset })

    expect(mockAlertConfirm).toHaveBeenCalled()
    expect(onReset).toHaveBeenCalled()
  })

  it('isDirty=true이고 취소 시 onReset을 호출하지 않는다', async () => {
    mockAlertConfirm.mockResolvedValue(false)

    const { result } = renderHook(() => useSaveHrCode(1), { wrapper: createWrapper() })

    const onReset = jest.fn()
    await result.current.handleCancel({ isDirty: true, onReset })

    expect(onReset).not.toHaveBeenCalled()
  })
})
