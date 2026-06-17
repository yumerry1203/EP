import { useCallback } from 'react'

import type { DataGridPageChangeEvent } from '@/shared/components/data-grid'
import { DEFAULT_PAGE_SIZE } from '@/shared/constants/pagination'

/**
 * 외부 params 상태(pageNum·pageSize 내장)와 DataGrid 서버 페이지네이션을 연결하는 얇은 훅.
 *
 * - `useListPagination`은 자체 pageNum·pageSize를 관리 (리스트 페이지 전용).
 * - 이 훅은 검색 params 객체 외부 setState를 받아
 *   DataGrid에 필요한 `gridSkip`·`onGridPageChange`만 파생한다.
 */
export const useGridPageProps = <P extends { pageNum?: number; pageSize?: number }>(
  params: P,
  setParams: React.Dispatch<React.SetStateAction<P>>,
) => {
  const gridSkip =
    ((params.pageNum ?? 1) - 1) * (params.pageSize ?? DEFAULT_PAGE_SIZE)

  const onGridPageChange = useCallback(
    (e: DataGridPageChangeEvent) => {
      setParams((prev) => ({
        ...prev,
        pageNum: Math.floor(e.skip / e.take) + 1,
        pageSize: e.take,
      }))
    },
    [setParams],
  )

  return { gridSkip, onGridPageChange }
}
