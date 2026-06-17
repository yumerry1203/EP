import {
  getRepresentativeDelegationCandidateList,
  type RepresentativeDelegationCandidate,
} from '@repo/api/user-manage'
import { useQuery } from '@tanstack/react-query'

import { useAuthStore } from '@/entities/auth/store'
import { groupKeys } from '@/features/company/group/queryKeys'

export interface UseDelegatePermissionSearchOptions {
  /** OWNER(O) cross-client 조회 시 orgnzClientNo. 미지정 시 currentClient.clientNo */
  clientNo?: number
  /** 팝업 오픈 시에만 조회 */
  enabled?: boolean
}

/**
 * 대표권한위임 후보 목록 조회
 * server-docs: getRepresentativeDelegationCandidateList — clientNo 필수, searchList 없음.
 * 팝업 진입 시 전체 후보를 1회 조회하고 DataGrid(라디오 단일 선택)로 노출한다.
 * (마스킹된 동명이인을 구성원 코드·조직·직급/직책으로 구별)
 */
export const useDelegatePermissionSearch = ({
  clientNo,
  enabled = false,
}: UseDelegatePermissionSearchOptions) => {
  const authClientNo = useAuthStore((s) => s.currentClient?.clientNo)
  const effectiveClientNo = clientNo ?? authClientNo

  const { data: candidates = [], isFetching } = useQuery({
    queryKey: groupKeys.representativeDelegationCandidates(effectiveClientNo),
    queryFn: () => {
      if (effectiveClientNo == null) {
        return Promise.reject(new Error('회사가 선택되지 않았습니다.'))
      }
      return getRepresentativeDelegationCandidateList({
        clientNo: effectiveClientNo,
        pageNum: 0,
        pageSize: 0,
      })
    },
    select: (res): RepresentativeDelegationCandidate[] => res.list,
    enabled: enabled && effectiveClientNo != null,
    meta: { silent: true },
  })

  return { candidates, isLoading: isFetching }
}
