import { isDateInSelectableRange } from './dateSelectableRange'

describe('isDateInSelectableRange', () => {
  const min = new Date(2026, 5, 4)
  const max = new Date(2026, 5, 9)

  it('min 이전·max 이후는 false', () => {
    expect(isDateInSelectableRange(new Date(2026, 5, 3), min, max)).toBe(false)
    expect(isDateInSelectableRange(new Date(2026, 5, 10), min, max)).toBe(false)
  })

  it('min~max 포함 구간은 true', () => {
    expect(isDateInSelectableRange(new Date(2026, 5, 4), min, max)).toBe(true)
    expect(isDateInSelectableRange(new Date(2026, 5, 9), min, max)).toBe(true)
  })
})
