import { renderHook } from '@testing-library/react'

import { useOptionScheduleTargetStageCandidates } from '@/features/event/schedule/option-schedule/useOptionScheduleTargetStageCandidates'

const mockUseGetEventParticipantList = jest.fn()

jest.mock('@/entities/event/member/useGetEventParticipantList', () => ({
  useGetEventParticipantList: (params: unknown) => mockUseGetEventParticipantList(params),
}))

jest.mock('@repo/common-code', () => ({
  useCodeList: (codeType: string) => ({
    map: codeType === 'OFFICE_POSITION' ? { MGR: '과장' } : { TL: '팀장' },
  }),
}))

describe('useOptionScheduleTargetStageCandidates', () => {
  beforeEach(() => jest.clearAllMocks())

  it('open=false면 eventCode를 비워 조회를 막는다', () => {
    mockUseGetEventParticipantList.mockReturnValue({ data: undefined, isLoading: false })
    renderHook(() =>
      useOptionScheduleTargetStageCandidates({ eventCode: 'E0000001', open: false })
    )
    expect(mockUseGetEventParticipantList).toHaveBeenCalledWith(
      expect.objectContaining({ eventCode: '' })
    )
  })

  it('open=true면 eventCode·pageSize 1000으로 조회하고 officePosition/officeDuty를 codeName으로 fold', () => {
    mockUseGetEventParticipantList.mockReturnValue({
      data: {
        list: [
          {
            userCode: 'U0000001',
            nickname: '홍길동',
            orgnzName: '개발팀',
            officePosition: 'MGR',
            officeDuty: 'TL',
          },
          {
            userCode: 'U0000002',
            nickname: null,
            orgnzName: '기획팀',
            officePosition: 'MGR',
            officeDuty: '',
          },
        ],
        totalCount: 2,
      },
      isLoading: false,
    })

    const { result } = renderHook(() =>
      useOptionScheduleTargetStageCandidates({ eventCode: 'E0000001', open: true })
    )

    expect(mockUseGetEventParticipantList).toHaveBeenCalledWith(
      expect.objectContaining({ eventCode: 'E0000001', pageNum: 1, pageSize: 1000 })
    )
    expect(result.current.candidates).toEqual([
      {
        userClientNo: 0,
        userCode: 'U0000001',
        nickname: '홍길동',
        orgnzName: '개발팀',
        officePosition: '과장 / 팀장',
      },
      {
        userClientNo: 0,
        userCode: 'U0000002',
        nickname: '',
        orgnzName: '기획팀',
        officePosition: '과장',
      },
    ])
  })
})
