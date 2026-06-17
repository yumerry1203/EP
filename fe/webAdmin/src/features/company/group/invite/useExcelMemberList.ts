/**
 * 구성원 목록 엑셀 다운로드 훅
 */
import type { UserRoleCode } from '@repo/api/auth'
import type { MemberListRequest, MembershipStatus } from '@repo/api/member'
import { downloadExcelMemberList } from '@repo/api/user-file'

import { useExcelDownload } from '@/shared/hooks/useExcelDownload'

interface UseExcelMemberListParams {
  orgnzNo: number
  /** ORGNZ_ROLE 필터 codeId 목록 ('전체' 제외된 값) */
  orgnzRoleFilter: UserRoleCode[]
  /** MEMBERSHIP_STATUS 필터 codeId 목록 ('전체' 제외된 값) */
  joinStatusFilter: MembershipStatus[]
  /** 키워드 검색 파라미터 (useMemberListFilters의 searchParams — searchList) */
  searchParams: Pick<MemberListRequest, 'searchList'>
  /** OWNER(O) 전용 — 타 회사 구성원 조회 시 지정 (orgnzClientNo) */
  targetClientNo?: number
}

export const useExcelMemberList = ({
  orgnzNo,
  orgnzRoleFilter,
  joinStatusFilter,
  searchParams,
  targetClientNo,
}: UseExcelMemberListParams) => {
  const downloadMutation = useExcelDownload({
    mutationFn: () =>
      downloadExcelMemberList({
        orgnzNo,
        userRoleList: orgnzRoleFilter.length > 0 ? orgnzRoleFilter : undefined,
        membershipStatusList: joinStatusFilter.length > 0 ? joinStatusFilter : undefined,
        ...searchParams,
        ...(targetClientNo != null && { targetClientNo }),
      }),
    buildFilename: () => '구성원목록.xlsx',
  })

  return {
    /** 현재 필터·검색 조건 기준 구성원 목록을 xlsx로 다운로드한다 */
    handleExcelDownload: () => downloadMutation.mutate(undefined),
    /** 다운로드 진행 중 여부 (버튼 비활성화 용도) */
    isDownloadingExcel: downloadMutation.isPending,
  }
}
