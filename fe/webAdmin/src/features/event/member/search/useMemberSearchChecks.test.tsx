import { act, renderHook } from '@testing-library/react'

import { useMemberSearchChecks } from './useMemberSearchChecks'

const ROLES = ['O', 'P']

describe('useMemberSearchChecks - 참가 상태', () => {
  it('"전체" 체크 시 모든 상태가 선택되고, 해제 시 비워진다', () => {
    const { result } = renderHook(() => useMemberSearchChecks(ROLES))

    act(() => result.current.handleStatusChange('all', true))
    expect(result.current.checkedStatus).toEqual(['all', 'W', 'P', 'NP'])

    act(() => result.current.handleStatusChange('all', false))
    expect(result.current.checkedStatus).toEqual([])
  })

  it('개별 3개를 모두 선택하면 "전체"가 자동 포함된다', () => {
    const { result } = renderHook(() => useMemberSearchChecks(ROLES))

    act(() => result.current.handleStatusChange('W', true))
    act(() => result.current.handleStatusChange('P', true))
    expect(result.current.checkedStatus).not.toContain('all')

    act(() => result.current.handleStatusChange('NP', true))
    expect(result.current.checkedStatus).toEqual(['all', 'W', 'P', 'NP'])
  })

  it('"전체" 상태에서 개별 하나를 해제하면 "전체"도 함께 빠진다', () => {
    const { result } = renderHook(() => useMemberSearchChecks(ROLES))

    act(() => result.current.handleStatusChange('all', true))
    act(() => result.current.handleStatusChange('P', false))

    expect(result.current.checkedStatus).not.toContain('all')
    expect(result.current.checkedStatus).not.toContain('P')
    expect(result.current.checkedStatus).toEqual(expect.arrayContaining(['W', 'NP']))
  })
})

describe('useMemberSearchChecks - 행사 권한', () => {
  it('"전체" 체크 시 전체+모든 role, 해제 시 비워진다', () => {
    const { result } = renderHook(() => useMemberSearchChecks(ROLES))

    act(() => result.current.handleAuthChange('all', true))
    expect(result.current.checkedAuth).toEqual(['all', 'O', 'P'])

    act(() => result.current.handleAuthChange('all', false))
    expect(result.current.checkedAuth).toEqual([])
  })

  it('개별 role 을 모두 선택하면 "전체"가 자동 포함된다', () => {
    const { result } = renderHook(() => useMemberSearchChecks(ROLES))

    act(() => result.current.handleAuthChange('O', true))
    expect(result.current.checkedAuth).not.toContain('all')

    act(() => result.current.handleAuthChange('P', true))
    expect(result.current.checkedAuth).toEqual(['all', 'O', 'P'])
  })

  it('role 목록이 비어있으면 변경을 무시한다', () => {
    const { result } = renderHook(() => useMemberSearchChecks([]))

    act(() => result.current.handleAuthChange('O', true))
    expect(result.current.checkedAuth).toEqual([])
  })

  it('eventRoleCodeIds 변경 시 무효 권한 키를 정리한다', () => {
    const { result, rerender } = renderHook(({ roles }) => useMemberSearchChecks(roles), {
      initialProps: { roles: ['O', 'P'] },
    })

    act(() => result.current.handleAuthChange('all', true))
    expect(result.current.checkedAuth).toEqual(['all', 'O', 'P'])

    rerender({ roles: ['O'] })
    expect(result.current.checkedAuth).toEqual(['all', 'O'])
  })
})

describe('useMemberSearchChecks - reset', () => {
  it('상태·권한 선택을 모두 비운다', () => {
    const { result } = renderHook(() => useMemberSearchChecks(ROLES))

    act(() => result.current.handleStatusChange('all', true))
    act(() => result.current.handleAuthChange('all', true))

    act(() => result.current.reset())
    expect(result.current.checkedStatus).toEqual([])
    expect(result.current.checkedAuth).toEqual([])
  })
})
