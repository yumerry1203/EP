import type { MyInfoClientItem } from '@repo/api/mypage'
import { useCodeList } from '@repo/common-code'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

import { getRoleBadgeVariant } from '@/entities/user/roleBadge'
import { myInfoQueryOptions } from '@/features/myinfo/queryOptions'

import type { Organization, OrganizationForChange } from '../types'

/**
 * `affiliationName` ("회사 > 조직1 > 조직2") 에서 회사명 부분만 추출.
 * 구분자 ` > ` (공백 양옆) 우선, 없으면 `>` 그대로.
 */
const extractClientName = (affiliationName: string): string => {
  const sep = affiliationName.includes(' > ') ? ' > ' : '>'
  const parts = affiliationName.split(sep)
  return parts[0]?.trim() ?? affiliationName
}

const mapClientToOrgForChange = (
  c: MyInfoClientItem,
  roleLabelMap: Record<string, string>,
): OrganizationForChange => ({
  id: String(c.clientNo),
  organizationName: extractClientName(c.affiliationName),
  departmentName: c.orgnzName ?? '-',
  role: roleLabelMap[c.userRole] ?? '',
  roleVariant: getRoleBadgeVariant(c.userRole),
  isCurrentOrganization: c.currentClient,
})

const mapClientToOrg = (
  c: MyInfoClientItem,
  roleLabelMap: Record<string, string>,
): Organization => ({
  id: String(c.clientNo),
  organizationName: extractClientName(c.affiliationName),
  departmentName: c.orgnzName ?? '-',
  role: roleLabelMap[c.userRole] ?? '',
  roleVariant: getRoleBadgeVariant(c.userRole),
  // 서버 판정 우선: 현재 선택 회사·진행 행사 참가·대표관리자 등을 종합한 결과를
  // leaveRequestAvailable=false 로 내려준다. 클라이언트 측 추가 로직 불필요.
  isWithdrawalDisabled: !c.leaveRequestAvailable,
})

/**
 * 조직 변경용 목록 조회 쿼리
 * api: POST /app/v1/mypage/getMyInfo
 * - affiliationName 첫 토큰을 회사명, orgnzName 을 조직명으로 표시
 * - role 은 공통코드 `ROLE` codeId → codeName 매핑
 *
 * `roleLabelMap` 은 useCodeList 로딩 완료 시 참조가 바뀌므로 useQuery select 안에서
 * 클로저로 캡처하지 않고 fetched data 를 useMemo 로 변환해 stale 매핑을 방지한다.
 */
export const useOrgListForChange = () => {
  const { map: roleLabelMap } = useCodeList('ROLE')
  const query = useQuery(myInfoQueryOptions)
  const data = useMemo<OrganizationForChange[] | undefined>(
    () => query.data?.clientList.map((c) => mapClientToOrgForChange(c, roleLabelMap)),
    [query.data, roleLabelMap],
  )
  return { ...query, data }
}

/**
 * 조직 탈퇴용 목록 조회 쿼리
 * api: POST /app/v1/mypage/getMyInfo
 * - isWithdrawalDisabled 는 서버 `leaveRequestAvailable` 의 부정으로 결정
 */
export const useOrgListForWithdrawal = () => {
  const { map: roleLabelMap } = useCodeList('ROLE')
  const query = useQuery(myInfoQueryOptions)
  const data = useMemo<Organization[] | undefined>(
    () => query.data?.clientList.map((c) => mapClientToOrg(c, roleLabelMap)),
    [query.data, roleLabelMap],
  )
  return { ...query, data }
}

/**
 * 특정 조직 상세 조회 (탈퇴 확인 페이지용)
 */
export const useOrgDetail = (orgId: string | undefined) => {
  const { map: roleLabelMap } = useCodeList('ROLE')
  const query = useQuery({ ...myInfoQueryOptions, enabled: !!orgId })
  const data = useMemo<Organization | null | undefined>(() => {
    if (!orgId) return null
    if (!query.data) return undefined
    const found = query.data.clientList.find((c) => String(c.clientNo) === orgId)
    if (!found) return null
    return mapClientToOrg(found, roleLabelMap)
  }, [query.data, orgId, roleLabelMap])
  return { ...query, data }
}
