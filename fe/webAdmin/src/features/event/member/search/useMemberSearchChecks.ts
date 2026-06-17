import { useCallback, useEffect, useState } from 'react'

import {
  MEMBER_SEARCH_AUTH_ALL,
  type MemberSearchStatusKey,
  PARTICIPATION_STATUS_FILTER_CODES,
  type ParticipationStatusFilterCode,
} from '@/features/event/member/memberListSearch'

/**
 * 구성원 검색 폼의 체크박스 상태머신 (참가 상태 · 행사 권한)
 *
 * - "전체" 항목과 개별 항목의 상호 동기화(개별 전부 선택 시 전체 on, 전체 해제 시 모두 off)를 캡슐화.
 * - `eventRoleCodeIds` 가 비거나 바뀌면 무효 권한 키를 정리한다.
 * - 행사 변경 시 폼 reset 과 함께 호출할 `reset()` 제공.
 */
export const useMemberSearchChecks = (eventRoleCodeIds: string[]) => {
  const [checkedStatus, setCheckedStatus] = useState<MemberSearchStatusKey[]>([])
  const [checkedAuth, setCheckedAuth] = useState<string[]>([])

  // eventRole 공통코드가 늦게 적재되거나 바뀌면 무효 권한 키 제거
  useEffect(() => {
    if (eventRoleCodeIds.length === 0) return
    const valid = new Set<string>([MEMBER_SEARCH_AUTH_ALL, ...eventRoleCodeIds])
    setCheckedAuth((prev) => {
      const next = prev.filter((k) => valid.has(k))
      return next.length === prev.length ? prev : next
    })
  }, [eventRoleCodeIds])

  // 참가 상태 체크박스
  const handleStatusChange = (key: MemberSearchStatusKey, checked: boolean) => {
    let next: MemberSearchStatusKey[] = []
    if (key === 'all') {
      next = checked ? ['all', ...PARTICIPATION_STATUS_FILTER_CODES] : []
    } else {
      if (checked) {
        next = [...checkedStatus.filter((v) => v !== 'all'), key as ParticipationStatusFilterCode]
      } else {
        next = checkedStatus.filter((v) => v !== key && v !== 'all')
      }
      const allSelected = PARTICIPATION_STATUS_FILTER_CODES.every((s) => next.includes(s))
      if (allSelected) {
        next = ['all', ...PARTICIPATION_STATUS_FILTER_CODES]
      }
    }
    setCheckedStatus(next)
  }

  // 행사 권한 체크박스 — EVENT_ROLE 공통코드 codeId + UI 전용 "전체"(필터 없음)
  const handleAuthChange = (key: string, checked: boolean) => {
    const roles = eventRoleCodeIds
    if (roles.length === 0) return
    if (key === MEMBER_SEARCH_AUTH_ALL) {
      setCheckedAuth(checked ? [MEMBER_SEARCH_AUTH_ALL, ...roles] : [])
      return
    }
    if (checked) {
      let next = [...checkedAuth.filter((v) => v !== MEMBER_SEARCH_AUTH_ALL), key]
      const allSelected = roles.every((id) => next.includes(id))
      if (allSelected) {
        next = [MEMBER_SEARCH_AUTH_ALL, ...roles]
      }
      setCheckedAuth(next)
    } else {
      setCheckedAuth(checkedAuth.filter((v) => v !== key && v !== MEMBER_SEARCH_AUTH_ALL))
    }
  }

  const reset = useCallback(() => {
    setCheckedStatus([])
    setCheckedAuth([])
  }, [])

  return { checkedStatus, checkedAuth, handleStatusChange, handleAuthChange, reset }
}
