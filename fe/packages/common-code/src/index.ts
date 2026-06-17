/**
 * @repo/common-code — 공통코드 상태 관리 공유 패키지
 *
 * 모노레포 양 앱(webAdmin / appUser) 공용:
 * - HTTP/타입 = @repo/api/common-code
 * - 상태/훅  = @repo/common-code (이 패키지)
 *
 * 사용처는 본인 앱의 인증 게이트와 연동된 Provider 안에서
 * fetchCommonCodes() 를 호출하면 된다 (각 앱이 본인 authStore 에 맞춰 작성).
 */
export {
  type CommonCodeActions,
  type CommonCodeItem,
  type CommonCodeMap,
  type CommonCodeState,
  type CommonCodeType,
  useCommonCodeStore,
} from './store'

export { fetchCommonCodes, refresh, refreshAndReload, resetCommonCodes } from './actions'

export { type CodeListItem, useCodeList } from './useCodeList'
