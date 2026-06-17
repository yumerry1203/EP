/**
 * useEventRoomExcelRegister — 엑셀 업로드 mutation 검증
 * - uploadExcelEventRoom(file, { eventRoomStayNo, applyToAllStays? }) 호출
 * - 성공 시 invalidate만 (실패 건수 UI는 RoomInfoRegisterModal BulkUploadResultPopup)
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'

import { useEventRoomExcelRegister } from '@/features/event/room/excel-register/useEventRoomExcelRegister'

const mockUploadExcelEventRoom = jest.fn()

jest.mock('@repo/api/event-room', () => ({
  uploadExcelEventRoom: (...args: unknown[]) => mockUploadExcelEventRoom(...args),
}))

const mockInvalidateRoomAssignmentDomainQueries = jest.fn()

jest.mock('@/features/event/room/queryKeys', () => ({
  invalidateRoomAssignmentDomainQueries: (...args: unknown[]) =>
    mockInvalidateRoomAssignmentDomainQueries(...args),
}))

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

const makeFile = () => new File(['dummy'], 'rooms.xlsx', { type: 'application/vnd.ms-excel' })

describe('useEventRoomExcelRegister', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockInvalidateRoomAssignmentDomainQueries.mockResolvedValue(undefined)
  })

  it('전부 성공(failCount=0)이면 invalidate만 한다', async () => {
    mockUploadExcelEventRoom.mockResolvedValue({ successCount: 5, failCount: 0 })

    const { result } = renderHook(
      () => useEventRoomExcelRegister(null),
      { wrapper: createWrapper() },
    )

    await act(async () => {
      await result.current.registerExcel({
        file: makeFile(),
        eventRoomStayNo: 10,
        applyToAllStays: false,
      })
    })

    expect(mockUploadExcelEventRoom).toHaveBeenCalledWith(expect.any(File), { eventRoomStayNo: 10 })
    expect(mockInvalidateRoomAssignmentDomainQueries).toHaveBeenCalled()
  })

  it('applyToAllStays=true이면 applyToAllStays Y를 함께 전송한다', async () => {
    mockUploadExcelEventRoom.mockResolvedValue({ successCount: 1, failCount: 0 })

    const { result } = renderHook(
      () => useEventRoomExcelRegister(null),
      { wrapper: createWrapper() },
    )

    await act(async () => {
      await result.current.registerExcel({
        file: makeFile(),
        eventRoomStayNo: 10,
        applyToAllStays: true,
      })
    })

    expect(mockUploadExcelEventRoom).toHaveBeenCalledWith(expect.any(File), {
      eventRoomStayNo: 10,
      applyToAllStays: 'Y',
    })
  })

  it('failCount>0이어도 invalidate만 하고 uploadResult를 반환한다', async () => {
    mockUploadExcelEventRoom.mockResolvedValue({
      successCount: 3,
      failCount: 2,
      failRowList: [
        {
          sheetName: 'Sheet1',
          rowNumber: 5,
          columnName: '객실번호',
          inputValue: 'abc',
          failReason: '숫자만 입력 가능합니다',
        },
      ],
      redisKey: 'fail-key',
    })

    const { result } = renderHook(
      () => useEventRoomExcelRegister(null),
      { wrapper: createWrapper() },
    )

    let mutationResult: Awaited<ReturnType<typeof result.current.registerExcel>> | undefined
    await act(async () => {
      mutationResult = await result.current.registerExcel({
        file: makeFile(),
        eventRoomStayNo: 10,
        applyToAllStays: false,
      })
    })

    expect(mutationResult?.uploadResult.failCount).toBe(2)
    expect(mutationResult?.uploadResult.failRowList).toHaveLength(1)
    expect(mockInvalidateRoomAssignmentDomainQueries).toHaveBeenCalled()
  })

  it('isPending 초기값은 false다', () => {
    const { result } = renderHook(
      () => useEventRoomExcelRegister(null),
      { wrapper: createWrapper() },
    )

    expect(result.current.isPending).toBe(false)
  })
})
