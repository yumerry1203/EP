import { type QueryClient, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { COMPANY_MEMBER_DETAIL_QUERY_KEY } from '@/entities/company/group/useGetUserDetail'
import { GROUP_DETAIL_QUERY_KEY } from '@/entities/company/group/useGroupDetail'
import { GROUP_LIST_QUERY_KEY } from '@/entities/company/group/useGroupList'
import { COMPANY_MEMBER_LIST_QUERY_KEY } from '@/entities/company/group/useMemberList'

/** 대표관리자 위임 후보 목록 — `useDelegatePermissionSearch` */
export const REPRESENTATIVE_DELEGATION_CANDIDATES_QUERY_KEY = [
  'representativeDelegationCandidates',
] as const

export const groupKeys = {
  memberList: () => COMPANY_MEMBER_LIST_QUERY_KEY,
  memberDetail: (userClientNo: number | undefined) =>
    [...COMPANY_MEMBER_DETAIL_QUERY_KEY, userClientNo] as const,
  groupDetail: (orgnzNo: number) => [...GROUP_DETAIL_QUERY_KEY, orgnzNo] as const,
  groupList: () => GROUP_LIST_QUERY_KEY,
  representativeDelegationCandidates: (clientNo: number | undefined) =>
    [...REPRESENTATIVE_DELEGATION_CANDIDATES_QUERY_KEY, clientNo] as const,
} as const

/** 구성원 목록·조직(그룹) 목록·위임 후보 마운트 쿼리 일괄 무효화 */
export const invalidateGroupQueries = async (qc: QueryClient) => {
  await Promise.all([
    qc.invalidateQueries({ queryKey: COMPANY_MEMBER_LIST_QUERY_KEY }),
    qc.invalidateQueries({ queryKey: COMPANY_MEMBER_DETAIL_QUERY_KEY }),
    qc.invalidateQueries({ queryKey: GROUP_LIST_QUERY_KEY }),
    qc.invalidateQueries({ queryKey: REPRESENTATIVE_DELEGATION_CANDIDATES_QUERY_KEY }),
  ])
}

export const useInvalidateGroup = () => {
  const qc = useQueryClient()
  return useCallback(() => invalidateGroupQueries(qc), [qc])
}
