/**
 * useOptionSchedulePersonnelManagement — 일괄등록 BulkUploadResultPopup 연동
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

import { useOptionSchedulePersonnelManagement } from './useOptionSchedulePersonnelManagement'

const mockUpload = jest.fn()
const mockGetSet = jest.fn()
const mockUpdateSet = jest.fn()
const mockAlertSuccess = jest.fn()
const mockOnSuccess = jest.fn()

jest.mock('@repo/api/schedule', () => ({
  downloadExcelEventOptionScheduleParticipantTemplate: jest.fn(),
  uploadExcelEventOptionScheduleTarget: (...args: unknown[]) => mockUpload(...args),
  getOptionScheduleTargetValidatedUserCodes: (res: { validatedUserCodeList?: string[] }) =>
    res.validatedUserCodeList ?? [],
}))

jest.mock('@repo/api/event-option-schedule', () => ({
  getEventOptionScheduleSet: (...args: unknown[]) => mockGetSet(...args),
  updateEventOptionScheduleSet: (...args: unknown[]) => mockUpdateSet(...args),
}))

jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({ alert: { success: mockAlertSuccess } }),
}))

jest.mock('@/shared/hooks/useExcelDownload', () => ({
  useExcelDownload: () => ({ mutate: jest.fn(), isPending: false }),
}))

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
)

describe('useOptionSchedulePersonnelManagement uploadBulk', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockGetSet.mockResolvedValue({
      optionScheduleNo: 10,
      eventDate: '20260610',
      optionScheduleName: '세트',
      startDatetime: '202606101000',
      endDatetime: '202606101100',
      registrationDeadlineDate: '20260609',
      guideMessage: '',
      allTargetYn: 'N',
    })
    mockUpdateSet.mockResolvedValue(undefined)
  })

  it('전체 성공이면 저장·success alert·completed=true', async () => {
    mockUpload.mockResolvedValue({
      success: true,
      totalCount: 2,
      successCount: 2,
      failCount: 0,
      validatedUserCodeList: ['U01', 'U02'],
    })

    const { result } = renderHook(
      () =>
        useOptionSchedulePersonnelManagement({
          eventCode: 'EVT01',
          optionScheduleCode: 'OPT01',
          optionScheduleNo: 10,
          onSuccess: mockOnSuccess,
        }),
      { wrapper },
    )

    const outcome = await result.current.uploadBulk(new File(['x'], 'a.xlsx'))
    await waitFor(() => expect(mockUpdateSet).toHaveBeenCalled())
    expect(outcome.completed).toBe(true)
    expect(mockAlertSuccess).toHaveBeenCalled()
    expect(mockOnSuccess).toHaveBeenCalled()
  })

  it('failCount>0이면 저장 없이 failed 요약 반환', async () => {
    mockUpload.mockResolvedValue({
      success: false,
      totalCount: 1,
      successCount: 0,
      failCount: 1,
      redisKey: 'fail-key',
      failRowList: [{ failReason: '오류' }],
    })

    const { result } = renderHook(
      () =>
        useOptionSchedulePersonnelManagement({
          eventCode: 'EVT01',
          optionScheduleCode: 'OPT01',
          optionScheduleNo: 10,
          onSuccess: mockOnSuccess,
        }),
      { wrapper },
    )

    const outcome = await result.current.uploadBulk(new File(['x'], 'a.xlsx'))
    expect(mockUpdateSet).not.toHaveBeenCalled()
    expect(outcome.completed).toBe(false)
    expect(outcome.failed?.failCount).toBe(1)
    expect(outcome.failed?.failListKey).toBe('fail-key')
    expect(mockOnSuccess).not.toHaveBeenCalled()
  })
})
