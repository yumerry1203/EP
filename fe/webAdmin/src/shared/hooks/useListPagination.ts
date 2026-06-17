import { useCallback, useState } from 'react'

import type { DataGridPageChangeEvent } from '@/shared/components/data-grid'
import { DEFAULT_PAGE_SIZE } from '@/shared/constants/pagination'

export interface UseListPaginationReturn {
  pageNum: number
  pageSize: number
  /** (pageNum-1)*pageSize 파생값 */
  skip: number
  handlePageChange: (event: DataGridPageChangeEvent) => void
  handlePageSizeChange: (value: string | number) => void
  resetPage: () => void
  /** 특정 페이지(1부터 시작)로 직접 이동 — 커스텀 Pagination 컴포넌트 연동용 */
  goToPage: (page: number) => void
}

/** 서버 페이지네이션 표준 훅. 상세: webAdmin/CLAUDE.md §새 feature 추가 체크리스트·webAdmin/docs/FRONTEND-DEVELOPMENT-GUIDE.md §7.3 */
export const useListPagination = (): UseListPaginationReturn => {
  const [pageNum, setPageNum] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)

  const handlePageChange = useCallback(({ skip, take }: DataGridPageChangeEvent) => {
    setPageNum(Math.floor(skip / take) + 1)
  }, [])

  const handlePageSizeChange = useCallback((value: string | number) => {
    setPageSize(Number(value))
    setPageNum(1)
  }, [])

  const resetPage = useCallback(() => setPageNum(1), [])

  const goToPage = useCallback((page: number) => setPageNum(page), [])

  return {
    pageNum,
    pageSize,
    skip: (pageNum - 1) * pageSize,
    handlePageChange,
    handlePageSizeChange,
    resetPage,
    goToPage,
  }
}
