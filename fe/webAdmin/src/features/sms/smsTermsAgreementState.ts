export type SmsTermsAgreementState = {
  age14: boolean
  privacyCollect: boolean
  serviceTerms: boolean
  thirdParty: boolean
}

export const smsTermsInitialState: SmsTermsAgreementState = {
  age14: false,
  privacyCollect: false,
  serviceTerms: false,
  thirdParty: false,
}

export const smsTermsAllAccepted = (s: SmsTermsAgreementState): boolean =>
  s.age14 && s.privacyCollect && s.serviceTerms && s.thirdParty
