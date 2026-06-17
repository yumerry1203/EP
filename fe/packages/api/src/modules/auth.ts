import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'
import type { TermsReagreeItem } from './terms'

// ─── 공통 타입 ───────────────────────────────────────────────────────────────

/** 공통코드 ROLE codeId — 로그인·세션 `userRole` 등 서버 응답은 한 글자(O/R/A/U/P) */
export const USER_ROLE_CODES = ['O', 'R', 'A', 'U', 'P'] as const
export type UserRoleCode = (typeof USER_ROLE_CODES)[number]

/**
 * Step 3 — 행사 참가 응답 codeId
 *  - P  (PARTICIPATE) 참가
 *  - NP (NOT_PARTICIPATE) 불참
 *  - L  (LATER) 나중에 선택
 */
export const PARTICIPATION_CHOICES = ['P', 'NP', 'L'] as const
export type ParticipationChoice = (typeof PARTICIPATION_CHOICES)[number]

export interface LoginClientItem {
  userClientNo: number
  userNo: number
  userCode: string
  clientNo: number
  clientCode: string
  clientName: string
  /** 공통코드 ROLE codeId (O/R/A/U/P) */
  userRole: UserRoleCode
  /** 역할 한글 라벨 (조직 선택·배지 표시용) */
  userRoleName: string
  /** 멤버십 상태 등 — getMyInfo.clientList.membershipStatus 과 동일 필드명 */
  membershipStatus?: string
  /** 초대 상태 — 공통코드 ACCEPT_STATUS codeId (W=대기/A=수락/R=거절/E=만료) */
  inviteStatus: 'A' | 'W' | 'R' | 'E'
  /** 소속 조직명 — getMyInfo.orgnzName 과 동일 */
  orgnzName: string
  userName: string
  email?: string
  gender?: string
  mobileNo?: string
  /** 가입일자 (YYYY.MM.DD) — 가입 건만 */
  regAt?: string
  /** 초대번호 — 초대 건만 (수락·거절 API 요청용) */
  userInviteNo?: number | null
  /** 초대 토큰 만료일 (YYYYMMDD 등) — 초대 건만 */
  tokenExpireDate?: string | null
}

// ─── Step 기반 로그인 응답 타입 (2026-03-31, login-step-design.md) ──────────

/** Step 2: 회사 선택 데이터 */
export interface ClientSelectStepData {
  clientList: LoginClientItem[]
}

/** Step 3: 행사 참가 응답 대기 데이터 */
export interface PendingEventStepData {
  eventCode: string
  eventTitle: string
  startDate: string
  endDate: string
  eventLocation: string
  /** O: 행사 운영자 / P: 참가자 */
  eventRole: 'O' | 'P'
  nickname: string
  uniformCollectYn: 'Y' | 'N'
  /** 남은 미응답 행사 수 (UX: "남은 미응답 행사 N건") */
  remainingEventCount: number
}

export interface UniformOptionItem {
  uniformOptionNo: number
  optionName: string
  sortOrder: number
}

/** Step 4: 단체복 옵션 선택 데이터 */
export interface UniformOptionStepData {
  eventCode: string
  eventTitle: string
  uniformCategoryName: string
  uniformInputDeadlineDate: string
  optionList: UniformOptionItem[]
}

/** Step 5: 옵션일정 항목의 세부 일정 (loginController 2026-06-02: boardingDeadlineTime 추가) */
export interface ScheduleOptionDetail {
  optionScheduleDetailNo: number
  startDatetime: string
  endDatetime: string
  scheduleType: string
  departurePlaceName: string
  arrivalPlaceName: string
  operatorNoticeContent: string
  allNoticeContent: string
  /** 이동(MV) 일정의 탑승 마감 시각 (HHMM 4자리, 비이동 또는 교통수단 미등록 시 null) */
  boardingDeadlineTime?: string | null
}

export interface ScheduleOptionItem {
  optionScheduleItemNo: number
  itemName: string
  startDatetime: string
  endDatetime: string
  maxParticipantCount: number
  currentParticipantCount: number
  cancelYn: string
  detailList: ScheduleOptionDetail[]
}

/** Step 5: 옵션일정 선택 데이터 */
export interface ScheduleOptionStepData {
  optionScheduleNo: number
  eventCode: string
  eventTitle: string
  eventDate: string
  optionScheduleName: string
  registrationDeadlineDate: string
  guideMessage: string
  itemList: ScheduleOptionItem[]
  /** 남은 미선택 옵션일정 세트 수 */
  remainingOptionScheduleCount: number
  /** 전체 대상 여부 (Y/N) */
  allTargetYn: string
}

