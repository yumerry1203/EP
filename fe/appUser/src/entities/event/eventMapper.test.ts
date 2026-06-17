import { mapEventDetailToEvent, mapEventListItemToEvent } from '@/entities/event/eventMapper'
import { mapServerScheduleToLocal } from '@/entities/event/scheduleMapper'
import {
  formatDateRange,
  formatYYYYMMDDKoreanFull,
  formatYYYYMMDDKoreanWithDay,
} from '@/shared/lib/format'

describe('formatDateRange', () => {
  it('YYYYMMDD 형식 날짜 변환', () => {
    expect(formatDateRange('20260115', '20260117')).toBe('1/15 ~ 1/17')
  })

  it('ISO 형식 날짜 변환', () => {
    expect(formatDateRange('2026-03-01', '2026-03-05')).toBe('3/1 ~ 3/5')
  })

  it('같은 날짜', () => {
    expect(formatDateRange('20260315', '20260315')).toBe('3/15 ~ 3/15')
  })
})

describe('Korean YYYYMMDD formatters', () => {
  it('YYYYMMDD를 긴 요일이 포함된 한국어 날짜로 변환한다', () => {
    expect(formatYYYYMMDDKoreanWithDay('20260120')).toBe('1월 20일 (화요일)')
  })

  it('짧은 요일 옵션을 지원한다', () => {
    expect(formatYYYYMMDDKoreanWithDay('20260120', { weekday: 'short' })).toBe('1월 20일 (화)')
  })

  it('잘못된 날짜 문자열이면 fallback을 반환한다', () => {
    expect(formatYYYYMMDDKoreanWithDay('2026-01-20', { fallback: '원본' })).toBe('원본')
  })

  it('YYYYMMDD를 전체 한국어 날짜로 변환한다', () => {
    expect(formatYYYYMMDDKoreanFull('20260120')).toBe('2026년 1월 20일')
  })
})

describe('mapEventListItemToEvent', () => {
  const mockItem = {
    eventNo: 1,
    eventCode: 'EVT-001',
    eventTitle: '제주도 워크샵',
    startDate: '20260315',
    endDate: '20260317',
    eventLocation: '제주시 연동',
    progressStatus: 'IP',
  }

  it('EventListItem → Event 매핑', () => {
    const result = mapEventListItemToEvent({
      ...mockItem,
      scheduleShareYn: 'Y',
    } as never)
    expect(result.id).toBe('EVT-001')
    expect(result.eventNo).toBe(1)
    expect(result.name).toBe('제주도 워크샵')
    expect(result.schedule).toBe('3/15 ~ 3/17')
    expect(result.location).toBe('제주시 연동')
    expect(result.status).toBe('IP')
    expect(result.isScheduleShared).toBe(true)
  })

  it('progressStatus codeId 그대로 전달 (P, IP, C, X)', () => {
    expect(mapEventListItemToEvent({ ...mockItem, progressStatus: 'P' } as never).status).toBe('P')
    expect(mapEventListItemToEvent({ ...mockItem, progressStatus: 'IP' } as never).status).toBe(
      'IP'
    )
    expect(mapEventListItemToEvent({ ...mockItem, progressStatus: 'C' } as never).status).toBe('C')
    expect(mapEventListItemToEvent({ ...mockItem, progressStatus: 'X' } as never).status).toBe('X')
  })

  it('알 수 없는 progressStatus → 그대로 전달', () => {
    const result = mapEventListItemToEvent({ ...mockItem, progressStatus: 'UNKNOWN' } as never)
    expect(result.status).toBe('UNKNOWN')
  })
})

