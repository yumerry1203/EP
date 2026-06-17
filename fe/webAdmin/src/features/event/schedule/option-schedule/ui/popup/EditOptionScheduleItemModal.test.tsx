/**
 * EditOptionScheduleItemModal — 수정 모달 차이 동작 고정 테스트.
 * AddOptionScheduleModal 과 본문을 공유 컴포넌트로 추출할 때(중복 제거) 회귀 가드 역할.
 * Edit 고유: 제목 "옵션 수정", 확인 "저장", **첫 장소 블록에도 삭제 버튼 있음**, 로딩 인디케이터.
 */
import { fireEvent, render, screen } from '@testing-library/react'

import type { ScheduleDate } from '@/features/event/schedule/types'

import { EditOptionScheduleItemModal } from './EditOptionScheduleItemModal'

jest.mock('@/features/event/schedule/_shared/form-fields/SchedulePlaceInputBlock', () => ({
  SchedulePlaceInputBlock: () => <div data-testid="place-input" />,
}))
jest.mock('@/features/event/schedule/_shared/form-fields/ScheduleTimeRangeField', () => ({
  ScheduleTimeRangeField: () => <div data-testid="time-range" />,
}))
jest.mock('@repo/icons/map', () => ({ getCodeIcon: () => null }))
jest.mock('@repo/common-code', () => ({
  useCodeList: () => ({
    list: [
      { value: 'TOUR', label: '관광' },
      { value: 'MOVE', label: '이동' },
    ],
    data: [],
    map: {},
    isLoading: false,
  }),
}))

let mockGetState: { data: unknown; isLoading: boolean; isError: boolean } = {
  data: undefined,
  isLoading: false,
  isError: false,
}
jest.mock('@/features/event/schedule/option-schedule/useGetOptionScheduleItem', () => ({
  useGetOptionScheduleItem: () => mockGetState,
}))
jest.mock('@/features/event/schedule/option-schedule/useUpdateOptionScheduleItem', () => ({
  useUpdateOptionScheduleItem: () => ({ submitUpdate: jest.fn(), isPending: false }),
}))
jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({
    alert: { success: jest.fn().mockResolvedValue(true), confirm: jest.fn().mockResolvedValue(true), error: jest.fn() },
  }),
}))

const selectedDate: ScheduleDate = {
  id: '20260518',
  date: '2026.05.18',
  day: '월',
  scheduleCount: 0,
  optionScheduleSets: [],
  schedules: [],
}

const setup = () =>
  render(
    <EditOptionScheduleItemModal
      open
      onOpenChange={jest.fn()}
      selectedDate={selectedDate}
      optionScheduleItemNo={10}
    />,
  )

beforeEach(() => {
  mockGetState = { data: undefined, isLoading: false, isError: false }
})

describe('EditOptionScheduleItemModal', () => {
  it('제목은 "옵션 수정", 확인 버튼은 "저장"', () => {
    setup()
    expect(screen.getByText(/옵션 수정/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '저장' })).toBeInTheDocument()
  })

  it('첫 장소 블록에도 삭제 버튼이 있다 (Add 모달과의 차이)', () => {
    setup()
    expect(screen.getByText('장소 (1)')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '삭제' })).toBeInTheDocument()
  })

  it('장소 추가 시 두 블록 모두 삭제 버튼을 가진다', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: '장소 추가' }))
    expect(screen.getAllByRole('button', { name: '삭제' })).toHaveLength(2)
  })

  it('isLoading 이면 "불러오는 중…" 인디케이터를 표시한다', () => {
    mockGetState = { data: undefined, isLoading: true, isError: false }
    setup()
    expect(screen.getByText('불러오는 중…')).toBeInTheDocument()
  })
})
