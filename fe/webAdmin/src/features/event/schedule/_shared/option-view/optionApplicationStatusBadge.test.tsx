import { render, screen } from '@testing-library/react'

import { OptionApplicationStatusBadge } from '@/features/event/schedule/_shared/option-view/optionApplicationStatusBadge'

describe('OptionApplicationStatusBadge', () => {
  it('공통코드 map이 비어 있어도 유효한 status면 뱃지 껍데기를 렌더한다', () => {
    const { container } = render(
      <OptionApplicationStatusBadge status="O" dDayLabel="D-3" labelMap={{}} />,
    )

    expect(container.firstChild).toHaveClass('rounded-full')
    expect(screen.getByText('D-3')).toBeInTheDocument()
  })

  it('labelMap에 라벨이 있으면 공통코드 codeName을 표시한다', () => {
    render(
      <OptionApplicationStatusBadge
        status="W"
        dDayLabel={null}
        labelMap={{ W: '접수대기' }}
      />,
    )

    expect(screen.getByText('접수대기')).toBeInTheDocument()
  })
})
