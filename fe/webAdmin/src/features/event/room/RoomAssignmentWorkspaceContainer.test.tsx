/**
 * RoomAssignmentWorkspaceContainer — handleRequestCancelAssignment 분기 검증
 * - 전원 미배정(N): alert.info 호출, confirm 다이얼로그 미오픈
 * - 혼합 선택(N + T/C): N 제외 후 confirm 오픈, alert 미호출
 * - 전원 배정(T/C): 전원 포함 confirm 오픈, alert 미호출
 */
import type { EventRoomAssignmentListDtoV1 } from '@repo/api/event-room'
import { render } from '@testing-library/react'
import { act } from 'react'

import { RoomAssignmentWorkspaceContainer } from '@/features/event/room/RoomAssignmentWorkspaceContainer'

// ── Mocks ────────────────────────────────────────────────────────────────────

const mockAlertInfo = jest.fn().mockResolvedValue(undefined)
jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({ alert: { info: mockAlertInfo } }),
}))

const mockUseCancelDialog = jest.fn()
jest.mock('@/features/event/room/cancel-assign/useCancelRoomAssignmentConfirmDialog', () => ({
  useCancelRoomAssignmentConfirmDialog: (props: unknown) => mockUseCancelDialog(props),
}))

jest.mock('@/features/event/room/cancel-assign/useEventRoomCancelAssignment', () => ({
  useEventRoomCancelAssignment: () => ({ cancelAssignment: jest.fn(), isPending: false }),
}))

jest.mock('@/features/event/room/auto-assign/useEventRoomAutoAssignment', () => ({
  useEventRoomAutoAssignment: () => ({ runAutoAssignment: jest.fn(), isPending: false }),
}))

jest.mock('@/features/event/room/auto-assign/useAutoRoomAssignmentConfirmDialog', () => ({
  useAutoRoomAssignmentConfirmDialog: jest.fn(),
}))

jest.mock('@/features/event/room/auto-assign/useAutoRoomAssignmentCompleteDialog', () => ({
  useAutoRoomAssignmentCompleteDialog: jest.fn(),
}))

jest.mock('@/features/event/room/confirm-assign/useEventRoomConfirmAssignment', () => ({
  useEventRoomConfirmAssignment: () => ({ confirmAssignment: jest.fn(), isPending: false }),
}))

jest.mock('@/features/event/room/confirm-assign/useConfirmRoomAssignmentConfirmDialog', () => ({
  useConfirmRoomAssignmentConfirmDialog: jest.fn(),
}))

jest.mock('@/features/event/room/confirm-assign/useConfirmRoomAssignmentCompleteDialog', () => ({
  useConfirmRoomAssignmentCompleteDialog: jest.fn(),
}))

jest.mock('@/features/event/room/re-register/useEventRoomReRegister', () => ({
  useEventRoomReRegister: () => ({ handleReRegister: jest.fn(), isPending: false }),
}))

jest.mock('@/features/event/room/manual-assign/ui/popup/ManualRoomAssignmentModal', () => ({
  ManualRoomAssignmentModal: () => null,
}))

type CancelHandler = (rows: EventRoomAssignmentListDtoV1[]) => Promise<void>
let capturedCancelHandler: CancelHandler | null = null

jest.mock('./ui/room-assignment/Workspace', () => ({
  RoomAssignmentWorkspace: (props: {
    manualAssignGrid: { onRequestCancelAssignment: CancelHandler }
  }) => {
    capturedCancelHandler = props.manualAssignGrid.onRequestCancelAssignment
    return null
  },
}))

// ── Helpers ───────────────────────────────────────────────────────────────────

const makeRow = (
  userClientNo: number,
  assignmentStatus: EventRoomAssignmentListDtoV1['assignmentStatus'],
): EventRoomAssignmentListDtoV1 =>
  ({ userClientNo, assignmentStatus } as EventRoomAssignmentListDtoV1)

const defaultProps = {
  scheduleDate: new Date('2026-01-01'),
  onScheduleDateChange: jest.fn(),
  eventCode: 'EVT001',
  eventRoomStayNo: 10,
  stayDate: '20260101',
  roomCards: [],
  participantStatusCounts: undefined,
  roomStatusCounts: { totalRegistered: 0, assignmentCompleted: 0, remainingRooms: 0 },
  onOpenRoomInfoRegisterModal: jest.fn(),
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('RoomAssignmentWorkspaceContainer — handleRequestCancelAssignment', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockAlertInfo.mockResolvedValue(undefined)
    capturedCancelHandler = null
  })

  it('전원 미배정(N)이면 alert.info를 호출하고 confirm 다이얼로그를 열지 않는다', async () => {
    render(<RoomAssignmentWorkspaceContainer {...defaultProps} />)
    expect(capturedCancelHandler).not.toBeNull()

    await act(async () => {
      await capturedCancelHandler!([makeRow(100, 'N'), makeRow(200, 'N')])
    })

    expect(mockAlertInfo).toHaveBeenCalledWith('객실이 배정되지 않은 인원입니다.')
    expect(mockUseCancelDialog).not.toHaveBeenCalledWith(expect.objectContaining({ open: true }))
  })

  it('혼합 선택(N + T/C)이면 alert 없이 confirm 다이얼로그를 연다', async () => {
    render(<RoomAssignmentWorkspaceContainer {...defaultProps} />)

    await act(async () => {
      await capturedCancelHandler!([makeRow(100, 'N'), makeRow(200, 'T'), makeRow(300, 'C')])
    })

    expect(mockAlertInfo).not.toHaveBeenCalled()
    expect(mockUseCancelDialog).toHaveBeenCalledWith(expect.objectContaining({ open: true }))
  })

  it('전원 배정(T/C)이면 alert 없이 confirm 다이얼로그를 연다', async () => {
    render(<RoomAssignmentWorkspaceContainer {...defaultProps} />)

    await act(async () => {
      await capturedCancelHandler!([makeRow(100, 'T'), makeRow(200, 'C')])
    })

    expect(mockAlertInfo).not.toHaveBeenCalled()
    expect(mockUseCancelDialog).toHaveBeenCalledWith(expect.objectContaining({ open: true }))
  })
})
