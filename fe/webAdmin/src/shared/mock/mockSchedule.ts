import type {
  EventScheduleDashboardResponse,
  EventScheduleDateGroup,
  EventScheduleShareCheckResponse,
  EventScheduleUnifiedDtoV1,
} from '@repo/api/schedule'

import { MOCK_PRIMARY_EVENT_CODE } from './constants'
import { addDaysYmd, dayOfWeekKo, formatMonthDay, ymdWithTime } from './factories/dateFactory'
import { getMockEventDetail } from './mockEventList'

const PRIMARY_START = '20260601'

const buildNormalSchedule = (
  scheduleNo: number,
  scheduleCode: string,
  ymd: string,
  scheduleName: string,
  scheduleType: 'MV' | 'ST',
  startHhmm: string,
  endHhmm: string
): EventScheduleUnifiedDtoV1 => ({
  scheduleClassification: 'NORMAL',
  eventDate: ymd,
  startDatetime: ymdWithTime(ymd, startHhmm),
  endDatetime: ymdWithTime(ymd, endHhmm),
  scheduleNo,
  scheduleCode,
  scheduleName,
  allParticipantYn: 'Y',
  participantCount: 45,
  scheduleType,
  departurePlaceName: scheduleType === 'MV' ? '서울역' : '호텔 로비',
  arrivalPlaceName: scheduleType === 'MV' ? '제주공항' : '컨퍼런스홀',
  cancelYn: 'N',
  operatorNoticeContent: '운영자용 안내사항입니다.',
  allNoticeContent: '전체 참가자 안내사항입니다.',
})

const buildScheduleGroups = (): EventScheduleDateGroup[] => {
  const dates = [PRIMARY_START, addDaysYmd(PRIMARY_START, 1), addDaysYmd(PRIMARY_START, 2)]
  return dates.map((eventDate, dayIndex) => ({
    eventDate,
    monthDay: formatMonthDay(eventDate),
    dayOfWeek: dayOfWeekKo(eventDate),
    scheduleList: [
      buildNormalSchedule(
        1000 + dayIndex * 10 + 1,
        `SCH${dayIndex}01`,
        eventDate,
        dayIndex === 0 ? '집결 및 이동' : dayIndex === 1 ? '본행사 세션' : '워크샵 및 폐회',
        dayIndex === 0 ? 'MV' : 'ST',
        '0900',
        dayIndex === 0 ? '1200' : '1800'
      ),
      buildNormalSchedule(
        1000 + dayIndex * 10 + 2,
        `SCH${dayIndex}02`,
        eventDate,
        dayIndex === 1 ? '팀 빌딩' : '자유 일정',
        'ST',
        '1400',
        '1700'
      ),
      ...(dayIndex === 1
        ? [
            {
              scheduleClassification: 'OPTION' as const,
              eventDate,
              startDatetime: ymdWithTime(eventDate, '1900'),
              endDatetime: ymdWithTime(eventDate, '2100'),
              scheduleNo: 1020,
              scheduleCode: 'OPT001',
              scheduleName: '옵션: 네트워킹 디너',
              allParticipantYn: 'N',
              participantCount: 20,
              registrationDeadlineDate: addDaysYmd(eventDate, -3),
              targetDisplayText: '관리자 지정',
              activeItemCount: 2,
              requiresTargetRegistrationYn: 'Y',
              requiresAutoAssignConfigYn: 'N',
              requiresCapacityWarningYn: 'N',
              itemList: [
                {
                  optionScheduleItemNo: 501,
                  itemName: 'VIP 테이블',
                  startDatetime: ymdWithTime(eventDate, '1900'),
                  endDatetime: ymdWithTime(eventDate, '2100'),
                  participantCount: 8,
                  maxParticipantCount: 10,
                  cancelYn: 'N',
                },
                {
                  optionScheduleItemNo: 502,
                  itemName: '일반 테이블',
                  startDatetime: ymdWithTime(eventDate, '1900'),
                  endDatetime: ymdWithTime(eventDate, '2100'),
                  participantCount: 12,
                  maxParticipantCount: 30,
                  cancelYn: 'N',
                },
              ],
              applicationStatus: 'OPEN',
              isElapsed: false,
            } satisfies EventScheduleUnifiedDtoV1,
          ]
        : []),
    ],
  }))
}

export const mockScheduleGroups = buildScheduleGroups()

export const mockScheduleDashboard: EventScheduleDashboardResponse = {
  totalScheduleCount: 8,
  participantPendingCount: 12,
  participantCompletedCount: 48,
  cancelledAfterShareCount: 0,
  scheduleShareYn: 'N',
  scheduleSharedAt: null,
}

export const mockScheduleShareCheck: EventScheduleShareCheckResponse = {
  shareableYn: 'Y',
  blockingItemList: [],
}

export const getMockScheduleList = (_eventCode?: string): EventScheduleDateGroup[] => {
  void _eventCode
  return mockScheduleGroups
}

export const getMockScheduleDashboard = (eventCode?: string): EventScheduleDashboardResponse => {
  const detail = getMockEventDetail(eventCode ?? MOCK_PRIMARY_EVENT_CODE)
  void detail
  return mockScheduleDashboard
}
