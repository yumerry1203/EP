import type { EventDetailItem, EventListItem, EventListResponse } from '@repo/api/event'

import { MOCK_CLIENT_NAME, MOCK_CLIENT_NO, MOCK_PRIMARY_EVENT_CODE } from './constants'
import { addDaysYmd } from './factories/dateFactory'
import { paginateList } from './factories/pageFactory'

const EVENT_TITLES = [
  '2026 여름 워크샵',
  '신입사원 오리엔테이션',
  '가을 세미나',
  '연말 송년회',
  '팀 빌딩 데이',
  '고객 감사 행사',
  '제품 런칭 쇼케이스',
  '해외 연수 프로그램',
  '리더십 포럼',
  '기술 컨퍼런스',
  '파트너사 미팅',
  '전사 워크숍',
  '마케팅 캠페인 킥오프',
  'CS 교육 프로그램',
  '임원 워크숍',
]

const LOCATIONS = [
  '제주도',
  '서울 COEX',
  '부산 해운대',
  '강릉',
  '경주',
  '인천 송도',
  '대전 컨벤션센터',
  '여수',
  '속초',
  '수원',
]

const STATUSES = ['P', 'IP', 'IP', 'C', 'P', 'IP', 'P', 'IP', 'C', 'IP', 'P', 'IP', 'P', 'IP', 'X'] as const

const buildEvent = (index: number): EventListItem => {
  const eventNo = 10001 + index
  const eventCode = index === 0 ? MOCK_PRIMARY_EVENT_CODE : `EVT2026${String(index + 1).padStart(3, '0')}`
  const startDate = addDaysYmd('20260601', index * 7)
  const endDate = addDaysYmd(startDate, 2)
  const hasSchedule = index % 4 !== 3
  const hasParticipants = index !== 14
  const progressStatus = STATUSES[index % STATUSES.length]

  return {
    eventNo,
    eventCode,
    eventTitle: EVENT_TITLES[index],
    progressStatus,
    startDate,
    endDate,
    eventLocation: LOCATIONS[index % LOCATIONS.length],
    uniformCollectYn: index % 3 === 0 ? 'Y' : 'N',
    clientName: MOCK_CLIENT_NAME,
    scheduleExistsYn: hasSchedule ? 'Y' : 'N',
    participantExistsYn: hasParticipants ? 'Y' : 'N',
    scheduleShareYn: index % 5 === 0 ? 'Y' : 'N',
    modifyAvailableYn: progressStatus === 'X' ? 'N' : 'Y',
    deleteAvailableYn: progressStatus === 'C' ? 'N' : 'Y',
    cancelAvailableYn: progressStatus === 'X' || progressStatus === 'C' ? 'N' : 'Y',
    scheduleNavAvailableYn: hasSchedule ? 'Y' : 'N',
    participantNavAvailableYn: hasParticipants ? 'Y' : 'N',
    roomAutoConfirmPendingYn: index === 2 ? 'Y' : 'N',
  }
}

export const MOCK_EVENT_ITEMS: EventListItem[] = Array.from({ length: 15 }, (_, i) =>
  buildEvent(i)
)

export const mockEventListResponse: EventListResponse = {
  totalCount: MOCK_EVENT_ITEMS.length,
  pageNum: 1,
  pageSize: 20,
  list: MOCK_EVENT_ITEMS,
}

export const getMockEventListPage = (
  pageNum = 1,
  pageSize = 20
): EventListResponse => ({
  ...paginateList(MOCK_EVENT_ITEMS, pageNum, pageSize),
})

export const getMockEventDetail = (eventCode?: string): EventDetailItem => {
  const item =
    MOCK_EVENT_ITEMS.find((e) => e.eventCode === eventCode) ?? MOCK_EVENT_ITEMS[0]

  return {
    clientNo: MOCK_CLIENT_NO,
    eventCode: item.eventCode,
    eventTitle: item.eventTitle,
    progressStatus: item.progressStatus,
    startDate: item.startDate,
    endDate: item.endDate,
    eventDeadlineDate: addDaysYmd(item.startDate, -10),
    eventLocation: item.eventLocation,
    uniformCollectYn: item.uniformCollectYn,
    placeLatitude: 37.5665,
    placeLongitude: 126.978,
    placeId: null,
    eventDescription: `${item.eventTitle} — Mock 로컬 개발용 행사 상세 설명입니다.`,
    staffContactList: [
      { contactName: 'Mock 관리자', contactNumber: '010-1234-5678', messengerId: 'mock_admin' },
    ],
  }
}

export const mockEventEditPreview = {
  modifyAvailableYn: 'Y' as const,
  scheduleExistsYn: 'Y' as const,
  scheduleCount: 8,
  scheduleShareYn: 'N' as const,
  impactedScheduleCount: 0,
  impactActionType: 'NONE',
  inviteHistoryYn: 'Y' as const,
  uniformOffAllowedYn: 'Y' as const,
  userConfirmRequiredYn: 'N' as const,
  confirmTitle: null,
  confirmMessage: null,
  rejectReasonMessage: null,
  closeFlags: {
    eventClosedYn: 'N' as const,
    attendanceEditableYn: 'Y' as const,
    optionEditableYn: 'Y' as const,
    uniformEditableYn: 'Y' as const,
    adminOverrideAvailableYn: 'Y' as const,
    roomAutoConfirmPendingYn: 'N' as const,
  },
}
