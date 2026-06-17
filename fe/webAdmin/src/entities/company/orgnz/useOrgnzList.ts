import { getOrgnzList } from '@repo/api/orgnz'
import { useQuery } from '@tanstack/react-query'

export const ORGNZ_LIST_FLAT_QUERY_KEY = ['orgnz', 'list-flat'] as const

/**
 * 조직 옵션 (SelectBox 용 — 초대·구성원 수정 등) queryKey prefix.
 * 실제 훅은 `features/company/group/invite/useOrgnzOptions.ts` (도메인 정책 포함).
 * 향후 다른 도메인에서 invalidate 필요 시 cross-feature import 회피 위해 entities 에 정의.
 */
export const ORGNZ_OPTIONS_QUERY_KEY = ['orgnz', 'options'] as const

/**
 * 조직 목록 (flat) 조회 — 셀렉트박스 옵션 등 UI 바인딩용
 * `getOrgnzList` → POST `/orgnz/manage/getOrgnzList` (`@repo/api/orgnz`)
 *
 * @param clientNo 대상 회사 PK. 전달 시 `targetClientNo`로 회사 스코핑(OWNER 미전달 시 전사 반환 방지).
 *   OWNER 외 권한은 서버가 토큰 회사로 강제하므로 보통 호출부에서 `undefined`를 넘긴다.
 *   queryKey에 포함해 회사/행사 전환 시 캐시를 격리한다.
 *   pageSize는 미전달 — 서버가 회사 단위 전체 조직을 반환한다.
 */
export const useOrgnzList = (enabled = true, clientNo?: number) =>
  useQuery({
    queryKey: [...ORGNZ_LIST_FLAT_QUERY_KEY, clientNo ?? null] as const,
    queryFn: () => getOrgnzList(clientNo != null ? { targetClientNo: clientNo } : {}),
    enabled,
  })
