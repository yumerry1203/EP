import { useOrgnzTree } from '@/entities/company/orgnz/useOrgnzTree'
import { useEventScopedClientNo } from '@/features/event/useEventScopedClientNo'

import { useMemberPageState } from './useMemberPageState'

/**
 * 구성원 관리 페이지 통합 훅 (ARCHITECTURE §규칙 11).
 *
 * orgnzTreeData: 선택된 행사의 주관 회사로 스코핑한 조직 트리(`useEventScopedClientNo`).
 * OWNER만 cross-client로 행사 회사 트리를 받고, 그 외 권한은 서버가 토큰 회사로 강제한다.
 */
export const useMemberManagePage = (eventCode: string | undefined) => {
  const clientNo = useEventScopedClientNo()
  const { treeData: orgnzTreeData } = useOrgnzTree(clientNo)

  return {
    ...useMemberPageState(eventCode),
    orgnzTreeData,
  }
}
