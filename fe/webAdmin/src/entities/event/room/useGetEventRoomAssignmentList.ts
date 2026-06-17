import {
  type EventRoomAssignmentListDtoV1,
  type EventRoomAssignmentListRequestV1,
  type EventRoomAssignmentSearchDto,
  getEventRoomAssignmentList,
  type RoomAssignmentStatus,
} from '@repo/api/event-room'
import { keepPreviousData, useQuery } from '@tanstack/react-query'

export const EVENT_ROOM_ASSIGNMENT_LIST_QUERY_KEY = ['event', 'room', 'assignment-list'] as const
export const EVENT_ROOM_PRE_ASSIGNED_QUERY_KEY = ['event', 'room', 'pre-assigned'] as const
export const EVENT_ROOM_SELECTED_GENDERS_QUERY_KEY = [
  'event',
  'room',
  'selected-room-assigned-genders',
] as const

export type UseGetEventRoomAssignmentListParams = {
  eventCode: string | null
  stayDate: string
  /**
   * 객실 선택 시: 해당 객실 배정 인원만.
   * 객실 미선택: 행사·숙박일 기준 **전체** 행사 인원
   */
  eventRoomNo: number | null
  /** 배정 상태 다중 필터 (서버 OR 결합). 비어있으면 미적용 */
  assignmentStatusList?: RoomAssignmentStatus[]
  /** 조직 단일 필터 — OpenAPI 단일만 지원 */
  orgnzNo?: number
  /** 서버사이드 단일 필터 */
  gender?: string
  eventRole?: string
  officePosition?: string
  officeDuty?: string
  /** 서버 키워드 검색 (NICKNAME/USER_CODE/ROOM_NUMBER/ROOM_NAME) — OR 결합 */
  searchList?: EventRoomAssignmentSearchDto[]
  /** 페이징 */
  pageNum: number
  pageSize: number
}

export type EventRoomAssignmentListPage = {
  list: EventRoomAssignmentListDtoV1[]
  totalCount: number
  pageNum: number
  pageSize: number
}

const buildAssignmentListRequest = (
  params: UseGetEventRoomAssignmentListParams,
): EventRoomAssignmentListRequestV1 => ({
  eventCode: params.eventCode!,
  stayDate: params.stayDate,
  ...(params.eventRoomNo != null ? { eventRoomNo: params.eventRoomNo } : {}),
  ...(params.assignmentStatusList && params.assignmentStatusList.length > 0
    ? { assignmentStatusList: params.assignmentStatusList }
    : {}),
  ...(params.orgnzNo != null ? { orgnzNo: params.orgnzNo } : {}),
  ...(params.gender ? { gender: params.gender } : {}),
  ...(params.eventRole ? { eventRole: params.eventRole } : {}),
  ...(params.officePosition ? { officePosition: params.officePosition } : {}),
  ...(params.officeDuty ? { officeDuty: params.officeDuty } : {}),
  ...(params.searchList && params.searchList.length > 0
    ? { searchList: params.searchList }
    : {}),
  pageNum: params.pageNum,
  pageSize: params.pageSize,
})

/**
 * `getEventRoomAssignmentList` 서버 페이지네이션 단일 호출.
 * - 페이지·사이즈 변경 시 단일 요청 (`keepPreviousData` 로 이전 페이지 유지).
 * - 다중 필터(`assignmentStatusList`)·키워드(`searchList`)는 서버 위임.
 * - 응답 `PageResponse` 형태 그대로 페이지 컴포넌트에 전달.
 */
export const useGetEventRoomAssignmentList = (params: UseGetEventRoomAssignmentListParams) => {
  const {
    eventCode, stayDate, eventRoomNo,
    assignmentStatusList, orgnzNo,
    gender, eventRole, officePosition, officeDuty,
    searchList, pageNum, pageSize,
  } = params

  return useQuery<EventRoomAssignmentListPage>({
    queryKey: [
      ...EVENT_ROOM_ASSIGNMENT_LIST_QUERY_KEY,
      eventCode, stayDate, eventRoomNo,
      assignmentStatusList, orgnzNo,
      gender, eventRole, officePosition, officeDuty,
      searchList, pageNum, pageSize,
    ],
    queryFn: async (): Promise<EventRoomAssignmentListPage> => {
      if (eventCode == null || !stayDate) {
        return { list: [], totalCount: 0, pageNum, pageSize }
      }
      const res = await getEventRoomAssignmentList(buildAssignmentListRequest(params))
      return {
        list: res.list,
        totalCount: res.totalCount,
        pageNum: res.pageNum,
        pageSize: res.pageSize,
      }
    },
    enabled: eventCode != null && Boolean(stayDate),
    placeholderData: keepPreviousData,
  })
}
