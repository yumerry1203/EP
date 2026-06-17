import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

import {
  mapOptionScheduleTargetToParticipantInfo,
  useOptionScheduleTargetManagement,
} from '@/features/event/schedule/option-schedule/useOptionScheduleTargetManagement'

const mockAlertSuccess = jest.fn()
const mockGetCandidateList = jest.fn()
const mockGetRegisteredList = jest.fn()
const mockGetSetData = jest.fn()
const mockUpdateSet = jest.fn()

jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({
    alert: {
      success: mockAlertSuccess,
    },
  }),
}))

jest.mock('@repo/api/event-option-schedule', () => ({
  getEventOptionScheduleTargetCandidateList: (...args: unknown[]) => mockGetCandidateList(...args),
  getEventOptionScheduleTargetRegisteredList: (...args: unknown[]) =>
    mockGetRegisteredList(...args),
  getEventOptionScheduleSet: (...args: unknown[]) => mockGetSetData(...args),
  updateEventOptionScheduleSet: (...args: unknown[]) => mockUpdateSet(...args),
}))

const MOCK_SET_DATA = {
  optionScheduleNo: 100,
  optionScheduleCode: 'O0000001',
  eventCode: 'E0000001',
  eventNo: 1,
  eventDate: '20260101',
  optionScheduleName: '테스트 세트',
  allTargetYn: 'N',
  startDatetime: '202601010900',
  endDatetime: '202601011800',
  registrationDeadlineDate: '20251231',
  shareYn: 'N',
  targetCount: 2,
  activeItemCount: 1,
  requiresAutoAssignConfigYn: 'N',
}

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

describe('mapOptionScheduleTargetToParticipantInfo', () => {
  it('Target DTO를 ParticipantInfo로 매핑한다', () => {
    expect(
      mapOptionScheduleTargetToParticipantInfo({
        userCode: 'U0000001',
        participantName: '홍길동',
        orgnzName: '개발팀',
        officePosition: 'P03',
        registeredYn: 'Y',
        disabledYn: 'N',
      })
    ).toEqual({
      userClientNo: 0,
      userCode: 'U0000001',
      nickname: '홍길동',
      orgnzName: '개발팀',
      officePosition: 'P03',
      officeDuty: undefined,
      disabled: false,
    })
  })

  it('disabledYn==="Y"는 disabled:true로 매핑한다 (좌측 체크박스 비활성)', () => {
    expect(
      mapOptionScheduleTargetToParticipantInfo({
        userCode: 'U0000003',
        participantName: '비활성',
        registeredYn: 'N',
        disabledYn: 'Y',
        disabledReason: '동일 회사 미가입',
      }).disabled
    ).toBe(true)
  })
})

describe('useOptionScheduleTargetManagement', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockGetCandidateList.mockResolvedValue({
      list: [
        {
          userCode: 'U0000001',
          participantName: 'A',
          orgnzName: '팀1',
          registeredYn: 'N',
          disabledYn: 'N',
        },
      ],
      totalCount: 1,
    })
    mockGetRegisteredList.mockResolvedValue({
      list: [
        {
          userCode: 'U0000002',
          participantName: 'B',
          orgnzName: '팀2',
          registeredYn: 'Y',
          disabledYn: 'N',
        },
      ],
      totalCount: 1,
    })
    mockGetSetData.mockResolvedValue(MOCK_SET_DATA)
    mockUpdateSet.mockResolvedValue(undefined)
  })

  it('open=false이면 Target API를 호출하지 않는다', () => {
    renderHook(
      () =>
        useOptionScheduleTargetManagement({
          optionScheduleNo: 100,
          open: false,
          onSuccess: jest.fn(),
        }),
      { wrapper: createWrapper() }
    )

    expect(mockGetCandidateList).not.toHaveBeenCalled()
    expect(mockGetRegisteredList).not.toHaveBeenCalled()
  })

  it('open=true이면 후보·등록 Target API를 조회한다', async () => {
    const { result } = renderHook(
      () =>
        useOptionScheduleTargetManagement({
          optionScheduleNo: 100,
          open: true,
          onSuccess: jest.fn(),
        }),
      { wrapper: createWrapper() }
    )

    await waitFor(() => {
      expect(result.current.allParticipants).toHaveLength(1)
      expect(result.current.initialScheduleParticipants).toHaveLength(1)
    })

    expect(mockGetCandidateList).toHaveBeenCalledWith({
      optionScheduleNo: 100,
      pageNum: 0,
      pageSize: 0,
    })
    expect(mockGetRegisteredList).toHaveBeenCalledWith({
      optionScheduleNo: 100,
      pageNum: 0,
      pageSize: 0,
    })
  })

  it('save는 updateEventOptionScheduleSet에 세트 데이터와 userCode 목록을 전달한다', async () => {
    const onSuccess = jest.fn()
    const { result } = renderHook(
      () =>
        useOptionScheduleTargetManagement({
          optionScheduleNo: 100,
          open: true,
          onSuccess,
        }),
      { wrapper: createWrapper() }
    )

    await waitFor(() => expect(result.current.isLoadingParticipants).toBe(false))

    await act(async () => {
      await result.current.save(['U0000001', 'U0000002'])
    })

    expect(mockUpdateSet).toHaveBeenCalledWith({
      optionScheduleNo: 100,
      eventDate: '20260101',
      optionScheduleName: '테스트 세트',
      allTargetYn: 'N',
      startDatetime: '202601010900',
      endDatetime: '202601011800',
      registrationDeadlineDate: '20251231',
      guideMessage: undefined,
      targetUserCodeList: ['U0000001', 'U0000002'],
    })
    expect(mockAlertSuccess).toHaveBeenCalledWith('접수 대상자 수정이 완료되었습니다.')
    expect(onSuccess).toHaveBeenCalled()
  })
})
