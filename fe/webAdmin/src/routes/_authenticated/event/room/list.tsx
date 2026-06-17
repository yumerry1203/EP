import { createFileRoute } from '@tanstack/react-router'

import {
  EVENT_ROOM_ASSIGNMENT_LIST_QUERY_KEY,
  EVENT_ROOM_PRE_ASSIGNED_QUERY_KEY,
  EVENT_ROOM_SELECTED_GENDERS_QUERY_KEY,
} from '@/entities/event/room/useGetEventRoomAssignmentList'
import { EVENT_ROOM_CARD_LIST_QUERY_KEY } from '@/entities/event/room/useGetEventRoomCardList'
import { EVENT_ROOM_DASHBOARD_QUERY_KEY } from '@/entities/event/room/useGetEventRoomDashboard'
import { EVENT_ROOM_LIST_QUERY_KEY } from '@/entities/event/room/useGetEventRoomList'
import { ROOM_REUSABLE_QUERY_KEY } from '@/entities/event/room/useReusableRoomList'
import { EVENT_DETAIL_QUERY_KEY } from '@/entities/event/useGetEventDetail'
import { eventRouteSearchSchema } from '@/features/event/eventRouteSearch'
import { RoomAssignmentPage } from '@/features/event/room/RoomAssignmentPage'
import { useEventSelectionFromSearch } from '@/features/event/useEventSelectionFromSearch'
import { useFreshOnRouteEnter } from '@/features/event/useFreshOnRouteEnter'

const ROOM_PAGE_FRESH_KEYS = [
  EVENT_ROOM_LIST_QUERY_KEY,
  EVENT_ROOM_DASHBOARD_QUERY_KEY,
  EVENT_ROOM_ASSIGNMENT_LIST_QUERY_KEY,
  EVENT_ROOM_PRE_ASSIGNED_QUERY_KEY,
  EVENT_ROOM_SELECTED_GENDERS_QUERY_KEY,
  EVENT_ROOM_CARD_LIST_QUERY_KEY,
  ROOM_REUSABLE_QUERY_KEY,
  EVENT_DETAIL_QUERY_KEY,
] as const

const RoomListPage = () => {
  const cacheReady = useFreshOnRouteEnter(ROOM_PAGE_FRESH_KEYS)
  const search = Route.useSearch()
  useEventSelectionFromSearch(search)
  return cacheReady ? <RoomAssignmentPage /> : null
}
RoomListPage.displayName = 'RoomListPage'

export const Route = createFileRoute('/_authenticated/event/room/list')({
  component: RoomListPage,
  validateSearch: eventRouteSearchSchema,
})
