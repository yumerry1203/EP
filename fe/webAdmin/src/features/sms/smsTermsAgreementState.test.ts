/**
 * smsTermsAgreementState 순수 함수 테스트
 *
 * 검증 범위:
 *  - smsTermsAllAccepted: 모두 true → true
 *  - smsTermsAllAccepted: 하나라도 false → false
 *  - smsTermsAllAccepted: initialState → false
 */
import {
  type SmsTermsAgreementState,
  smsTermsAllAccepted,
  smsTermsInitialState,
} from './smsTermsAgreementState'

describe('smsTermsAllAccepted', () => {
  it('모든 항목이 true 이면 true 를 반환한다', () => {
    const all: SmsTermsAgreementState = {
      age14: true,
      privacyCollect: true,
      serviceTerms: true,
      thirdParty: true,
    }
    expect(smsTermsAllAccepted(all)).toBe(true)
  })

  it('age14 가 false 이면 false 를 반환한다', () => {
    expect(
      smsTermsAllAccepted({
        age14: false,
        privacyCollect: true,
        serviceTerms: true,
        thirdParty: true,
      })
    ).toBe(false)
  })

  it('privacyCollect 가 false 이면 false 를 반환한다', () => {
    expect(
      smsTermsAllAccepted({
        age14: true,
        privacyCollect: false,
        serviceTerms: true,
        thirdParty: true,
      })
    ).toBe(false)
  })

  it('serviceTerms 가 false 이면 false 를 반환한다', () => {
    expect(
      smsTermsAllAccepted({
        age14: true,
        privacyCollect: true,
        serviceTerms: false,
        thirdParty: true,
      })
    ).toBe(false)
  })

  it('thirdParty 가 false 이면 false 를 반환한다', () => {
    expect(
      smsTermsAllAccepted({
        age14: true,
        privacyCollect: true,
        serviceTerms: true,
        thirdParty: false,
      })
    ).toBe(false)
  })

  it('smsTermsInitialState (모두 false) 이면 false 를 반환한다', () => {
    expect(smsTermsAllAccepted(smsTermsInitialState)).toBe(false)
  })
})
