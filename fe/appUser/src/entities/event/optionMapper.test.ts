import type { EventScheduleDateGroup, EventScheduleUnifiedDtoV1 } from '@repo/api/schedule'
import { isEventScheduleUnifiedDto, unifiedOptionRowToOptionSetSummary } from '@repo/api/schedule'

import {
  flattenOptionScheduleItemsFromGroups,
  listOptionScheduleSetsFromGroups,
  listOptionScheduleSummariesFromGroups,
} from '@/entities/event/optionMapper'

// ─── 공통 픽스처 ────────────────────────────────────────────────────────────────

/** 통합 OPTION 행 픽스처 (EventScheduleUnifiedDtoV1) */
const makeUnifiedOptionRow = (
  overrides: Partial<EventScheduleUnifiedDtoV1> = {}
): EventScheduleUnifiedDtoV1 => ({
  scheduleClassification: 'OPTION',
  eventDate: '20260401',
  startDatetime: '202604011000',
  endDatetime: '202604011200',
  scheduleNo: 101,
  scheduleCode: 'OPT-001',
  scheduleName: '옵션 버스 투어',
  allParticipantYn: 'Y',
  participantCount: 20,
  registrationDeadlineDate: '20260325',
  targetDisplayText: 'A코스',
  activeItemCount: 2,
  itemList: [
    {
      optionScheduleItemNo: 1,
      itemName: 'A코스',
      startDatetime: '202604011000',
      endDatetime: '202604011200',
      participantCount: 10,
      maxParticipantCount: 15,
      cancelYn: 'N',
      detailList: [
        {
          eventScheduleNo: 1001,
          eventScheduleCode: 'OPT-001-1-1001',
          startDatetime: '202604011000',
          endDatetime: '202604011200',
          scheduleType: 'TR',
          departurePlaceName: '서울역',
          arrivalPlaceName: '부산역',
          departurePlaceGuideText: null,
          arrivalPlaceGuideText: null,
          operatorNoticeContent: '운영자 공지',
          allNoticeContent: '전체 공지',
        },
      ],
    },
  ],
  ...overrides,
})

// ─── 헬퍼: EventScheduleDateGroup 생성 ────────────────────────────────────────

const makeGroupWithUnified = (
  row: EventScheduleUnifiedDtoV1,
  eventDate = '20260401'
): EventScheduleDateGroup => ({
  eventDate,
  monthDay: '04/01',
  dayOfWeek: '수',
  scheduleList: [row],
})

// ─── isEventScheduleUnifiedDto & unifiedOptionRowToOptionSetSummary 확인 ─────

describe('isEventScheduleUnifiedDto', () => {
  it('scheduleClassification 필드가 있으면 true', () => {
    expect(isEventScheduleUnifiedDto(makeUnifiedOptionRow())).toBe(true)
  })

  it('scheduleClassification 필드가 없으면 false', () => {
    const legacyItem = {
      eventScheduleNo: 1,
      eventScheduleCode: 'SCH-001',
      eventDate: '20260401',
      startDatetime: '202604011000',
      endDatetime: '202604011200',
      scheduleType: 'MV',
      scheduleName: '이동',
      allParticipantYn: 'Y' as const,
      participantCount: 5,
      cancelYn: 'N' as const,
    }
    expect(isEventScheduleUnifiedDto(legacyItem)).toBe(false)
  })
})

// ─── flattenOptionScheduleItemsFromGroups ─────────────────────────────────────

describe('flattenOptionScheduleItemsFromGroups', () => {
  it('빈 groups → 빈 배열', () => {
    expect(flattenOptionScheduleItemsFromGroups([])).toEqual([])
  })

  it('통합 OPTION 행 — itemList × detailList 평탄화', () => {
    const row = makeUnifiedOptionRow()
    const groups = [makeGroupWithUnified(row)]
    const result = flattenOptionScheduleItemsFromGroups(groups, 5)

    // item 1개 × detail 1개 = ScheduleItem 1개
    expect(result).toHaveLength(1)
    const item = result[0]
    expect(item.type).toBe('tour') // TR → tour
    expect(item.departure).toBe('서울역')
    expect(item.destination).toBe('부산역')
    expect(item.adminNoti).toBe('운영자 공지')
    expect(item.eventNoti).toBe('전체 공지')
  })

  it('eventDate · eventNo meta 전파', () => {
    const row = makeUnifiedOptionRow()
    const groups = [makeGroupWithUnified(row, '20260401')]
    const result = flattenOptionScheduleItemsFromGroups(groups, 7)
    expect(result[0].eventDate).toBe('20260401')
    expect(result[0].eventNo).toBe(7)
  })

  it('통합 NORMAL 행은 결과에 포함되지 않음', () => {
    const normalRow: EventScheduleUnifiedDtoV1 = {
      ...makeUnifiedOptionRow(),
      scheduleClassification: 'NORMAL',
    }
    const groups: EventScheduleDateGroup[] = [
      {
        eventDate: '20260401',
        monthDay: '04/01',
        dayOfWeek: '수',
        scheduleList: [normalRow],
      },
    ]
    expect(flattenOptionScheduleItemsFromGroups(groups)).toEqual([])
  })

  it('여러 그룹의 결과를 순서대로 합산', () => {
    const row1 = makeUnifiedOptionRow()
    const row2 = makeUnifiedOptionRow({ scheduleCode: 'OPT-002', scheduleNo: 102 })
    const groups = [makeGroupWithUnified(row1, '20260401'), makeGroupWithUnified(row2, '20260402')]
    const result = flattenOptionScheduleItemsFromGroups(groups)
    expect(result).toHaveLength(2)
  })
})

