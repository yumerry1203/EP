import type { EventOptionScheduleSetGetResponseV1 } from '@repo/api/event-option-schedule'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'

import type { OptionScheduleSetForm, ScheduleDate } from '@/features/event/schedule/types'

import { useOptionScheduleSetForm } from './useOptionScheduleSetForm'

const mockInsert = jest.fn()
const mockUpdate = jest.fn()
const mockConfirm = jest.fn()
const mockAlertError = jest.fn()
const mockInvalidate = jest.fn()

jest.mock('@repo/api/event-option-schedule', () => ({
  insertEventOptionScheduleSet: (data: unknown) => mockInsert(data),
  updateEventOptionScheduleSet: (data: unknown) => mockUpdate(data),
}))
jest.mock('@/entities/event/store', () => ({
  useEventSelectionStore: (sel: (s: { selectedEventCode: string | null }) => unknown) =>
    sel({ selectedEventCode: 'E0000001' }),
}))
jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({
    alert: {
      confirm: (...args: unknown[]) => mockConfirm(...args),
      success: jest.fn(),
      error: (...args: unknown[]) => mockAlertError(...args),
    },
  }),
}))
jest.mock('@/features/event/schedule/queryKeys', () => ({
  useInvalidateSchedule: () => mockInvalidate,
}))

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

const selectedDate: ScheduleDate = {
  id: '2026-01-02',
  date: '2026.01.02',
  day: '금',
  scheduleCount: 0,
  optionScheduleSets: [],
  schedules: [],
}

const buildOptions = (
  recipientType: OptionScheduleSetForm['recipientType'],
  targetUserCodeList: string[] | undefined
) => ({
  form: {
    setName: '오전 분과',
    recipientType,
    deadline: new Date('2026-01-01T00:00:00'),
    schedules: [],
    notes: '',
  } satisfies OptionScheduleSetForm,
  timeRange: { startHour: '09', startMinute: '00', endHour: '18', endMinute: '00' },
  optionScheduleNo: undefined,
  optionSetDetail: undefined,
  selectedDate,
  isEdit: false,
  isTargetLocked: false,
  targetUserCodeList,
  onOpenChange: jest.fn(),
})

/** 수정(isEdit) 모드용 옵션 빌더 */
const buildEditOptions = (
  overrides: Partial<{
    recipientType: OptionScheduleSetForm['recipientType']
    isTargetLocked: boolean
    optionSetDetail: EventOptionScheduleSetGetResponseV1
  }>
) => {
  const detail: EventOptionScheduleSetGetResponseV1 = overrides.optionSetDetail ?? {
    optionScheduleNo: 100,
    optionScheduleCode: 'O0000001',
    eventNo: 1,
    eventCode: 'E0000001',
    eventDate: '20260102',
    optionScheduleName: '오전 분과',
    allTargetYn: 'N',
    startDatetime: '202601020900',
    endDatetime: '202601021800',
    registrationDeadlineDate: '20260101',
    shareYn: 'N',
    targetCount: 2,
    activeItemCount: 1,
    requiresAutoAssignConfigYn: 'N',
    targetUserCodeList: ['U1', 'U2'],
  }
  return {
    form: {
      setName: detail.optionScheduleName,
      recipientType: overrides.recipientType ?? 'partial',
      deadline: new Date('2026-01-01T00:00:00'),
      schedules: [],
      notes: '',
    } satisfies OptionScheduleSetForm,
    timeRange: { startHour: '09', startMinute: '00', endHour: '18', endMinute: '00' },
    optionScheduleNo: 100,
    optionSetDetail: detail,
    selectedDate,
    isEdit: true,
    isTargetLocked: overrides.isTargetLocked ?? false,
    targetUserCodeList: undefined,
    onOpenChange: jest.fn(),
  }
}

describe('useOptionScheduleSetForm — 신규 등록 targetUserCodeList 전송', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockConfirm.mockResolvedValue(true)
    mockInsert.mockResolvedValue({ optionScheduleNo: 100 })
    mockInvalidate.mockResolvedValue(undefined)
  })

  it("일부 참가자: insert 요청에 targetUserCodeList 를 동봉하고 allTargetYn='N'", async () => {
    const { result } = renderHook(() => useOptionScheduleSetForm(buildOptions('partial', ['U1', 'U2'])), {
      wrapper: createWrapper(),
    })
    await act(async () => {
      await result.current.handleSubmit()
    })
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        eventCode: 'E0000001',
        allTargetYn: 'N',
        targetUserCodeList: ['U1', 'U2'],
      })
    )
  })

  it("전체 참가자: targetUserCodeList 미전송 + allTargetYn='Y'", async () => {
    const { result } = renderHook(() => useOptionScheduleSetForm(buildOptions('all', undefined)), {
      wrapper: createWrapper(),
    })
    await act(async () => {
      await result.current.handleSubmit()
    })
    expect(mockInsert).toHaveBeenCalledTimes(1)
    const payload = mockInsert.mock.calls[0][0] as Record<string, unknown>
    expect(payload.allTargetYn).toBe('Y')
    expect(payload).not.toHaveProperty('targetUserCodeList')
  })
})

// ─── SD-1 회귀 케이스 — 편집 모드 allTargetYn='N' 시 targetUserCodeList 보존 ────

