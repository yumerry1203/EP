import { QueryClient } from '@tanstack/react-query'

import {
  eventsParticipantDetailQueryKey,
  eventsParticipantSelfQueryKey,
} from '@/entities/event/queryKeys'
import { invalidateUniformQueries } from '@/entities/event/uniformMutation'

describe('invalidateUniformQueries', () => {
  it('today + 참가자 상세 + 참가자 self 쿼리를 무효화한다', () => {
    const qc = new QueryClient()
    const spy = jest.spyOn(qc, 'invalidateQueries')

    invalidateUniformQueries(qc, { eventCode: 'EVT1', userClientNo: 10, userCode: 'U1' })

    expect(spy).toHaveBeenCalledWith({ queryKey: ['today'] })
    expect(spy).toHaveBeenCalledWith({ queryKey: eventsParticipantDetailQueryKey('EVT1', 10) })
    expect(spy).toHaveBeenCalledWith({ queryKey: eventsParticipantSelfQueryKey('EVT1', 'U1') })
    expect(spy).toHaveBeenCalledTimes(3)
  })
})
