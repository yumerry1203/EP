import { type QueryClient, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { PARTICIPANT_DASHBOARD_QUERY_KEY } from '@/entities/event/member/useGetEventParticipantDashboard'
import { PARTICIPANT_LIST_QUERY_KEY } from '@/entities/event/member/useGetEventParticipantList'
import { EVENT_ROOM_MANUAL_ASSIGN_FULL_LIST_QUERY_PREFIX } from '@/entities/event/room/fetchAllEventRoomList'
import {
  EVENT_ROOM_ASSIGNMENT_LIST_QUERY_KEY,
  EVENT_ROOM_PRE_ASSIGNED_QUERY_KEY,
  EVENT_ROOM_SELECTED_GENDERS_QUERY_KEY,
} from '@/entities/event/room/useGetEventRoomAssignmentList'
import { EVENT_ROOM_CARD_LIST_QUERY_KEY } from '@/entities/event/room/useGetEventRoomCardList'
import { EVENT_ROOM_DASHBOARD_QUERY_KEY } from '@/entities/event/room/useGetEventRoomDashboard'
import { EVENT_ROOM_LIST_QUERY_KEY } from '@/entities/event/room/useGetEventRoomList'
import { ROOM_REUSABLE_QUERY_KEY } from '@/entities/event/room/useReusableRoomList'

export const roomKeys = {
  cardList: () => EVENT_ROOM_CARD_LIST_QUERY_KEY,
  dashboard: () => EVENT_ROOM_DASHBOARD_QUERY_KEY,
  assignmentList: () => EVENT_ROOM_ASSIGNMENT_LIST_QUERY_KEY,
  list: () => EVENT_ROOM_LIST_QUERY_KEY,
  manualAssignFullList: () => EVENT_ROOM_MANUAL_ASSIGN_FULL_LIST_QUERY_PREFIX,
  preAssigned: () => EVENT_ROOM_PRE_ASSIGNED_QUERY_KEY,
  selectedGenders: () => EVENT_ROOM_SELECTED_GENDERS_QUERY_KEY,
  reusable: () => ROOM_REUSABLE_QUERY_KEY,
  participantDashboard: () => PARTICIPANT_DASHBOARD_QUERY_KEY,
  participantList: () => PARTICIPANT_LIST_QUERY_KEY,
} as const

/** 객실 배정 화면·연동 화면에서 마운트된 관련 쿼리 전부 무효화 → 활성 쿼리 재조회 */
export const invalidateRoomAssignmentDomainQueries = async (qc: QueryClient) => {
  await Promise.all([
    qc.invalidateQueries({ queryKey: EVENT_ROOM_CARD_LIST_QUERY_KEY }),
    qc.invalidateQueries({ queryKey: EVENT_ROOM_DASHBOARD_QUERY_KEY }),
    qc.invalidateQueries({ queryKey: EVENT_ROOM_ASSIGNMENT_LIST_QUERY_KEY }),
    qc.invalidateQueries({ queryKey: EVENT_ROOM_MANUAL_ASSIGN_FULL_LIST_QUERY_PREFIX }),
    qc.invalidateQueries({ queryKey: EVENT_ROOM_LIST_QUERY_KEY }),
    qc.invalidateQueries({ queryKey: EVENT_ROOM_PRE_ASSIGNED_QUERY_KEY }),
    qc.invalidateQueries({ queryKey: EVENT_ROOM_SELECTED_GENDERS_QUERY_KEY }),
    qc.invalidateQueries({ queryKey: ROOM_REUSABLE_QUERY_KEY }),
    qc.invalidateQueries({ queryKey: PARTICIPANT_LIST_QUERY_KEY }),
    qc.invalidateQueries({ queryKey: PARTICIPANT_DASHBOARD_QUERY_KEY }),
  ])
}

export const useInvalidateRoom = () => {
  const qc = useQueryClient()
  return useCallback(() => invalidateRoomAssignmentDomainQueries(qc), [qc])
}
