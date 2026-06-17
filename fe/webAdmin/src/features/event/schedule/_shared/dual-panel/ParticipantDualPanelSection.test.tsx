/**
 * ParticipantDualPanelSection — 공유 이중패널.
 * OptionScheduleTargetModal 이 인라인 재구현을 버리고 이 컴포넌트를 재사용(중복 제거)할 때,
 * 헤더 전체선택(onHeaderSelectionChange) 전달이 유지되는지 보장하는 회귀 가드.
 * (PersonnelManagementModal 도 OptionScheduleTargetModal 과 동일하게 헤더 핸들러 전달)
 */
import { fireEvent, render, screen } from '@testing-library/react'

import { ParticipantDualPanelSection } from '@/features/event/schedule/_shared/dual-panel/ParticipantDualPanelSection'
import { makeOptionScheduleParticipantColumns } from '@/features/event/schedule/_shared/dual-panel/scheduleParticipant.utils'
import type { ParticipantInfo } from '@/features/event/schedule/types'

const participants: ParticipantInfo[] = [
  { userClientNo: 1, userCode: 'U1', nickname: '가가', orgnzName: '조직A' },
  { userClientNo: 2, userCode: 'U2', nickname: '나나', orgnzName: '조직B' },
]
const columns = makeOptionScheduleParticipantColumns({}, {})

const baseProps = {
  showHeader: false,
  singleTable: false,
  leftTableTitle: '전체 참가자 목록',
  rightTableTitle: '접수 대상자 목록',
  filteredAllParticipants: participants,
  allSearchName: '',
  onAllSearchNameChange: jest.fn(),
  allDepartment: '',
  onAllDepartmentChange: jest.fn(),
  departmentOptions: [],
  columns,
  leftTableSelectable: true,
  allSelectedIds: new Set<string>(),
  onAllSelectionChange: jest.fn(),
  onMoveToSchedule: jest.fn(),
  rightTableSelectable: true,
  filteredScheduleParticipants: [] as ParticipantInfo[],
  scheduleSelectedIds: new Set<string>(),
  onDeleteSelected: jest.fn(),
  scheduleSearchName: '',
  onScheduleSearchNameChange: jest.fn(),
  scheduleDepartment: '',
  onScheduleDepartmentChange: jest.fn(),
  onScheduleSelectionChange: jest.fn(),
}

describe('ParticipantDualPanelSection', () => {
  it('좌/우 패널 제목을 렌더한다', () => {
    render(<ParticipantDualPanelSection {...baseProps} />)
    expect(screen.getByText('전체 참가자 목록')).toBeInTheDocument()
    expect(screen.getByText('접수 대상자 목록')).toBeInTheDocument()
  })

  it('좌측 헤더 전체선택 체크박스가 onAllHeaderSelectionChange 를 호출한다', () => {
    const onAllHeaderSelectionChange = jest.fn()
    render(
      <ParticipantDualPanelSection
        {...baseProps}
        onAllHeaderSelectionChange={onAllHeaderSelectionChange}
      />,
    )
    fireEvent.click(screen.getAllByRole('checkbox')[0])
    expect(onAllHeaderSelectionChange).toHaveBeenCalledWith({ checked: true })
  })

  it('우측 헤더 전체선택 체크박스가 onScheduleHeaderSelectionChange 를 호출한다', () => {
    const onScheduleHeaderSelectionChange = jest.fn()
    render(
      <ParticipantDualPanelSection
        {...baseProps}
        filteredScheduleParticipants={participants}
        onScheduleHeaderSelectionChange={onScheduleHeaderSelectionChange}
      />,
    )
    // 좌측(헤더+2행) 다음 우측 헤더 = index 3
    fireEvent.click(screen.getAllByRole('checkbox')[3])
    expect(onScheduleHeaderSelectionChange).toHaveBeenCalledWith({ checked: true })
  })

  it('헤더 핸들러 미전달 시에도 헤더 클릭이 에러 없이 동작한다 (PersonnelManagementModal 경로)', () => {
    render(<ParticipantDualPanelSection {...baseProps} />)
    expect(() => fireEvent.click(screen.getAllByRole('checkbox')[0])).not.toThrow()
  })
})
