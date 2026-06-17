import type { UserRoleCode } from '@repo/api/auth'
import type { MemberListRequest, MembershipStatus } from '@repo/api/member'
import { useCodeList } from '@repo/common-code'
import { useCallback, useMemo, useState } from 'react'

import { buildUserCodeSearchParam } from '@/features/company/group/memberList.utils'
import { useListPagination } from '@/shared/hooks/useListPagination'

/**
 * 구성원 목록 필터 + 페이지네이션 상태 훅
 * - 역할 필터: 공통코드 ROLE codeId 목록과 동기화
 * - 상태 필터: 공통코드 MEMBERSHIP_STATUS codeId 목록과 동기화
 */
export const useMemberListFilters = () => {
  const { list: roleList } = useCodeList('ROLE', true)
  const roleOnlyValues = useMemo(() => roleList.map((x) => x.value), [roleList])

  const { list: statusList } = useCodeList('MEMBERSHIP_STATUS')
  const statusOnlyValues = useMemo(() => statusList.map((x) => x.value), [statusList])

  const [selectedRoles, setSelectedRoles] = useState<string[]>([])
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([])
  const { pageNum, pageSize, handlePageChange, handlePageSizeChange, resetPage } =
    useListPagination()
  const [searchCriterion, setSearchCriterion] = useState<string>('userName')
  const [keywordInput, setKeywordInput] = useState('')
  const [keywordApplied, setKeywordApplied] = useState('')
  const [searchSeq, setSearchSeq] = useState(0)

  const handleRoleChange = useCallback(
    (v: string[]) => {
      setSelectedRoles((prev) => {
        const prevHasAll = prev.includes('전체')
        const vHasAll = v.includes('전체')
        const vRoleCount = v.filter((x) => roleOnlyValues.includes(x)).length
        if (vHasAll && !prevHasAll) return ['전체', ...roleOnlyValues]
        if (!vHasAll && prevHasAll) return []
        if (vHasAll && vRoleCount < roleOnlyValues.length) return v.filter((x) => x !== '전체')
        if (!vHasAll && vRoleCount === roleOnlyValues.length) return ['전체', ...roleOnlyValues]
        return v
      })
      resetPage()
    },
    [roleOnlyValues, resetPage]
  )

  const handleStatusFilterChange = useCallback(
    (v: string[]) => {
      setSelectedStatuses((prev) => {
        const prevHasAll = prev.includes('전체')
        const vHasAll = v.includes('전체')
        const vStatusCount = v.filter((x) => statusOnlyValues.includes(x)).length
        if (vHasAll && !prevHasAll) return ['전체', ...statusOnlyValues]
        if (!vHasAll && prevHasAll) return []
        if (vHasAll && vStatusCount < statusOnlyValues.length)
          return v.filter((x) => x !== '전체')
        if (!vHasAll && vStatusCount === statusOnlyValues.length)
          return ['전체', ...statusOnlyValues]
        return v
      })
      resetPage()
    },
    [statusOnlyValues, resetPage]
  )

  const handleKeywordChange = useCallback(
    (v: string) => {
      setKeywordInput(v)
      if (!v.trim()) {
        setKeywordApplied('')
        resetPage()
      }
    },
    [resetPage]
  )

  const handleSearchSubmit = useCallback(() => {
    setKeywordApplied(keywordInput)
    setSearchSeq((n) => n + 1)
    resetPage()
  }, [keywordInput, resetPage])

  const orgnzRoleFilter = useMemo(
    () => selectedRoles.filter((v) => v !== '전체') as UserRoleCode[],
    [selectedRoles]
  )

  const joinStatusFilter = useMemo(
    () => selectedStatuses.filter((v) => v !== '전체') as MembershipStatus[],
    [selectedStatuses]
  )

  // 검색값은 top-level이 아니라 searchList로 전송 (server-docs getUserList 정본 경로).
  // USER_NAME/EMAIL = 해시 equals(E only, LIKE 미지원). USER_CODE = server-docs상 유일하게 LIKE 지원 →
  // 부분검색(L). buildUserCodeSearchParam으로 'S0…' 정규화 후 전송.
  const searchParams = useMemo(
    (): Pick<MemberListRequest, 'searchList'> => {
      const kw = keywordApplied.trim()
      if (!kw) return {}
      switch (searchCriterion) {
        case 'email':
          return { searchList: [{ searchKey: 'EMAIL', searchValue: kw, searchType: 'E' }] }
        case 'userCode':
          return {
            searchList: [
              { searchKey: 'USER_CODE', searchValue: buildUserCodeSearchParam(kw), searchType: 'L' },
            ],
          }
        default:
          return { searchList: [{ searchKey: 'USER_NAME', searchValue: kw, searchType: 'E' }] }
      }
    },
    [searchCriterion, keywordApplied]
  )

  return {
    selectedRoles,
    selectedStatuses,
    pageNum,
    pageSize,
    searchCriterion,
    keywordInput,
    orgnzRoleFilter,
    joinStatusFilter,
    searchParams,
    searchSeq,
    handleRoleChange,
    handleStatusFilterChange,
    setSearchCriterion,
    handleKeywordChange,
    handleSearchSubmit,
    handlePageSizeChange,
    handlePageChange,
  }
}
