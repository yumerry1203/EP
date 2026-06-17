import { getOrgnzTree } from '@repo/api/orgnz'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

import { type TreeDataItem } from '@/shared/components/tree-list'

import { extractMemberCountMap, mapOrgnzTreeToTreeData } from './orgnzMappers'
export const ORGNZ_TREE_QUERY_KEY = ['orgnz', 'tree'] as const

/**
 * @param requestClientNo — OWNER(선택 조회)일 때에만 body에 `targetClientNo`로 전달. 그 외 역할은 JWT 기준(미전달).
 */
export const useOrgnzTree = (requestClientNo?: number) => {
  const query = useQuery({
    queryKey: [...ORGNZ_TREE_QUERY_KEY, requestClientNo],
    queryFn: () =>
      getOrgnzTree(requestClientNo != null ? { targetClientNo: requestClientNo } : {}),
  })

  const treeData: TreeDataItem[] = useMemo(
    () => mapOrgnzTreeToTreeData(query.data?.list ?? []),
    [query.data]
  )
  const countMap = useMemo(
    () => extractMemberCountMap(query.data?.list ?? []),
    [query.data]
  )

  return {
    ...query,
    treeData,
    countMap,
    rawTree: query.data?.list ?? [],
  }
}
