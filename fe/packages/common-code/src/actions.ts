/**
 * 공통코드 비동기 액션
 *
 * store 는 순수 상태 컨테이너이므로 API 호출 로직은 여기서 담당.
 * Zustand 정적 메서드(setState/getState)를 사용해 React 외부에서도 호출 가능
 * (Provider, WebSocket 핸들러 등).
 *
 * 서버 API: POST /commonCode/getCommonCodeGroupedList (JWT — clientNo 서버 자동 추출, Redis 캐시)
 */
import { getCommonCodeGroupedList, refresh as refreshCommonCodeCacheApi } from '@repo/api/common-code'

import { useCommonCodeStore } from './store'

/** 전체 공통코드 조회 (앱 로드 · 조직 전환 시) */
export const fetchCommonCodes = async (): Promise<void> => {
  useCommonCodeStore.setState({ isLoading: true, error: null })
  try {
    const data = await getCommonCodeGroupedList()
    useCommonCodeStore.setState({ data: data ?? {}, isLoading: false, error: null })
  } catch (err) {
    const message = err instanceof Error ? err.message : '공통코드 조회 실패'
    useCommonCodeStore.setState({ isLoading: false, error: message })
  }
}

/**
 * 캐시 수동 갱신 (OWNER/ADMIN 전용)
 * 갱신 후 fetchCommonCodes 로 store 재적재
 */
export const refreshAndReload = async (clientNo?: number): Promise<void> => {
  await refreshCommonCodeCacheApi(clientNo)
  await fetchCommonCodes()
}

/** 전체 재조회 (조직 전환 시) — fetchCommonCodes 별칭 */
export const refresh = async (): Promise<void> => {
  await fetchCommonCodes()
}

/** 스토어 초기화 (로그아웃 시) */
export const resetCommonCodes = (): void => {
  useCommonCodeStore.getState().reset()
}
