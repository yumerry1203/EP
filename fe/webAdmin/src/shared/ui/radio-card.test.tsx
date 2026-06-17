/**
 * RadioCardGroup 키보드 접근성 테스트
 *
 * 검증 범위:
 *  1. roving tabIndex — 선택된 항목만 tabIndex=0, 나머지 -1
 *  2. ArrowRight/ArrowDown → onChange 호출 + DOM 포커스 이동
 *  3. ArrowLeft/ArrowUp → 역방향 이동
 *  4. disabled 항목은 tabIndex=-1, 포커스 이동에서 제외
 *  5. Enter/Space → onSelect 호출
 */
import { fireEvent, render, screen } from '@testing-library/react'

import { RadioCardGroup } from './radio-card'

const ITEMS = [
  { value: 'BUS', label: '버스' },
  { value: 'AIR', label: '항공' },
  { value: 'SHIP', label: '선박' },
]

describe('RadioCardGroup', () => {
  describe('roving tabIndex', () => {
    it('선택된 항목은 tabIndex=0, 나머지는 -1', () => {
      render(<RadioCardGroup items={ITEMS} value="BUS" onChange={jest.fn()} />)
      const [bus, air, ship] = screen.getAllByRole('radio')
      expect(bus).toHaveAttribute('tabindex', '0')
      expect(air).toHaveAttribute('tabindex', '-1')
      expect(ship).toHaveAttribute('tabindex', '-1')
    })

    it('선택값 없으면 첫 번째 항목이 tabIndex=0', () => {
      render(<RadioCardGroup items={ITEMS} onChange={jest.fn()} />)
      const [first, second] = screen.getAllByRole('radio')
      expect(first).toHaveAttribute('tabindex', '0')
      expect(second).toHaveAttribute('tabindex', '-1')
    })
  })

  describe('화살표키 네비게이션', () => {
    it('ArrowRight → onChange 호출 후 다음 항목에 포커스 이동', () => {
      const onChange = jest.fn()
      render(<RadioCardGroup items={ITEMS} value="BUS" onChange={onChange} />)
      const busCard = screen.getByRole('radio', { name: '버스' })
      busCard.focus()

      fireEvent.keyDown(busCard, { key: 'ArrowRight' })

      expect(onChange).toHaveBeenCalledWith('AIR')
      expect(screen.getByRole('radio', { name: '항공' })).toHaveFocus()
    })

    it('ArrowDown → onChange 호출 후 다음 항목에 포커스 이동', () => {
      const onChange = jest.fn()
      render(<RadioCardGroup items={ITEMS} value="BUS" onChange={onChange} />)
      const busCard = screen.getByRole('radio', { name: '버스' })
      busCard.focus()

      fireEvent.keyDown(busCard, { key: 'ArrowDown' })

      expect(onChange).toHaveBeenCalledWith('AIR')
      expect(screen.getByRole('radio', { name: '항공' })).toHaveFocus()
    })

    it('ArrowLeft → 이전 항목에 포커스 이동 (순환)', () => {
      const onChange = jest.fn()
      render(<RadioCardGroup items={ITEMS} value="BUS" onChange={onChange} />)
      const busCard = screen.getByRole('radio', { name: '버스' })
      busCard.focus()

      fireEvent.keyDown(busCard, { key: 'ArrowLeft' })

      expect(onChange).toHaveBeenCalledWith('SHIP')
      expect(screen.getByRole('radio', { name: '선박' })).toHaveFocus()
    })

    it('ArrowUp → 역방향 이동', () => {
      const onChange = jest.fn()
      render(<RadioCardGroup items={ITEMS} value="AIR" onChange={onChange} />)
      const airCard = screen.getByRole('radio', { name: '항공' })
      airCard.focus()

      fireEvent.keyDown(airCard, { key: 'ArrowUp' })

      expect(onChange).toHaveBeenCalledWith('BUS')
      expect(screen.getByRole('radio', { name: '버스' })).toHaveFocus()
    })

    it('마지막 항목 ArrowRight → 첫 항목으로 순환', () => {
      const onChange = jest.fn()
      render(<RadioCardGroup items={ITEMS} value="SHIP" onChange={onChange} />)
      const shipCard = screen.getByRole('radio', { name: '선박' })
      shipCard.focus()

      fireEvent.keyDown(shipCard, { key: 'ArrowRight' })

      expect(onChange).toHaveBeenCalledWith('BUS')
      expect(screen.getByRole('radio', { name: '버스' })).toHaveFocus()
    })
  })

  describe('disabled 처리', () => {
    it('disabled 항목은 tabIndex=-1이고 화살표 이동에서 건너뜀', () => {
      const onChange = jest.fn()
      const items = [
        { value: 'BUS', label: '버스' },
        { value: 'AIR', label: '항공', disabled: true },
        { value: 'SHIP', label: '선박' },
      ]
      render(<RadioCardGroup items={items} value="BUS" onChange={onChange} />)

      expect(screen.getByRole('radio', { name: '항공' })).toHaveAttribute('tabindex', '-1')

      const busCard = screen.getByRole('radio', { name: '버스' })
      busCard.focus()
      fireEvent.keyDown(busCard, { key: 'ArrowRight' })

      expect(onChange).toHaveBeenCalledWith('SHIP')
      expect(screen.getByRole('radio', { name: '선박' })).toHaveFocus()
    })
  })

  describe('Enter/Space 선택', () => {
    it('Enter 키 → onSelect 호출', () => {
      const onChange = jest.fn()
      render(<RadioCardGroup items={ITEMS} value="AIR" onChange={onChange} />)
      const busCard = screen.getByRole('radio', { name: '버스' })
      busCard.focus()

      fireEvent.keyDown(busCard, { key: 'Enter' })

      expect(onChange).toHaveBeenCalledWith('BUS')
    })

    it('Space 키 → onSelect 호출', () => {
      const onChange = jest.fn()
      render(<RadioCardGroup items={ITEMS} value="AIR" onChange={onChange} />)
      const busCard = screen.getByRole('radio', { name: '버스' })
      busCard.focus()

      fireEvent.keyDown(busCard, { key: ' ' })

      expect(onChange).toHaveBeenCalledWith('BUS')
    })
  })
})
