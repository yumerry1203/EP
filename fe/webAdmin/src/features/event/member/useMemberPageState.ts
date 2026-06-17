import { useCallback, useEffect, useState } from 'react'

import type { MemberListSearchFilters } from './memberListSearch'

export const useMemberPageState = (eventCode: string | undefined) => {
  const [listSearch, setListSearch] = useState<MemberListSearchFilters>({})
  const [pageNum, setPageNum] = useState(1)
  const [searchSeq, setSearchSeq] = useState(0)

  const handleApplySearch = useCallback((filters: MemberListSearchFilters) => {
    setListSearch(filters)
    setSearchSeq((n) => n + 1)
    setPageNum(1)
  }, [])

  useEffect(() => {
    setListSearch({})
    setPageNum(1)
    setSearchSeq((n) => n + 1)
  }, [eventCode])

  return { listSearch, pageNum, setPageNum, searchSeq, handleApplySearch }
}
