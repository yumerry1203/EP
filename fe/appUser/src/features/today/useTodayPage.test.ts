/**
 * useTodayPage 테스트
 *
 * 서버 정본: api-docs/01_docs c57349d todayController.html
 * 5 case 분기:
 *  - case 1 (진행중 1건): SINGLE_EVENT_DETAIL + scheduleDateGroup.eventDate ≤ today → ONGOING_SINGLE
 *  - case 2 (진행중 0 + 예정 0): EMPTY → EMPTY
 *  - case 3 (진행중 ≥ 2): MULTI_EVENT_LIST + eventList[].firstEventDday "D-DAY"/null → ONGOING_MULTI
 *  - case 4 (진행중 0 + 예정 1): SINGLE_EVENT_DETAIL + scheduleDateGroup.eventDate > today → UPCOMING
 *  - case 5 (진행중 0 + 예정 ≥ 2): MULTI_EVENT_LIST + eventList[].firstEventDday "D-N" → UPCOMING
 *
 * @testing-library/react-native v13 + React 19 의 react-test-renderer 호환 이슈가 있어
 * renderHook 대신 React.useState/useMemo 를 패스스루 mock 으로 hook 을 직접 호출한다.
 * useMemo 는 factory 를 즉시 실행, useState 는 초기값을 그대로 반환 (테스트에서 setter 사용 안 함).
 */

// React hook 들을 패스스루로 mock — 일반 함수처럼 hook 호출
import { useTodayPage } from './useTodayPage'

jest.mock('react', () => {
  const actual = jest.requireActual('react')
  return {
    ...actual,
    useState: (mockInitial: unknown) => [
      typeof mockInitial === 'function' ? (mockInitial as () => unknown)() : mockInitial,
      jest.fn(),
    ],
    useMemo: (mockFactory: () => unknown) => mockFactory(),
    useEffect: (mockEffect: () => void) => mockEffect(),
    useCallback: (mockCb: unknown) => mockCb,
  }
})

// ── mock ────────────────────────────────────────────────────────────────────

jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(),
  useQueryClient: jest.fn(() => ({ setQueryData: jest.fn(), getQueryData: jest.fn() })),
}))

// expo-router 의 useFocusEffect — 테스트에서 콜백 즉시 1회 실행
jest.mock('expo-router', () => ({
  useFocusEffect: (cb: () => void | (() => void)) => {
    cb()
  },
}))

// shared/hooks/useRefetchOnRefocus — 내부 useRef·useCallback 호출이 React 컨텍스트 밖에서
// 발생하므로 테스트에선 noop 으로 모킹
jest.mock('@/shared/hooks/useRefetchOnRefocus', () => ({
  useRefetchOnRefocus: jest.fn(),
}))

const { useQuery: mockUseQuery } = jest.requireMock('@tanstack/react-query')

const todayYmd = (): string => {
  const d = new Date()
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
}

const futureYmd = (offsetDays: number): string => {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
}

interface MakeOpts {
  viewType: 'EMPTY' | 'SINGLE_EVENT_DETAIL' | 'MULTI_EVENT_LIST'
  eventCodes?: string[]
  firstEventDday?: string | null
  /** scheduleDateGroup.eventDate (YYYYMMDD) — case 1/4 분기 키 */
  firstScheduleYmd?: string
  weatherInfo?: unknown
  eventStartDate?: string
  eventEndDate?: string
}

const makeTodayResponse = ({
  viewType,
  eventCodes = [],
  firstEventDday = null,
  firstScheduleYmd,
  weatherInfo,
  eventStartDate = '0527',
  eventEndDate = '0528',
}: MakeOpts) => ({
  viewType,
  eventList: eventCodes.map((eventCode, idx) => ({
    eventNo: idx + 1,
    eventCode,
    eventName: `행사-${eventCode}`,
    // 서버 정본: MMdd 4자
    eventStartDate,
    eventStartDayOfWeek: '화',
    eventEndDate,
    eventEndDayOfWeek: '수',
    eventPlaceName: '서울',
    // 서버 정본 2026-06: firstEventDday 가 행사 단위(eventList[])로 이동
    firstEventDday,
  })),
  eventDetail: {
    ...(weatherInfo != null && { weatherInfo }),
    // 서버 정본 2026-06: scheduleDateGroupList(배열) → scheduleDateGroup(단일)
    ...(firstScheduleYmd && {
      scheduleDateGroup: {
        eventDate: firstScheduleYmd,
        monthDay: firstScheduleYmd.slice(4),
        dayOfWeek: '화',
        scheduleList: [],
      },
    }),
  },
})

