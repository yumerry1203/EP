/**
 * ParticipantInfoRow — 접수 대상자 행 표시·클릭 동작 가드.
 * QA: 전체 대상(allTargetYn='Y') 세트는 접수 대상자를 '전체'로 표시하고 클릭(정보 모달 진입)을
 * 차단한다 — 전체 대상은 등록된 접수 대상자가 없어 모달 진입 시 등록 오류가 발생하기 때문.
 */
import { fireEvent, render, screen } from '@testing-library/react'

import { ParticipantInfoRow } from '@/features/event/schedule/ParticipantInfoRow'

describe('ParticipantInfoRow — 접수 대상자(isParticipantInfo=false)', () => {
  it("전체 대상(isAllTarget)은 '전체'를 표시하고 클릭해도 콜백이 호출되지 않는다", () => {
    const onRecipientInfoClick = jest.fn()
    render(
      <ParticipantInfoRow
        participantsCount={0}
        isParticipantInfo={false}
        isAllTarget
        onRecipientInfoClick={onRecipientInfoClick}
      />
    )

    const label = screen.getByText('전체')
    expect(label).toBeInTheDocument()
    fireEvent.click(label)
    expect(onRecipientInfoClick).not.toHaveBeenCalled()
  })

  it('일부 대상이고 등록 인원 > 0 이면 클릭 시 콜백이 호출된다', () => {
    const onRecipientInfoClick = jest.fn()
    render(
      <ParticipantInfoRow
        participantsCount={3}
        isParticipantInfo={false}
        onRecipientInfoClick={onRecipientInfoClick}
      />
    )

    fireEvent.click(screen.getByRole('button'))
    expect(onRecipientInfoClick).toHaveBeenCalledTimes(1)
  })

  it('일부 대상이고 등록 인원이 0 이면 클릭해도 콜백이 호출되지 않는다', () => {
    const onRecipientInfoClick = jest.fn()
    render(
      <ParticipantInfoRow
        participantsCount={0}
        isParticipantInfo={false}
        onRecipientInfoClick={onRecipientInfoClick}
      />
    )

    fireEvent.click(screen.getByText(/0/))
    expect(onRecipientInfoClick).not.toHaveBeenCalled()
  })
})