/**
 * Step 99: 로그인 완료 데이터 
 * orgnzName·termsReagreeRequired·reagreeTermsList 는 서버가 항상 내려주지만,
 * 소비처 방어적 처리(`?? []`·`=== true`) 및 mock 호환을 위해 optional 유지.
 */
export interface LoginCompleteStepData {
  userNo: number
  userCode: string
  email: string
  userName: string
  userClientNo: number
  clientNo: number
  clientCode: string
  clientName: string
  orgnzName?: string
  userRole: UserRoleCode
  termsReagreeRequired?: boolean
  reagreeTermsList?: TermsReagreeItem[]
}

export type LoginStepNo = 2 | 3 | 4 | 5 | 99

/**
 * 로그인 단계 통일 응답 (LoginStepResolverV1 기반, 2026-03-31)
 *
 * `stepNo`는 앱(appUser) 플로우 분기용으로 서버가 내려줄 수 있으며, **웹(webAdmin)에서는 사용하지 않는다.**
 * 웹은 `tempToken`·`accessToken`·`stepData` 형태로 판별한다.
 *
 * | stepNo (앱용) | stepData 타입              | 토큰           |
 * |--------------|---------------------------|----------------|
 * | 2            | ClientSelectStepData      | tempToken      |
 * | 3            | PendingEventStepData      | accessToken+RT |
 * | 4            | UniformOptionStepData     | accessToken+RT |
 * | 5            | ScheduleOptionStepData    | accessToken+RT |
 * | 99           | LoginCompleteStepData     | accessToken+RT |
 */
export interface LoginStepResponseV1 {
  /**
   * 단계 번호 — 서버는 항상 반환하지만 webAdmin 소비처 호환을 위해 optional 유지.
   * appUser(moggoji)에서는 applyAppLoginStepResult 등에서 stepNo 기반 분기.
   */
  stepNo?: LoginStepNo
  stepData:
    | ClientSelectStepData
    | PendingEventStepData
    | UniformOptionStepData
    | ScheduleOptionStepData
    | LoginCompleteStepData
  /** JWT (회사 1개 / step 2 완료 / step 3~5 / step 99) */
  accessToken?: string
  refreshToken?: string
  expiresInSeconds?: number
  issuedAt?: string
  /** TEMP 토큰 (step 2: 회사 2개 이상) */
  tempToken?: string
  tempTokenExpiresInSeconds?: number
}

/**
 * stepData가 ClientSelectStepData(회사 선택 단계)인지 판별
 * @param data - 로그인 단계 응답의 stepData
 * @returns data가 ClientSelectStepData이면 true
 */
export const isClientSelectStepData = (
  data: LoginStepResponseV1['stepData']
): data is ClientSelectStepData => {
  return (
    typeof data === 'object' &&
    data !== null &&
    'clientList' in data &&
    Array.isArray((data as ClientSelectStepData).clientList)
  )
}

/**
 * stepData가 LoginCompleteStepData(로그인 완료 단계)인지 판별
 * @param data - 로그인 단계 응답의 stepData
 * @returns data가 LoginCompleteStepData이면 true
 */
export const isLoginCompleteStepData = (
  data: LoginStepResponseV1['stepData']
): data is LoginCompleteStepData => {
  return (
    typeof data === 'object' &&
    data !== null &&
    'userNo' in data &&
    'email' in data &&
    'clientNo' in data &&
    'userRole' in data
  )
}

/**
 * Step 3: 단일 행사 객체(PendingEventStepData)에서 대기 행사 목록 추출.
 * 서버는 한 번에 한 행사씩 내려주며(`remainingEventCount`로 잔여 수 표기), 소비처는 배열로 다룬다.
 * @param stepData - 로그인 단계 응답의 stepData
 * @returns 대기 중인 행사 목록 (없으면 빈 배열)
 */
export const getPendingEventsFromStepData = (
  stepData: LoginStepResponseV1['stepData']
): PendingEventStepData[] => {
  if (typeof stepData !== 'object' || stepData === null) return []
  // eventLocation·nickname 은 PendingEventStepData 고유 필드 — Step4/5(eventCode·eventTitle 보유)와 구분
  if ('eventLocation' in stepData && 'nickname' in stepData) {
    return [stepData as PendingEventStepData]
  }
  return []
}

