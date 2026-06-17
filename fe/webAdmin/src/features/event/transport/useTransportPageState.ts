import { useCallback, useState } from 'react'

import { TRANSPORT_SCHEDULE_LIST_EMPTY_FILTERS } from '@/features/event/transport/queryKeys'

import type { TransportSearchParams } from './TransportSearchForm'

const isFiltersEmpty = (p: TransportSearchParams) =>
  p.searchKeyword == null &&
  (p.searchList == null || p.searchList.length === 0) &&
  p.startDate == null &&
  p.endDate == null &&
  (p.assignmentStatusList == null || p.assignmentStatusList.length === 0)

export const useTransportPageState = () => {
  const [filters, setFilters] = useState<TransportSearchParams>(TRANSPORT_SCHEDULE_LIST_EMPTY_FILTERS)
  const [searchSeq, setSearchSeq] = useState(0)

  const handleSearch = useCallback((params: TransportSearchParams) => {
    setFilters(isFiltersEmpty(params) ? TRANSPORT_SCHEDULE_LIST_EMPTY_FILTERS : params)
    setSearchSeq((n) => n + 1)
  }, [])

  return { filters, searchSeq, handleSearch }
}
