/**
 * useEventRoomDeleteSelectedRooms — OpenAPI writable 필드만 전송하는지·confirm·무효화 검증
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

import type { RoomCardItem } from '@/features/event/room/types'
import { useEventRoomDeleteSelectedRooms } from '@/features/event/room/useEventRoomDeleteSelectedRooms'

const mockAlertInfo = jest.fn()
const mockAlertConfirm = jest.fn()
const mockAlertSuccess = jest.fn()

jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({
    alert: {
      info: mockAlertInfo,
      confirm: mockAlertConfirm,
      success: mockAlertSuccess,
    },
  }),
}))

const mockDeleteBulkEventRoom = jest.fn()

jest.mock('@repo/api/event-room', () => ({
  deleteBulkEventRoom: (...args: unknown[]) => mockDeleteBulkEventRoom(...args),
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

const makeRoom = (overrides: Partial<RoomCardItem> = {}): RoomCardItem => ({
  id: 101,
  hotel: '호텔A',
  roomNum: '101',
  roomType: '스탠다드',
  genderLabel: '남',
  assigned: 0,
  capacity: 2,
  ...overrides,
})

describe('useEventRoomDeleteSelectedRooms', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockDeleteBulkEventRoom.mockResolvedValue(undefined)
    mockAlertConfirm.mockResolvedValue(true)
  })

  it('선택 없으면 info alert 후 API를 호출하지 않는다', async () => {
    const { result } = renderHook(() => useEventRoomDeleteSelectedRooms(10), {
      wrapper: createWrapper(),
    })

    const ok = await result.current.handleDeleteSelectedRooms(new Set(), [makeRoom()])

    expect(ok).toBe(false)
    expect(mockAlertInfo).toHaveBeenCalledWith('삭제할 객실을 선택해 주세요.')
    expect(mockDeleteBulkEventRoom).not.toHaveBeenCalled()
  })

  it('배정 없는 객실 삭제 시 OpenAPI 필수 필드만 전송한다', async () => {
    const { result } = renderHook(() => useEventRoomDeleteSelectedRooms(10), {
      wrapper: createWrapper(),
    })

    const ok = await result.current.handleDeleteSelectedRooms(new Set([101]), [makeRoom()])

    await waitFor(() => {
      expect(mockDeleteBulkEventRoom).toHaveBeenCalledWith({
        eventRoomStayNo: 10,
        eventRoomNoList: [101],
      })
      expect(mockAlertSuccess).toHaveBeenCalledWith('선택한 객실이 삭제되었습니다.')
    })
    expect(ok).toBe(true)
    expect(mockInvalidateRoomAssignmentDomainQueries).toHaveBeenCalled()
  })

  it('배정 인원이 있으면 confirm 후 삭제한다', async () => {
    const { result } = renderHook(() => useEventRoomDeleteSelectedRooms(20), {
      wrapper: createWrapper(),
    })

    await result.current.handleDeleteSelectedRooms(new Set([202]), [makeRoom({ id: 202, assigned: 1 })])

    expect(mockAlertConfirm).toHaveBeenCalledWith(
      expect.objectContaining({
        title: '해당 객실에 이미 배정된 인원이 있습니다.',
      }),
    )
    expect(mockDeleteBulkEventRoom).toHaveBeenCalledWith({
      eventRoomStayNo: 20,
      eventRoomNoList: [202],
    })
  })

  it('confirm 취소 시 API를 호출하지 않는다', async () => {
    mockAlertConfirm.mockResolvedValue(false)
    const { result } = renderHook(() => useEventRoomDeleteSelectedRooms(10), {
      wrapper: createWrapper(),
    })

    const ok = await result.current.handleDeleteSelectedRooms(new Set([101]), [makeRoom()])

    expect(ok).toBe(false)
    expect(mockDeleteBulkEventRoom).not.toHaveBeenCalled()
  })

  it('eventRoomStayNo가 null이면 mutation이 실패한다', async () => {
    const { result } = renderHook(() => useEventRoomDeleteSelectedRooms(null), {
      wrapper: createWrapper(),
    })

    const ok = await result.current.handleDeleteSelectedRooms(new Set([101]), [makeRoom()])

    expect(ok).toBe(false)
    expect(mockDeleteBulkEventRoom).not.toHaveBeenCalled()
  })
})