/**
 * stepData가 UniformOptionStepData(단체복 옵션 선택 단계)인지 판별
 * @param data - 로그인 단계 응답의 stepData
 * @returns data가 UniformOptionStepData이면 true
 */
export const isUniformOptionStepData = (
  data: LoginStepResponseV1['stepData']
): data is UniformOptionStepData => {
  return (
    typeof data === 'object' && data !== null && 'optionList' in data && 'uniformCategoryName' in data
  )
}

/**
 * stepData가 ScheduleOptionStepData(옵션일정 선택 단계)인지 판별
 * @param data - 로그인 단계 응답의 stepData
 * @returns data가 ScheduleOptionStepData이면 true
 */
export const isScheduleOptionStepData = (
  data: LoginStepResponseV1['stepData']
): data is ScheduleOptionStepData => {
  return (
    typeof data === 'object' && data !== null && 'itemList' in data && 'optionScheduleName' in data
  )
}

/**
 * 서버가 `stepNo`를 생략한 경우 stepData·토큰으로 추정 (앱 클라이언트 보조).
 * 웹(web) 클라이언트는 stepNo를 쓰지 않고 tempToken/accessToken 분기만 유지하는 것을 권장.
 * @param response - 로그인 단계 응답 전체
 * @returns 추정된 stepNo (판별 불가 시 undefined)
 */
export const inferLoginStepNo = (response: LoginStepResponseV1): LoginStepNo | undefined => {
  if (response.stepNo != null) return response.stepNo
  if (response.tempToken) return 2
  const { stepData } = response
  if (response.accessToken && isClientSelectStepData(stepData)) return 2
  if (response.accessToken && isLoginCompleteStepData(stepData)) return 99
  if (response.accessToken && getPendingEventsFromStepData(stepData).length > 0) return 3
  if (response.accessToken && isUniformOptionStepData(stepData)) return 4
  if (response.accessToken && isScheduleOptionStepData(stepData)) return 5
  return undefined
}

// ─── 사용자 컨텍스트 타입 ────────────────────────────────────────────────────

export interface UserContextUser {
  userNo: number
  userClientNo: number
  userCode: string
  email: string
  userName: string
  gender?: 'M' | 'F' | null
  mobileNo?: string | null
  userRole: UserRoleCode
  /** 소속 조직 번호 (sessionController 2026-03-30 추가) */
  orgnzNo?: number
  orgnzName?: string
  orgnzFullName?: string
}

export interface UserContextClient {
  clientNo: number
  clientCode: string
  clientName: string
}

export interface UserContextClientItem {
  clientNo: number
  clientCode: string
  clientName: string
  current: boolean
}

export interface UserContextResponse {
  currentUser: UserContextUser
  currentClient: UserContextClient
  clientList: UserContextClientItem[]
}

// ─── 토큰 갱신 응답 타입 ─────────────────────────────────────────────────────

/**
 * POST /session/refresh 응답 (sessionController.html §3 토큰 갱신)
 * 서버는 LoginResponseV1 포맷으로 반환 (type: 'LOGIN_COMPLETE').
 * 인터셉터는 accessToken / refreshToken 만 추출하며 나머지 필드는 무시.
 * LoginStepResponseV1과 완전히 다른 구조 — 혼용 금지
 */
export interface TokenRefreshResponse {
  type: 'LOGIN_COMPLETE'
  accessToken: string
  refreshToken: string
  expiresInSeconds: number
  issuedAt: string
}

// ─── API 함수 ────────────────────────────────────────────────────────────────

/**
 * 디바이스 정보 (loginController 2026-05-29 — login/회사선택/회사전환 공유)
 * `deviceId`가 세션·TEMP 토큰 키. 나머지는 선택(서버 optional).
 */
export interface LoginDeviceInfoDto {
  /** OS 네이티브 ID (Android ANDROID_ID / iOS identifierForVendor) */
  deviceId?: string
  /** 공통코드 PLATFORM: AOS / IOS */
  platformCode?: string
  /** FCM registration token (max 512) */
  fcmToken?: string
  deviceModel?: string
  appVersion?: string
}

