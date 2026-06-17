/**
 * AddOptionScheduleModal — 등록 모달 차이 동작 고정 테스트.
 * EditOptionScheduleItemModal 과 본문을 공유 컴포넌트로 추출할 때(중복 제거) 회귀 가드 역할.
 * Add 고유: 제목 `[set] 옵션 추가`, 확인 "등록", **첫 장소 블록에 삭제 버튼 없음**, 정원 제한없음 토글.
 */
import { fireEvent, render, screen } from '@testing-library/react'

import type { ScheduleDate } from '@/features/event/schedule/types'

import { AddOptionScheduleModal } from './AddOptionScheduleModal'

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

const mockSubmitCreate = jest.fn()
jest.mock('@/features/event/schedule/option-schedule/useInsertOptionScheduleItem', () => ({
  useInsertOptionScheduleItem: () => ({ submitCreate: mockSubmitCreate, isPending: false }),
}))

const mockAlertSuccess = jest.fn().mockResolvedValue(true)
const mockAlertConfirm = jest.fn().mockResolvedValue(true)
jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({
    alert: { success: mockAlertSuccess, confirm: mockAlertConfirm, error: jest.fn() },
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
    <AddOptionScheduleModal
      open
      onOpenChange={jest.fn()}
      selectedDate={selectedDate}
      optionScheduleNo={1}
      optionSetName="투어A"
    />,
  )

describe('AddOptionScheduleModal', () => {
  it('optionSetName 이 제목에 반영되고 확인 버튼은 "등록"', () => {
    setup()
    expect(screen.getByText('[투어A] 옵션 추가')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '등록' })).toBeInTheDocument()
  })

  it('첫 장소 블록엔 삭제 버튼이 없고, 장소 추가 후 두 번째 블록엔 삭제 버튼이 생긴다', () => {
    setup()
    expect(screen.getByText('장소 (1)')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '삭제' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '장소 추가' }))

    expect(screen.getByText('장소 (2)')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: '삭제' })).toHaveLength(1)
  })

  it('"제한 없음" 체크 시 정원 수 입력이 비활성화된다', () => {
    setup()
    const capacityInput = screen.getByPlaceholderText('숫자를 입력해 주세요.')
    expect(capacityInput).not.toBeDisabled()

    fireEvent.click(screen.getByRole('checkbox'))

    expect(capacityInput).toBeDisabled()
  })
})