describe('mapEventDetailToEvent', () => {
  const mockDetail = {
    eventCode: 'EVT-010',
    eventTitle: '부산 세미나',
    startDate: '20260401',
    endDate: '20260403',
    eventLocation: '부산시 해운대구',
    progressStatus: 'IP',
    eventDescription: '세미나 설명',
  }

  it('EventDetailItem → Event 매핑', () => {
    const result = mapEventDetailToEvent(mockDetail as never)
    expect(result.id).toBe('EVT-010')
    expect(result.name).toBe('부산 세미나')
    expect(result.schedule).toBe('4/1 ~ 4/3')
    expect(result.location).toBe('부산시 해운대구')
    expect(result.status).toBe('IP')
    expect(result.eventDescription).toBe('세미나 설명')
    expect(result.staffContactList).toBeUndefined()
  })

  it('eventDescription · staffContactList 가 응답에 있으면 Event 에 전달', () => {
    const staff = [{ contactName: '운영 매니저', contactNumber: '010-0000-0000' }]
    const result = mapEventDetailToEvent({ ...mockDetail, staffContactList: staff } as never)
    expect(result.staffContactList).toEqual(staff)
  })

  it('progressStatus codeId 그대로 전달', () => {
    expect(mapEventDetailToEvent({ ...mockDetail, progressStatus: 'P' } as never).status).toBe('P')
    expect(mapEventDetailToEvent({ ...mockDetail, progressStatus: 'C' } as never).status).toBe('C')
    expect(mapEventDetailToEvent({ ...mockDetail, progressStatus: 'X' } as never).status).toBe('X')
  })
})

