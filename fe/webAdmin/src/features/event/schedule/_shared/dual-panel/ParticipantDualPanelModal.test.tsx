/**
 * ParticipantDualPanelModal — 닫힘 리셋 effect 회귀 가드.
 *
 * effect deps 에 onReset(소비처 OptionScheduleTargetModal·PersonnelManagementModal 의
 * handleReset 은 비memo)을 넣으면 매 렌더 재실행 → onReset 의 setState(new Set()/[]) 가
 * 새 참조라 bailout 안 됨 → 재렌더 → "Maximum update depth exceeded" 무한루프.
 * effect 가 open 전이에만 반응하는지(닫힌 채 onReset 참조만 바뀌어도 재호출 안 함) 보장한다.
 */
import { render } from '@testing-library/react'

import { ParticipantDualPanelModal } from '@/features/event/schedule/_shared/dual-panel/ParticipantDualPanelModal'
import { useParticipantDualPanel } from '@/features/event/schedule/_shared/dual-panel/useParticipantDualPanel'

const baseProps = {
  onOpenChange: jest.fn(),
  title: '접수 대상자',
  showTabs: false,
  cancelText: '취소',
  confirmText: '등록',
  alwaysDisabled: false,
  isConfirmDisabled: () => false,
  onConfirm: jest.fn(),
}

/**
 * 실제 소비처(OptionScheduleTargetModal·PersonnelManagementModal)와 동일한 조립:
 * 비memo handleReset → resetSelectionsAndFilters()/resetPanelData()(new Set()/[] = 새 참조).
 * 닫힌 채 마운트되면 구코드(effect deps=[open,onReset])는 즉시 무한루프로 throw.
 */
const RealConsumerHarness = ({ open }: { open: boolean }) => {
  const { resetSelectionsAndFilters, resetPanelData } = useParticipantDualPanel({
    allParticipants: [],
    initialScheduleParticipants: [],
    trackAvailable: true,
  })
  const handleReset = () => {
    resetSelectionsAndFilters()
    resetPanelData()
  }
  return (
    <ParticipantDualPanelModal {...baseProps} open={open} onReset={handleReset}>
      <div />
    </ParticipantDualPanelModal>
  )
}

describe('ParticipantDualPanelModal', () => {
  it('닫힌 채 onReset 참조만 바뀌어도 리셋이 재실행되지 않는다 (무한루프 회귀 가드)', () => {
    const onResetA = jest.fn()
    const { rerender } = render(
      <ParticipantDualPanelModal {...baseProps} open onReset={onResetA}>
        <div />
      </ParticipantDualPanelModal>,
    )
    // open=true 동안에는 리셋 안 함
    expect(onResetA).not.toHaveBeenCalled()

    // 닫힘 전이 → 정확히 1회 호출
    const onResetB = jest.fn()
    rerender(
      <ParticipantDualPanelModal {...baseProps} open={false} onReset={onResetB}>
        <div />
      </ParticipantDualPanelModal>,
    )
    expect(onResetB).toHaveBeenCalledTimes(1)

    // 닫힌 상태에서 부모 재렌더(onReset 새 참조)만 발생 → 재호출 없음
    // (deps 에 onReset 이 있으면 여기서 또 호출되어 루프로 이어짐)
    const onResetC = jest.fn()
    rerender(
      <ParticipantDualPanelModal {...baseProps} open={false} onReset={onResetC}>
        <div />
      </ParticipantDualPanelModal>,
    )
    expect(onResetC).not.toHaveBeenCalled()
  })

  it('실제 훅 + 비memo handleReset 조립을 닫힌 채 마운트해도 무한루프로 throw 하지 않는다', () => {
    // 구코드(effect deps=[open,onReset])라면 마운트 즉시 "Maximum update depth exceeded" throw
    expect(() => render(<RealConsumerHarness open={false} />)).not.toThrow()
  })
})
