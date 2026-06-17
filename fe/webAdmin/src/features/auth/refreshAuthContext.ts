import { fetchUserContext } from '@/shared/lib/auth/fetchUserContext'

import { useAuthStore } from '@/entities/auth/store'
import { meQueryKey } from '@/entities/auth/useGetMe'
import { queryClient } from '@/shared/config/query-client'

/**
 * 로그인 완료·조직 선택·조직 전환 성공 직후 호출.
 * POST /session/getUserContext 결과로 React Query 캐시와 Zustand `user`·`currentClient`를 맞춘다.
 * (LoginStepResponseV1 stepData만으로는 orgnzName 등이 비어 있을 수 있고, useGetMe stale 캐시만으로는 UI가 갱신되지 않는 경우 방지)
 */
export const refreshAuthContextFromServer = async (): Promise<void> => {
  const ctx = await fetchUserContext()
  const epoch = useAuthStore.getState().authEpoch
  queryClient.setQueryData(meQueryKey(epoch), ctx)
  useAuthStore.getState().syncFromMe(ctx)
}
