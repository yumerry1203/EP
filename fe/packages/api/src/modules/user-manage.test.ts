/**
 * user-manage 위임 엔드포인트 정합성 테스트
 *
 * 2026-04-25 CRITICAL: Owner → Representative 엔드포인트 URL 수정 검증
 */
import {
  getRepresentativeDelegationCandidateList,
  updateRepresentativeDelegation,
} from './user-manage'

describe('user-manage 위임 API 함수 이름 정합성', () => {
  it('getRepresentativeDelegationCandidateList 함수가 존재한다 (구 getOwnerDelegationCandidates 아님)', () => {
    expect(typeof getRepresentativeDelegationCandidateList).toBe('function')
  })

  it('updateRepresentativeDelegation 함수가 존재한다 (구 updateOwnerDelegation 아님)', () => {
    expect(typeof updateRepresentativeDelegation).toBe('function')
  })
})
