import { getOrgnzList } from '@repo/api/orgnz'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

import { ORGNZ_OPTIONS_QUERY_KEY } from '@/entities/company/orgnz/useOrgnzList'

/** 초대·구성원 수정 등 SelectBox용 — 한 번에 불러올 조직 수 (목록 API 페이징) */
const ORGNZ_OPTIONS_PAGE = { pageNum: 1, pageSize: 500 } as const

type UseOrgnzOptionsParams = {
  /** false면 쿼리 비활성(예: 초대·수정 팝업이 닫혀 있을 때 불필요한 getOrgnzList 방지) */
  enabled?: boolean
  /** 대상 회사 clientNo. 선택한 조직 소속 회사 옵션만 조회할 때 전달 (OWNER 외 권한은 서버에서 무시) */
  targetClientNo?: number
}

/** 소속 조직 옵션 — `getOrgnzList` 기반 (공통코드 ORGNZ는 서버에 없음) */
export const useOrgnzOptions = (params: UseOrgnzOptionsParams = {}) => {
  const { enabled = true, targetClientNo } = params
  const { data, isPending, isFetching } = useQuery({
    /** targetClientNo 변경 시 회사별 조직 옵션 캐시 격리 */
    queryKey: [...ORGNZ_OPTIONS_QUERY_KEY, ORGNZ_OPTIONS_PAGE, targetClientNo],
    queryFn: () =>
      getOrgnzList(
        targetClientNo != null
          ? { ...ORGNZ_OPTIONS_PAGE, targetClientNo }
          : ORGNZ_OPTIONS_PAGE
      ),
    enabled,
  })

  const options = useMemo(
    () =>
      (data?.list ?? []).map((o) => ({
        value: String(o.orgnzNo),
        label: o.orgnzName,
      })),
    [data?.list]
  )

  return { options, isLoading: isPending || isFetching }
}
