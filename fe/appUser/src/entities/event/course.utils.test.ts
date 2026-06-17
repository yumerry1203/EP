import type { EventScheduleDateGroup, EventScheduleUnifiedDtoV1 } from '@repo/api/schedule'

import type { ScheduleItem } from '@/entities/event/types'

import {
  computeCourseWaypoints,
  getCourseCoords,
  getLocationLabel,
  getServerCoords,
  hasCourseSchedulesForDate,
  hasScheduleLocation,
} from './course.utils'

const base: ScheduleItem = {
  id: '1',
  eventDate: '20260519',
  title: '식사',
  startTime: '12:00',
  endTime: '13:00',
  location: '서울 식당',
  departure: '',
  departureLat: 37.5665,
  departureLng: 126.978,
  destination: '서울 식당',
  arrivalLat: 37.5665,
  arrivalLng: 126.978,
  optionNum: 1,
  // 비이동(meal) → 코스 좌표는 departure 기준 (getCourseCoords)
  type: 'meal',
  peopleNum: 10,
  checkInNum: 0,
  adminNoti: '',
  eventNoti: '',
  mapNoti: '',
  isCancel: false,
}

describe('hasScheduleLocation', () => {
  it('도착지 텍스트가 있으면 true', () => {
    expect(hasScheduleLocation({ ...base, destination: '서울역' })).toBe(true)
  })
  it('출발지 텍스트가 있으면 true', () => {
    expect(hasScheduleLocation({ ...base, destination: '', departure: '인천공항' })).toBe(true)
  })
  it('arrivalLat이 있으면 true', () => {
    expect(
      hasScheduleLocation({ ...base, destination: '', arrivalLat: 37.5, arrivalLng: 127.0 })
    ).toBe(true)
  })
  it('departureLat이 있으면 true', () => {
    expect(
      hasScheduleLocation({
        ...base,
        destination: '',
        arrivalLat: null,
        arrivalLng: null,
        departureLat: 37.5,
        departureLng: 127.0,
      })
    ).toBe(true)
  })
  it('모든 위치 정보 없으면 false', () => {
    expect(
      hasScheduleLocation({
        ...base,
        destination: '',
        departure: '',
        arrivalLat: null,
        arrivalLng: null,
        departureLat: null,
        departureLng: null,
      })
    ).toBe(false)
  })
})

// ── 그룹 fixture (getToday/getEventScheduleList 통합 행) ────────────────────
const NORMAL_WITH_COORDS: EventScheduleUnifiedDtoV1 = {
  scheduleClassification: 'NORMAL',
  eventDate: '20260519',
  startDatetime: '202605191200',
  endDatetime: '202605191300',
  scheduleNo: 1,
  scheduleCode: 'S0000001',
  scheduleName: '일반1',
  allParticipantYn: 'Y',
  participantCount: 0,
  scheduleType: 'ML', // 비이동 → 장소(departure) 기준
  departurePlaceName: '장소1',
  departureLatitude: 37.5,
  departureLongitude: 127.0,
  cancelYn: 'N',
}
const NORMAL_NO_COORDS: EventScheduleUnifiedDtoV1 = {
  ...NORMAL_WITH_COORDS,
  scheduleNo: 2,
  scheduleCode: 'S0000002',
  scheduleName: '일반2(좌표없음)',
  departureLatitude: null,
  departureLongitude: null,
}
const OPTION_ROW: EventScheduleUnifiedDtoV1 = {
  scheduleClassification: 'OPTION',
  eventDate: '20260519',
  startDatetime: '202605191000',
  endDatetime: '202605191100',
  scheduleNo: 290,
  scheduleCode: 'O0000290',
  scheduleName: '옵션세트',
  allParticipantYn: 'Y',
  participantCount: 1,
  activeItemCount: 1,
  itemList: [
    {
      optionScheduleItemNo: 564,
      itemName: '옵션A',
      startDatetime: '202605191000',
      endDatetime: '202605191100',
      participantCount: 0,
      maxParticipantCount: 0,
      cancelYn: 'N',
      detailList: [
        {
          eventScheduleNo: 2873,
          eventScheduleCode: 'S0002873',
          startDatetime: '202605191000',
          endDatetime: '202605191100',
          scheduleType: 'ML',
          departurePlaceName: '호텔1',
          departureLatitude: 37.56,
          departureLongitude: 126.99,
          cancelYn: 'N',
        },
        {
          eventScheduleNo: 2874,
          eventScheduleCode: 'S0002874',
          startDatetime: '202605191000',
          endDatetime: '202605191100',
          scheduleType: 'ML',
          departurePlaceName: '호텔2',
          departureLatitude: 37.57,
          departureLongitude: 126.99,
          cancelYn: 'N',
        },
      ],
    },
  ],
}
const makeGroup = (
  scheduleList: EventScheduleUnifiedDtoV1[],
  eventDate = '20260519'
): EventScheduleDateGroup => ({
  eventDate,
  monthDay: eventDate.slice(4),
  dayOfWeek: '월',
  scheduleList,
})

