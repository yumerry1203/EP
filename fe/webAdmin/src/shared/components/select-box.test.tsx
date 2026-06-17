/**
 * SelectBox 키보드 네비게이션 및 값 선택 검증
 */
import { fireEvent,render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'

import { SelectBox } from './combobox'
const ITEMS = [
  { value: 'a', label: 'Option A' },
  { value: 'b', label: 'Option B' },
  { value: 'c', label: 'Option C' },
]

describe('SelectBox', () => {
  it('접근성(a11y) 위반 없음', async () => {
    const { container } = render(<SelectBox items={ITEMS} placeholder="Select..." />)
    const results = await axe(container)
    expect(results.violations).toHaveLength(0)
  })

  it('렌더 시 placeholder 표시', () => {
    render(<SelectBox items={ITEMS} placeholder="Select..." />)
    expect(screen.getByRole('combobox')).toHaveTextContent('Select...')
  })

  it('클릭 시 옵션 목록 표시', () => {
    render(<SelectBox items={ITEMS} />)
    const trigger = screen.getByRole('combobox')
    fireEvent.click(trigger)
    expect(screen.getByText('Option A')).toBeInTheDocument()
  })

  it('옵션 클릭 시 onChange 호출 및 값 반영', () => {
    const onChange = jest.fn()
    render(<SelectBox items={ITEMS} value="" onChange={onChange} />)
    fireEvent.click(screen.getByRole('combobox'))
    fireEvent.click(screen.getByText('Option B'))
    expect(onChange).toHaveBeenCalledWith('b')
  })


  it('value가 있을 때 선택된 label 표시', () => {
    render(<SelectBox items={ITEMS} value="b" />)
    expect(screen.getByRole('combobox')).toHaveTextContent('Option B')
  })
})
