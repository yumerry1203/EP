import { decideBulkChangeDecision } from './bulkChangeDecision'

describe('decideBulkChangeDecision', () => {
  it('선택/변경이 0이면 none', () => {
    expect(decideBulkChangeDecision(0, 0)).toBe('none')
    expect(decideBulkChangeDecision(3, 0)).toBe('none')
    expect(decideBulkChangeDecision(0, 2)).toBe('none')
  })

  it('선택 1명, 변경 1명은 direct', () => {
    expect(decideBulkChangeDecision(1, 1)).toBe('direct')
  })

  it('선택 전원이 변경 대상이면 direct', () => {
    expect(decideBulkChangeDecision(2, 2)).toBe('direct')
    expect(decideBulkChangeDecision(5, 5)).toBe('direct')
  })

  it('선택 일부만 변경 대상이면 confirm', () => {
    expect(decideBulkChangeDecision(2, 1)).toBe('confirm')
    expect(decideBulkChangeDecision(5, 2)).toBe('confirm')
    expect(decideBulkChangeDecision(5, 4)).toBe('confirm')
  })

  it('changedCount가 selectedCount보다 커도 direct로 처리', () => {
    expect(decideBulkChangeDecision(2, 3)).toBe('direct')
  })
})
