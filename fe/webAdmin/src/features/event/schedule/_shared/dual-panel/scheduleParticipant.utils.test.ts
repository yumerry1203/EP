import {
  mergeSelectedIntoSchedule,
  participantRowKey,
} from '@/features/event/schedule/_shared/dual-panel/scheduleParticipant.utils'
import type { ParticipantInfo } from '@/features/event/schedule/types'

const p = (userCode: string, userClientNo: number): ParticipantInfo => ({
  userCode,
  userClientNo,
  nickname: userCode,
  orgnzName: '조직',
})

describe('mergeSelectedIntoSchedule', () => {
  it('좌측 선택이 없으면 우측 목록을 그대로 반환한다', () => {
    const right = [p('U1', 1)]
    expect(mergeSelectedIntoSchedule(right, [p('U2', 2)], new Set())).toEqual(right)
  })

  it('좌측 선택을 우측에 병합하고 중복 userCode는 제외한다', () => {
    const right = [p('U1', 1)]
    const left = [p('U1', 1), p('U2', 2), p('U3', 3)]
    const selected = new Set([participantRowKey(p('U1', 1)), participantRowKey(p('U2', 2))])

    expect(mergeSelectedIntoSchedule(right, left, selected)).toEqual([p('U1', 1), p('U2', 2)])
  })
})
