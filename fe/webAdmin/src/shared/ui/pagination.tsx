import { ChevronFirst, ChevronLast,ChevronLeft, ChevronRight } from 'lucide-react'
import * as React from 'react'

import { cn } from '@/shared/lib/utils'

import { Button } from './button'
export interface PaginationProps {
  /** 현재 페이지 (1부터 시작) */
  currentPage: number
  /** 전체 페이지 수 */
  totalPages: number
  /** 전체 데이터 개수 */
  totalCount: number
  /** 페이지당 아이템 수 */
  pageSize: number
  /** 페이지 변경 핸들러 */
  onPageChange: (page: number) => void
  /** 추가 className */
  className?: string
  /** 표시할 페이지 버튼 개수 */
  maxPageButtons?: number
}

/**
 * 페이지네이션 컴포넌트
 *
 * @example
 * ```tsx
 * <Pagination
 *   currentPage={1}
 *   totalPages={10}
 *   totalCount={100}
 *   pageSize={10}
 *   onPageChange={(page) => {
 *     // 페이지 변경 처리
 *   }}
 * />
 * ```
 */
export const Pagination = React.forwardRef<HTMLDivElement, PaginationProps>(({
  currentPage,
  totalPages,
  totalCount: _totalCount,  // API 일관성용 (표시는 totalPages 기반)
  pageSize: _pageSize,      // API 일관성용 (표시는 totalPages 기반)
  onPageChange,
  className = '',
  maxPageButtons = 9,
}, ref) => {
  if (totalPages === 0) return null

  const getPageNumbers = () => {
    const pages: number[] = []
    const blockIndex = Math.floor((currentPage - 1) / maxPageButtons)
    const startPage = blockIndex * maxPageButtons + 1
    const endPage = Math.min(totalPages, startPage + maxPageButtons - 1)

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i)
    }

    return pages
  }

  const pageNumbers = getPageNumbers()

  return (
    <div ref={ref} className={cn('flex items-center justify-center', className)}>
      <div className="flex items-center">
        {/* 첫 페이지 */}
        <Button
          onClick={() => onPageChange(1)}
          disabled={currentPage === 1}
          aria-label="첫 페이지"
          className="p-1"
        >
          <ChevronFirst className="h-4 w-4 text-gray-1" />
        </Button>

        {/* 이전 페이지 */}
        <Button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="이전 페이지"
          className="p-1"
        >
          <ChevronLeft className="h-4 w-4 text-gray-1" />
        </Button>

        <div className="flex items-center gap-1 px-4">
          {/* 페이지 번호 버튼들 */}
          {pageNumbers.map((page) => {
            const isActive = page === currentPage

            return (
              <Button
                key={page}
                onClick={() => onPageChange(page)}
                aria-label={`페이지 ${page}`}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'h-8 w-8 p-0 text-body-4 text-gray-3',
                  isActive && 'text-primary bg-primary-10 rounded-sm',
                )}
              >
                {page}
              </Button>
            )
          })}
        </div>

        {/* 다음 페이지 */}
        <Button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="다음 페이지"
          className="p-1"
        >
          <ChevronRight className="h-4 w-4 text-gray-1" />
        </Button>

        {/* 마지막 페이지 */}
        <Button
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage >= totalPages}
          aria-label="마지막 페이지"
          className="p-1"
        >
          <ChevronLast className="h-4 w-4 text-gray-1" />
        </Button>
      </div>
    </div>
  )
})
Pagination.displayName = "Pagination"
