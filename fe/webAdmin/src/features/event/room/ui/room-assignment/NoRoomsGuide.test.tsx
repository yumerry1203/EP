import { render, screen } from '@testing-library/react'

import { RoomAssignmentNoRoomsGuide } from './NoRoomsGuide'

// DateSection 은 DatePicker(react-day-picker/Radix) 의존이 무거우므로 격리한다.
// 이 테스트의 관심사는 stay 유무에 따른 안내·버튼 분기다.
jest.mock('./DateSection', () => ({
  RoomAssignmentDateSection: () => null,
}))

const baseProps = {
  canLoadRoomInfo: false,
  scheduleDate: new Date(2026, 5, 12),
  onScheduleDateChange: () => {},
  scheduleDateMin: undefined,
  scheduleDateMax: undefined,
  onOpenRoomRegister: () => {},
  onOpenLoadRoomInfo: () => {},
}

describe('RoomAssignmentNoRoomsGuide', () => {
  it('숙박일 없음(targetEventRoomStayNo=null): 등록 불가 안내 + 등록 버튼 미노출', () => {
    render(<RoomAssignmentNoRoomsGuide {...baseProps} targetEventRoomStayNo={null} />)

    expect(screen.getByText(/숙박일이 없어/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '객실 등록' })).not.toBeInTheDocument()
  })

  it('숙박일 있음·객실 미등록(targetEventRoomStayNo!=null): 등록 안내 + 등록 버튼 노출', () => {
    render(<RoomAssignmentNoRoomsGuide {...baseProps} targetEventRoomStayNo={123} />)

    expect(screen.getByText(/객실을 등록해 주세요/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '객실 등록' })).toBeInTheDocument()
  })
})