/** 로그인 요청 옵션 (앱은 deviceId 필수 권장 — `deviceInfo.deviceId`로 전송) */
export interface LoginCallOptions {
  /** 단축 — `deviceInfo.deviceId` 로 래핑됨 */
  deviceId?: string
  /** 디바이스 추가 정보 (platformCode·fcmToken 등). 지정 시 deviceId와 병합 */
  deviceInfo?: LoginDeviceInfoDto
  forceLogin?: boolean
}

const buildDeviceInfo = (
  options?: LoginCallOptions
): LoginDeviceInfoDto | undefined => {
  if (!options?.deviceId && !options?.deviceInfo) return undefined
  return { ...options.deviceInfo, ...(options.deviceId !== undefined && { deviceId: options.deviceId }) }
}

/**
 * POST /{clientType}/v1/login
 * @param email - 로그인 이메일
 * @param password - 비밀번호
 * @param options - 로그인 옵션 (deviceId/deviceInfo, forceLogin)
 * @returns 로그인 단계 응답
 */
export const login = (
  email: string,
  password: string,
  options?: LoginCallOptions
): Promise<LoginStepResponseV1> => {
  const deviceInfo = buildDeviceInfo(options)
  return apiPost('/login', {
    email,
    password,
    ...(options?.forceLogin !== undefined && { forceLogin: options.forceLogin }),
    ...(deviceInfo !== undefined && { deviceInfo }),
  })
}

/**
 * POST /{clientType}/v1/loginToken — 저장된 AT(Bearer)로 토큰 재인증 (자동 로그인 Cold Start)
 * 요청은 `{ deviceId }` 만 (email/password 없음). Bearer accessToken 은 http client 가 자동 주입.
 * @param deviceId - OS 네이티브 디바이스 ID
 * @returns 로그인 단계 응답 (`/login`과 동일 LoginStepResponseV1)
 */
export const loginToken = (deviceId: string): Promise<LoginStepResponseV1> =>
  apiPost('/loginToken', { deviceId })

/**
 * POST /{clientType}/v1/session/getUserContext — 사용자 컨텍스트 조회
 * @returns 사용자·회사 컨텍스트 정보
 */
export const getUserContext = (): Promise<UserContextResponse> =>
  apiPost('/session/getUserContext')

/**
 * POST /{clientType}/v1/step/getSelectClient — 회사 선택 (TEMP_TOKEN)
 * 기존 /session/getSelectClient에서 이관 (2026-03-31)
 * @param clientNo - 선택할 회사 번호
 * @param options - 선택 옵션 (forceLogin)
 * @returns 로그인 단계 응답
 */
export const getSelectClient = (
  clientNo: number,
  options?: { forceLogin?: boolean }
): Promise<LoginStepResponseV1> =>
  apiPost('/step/getSelectClient', {
    clientNo,
    ...(options?.forceLogin !== undefined && { forceLogin: options.forceLogin }),
  })

/**
 * POST /{clientType}/v1/step/getSwitchClient — 로그인 상태에서 회사 전환 (ACCESS_TOKEN)
 * 기존 /session/getSwitchClient에서 이관 (2026-03-31)
 *
 * `ClientSwitchRequestV1`은 login/selectClient와 달리 **top-level `deviceId`** 와
 * `deviceInfo` 를 모두 받는다 (OAS 비대칭). 서버 핸들러가 어느 쪽을 읽어도 동작하도록
 * 둘 다 전송한다 — top-level `deviceId` 누락 시 31020(기기 정보 확인 불가) 발생.
 * @param clientNo - 전환할 회사 번호
 * @param options - 전환 옵션 (deviceId/deviceInfo, forceLogin)
 * @returns 로그인 단계 응답
 */
export const getSwitchClient = (
  clientNo: number,
  options?: LoginCallOptions
): Promise<LoginStepResponseV1> => {
  const deviceInfo = buildDeviceInfo(options)
  return apiPost('/step/getSwitchClient', {
    clientNo,
    ...(deviceInfo?.deviceId && { deviceId: deviceInfo.deviceId }),
    ...(deviceInfo !== undefined && { deviceInfo }),
    ...(options?.forceLogin !== undefined && { forceLogin: options.forceLogin }),
  })
}

/**
 * POST /{clientType}/v1/step/updateEventParticipation — 행사 참가 응답 (ACCESS_TOKEN, Step 3)
 * participationStatus: P(참가), NP(불참), L(나중에선택)
 * @param eventCode - 행사코드
 * @param participationStatus - 참가 응답 코드 (P/NP/L)
 * @returns 로그인 단계 응답
 */
