/**
 * [DEV 약관 내용 오버레이] 약관 전문 HTML(회원가입 동의·재동의·서비스약관 페이지 공용) — termsCode 별 FE 보유본.
 *
 * 서버 `signup/getTermsList` 가 새 약관 전문(content)을 내려주기 전까지 FE 가 임시로 보유한다.
 * 각 `.html` 은 서버 `content` 필드(HTML 문자열)로 그대로 전달 가능한 형식이며,
 * 추후 에디터/백엔드가 동일 HTML 을 서버에 적재하면 이 파일과 `content/` 디렉터리를 제거하면 된다.
 *
 * 소비처는 서버 content 보다 이 오버레이를 우선 사용하고, 없으면 서버 content 로 폴백한다.
 */
import MARKETING from './content/MARKETING.html?raw'
import PERSONAL_INFO from './content/PERSONAL_INFO.html?raw'
import SENSITIVE_INFO from './content/SENSITIVE_INFO.html?raw'
import SERVICE_USE from './content/SERVICE_USE.html?raw'
import THIRD_PARTY_PROVISION from './content/THIRD_PARTY_PROVISION.html?raw'

/** termsCode → 약관 전문 HTML (서버 content 와 동일 형식) */
const TERMS_CONTENT_OVERRIDE: Record<string, string> = {
  SERVICE_USE,
  PERSONAL_INFO,
  THIRD_PARTY_PROVISION,
  SENSITIVE_INFO,
  MARKETING,
}

/** termsCode 에 해당하는 FE 보유 약관 전문 HTML 반환 (없으면 undefined → 서버 content 폴백) */
export const getTermsContentOverrideHtml = (termsCode: string | undefined): string | undefined =>
  termsCode ? TERMS_CONTENT_OVERRIDE[termsCode] : undefined