describe('mapServerScheduleToLocal', () => {
  const mockScheduleItem = {
    eventScheduleNo: 99,
    eventScheduleCode: 'SCH-001',
    eventDate: '20260401',
    scheduleName: '공항 이동',
    startDatetime: '202604010900',
    endDatetime: '202604011130',
    scheduleType: 'MV',
    departurePlaceName: '인천공항',
    arrivalPlaceName: '제주공항',
    allParticipantYn: 'Y',
    participantCount: 30,
    cancelYn: 'N',
    operatorNoticeContent: '운영자 공지입니다',
    allNoticeContent: '행사 공지입니다',
    departurePlaceGuideText: null,
    arrivalPlaceGuideText: null,
  }

  it('ScheduleListItem → ScheduleItem 매핑', () => {
    const result = mapServerScheduleToLocal(mockScheduleItem as never)
    expect(result.eventScheduleNo).toBe(99)
    expect(result.id).toBe('SCH-001')
    expect(result.title).toBe('공항 이동')
    expect(result.startTime).toBe('09:00')
    expect(result.endTime).toBe('11:30')
    expect(result.location).toBe('제주공항')
    expect(result.departure).toBe('인천공항')
    expect(result.destination).toBe('제주공항')
    expect(result.type).toBe('move')
    expect(result.peopleNum).toBe(30)
    expect(result.isCancel).toBe(false)
  })

  it('scheduleType 2-char codeId 매핑 (ML/BQ/TR/ED)', () => {
    const meal = mapServerScheduleToLocal({ ...mockScheduleItem, scheduleType: 'ML' } as never)
    expect(meal.type).toBe('meal')

    const party = mapServerScheduleToLocal({ ...mockScheduleItem, scheduleType: 'BQ' } as never)
    expect(party.type).toBe('party')

    const tour = mapServerScheduleToLocal({ ...mockScheduleItem, scheduleType: 'TR' } as never)
    expect(tour.type).toBe('tour')

    const edu = mapServerScheduleToLocal({ ...mockScheduleItem, scheduleType: 'ED' } as never)
    expect(edu.type).toBe('education')
  })

  it('scheduleType RM(객실) → room', () => {
    const result = mapServerScheduleToLocal({ ...mockScheduleItem, scheduleType: 'RM' } as never)
    expect(result.type).toBe('room')
  })

  it('알 수 없는 scheduleType → etc', () => {
    const result = mapServerScheduleToLocal({
      ...mockScheduleItem,
      scheduleType: 'UNKNOWN',
    } as never)
    expect(result.type).toBe('etc')
  })

  it('cancelYn=Y → isCancel=true', () => {
    const result = mapServerScheduleToLocal({ ...mockScheduleItem, cancelYn: 'Y' } as never)
    expect(result.isCancel).toBe(true)
  })

  it('operatorNoticeContent / allNoticeContent → adminNoti / eventNoti', () => {
    const result = mapServerScheduleToLocal(mockScheduleItem as never)
    expect(result.adminNoti).toBe('운영자 공지입니다')
    expect(result.eventNoti).toBe('행사 공지입니다')
  })

  it('운영·전체 공지 필드가 없으면 빈 문자열', () => {
    const withoutNotice = {
      ...mockScheduleItem,
      operatorNoticeContent: undefined,
      allNoticeContent: undefined,
    }
    const result = mapServerScheduleToLocal(withoutNotice as never)
    expect(result.adminNoti).toBe('')
    expect(result.eventNoti).toBe('')
  })

  it('arrivalPlaceName이 없으면 location은 departurePlaceName 사용, destination은 빈 문자열', () => {
    const noDest = { ...mockScheduleItem, arrivalPlaceName: null }
    const result = mapServerScheduleToLocal(noDest as never)
    expect(result.location).toBe('인천공항')
    expect(result.departure).toBe('인천공항')
    expect(result.destination).toBe('')
  })

  it('도착지/출발지 모두 없으면 location/departure/destination 모두 빈 문자열', () => {
    const noPlace = { ...mockScheduleItem, arrivalPlaceName: null, departurePlaceName: null }
    const result = mapServerScheduleToLocal(noPlace as never)
    expect(result.location).toBe('')
    expect(result.departure).toBe('')
    expect(result.destination).toBe('')
  })

  it('participantCount가 null이면 0', () => {
    const noCount = { ...mockScheduleItem, participantCount: null }
    const result = mapServerScheduleToLocal(noCount as never)
    expect(result.peopleNum).toBe(0)
  })

  it('meta.eventDate·eventNo 전달', () => {
    const result = mapServerScheduleToLocal(mockScheduleItem as never, {
      eventDate: '20260402',
      eventNo: 5,
    })
    expect(result.eventDate).toBe('20260402')
    expect(result.eventNo).toBe(5)
  })

  it('departurePlaceGuideText (우선) → mapNoti', () => {
    const result = mapServerScheduleToLocal({
      ...mockScheduleItem,
      departurePlaceGuideText: '지하철 2호선 이용',
    } as never)
    expect(result.mapNoti).toBe('지하철 2호선 이용')
  })

  it('departure 없으면 arrivalPlaceGuideText → mapNoti', () => {
    const result = mapServerScheduleToLocal({
      ...mockScheduleItem,
      departurePlaceGuideText: null,
      arrivalPlaceGuideText: '서쪽 출구',
    } as never)
    expect(result.mapNoti).toBe('서쪽 출구')
  })

  it('고정값 필드 (optionNum=0, checkInNum=0)', () => {
    const result = mapServerScheduleToLocal(mockScheduleItem as never)
    expect(result.optionNum).toBe(0)
    expect(result.checkInNum).toBe(0)
  })

  it('ISO 등 스펙 외 datetime → startTime/endTime 빈 문자열', () => {
    const isoRow = {
      ...mockScheduleItem,
      startDatetime: '2026-04-01T09:00:00',
      endDatetime: '2026-04-01T11:30:00',
    }
    expect(mapServerScheduleToLocal(isoRow as never).startTime).toBe('')
    expect(mapServerScheduleToLocal(isoRow as never).endTime).toBe('')
  })

  it('잘못된 datetime → startTime/endTime 빈 문자열', () => {
    const badDate = {
      ...mockScheduleItem,
      startDatetime: 'invalid',
      endDatetime: 'invalid',
    }
    const result = mapServerScheduleToLocal(badDate as never)
    expect(result.startTime).toBe('')
    expect(result.endTime).toBe('')
  })
})