export const updateEventParticipation = (
  eventCode: string,
  participationStatus: ParticipationChoice
): Promise<LoginStepResponseV1> =>
  apiPost('/step/updateEventParticipation', { eventCode, participationStatus })

/**
 * POST /{clientType}/v1/step/updateParticipantUniform — 단체복 옵션 선택 (ACCESS_TOKEN, Step 4)
 * @param eventCode - 행사코드
 * @param uniformOptionNo - 선택할 단체복 옵션 번호
 * @returns 로그인 단계 응답
 */
export const updateParticipantUniform = (
  eventCode: string,
  uniformOptionNo: number
): Promise<LoginStepResponseV1> =>
  apiPost('/step/updateParticipantUniform', { eventCode, uniformOptionNo })

/**
 * POST /{clientType}/v1/step/updateScheduleOption — 옵션일정 선택 (ACCESS_TOKEN, Step 5)
 * @param optionScheduleNo - 옵션일정 번호
 * @param optionScheduleItemNo - 선택할 옵션일정 항목 번호
 * @returns 로그인 단계 응답
 */
export const updateScheduleOption = (
  optionScheduleNo: number,
  optionScheduleItemNo: number
): Promise<LoginStepResponseV1> =>
  apiPost('/step/updateScheduleOption', { optionScheduleNo, optionScheduleItemNo })

/**
 * POST /{clientType}/v1/session/refresh — Refresh Token으로 Access Token 재발급
 * Refresh Token은 HTTP 바디로 전송 (쿠키 방식 사용 안 함).
 *
 * 내부 인터셉터(`refresh.ts`)는 raw axios.post()로 직접 호출 — 이 함수와 무관.
 * 이 함수는 외부 소비용이며, 직접 호출 시 `session/refresh`가 publicPaths에 등록되어 있어야 한다.
 * @param token - Refresh Token 문자열
 * @returns 재발급된 토큰 정보
 */
export const refresh = (token: string): Promise<TokenRefreshResponse> =>
  apiPost('/session/refresh', { refreshToken: token })

/**
 * POST /{clientType}/v1/session/logout — 서버 세션 종료 및 토큰 무효화
 * @returns void
 */
export const logout = (): Promise<void> =>
  apiPost('/session/logout')

/**
 * POST /app/{version}/session/heartbeat — App 활동 갱신 (app 전용)
 *
 * foreground 진입 시 호출. `lastActiveAt` 갱신 + AppSession TTL 90일 재설정.
 * 응답: 204 No Content.
 * Push·background sync·silent notification에서는 호출 금지 (api-docs §10.12).
 * web(webAdmin)에서 호출해도 Gateway가 clientType 불일치로 거부.
 * @returns void
 */
export const heartbeat = (): Promise<void> =>
  apiPost('/session/heartbeat')

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────
// 응답 타입은 FE 모양(리터럴 codeId·필수성) 유지 + 키 존재만 서버 스키마로 검증.
// 가드 불가(보류): Step stepData 5종(ClientSelect·PendingEvent·UniformOption·ScheduleOption·LoginComplete)
//   — 서버 스키마가 stepData 를 불투명 객체(Record<string, never>)로 기술해 FE 분해 타입과 대조 불가.
// TokenRefreshResponse — /session/refresh 는 시스템(세션) 영역이라 BIZ OpenAPI 비대상(정상, 갭 아님).
//   실응답(2026-06-12 dev 실측): type·accessToken·refreshToken·expiresInSeconds·issuedAt 5필드.

export type AuthOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<LoginStepResponseV1, components['schemas']['LoginStepResponseV1']>>,
  ExpectTrue<KeysMatchServer<LoginClientItem, components['schemas']['LoginUserClientDto']>>,
  ExpectTrue<KeysMatchServer<LoginDeviceInfoDto, components['schemas']['LoginDeviceInfoDto']>>,
  ExpectTrue<KeysMatchServer<UserContextUser, components['schemas']['CurrentUser']>>,
  ExpectTrue<KeysMatchServer<UserContextClient, components['schemas']['CurrentClient']>>,
  ExpectTrue<KeysMatchServer<UserContextClientItem, components['schemas']['ClientItem']>>,
  ExpectTrue<KeysMatchServer<UserContextResponse, components['schemas']['UserContextResponseV1']>>,
]
