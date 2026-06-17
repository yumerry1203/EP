import { type QueryClient, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { ORGNZ_DETAIL_QUERY_KEY } from '@/entities/company/orgnz/useOrgnzDetail'
import {
  ORGNZ_LIST_FLAT_QUERY_KEY,
  ORGNZ_OPTIONS_QUERY_KEY,
} from '@/entities/company/orgnz/useOrgnzList'
import { ORGNZ_MEMBERS_QUERY_KEY } from '@/entities/company/orgnz/useOrgnzMembers'
import { ORGNZ_TREE_QUERY_KEY } from '@/entities/company/orgnz/useOrgnzTree'

export const orgnzKeys = {
  tree: () => ORGNZ_TREE_QUERY_KEY,
  detail: () => ORGNZ_DETAIL_QUERY_KEY,
  members: () => ORGNZ_MEMBERS_QUERY_KEY,
  listFlat: () => ORGNZ_LIST_FLAT_QUERY_KEY,
  options: () => ORGNZ_OPTIONS_QUERY_KEY,
} as const

/** 조직 관리 화면 마운트 쿼리 일괄 무효화 (SD-2: SelectBox 옵션 캐시 2종 포함) */
export const invalidateOrgnzQueries = async (qc: QueryClient) => {
  await Promise.all([
    qc.invalidateQueries({ queryKey: ORGNZ_TREE_QUERY_KEY }),
    qc.invalidateQueries({ queryKey: ORGNZ_DETAIL_QUERY_KEY }),
    qc.invalidateQueries({ queryKey: ORGNZ_MEMBERS_QUERY_KEY }),
    qc.invalidateQueries({ queryKey: ORGNZ_LIST_FLAT_QUERY_KEY }),
    qc.invalidateQueries({ queryKey: ORGNZ_OPTIONS_QUERY_KEY }),
  ])
}

export const useInvalidateOrgnz = () => {
  const qc = useQueryClient()
  return useCallback(() => invalidateOrgnzQueries(qc), [qc])
}
