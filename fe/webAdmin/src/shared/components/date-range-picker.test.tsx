/**
 * DateRangePicker 접근성·포커스 동작 테스트
 *
 * 검증 범위:
 *  1. 트리거가 <button> 요소 (div role="button" 아님)
 *  2. aria-expanded 속성 반영
 *  3. Tab 포커스 시 Input shellActive 활성화 (!border-primary-gradient)
 *  4. readOnly Input이 Tab 순서에서 제외(tabIndex=-1)
 *  5. 단일일 선택 — 같은 날 재클릭이 해제(react-day-picker v9 기본)가 아니라 단일일 확정 유지
 */
import { act, fireEvent, render, screen } from '@testing-library/react'

import { DateRangePicker } from './date-range-picker'

const getTrigger = (container: HTMLElement) =>
  container.querySelector('button[aria-label="날짜 범위 선택"]') as HTMLElement

const getInputWrapper = (container: HTMLElement) =>
  container.querySelector('.group\\/input-wrap') as HTMLElement

describe('DateRangePicker', () => {
  it('트리거가 <button> 요소', () => {
    const { container } = render(<DateRangePicker />)
    expect(getTrigger(container)?.tagName).toBe('BUTTON')
  })

  it('초기 aria-expanded=false', () => {
    const { container } = render(<DateRangePicker />)
    expect(getTrigger(container)).toHaveAttribute('aria-expanded', 'false')
  })

  it('클릭 후 aria-expanded=true', () => {
    const { container } = render(<DateRangePicker />)
    act(() => {
      fireEvent.click(getTrigger(container))
    })
    expect(getTrigger(container)).toHaveAttribute('aria-expanded', 'true')
  })

  it('포커스 시 Input에 shellActive 클래스 적용 (!border-primary-gradient)', () => {
    const { container } = render(<DateRangePicker />)
    act(() => {
      fireEvent.focus(getTrigger(container))
    })
    // shellActive=true → inputWrapperVariants가 !border-primary-gradient 추가
    expect(getInputWrapper(container)?.className).toContain('!border-primary-gradient')
  })

  it('포커스 해제 시 !border-primary-gradient 제거', () => {
    const { container } = render(<DateRangePicker />)
    act(() => {
      fireEvent.focus(getTrigger(container))
    })
    act(() => {
      fireEvent.blur(getTrigger(container))
    })
    expect(getInputWrapper(container)?.className).not.toContain('!border-primary-gradient')
  })

  it('readOnly Input은 Tab 순서에서 제외(tabIndex=-1)', () => {
    const { container } = render(<DateRangePicker />)
    const input = container.querySelector('input[readonly]')
    expect(input).toHaveAttribute('tabindex', '-1')
  })

  describe('단일일 선택 (같은 날 재클릭)', () => {
    const openAndGetDay = (container: HTMLElement, dayPattern: RegExp) => {
      act(() => {
        fireEvent.click(getTrigger(container))
      })
      const day = screen
        .getAllByRole('button')
        .find((b) => dayPattern.test(b.getAttribute('aria-label') ?? ''))
      expect(day).toBeDefined()
      return day as HTMLElement
    }

    const confirmButtonText = () =>
      screen
        .getAllByRole('button')
        .map((b) => b.textContent ?? '')
        .find((t) => t.endsWith('선택')) ?? ''

    it('같은 날 재클릭 시 해제되지 않고 단일일(from=to) 확정이 유지된다', () => {
      const { container } = render(<DateRangePicker />)
      const day15 = openAndGetDay(container, /15일/)

      act(() => {
        fireEvent.click(day15)
      })
      expect(confirmButtonText()).toMatch(/~.*선택$/)

      // react-day-picker v9 기본은 같은 날 재클릭 = 전체 해제 — 가드로 단일일 확정 유지
      act(() => {
        fireEvent.click(day15)
      })
      expect(confirmButtonText()).toMatch(/~.*선택$/)
    })

    it('단일일 상태에서 다른 날 클릭 시 기간이 확장된다 (기존 동작 보존)', () => {
      const { container } = render(<DateRangePicker />)
      const day15 = openAndGetDay(container, /15일/)
      act(() => {
        fireEvent.click(day15)
      })

      const day20 = screen
        .getAllByRole('button')
        .find((b) => /20일/.test(b.getAttribute('aria-label') ?? '')) as HTMLElement
      act(() => {
        fireEvent.click(day20)
      })

      const text = confirmButtonText()
      expect(text).toMatch(/15.*~.*20.*선택$|20.*~.*15.*선택$/)
    })
  })
})
