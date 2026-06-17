import { getHrCodeList } from '@repo/api/hr-code'
import { useQuery } from '@tanstack/react-query'
export const HRCODE_QUERY_KEY_PREFIX = ['hrCode'] as const

/**
 * 직급·직책 통합 조회 훅 (entities - Read-only)
 * HrCodeManageList 등 직급·직책 관리 페이지 진입 시 1회 API로 둘 다 조회.
 *
 * effectiveClientNo: 조회 가능 여부/캐시 분리를 위한 기준 clientNo
 * requestClientNo: OWNER 선택 조회 시에만 서버 요청 바디로 전달
 */
export const useHrCodeLists = (
  effectiveClientNo: number | undefined,
  requestClientNo?: number
) => {
  return useQuery({
    queryKey: [...HRCODE_QUERY_KEY_PREFIX, 'lists', effectiveClientNo, requestClientNo],
    queryFn: () => getHrCodeList({ ...(requestClientNo != null && { targetClientNo: requestClientNo }) }),
    enabled: effectiveClientNo != null,
  })
}

