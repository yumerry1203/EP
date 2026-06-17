import { useGroupDetail } from '@/entities/company/group/useGroupDetail'
import { useUpdateGroup } from '@/features/company/group/list/useUpdateGroup'
import { useIsServiceOperator } from '@/features/company/group/useIsServiceOperator'

/**
 * 조직 상세 페이지 통합 훅.
 *
 * ARCHITECTURE §규칙 11 — routes는 라우트 파라미터 파싱·가드·레이아웃 조합만 담당.
 * 데이터 조회·뮤테이션·파생 상태는 features에서 관리한다.
 */
export const useGroupDetailPage = (orgnzNo: number) => {
  const { data: group, isLoading } = useGroupDetail(orgnzNo)
  const updateGroupMutation = useUpdateGroup()
  const isServiceOperatorAccount = useIsServiceOperator()

  return {
    group,
    isLoading,
    updateGroupMutation,
    isServiceOperatorAccount,
  }
}
