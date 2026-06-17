import type { PageResponse } from '@repo/api/types'

import { emptyPage, paginateList } from './factories/pageFactory'
import { getMockEventDetail, getMockEventListPage, mockEventEditPreview } from './mockEventList'
import { mockClientDetail, mockClientListPage } from './mockClient'
import { mockCommonCodeGroupedList } from './mockCommonCodes'
import { mockHrCodeLists } from './mockHrCode'
import { mockMaskUnlockResponse, mockSessionRefreshResponse } from './mockMisc'
import { getMockMemberList } from './mockMembers'
import {
  mockNotificationList,
  mockNotificationReadResponse,
} from './mockNotifications'
import {
  getMockOrgnzDetail,
  getMockOrgnzMembers,
  mockOrgnzListPage,
  mockOrgnzTreePage,
} from './mockOrganization'
import {
  getMockParticipantList,
  mockParticipantDashboard,
  mockUniformSetting,
} from './mockParticipants'
import {
  getMockRoomAssignmentPage,
  getMockRoomListPage,
  getMockRoomStayList,
  mockRoomDashboard,
} from './mockRooms'
import {
  getMockScheduleDashboard,
  getMockScheduleList,
  mockScheduleShareCheck,
} from './mockSchedule'
import { getMockTransportSchedulePage } from './mockTransport'
import { mockMyInfoResponse } from './mockMyInfo'
import { mockUserContextResponse } from './mockUserContext'

/** `/web/v1/...` · `/sys/v1/...` URL에서 API endpoint 추출 */
export const normalizeMockEndpoint = (url: string): string => {
  const matched = url.match(/\/(?:web|app|sys)\/v\d+\/(.+?)(?:\?|$)/)
  if (matched?.[1]) return matched[1]
  const idx = url.indexOf('/v1/')
  if (idx >= 0) return url.slice(idx + 4).split('?')[0] ?? url
  return url
}

const parseBody = (body: unknown): Record<string, unknown> => {
  if (body == null) return {}
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, unknown>
    } catch {
      return {}
    }
  }
  if (typeof body === 'object') return body as Record<string, unknown>
  return {}
}

const num = (v: unknown, fallback: number): number => {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined)

const isMutationEndpoint = (endpoint: string): boolean =>
  /^(insert|update|delete|cancel|upload|download|grant|revoke|refresh|logout|heartbeat|login)/.test(
    endpoint.split('/').pop() ?? endpoint
  ) ||
  endpoint.includes('/insert') ||
  endpoint.includes('/update') ||
  endpoint.includes('/delete') ||
  endpoint.includes('/cancel') ||
  endpoint.includes('/upload') ||
  endpoint.includes('/download')

/**
 * VITE_MOCK_AUTH 전용 — axios adapter가 반환할 `ServerResponse.data` 페이로드.
 */
