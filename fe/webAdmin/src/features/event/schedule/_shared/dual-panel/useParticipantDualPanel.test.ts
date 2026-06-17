import { act, renderHook } from '@testing-library/react'

import { useParticipantDualPanel } from '@/features/event/schedule/_shared/dual-panel/useParticipantDualPanel'
import type { ParticipantInfo } from '@/features/event/schedule/types'

const candidate: ParticipantInfo = {
  userClientNo: 1,
  userCode: 'U0000001',
  nickname: '후보A',
  orgnzName: '팀1',
}
const candidateB: ParticipantInfo = {
  userClientNo: 2,
  userCode: 'U0000002',
  nickname: '후보B',
  orgnzName: '팀2',
}

describe('useParticipantDualPanel', () => {
  it('userCode 키로 좌측 선택 → 이동 시 우측에 추가하고 선택을 해제한다', () => {
    const { result } = renderHook(() =>
      useParticipantDualPanel({
        allParticipants: [candidate],
        initialScheduleParticipants: [],
        trackAvailable: true,
      })
    )

    act(() => {
      result.current.handleAllSelectionChange({
        selectedRows: [candidate],
      } as never)
    })

    act(() => {
      result.current.handleMoveToSchedule()
    })

    expect(result.current.scheduleParticipants.map((p) => p.userCode)).toEqual(['U0000001'])
    expect(result.current.allSelectedIds.size).toBe(0)
    // 좌측 행은 유지(제거 안 함) — 대신 registeredKeys 로 체크박스 disabled 처리
    expect(result.current.filteredAllParticipants.map((p) => p.userCode)).toEqual(['U0000001'])
    expect([...result.current.registeredKeys]).toEqual(['U0000001'])
  })

  it('trackAvailable=true: 이동해도 좌측 행은 유지하고 registeredKeys 로 표시, 우측 삭제 시 registeredKeys 에서 빠진다', () => {
    const { result } = renderHook(() =>
      useParticipantDualPanel({
        allParticipants: [candidate, candidateB],
        initialScheduleParticipants: [],
        trackAvailable: true,
      })
    )

    // candidate 를 우측으로 이동 → 좌측은 그대로, registeredKeys 에만 추가
    act(() => {
      result.current.handleAllSelectionChange({ selectedRows: [candidate] } as never)
    })
    act(() => {
      result.current.handleMoveToSchedule()
    })
    expect(result.current.filteredAllParticipants.map((p) => p.userCode).sort()).toEqual([
      'U0000001',
      'U0000002',
    ])
    expect([...result.current.registeredKeys]).toEqual(['U0000001'])

    // 우측에서 candidate 선택 삭제 → registeredKeys 에서 빠짐 (좌측은 계속 유지)
    act(() => {
      result.current.handleScheduleSelectionChange({ selectedRows: [candidate] } as never)
    })
    act(() => {
      result.current.handleDeleteSelected()
    })
    expect(result.current.scheduleParticipants.map((p) => p.userCode)).toEqual([])
    expect(result.current.scheduleSelectedIds.size).toBe(0)
    expect([...result.current.registeredKeys]).toEqual([])
    expect(result.current.filteredAllParticipants.map((p) => p.userCode).sort()).toEqual([
      'U0000001',
      'U0000002',
    ])
  })

  it('trackAvailable=false: 이동/삭제가 좌측(allParticipants 직접)을 바꾸지 않는다', () => {
    const { result } = renderHook(() =>
      useParticipantDualPanel({
        allParticipants: [candidate, candidateB],
        initialScheduleParticipants: [candidate],
        trackAvailable: false,
      })
    )

    // 좌측 = allParticipants 직접 (등록 참가자도 제외하지 않음)
    expect(result.current.filteredAllParticipants.map((p) => p.userCode).sort()).toEqual([
      'U0000001',
      'U0000002',
    ])
    expect(result.current.scheduleParticipants.map((p) => p.userCode)).toEqual(['U0000001'])

    // candidateB 이동 → 우측만 증가, 좌측 불변
    act(() => {
      result.current.handleAllSelectionChange({ selectedRows: [candidateB] } as never)
    })
    act(() => {
      result.current.handleMoveToSchedule()
    })
    expect(result.current.scheduleParticipants.map((p) => p.userCode).sort()).toEqual([
      'U0000001',
      'U0000002',
    ])
    expect(result.current.filteredAllParticipants.map((p) => p.userCode).sort()).toEqual([
      'U0000001',
      'U0000002',
    ])
  })

  it('전체 선택(헤더)은 이미 등록된(registeredKeys) 행을 제외한다 — selectedKeys ↔ 그리드 진동 무한루프 방지', () => {
    const { result } = renderHook(() =>
      useParticipantDualPanel({
        allParticipants: [candidate, candidateB],
        initialScheduleParticipants: [candidate],
        trackAvailable: true,
      })
    )

    // candidate(U0000001) 는 우측에 이미 등록 → 좌측 체크박스 disabled
    expect([...result.current.registeredKeys]).toEqual(['U0000001'])

    act(() => {
      result.current.handleAllHeaderSelectionChange({ checked: true } as never)
    })

    // 등록 행을 제외한 선택 가능 행만 선택돼야 한다. 등록 행까지 넣으면 부모 selectedKeys 와
    // 그리드 내부 rowSelection(등록 행 제외) 이 끝없이 진동 → Maximum update depth exceeded.
    expect([...result.current.allSelectedIds]).toEqual(['U0000002'])
  })

  it('동일 userCode 중복 이동 시 우측에 중복 추가되지 않는다 (existingCodes 가드)', () => {
    const { result } = renderHook(() =>
      useParticipantDualPanel({
        allParticipants: [candidate],
        initialScheduleParticipants: [candidate],
        trackAvailable: true,
      })
    )

    // 이미 우측에 있는 candidate 를 좌측에서 다시 선택·이동
    act(() => {
      result.current.handleAllSelectionChange({ selectedRows: [candidate] } as never)
    })
    act(() => {
      result.current.handleMoveToSchedule()
    })

    expect(result.current.scheduleParticipants.map((p) => p.userCode)).toEqual(['U0000001'])
  })
})
