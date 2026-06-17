/**
 * useTransportForm — 폼 로직 훅 검증
 * - buildPayload: BUS transportProviderName omit / AIR 포함 / boardingDeadlineMinutes 0 보존
 * - insert/update 분기: initialData 유무로 결정
 * - handleLoadReusable: 불러온 데이터를 shouldValidate 옵션으로 setValue
 */
import type { EventTransportListItem, EventTransportScheduleListItem } from '@repo/api/event-transport'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'

import { useTransportForm } from '@/features/event/transport/form/useTransportForm'

// ─── Mock 설정 ──────────────────────────────────────────────────────────────────

const mockInsertMutateAsync = jest.fn()
const mockUpdateMutateAsync = jest.fn()

jest.mock('@/features/event/transport/useTransportList', () => ({
  useInsertTransport: jest.fn(),
  useUpdateTransport: jest.fn(),
}))

const mockInvalidateTransportQueries = jest.fn()

jest.mock('@/features/event/transport/queryKeys', () => ({
  ...jest.requireActual('@/features/event/transport/queryKeys'),
  invalidateTransportQueries: (...args: unknown[]) => mockInvalidateTransportQueries(...args),
}))

const mockAlertSuccess = jest.fn()

jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({
    alert: { success: mockAlertSuccess },
  }),
}))

const { useInsertTransport: mockUseInsert, useUpdateTransport: mockUseUpdate } =
  jest.requireMock('@/features/event/transport/useTransportList') as {
    useInsertTransport: jest.Mock
    useUpdateTransport: jest.Mock
  }

// ─── 헬퍼 ────────────────────────────────────────────────────────────────────────

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

const makeTransportItem = (overrides: Partial<EventTransportListItem> = {}): EventTransportListItem => ({
  eventTransportNo: 99,
  eventScheduleNo: 1,
  transportType: 'BUS',
  transportIdentifier: '12가3456',
  seatCapacityCount: 40,
  boardingDeadlineMinutes: 30,
  boardingDeadlineTime: '0930',
  sortOrder: 0,
  assignedCount: 0,
  transportProviderName: null,
  ...overrides,
})

// ─── beforeEach ──────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks()
  mockInsertMutateAsync.mockResolvedValue(undefined)
  mockUpdateMutateAsync.mockResolvedValue(undefined)
  mockInvalidateTransportQueries.mockResolvedValue(undefined)
  mockAlertSuccess.mockResolvedValue(undefined)
  mockUseInsert.mockReturnValue({ mutateAsync: mockInsertMutateAsync, isPending: false })
  mockUseUpdate.mockReturnValue({ mutateAsync: mockUpdateMutateAsync, isPending: false })
})

// ─── 기본 파라미터 ────────────────────────────────────────────────────────────────

const baseParams = {
  eventScheduleNo: 1,
  eventScheduleListForReuse: [] as EventTransportScheduleListItem[],
  formOpen: true,
  onSuccess: jest.fn(),
}

const makeScheduleWithTransports = (
  transports: EventTransportListItem[],
  eventScheduleNo = 1,
): EventTransportScheduleListItem[] => [
  {
    eventScheduleNo,
    eventScheduleCode: 'SCH-001',
    scheduleName: 'E2E 일정',
    eventDate: '20260601',
    startDatetime: '202606010800',
    endDatetime: '202606011200',
    participantConfirmedCount: 0,
    participantTargetCount: 0,
    assignedCount: 0,
    assignTargetCount: 0,
    assignmentStatus: 'BF',
    transportList: transports,
  },
]

// ─── Tests ────────────────────────────────────────────────────────────────────────

describe('useTransportForm — buildPayload', () => {
  it('BUS: transportProviderName은 undefined로 전송된다 (빈 문자열 → omit)', async () => {
    const { result } = renderHook(
      () => useTransportForm({ ...baseParams, initialData: undefined }),
      { wrapper: createWrapper() },
    )

    await act(async () => {
      result.current.form.reset({
        transportType: 'BUS',
        transportIdentifier: '12가3456',
        seatCapacityCount: 40,
        boardingDeadlineMinutes: 30,
        transportProviderName: '',
      })
    })

    await act(async () => {
      await result.current.handleSubmit()
    })

    expect(mockInsertMutateAsync).toHaveBeenCalledWith({
      transportType: 'BUS',
      transportIdentifier: '12가3456',
      seatCapacityCount: 40,
      boardingDeadlineMinutes: 30,
      transportProviderName: undefined,
    })
  })

  it('AIR: transportProviderName은 값 그대로 전송된다', async () => {
    // form.reset({ transportType: 'AIR' }) 이후 transportType useLayoutEffect가 공유 필드를
    // 초기화하므로, update 시나리오(initialData)로 AIR 값을 마운트 시점에 주입한다.
    const airInitial = makeTransportItem({
      transportType: 'AIR',
      transportIdentifier: 'KE001',
      seatCapacityCount: 200,
      boardingDeadlineMinutes: 60,
      transportProviderName: '대한항공',
    })

    const { result } = renderHook(
      () => useTransportForm({ ...baseParams, initialData: airInitial }),
      { wrapper: createWrapper() },
    )

    await act(async () => {
      await result.current.handleSubmit()
    })

    expect(mockUpdateMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ transportProviderName: '대한항공' }),
    )
  })

  it('boardingDeadlineMinutes=0은 0으로 전송된다', async () => {
    const { result } = renderHook(
      () => useTransportForm({ ...baseParams, initialData: undefined }),
      { wrapper: createWrapper() },
    )

    await act(async () => {
      result.current.form.reset({
        transportType: 'BUS',
        transportIdentifier: '123',
        seatCapacityCount: 5,
        boardingDeadlineMinutes: 0,
        transportProviderName: '',
      })
    })

    await act(async () => {
      await result.current.handleSubmit()
    })

    expect(mockInsertMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ boardingDeadlineMinutes: 0 }),
    )
  })
})

