/**
 * Input clearable + Dialog 포커스 트랩 환경 검증
 *
 * blur 시 clear 버튼 DOM이 제거되면 Radix Dialog 안에서 Tab 포커스가 끊길 수 있음.
 * reserveClearSlot 패턴으로 슬롯을 유지하고 포커스 시에만 버튼을 표시한다.
 */
import { act, render, screen } from '@testing-library/react'

import { Dialog, DialogContent, DialogTitle } from '@/shared/ui/dialog'
import { Input } from '@/shared/ui/input'

const noop = () => {}

describe('Input clearable accessibility', () => {
  it('blur 후에도 값이 있으면 clear 버튼 DOM이 유지됨', () => {
    render(<Input value="text" onChange={noop} aria-label="solo" />)
    const input = screen.getByLabelText('solo')

    act(() => {
      input.focus()
    })
    act(() => {
      input.blur()
    })

    expect(screen.getByLabelText('입력 지우기')).toBeInTheDocument()
  })

  it('포커스 시 clear 버튼 표시, 포커스 해제 시 숨김(aria-hidden)', () => {
    render(<Input value="text" onChange={noop} aria-label="solo" />)
    const input = screen.getByLabelText('solo')
    const clearBtn = () => screen.getByLabelText('입력 지우기')

    expect(clearBtn()).toHaveAttribute('aria-hidden', 'true')
    expect(clearBtn()).toHaveClass('invisible')

    act(() => {
      input.focus()
    })
    // 노출 시 aria-hidden 속성을 제거(undefined)하는 표준 a11y 패턴 — "false" 명시 아님
    expect(clearBtn()).not.toHaveAttribute('aria-hidden')
    expect(clearBtn()).not.toHaveClass('invisible')
  })

  it('Dialog 안 두 Input — blur 후 첫 필드 clear 슬롯 유지', () => {
    render(
      <Dialog open>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle className="sr-only">테스트</DialogTitle>
          <Input
            data-testid="first"
            value="hello@example.com"
            onChange={noop}
            aria-label="first field"
          />
          <Input data-testid="second" aria-label="second field" />
        </DialogContent>
      </Dialog>
    )
    const first = screen.getByTestId('first')

    act(() => {
      first.focus()
    })
    act(() => {
      first.blur()
    })

    const wrapper = first.closest('.group\\/input-wrap') ?? first.parentElement?.parentElement
    expect(wrapper?.querySelector('button[aria-label="입력 지우기"]')).toBeTruthy()
  })

  it('clearable=false이면 clear 버튼이 없음', () => {
    render(<Input value="text" onChange={noop} clearable={false} aria-label="no-clear" />)
    expect(screen.queryByRole('button', { name: '입력 지우기' })).not.toBeInTheDocument()
  })
})

describe('Input error aria-invalid (F-2)', () => {
  it('error=true 이면 DOM input 에 aria-invalid="true" 부여', () => {
    render(<Input value="" onChange={noop} error aria-label="err" />)
    expect(screen.getByLabelText('err')).toHaveAttribute('aria-invalid', 'true')
  })

  it('error 없으면 aria-invalid 속성 없음', () => {
    render(<Input value="" onChange={noop} aria-label="ok" />)
    expect(screen.getByLabelText('ok')).not.toHaveAttribute('aria-invalid')
  })

  it('aria-invalid prop 직접 전달도 반영', () => {
    render(<Input value="" onChange={noop} aria-invalid aria-label="ai" />)
    expect(screen.getByLabelText('ai')).toHaveAttribute('aria-invalid', 'true')
  })
})
