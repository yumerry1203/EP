import { createFileRoute } from '@tanstack/react-router'

import { EVENT_DETAIL_QUERY_KEY } from '@/entities/event/useGetEventDetail'
import { eventRouteSearchSchema } from '@/features/event/eventRouteSearch'
import { transportKeys } from '@/features/event/transport/queryKeys'
import { TransportManage } from '@/features/event/transport/TransportManage'
import { TransportSearchForm } from '@/features/event/transport/TransportSearchForm'
import { useTransportPageState } from '@/features/event/transport/useTransportPageState'
import { useEventSelectionFromSearch } from '@/features/event/useEventSelectionFromSearch'
import { useFreshOnRouteEnter } from '@/features/event/useFreshOnRouteEnter'

const TRANSPORT_PAGE_FRESH_KEYS = [
  transportKeys.all,
  EVENT_DETAIL_QUERY_KEY,
] as const

const TransportListPage = () => {
  const cacheReady = useFreshOnRouteEnter(TRANSPORT_PAGE_FRESH_KEYS)
  const search = Route.useSearch()
  useEventSelectionFromSearch(search)
  const { filters, searchSeq, handleSearch } = useTransportPageState()

  return (
    <div className="space-y-10">
      <TransportSearchForm onSearch={handleSearch} />
      {cacheReady && <TransportManage filters={filters} searchSeq={searchSeq} />}
    </div>
  )
}
TransportListPage.displayName = 'TransportListPage'

export const Route = createFileRoute('/_authenticated/event/transport/list')({
  component: TransportListPage,
  validateSearch: eventRouteSearchSchema,
})