// ─── listOptionScheduleSetsFromGroups ─────────────────────────────────────────

describe('listOptionScheduleSetsFromGroups', () => {
  it('빈 groups → 빈 배열', () => {
    expect(listOptionScheduleSetsFromGroups([])).toEqual([])
  })

  it('통합 OPTION 행 → EventOptionScheduleSetListItem 반환', () => {
    const row = makeUnifiedOptionRow()
    const groups = [makeGroupWithUnified(row)]
    const result = listOptionScheduleSetsFromGroups(groups)

    expect(result).toHaveLength(1)
    const set = result[0]
    // unifiedOptionRowToOptionSetSummary 위임 결과와 일치
    const expected = unifiedOptionRowToOptionSetSummary(row)
    expect(set.optionScheduleCode).toBe(expected.optionScheduleCode)
    expect(set.optionScheduleName).toBe(expected.optionScheduleName)
  })

  it('scheduleCode 기준 중복 제거 (통합 행)', () => {
    const row = makeUnifiedOptionRow() // scheduleCode: 'OPT-001'
    const groups: EventScheduleDateGroup[] = [
      makeGroupWithUnified(row, '20260401'),
      makeGroupWithUnified(row, '20260402'), // 같은 코드 두 번째 그룹
    ]
    const result = listOptionScheduleSetsFromGroups(groups)
    expect(result).toHaveLength(1)
  })

  it('코드가 다르면 각각 포함', () => {
    const row1 = makeUnifiedOptionRow({ scheduleCode: 'OPT-001', scheduleNo: 101 })
    const row2 = makeUnifiedOptionRow({ scheduleCode: 'OPT-002', scheduleNo: 102 })
    const groups: EventScheduleDateGroup[] = [
      { eventDate: '20260401', monthDay: '04/01', dayOfWeek: '수', scheduleList: [row1, row2] },
    ]
    const result = listOptionScheduleSetsFromGroups(groups)
    expect(result).toHaveLength(2)
  })
})

// ─── listOptionScheduleSummariesFromGroups ────────────────────────────────────

describe('listOptionScheduleSummariesFromGroups', () => {
  it('빈 groups → 빈 배열', () => {
    expect(listOptionScheduleSummariesFromGroups([])).toEqual([])
  })

  it('통합 OPTION 행 → Option 요약 생성 (title/option/date/deadlineYmd/choices)', () => {
    const row = makeUnifiedOptionRow()
    const groups = [makeGroupWithUnified(row)]
    const result = listOptionScheduleSummariesFromGroups(groups)

    expect(result).toHaveLength(1)
    const opt = result[0]
    expect(opt.title).toBe('옵션 버스 투어')
    expect(opt.deadlineYmd).toBe('20260325')
    expect(opt.choices).toEqual([])
  })

  it('targetDisplayText 있으면 option으로 사용; 없으면 빈 문자열', () => {
    // targetDisplayText 있을 때
    const rowWithTarget = makeUnifiedOptionRow({ targetDisplayText: 'A코스' })
    const g1 = [makeGroupWithUnified(rowWithTarget)]
    expect(listOptionScheduleSummariesFromGroups(g1)[0].option).toBe('A코스')

    // targetDisplayText 없을 때 → 빈 문자열
    const rowWithoutTarget = makeUnifiedOptionRow({
      targetDisplayText: undefined,
      scheduleCode: 'OPT-002',
      scheduleNo: 102,
    })
    const g2 = [makeGroupWithUnified(rowWithoutTarget)]
    expect(listOptionScheduleSummariesFromGroups(g2)[0].option).toBe('')
  })

  it('formatScheduleDeadlineLabel 적용 — YYYYMMDD → YY.MM.DD(요일) 형식', () => {
    const row = makeUnifiedOptionRow({ registrationDeadlineDate: '20260120' })
    const groups = [makeGroupWithUnified(row)]
    const result = listOptionScheduleSummariesFromGroups(groups)
    // 2026-01-20 는 화요일
    expect(result[0].date).toBe('26.01.20(화)')
  })

  it('마감일 없으면 date는 빈 문자열', () => {
    const row = makeUnifiedOptionRow({ registrationDeadlineDate: '' })
    const groups = [makeGroupWithUnified(row)]
    const result = listOptionScheduleSummariesFromGroups(groups)
    expect(result[0].date).toBe('')
  })

  it('중복 제거: scheduleCode 동일 행은 첫 번째만 포함', () => {
    const row = makeUnifiedOptionRow()
    const groups: EventScheduleDateGroup[] = [
      makeGroupWithUnified(row, '20260401'),
      makeGroupWithUnified(row, '20260402'),
    ]
    expect(listOptionScheduleSummariesFromGroups(groups)).toHaveLength(1)
  })

  it('통합 행: targetDisplayText가 빈 문자열이면 option은 빈 문자열', () => {
    const row = makeUnifiedOptionRow({
      targetDisplayText: '',
      scheduleCode: 'OPT-FALLBACK',
      scheduleNo: 201,
    })
    const groups = [makeGroupWithUnified(row)]
    expect(listOptionScheduleSummariesFromGroups(groups)[0].option).toBe('')
  })

  it('통합 행: targetDisplayText가 undefined이면 option은 빈 문자열', () => {
    const row = makeUnifiedOptionRow({
      targetDisplayText: undefined,
      scheduleCode: 'OPT-EMPTY',
      scheduleNo: 202,
    })
    const groups = [makeGroupWithUnified(row)]
    expect(listOptionScheduleSummariesFromGroups(groups)[0].option).toBe('')
  })
})
