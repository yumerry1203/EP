/**
 * 구성원 초대 모달 폼 잔존 방지 회귀 테스트.
 * 취소/X로 닫은 뒤 재오픈 시 이전 입력값이 남지 않아야 한다(openInviteMemberModal 가 reset).
 */
import { act, renderHook, waitFor } from '@testing-library/react'

import { useMemberListModals } from './useMemberListModals'

describe('useMemberListModals — 초대 모달 폼 잔존 방지', () => {
  it('openInviteMemberModal 은 이전 입력값을 reset 하고 모달을 연다', () => {
    const { result } = renderHook(() => useMemberListModals())

    // 사용자가 입력하다 닫았다고 가정 — 폼에 값이 남아있는 상태
    act(() => {
      result.current.inviteForm.setValue('userName', '홍길동')
      result.current.inviteForm.setValue('email', 'a@b.com')
    })
    expect(result.current.inviteForm.getValues('userName')).toBe('홍길동')

    // 재오픈 → 이전 값이 reset 되어야 함
    act(() => {
      result.current.openInviteMemberModal()
    })

    expect(result.current.openModal).toBe('inviteMember')
    expect(result.current.inviteForm.getValues('userName')).toBe('')
    expect(result.current.inviteForm.getValues('email')).toBe('')
  })

  it('onInviteSuccess 후에도 폼이 비워지고 모달이 닫힌다', () => {
    const { result } = renderHook(() => useMemberListModals())

    act(() => {
      result.current.inviteForm.setValue('userName', '김철수')
      result.current.openInviteMemberModal()
    })
    act(() => {
      result.current.onInviteSuccess({ success: true })
    })

    expect(result.current.openModal).toBeNull()
    expect(result.current.inviteForm.getValues('userName')).toBe('')
  })
})

describe('useMemberListModals — handleClearSelectEvent', () => {
  const fillRequiredInviteFields = (
    inviteForm: ReturnType<typeof useMemberListModals>['inviteForm']
  ) => {
    inviteForm.setValue('email', 'test@example.com')
    inviteForm.setValue('userName', '홍길동')
    inviteForm.setValue('mobileNo', '01012345678')
    inviteForm.setValue('userRole', 'R')
    inviteForm.setValue('orgnzNo', '1')
    inviteForm.setValue('officePosition', '1')
    inviteForm.setValue('officeDuty', '1')
  }

  it('행사 선택 취소 시 eventNo·eventRole·eventNickname 등 의존 필드를 초기화하고 isValid를 갱신한다', async () => {
    const { result } = renderHook(() => useMemberListModals())

    act(() => {
      fillRequiredInviteFields(result.current.inviteForm)
      result.current.inviteForm.setValue('eventTitle', '테스트 행사')
      result.current.inviteForm.setValue('eventCode', 'EVT-001')
      result.current.inviteForm.setValue('eventNo', 123)
      result.current.inviteForm.setValue('eventNickname', '별명')
    })

    await act(async () => {
      await result.current.inviteForm.trigger()
    })
    await waitFor(() => {
      expect(result.current.inviteForm.formState.isValid).toBe(false)
    })

    await act(async () => {
      result.current.handleClearSelectEvent()
      await result.current.inviteForm.trigger()
    })

    const values = result.current.inviteForm.getValues()
    expect(values.eventTitle).toBe('')
    expect(values.eventCode).toBe('')
    expect(values.eventNo).toBeUndefined()
    expect(values.eventRole).toBe('')
    expect(values.eventNickname).toBe('')

    await waitFor(() => {
      expect(result.current.inviteForm.formState.isValid).toBe(true)
    })
  })
})
