/**
 * usePersonnelManagement — 일괄등록 uploadBulk BulkUploadResultPopup 연동
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'

import { usePersonnelManagement } from '@/features/event/schedule/participant/usePersonnelManagement'

const mockAlertSuccess = jest.fn()

jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({
    alert: { success: mockAlertSuccess, warning: jest.fn(), confirm: jest.fn() },
  }),
}))

const mockUploadExcel = jest.fn()

jest.mock('@repo/api/schedule', () => ({
  getEventScheduleParticipantCandidateList: jest.fn().mockResolvedValue({ list: [] }),
  getEventScheduleParticipantRegisteredList: jest.fn().mockResolvedValue({ list: [] }),
  updateEventScheduleParticipant: jest.fn(),
  uploadExcelEventScheduleParticipant: (...args: unknown[]) => mockUploadExcel(...args),
  downloadExcelEventScheduleParticipantTemplate: jest.fn(),
}))

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

describe('usePersonnelManagement uploadBulk', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('전체 성공(success=true)이면 alert.success 후 completed:true', async () => {
    mockUploadExcel.mockResolvedValue({
      success: true,
      totalCount: 2,
      successCount: 2,
      failCount: 0,
      failRowList: [],
    })

    const onSuccess = jest.fn()
    const { result } = renderHook(
      () =>
        usePersonnelManagement({
          scheduleCode: 'SCH001',
          eventCode: 'EVT001',
          open: true,
          onSuccess,
        }),
      { wrapper: createWrapper() },
    )

    let outcome: Awaited<ReturnType<typeof result.current.uploadBulk>> | undefined
    await act(async () => {
      outcome = await result.current.uploadBulk(new File(['x'], 'a.xlsx'))
    })

    expect(outcome?.completed).toBe(true)
    expect(outcome?.failed).toBeUndefined()
    expect(mockAlertSuccess).toHaveBeenCalled()
    expect(onSuccess).toHaveBeenCalled()
  })

  it('실패 건이 있으면 failed summary 반환·모달 유지(completed:false)', async () => {
    mockUploadExcel.mockResolvedValue({
      success: false,
      totalCount: 1,
      successCount: 0,
      failCount: 1,
      failRowList: [
        {
          sheetName: '일정 참가자 등록',
          rowNumber: 2,
          columnName: '구성원코드',
          failReason: '유효하지 않음',
        },
      ],
      redisKey: 'fail-key',
    })

    const onSuccess = jest.fn()
    const { result } = renderHook(
      () =>
        usePersonnelManagement({
          scheduleCode: 'SCH001',
          eventCode: 'EVT001',
          open: true,
          onSuccess,
        }),
      { wrapper: createWrapper() },
    )

    let outcome: Awaited<ReturnType<typeof result.current.uploadBulk>> | undefined
    await act(async () => {
      outcome = await result.current.uploadBulk(new File(['x'], 'a.xlsx'))
    })

    expect(outcome?.completed).toBe(false)
    expect(outcome?.failed?.failCount).toBe(1)
    expect(outcome?.failed?.rows).toHaveLength(1)
    expect(outcome?.failed?.failListKey).toBe('fail-key')
    expect(onSuccess).not.toHaveBeenCalled()
  })
})