// ── 테스트 ───────────────────────────────────────────────────────────────────

describe('useTodayPage', () => {
  beforeEach(() => {
    jest.useRealTimers()
    jest.clearAllMocks()
  })

  it('case 2 (EMPTY) → status EMPTY', () => {
    mockUseQuery.mockReturnValue({
      refetch: jest.fn(),
      data: makeTodayResponse({ viewType: 'EMPTY' }),
      isLoading: false,
    })

    const result = useTodayPage()

    expect(result.status).toBe('EMPTY')
    expect(result.currentEvent).toBeNull()
    expect(result.inProgressEvents).toHaveLength(0)
    expect(result.preparedEvents).toHaveLength(0)
  })

  it('case 1 (진행중 1건) → SINGLE_EVENT_DETAIL + 첫 일정 = 오늘 → ONGOING_SINGLE', () => {
    mockUseQuery.mockReturnValue({
      refetch: jest.fn(),
      data: makeTodayResponse({
        viewType: 'SINGLE_EVENT_DETAIL',
        eventCodes: ['EVT-1'],
        firstScheduleYmd: todayYmd(),
      }),
      isLoading: false,
    })

    const result = useTodayPage()

    expect(result.status).toBe('ONGOING_SINGLE')
    expect(result.currentEvent?.id).toBe('EVT-1')
    expect(result.currentEvent?.status).toBe('IP')
    expect(result.inProgressEvents).toHaveLength(1)
  })

  it('case 3 (진행중 ≥ 2) → MULTI_EVENT_LIST + firstEventDday=null → ONGOING_MULTI', () => {
    mockUseQuery.mockReturnValue({
      refetch: jest.fn(),
      data: makeTodayResponse({
        viewType: 'MULTI_EVENT_LIST',
        eventCodes: ['EVT-1', 'EVT-2'],
        firstEventDday: null,
      }),
      isLoading: false,
    })

    const result = useTodayPage()

    expect(result.status).toBe('ONGOING_MULTI')
    expect(result.inProgressEvents).toHaveLength(2)
  })

  it('case 4 (예정 1건) → SINGLE_EVENT_DETAIL + 첫 일정 > 오늘 → UPCOMING', () => {
    mockUseQuery.mockReturnValue({
      refetch: jest.fn(),
      data: makeTodayResponse({
        viewType: 'SINGLE_EVENT_DETAIL',
        eventCodes: ['EVT-3'],
        firstScheduleYmd: futureYmd(10),
      }),
      isLoading: false,
    })

    const result = useTodayPage()

    expect(result.status).toBe('UPCOMING')
    expect(result.currentEvent).toBeNull()
    expect(result.preparedEvents[0]?.status).toBe('P')
    expect(result.preparedEvents).toHaveLength(1)
  })

  it('case 5 (예정 ≥ 2) → MULTI_EVENT_LIST + firstEventDday="D-N" → UPCOMING', () => {
    mockUseQuery.mockReturnValue({
      refetch: jest.fn(),
      data: makeTodayResponse({
        viewType: 'MULTI_EVENT_LIST',
        eventCodes: ['EVT-3', 'EVT-4'],
        firstEventDday: 'D-5',
      }),
      isLoading: false,
    })

    const result = useTodayPage()

    expect(result.status).toBe('UPCOMING')
    expect(result.preparedEvents).toHaveLength(2)
    expect(result.firstEventDday).toBe('D-5')
  })

  it('case 5 예정 다건에서 MMdd가 현재 연도상 이미 지난 날짜면 다음 해로 보정한다', () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 11, 20))
    mockUseQuery.mockReturnValue({
      refetch: jest.fn(),
      data: makeTodayResponse({
        viewType: 'MULTI_EVENT_LIST',
        eventCodes: ['EVT-NEW-YEAR'],
        firstEventDday: 'D-16',
        eventStartDate: '0105',
        eventEndDate: '0106',
      }),
      isLoading: false,
    })

    const result = useTodayPage()

    expect(result.preparedEvents[0]?.startDate).toBe('20270105')
    expect(result.preparedEvents[0]?.endDate).toBe('20270106')
  })

  it('case 3 진행 다건에서 연말 시작·연초 종료 행사는 전년도 시작일로 보정한다', () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 0, 2))
    mockUseQuery.mockReturnValue({
      refetch: jest.fn(),
      data: makeTodayResponse({
        viewType: 'MULTI_EVENT_LIST',
        eventCodes: ['EVT-CROSS-YEAR'],
        firstEventDday: null,
        eventStartDate: '1228',
        eventEndDate: '0103',
      }),
      isLoading: false,
    })

    const result = useTodayPage()

    expect(result.inProgressEvents[0]?.startDate).toBe('20251228')
    expect(result.inProgressEvents[0]?.endDate).toBe('20260103')
  })

  it('로딩 중이면 isLoading 이 true 이다', () => {
    mockUseQuery.mockReturnValue({ refetch: jest.fn(), data: undefined, isLoading: true })

    const result = useTodayPage()

    expect(result.isLoading).toBe(true)
  })

  it('selectedDate 기본값은 오늘 날짜이다', () => {
    mockUseQuery.mockReturnValue({
      refetch: jest.fn(),
      data: makeTodayResponse({ viewType: 'EMPTY' }),
      isLoading: false,
    })

    const result = useTodayPage()

    const today = new Date()
    expect(result.selectedDate.toDateString()).toBe(today.toDateString())
  })

  it('weatherInfo 가 있으면 Weather UI 모델로 변환한다', () => {
    mockUseQuery.mockReturnValue({
      refetch: jest.fn(),
      data: makeTodayResponse({
        viewType: 'SINGLE_EVENT_DETAIL',
        eventCodes: ['EVT-1'],
        firstScheduleYmd: todayYmd(),
        weatherInfo: {
          weatherDate: '20260527',
          weatherCondition: 'Clear',
          weatherCategoryCode: 'CLR',
          weatherIconCode: 'SUN',
          currentTempC: 22.4,
          maxTempC: 26.2,
          minTempC: 17.8,
        },
      }),
      isLoading: false,
    })

    const result = useTodayPage()

    expect(result.weather).toEqual({
      categoryCode: 'CLR',
      highTempLabel: '26°',
      lowTempLabel: '18°',
    })
  })

  it('managerContactList 는 EventStaffContact 형태로 어댑트된다', () => {
    mockUseQuery.mockReturnValue({
      refetch: jest.fn(),
      data: {
        viewType: 'SINGLE_EVENT_DETAIL',
        firstEventDday: null,
        eventList: [],
        eventDetail: {
          managerContactList: [
            { contactName: '홍길동', contactNumber: '01012345678' },
            { contactName: '김매니저', contactNumber: '01099998888' },
          ],
        },
      },
      isLoading: false,
    })

    const result = useTodayPage()

    expect(result.managerContacts).toEqual([
      { contactName: '홍길동', contactNumber: '01012345678' },
      { contactName: '김매니저', contactNumber: '01099998888' },
    ])
  })

  it('uniformInfo 가 Option 행으로 노출된다', () => {
    mockUseQuery.mockReturnValue({
      refetch: jest.fn(),
      data: {
        viewType: 'SINGLE_EVENT_DETAIL',
        firstEventDday: null,
        eventList: [],
        eventDetail: {
          managerContactList: [],
          uniformInfo: {
            uniformCategoryName: '단체티',
            selectedUniformOptionNo: 2,
            uniformInputDeadlineDate: '20261231',
            optionList: [
              { uniformOptionNo: 1, optionName: 'S' },
              { uniformOptionNo: 2, optionName: 'M' },
            ],
          },
        },
      },
      isLoading: false,
    })

    const result = useTodayPage()

    expect(result.uniformRows).toEqual([
      {
        title: '단체티',
        option: 'M',
        date: '20261231',
        deadlineYmd: '20261231',
        choices: [
          { value: '1', label: 'S' },
          { value: '2', label: 'M' },
        ],
      },
    ])
  })
})
