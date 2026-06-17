import type { PageResponse } from '@repo/api/types'

export const paginateList = <T>(
  items: T[],
  pageNum = 1,
  pageSize = 20
): PageResponse<T> => {
  const safePage = Math.max(1, pageNum)
  const safeSize = Math.max(1, pageSize)
  const start = (safePage - 1) * safeSize
  const list = items.slice(start, start + safeSize)
  return {
    list,
    totalCount: items.length,
    pageNum: safePage,
    pageSize: safeSize,
  }
}

export const emptyPage = <T>(pageNum = 1, pageSize = 20): PageResponse<T> =>
  paginateList<T>([], pageNum, pageSize)
