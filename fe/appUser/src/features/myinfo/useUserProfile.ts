import { useCodeList } from '@repo/common-code'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

import { userContextQueryOptions } from '@/entities/user/queryOptions'
import { getRoleBadgeVariant } from '@/entities/user/roleBadge'
import { eventSummaryQueryOptions, myInfoQueryOptions } from '@/features/myinfo/queryOptions'
import { useRefetchOnRefocus } from '@/shared/hooks/useRefetchOnRefocus'

import type { MyInfo, ProfileInfo } from './types'

/**
 * 내 정보(홈 요약) 조회
 */
export const useMyInfo = () => {
  const { map: roleLabelMap } = useCodeList('ROLE')
  const contextQuery = useQuery(userContextQueryOptions)
  const summaryQuery = useQuery(eventSummaryQueryOptions)

  /**
   * 내정보 Bottom Tab 재진입 시 user context + 행사 카운트 refetch.
   * 첫 포커스는 useQuery 초기 fetch 와 중복 방지로 스킵.
   */
  useRefetchOnRefocus([contextQuery.refetch, summaryQuery.refetch])

  const ctx = contextQuery.data
  const summaryList = summaryQuery.data?.list
  const isLoading = contextQuery.isLoading || summaryQuery.isLoading
  const isError = contextQuery.isError || summaryQuery.isError

  const data = useMemo<MyInfo | undefined>(() => {
    if (!ctx || !summaryList) return undefined
    const currentSummary = summaryList?.find(
      (c) => c.clientNo === ctx.currentClient.clientNo,
    )
    return {
      userName: ctx.currentUser.userName,
      userEmail: ctx.currentUser.email,
      organizationName: ctx.currentClient.clientName,
      organizationRole: roleLabelMap[ctx.currentUser.userRole] ?? '',
      organizationRoleVariant: getRoleBadgeVariant(ctx.currentUser.userRole),
      eventInvited: currentSummary?.invitedEventCount ?? 0,
      eventParticipated: currentSummary?.participatedEventCount ?? 0,
      eventAbsent: currentSummary?.notParticipatedEventCount ?? 0,
    }
  }, [ctx, summaryList, roleLabelMap])

  return {
    data,
    isLoading,
    isError,
  }
}

/**
 * 프로필 상세 조회 쿼리
 * - 기본 정보: POST /app/v1/session/getUserContext
 * - 휴대전화·소속회사 목록: POST /app/v1/mypage/getMyInfo
 * - 조직(department): getMyInfo.clientList[currentClient=true].orgnzName
 * - 직급(position): 서버 응답 미발행 → 빈 값 유지 (백엔드 추가 시 보강)
 */
export const useUserProfile = () => {
  const { map: roleLabelMap } = useCodeList('ROLE')
  const contextQuery = useQuery(userContextQueryOptions)
  const myInfoQuery = useQuery(myInfoQueryOptions)

  const ctx = contextQuery.data
  const myInfo = myInfoQuery.data
  const currentClientItem = myInfo?.clientList.find((c) => c.currentClient)

  const data: ProfileInfo | undefined = ctx
    ? {
        name: ctx.currentUser.userName,
        email: ctx.currentUser.email,
        phone: myInfo?.mobileNo ?? '',
        genderCode: ctx.currentUser.gender ?? '',
        department: currentClientItem?.orgnzName ?? '',
        position: '', // 서버 응답 미발행 — 백엔드 추가 시 보강
        role: roleLabelMap[ctx.currentUser.userRole] ?? '',
      }
    : undefined

  return {
    data,
    isLoading: contextQuery.isLoading || myInfoQuery.isLoading,
    isError: contextQuery.isError || myInfoQuery.isError,
  }
}