describe('computeCourseWaypoints', () => {
  it('NORMAL 좌표 있는 것만 포함, 순번 라벨', () => {
    const w = computeCourseWaypoints(
      [makeGroup([NORMAL_WITH_COORDS, NORMAL_NO_COORDS])],
      '20260519'
    )
    expect(w).toHaveLength(1)
    expect(w[0].label).toBe('1')
  })

  it('OPTION 하위 일정은 N-k, NORMAL 은 N 라벨', () => {
    const w = computeCourseWaypoints([makeGroup([OPTION_ROW, NORMAL_WITH_COORDS])], '20260519')
    // 옵션(상위1) 하위 2개 → 1-1·1-2, 일반(상위2) → 2
    expect(w.map((x) => x.label)).toEqual(['1-1', '1-2', '2'])
  })

  it('다른 날짜는 포함하지 않음', () => {
    expect(computeCourseWaypoints([makeGroup([NORMAL_WITH_COORDS])], '20260520')).toHaveLength(0)
  })
})

describe('hasCourseSchedulesForDate', () => {
  it('좌표 있는 일정(옵션 포함)이 있으면 true', () => {
    expect(hasCourseSchedulesForDate([makeGroup([OPTION_ROW])], '20260519')).toBe(true)
  })

  it('좌표 없으면 false', () => {
    expect(hasCourseSchedulesForDate([makeGroup([NORMAL_NO_COORDS])], '20260519')).toBe(false)
  })

  it('빈 배열이면 false', () => {
    expect(hasCourseSchedulesForDate([], '20260519')).toBe(false)
  })
})

describe('getServerCoords', () => {
  it('arrivalLat/Lng가 있으면 도착지 좌표 반환', () => {
    const coords = getServerCoords({ ...base, arrivalLat: 37.5, arrivalLng: 127.0 })
    expect(coords).toEqual({ lat: 37.5, lon: 127.0 })
  })

  it('arrivalLat 없고 departureLat 있으면 출발지 좌표 반환', () => {
    const coords = getServerCoords({
      ...base,
      arrivalLat: null,
      arrivalLng: null,
      departureLat: 35.0,
      departureLng: 129.0,
    })
    expect(coords).toEqual({ lat: 35.0, lon: 129.0 })
  })

  it('모두 없으면 null', () => {
    const coords = getServerCoords({
      ...base,
      arrivalLat: null,
      arrivalLng: null,
      departureLat: null,
      departureLng: null,
    })
    expect(coords).toBeNull()
  })
})

describe('getCourseCoords', () => {
  it('이동(move)은 도착지(arrival) 좌표 기준', () => {
    expect(
      getCourseCoords({
        ...base,
        type: 'move',
        arrivalLat: 37.5,
        arrivalLng: 127.0,
        departureLat: 36.0,
        departureLng: 128.0,
      })
    ).toEqual({ lat: 37.5, lon: 127.0 })
  })

  it('비이동은 출발지(장소=departure) 좌표 기준', () => {
    expect(
      getCourseCoords({
        ...base,
        type: 'meal',
        arrivalLat: 37.5,
        arrivalLng: 127.0,
        departureLat: 36.0,
        departureLng: 128.0,
      })
    ).toEqual({ lat: 36.0, lon: 128.0 })
  })

  it('이동인데 도착 좌표 없으면 null (출발 좌표 있어도)', () => {
    expect(
      getCourseCoords({
        ...base,
        type: 'move',
        arrivalLat: null,
        arrivalLng: null,
        departureLat: 36.0,
        departureLng: 128.0,
      })
    ).toBeNull()
  })

  it('비이동인데 출발 좌표 없으면 null', () => {
    expect(
      getCourseCoords({ ...base, type: 'meal', departureLat: null, departureLng: null })
    ).toBeNull()
  })

  it('0,0 placeholder 는 null', () => {
    expect(getCourseCoords({ ...base, type: 'meal', departureLat: 0, departureLng: 0 })).toBeNull()
  })
})

describe('getLocationLabel', () => {
  it('destination이 있으면 destination 반환', () => {
    expect(getLocationLabel({ ...base, destination: '서울역', departure: '인천공항' })).toBe(
      '서울역'
    )
  })

  it('destination 없으면 departure 반환', () => {
    expect(getLocationLabel({ ...base, destination: '', departure: '인천공항' })).toBe('인천공항')
  })

  it('둘 다 없으면 빈 문자열', () => {
    expect(getLocationLabel({ ...base, destination: '', departure: '' })).toBe('')
  })
})
