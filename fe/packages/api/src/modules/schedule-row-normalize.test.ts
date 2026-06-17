import {
  normalizeScheduleListRow,
  unifiedOptionRowToOptionSetSummary,
  type EventScheduleListRow,
  type EventScheduleUnifiedDtoV1,
  type ScheduleListItem,
} from './schedule'

const legacyRow = (): ScheduleListItem => ({
  eventScheduleNo: 1,
  eventScheduleCode: 'SCH-1',
  eventDate: '20260101',
  startDatetime: '202601010900',
  endDatetime: '202601011000',
  scheduleType: 'MT',
  scheduleName: '이동',
  allParticipantYn: 'Y',
  participantCount: 0,
  cancelYn: 'N',
})

describe('normalizeScheduleListRow', () => {
  it('레거시 ScheduleListItem 행은 그대로 둔다', () => {
    const row: EventScheduleListRow = legacyRow()
    expect(normalizeScheduleListRow(row)).toBe(row)
  })

  it('scheduleClassification 대소문자만 다른 경우 표준 문자열로 맞춘다', () => {
    const row = {
      scheduleClassification: 'option',
      eventDate: '20260101',
      startDatetime: '202601011000',
      endDatetime: '202601011100',
      scheduleNo: 10,
      scheduleCode: 'OPT',
      scheduleName: '테스트 세트',
      allParticipantYn: 'Y',
      participantCount: 0,
    } as unknown as EventScheduleListRow
    const out = normalizeScheduleListRow(row) as EventScheduleUnifiedDtoV1
    expect(out.scheduleClassification).toBe('OPTION')
  })

  it('통합 행에서 분류가 비어 있고 옵션 전용 신호가 있으면 OPTION으로 보정한다', () => {
    const row = {
      eventDate: '20260101',
      startDatetime: '202601011000',
      endDatetime: '202601011100',
      scheduleNo: 20,
      scheduleCode: 'OPT-20',
      scheduleName: '신규 옵션 세트',
      allParticipantYn: 'Y',
      participantCount: 0,
      registrationDeadlineDate: '20251231',
    } as unknown as EventScheduleListRow
    const out = normalizeScheduleListRow(row) as EventScheduleUnifiedDtoV1
    expect(out.scheduleClassification).toBe('OPTION')
  })

  it('통합 형태처럼 보이지만 옵션 신호가 없으면 보정하지 않는다', () => {
    const row = {
      eventDate: '20260101',
      startDatetime: '202601011000',
      endDatetime: '202601011100',
      scheduleNo: 3,
      scheduleCode: 'NOR-3',
      scheduleName: '일반',
      scheduleType: 'ET',
      allParticipantYn: 'Y',
      participantCount: 5,
      departurePlaceName: 'A',
    } as unknown as EventScheduleListRow
    const out = normalizeScheduleListRow(row) as EventScheduleUnifiedDtoV1 | ScheduleListItem
    expect(
      'scheduleClassification' in out ? out.scheduleClassification : undefined
    ).toBeUndefined()
  })
})

describe('unifiedOptionRowToOptionSetSummary', () => {
  const optionRow = (): EventScheduleUnifiedDtoV1 => ({
    scheduleClassification: 'OPTION',
    eventDate: '20260101',
    startDatetime: '202601011000',
    endDatetime: '202601011100',
    scheduleNo: 10,
    scheduleCode: 'OPT-10',
    scheduleName: '옵션 세트',
    allParticipantYn: 'Y',
    participantCount: 3,
    registrationDeadlineDate: '20251231',
    applicationStatus: 'waiting',
    itemList: [],
  })

  it('applicationStatus 를 공통코드 codeId(W/O/C) 로 정규화한다', () => {
    expect(unifiedOptionRowToOptionSetSummary(optionRow()).applicationStatus).toBe('W')
    expect(
      unifiedOptionRowToOptionSetSummary({ ...optionRow(), applicationStatus: 'O' }).applicationStatus
    ).toBe('O')
    expect(
      unifiedOptionRowToOptionSetSummary({ ...optionRow(), applicationStatus: 'CLOSED' }).applicationStatus
    ).toBe('C')
  })

  it('applicationStatus 가 없으면 undefined 이다', () => {
    const row = { ...optionRow(), applicationStatus: undefined }
    const summary = unifiedOptionRowToOptionSetSummary(row)
    expect(summary.applicationStatus).toBeUndefined()
  })
})
