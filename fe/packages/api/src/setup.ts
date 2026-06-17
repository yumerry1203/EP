import type { ClientType, ApiVersion } from './config'
import type { ApiError } from './types/api'

export interface ApiSetupConfig {
  /**
   * 클라이언트 타입. 환경변수로 명시하는 것을 권장.
   * - webAdmin: VITE_APP_PLATFORM=web (기본값)
   * - appUser: EXPO_PUBLIC_APP_PLATFORM=app (기본값)
   * - typeof document 자동 감지는 SSR·RN Web에서 오동작 가능 → env 사용 권장
   */
  clientType: ClientType
  baseURL: string
  version?: ApiVersion

  getAccessToken: () => string | null | Promise<string | null>
  getRefreshToken: () => string | null | Promise<string | null>
  /**
   * refresh 실패 직후(동기) RT 스냅샷 — `getRefreshToken()`을 에러 경로에서 재Await하지 않고
   * 다탭·persist 반영 여부를 판별할 때 사용. webAdmin: `pickRefreshTokenForApi`+디스크 RT와 동일 규칙 권장.
   * 미설정 시 refresh.ts의 RT 불일치 조기 `SESSION_SUPERSEDED` 분기는 생략(appUser 등).
   */
  peekRefreshTokenForSupersedeCheck?: () => string | null
  setTokens: (at: string, rt: string) => void | Promise<void>
  clearTokens: (context?: { lastRefreshTokenUsed?: string | null }) => void | Promise<void>
  onAuthError: (error?: ApiError) => void | Promise<void>

  /**
   * `/session/refresh` 호출·`getRefreshToken`~`setTokens` 직렬화 (다 탭·동시 진입 완화).
   * 미설정 시 인자 함수를 그대로 실행한다.
   * webAdmin: `navigator.locks` + in-flight 단일화 권장 — `fe/webAdmin/src/app/api/setup.ts` 참고.
   */
  wrapTokenRefreshExecution?: <T>(fn: () => Promise<T>) => Promise<T>

  /**
   * 진행 중 요청 취소용. 반환 signal을 axios `config.signal`에 합친다 (로그아웃·세션 교체).
   * webAdmin: `auth/requestScope.getApiRequestAbortSignal`
   */
  getRequestAbortSignal?: () => AbortSignal

  /**
   * `getRequestAbortSignal`과 **합치지 않을** URL 패턴(`isMatchedPath` segment 규칙).
   * 다른 탭 `localStorage`→`clearAuth`·abort 시, 진행 중인 POST /login 이 ERR_CANCELED로 끊기는 것을 막는다.
   * `session/refresh` 등은 합쳐야 로그아웃 시 in-flight 취소가 되므로 `publicPaths`와 별도 목록.
   * @default ['login']
   */
  noGlobalRequestAbortPaths?: string[]

  /**
   * 요청 발송 시점 세대. 응답 수신 시 `getAuthEpoch()`와 다르면 성공 응답도 폐기 (늦은 응답 방지).
   */
  getAuthEpoch?: () => number

  /** 공개 API — JWT 에러 시 리프레시 없이 에러 그대로 반환 */
  publicPaths?: string[]

  /** 리프레시·리다이렉트 없이 에러만 반환 (백엔드 임시 우회) */
  skipPaths?: string[]

  /** 403 Forbidden 처리 (webAdmin: /error/403, appUser: 미사용) */
  onForbidden?: () => void

  /**
   * 클라이언트 타임존 반환. 설정 시 모든 요청에 `X-Client-Timezone` 헤더 자동 주입.
   * appUser 전용 — 해외 사용자의 로컬 시간대를 서버에 전달.
   * @example () => 'Asia/Seoul'
   */
  getClientTimezone?: () => string | null
}

/**
 * 공개 API 경로 — JWT 에러 시 refresh 없이 에러만 반환
 *
 * 'login'은 POST /{clientType}/v1/login (로그인 자체) 전용.
 * session/*, getUserContext, getSelectClient, getSwitchClient, refresh는
 * 모두 session/ 네임스페이스로 분리되어 여기에 포함하지 않음.
 * → isMatchedPath()의 segment 매칭으로 'login' 과매칭 방지 적용됨.
 */
export const DEFAULT_PUBLIC_PATHS = [
  'mobileAuth/',
  'signup/',
  'account/getFindId',
  'account/updateResetPassword',
  'login',
  'invite/getInviteInfo',
  'invite/updateAcceptInviteNoAuth',
  'invite/updateRejectInviteNoAuth',
  'invite/insertSignup',
]

const DEFAULT_NO_GLOBAL_REQUEST_ABORT_PATHS = ['login'] as const

type ResolvedConfig = Omit<ApiSetupConfig, 'version'> & {
  version: ApiVersion
  noGlobalRequestAbortPaths: string[]
}

let _config: ResolvedConfig | null = null

export const setupApi = (config: ApiSetupConfig): void => {
  _config = {
    ...config,
    clientType: config.clientType,
    publicPaths: config.publicPaths ?? DEFAULT_PUBLIC_PATHS,
    skipPaths: config.skipPaths ?? [],
    noGlobalRequestAbortPaths: config.noGlobalRequestAbortPaths ?? [
      ...DEFAULT_NO_GLOBAL_REQUEST_ABORT_PATHS,
    ],
    version: config.version ?? 'v1',
  }
}

export const getApiConfig = (): ResolvedConfig => {
  if (!_config) throw new Error('@repo/api: setupApi()를 먼저 호출해야 합니다.')
  return _config
}
