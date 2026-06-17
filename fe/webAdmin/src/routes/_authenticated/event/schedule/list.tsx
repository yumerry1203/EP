import { createFileRoute } from '@tanstack/react-router'

import { EVENT_DETAIL_QUERY_KEY } from '@/entities/event/useGetEventDetail'
import { eventRouteSearchSchema } from '@/features/event/eventRouteSearch'
import { scheduleKeys } from '@/features/event/schedule/queryKeys'
import { ScheduleList } from '@/features/event/schedule/ScheduleList'
import { useEventSelectionFromSearch } from '@/features/event/useEventSelectionFromSearch'
import { useFreshOnRouteEnter } from '@/features/event/useFreshOnRouteEnter'

const SCHEDULE_PAGE_FRESH_KEYS = [
  scheduleKeys.all,
  EVENT_DETAIL_QUERY_KEY,
] as const

const ScheduleListPage = () => {
  const cacheReady = useFreshOnRouteEnter(SCHEDULE_PAGE_FRESH_KEYS)
  const search = Route.useSearch()
  useEventSelectionFromSearch(search)
  return cacheReady ? <ScheduleList /> : null
}
ScheduleListPage.displayName = 'ScheduleListPage'

export const Route = createFileRoute('/_authenticated/event/schedule/list')({
  component: ScheduleListPage,
  validateSearch: eventRouteSearchSchema,
})