describe('useTransportForm — insert vs update 분기', () => {
  it('initialData 없으면 insertMutateAsync가 호출된다 (eventTransportNo 없음)', async () => {
    const { result } = renderHook(
      () => useTransportForm({ ...baseParams, initialData: undefined }),
      { wrapper: createWrapper() },
    )

    await act(async () => {
      result.current.form.reset({
        transportType: 'BUS',
        transportIdentifier: '12가3456',
        seatCapacityCount: 40,
        boardingDeadlineMinutes: 30,
      })
    })

    await act(async () => {
      await result.current.handleSubmit()
    })

    expect(mockInsertMutateAsync).toHaveBeenCalled()
    expect(mockUpdateMutateAsync).not.toHaveBeenCalled()
    expect(mockInsertMutateAsync).not.toHaveBeenCalledWith(
      expect.objectContaining({ eventTransportNo: expect.anything() }),
    )
  })

  it('initialData 있으면 updateMutateAsync가 eventTransportNo를 포함해 호출된다', async () => {
    const initial = makeTransportItem({ eventTransportNo: 77 })

    const { result } = renderHook(
      () => useTransportForm({ ...baseParams, initialData: initial }),
      { wrapper: createWrapper() },
    )

    await act(async () => {
      await result.current.handleSubmit()
    })

    expect(mockUpdateMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ eventTransportNo: 77 }),
    )
    expect(mockInsertMutateAsync).not.toHaveBeenCalled()
  })
})

describe('useTransportForm — handleLoadReusable', () => {
  it('불러온 항목의 값을 shouldValidate: true로 덮어쓴다', async () => {
    const { result } = renderHook(
      () => useTransportForm({ ...baseParams }),
      { wrapper: createWrapper() },
    )

    const loaded = makeTransportItem({
      transportIdentifier: '99나8888',
      seatCapacityCount: 25,
      boardingDeadlineMinutes: 15,
    })

    await act(async () => {
      result.current.handleLoadReusable(loaded)
    })

    const values = result.current.form.getValues()
    expect(values.transportIdentifier).toBe('99나8888')
    expect(values.seatCapacityCount).toBe(25)
    expect(values.boardingDeadlineMinutes).toBe(15)
    expect(values.transportProviderName).toBe('')
  })

  it('AIR 불러오기 시 transportProviderName 도 함께 반영한다', async () => {
    const { result } = renderHook(
      () => useTransportForm({ ...baseParams }),
      { wrapper: createWrapper() },
    )

    const loaded = makeTransportItem({
      transportType: 'AIR',
      transportIdentifier: 'KE001',
      transportProviderName: '대한항공',
      seatCapacityCount: 180,
      boardingDeadlineMinutes: 60,
    })

    await act(async () => {
      result.current.handleLoadReusable(loaded)
    })

    const values = result.current.form.getValues()
    expect(values.transportProviderName).toBe('대한항공')
    expect(values.transportIdentifier).toBe('KE001')
  })
})

describe('useTransportForm — hasReusableAirTransport', () => {
  it('등록 모드에서도 다른 일정의 AIR 교통수단이 있으면 true', () => {
    const airItem = makeTransportItem({
      eventTransportNo: 10,
      eventScheduleNo: 2,
      transportType: 'AIR',
      transportProviderName: '대한항공',
      transportIdentifier: 'KE001',
    })

    const { result } = renderHook(
      () =>
        useTransportForm({
          ...baseParams,
          initialData: undefined,
          eventScheduleListForReuse: makeScheduleWithTransports([airItem], 2),
        }),
      { wrapper: createWrapper() },
    )

    act(() => {
      result.current.form.setValue('transportType', 'AIR')
    })

    expect(result.current.hasReusableAirTransport).toBe(true)
  })

  it('등록 모드에서 재사용 가능한 AIR 이 없으면 false', () => {
    const busItem = makeTransportItem({ transportType: 'BUS' })

    const { result } = renderHook(
      () =>
        useTransportForm({
          ...baseParams,
          initialData: undefined,
          eventScheduleListForReuse: makeScheduleWithTransports([busItem], 2),
        }),
      { wrapper: createWrapper() },
    )

    act(() => {
      result.current.form.setValue('transportType', 'AIR')
    })

    expect(result.current.hasReusableAirTransport).toBe(false)
  })
})

describe('useTransportForm — formResetKey', () => {
  it('모달이 열린 상태에서 formResetKey 가 바뀌면 폼을 초기값으로 reset 한다', () => {
    const { result, rerender } = renderHook(
      (props: { formResetKey: number }) =>
        useTransportForm({
          ...baseParams,
          initialData: undefined,
          formOpen: true,
          formResetKey: props.formResetKey,
        }),
      { wrapper: createWrapper(), initialProps: { formResetKey: 0 } },
    )

    act(() => {
      result.current.form.setValue('transportType', 'AIR')
      result.current.form.setValue('transportProviderName', '대한항공')
      result.current.form.setValue('transportIdentifier', 'KE001')
    })

    expect(result.current.form.getValues('transportType')).toBe('AIR')

    rerender({ formResetKey: 1 })

    const values = result.current.form.getValues()
    expect(values.transportType).toBe('BUS')
    expect(values.transportProviderName).toBe('')
    expect(values.transportIdentifier).toBe('')
  })
})
