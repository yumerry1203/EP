import {
  getPendingEventsFromStepData,
  inferLoginStepNo,
  type LoginStepResponseV1,
  type PendingEventStepData,
  type ScheduleOptionStepData,
  type UniformOptionStepData,
} from './auth'

const pendingEvent = (): PendingEventStepData => ({
  eventCode: 'EV-1',
  eventTitle: '6월 행사',
  startDate: '20260609',
  endDate: '20260612',
  eventLocation: '인천광역시 강화도',
  eventRole: 'P',
  nickname: '홍길동',
  uniformCollectYn: 'Y',
  remainingEventCount: 0,
})

const uniformStepData = (): UniformOptionStepData => ({
  eventCode: 'EV-1',
  eventTitle: '6월 행사',
  uniformCategoryName: '단체티',
  uniformInputDeadlineDate: '20260608',
  optionList: [{ uniformOptionNo: 10, optionName: 'M', sortOrder: 1 }],
})

const scheduleStepData = (): ScheduleOptionStepData => ({
  optionScheduleNo: 5,
  eventCode: 'EV-1',
  eventTitle: '6월 행사',
  eventDate: '20260609',
  optionScheduleName: '석식 선택',
  registrationDeadlineDate: '20260608',
  guideMessage: '',
  itemList: [],
  remainingOptionScheduleCount: 0,
  allTargetYn: 'N',
})

describe('getPendingEventsFromStepData', () => {
  it('PendingEventStepData(Step 3) 는 단일 행사 배열로 추출한다', () => {
    const data = pendingEvent()
    expect(getPendingEventsFromStepData(data)).toEqual([data])
  })

  it('UniformOptionStepData(Step 4) 는 eventCode·eventTitle 을 가져도 행사로 오판정하지 않는다', () => {
    // 회귀: 참가(P) 후 완료 → Step 4 snapshot 전환 시 ParticipationPage 가 step4 데이터를
    // PendingEventStepData 로 오판정해 eventLocation/nickname undefined 로 crash 했음.
    expect(getPendingEventsFromStepData(uniformStepData())).toEqual([])
  })

  it('ScheduleOptionStepData(Step 5) 도 행사로 오판정하지 않는다', () => {
    expect(getPendingEventsFromStepData(scheduleStepData())).toEqual([])
  })

  it('null/비객체 stepData 는 빈 배열', () => {
    expect(getPendingEventsFromStepData(null as unknown as LoginStepResponseV1['stepData'])).toEqual(
      [],
    )
  })
})

describe('inferLoginStepNo', () => {
  it('stepNo 생략 + UniformOptionStepData 는 4 로 추정한다 (3 으로 오판정 금지)', () => {
    const response = {
      accessToken: 'at',
      refreshToken: 'rt',
      stepData: uniformStepData(),
    } as LoginStepResponseV1
    expect(inferLoginStepNo(response)).toBe(4)
  })

  it('stepNo 생략 + PendingEventStepData 는 3 으로 추정한다', () => {
    const response = {
      accessToken: 'at',
      refreshToken: 'rt',
      stepData: pendingEvent(),
    } as LoginStepResponseV1
    expect(inferLoginStepNo(response)).toBe(3)
  })
})