export const resolveMockHttpData = (url: string, body: unknown): unknown => {
  const endpoint = normalizeMockEndpoint(url)
  const req = parseBody(body)
  const pageNum = num(req.pageNum, 1)
  const pageSize = num(req.pageSize, 20)
  const orgnzNo = req.orgnzNo != null ? num(req.orgnzNo, 0) : undefined
  const eventCode = str(req.eventCode)
  const tabType = str(req.tabType)

  switch (endpoint) {
    case 'session/getUserContext':
      return mockUserContextResponse
    case 'event/getEventList':
      return getMockEventListPage(pageNum, pageSize)
    case 'event/getEvent':
      return getMockEventDetail(eventCode)
    case 'event/getEventEditPreview':
      return mockEventEditPreview
    case 'commonCode/getCommonCodeGroupedList':
      return mockCommonCodeGroupedList
    case 'mypage/getMyInfo':
    case 'mypage/updateProfile':
      return mockMyInfoResponse
    case 'notifications/getNotificationList':
      return mockNotificationList
    case 'notifications/updateNotificationRead':
    case 'notifications/updateAllNotificationRead':
      return mockNotificationReadResponse
    case 'client/manage/getClientList':
      return mockClientListPage
    case 'client/manage/getClient':
      return mockClientDetail
    case 'event/schedule/getEventScheduleDashboard':
      return getMockScheduleDashboard(eventCode)
    case 'event/schedule/getEventScheduleList':
      return getMockScheduleList(eventCode)
    case 'event/schedule/getEventScheduleShareCheck':
      return mockScheduleShareCheck
    case 'event/participant/getEventParticipantDashboard':
      return mockParticipantDashboard
    case 'event/participant/getEventParticipantList':
      return getMockParticipantList(
        pageNum,
        pageSize,
        orgnzNo && orgnzNo > 0 ? orgnzNo : undefined,
        tabType
      )
    case 'event/uniform/admin/getEventUniformSetting':
      return mockUniformSetting
    case 'event/room/getEventRoomStayList':
      return getMockRoomStayList(eventCode)
    case 'event/room/getEventRoomList':
      return getMockRoomListPage(pageNum, pageSize)
    case 'event/room/getEventRoomDashboard':
      return mockRoomDashboard
    case 'event/room/getEventRoomAssignmentList':
      return getMockRoomAssignmentPage(pageNum, pageSize)
    case 'event/transport/getEventTransportScheduleList':
      return getMockTransportSchedulePage(pageNum, pageSize)
    case 'orgnz/manage/getOrgnzTree':
      return mockOrgnzTreePage
    case 'orgnz/manage/getOrgnzList':
      return mockOrgnzListPage
    case 'orgnz/manage/getOrgnz':
      return getMockOrgnzDetail(orgnzNo && orgnzNo > 0 ? orgnzNo : undefined)
    case 'orgnz/manage/getOrgnzMemberList':
      return getMockOrgnzMembers(orgnzNo && orgnzNo > 0 ? orgnzNo : undefined, pageNum, pageSize)
    case 'user/manage/getUserList':
      return getMockMemberList(orgnzNo && orgnzNo > 0 ? orgnzNo : undefined, pageNum, pageSize)
    case 'hrCode/getHrCodeList':
      return mockHrCodeLists
    case 'security/pii/grantMaskUnlock':
    case 'security/pii/refreshMaskUnlock':
      return mockMaskUnlockResponse
    case 'session/refresh':
      return mockSessionRefreshResponse
    case 'log/insertPageView':
      return null
    default:
      break
  }

  if (endpoint.endsWith('getOrgnzTree') || endpoint.endsWith('getHrCodeList')) {
    return endpoint.endsWith('getHrCodeList') ? mockHrCodeLists : mockOrgnzTreePage
  }

  if (
    endpoint.includes('getEventScheduleList') ||
    endpoint.includes('ScheduleList') ||
    endpoint.includes('AssignmentList') ||
    endpoint.includes('StayList') ||
    endpoint.includes('TransportScheduleList')
  ) {
    if (endpoint.includes('TransportScheduleList')) {
      return getMockTransportSchedulePage(pageNum, pageSize)
    }
    if (endpoint.includes('RoomAssignmentList') || endpoint.includes('getEventRoomAssignmentList')) {
      return getMockRoomAssignmentPage(pageNum, pageSize)
    }
    if (endpoint.includes('StayList')) {
      return getMockRoomStayList(eventCode)
    }
    if (endpoint.includes('ScheduleList')) {
      return getMockScheduleList(eventCode)
    }
    return [] as unknown[]
  }

  if (endpoint.includes('Dashboard') || endpoint.includes('Summary')) {
    if (endpoint.includes('Participant')) return mockParticipantDashboard
    if (endpoint.includes('Room')) return mockRoomDashboard
    if (endpoint.includes('Schedule')) return getMockScheduleDashboard(eventCode)
    return {}
  }

  if (/get\w*List$/i.test(endpoint.split('/').pop() ?? '') || endpoint.includes('/getList')) {
    return emptyPage<unknown>(pageNum, pageSize) satisfies PageResponse<unknown>
  }

  if (endpoint.includes('get') && !isMutationEndpoint(endpoint)) {
    return {}
  }

  if (isMutationEndpoint(endpoint)) {
    return null
  }

  return null
}

/** @deprecated mockHttpResolver 호환 */
export const mockEmptyPage = emptyPage
