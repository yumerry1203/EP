import type {
  EventTransportScheduleListItem,
  GetEventTransportScheduleListResponse,
} from '@repo/api/event-transport'

import { paginateList } from './factories/pageFactory'
import { ymdWithTime } from './factories/dateFactory'
import { addDaysYmd } from './factories/dateFactory'

const BASE_DATE = '20260601'

const busTransport = (
  eventTransportNo: number,
  eventScheduleNo: number,
  label: string,
  seats: number,
  assigned: number
) => ({
  eventTransportNo,
  eventScheduleNo,
  transportType: 'BUS' as const,
  transportProviderName: '모꼬지 셔틀',
  transportIdentifier: label,
  seatCapacityCount: seats,
  assignedCount: assigned,
  boardingDeadlineMinutes: 30,
  boardingDeadlineTime: '0830',
  sortOrder: 1,
})

export const mockTransportScheduleItems: EventTransportScheduleListItem[] = [
  {
    eventScheduleNo: 1001,
    eventScheduleCode: 'SCH001',
    scheduleType: 'MV',
    scheduleName: '집결 및 이동 (서울→제주)',
    eventDate: BASE_DATE,
    startDatetime: ymdWithTime(BASE_DATE, '0900'),
    endDatetime: ymdWithTime(BASE_DATE, '1200'),
    departurePlaceName: '서울역',
    arrivalPlaceName: '제주공항',
    scheduleCategory: 'NORMAL',
    allParticipantYn: 'Y',
    participantConfirmedCount: 42,
    participantTargetCount: 45,
    assignedCount: 38,
    assignTargetCount: 45,
    assignmentStatus: 'IP',
    transportList: [
      busTransport(7001, 1001, '1호차 45인승', 45, 38),
      busTransport(7002, 1001, '2호차 45인승', 45, 0),
    ],
  },
  {
    eventScheduleNo: 1002,
    eventScheduleCode: 'SCH002',
    eventDate: BASE_DATE,
    scheduleType: 'ST',
    scheduleName: '호텔 셔틀 (공항→호텔)',
    startDatetime: ymdWithTime(BASE_DATE, '1230'),
    endDatetime: ymdWithTime(BASE_DATE, '1330'),
    departurePlaceName: '제주공항',
    arrivalPlaceName: '그랜드 호텔',
    allParticipantYn: 'Y',
    participantConfirmedCount: 40,
    participantTargetCount: 45,
    assignedCount: 40,
    assignTargetCount: 45,
    assignmentStatus: 'CP',
    transportList: [busTransport(7003, 1002, '호텔 셔틀', 50, 40)],
  },
  {
    eventScheduleNo: 1011,
    eventScheduleCode: 'SCH011',
    scheduleType: 'MV',
    scheduleName: '본행사 이동 (호텔→컨벤션)',
    eventDate: addDaysYmd(BASE_DATE, 1),
    startDatetime: ymdWithTime(addDaysYmd(BASE_DATE, 1), '0830'),
    endDatetime: ymdWithTime(addDaysYmd(BASE_DATE, 1), '0900'),
    departurePlaceName: '그랜드 호텔',
    arrivalPlaceName: '컨벤션센터',
    allParticipantYn: 'Y',
    participantConfirmedCount: 44,
    participantTargetCount: 45,
    assignedCount: 0,
    assignTargetCount: 45,
    assignmentStatus: 'BF',
    transportList: [],
  },
  {
    eventScheduleNo: 1012,
    eventScheduleCode: 'SCH012',
    scheduleType: 'ST',
    scheduleName: '귀가 셔틀 (호텔→공항)',
    eventDate: addDaysYmd(BASE_DATE, 2),
    startDatetime: ymdWithTime(addDaysYmd(BASE_DATE, 2), '1400'),
    endDatetime: ymdWithTime(addDaysYmd(BASE_DATE, 2), '1530'),
    departurePlaceName: '그랜드 호텔',
    arrivalPlaceName: '제주공항',
    allParticipantYn: 'Y',
    participantConfirmedCount: 38,
    participantTargetCount: 45,
    assignedCount: 20,
    assignTargetCount: 45,
    assignmentStatus: 'IP',
    transportList: [busTransport(7004, 1012, '귀가 셔틀', 45, 20)],
  },
  {
    eventScheduleNo: 1020,
    eventScheduleCode: 'SCH020',
    scheduleType: 'MV',
    scheduleName: 'KTX 단체 이동 (서울→부산)',
    eventDate: addDaysYmd(BASE_DATE, 7),
    startDatetime: ymdWithTime(addDaysYmd(BASE_DATE, 7), '0700'),
    endDatetime: ymdWithTime(addDaysYmd(BASE_DATE, 7), '1000'),
    departurePlaceName: '서울역',
    arrivalPlaceName: '부산역',
    allParticipantYn: 'N',
    participantConfirmedCount: 15,
    participantTargetCount: 20,
    assignedCount: 15,
    assignTargetCount: 20,
    assignmentStatus: 'CP',
    transportList: [busTransport(7005, 1020, 'KTX 101호', 20, 15)],
  },
]

export const getMockTransportSchedulePage = (
  pageNum = 1,
  pageSize = 20
): GetEventTransportScheduleListResponse =>
  paginateList(mockTransportScheduleItems, pageNum, pageSize)
