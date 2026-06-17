/**
 * useTransportAssignmentPanel — TransportAssignmentModal 에서 추출한 상태·오케스트레이션 훅.
 * SRP 분리(중복/SOLID #5) 시 회귀 가드: 초기화·로컬 배정·diff 저장·37404 재배정 confirm.
 */
import { act, renderHook, waitFor } from '@testing-library/react'

import { useTransportAssignmentPanel } from './useTransportAssignmentPanel'

const mockPerformSave = jest.fn()
const mockAlert = {
  success: jest.fn().mockResolvedValue(undefined),
  error: jest.fn().mockResolvedValue(undefined),
  info: jest.fn().mockResolvedValue(undefined),
  confirm: jest.fn().mockResolvedValue(true),
}

let mockListData: unknown = undefined
let mockListLoading = false

jest.mock('./useTransportAssignment', () => ({
  useTransportAssignmentList: () => ({ data: mockListData, isLoading: mockListLoading }),
}))
jest.mock('./useTransportAssignmentSave', () => ({
  useTransportAssignmentSave: () => ({ performSave: mockPerformSave, isPending: false }),
}))
jest.mock('@/entities/company/orgnz/useOrgnzList', () => ({
  useOrgnzList: () => ({ data: { list: [] } }),
}))
jest.mock('@/features/event/useEventScopedClientNo', () => ({
  useEventScopedClientNo: () => undefined,
}))
jest.mock('@repo/common-code', () => ({
  useCodeList: () => ({ map: { P: '대리' } }),
}))
jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({ alert: mockAlert }),
}))

const transportInfo = {
  transportType: 'BUS',
  transportProviderName: '대한버스',
  transportIdentifier: '1234',
  seatCapacityCount: 45,
} as never

const row = (userClientNo: number, nickname: string) => ({
  userClientNo,
  userCode: `U${userClientNo}`,
  nickname,
  orgnzName: '조직',
})

const setup = (onOpenChange = jest.fn()) =>
  renderHook(() =>
    useTransportAssignmentPanel({
      open: true,
      eventScheduleNo: 1,
      eventTransportNo: 10,
      transportInfo,
      scheduleDeparturePlaceName: '서울',
      scheduleArrivalPlaceName: '부산',
      onOpenChange,
    }),
  )

beforeEach(() => {
  jest.clearAllMocks()
  mockAlert.confirm.mockResolvedValue(true)
  mockListLoading = false
  mockListData = { participantList: [], assignedList: [], seatCapacityCount: 45 }
})

describe('useTransportAssignmentPanel', () => {
  it('데이터 도착 시 기존 배정 목록(assignedList)으로 우측 패널을 초기화한다', async () => {
    mockListData = {
      participantList: [row(1, '가가')],
      assignedList: [row(2, '나나')],
      seatCapacityCount: 45,
    }
    const { result } = setup()
    await waitFor(() => expect(result.current.pendingAssignedItems).toHaveLength(1))
    expect(result.current.pendingAssignedItems[0].userClientNo).toBe(2)
  })

  it('좌측 선택 후 handleAssign 으로 우측 배정 목록에 추가된다', async () => {
    mockListData = {
      participantList: [row(1, '가가'), row(2, '나나')],
      assignedList: [],
      seatCapacityCount: 45,
    }
    const { result } = setup()
    await waitFor(() => expect(result.current.participantGridData).toHaveLength(2))

    act(() => {
      result.current.handleParticipantSelection({ selectedRows: [row(1, '가가')] } as never)
    })
    act(() => {
      result.current.handleAssign()
    })
    expect(result.current.pendingAssignedItems.map((p) => p.userClientNo)).toEqual([1])
    // 추가 후 좌측 선택 초기화
    expect(result.current.selectedParticipantNos.size).toBe(0)
  })

  it('handleAssignButtonClick — 변경 없음이면 에러 alert', async () => {
    const { result } = setup()
    await act(async () => {
      await result.current.handleAssignButtonClick()
    })
    expect(mockAlert.error).toHaveBeenCalledWith('변경된 배정 내역이 없습니다.')
    expect(mockPerformSave).not.toHaveBeenCalled()
  })

  it('handleAssignButtonClick — toAdd diff 로 performSave 호출, success 시 닫힘', async () => {
    mockPerformSave.mockResolvedValue('success')
    mockListData = {
      participantList: [row(1, '가가')],
      assignedList: [],
      seatCapacityCount: 45,
    }
    const onOpenChange = jest.fn()
    const { result } = setup(onOpenChange)
    await waitFor(() => expect(result.current.participantGridData).toHaveLength(1))

    act(() => {
      result.current.handleParticipantSelection({ selectedRows: [row(1, '가가')] } as never)
    })
    act(() => {
      result.current.handleAssign()
    })
    await act(async () => {
      await result.current.handleAssignButtonClick()
    })

    expect(mockPerformSave).toHaveBeenCalledWith({ toAdd: [1], toRemove: [], forceReassign: false })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('37404(reassign_required) 응답 시 재배정 confirm 을 띄운다', async () => {
    mockPerformSave.mockResolvedValue('reassign_required')
    mockListData = {
      participantList: [row(1, '가가')],
      assignedList: [],
      seatCapacityCount: 45,
    }
    const { result } = setup()
    await waitFor(() => expect(result.current.participantGridData).toHaveLength(1))

    act(() => {
      result.current.handleParticipantSelection({ selectedRows: [row(1, '가가')] } as never)
    })
    act(() => {
      result.current.handleAssign()
    })
    await act(async () => {
      await result.current.handleAssignButtonClick()
    })

    expect(result.current.showReassignConfirm).toBe(true)
  })
})