describe('useOptionScheduleSetForm — SD-1 편집 모드 대상자 보존', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockConfirm.mockResolvedValue(true)
    mockUpdate.mockResolvedValue(undefined)
    mockInvalidate.mockResolvedValue(undefined)
  })

  it("편집+partial(미잠금): update 요청에 기존 targetUserCodeList 동봉 + allTargetYn='N'", async () => {
    const { result } = renderHook(
      () => useOptionScheduleSetForm(buildEditOptions({ recipientType: 'partial', isTargetLocked: false })),
      { wrapper: createWrapper() }
    )
    await act(async () => {
      await result.current.handleSubmit()
    })
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        optionScheduleNo: 100,
        allTargetYn: 'N',
        targetUserCodeList: ['U1', 'U2'],
      })
    )
    expect(mockAlertError).not.toHaveBeenCalled()
  })

  it("편집+isTargetLocked+allTargetYn='N': update 요청에 기존 targetUserCodeList 동봉", async () => {
    const lockedPartialDetail: EventOptionScheduleSetGetResponseV1 = {
      optionScheduleNo: 100,
      optionScheduleCode: 'O0000001',
      eventNo: 1,
      eventCode: 'E0000001',
      eventDate: '20260102',
      optionScheduleName: '오전 분과',
      allTargetYn: 'N',
      startDatetime: '202601020900',
      endDatetime: '202601021800',
      registrationDeadlineDate: '20260101',
      shareYn: 'Y',
      targetCount: 3,
      activeItemCount: 1,
      requiresAutoAssignConfigYn: 'N',
      targetUserCodeList: ['UA', 'UB', 'UC'],
    }
    const { result } = renderHook(
      () =>
        useOptionScheduleSetForm(
          buildEditOptions({ isTargetLocked: true, optionSetDetail: lockedPartialDetail })
        ),
      { wrapper: createWrapper() }
    )
    await act(async () => {
      await result.current.handleSubmit()
    })
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        allTargetYn: 'N',
        targetUserCodeList: ['UA', 'UB', 'UC'],
      })
    )
  })

  it("편집+all(미잠금): targetUserCodeList 미전송 + allTargetYn='Y'", async () => {
    const { result } = renderHook(
      () => useOptionScheduleSetForm(buildEditOptions({ recipientType: 'all', isTargetLocked: false })),
      { wrapper: createWrapper() }
    )
    await act(async () => {
      await result.current.handleSubmit()
    })
    expect(mockUpdate).toHaveBeenCalledTimes(1)
    const payload = mockUpdate.mock.calls[0][0] as Record<string, unknown>
    expect(payload.allTargetYn).toBe('Y')
    expect(payload).not.toHaveProperty('targetUserCodeList')
  })

  it("편집+partial+targetUserCodeList 빈 배열: alert.error 후 update 미호출", async () => {
    const emptyTargetDetail: EventOptionScheduleSetGetResponseV1 = {
      optionScheduleNo: 100,
      optionScheduleCode: 'O0000001',
      eventNo: 1,
      eventCode: 'E0000001',
      eventDate: '20260102',
      optionScheduleName: '오전 분과',
      allTargetYn: 'N',
      startDatetime: '202601020900',
      endDatetime: '202601021800',
      registrationDeadlineDate: '20260101',
      shareYn: 'N',
      targetCount: 0,
      activeItemCount: 1,
      requiresAutoAssignConfigYn: 'N',
      targetUserCodeList: [],
    }
    const { result } = renderHook(
      () =>
        useOptionScheduleSetForm(
          buildEditOptions({ recipientType: 'partial', optionSetDetail: emptyTargetDetail })
        ),
      { wrapper: createWrapper() }
    )
    await act(async () => {
      await result.current.handleSubmit()
    })
    expect(mockAlertError).toHaveBeenCalledWith(
      '접수 대상자가 등록되지 않았습니다. 접수 대상자를 먼저 등록해 주세요.'
    )
    expect(mockUpdate).not.toHaveBeenCalled()
  })

  it("편집+partial+targetUserCodeList undefined(필드 없음): alert.error 후 update 미호출", async () => {
    // targetUserCodeList 필드 자체가 없는 경우(서버가 'Y' 세트로 취급하던 구버전 응답)
    const noFieldDetail: EventOptionScheduleSetGetResponseV1 = {
      optionScheduleNo: 100,
      optionScheduleCode: 'O0000001',
      eventNo: 1,
      eventCode: 'E0000001',
      eventDate: '20260102',
      optionScheduleName: '오전 분과',
      allTargetYn: 'N',
      startDatetime: '202601020900',
      endDatetime: '202601021800',
      registrationDeadlineDate: '20260101',
      shareYn: 'N',
      targetCount: 0,
      activeItemCount: 1,
      requiresAutoAssignConfigYn: 'N',
      // targetUserCodeList 미포함
    }
    const { result } = renderHook(
      () =>
        useOptionScheduleSetForm(
          buildEditOptions({ recipientType: 'partial', optionSetDetail: noFieldDetail })
        ),
      { wrapper: createWrapper() }
    )
    await act(async () => {
      await result.current.handleSubmit()
    })
    expect(mockAlertError).toHaveBeenCalled()
    expect(mockUpdate).not.toHaveBeenCalled()
  })
})
